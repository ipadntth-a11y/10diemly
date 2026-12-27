import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CurriculumTrack,
  DiagnosticQuestionItem,
  StudentCompetencyTrack,
  XpProfile,
} from '../types';
import { evaluateDiagnosticSubmission, getSortedNodes } from '../utils/competencyTrack';
import type { WorkbookResponseInput } from '../utils/workbookGrading';
import { MathText } from './MathText';

interface DiagnosticGatePanelProps {
  track: CurriculumTrack;
  questions: DiagnosticQuestionItem[];
  xpProfile: XpProfile;
  onStartDiagnostic?: () => void;
  onCompleteDiagnostic: (
    nextCompetency: StudentCompetencyTrack,
    summary: { overallScorePct: number; answeredCount: number; totalCount: number }
  ) => Promise<void> | void;
  title?: string;
}

export function DiagnosticGatePanel({
  track,
  questions,
  xpProfile,
  onStartDiagnostic,
  onCompleteDiagnostic,
  title,
}: DiagnosticGatePanelProps) {
  const [stage, setStage] = useState<'intro' | 'running' | 'summary'>('intro');
  const [responses, setResponses] = useState<Record<string, WorkbookResponseInput>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    Math.max(300, (track.diagnosticDurationMinutes || 20) * 60)
  );
  const [submitting, setSubmitting] = useState(false);
  const [resultSummary, setResultSummary] = useState<{
    overallScorePct: number;
    nodeResults: Array<{
      nodeId: string;
      scorePct: number;
      passed: boolean;
      wrongQuestionIds: string[];
    }>;
    competencyTrack: StudentCompetencyTrack;
  } | null>(null);

  const autoSubmittedRef = useRef(false);
  const sortedNodes = useMemo(() => getSortedNodes(track), [track]);
  const nodeMap = useMemo(
    () => new Map(sortedNodes.map((n) => [n.nodeId, n])),
    [sortedNodes]
  );

  const answeredCount = useMemo(() => {
    return questions.filter((q) => {
      const r = responses[q.id];
      if (!r) return false;
      if (q.type === 'TN') return Boolean(r.selectedOption);
      if (q.type === 'DS')
        return Array.isArray(r.tfAnswers) && r.tfAnswers.some((v) => v === true || v === false);
      return Boolean(r.textAnswer && r.textAnswer.trim().length > 0);
    }).length;
  }, [questions, responses]);

  const handleSubmit = async () => {
    if (submitting || autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;
    setSubmitting(true);
    try {
      const evaluated = evaluateDiagnosticSubmission({
        track,
        questions,
        responses,
        xpProfile,
      });
      await onCompleteDiagnostic(evaluated.competencyTrack, {
        overallScorePct: evaluated.overallScorePct,
        answeredCount,
        totalCount: questions.length,
      });
      setResultSummary({
        overallScorePct: evaluated.overallScorePct,
        nodeResults: evaluated.nodeResults,
        competencyTrack: evaluated.competencyTrack,
      });
      setStage('summary');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (stage !== 'running') return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const beginExam = () => {
    autoSubmittedRef.current = false;
    setResponses({});
    setRemainingSeconds(Math.max(300, (track.diagnosticDurationMinutes || 20) * 60));
    setStage('running');
    onStartDiagnostic?.();
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (stage === 'intro') {
    return (
      <div className="rounded-3xl bg-[#FFFDF7] border-2 border-[#E2CFAF] shadow-[0_18px_40px_-24px_rgba(74,42,16,0.35)] p-5 sm:p-8 max-w-4xl mx-auto">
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
            <div className="font-extrabold text-[#162B4D]">Chế độ kiểm tra chuẩn</div>
            <div className="text-[#5B4B3A] mt-1">
              Không hiện gợi ý, không hiện đáp án giữa chừng, nộp <strong>1 lượt duy nhất</strong>.
            </div>
          </div>
          <div className="rounded-2xl bg-[#F8F3E6] border border-[#E2CFAF] p-3.5">
            <div className="font-extrabold text-[#162B4D] tabular-nums">
              {questions.length} câu trộn · {track.diagnosticDurationMinutes} phút
            </div>
            <div className="text-[#5B4B3A] mt-1">
              Gồm đủ Trắc nghiệm (TN), Đúng/Sai (DS) và Trả lời ngắn (TLN) phủ {sortedNodes.length} nấc.
            </div>
          </div>
          <div className="rounded-2xl bg-[#F8F3E6] border border-[#E2CFAF] p-3.5">
            <div className="font-extrabold text-[#162B4D]">
              Cơ chế mở khóa tuần tự
            </div>
            <div className="text-[#5B4B3A] mt-1">
              Nấc ≥{track.unlockThresholdPct}% được tạm qua (chờ mini-check). Nấc đầu tiên chưa đạt sẽ là điểm dừng để vá lỗ hổng.
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EADCC4]">
          <div className="text-xs font-semibold text-[#6E563B]">
            Mã bài chẩn đoán: <strong className="font-mono text-[#162B4D]">{track.diagnosticExamId}</strong>
          </div>
          <button
            type="button"
            onClick={beginExam}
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
          <div className="rounded-2xl bg-[#FAE8FF] border border-[#F0ABFC] px-4 py-2 text-xs font-extrabold text-[#581C87]">
            Vị trí xếp nấc: {currentNode ? `Nấc ${currentNode.order} · ${currentNode.title}` : 'Sẵn sàng'}
          </div>
        </div>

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
    <div className="rounded-3xl bg-[#FFFDF7] border-2 border-[#E2CFAF] shadow-xl max-w-4xl mx-auto overflow-hidden">
      {/* Assessment Top Bar */}
      <div className="bg-[#162B4D] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Chẩn đoán đầu vào · Chế độ kiểm tra (1 lượt)
          </div>
          <div className="text-sm sm:text-base font-extrabold">{track.title}</div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs font-semibold text-blue-100 tabular-nums">
            Đã làm {answeredCount}/{questions.length}
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400 text-[#162B4D] text-xs font-black tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            {formatTimer(remainingSeconds)}
          </div>
        </div>
      </div>

      {/* Question List */}
      <div className="p-4 sm:p-6 space-y-5 max-h-[68vh] overflow-y-auto">
        {questions.map((q, idx) => {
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
                        onClick={() =>
                          setResponses((prev) => ({
                            ...prev,
                            [q.id]: { ...prev[q.id], selectedOption: letter },
                          }))
                        }
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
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
                            onClick={() => setTf(true)}
                            className={`px-3 py-1 rounded-lg border text-xs font-extrabold cursor-pointer ${
                              val === true
                                ? 'bg-emerald-600 border-emerald-700 text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-emerald-50'
                            }`}
                          >
                            Đúng
                          </button>
                          <button
                            type="button"
                            onClick={() => setTf(false)}
                            className={`px-3 py-1 rounded-lg border text-xs font-extrabold cursor-pointer ${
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
                    value={resp.textAnswer || ''}
                    onChange={(e) =>
                      setResponses((prev) => ({
                        ...prev,
                        [q.id]: { ...prev[q.id], textAnswer: e.target.value },
                      }))
                    }
                    placeholder="Nhập giá trị số (dùng dấu phẩy hoặc chấm)"
                    className="w-full sm:w-64 px-3 py-2 rounded-xl border border-[#D4C3A3] bg-[#FFFDF9] text-sm font-bold text-[#162B4D] focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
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
          Chế độ kiểm tra chốt: không có gợi ý và không làm lại lượt 2.
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7E22CE] to-[#DB2777] hover:from-[#6B21A8] hover:to-[#BE185D] disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer shadow-sm"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{submitting ? 'Đang chấm & xếp nấc...' : 'Nộp bài chẩn đoán'}</span>
        </button>
      </div>
    </div>
  );
}
