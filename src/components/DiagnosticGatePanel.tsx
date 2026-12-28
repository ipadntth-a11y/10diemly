import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CurriculumTrack,
  DiagnosticQuestionItem,
  StudentCompetencyTrack,
  XpProfile,
} from '../types';
import { evaluateDiagnosticSubmission, getSortedNodes } from '../utils/competencyTrack';
import {
  DEFAULT_DIAGNOSTIC_MAX_AWAY_COUNT,
  getDiagnosticWarningMessage,
  isCurrentlyFullscreen,
  isFullscreenSupported,
  loadDiagnosticSession,
  mapShuffledResponsesToOriginal,
  saveDiagnosticSession,
  shuffleDiagnosticQuestionsForStudent,
  tryExitFullscreen,
  tryRequestFullscreen,
} from '../utils/diagnosticAntiCheat';
import type { WorkbookResponseInput } from '../utils/workbookGrading';
import { MathText } from './MathText';

interface DiagnosticGatePanelProps {
  track: CurriculumTrack;
  questions: DiagnosticQuestionItem[];
  xpProfile: XpProfile;
  studentId?: string;
  onStartDiagnostic?: () => void;
  onCompleteDiagnostic: (
    nextCompetency: StudentCompetencyTrack,
    summary: {
      overallScorePct: number;
      answeredCount: number;
      totalCount: number;
      awayCount?: number;
      autoSubmitted?: boolean;
    }
  ) => Promise<void> | void;
  title?: string;
}

const AWAY_DEDUPE_MS = 800;

