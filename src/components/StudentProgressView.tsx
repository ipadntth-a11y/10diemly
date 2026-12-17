import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FlaskConical,
  Layers,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  analyzeStudentProgressWithAi,
  type AnalyzeStudentProgressOutput,
} from '../services/geminiService';
import type { EffortLevel, Exam, StudentJournalEntry, Submission } from '../types';
import { downloadCsvRows } from '../utils/exportReports';
import { formatDurationMMSS, formatScore } from '../utils/formatters';
import { computeTopicStatsFromSubmissions } from '../utils/physicsTopics';
import {
  computeDailyStreakSummary,
  DAILY_STREAK_UPDATED_EVENT,
} from '../utils/dailyStreak';
import { findMatchingEntryInRoster } from '../utils/googleStudentMatch';
import {
  getNameFrameMeta,
  type PendingMysteryBox,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  computeStudentProgression,
  LAB_UPDATED_EVENT,
  loadCompletedWorksheetIds,
  loadMasteredFormIds,
  loadSolvedLabIds,
  STUDENT_RANK_TIERS,
  THEORY_UPDATED_EVENT,
} from '../utils/studentGamification';
import {
  buildMakeupTaskSuggestions,
  computeStudentWeeklyKpi,
  DEFAULT_ATTENDANCE_BONUS_SCORE,
  DEFAULT_WEEKLY_XP_TARGET,
  syncAndReadWeeklyBonusXp,
} from '../utils/weeklyKpi';
import type { ClassRoster } from '../types';
import { MathText } from './MathText';
import { StudentRewardBagPanel } from './StudentRewardBagPanel';

interface StudentProgressViewProps {
  studentName: string;
  className: string;
  studentCode?: string;
  studentKey?: string;
  entries: StudentJournalEntry[];
  submissions?: Submission[];
  examsById?: Map<string, Exam>;
  availableExams?: Exam[];
  activeClassRoster?: ClassRoster | null;
  weeklyTarget?: number;
  attendanceBonusScore?: number;
  wrongQuestionsCount?: number;
  loading: boolean;
  privacyMasked?: boolean;
  rewardState?: StudentRewardState;
  onOpenPendingBox?: (box: PendingMysteryBox) => void;
  onToggleDoubleXpArmed?: (armed: boolean) => void;
  onEquipFrame?: (frameId: string | null) => void;
  onRefresh: () => void;
  onGoToExamRoom: () => void;
  onGoToTheory?: () => void;
  onGoToLab?: () => void;
  onOpenWrongNotebook?: (topic?: string) => void;
  onOpenGuidePrivacy?: () => void;
  onRetakeExam: (examId: string, examCode?: string) => void;
}

function getEffortBadgeMeta(level: EffortLevel): {
  label: string;
  badgeClass: string;
} {
  if (level === 'perfunctory') {
    return {
      label: 'Nhịp làm nhanh',
      badgeClass: 'bg-amber-50 border-amber-200 text-[#9A3412]',
    };
  }
  if (level === 'watch') {
    return {
      label: 'Cần thêm thời gian rà soát',
      badgeClass: 'bg-[#FEF3C7] border-amber-300 text-[#9A3412]',
    };
  }
  return {
    label: 'Chắc chắn & Tập trung',
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  };
}

function formatShortDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Vừa xong';
  const d = new Date(ts);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDayMonth(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const d = new Date(ts);
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  });
}

export function StudentProgressView({
  studentName,
  className,
  studentCode,
  studentKey = 'guest',
  entries,
  submissions = [],
  examsById = new Map(),
  availableExams = [],
  activeClassRoster = null,
  weeklyTarget = DEFAULT_WEEKLY_XP_TARGET,
  attendanceBonusScore = DEFAULT_ATTENDANCE_BONUS_SCORE,
  wrongQuestionsCount = 0,
  loading,
  privacyMasked = false,
  rewardState,
  onOpenPendingBox,
  onToggleDoubleXpArmed,
  onEquipFrame,
  onRefresh,
  onGoToExamRoom,
  onGoToTheory,
  onGoToLab,
  onOpenWrongNotebook,
  onOpenGuidePrivacy,
  onRetakeExam,
}: StudentProgressViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(
    entries[0]?.submissionId ?? null
  );
  const [effortFilter, setEffortFilter] = useState<'all' | 'serious' | 'flagged'>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [aiProgress, setAiProgress] = useState<AnalyzeStudentProgressOutput | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [lastAiDigest, setLastAiDigest] = useState<string>('');
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => loadMasteredFormIds());
  const [solvedLabIds, setSolvedLabIds] = useState<Set<string>>(() => loadSolvedLabIds());
  const [completedWorksheetIds, setCompletedWorksheetIds] = useState<Set<string>>(() =>
    loadCompletedWorksheetIds()
  );
  const [streakTick, setStreakTick] = useState(0);
  const [showRankRoadmap, setShowRankRoadmap] = useState(false);

  useEffect(() => {
    const syncAll = () => {
      setMasteredIds(loadMasteredFormIds());
      setSolvedLabIds(loadSolvedLabIds());
      setCompletedWorksheetIds(loadCompletedWorksheetIds());
      setStreakTick((t) => t + 1);
    };
    window.addEventListener(THEORY_UPDATED_EVENT, syncAll);
    window.addEventListener(LAB_UPDATED_EVENT, syncAll);
    window.addEventListener(DAILY_STREAK_UPDATED_EVENT, syncAll);
    window.addEventListener('storage', syncAll);
    return () => {
      window.removeEventListener(THEORY_UPDATED_EVENT, syncAll);
      window.removeEventListener(LAB_UPDATED_EVENT, syncAll);
      window.removeEventListener(DAILY_STREAK_UPDATED_EVENT, syncAll);
      window.removeEventListener('storage', syncAll);
    };
  }, []);

  const matchedRosterEntry = useMemo(() => {
    if (!activeClassRoster) return null;
    return findMatchingEntryInRoster(activeClassRoster, {
      studentCode,
      studentName,
    });
  }, [activeClassRoster, studentCode, studentName]);

  const streakSummary = useMemo(() => {
    void streakTick;
    const msList = entries
      .map((e) => Date.parse(e.submittedAtIso))
      .filter((ms) => Number.isFinite(ms));
    if (Array.isArray(matchedRosterEntry?.activeDates)) {
      matchedRosterEntry.activeDates.forEach((iso) => {
        const ms = Date.parse(`${iso}T12:00:00`);
        if (Number.isFinite(ms)) msList.push(ms);
      });
    }
    return computeDailyStreakSummary(msList);
  }, [entries, streakTick, matchedRosterEntry]);

  const doubleXpSubSet = useMemo(
    () => new Set(rewardState?.doubleXpSubmissionIds || []),
    [rewardState?.doubleXpSubmissionIds]
  );

  const baseProgression = useMemo(
    () =>
      computeStudentProgression(
        entries,
        masteredIds,
        solvedLabIds,
        undefined,
        streakSummary.streakCount,
        submissions,
        doubleXpSubSet,
        completedWorksheetIds
      ),
    [
      entries,
      masteredIds,
      solvedLabIds,
      streakSummary.streakCount,
      submissions,
      doubleXpSubSet,
      completedWorksheetIds,
    ]
  );

  const weeklyKpi = useMemo(() => {
    const bonusLedger = syncAndReadWeeklyBonusXp(
      studentKey,
      baseProgression.theoryXp + baseProgression.labXp,
      matchedRosterEntry
    );
    return computeStudentWeeklyKpi({
      entries,
      progression: baseProgression,
      weeklyTarget,
      attendanceBonusScore,
      weeklyBonusXp: bonusLedger.weeklyBonusXp,
      extraActiveDates: matchedRosterEntry?.activeDates || [],
      rawStreakCount: streakSummary.streakCount,
      todayCompleted: streakSummary.todayCompleted,
    });
  }, [
    studentKey,
    baseProgression,
    matchedRosterEntry,
    entries,
    weeklyTarget,
    attendanceBonusScore,
    streakSummary.streakCount,
    streakSummary.todayCompleted,
  ]);

  const progression = useMemo(
    () =>
      computeStudentProgression(
        entries,
        masteredIds,
        solvedLabIds,
        undefined,
        weeklyKpi.effectiveStreakCount,
        submissions,
        doubleXpSubSet,
        completedWorksheetIds
      ),
    [
      entries,
      masteredIds,
      solvedLabIds,
      weeklyKpi.effectiveStreakCount,
      submissions,
      doubleXpSubSet,
      completedWorksheetIds,
    ]
  );

  const makeupTasks = useMemo(
    () =>
      weeklyKpi.needsMakeup
        ? buildMakeupTaskSuggestions({
            availableExams,
            entries,
            activeClassRoster,
            wrongQuestionsCount,
            limit: 4,
          })
        : [],
    [weeklyKpi.needsMakeup, availableExams, entries, activeClassRoster, wrongQuestionsCount]
  );

  const equippedFrame = getNameFrameMeta(rewardState?.equippedFrameId);

  useEffect(() => {
    if (entries.length > 0 && !entries.some((e) => e.submissionId === expandedId)) {
      setExpandedId(entries[0].submissionId);
    }
  }, [entries, expandedId]);

  const chronologicalEntries = useMemo(
    () =>
      [...entries].sort(
        (a, b) => Date.parse(a.submittedAtIso) - Date.parse(b.submittedAtIso)
      ),
    [entries]
  );

  const metrics = useMemo(() => {
    const count = chronologicalEntries.length;
    if (count === 0) {
      return {
        count: 0,
        avg10: 0,
        bestEntry: null as StudentJournalEntry | null,
        delta10: 0,
        seriousCount: 0,
        perfunctoryCount: 0,
        watchCount: 0,
        seriousRate: 100,
        statusLabel: 'Chưa có dữ liệu',
        statusTone: 'neutral' as const,
        typeBreakdown: [] as Array<{ label: string; pct: number; earned: number; max: number }>,
      };
    }

    const avg10 =
      chronologicalEntries.reduce((s, e) => s + e.score10, 0) / count;
    let bestEntry = chronologicalEntries[0];
    chronologicalEntries.forEach((e) => {
      if (e.score10 >= bestEntry.score10) bestEntry = e;
    });

    const latest = chronologicalEntries[count - 1];
    const priorAvg =
      count > 1
        ? chronologicalEntries.slice(0, count - 1).reduce((s, e) => s + e.score10, 0) /
          (count - 1)
        : latest.score10;
    const delta10 = count > 1 ? Number((latest.score10 - priorAvg).toFixed(2)) : 0;

    const seriousCount = chronologicalEntries.filter((e) => e.effortLevel === 'serious').length;
    const perfunctoryCount = chronologicalEntries.filter(
      (e) => e.effortLevel === 'perfunctory'
    ).length;
    const watchCount = chronologicalEntries.filter((e) => e.effortLevel === 'watch').length;
    const seriousRate = Math.round((seriousCount / count) * 100);

    let statusLabel = 'Đang duy trì nhịp học tập';
    let statusTone: 'high' | 'mid' | 'warn' | 'neutral' = 'mid';
    if (
      perfunctoryCount >= Math.ceil(count * 0.5) ||
      (latest.effortLevel === 'perfunctory' && avg10 < 5.5)
    ) {
      statusLabel = 'Đang làm quen — nên làm chậm lại từng bước';
      statusTone = 'warn';
    } else if (avg10 >= 8.2 && seriousRate >= 75) {
      statusLabel = 'Vững vàng · Bình tĩnh';
      statusTone = 'high';
    } else if (count >= 2 && delta10 >= 0.45 && avg10 >= 5) {
      statusLabel = 'Đang tiến bộ tích cực';
      statusTone = 'high';
    } else if (avg10 >= 6.5) {
      statusLabel = 'Phong độ ổn định';
      statusTone = 'mid';
    } else {
      statusLabel = 'Đang xây dựng nền tảng';
      statusTone = 'mid';
    }

    const typeAccum = new Map<string, { label: string; earned: number; max: number }>();
    const order = ['mcq', 'true_false', 'short_answer', 'essay'];
    const defaultLabels: Record<string, string> = {
      mcq: 'Trắc nghiệm',
      true_false: 'Đúng / Sai',
      short_answer: 'Trả lời ngắn',
      essay: 'Tự luận',
    };

    chronologicalEntries.forEach((e) => {
      (e.typeStats || []).forEach((st) => {
        const prev = typeAccum.get(st.type) || {
          label: st.label || defaultLabels[st.type] || st.type,
          earned: 0,
          max: 0,
        };
        prev.earned += Number(st.earned || 0);
        prev.max += Number(st.max || 0);
        typeAccum.set(st.type, prev);
      });
    });

    const typeBreakdown = order
      .map((k) => typeAccum.get(k))
      .filter((x): x is { label: string; earned: number; max: number } => Boolean(x && x.max > 0))
      .map((x) => ({
        label: x.label,
        earned: Number(x.earned.toFixed(2)),
        max: Number(x.max.toFixed(2)),
        pct: x.max > 0 ? Math.round((x.earned / x.max) * 100) : 0,
      }));

    return {
      count,
      avg10: Number(avg10.toFixed(2)),
      bestEntry,
      delta10,
      seriousCount,
      perfunctoryCount,
      watchCount,
      seriousRate,
      statusLabel,
      statusTone,
      typeBreakdown,
    };
  }, [chronologicalEntries]);

  const runAiProgressAnalysis = async () => {
    if (chronologicalEntries.length === 0) return;
    setAiLoading(true);
    setAiError(null);
    const digest = chronologicalEntries
      .map((e) => `${e.submissionId}:${e.totalScore}`)
      .join('|');
    try {
      const data = await analyzeStudentProgressWithAi({
        studentName: studentName || 'Học sinh',
        className: className || undefined,
        attempts: chronologicalEntries.slice(-15).map((e) => ({
          examTitle: e.examTitle,
          subject: e.subject,
          score10: e.score10,
          totalScore: e.totalScore,
          maxScore: e.maxScore,
          durationSeconds: e.durationSeconds,
          violationCount: e.violationCount,
          effortLevel:
            e.effortLevel === 'perfunctory'
              ? 'Làm nhanh'
              : e.effortLevel === 'watch'
                ? 'Cần thêm thời gian rà soát'
                : 'Tập trung ổn định',
          dateLabel: formatShortDate(e.submittedAtIso),
        })),
        typeStats: metrics.typeBreakdown.map((t) => ({
          label: t.label,
          pct: t.pct,
        })),
      });
      setAiProgress(data);
      setLastAiDigest(digest);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Không thể tải phân tích tổng quan từ AI.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (chronologicalEntries.length === 0) {
      setAiProgress(null);
      setAiError(null);
      setLastAiDigest('');
      return;
    }
    const digest = chronologicalEntries
      .map((e) => `${e.submissionId}:${e.totalScore}`)
      .join('|');
    if (digest !== lastAiDigest && !aiLoading) {
      void runAiProgressAnalysis();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chronologicalEntries.length, studentName, className]);

  const filteredJournal = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return entries.filter((e) => {
      if (effortFilter === 'serious' && e.effortLevel !== 'serious') return false;
      if (effortFilter === 'flagged' && e.effortLevel === 'serious') return false;
      if (!q) return true;
      return (
        e.examTitle.toLowerCase().includes(q) ||
        (e.subject || '').toLowerCase().includes(q) ||
        (e.examCode || '').toLowerCase().includes(q)
      );
    });
  }, [entries, effortFilter, historySearch]);

  const handleExportHistoryCsv = () => {
    downloadCsvRows(
      'lich_su_lam_bai_hoc_sinh.csv',
      ['Ngày giờ', 'Đề kiểm tra', 'Môn học', 'Điểm /10', 'Điểm gốc', 'Thang điểm', 'Thời gian (s)', 'Trạng thái'],
      filteredJournal.map((e) => [
        formatShortDate(e.submittedAtIso),
        e.examTitle,
        e.subject || 'Vật lí',
        Number(e.score10.toFixed(2)),
        e.totalScore,
        e.maxScore,
        e.durationSeconds,
        e.status === 'pending_essay' ? 'Chờ AI chấm' : 'Đã chấm',
      ])
    );
  };

  const statusToneStyle =
    metrics.statusTone === 'high'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : metrics.statusTone === 'warn'
        ? 'bg-amber-50 border-amber-200 text-[#9A3412]'
        : metrics.statusTone === 'mid'
          ? 'bg-[#EEF2FF] border-indigo-200 text-[#4338CA]'
          : 'bg-indigo-50 border-indigo-200 text-[#4338CA]';

  const chartPoints = useMemo(() => {
    const recent = chronologicalEntries.slice(-12);
    const width = 560;
    const height = 180;
    const padL = 34;
    const padR = 20;
    const padT = 18;
    const padB = 26;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;

    const coords = recent.map((e, i) => {
      const x =
        recent.length === 1
          ? padL + innerW / 2
          : padL + (i / (recent.length - 1)) * innerW;
      const clamped = Math.min(Math.max(e.score10, 0), 10);
      const y = padT + (1 - clamped / 10) * innerH;
      return { x, y, entry: e };
    });

    const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
    const areaPath =
      coords.length > 0
        ? `M ${coords[0].x},${padT + innerH} ` +
          coords.map((c) => `L ${c.x},${c.y}`).join(' ') +
          ` L ${coords[coords.length - 1].x},${padT + innerH} Z`
        : '';

    return { width, height, padL, padR, padT, padB, innerH, coords, polyline, areaPath };
  }, [chronologicalEntries]);

  const topicReport = useMemo(
    () => computeTopicStatsFromSubmissions(submissions, examsById),
    [submissions, examsById]
  );

  return (
    <div className="space-y-6">
      {/* Header Banner aligned with outer cover Sky-Lavender palette */}
      <section className="bg-gradient-to-br from-[#D8F3FF] via-[#E8EAFF] to-[#EAE0FF] border-2 border-white rounded-3xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-[0_14px_34px_-14px_rgba(79,70,229,0.25)]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#6D28D9] uppercase">
              Hồ sơ tiến độ &amp; Danh hiệu học tập
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-bold ${progression.currentRank.badgeBgClass} ${progression.currentRank.badgeBorderClass} ${progression.currentRank.badgeTextClass}`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>
                Cấp {progression.currentRank.level}: {progression.currentRank.title} ·{' '}
                {progression.totalXp} XP
              </span>
            </span>
            <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${statusToneStyle}`}>
              {metrics.statusLabel}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {equippedFrame ? (
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl ${equippedFrame.containerClass}`}
              >
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B]">
                  {studentName || 'Học sinh'}
                </h1>
                <span className={`text-[11px] font-extrabold ${equippedFrame.pillTextClass}`}>
                  · {equippedFrame.shortTag}
                </span>
              </div>
            ) : (
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
                {studentName || 'Học sinh'}
              </h1>
            )}
            {privacyMasked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/80 border border-indigo-200 text-[11px] font-bold text-[#4338CA]">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Đang bật che danh tính</span>
              </span>
            )}
            {onOpenGuidePrivacy && (
              <button
                type="button"
                onClick={onOpenGuidePrivacy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 border border-indigo-200 text-[11px] font-bold text-[#4338CA] hover:bg-white cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Bảo mật &amp; Hướng dẫn</span>
              </button>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#312E81]/85 flex flex-wrap items-center gap-2 font-medium">
            {className && <span>Lớp {className}</span>}
            {studentCode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs text-[#5B21B6] font-bold">
                  Mã HS: {studentCode}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>Ghi nhận {metrics.count} lần làm bài</span>
            <span aria-hidden="true">·</span>
            <span>
              Đã nắm {progression.masteredFormsCount}/{progression.totalFormsCount} dạng lí thuyết
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-indigo-200 bg-white text-xs font-bold text-[#312E81] hover:border-[#6D28D9] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#6D28D9] ${loading ? 'animate-spin' : ''}`} />
            <span>Cập nhật</span>
          </button>
          {onGoToTheory && (
            <button
              type="button"
              onClick={onGoToTheory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-amber-200 bg-[#FEF3C7] text-xs font-bold text-[#9A3412] hover:bg-amber-200/70 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Ôn lí thuyết (+25 XP)</span>
            </button>
          )}
          {onGoToLab && (
            <button
              type="button"
              onClick={onGoToLab}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-indigo-50 cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Thí nghiệm (+15 XP)</span>
            </button>
          )}
          {onOpenWrongNotebook && (
            <button
              type="button"
              onClick={() => onOpenWrongNotebook()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] text-xs font-bold text-[#B91C1C] hover:bg-red-100/70 cursor-pointer tabular-nums"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>Sổ tay câu sai ({wrongQuestionsCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoToExamRoom}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-xs font-extrabold cursor-pointer shadow-sm"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Vào phòng thi / Làm đề mới</span>
          </button>
        </div>
      </section>

      {/* Weekly KPI, Attendance Score, Streak & Make-up Dashboard */}
      <section className="bg-white border border-indigo-100 rounded-3xl p-6 space-y-5 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.2)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6D28D9]">
              Theo dõi chuyên cần &amp; KPI Tuần ({weeklyKpi.weekLabel})
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1E1B4B]">
              Kinh nghiệm tích lũy &amp; Điểm thưởng chuyên cần
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {weeklyKpi.needsMakeup && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-xs font-extrabold text-[#B91C1C]">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Cần làm bài bù</span>
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold ${
                weeklyKpi.attendanceAchieved
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : weeklyKpi.progressBarTone === 'orange'
                    ? 'bg-amber-50 border-amber-300 text-[#9A3412]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              }`}
            >
              {weeklyKpi.attendanceAchieved ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Clock className="w-3.5 h-3.5" />
              )}
              <span>
                {weeklyKpi.attendanceAchieved
                  ? `Đạt chuyên cần (+${weeklyKpi.convertedAttendanceScore}đ)`
                  : `KPI Tuần: ${weeklyKpi.kpiStatusLabel}`}
              </span>
            </span>
          </div>
        </div>

        {/* 4 Core KPI Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#F5F7FF] border border-indigo-100 space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#4338CA]">
              Tổng XP tích lũy
            </div>
            <div className="text-2xl font-extrabold text-[#FF5500] tabular-nums">
              {progression.totalXp.toLocaleString('vi-VN')} XP
            </div>
            <div className="text-[11px] text-slate-600 tabular-nums">
              Cấp {progression.currentRank.level} · {progression.currentRank.title}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-indigo-100 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B21B6]">
              XP Tuần này / Mục tiêu KPI
            </div>
            <div className="text-2xl font-extrabold text-[#1E1B4B] tabular-nums">
              {weeklyKpi.weeklyXp.toLocaleString('vi-VN')}{' '}
              <span className="text-sm font-bold text-slate-500">
                / {weeklyKpi.weeklyTarget.toLocaleString('vi-VN')} XP
              </span>
            </div>
            <div className="text-[11px] text-slate-600 tabular-nums">
              {weeklyKpi.weeklyExamXp} XP làm bài + {weeklyKpi.weeklyBonusXp} XP lí thuyết/TN
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              Chuỗi ngày đăng nhập (Streak)
            </div>
            <div className="text-2xl font-extrabold text-[#1E1B4B] tabular-nums">
              {weeklyKpi.effectiveStreakCount} ngày
            </div>
            <div className="text-[11px] text-[#9A3412]">
              {weeklyKpi.needsMakeup
                ? 'Đã reset về 0 do tuần trước thiếu KPI'
                : streakSummary.todayCompleted
                  ? 'Đã ghi nhận học tập hôm nay'
                  : 'Học ít nhất 1 bài hôm nay để giữ chuỗi'}
            </div>
          </div>

          <div
            className={`p-4 rounded-2xl border space-y-1 ${
              weeklyKpi.attendanceAchieved
                ? 'bg-emerald-50/80 border-emerald-200'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div
              className={`text-[11px] font-bold uppercase tracking-wider ${
                weeklyKpi.attendanceAchieved ? 'text-emerald-800' : 'text-slate-600'
              }`}
            >
              Điểm chuyên cần quy đổi
            </div>
            <div
              className={`text-2xl font-extrabold tabular-nums ${
                weeklyKpi.attendanceAchieved ? 'text-emerald-700' : 'text-slate-700'
              }`}
            >
              {weeklyKpi.attendanceAchieved
                ? `+${weeklyKpi.convertedAttendanceScore} điểm`
                : '0 điểm'}
            </div>
            <div className="text-[11px] text-slate-600 tabular-nums">
              {weeklyKpi.attendanceAchieved
                ? 'Tự động cộng vào cột chuyên cần tuần'
                : `Đạt ${weeklyKpi.weeklyTarget} XP tuần để nhận +${weeklyKpi.attendanceBonusScore}đ`}
            </div>
          </div>
        </div>

        {/* Color-coded Weekly KPI Progress Bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#1E1B4B]">
              Tiến độ KPI Tuần ({weeklyKpi.progressPct}%)
            </span>
            <span
              className={`font-bold tabular-nums ${
                weeklyKpi.progressBarTone === 'green'
                  ? 'text-emerald-700'
                  : weeklyKpi.progressBarTone === 'orange'
                    ? 'text-[#B45309]'
                    : 'text-[#DC2626]'
              }`}
            >
              {weeklyKpi.attendanceAchieved
                ? `Đã hoàn thành mục tiêu tuần (${weeklyKpi.weeklyXp}/${weeklyKpi.weeklyTarget} XP)`
                : `Còn thiếu ${(weeklyKpi.weeklyTarget - weeklyKpi.weeklyXp).toLocaleString('vi-VN')} XP để đạt chuyên cần`}
            </span>
          </div>
          <div className="h-3.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200/70">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                weeklyKpi.progressBarTone === 'green'
                  ? 'bg-emerald-500'
                  : weeklyKpi.progressBarTone === 'orange'
                    ? 'bg-amber-500'
                    : 'bg-[#DC2626]'
              }`}
              style={{ width: `${weeklyKpi.progressPct}%` }}
            />
          </div>
        </div>

        {/* 7-day streak strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs font-bold text-slate-600">Nhịp độ 7 ngày gần nhất:</span>
          <div className="flex items-center gap-2">
            {streakSummary.days.map((d) => (
              <div key={d.isoDate} className="flex flex-col items-center gap-1">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                    d.completed
                      ? 'bg-emerald-500 border-emerald-600 text-white'
                      : d.isToday
                        ? 'bg-[#EDE9FE] border-[#6D28D9] text-[#6D28D9]'
                        : 'bg-slate-100 border-slate-200 text-slate-400'
                  }`}
                >
                  {d.completed ? '✓' : d.isToday ? '•' : ''}
                </div>
                <span className={`text-[10px] font-bold ${d.isToday ? 'text-[#6D28D9]' : 'text-slate-500'}`}>
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Make-up Assignment Alert & Actionable Tasks when previous week missed KPI */}
        {weeklyKpi.needsMakeup && (
          <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-5 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-extrabold text-[#991B1B]">
                    Cảnh báo chuyên cần: Tuần trước đạt {weeklyKpi.prevWeekXp}/{weeklyKpi.weeklyTarget} XP (Chưa đạt KPI)
                  </div>
                  <p className="text-xs text-[#7F1D1D] leading-relaxed">
                    Chuỗi ngày (Streak) đã bị đặt lại về 0. Bạn cần hoàn thành tối thiểu{' '}
                    <strong>{weeklyKpi.makeupRemainingXp.toLocaleString('vi-VN')} XP</strong> nữa
                    trong tuần này bằng các bài tập bù đắp bên dưới để gỡ trạng thái{' '}
                    <strong>&ldquo;Cần làm bài bù&rdquo;</strong> và khôi phục chuyên cần.
                  </p>
                </div>
              </div>
            </div>

            {makeupTasks.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {makeupTasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3.5 rounded-xl bg-white border border-red-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-extrabold text-[#1E1B4B] truncate">
                        {task.title}
                      </div>
                      <div className="text-[11px] text-slate-600 line-clamp-2">
                        {task.subtitle}
                      </div>
                      <span className="inline-block text-[10px] font-bold text-[#B45309] bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                        {task.rewardHint}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (task.exam) {
                          onRetakeExam(task.exam.id, task.exam.examCode);
                        } else if (task.kind === 'theory_review' && onGoToTheory) {
                          onGoToTheory();
                        } else if (task.kind === 'lab_practice' && onGoToLab) {
                          onGoToLab();
                        } else {
                          onGoToExamRoom();
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                    >
                      Làm bù ngay →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Rank Progression & Honor Badges Showcase */}
      <section className="bg-white border border-indigo-100 rounded-3xl p-6 space-y-5 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.2)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-indigo-50">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${progression.currentRank.badgeBgClass} ${progression.currentRank.badgeBorderClass} ${progression.currentRank.badgeTextClass}`}
            >
              <Trophy className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6D28D9]">
                Danh hiệu hiện tại · Cấp {progression.currentRank.level}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B]">
                {progression.currentRank.title}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {progression.currentRank.tagline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-2xl bg-[#F5F7FF] border border-indigo-100 text-xs space-y-0.5 tabular-nums">
              <div className="text-[#4338CA] font-bold">Tổng kinh nghiệm tích lũy</div>
              <div className="text-2xl font-extrabold text-[#FF5500]">
                {progression.totalXp.toLocaleString('vi-VN')} XP
              </div>
              <div className="text-[11px] text-slate-600">
                {progression.theoryXp} XP lí thuyết · {progression.labXp} XP thí nghiệm ·{' '}
                {progression.examXp} XP làm bài
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowRankRoadmap((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-indigo-200 bg-white text-xs font-bold text-[#5B21B6] hover:bg-indigo-50 cursor-pointer"
            >
              <span>{showRankRoadmap ? 'Ẩn lộ trình cấp bậc' : 'Lộ trình 8 danh hiệu'}</span>
              {showRankRoadmap ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* XP Progress Bar toward Next Rank */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#1E1B4B]">
              {progression.nextRank
                ? `Tiến tới Cấp ${progression.nextRank.level} — ${progression.nextRank.title}`
                : 'Chúc mừng! Bạn đã chinh phục cấp độ huyền thoại.'}
            </span>
            <span className="font-mono font-bold text-[#6D28D9] tabular-nums">
              {progression.nextRank
                ? `${progression.totalXp.toLocaleString('vi-VN')} / ${progression.nextRank.minXp.toLocaleString('vi-VN')} XP (còn ${progression.xpNeededForNext.toLocaleString('vi-VN')} XP để lên Cấp ${progression.nextRank.level})`
                : `${progression.totalXp.toLocaleString('vi-VN')} XP · Đỉnh cao tối thượng`}
            </span>
          </div>
          <div className="h-3 rounded-full bg-indigo-50 overflow-hidden border border-indigo-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#6D28D9] to-[#3B82F6] transition-all duration-500 shadow-sm"
              style={{ width: `${progression.levelProgressPct}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-600 leading-relaxed">
            Cách tính XP: Làm bài đạt từ <strong>5,0 điểm</strong> trở lên nhận{' '}
            <strong>+5 XP/câu đúng</strong> (làm lại đề đã đạt ≥ 8,0 nhận <strong>20% XP</strong>) ·{' '}
            <strong>+25 XP</strong> mỗi dạng lí thuyết (<strong>+50 XP</strong>/chương) ·{' '}
            <strong>+15 XP</strong> mỗi câu thực hành.
          </div>
        </div>

        {/* Unlock Roadmap (Lộ trình Mở khóa Đặc quyền theo Cấp độ) */}
        <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#92400E]">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>🎄 Lộ trình Mở khóa Đặc quyền theo Cấp độ</span>
            </div>
            <span className="text-xs font-bold text-slate-700">
              Cấp hiện tại: <strong className="text-[#6D28D9]">Cấp {progression.currentRank.level}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                levelReq: 2,
                title: 'Khung viền Avatar',
                desc: 'Mở khóa khung Đồng, Bạc, Vàng & Giáng sinh hiển thị trên bảng xếp hạng',
                unlocked: progression.currentRank.level >= 2,
              },
              {
                levelReq: 5,
                title: 'Thẻ Bảo vệ Streak',
                desc: 'Tự động giữ chuỗi 1 ngày nếu bạn lỡ quên đăng nhập',
                unlocked: progression.currentRank.level >= 5,
              },
              {
                levelReq: 8,
                title: 'Thẻ Gợi ý AI',
                desc: 'Mở khóa gợi ý thông minh từ AI khi luyện tập nâng cao',
                unlocked: progression.currentRank.level >= 8,
              },
              {
                levelReq: 10,
                title: 'Cửa hàng Đặc quyền',
                desc: 'Đổi vật phẩm/XP thành phiếu thưởng (Miễn trả bài, Điểm cộng...) để GV duyệt',
                unlocked: progression.currentRank.level >= 10,
              },
            ].map((perk) => {
              const reached = progression.currentRank.level >= perk.levelReq;
              return (
                <div
                  key={perk.levelReq}
                  className={`p-3 rounded-xl border text-xs space-y-1 transition-all ${
                    reached
                      ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-2xs'
                      : 'bg-white/70 border-slate-200 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-extrabold">
                    <span className={reached ? 'text-emerald-800' : 'text-slate-700'}>
                      Cấp {perk.levelReq}+ · {perk.title}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        reached
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {reached ? 'Đã mở khóa 🎄' : 'Chưa đạt'}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug opacity-90">{perk.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {showRankRoadmap && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
            {STUDENT_RANK_TIERS.map((tier) => {
              const reached = progression.totalXp >= tier.minXp;
              const isCurrent = progression.currentRank.level === tier.level;
              return (
                <div
                  key={tier.level}
                  className={`p-3 rounded-2xl border text-xs space-y-1 transition-colors ${
                    isCurrent
                      ? `${tier.badgeBgClass} ${tier.badgeBorderClass} ring-2 ring-[#6D28D9]/30`
                      : reached
                        ? 'bg-[#F5F7FF] border-indigo-200 text-[#1E1B4B]'
                        : 'bg-slate-50/70 border-slate-200 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span>
                      Cấp {tier.level} · {tier.title}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">{tier.minXp} XP</span>
                  </div>
                  <p className="text-[11px] leading-snug opacity-90">{tier.tagline}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Honor Badges */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
              <Star className="w-4 h-4 text-[#FF7A00] fill-[#FF8A00]" />
              <span>
                Huy hiệu danh dự ({progression.unlockedBadgesCount}/{progression.badges.length})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {progression.badges.map((badge) => (
              <div
                key={badge.id}
                className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-colors ${
                  badge.unlocked
                    ? badge.toneClass
                    : 'bg-slate-50/80 border-slate-200 text-slate-500'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    badge.unlocked
                      ? 'bg-white/90 border-black/10'
                      : 'bg-white border-slate-200 text-slate-400'
                  }`}
                >
                  {badge.unlocked ? (
                    <Award className="w-4.5 h-4.5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs truncate">{badge.title}</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/80 border border-black/10 shrink-0 tabular-nums">
                      {badge.progressLabel}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug opacity-90">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {rewardState && onOpenPendingBox && onToggleDoubleXpArmed && onEquipFrame && (
        <StudentRewardBagPanel
          studentName={studentName}
          rewardState={rewardState}
          onOpenPendingBox={onOpenPendingBox}
          onToggleDoubleXpArmed={onToggleDoubleXpArmed}
          onEquipFrame={onEquipFrame}
        />
      )}

      {loading && entries.length === 0 ? (
        <div className="bg-white border border-indigo-100 rounded-3xl p-12 text-center space-y-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#6D28D9] mx-auto" />
          <p className="text-sm text-slate-600">Đang tải nhật ký làm bài và tiến độ học tập...</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white border border-indigo-100 rounded-3xl p-10 text-center space-y-4 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.18)]">
          <div className="w-12 h-12 rounded-2xl bg-[#EDE9FE] text-[#5B21B6] flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-xl font-extrabold text-[#1E1B4B]">
              Chưa có lịch sử làm bài được ghi nhận
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {studentName
                ? `Hãy hoàn thành ít nhất 1 đề kiểm tra dưới tên "${studentName}" để hệ thống tự động ghi chép bảng tiến độ, biểu đồ điểm và phân tích năng lực cho bạn.`
                : 'Hãy chọn lớp & tên của bạn ở mục Phòng thi, hoàn thành bài kiểm tra để lưu nhật ký học tập và xem đánh giá tiến độ tại đây.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToExamRoom}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-sm font-extrabold cursor-pointer shadow-sm"
          >
            <span>Bắt đầu làm bài ngay</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          {/* 4 Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-indigo-100 rounded-2xl p-5 space-y-1.5 shadow-2xs">
              <div className="text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
                Số lần làm bài
              </div>
              <div className="text-3xl font-extrabold text-[#1E1B4B] tabular-nums">
                {metrics.count}
              </div>
              <div className="text-xs text-slate-600 tabular-nums">
                {metrics.seriousCount} bài nghiêm túc
              </div>
            </div>

            <div className="bg-gradient-to-br from-white to-[#FEF3C7]/60 border border-amber-200 rounded-2xl p-5 space-y-1.5 shadow-2xs">
              <div className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                Điểm trung bình (thang 10)
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#1E1B4B] tabular-nums">
                  {metrics.avg10.toFixed(2)}
                </span>
                {metrics.count > 1 && metrics.delta10 !== 0 && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${
                      metrics.delta10 > 0 ? 'text-emerald-700' : 'text-[#B91C1C]'
                    }`}
                  >
                    {metrics.delta10 > 0 ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    {metrics.delta10 > 0 ? `+${metrics.delta10}` : metrics.delta10}
                  </span>
                )}
              </div>
              <div className="text-xs text-[#9A3412]">
                {metrics.count > 1
                  ? 'Hành trình tiến bộ riêng của bạn (lưu ngay trên thiết bị)'
                  : 'Bước khởi đầu — làm thêm bài để xem biểu đồ tiến bộ'}
              </div>
            </div>

            <div className="bg-white border border-indigo-100 rounded-2xl p-5 space-y-1.5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
                <span>Cột mốc tốt nhất</span>
                <Award className="w-4 h-4 text-[#FF7A00]" />
              </div>
              <div className="text-3xl font-extrabold text-[#4F46E5] tabular-nums">
                {metrics.bestEntry ? metrics.bestEntry.score10.toFixed(2) : '0.00'}/10
              </div>
              <div className="text-xs text-slate-600 truncate">
                {metrics.bestEntry?.examTitle || ''}
              </div>
            </div>

            <div className="rounded-2xl p-5 space-y-1.5 border shadow-2xs bg-[#EEF2FF]/70 border-indigo-200">
              <div className="text-xs font-bold uppercase tracking-wider text-[#4338CA]">
                Nhịp độ tập trung
              </div>
              <div className="text-3xl font-extrabold text-[#1E1B4B] tabular-nums">
                {metrics.seriousRate}%
              </div>
              <div className="text-xs text-slate-600 tabular-nums">
                {metrics.perfunctoryCount + metrics.watchCount > 0
                  ? `${metrics.seriousCount} lượt làm chắc · ${metrics.perfunctoryCount + metrics.watchCount} lượt làm hơi nhanh`
                  : 'Bạn đang giữ nhịp độ rất bình tĩnh và chắc chắn'}
              </div>
            </div>
          </div>

          {/* Personalized Physics Topic Statistics & Priority Review Recommendations */}
          {topicReport.topics.length > 0 && (
            <section className="bg-white border border-indigo-100 rounded-3xl p-6 space-y-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-indigo-50">
                <div>
                  <h2 className="text-lg font-extrabold text-[#1E1B4B]">
                    Thống kê theo chuyên đề Vật lí &amp; Gợi ý ưu tiên ôn tập
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Tổng hợp tự động tỉ lệ làm đúng qua {topicReport.totalQuestionsAnalyzed} lượt câu hỏi thuộc {topicReport.topics.length} chuyên đề
                  </p>
                </div>
                {onOpenWrongNotebook && wrongQuestionsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenWrongNotebook()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#4338CA] hover:bg-indigo-100 cursor-pointer tabular-nums"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Mở Sổ tay câu sai ({wrongQuestionsCount} câu)</span>
                  </button>
                )}
              </div>

              {topicReport.priorityRecommendations.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                    Chuyên đề cần ưu tiên ôn tập ngay
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {topicReport.priorityRecommendations.map((rec) => {
                      const isHigh = rec.priority === 'high';
                      return (
                        <div
                          key={rec.topic}
                          className={`p-4 rounded-2xl border space-y-2.5 flex flex-col justify-between ${
                            isHigh
                              ? 'bg-[#FEF2F2]/70 border-[#FECACA]'
                              : 'bg-amber-50/75 border-amber-200'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div
                              className={`text-[11px] font-extrabold uppercase tracking-wider tabular-nums ${
                                isHigh ? 'text-[#B91C1C]' : 'text-[#9A3412]'
                              }`}
                            >
                              {isHigh ? 'Ưu tiên cao' : 'Cần củng cố'} · {rec.accuracyPct}% đúng ({rec.correctCount}/{rec.attemptCount} câu)
                            </div>
                            <h3 className="text-sm font-extrabold text-[#1E1B4B]">
                              {rec.topic}
                            </h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {rec.reason}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {onOpenWrongNotebook && rec.wrongCount > 0 && (
                              <button
                                type="button"
                                onClick={() => onOpenWrongNotebook(rec.topic)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#4F46E5] text-white text-[11px] font-bold hover:bg-[#4338CA] cursor-pointer tabular-nums"
                              >
                                <Sparkles className="w-3 h-3 text-amber-200" />
                                <span>Luyện {rec.wrongCount} câu sai</span>
                              </button>
                            )}
                            {onGoToTheory && (
                              <button
                                type="button"
                                onClick={onGoToTheory}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 bg-white text-[11px] font-bold text-[#4338CA] hover:bg-[#F5F7FF] cursor-pointer"
                              >
                                <span>Ôn lí thuyết</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
                  Tỉ lệ làm đúng từng chuyên đề
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {topicReport.topics.map((stat) => {
                    const barColor =
                      stat.status === 'strong'
                        ? 'bg-emerald-500'
                        : stat.status === 'developing'
                          ? 'bg-amber-500'
                          : 'bg-[#DC2626]';
                    const statusLabel =
                      stat.status === 'strong'
                        ? 'Vững vàng'
                        : stat.status === 'developing'
                          ? 'Đang tiến bộ'
                          : 'Cần ưu tiên ôn';
                    const statusColor =
                      stat.status === 'strong'
                        ? 'text-emerald-700'
                        : stat.status === 'developing'
                          ? 'text-[#B45309]'
                          : 'text-[#B91C1C]';

                    return (
                      <div
                        key={stat.topic}
                        className="p-3.5 rounded-2xl bg-[#FAFBFD] border border-indigo-100 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="font-extrabold text-[#1E1B4B] truncate">
                              {stat.topic}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">·</span>
                            <span className={`font-bold ${statusColor}`}>{statusLabel}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            <span className="font-mono font-bold text-[#4338CA]">
                              {stat.correctCount}/{stat.attemptCount} câu ({stat.accuracyPct}%)
                            </span>
                          </div>
                        </div>

                        <div className="h-2.5 rounded-full bg-indigo-100/80 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${Math.max(stat.accuracyPct, 4)}%` }}
                          />
                        </div>

                        {stat.wrongCount > 0 && onOpenWrongNotebook && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => onOpenWrongNotebook(stat.topic)}
                              className="text-[11px] font-bold text-[#6D28D9] hover:underline cursor-pointer tabular-nums"
                            >
                              Xem {stat.wrongCount} câu sai &amp; luyện 5 bài tương tự →
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Trend Chart + Type Skill Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white border border-indigo-100 rounded-3xl p-6 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#1E1B4B]">
                    Biểu đồ tiến bộ của bạn qua các lần làm bài
                  </h2>
                  <p className="text-xs text-slate-500">
                    Theo dõi hành trình tiến bộ của riêng bạn qua tối đa 12 lần gần nhất (lưu trên thiết bị)
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5]" /> Tập trung
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> Nhịp nhanh
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartPoints.width} ${chartPoints.height}`}
                  className="w-full min-w-[420px] h-48 overflow-visible"
                  role="img"
                  aria-label="Biểu đồ tiến độ điểm qua các lần làm bài"
                >
                  <defs>
                    <linearGradient id="studentProgressGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {[0, 2.5, 5, 7.5, 10].map((tick) => {
                    const y =
                      chartPoints.padT + (1 - tick / 10) * chartPoints.innerH;
                    return (
                      <g key={tick}>
                        <line
                          x1={chartPoints.padL}
                          y1={y}
                          x2={chartPoints.width - chartPoints.padR}
                          y2={y}
                          stroke="#E0E7FF"
                          strokeDasharray={tick === 5 ? '4 3' : undefined}
                        />
                        <text
                          x={chartPoints.padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-500 text-[10px]"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {chartPoints.coords.length > 1 && (
                    <>
                      <path d={chartPoints.areaPath} fill="url(#studentProgressGrad)" />
                      <polyline
                        fill="none"
                        stroke="#4F46E5"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={chartPoints.polyline}
                      />
                    </>
                  )}

                  {chartPoints.coords.map((pt, idx) => {
                    const dotFill =
                      pt.entry.effortLevel === 'serious' ? '#4F46E5' : '#F59E0B';
                    return (
                      <g key={pt.entry.submissionId}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={6}
                          fill="#FFFFFF"
                          stroke={dotFill}
                          strokeWidth="2.5"
                        />
                        <text
                          x={pt.x}
                          y={pt.y - 10}
                          textAnchor="middle"
                          className="fill-[#1E1B4B] text-[10px] font-bold"
                        >
                          {pt.entry.score10.toFixed(1)}
                        </text>
                        <text
                          x={pt.x}
                          y={chartPoints.height - 6}
                          textAnchor="middle"
                          className="fill-slate-500 text-[10px]"
                        >
                          Lần {idx + 1} ({formatDayMonth(pt.entry.submittedAtIso)})
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </section>

            {/* Skill Breakdown by Question Type */}
            <section className="lg:col-span-5 bg-white border border-indigo-100 rounded-3xl p-6 space-y-4 shadow-2xs">
              <div>
                <h2 className="text-lg font-extrabold text-[#1E1B4B]">
                  Năng lực theo dạng câu hỏi
                </h2>
                <p className="text-xs text-slate-500">
                  Tổng hợp độ chắc kiến thức qua các dạng bài bạn đã làm
                </p>
              </div>

              {metrics.typeBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">
                  Chưa có đủ dữ liệu chi tiết theo dạng câu hỏi.
                </p>
              ) : (
                <div className="space-y-3.5 pt-1">
                  {metrics.typeBreakdown.map((item) => {
                    const barColor =
                      item.pct >= 75
                        ? 'bg-gradient-to-r from-[#6D28D9] to-[#4F46E5]'
                        : item.pct >= 50
                          ? 'bg-gradient-to-r from-[#FF8A00] to-[#F59E0B]'
                          : 'bg-[#DC2626]';
                    return (
                      <div key={item.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#1E1B4B]">{item.label}</span>
                          <span className="font-mono text-slate-600 tabular-nums">
                            {formatScore(item.earned)}/{formatScore(item.max)} đ ({item.pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-indigo-50 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${Math.max(item.pct, 3)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* AI Holistic Progress Analysis */}
          <section className="bg-white border border-indigo-100 rounded-3xl p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF7A00]" />
                <h2 className="text-xl font-extrabold text-[#1E1B4B]">
                  AI Phân tích tổng quan tình trạng học tập
                </h2>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void runAiProgressAnalysis()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#5B21B6] hover:bg-[#EDE9FE] disabled:opacity-60 cursor-pointer"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>AI đang tổng hợp...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
                    <span>Phân tích lại tiến độ</span>
                  </>
                )}
              </button>
            </div>

            {aiLoading && !aiProgress ? (
              <div className="p-4 rounded-2xl bg-[#EEF2FF] border border-indigo-200 flex items-center gap-3 text-xs text-[#4338CA]">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>AI đang tổng hợp toàn bộ các lần làm bài để đánh giá tiến độ của bạn...</span>
              </div>
            ) : aiError ? (
              <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#991B1B]">
                <span>{aiError}</span>
                <button
                  type="button"
                  onClick={() => void runAiProgressAnalysis()}
                  className="px-3 py-1 rounded-lg bg-white border border-[#FCA5A5] font-semibold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : aiProgress ? (
              <div className="space-y-3 text-xs sm:text-sm">
                <div className="p-4 rounded-2xl bg-[#FEF3C7]/60 border border-amber-200 space-y-1.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A3412]">
                    Nhận định hiện trạng: {aiProgress.learningStatus}
                  </div>
                  <MathText
                    text={aiProgress.overallAssessment}
                    className="text-[#1E1B4B] leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-[#1E1B4B] space-y-1">
                    <div className="font-extrabold uppercase tracking-wider text-emerald-700">
                      Điểm mạnh cần phát huy
                    </div>
                    <MathText text={aiProgress.strengths} className="leading-relaxed" />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#FEF2F2]/75 border border-[#FECACA] text-[#1E1B4B] space-y-1">
                    <div className="font-extrabold uppercase tracking-wider text-[#B91C1C]">
                      Thói quen &amp; Lỗi lặp lại
                    </div>
                    <MathText text={aiProgress.patternsToFix} className="leading-relaxed" />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#EEF2FF]/80 border border-indigo-200 text-[#1E1B4B] space-y-1">
                    <div className="font-extrabold uppercase tracking-wider text-[#4F46E5]">
                      Mục tiêu lần thi tới
                    </div>
                    <MathText text={aiProgress.nextGoalPlan} className="leading-relaxed" />
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          {/* Attempt Journal List */}
          <section className="bg-white border border-indigo-100 rounded-3xl p-6 space-y-4 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-indigo-50">
              <div>
                <h2 className="text-lg font-extrabold text-[#1E1B4B]">
                  Nhật ký lịch sử làm bài ({filteredJournal.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Tìm kiếm, tải bảng điểm lịch sử hoặc bấm vào từng bài để xem nhận xét AI và lời phê giáo viên.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Tìm tên đề hoặc mã đề..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-indigo-200 bg-[#FAFBFD] text-xs text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportHistoryCsv}
                  disabled={filteredJournal.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#4338CA] hover:bg-indigo-100 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải lịch sử (.csv)</span>
                </button>

                <div className="inline-flex p-1 rounded-xl bg-indigo-50 gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setEffortFilter('all')}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      effortFilter === 'all'
                        ? 'bg-white text-[#5B21B6] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Tất cả ({entries.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEffortFilter('serious')}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      effortFilter === 'serious'
                        ? 'bg-white text-emerald-700 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Tập trung ({metrics.seriousCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEffortFilter('flagged')}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      effortFilter === 'flagged'
                        ? 'bg-white text-[#9A3412] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Cần rà lại ({metrics.perfunctoryCount + metrics.watchCount})
                  </button>
                </div>
              </div>
            </div>

            {filteredJournal.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Không có lần làm bài nào thuộc bộ lọc này.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredJournal.map((entry) => {
                  const isOpen = expandedId === entry.submissionId;
                  const effortMeta = getEffortBadgeMeta(entry.effortLevel);
                  const entryXp = progression.perEntryXp[entry.submissionId];
                  return (
                    <div
                      key={entry.submissionId}
                      className="rounded-2xl border border-indigo-100 bg-[#FAFBFD] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId((prev) =>
                            prev === entry.submissionId ? null : entry.submissionId
                          )
                        }
                        className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#F3F5FF] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#1E1B4B]">
                              {entry.examTitle}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${effortMeta.badgeClass}`}
                            >
                              {effortMeta.label}
                            </span>
                            {entryXp && (
                              <span
                                className={`px-2 py-0.5 rounded-md border text-[11px] font-bold tabular-nums ${
                                  entryXp.xp > 0
                                    ? 'bg-[#FEF3C7] border-amber-300 text-[#9A3412]'
                                    : 'bg-slate-100 border-slate-200 text-slate-500'
                                }`}
                              >
                                {entryXp.xp > 0 ? `+${entryXp.xp} XP` : '0 XP'}
                              </span>
                            )}
                            {entry.status === 'pending_essay' && (
                              <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] border border-amber-300 text-[#9A3412] text-[11px] font-medium">
                                Chờ AI chấm
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatShortDate(entry.submittedAtIso)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDurationMMSS(entry.durationSeconds)}
                            </span>
                            {entry.statsSummary && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-600 font-medium">
                                  Đúng {entry.statsSummary.correctCount}/{entry.statsSummary.totalQuestions} · Hoàn thành {entry.statsSummary.completionRate}%
                                </span>
                              </>
                            )}
                            {entry.violationCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#B91C1C] font-medium">
                                  {entry.violationCount} lần thoát màn hình
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right tabular-nums">
                            <div className="text-xl font-extrabold text-[#4F46E5]">
                              {entry.score10.toFixed(2)}/10
                            </div>
                            <div className="text-[11px] text-slate-500">
                              ({formatScore(entry.totalScore)}/{formatScore(entry.maxScore)} đ)
                            </div>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-slate-500" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-500" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="px-4 pb-4 pt-2 border-t border-indigo-100 bg-white space-y-3 text-xs">
                          {entry.typeStats && entry.typeStats.length > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {entry.typeStats.map((st) => (
                                <div
                                  key={st.type}
                                  className="p-2.5 rounded-xl bg-[#F5F7FF] border border-indigo-100"
                                >
                                  <div className="text-[11px] text-slate-500">
                                    {st.label} ({st.count})
                                  </div>
                                  <div className="font-bold text-[#1E1B4B] mt-0.5 tabular-nums">
                                    {formatScore(st.earned)}/{formatScore(st.max)} đ
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {entry.effortReasons && entry.effortReasons.length > 0 && (
                            <div
                              className={`p-3 rounded-xl border flex items-start gap-2 ${
                                entry.effortLevel === 'perfunctory'
                                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                                  : 'bg-[#FEF3C7] border-amber-300 text-[#9A3412]'
                              }`}
                            >
                              {entry.effortLevel === 'perfunctory' ? (
                                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                              )}
                              <div className="space-y-0.5">
                                <div className="font-semibold">
                                  Lưu ý về cách làm bài:
                                </div>
                                <ul className="list-disc pl-4 space-y-0.5">
                                  {entry.effortReasons.map((reason, rIdx) => (
                                    <li key={rIdx}>{reason}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          )}

                          {entry.teacherComment && (
                            <div className="p-3 rounded-xl bg-[#EEF2FF] border border-indigo-200 text-[#1E1B4B]">
                              <div className="font-bold text-[#4F46E5] mb-0.5 flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Lời phê của giáo viên:</span>
                              </div>
                              <p className="leading-relaxed">{entry.teacherComment}</p>
                            </div>
                          )}

                          {entry.aiReview && (
                            <div className="p-3 rounded-xl bg-[#F5F7FF] border border-indigo-100 space-y-1.5 text-slate-700">
                              <div className="font-bold text-[#5B21B6] flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
                                <span>Nhận xét AI cho lần thi này:</span>
                              </div>
                              <MathText
                                text={entry.aiReview.overallComment}
                                className="leading-relaxed text-[#1E1B4B]"
                              />
                              <MathText
                                text={`Khuyến nghị: ${entry.aiReview.studyPlan}`}
                                className="leading-relaxed text-slate-600"
                              />
                            </div>
                          )}

                          {entryXp && (
                            <div className="p-3 rounded-xl bg-[#FEF3C7]/50 border border-amber-200 text-[#9A3412] space-y-1">
                              <div className="font-bold flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5">
                                  <Trophy className="w-3.5 h-3.5 text-[#D97706]" />
                                  <span>Chi tiết điểm kinh nghiệm (XP):</span>
                                </span>
                                <span className="font-mono font-bold tabular-nums">
                                  +{entryXp.xp} XP
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {entryXp.reasons.map((reason, rIdx) => (
                                  <span
                                    key={rIdx}
                                    className="px-2 py-0.5 rounded bg-white border border-amber-200 text-[11px] text-[#1E1B4B]"
                                  >
                                    {reason}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() => onRetakeExam(entry.examId, entry.examCode)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-indigo-200 bg-indigo-50 text-[#5B21B6] font-bold hover:bg-indigo-100 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Làm lại đề này</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