export function DiagnosticGatePanel({
  track,
  questions,
  xpProfile,
  studentId,
  onStartDiagnostic,
  onCompleteDiagnostic,
  title,
}: DiagnosticGatePanelProps) {
  const effectiveStudentId = (studentId || 'guest').trim() || 'guest';
  const maxAwayCount = Math.max(
    1,
    Math.min(10, Math.round(track.diagnosticMaxAwayCount ?? DEFAULT_DIAGNOSTIC_MAX_AWAY_COUNT))
  );

  const [stage, setStage] = useState<'intro' | 'running' | 'summary'>('intro');
  const [responses, setResponses] = useState<Record<string, WorkbookResponseInput>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    Math.max(300, (track.diagnosticDurationMinutes || 20) * 60)
  );
  const [submitting, setSubmitting] = useState(false);

  // Lightweight diagnostic-only proctoring state
  const [awayCount, setAwayCount] = useState<number>(0);
  const [warningText, setWarningText] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fullscreenUnsupported, setFullscreenUnsupported] = useState<boolean>(false);

  const [resultSummary, setResultSummary] = useState<{
    overallScorePct: number;
    awayCount: number;
    autoSubmitted: boolean;
    nodeResults: Array<{
      nodeId: string;
      scorePct: number;
      passed: boolean;
      wrongQuestionIds: string[];
    }>;
    competencyTrack: StudentCompetencyTrack;
  } | null>(null);

  const examContainerRef = useRef<HTMLDivElement | null>(null);
  const autoSubmittedRef = useRef(false);
  const responsesRef = useRef<Record<string, WorkbookResponseInput>>({});
  const awayCountRef = useRef(0);
  const hadFullscreenRef = useRef(false);
  const lastAwayAtRef = useRef(0);
  const startedAtIsoRef = useRef<string>('');
  const stageRef = useRef<'intro' | 'running' | 'summary'>('intro');

  responsesRef.current = responses;
  stageRef.current = stage;

  const fullscreenSupported = useMemo(() => isFullscreenSupported(), []);

  const sortedNodes = useMemo(() => getSortedNodes(track), [track]);
  const nodeMap = useMemo(
    () => new Map(sortedNodes.map((n) => [n.nodeId, n])),
    [sortedNodes]
  );

  // Deterministically shuffle questions, TN options, and DS statements per studentId
  const shuffledQuestions = useMemo(
    () => shuffleDiagnosticQuestionsForStudent(questions, effectiveStudentId, track.diagnosticExamId),
    [questions, effectiveStudentId, track.diagnosticExamId]
  );

  const countAnswered = useCallback(
    (respMap: Record<string, WorkbookResponseInput>) =>
      shuffledQuestions.filter((q) => {
        const r = respMap[q.id];
        if (!r) return false;
        if (q.type === 'TN') return Boolean(r.selectedOption);
        if (q.type === 'DS')
          return Array.isArray(r.tfAnswers) && r.tfAnswers.some((v) => v === true || v === false);
        return Boolean(r.textAnswer && r.textAnswer.trim().length > 0);
      }).length,
    [shuffledQuestions]
  );

  const answeredCount = useMemo(
    () => countAnswered(responses),
    [countAnswered, responses]
  );

  const handleSubmit = useCallback(
    async (triggeredByAwayLimit = false, overrideAwayCount?: number) => {
      if (autoSubmittedRef.current) return;
      autoSubmittedRef.current = true;
      setSubmitting(true);

      const finalAwayCount =
        typeof overrideAwayCount === 'number' ? overrideAwayCount : awayCountRef.current;
      const latestResponses = responsesRef.current;
      const canonicalResponses = mapShuffledResponsesToOriginal(
        shuffledQuestions,
        latestResponses
      );
      const answeredTotal = countAnswered(latestResponses);

      try {
        saveDiagnosticSession(effectiveStudentId, track.diagnosticExamId, {
          awayCount: finalAwayCount,
          startedAtIso: startedAtIsoRef.current || new Date().toISOString(),
          locked: true,
          autoSubmitted: triggeredByAwayLimit,
        });

        await tryExitFullscreen();

        const evaluated = evaluateDiagnosticSubmission({
          track,
          questions,
          responses: canonicalResponses,
          xpProfile,
          awayCount: finalAwayCount,
          autoSubmitted: triggeredByAwayLimit,
        });

        await onCompleteDiagnostic(evaluated.competencyTrack, {
          overallScorePct: evaluated.overallScorePct,
          answeredCount: answeredTotal,
          totalCount: questions.length,
          awayCount: finalAwayCount,
          autoSubmitted: triggeredByAwayLimit,
        });

        setResultSummary({
          overallScorePct: evaluated.overallScorePct,
          awayCount: finalAwayCount,
          autoSubmitted: triggeredByAwayLimit,
          nodeResults: evaluated.nodeResults,
          competencyTrack: evaluated.competencyTrack,
        });
        setStage('summary');
      } catch (err) {
        // Allow retry only if network/persistence failed before summary was shown
        autoSubmittedRef.current = false;
        setWarningText(
          err instanceof Error
            ? `Không thể nộp bài chẩn đoán: ${err.message}`
            : 'Không thể lưu kết quả bài chẩn đoán. Vui lòng thử nộp lại.'
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      countAnswered,
      effectiveStudentId,
      onCompleteDiagnostic,
      questions,
      shuffledQuestions,
      track,
      xpProfile,
    ]
  );

  // Register a single away violation with dedupe cooldown
  const registerAwayViolation = useCallback(() => {
    if (stageRef.current !== 'running' || autoSubmittedRef.current) return;
    const now = Date.now();
    if (now - lastAwayAtRef.current < AWAY_DEDUPE_MS) return;
    lastAwayAtRef.current = now;

    const nextCount = awayCountRef.current + 1;
    awayCountRef.current = nextCount;
    setAwayCount(nextCount);

    saveDiagnosticSession(effectiveStudentId, track.diagnosticExamId, {
      awayCount: nextCount,
      startedAtIso: startedAtIsoRef.current || new Date().toISOString(),
      locked: nextCount >= maxAwayCount,
      autoSubmitted: nextCount >= maxAwayCount,
    });

    setWarningText(getDiagnosticWarningMessage(nextCount, maxAwayCount));

    if (nextCount >= maxAwayCount) {
      void handleSubmit(true, nextCount);
    }
  }, [effectiveStudentId, handleSubmit, maxAwayCount, track.diagnosticExamId]);

  // Countdown timer
  useEffect(() => {
    if (stage !== 'running') return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleSubmit(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, handleSubmit]);

  // Track fullscreenchange and visibilitychange ONLY while diagnostic exam is running
  useEffect(() => {
    if (stage !== 'running') return;

    const handleFullscreenChange = () => {
      const active = isCurrentlyFullscreen();
      setIsFullscreen(active);
      if (active) {
        hadFullscreenRef.current = true;
      } else if (hadFullscreenRef.current) {
        registerAwayViolation();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        registerAwayViolation();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [stage, registerAwayViolation]);

  const beginExam = async () => {
    const existing = loadDiagnosticSession(effectiveStudentId, track.diagnosticExamId);
    const restoredAway = existing && !existing.locked ? existing.awayCount : 0;
    const startedIso =
      existing && !existing.locked ? existing.startedAtIso : new Date().toISOString();

    autoSubmittedRef.current = false;
    hadFullscreenRef.current = false;
    lastAwayAtRef.current = 0;
    startedAtIsoRef.current = startedIso;
    awayCountRef.current = restoredAway;
    setAwayCount(restoredAway);
    setWarningText(
      restoredAway > 0 ? getDiagnosticWarningMessage(restoredAway, maxAwayCount) : null
    );
    setResponses({});
    setRemainingSeconds(Math.max(300, (track.diagnosticDurationMinutes || 20) * 60));

    saveDiagnosticSession(effectiveStudentId, track.diagnosticExamId, {
      awayCount: restoredAway,
      startedAtIso: startedIso,
      locked: false,
    });

    // Request fullscreen safely inside user gesture on documentElement so stage transitions keep fullscreen active
    const entered = await tryRequestFullscreen(
      typeof document !== 'undefined' ? document.documentElement : examContainerRef.current
    );
    setIsFullscreen(entered);
    setFullscreenUnsupported(!entered && !fullscreenSupported);
    if (entered) {
      hadFullscreenRef.current = true;
    }

    setStage('running');
    onStartDiagnostic?.();
  };

  const handleReenterFullscreen = async () => {
    const entered = await tryRequestFullscreen(
      typeof document !== 'undefined' ? document.documentElement : examContainerRef.current
    );
    setIsFullscreen(entered);
    if (entered) {
      hadFullscreenRef.current = true;
    } else {
      setFullscreenUnsupported(true);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (stage === 'intro') {
    return (
      <div
        ref={examContainerRef}
        className="rounded-3xl bg-[#FFFDF7] border-2 border-[#E2CFAF] shadow-[0_18px_40px_-24px_rgba(74,42,16,0.35)] p-5 sm:p-8 max-w-4xl mx-auto"
      >
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#9333EA] to-[#DB2777] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Lock className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-extrabold uppercase tracking-wide">
              <ShieldCheck className="w-3.5 h-3.5" />
              Cổng chẩn đoán đầu vào bắt buộc · Khối {track.grade}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#162B4D] leading-tight">
              {title || track.title}
            </h2>
            <p className="text-sm text-[#4B3B2B] leading-relaxed">
              Để đảm bảo học đúng vị trí năng lực thực tế, toàn bộ{' '}
              <strong>{sortedNodes.length} nấc bài học</strong> đang tạm khóa. Hệ thống sẽ xếp nấc
              dựa trên kết quả bài chẩn đoán này — <strong>XP chuyên cần không dùng để mở khóa bài</strong>.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-2xl bg-[#F8F3E6] border border-[#E2CFAF] p-3.5">
            <div className="font-extrabold text-[#162B4D] flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-700 shrink-0" />
              <span>Chế độ kiểm tra chuẩn</span>
            </div>
            <div className="text-[#5B4B3A] mt-1">
              Khóa gợi ý, nộp <strong>1 lượt duy nhất</strong>. Tự bật toàn màn hình khi bắt đầu (hỗ trợ bỏ qua nếu thiết bị không tương thích).
            </div>
          </div>
          <div className="rounded-2xl bg-[#F8F3E6] border border-[#E2CFAF] p-3.5">
            <div className="font-extrabold text-[#162B4D] tabular-nums flex items-center gap-1.5">
              <Shuffle className="w-3.5 h-3.5 text-purple-700 shrink-0" />
              <span>{questions.length} câu trộn · {track.diagnosticDurationMinutes} phút</span>
            </div>
            <div className="text-[#5B4B3A] mt-1">
              Thứ tự câu và đáp án được <strong>đảo riêng theo từng học sinh</strong>, phủ đủ TN, DS và TLN.
            </div>
          </div>
          <div className="rounded-2xl bg-[#F8F3E6] border border-[#E2CFAF] p-3.5">
            <div className="font-extrabold text-[#162B4D] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Giám sát rời màn hình</span>
            </div>
            <div className="text-[#5B4B3A] mt-1">
              Rời tab hoặc thoát toàn màn hình sẽ được ghi nhận. Cảnh báo nhẹ lần đầu và <strong>tự nộp/khóa bài khi đạt {maxAwayCount} lần</strong>.
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EADCC4]">
          <div className="text-xs font-semibold text-[#6E563B]">
            Mã bài chẩn đoán:{' '}
            <strong className="font-mono text-[#162B4D]">{track.diagnosticExamId}</strong>
          </div>
          <button
            type="button"
            onClick={() => void beginExam()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#7E22CE] to-[#DB2777] hover:from-[#6B21A8] hover:to-[#BE185D] text-white text-sm font-extrabold shadow-md cursor-pointer transition-all"
          >
            <span>Bắt đầu bài chẩn đoán đầu vào</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'summary' && resultSummary) {
    const currentNode = nodeMap.get(resultSummary.competencyTrack.currentNodeId);
    return (
      <div className="rounded-3xl bg-[#FFFDF7] border-2 border-[#E2CFAF] shadow-lg p-5 sm:p-8 max-w-4xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EADCC4] pb-4">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#A21CAF]">
              Kết quả chẩn đoán đầu vào · Khối {track.grade}
            </div>
            <h2 className="text-xl font-black text-[#162B4D] mt-0.5">
              Điểm tổng thể: {resultSummary.overallScorePct}%
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold tabular-nums ${
                resultSummary.autoSubmitted || resultSummary.awayCount >= maxAwayCount
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : resultSummary.awayCount > 0
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              Rời màn hình: {resultSummary.awayCount}/{maxAwayCount} lần
            </span>
            <div className="rounded-2xl bg-[#FAE8FF] border border-[#F0ABFC] px-4 py-1.5 text-xs font-extrabold text-[#581C87]">
              Vị trí xếp nấc: {currentNode ? `Nấc ${currentNode.order} · ${currentNode.title}` : 'Sẵn sàng'}
            </div>
          </div>
        </div>

        {resultSummary.autoSubmitted && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-bold text-rose-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-700" />
            <span>
              Bài chẩn đoán đã tự động nộp và khóa do đạt ngưỡng rời màn hình ({resultSummary.awayCount}/{maxAwayCount} lần). Số lần rời màn hình đã được gửi cho giáo viên để đối chiếu điểm.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {resultSummary.nodeResults.map((nr) => {
            const node = nodeMap.get(nr.nodeId);
            const isProvisional = resultSummary.competencyTrack.provisionalNodeIds.includes(nr.nodeId);
            const isCurrent = resultSummary.competencyTrack.currentNodeId === nr.nodeId;
            return (
              <div
                key={nr.nodeId}
                className={`rounded-2xl border p-3.5 text-xs ${
                  isProvisional
                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                    : isCurrent
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-extrabold">
                  <span>Nấc {node?.order || '?'}</span>
                  <span className="tabular-nums">{nr.scorePct}%</span>
                </div>
                <div className="font-bold mt-1">{node?.title || nr.nodeId}</div>
                <div className="mt-1.5 text-[11px] font-semibold">
                  {isProvisional ? (
                    <span className="inline-flex items-center gap-1 text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Tạm đạt (chờ mini-check)
                    </span>
                  ) : isCurrent ? (
                    <span className="inline-flex items-center gap-1 text-amber-800">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Điểm dừng · {nr.wrongQuestionIds.length} câu cần vá
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Lock className="w-3.5 h-3.5" />
                      Đang khóa tuần tự
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={examContainerRef}
      className="rounded-3xl bg-[#FFFDF7] border-2 border-[#E2CFAF] shadow-xl max-w-4xl mx-auto overflow-hidden flex flex-col"
    >
      {/* Assessment Top Bar */}
      <div className="bg-[#162B4D] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Chẩn đoán đầu vào · Chế độ kiểm tra (1 lượt · đã đảo đề)
          </div>
          <div className="text-sm sm:text-base font-extrabold">{track.title}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold tabular-nums border ${
              awayCount >= maxAwayCount
                ? 'bg-rose-500/20 border-rose-300 text-rose-100'
                : awayCount > 0
                  ? 'bg-amber-400/20 border-amber-300 text-amber-100'
                  : 'bg-white/10 border-white/20 text-blue-100'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>Rời màn hình: {awayCount}/{maxAwayCount}</span>
          </div>
          <div className="text-xs font-semibold text-blue-100 tabular-nums px-1">
            {answeredCount}/{shuffledQuestions.length} câu
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400 text-[#162B4D] text-xs font-black tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            {formatTimer(remainingSeconds)}
          </div>
        </div>
      </div>

      {/* Soft Warning Banner for away violations (1..max-1) or fullscreen hint */}
      {(warningText || (!isFullscreen && fullscreenSupported && !fullscreenUnsupported)) && (
        <div
          className={`px-4 sm:px-6 py-2.5 border-b text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
            awayCount >= maxAwayCount
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : warningText
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>
              {warningText ||
                'Khuyến nghị giữ chế độ toàn màn hình trong lúc làm bài chẩn đoán.'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isFullscreen && fullscreenSupported && !fullscreenUnsupported && (
              <button
                type="button"
                onClick={() => void handleReenterFullscreen()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-[11px] font-bold cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Toàn màn hình</span>
              </button>
            )}
            {warningText && awayCount < maxAwayCount && (
              <button
                type="button"
                onClick={() => setWarningText(null)}
                className="text-[11px] font-bold underline cursor-pointer"
              >
                Đã hiểu
              </button>
            )}
          </div>
        </div>
      )}

      {/* Question List */}
      <div className="p-4 sm:p-6 space-y-5 max-h-[68vh] overflow-y-auto flex-1">
        {shuffledQuestions.map((q, idx) => {
          const node = nodeMap.get(q.nodeId);
          const resp = responses[q.id] || {};
          return (
            <div
              key={q.id}
              className="rounded-2xl bg-white border border-[#E5D7BE] p-4 sm:p-5 space-y-3 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#F5E7CE] border border-[#DFC597] text-[#4A2611] text-[11px] font-extrabold tabular-nums">
                    Câu {idx + 1} · {q.type}
                  </span>
                  <span className="text-xs font-bold text-[#7E22CE]">
                    Nấc {node?.order}: {node?.title}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-[#6E563B] tabular-nums">
                  {q.points} điểm
                </span>
              </div>

              <div className="text-sm font-semibold text-[#162B4D] leading-relaxed">
                <MathText text={q.prompt} />
              </div>

              {q.type === 'TN' && q.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const letter = opt.trim().charAt(0).toUpperCase();
                    const picked = resp.selectedOption === letter;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          setResponses((prev) => ({
                            ...prev,
                            [q.id]: { ...prev[q.id], selectedOption: letter },
                          }))
                        }
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60 transition-colors ${
                          picked
                            ? 'bg-[#EEF2FF] border-[#2563EB] text-[#1D4ED8] ring-2 ring-blue-100'
                            : 'bg-[#FFFDF9] border-[#E2D6C0] text-[#334155] hover:bg-[#F7F1E3]'
                        }`}
                      >
                        <MathText text={opt} />
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === 'DS' && q.subQuestions && (
                <div className="space-y-2">
                  {q.subQuestions.map((sub, sIdx) => {
                    const tfArr = Array.isArray(resp.tfAnswers)
                      ? resp.tfAnswers
                      : q.subQuestions!.map(() => null);
                    const val = tfArr[sIdx] ?? null;
                    const setTf = (choice: boolean) => {
                      const next = [...tfArr];
                      next[sIdx] = choice;
                      setResponses((prev) => ({
                        ...prev,
                        [q.id]: { ...prev[q.id], tfAnswers: next },
                      }));
                    };
                    return (
                      <div
                        key={sub.label}
                        className="rounded-xl bg-[#FAF6EC] border border-[#E6DAC2] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="text-xs sm:text-sm text-[#1E293B]">
                          <strong className="mr-1.5 text-[#162B4D]">{sub.label})</strong>
                          <MathText text={sub.statement} />
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => setTf(true)}
                            className={`px-3 py-1 rounded-lg border text-xs font-extrabold cursor-pointer disabled:opacity-60 ${
                              val === true
                                ? 'bg-emerald-600 border-emerald-700 text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-emerald-50'
                            }`}
                          >
                            Đúng
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => setTf(false)}
                            className={`px-3 py-1 rounded-lg border text-xs font-extrabold cursor-pointer disabled:opacity-60 ${
                              val === false
                                ? 'bg-rose-600 border-rose-700 text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-rose-50'
                            }`}
                          >
                            Sai
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {q.type === 'TLN' && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label className="text-xs font-extrabold text-[#4A2611] shrink-0">
                    Đáp số của em:
                  </label>
                  <input
                    type="text"
                    disabled={submitting}
                    value={resp.textAnswer || ''}
                    onChange={(e) =>
                      setResponses((prev) => ({
                        ...prev,
                        [q.id]: { ...prev[q.id], textAnswer: e.target.value },
                      }))
                    }
                    placeholder="Nhập giá trị số (dùng dấu phẩy hoặc chấm)"
                    className="w-full sm:w-64 px-3 py-2 rounded-xl border border-[#D4C3A3] bg-[#FFFDF9] text-sm font-bold text-[#162B4D] focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500 disabled:opacity-60"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Submit */}
      <div className="bg-[#FAF4E8] border-t border-[#E5D7BE] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#5B4B3A] font-medium flex items-center gap-1.5">
          <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          Chế độ kiểm tra chốt: không gợi ý, không làm lại lượt 2, tự khóa sau {maxAwayCount} lần rời màn hình.
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit(false)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7E22CE] to-[#DB2777] hover:from-[#6B21A8] hover:to-[#BE185D] disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer shadow-sm"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{submitting ? 'Đang chấm & xếp nấc...' : 'Nộp bài chẩn đoán'}</span>
        </button>
      </div>
    </div>
  );
}
