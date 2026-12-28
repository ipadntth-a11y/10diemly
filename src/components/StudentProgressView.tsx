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
  Crown,
  Download,
  FlaskConical,
  Layers,
  Loader2,
  Lock,
  Pin,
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
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  Christmas3DChickSanta,
  Christmas3DCrown,
  Christmas3DStar,
  ChristmasCardHollyCorner,
  ChristmasCardSnowCap,
  ChristmasPineGarlandCorner,
} from './Christmas3DIcons';
import {
  ARTWORK_SPECS,
  ChristmasBadgeArtwork,
  ChristmasCertificateIcon,
  ChristmasFullBleedRewardCard,
  getCertificateBadgeArtworkId,
  getHonorBadgeArtworkId,
  getKnowledgeTitleArtworkId,
} from './ChristmasBadgeArtwork';
import {
  getTetCertificateBadgeArt,
  getTetHonorBadgeArt,
  getTetKnowledgeBadgeArt,
  TetBadgeMedallion,
} from './TetBadgeArtwork';
import { TetNameFrameBanner } from './TetNameFrameAssets';
import {
  analyzeStudentProgressWithAi,
  type AnalyzeStudentProgressOutput,
} from '../services/geminiService';
import type { EffortLevel, Exam, StudentJournalEntry, Submission } from '../types';
import { inferExamGrade, normalizeGradeKey } from '../utils/examAssignment';
import { downloadCsvRows } from '../utils/exportReports';
import { formatDurationMMSS, formatScore } from '../utils/formatters';
import { computeTopicStatsFromSubmissions } from '../utils/physicsTopics';
import {
  computeDailyStreakSummary,
  DAILY_STREAK_UPDATED_EVENT,
  getVietnamDateStr,
  resolveActiveStreakDisplay,
} from '../utils/dailyStreak';
import { findMatchingEntryInRoster } from '../utils/googleStudentMatch';
import {
  getNameFrameMeta,
  type PendingMysteryBox,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  computeCertificateBadges,
  computeGradeKnowledgeProgress,
  computeStudentProgression,
  type EvolutionTier,
  getRankForXp,
  LAB_UPDATED_EVENT,
  loadCompletedWorksheetIds,
  loadMasteredFormIds,
  loadSolvedLabIds,
  recalculateStudentTrueXp,
  STUDENT_RANK_TIERS,
  THEORY_UPDATED_EVENT,
} from '../utils/studentGamification';
import {
  buildMakeupTaskSuggestions,
  computeStudentWeeklyKpi,
  DEFAULT_ATTENDANCE_BONUS_SCORE,
  DEFAULT_WEEKLY_XP_TARGET,
  getCurrentWeekWindow,
} from '../utils/weeklyKpi';
import type { ClassRoster } from '../types';
import { MathText } from './MathText';
import { StudentRewardBagPanel } from './StudentRewardBagPanel';
import {
  UnlockCelebrationModal,
  type UnlockCelebrationItem,
} from './UnlockCelebrationModal';
import { StudentAvatarBuilderModal, type AvatarConfig } from './StudentAvatarBuilderModal';
import { StudentAvatarSvg } from './StudentAvatarSvg';
import {
  CANONICAL_CURRICULUM_TRACKS,
  getDiagnosticQuestionsForTrack,
  getTrackIdForGrade,
} from '../data/curriculumTracks';
import {
  loadCurriculumTrack,
  loadStudentCompetencyState,
  persistStudentCompetencyState,
} from '../services/competencyService';
import type {
  CurriculumNode,
  CurriculumTrack,
  StudentCompetencyTrack,
} from '../types';
import {
  createInitialCompetencyTrack,
  resolveXpProfile,
} from '../utils/competencyTrack';
import { CompetencyDualBadges } from './CompetencyDualBadges';
import { CompetencyTrackPanel } from './CompetencyTrackPanel';
import { DiagnosticGatePanel } from './DiagnosticGatePanel';

interface StudentProgressViewProps {
  studentUid?: string | null;
  boundTeacherId?: string | null;
  classJoinCode?: string;
  studentName: string;
  className: string;
  gradeHint?: '10' | '11' | '12' | null;
  studentCode?: string;
  rosterEntryId?: string;
  rawStudentName?: string;
  rawStudentCode?: string;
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
  onPinShowcase?: (patch: {
    pinnedTitleId?: string | null;
    pinnedCertBadgeId?: string | null;
  }) => void;
  onSaveAvatarConfig?: (config: AvatarConfig) => Promise<void> | void;
  onRefresh: () => void;
  onGoToExamRoom: () => void;
  onGoToTheory?: () => void;
  onGoToLab?: () => void;
  onOpenWrongNotebook?: (topic?: string) => void;
  onOpenGuidePrivacy?: () => void;
  onOpenChapter3Workbook?: (lesson?: string) => void;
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

function getEvolutionTierStyle(tier: EvolutionTier, isSupreme?: boolean) {
  if (isSupreme) {
    return {
      pill: 'bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-300 border-amber-500 text-amber-950',
      frame: 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_10px_24px_-10px_rgba(245,158,11,0.55)]',
      shortLabel: 'Tối thượng · 100%',
    };
  }
  if (tier === 'gold') {
    return {
      pill: 'bg-gradient-to-r from-yellow-300 via-amber-300 to-amber-400 border-amber-500 text-amber-950',
      frame: 'border-amber-400 ring-2 ring-amber-400/60 shadow-[0_10px_22px_-10px_rgba(245,158,11,0.5)]',
      shortLabel: 'Vàng · 100%',
    };
  }
  if (tier === 'silver') {
    return {
      pill: 'bg-gradient-to-r from-slate-200 via-white to-slate-300 border-slate-400 text-slate-800',
      frame: 'border-slate-300 ring-2 ring-slate-300/80 shadow-[0_8px_18px_-10px_rgba(100,116,139,0.45)]',
      shortLabel: 'Bạc · 80%',
    };
  }
  if (tier === 'bronze') {
    return {
      pill: 'bg-gradient-to-r from-orange-200 via-amber-200 to-orange-300 border-orange-400 text-orange-950',
      frame: 'border-orange-400 ring-2 ring-orange-400/60 shadow-[0_8px_18px_-10px_rgba(234,88,12,0.4)]',
      shortLabel: 'Đồng · 60%',
    };
  }
  return {
    pill: 'bg-slate-100 border-slate-300 text-slate-600',
    frame: 'border-slate-200 opacity-85',
    shortLabel: 'Chưa đạt 60%',
  };
}

function getHonorBadgeVisualStyle(badgeId: string, unlocked: boolean): {
  gradientClass: string;
  textClass: string;
  subTextClass: string;
  emoji: string;
  forceWhiteLock?: boolean;
} {
  switch (badgeId) {
    case 'streak_3_days':
      return {
        gradientClass:
          'bg-gradient-to-br from-amber-400 via-yellow-400 to-orange-400 border border-amber-500/80',
        textClass: 'text-amber-950',
        subTextClass: 'text-amber-900',
        emoji: '🔥',
      };
    case 'conquered_20_questions':
      return {
        gradientClass:
          'bg-gradient-to-br from-sky-400 via-blue-500 to-blue-600 border border-blue-600/80',
        textClass: 'text-white',
        subTextClass: 'text-sky-100',
        emoji: '🎯',
      };
    case 'theory_scholar':
      return {
        gradientClass:
          'bg-gradient-to-br from-fuchsia-500 via-purple-500 to-indigo-600 border border-purple-600/80',
        textClass: 'text-white',
        subTextClass: 'text-purple-100',
        emoji: '📘',
      };
    case 'chapter_master':
      return {
        gradientClass: unlocked
          ? 'bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 border border-emerald-600/80'
          : 'bg-gradient-to-br from-slate-500 to-slate-600 border border-slate-600/80',
        textClass: 'text-white',
        subTextClass: 'text-slate-100',
        emoji: '🏆',
        forceWhiteLock: !unlocked,
      };
    case 'lab_experimenter':
      return {
        gradientClass: unlocked
          ? 'bg-gradient-to-br from-cyan-500 via-teal-500 to-emerald-600 border border-teal-600/80'
          : 'bg-gradient-to-br from-slate-500 to-slate-600 border border-slate-600/80',
        textClass: 'text-white',
        subTextClass: 'text-slate-100',
        emoji: '🔬',
        forceWhiteLock: !unlocked,
      };
    case 'score_9_plus':
      return {
        gradientClass:
          'bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500 border border-amber-500/80',
        textClass: 'text-amber-950',
        subTextClass: 'text-amber-900',
        emoji: '⭐',
      };
    case 'serious_warrior':
      return {
        gradientClass:
          'bg-gradient-to-br from-red-500 via-rose-600 to-red-700 border border-red-700/80',
        textClass: 'text-white',
        subTextClass: 'text-rose-100',
        emoji: '🛡️',
      };
    case 'teacher_praise':
      return {
        gradientClass:
          'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 border border-amber-500/80',
        textClass: 'text-amber-950',
        subTextClass: 'text-amber-900',
        emoji: '🎅',
      };
    case 'all_rounder_500':
    default:
      return {
        gradientClass:
          'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-400 border border-amber-500/80',
        textClass: 'text-amber-950',
        subTextClass: 'text-amber-900',
        emoji: '⚡',
      };
  }
}

export function StudentProgressView({
  studentUid = null,
  boundTeacherId = null,
  classJoinCode,
  studentName,
  className,
  gradeHint = null,
  studentCode,
  rosterEntryId,
  rawStudentName,
  rawStudentCode,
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
  onPinShowcase,
  onSaveAvatarConfig,
  onRefresh,
  onGoToExamRoom,
  onGoToTheory,
  onGoToLab,
  onOpenWrongNotebook,
  onOpenGuidePrivacy,
  onOpenChapter3Workbook,
  onRetakeExam,
}: StudentProgressViewProps) {
  const { effectiveTheme, themeMeta, examCountdown, triggerTetBloom } = useAppTheme();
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
  const [showGradeTitlesRoadmap, setShowGradeTitlesRoadmap] = useState(false);
  const [unlockQueue, setUnlockQueue] = useState<UnlockCelebrationItem[]>([]);
  const [isAvatarBuilderOpen, setIsAvatarBuilderOpen] = useState(false);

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
      rosterEntryId,
      studentCode: rawStudentCode ?? studentCode,
      studentName: rawStudentName ?? studentName,
    });
  }, [activeClassRoster, rosterEntryId, rawStudentCode, studentCode, rawStudentName, studentName]);

  const streakSummary = useMemo(() => {
    void streakTick;
    const msList = entries
      .map((e) => Date.parse(e.submittedAtIso))
      .filter((ms) => Number.isFinite(ms));
    const addMapTs = (map?: Record<string, number>) => {
      if (!map) return;
      Object.values(map).forEach((ms) => {
        if (typeof ms === 'number' && Number.isFinite(ms) && ms > 0) {
          msList.push(ms);
        }
      });
    };
    addMapTs(rewardState?.theoryAwardedAtById);
    addMapTs(rewardState?.chapterAwardedAtById);
    addMapTs(rewardState?.labAwardedAtById);
    addMapTs(rewardState?.solvedLabAwardedAtById);
    addMapTs(rewardState?.videoAwardedAtById);
    const extraIsoDates: string[] = [];
    if (rewardState?.lastActiveDate) {
      extraIsoDates.push(rewardState.lastActiveDate);
    }
    if (rewardState?.practiceXpDate) {
      extraIsoDates.push(rewardState.practiceXpDate);
    }
    const summary = computeDailyStreakSummary(msList, {
      includeLocalStorage: false,
      extraIsoDates,
    });
    const authoritativeStreak = resolveActiveStreakDisplay(
      rewardState?.streak,
      rewardState?.lastActiveDate
    );
    const todayVn = getVietnamDateStr();
    return {
      ...summary,
      streakCount: Math.max(summary.streakCount, authoritativeStreak),
      todayCompleted: summary.todayCompleted || rewardState?.lastActiveDate === todayVn,
    };
  }, [
    entries,
    streakTick,
    rewardState?.theoryAwardedAtById,
    rewardState?.chapterAwardedAtById,
    rewardState?.labAwardedAtById,
    rewardState?.solvedLabAwardedAtById,
    rewardState?.videoAwardedAtById,
    rewardState?.practiceXpDate,
    rewardState?.streak,
    rewardState?.lastActiveDate,
  ]);

  const rosterEpochIsNewer =
    Number(matchedRosterEntry?.xpResetEpoch || 0) > Number(rewardState?.xpResetEpoch || 0);

  const canonicalDoubleXpIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.doubleXpSubmissionIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.doubleXpSubmissionIds || []),
              ...(rewardState?.doubleXpSubmissionIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.doubleXpSubmissionIds, rewardState?.doubleXpSubmissionIds]
  );

  const doubleXpSubSet = useMemo(
    () => new Set(canonicalDoubleXpIds),
    [canonicalDoubleXpIds]
  );

  const canonicalTheoryIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.awardedTheoryIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.awardedTheoryIds || []),
              ...(rewardState?.awardedTheoryIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.awardedTheoryIds, rewardState?.awardedTheoryIds]
  );

  const canonicalChapterIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.awardedChapterIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.awardedChapterIds || []),
              ...(rewardState?.awardedChapterIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.awardedChapterIds, rewardState?.awardedChapterIds]
  );

  const canonicalLabIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.awardedLabIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.awardedLabIds || []),
              ...(rewardState?.awardedLabIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.awardedLabIds, rewardState?.awardedLabIds]
  );

  const canonicalSolvedLabIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.solvedLabIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.solvedLabIds || []),
              ...(rewardState?.solvedLabIds || []),
              ...Array.from(solvedLabIds),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.solvedLabIds, rewardState?.solvedLabIds, solvedLabIds]
  );

  const canonicalVideoIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.awardedVideoIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.awardedVideoIds || []),
              ...(rewardState?.awardedVideoIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.awardedVideoIds, rewardState?.awardedVideoIds]
  );

  const canonicalMetrics = useMemo(() => {
    const curWeek = getCurrentWeekWindow();
    const weekKey = curWeek.weekKey;
    const rosterPracticeTotal = Math.max(0, Math.round(Number(matchedRosterEntry?.practiceXpTotal || 0)));
    const statePracticeTotal = Math.max(0, Math.round(Number(rewardState?.practiceXpTotal || 0)));
    const rosterPracticeWeek =
      matchedRosterEntry?.practiceXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(matchedRosterEntry?.practiceXpThisWeek || 0)))
        : 0;
    const statePracticeWeek =
      rewardState?.practiceXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(rewardState?.practiceXpThisWeek || 0)))
        : 0;

    const rosterQuestTotal = Math.max(0, Math.round(Number(matchedRosterEntry?.claimedQuestXpTotal || 0)));
    const stateQuestTotal = Math.max(
      0,
      Math.round(Number(rewardState?.quests?.claimedQuestXpTotal || 0))
    );
    const rosterQuestWeek =
      matchedRosterEntry?.claimedQuestWeekKey === weekKey
        ? Math.max(0, Math.round(Number(matchedRosterEntry?.claimedQuestXpThisWeek || 0)))
        : 0;
    const stateQuestWeek =
      rewardState?.quests?.claimedQuestXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(rewardState?.quests?.claimedQuestXpThisWeek || 0)))
        : 0;

    const rosterVideoTotal = Math.max(0, Math.round(Number(matchedRosterEntry?.videoXpTotal || 0)));
    const stateVideoTotal = Math.max(0, Math.round(Number(rewardState?.videoXpTotal || 0)));
    const rosterVideoWeek =
      matchedRosterEntry?.videoXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(matchedRosterEntry?.videoXpThisWeek || 0)))
        : 0;
    const stateVideoWeek =
      rewardState?.videoXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(rewardState?.videoXpThisWeek || 0)))
        : 0;

    const practiceXpTotal = rosterEpochIsNewer
      ? rosterPracticeTotal
      : Math.max(rosterPracticeTotal, statePracticeTotal);
    const practiceXpThisWeek = rosterEpochIsNewer
      ? rosterPracticeWeek
      : Math.max(rosterPracticeWeek, statePracticeWeek);
    const claimedQuestXpTotal = rosterEpochIsNewer
      ? rosterQuestTotal
      : Math.max(rosterQuestTotal, stateQuestTotal);
    const claimedQuestXpThisWeek = rosterEpochIsNewer
      ? rosterQuestWeek
      : Math.max(rosterQuestWeek, stateQuestWeek);
    const videoXpTotal = rosterEpochIsNewer
      ? rosterVideoTotal
      : Math.max(rosterVideoTotal, stateVideoTotal);
    const videoXpThisWeek = rosterEpochIsNewer
      ? rosterVideoWeek
      : Math.max(rosterVideoWeek, stateVideoWeek);

    return recalculateStudentTrueXp({
      entries,
      submissions,
      awardedTheoryIds: canonicalTheoryIds,
      awardedChapterIds: canonicalChapterIds,
      awardedLabIds: canonicalLabIds,
      solvedLabIds: canonicalSolvedLabIds,
      awardedVideoIds: canonicalVideoIds,
      doubleXpSubmissionIds: canonicalDoubleXpIds,
      theoryAwardedAtById: rewardState?.theoryAwardedAtById,
      chapterAwardedAtById: rewardState?.chapterAwardedAtById,
      labAwardedAtById: rewardState?.labAwardedAtById,
      solvedLabAwardedAtById: rewardState?.solvedLabAwardedAtById,
      videoAwardedAtById: rewardState?.videoAwardedAtById,
      practiceXpTotal,
      practiceXpWeekKey: practiceXpThisWeek > 0 ? weekKey : null,
      practiceXpThisWeek,
      practiceXpDate: rewardState?.practiceXpDate ?? null,
      practiceXpToday: rewardState?.practiceXpToday ?? 0,
      claimedQuestXpTotal,
      claimedQuestWeekKey: claimedQuestXpThisWeek > 0 ? weekKey : null,
      claimedQuestXpThisWeek,
      videoXpTotal,
      videoXpWeekKey: videoXpThisWeek > 0 ? weekKey : null,
      videoXpThisWeek,
      grade: gradeHint,
      weeklyTarget,
      currentWeekKey: weekKey,
      currentWeekStartMs: curWeek.startMs,
      currentWeekEndMs: curWeek.endMs,
    });
  }, [
    entries,
    submissions,
    rosterEpochIsNewer,
    matchedRosterEntry,
    canonicalTheoryIds,
    canonicalChapterIds,
    canonicalLabIds,
    canonicalSolvedLabIds,
    canonicalVideoIds,
    canonicalDoubleXpIds,
    rewardState?.theoryAwardedAtById,
    rewardState?.chapterAwardedAtById,
    rewardState?.labAwardedAtById,
    rewardState?.solvedLabAwardedAtById,
    rewardState?.videoAwardedAtById,
    rewardState?.practiceXpTotal,
    rewardState?.practiceXpWeekKey,
    rewardState?.practiceXpThisWeek,
    rewardState?.practiceXpDate,
    rewardState?.practiceXpToday,
    rewardState?.quests?.claimedQuestXpTotal,
    rewardState?.quests?.claimedQuestXpWeekKey,
    rewardState?.quests?.claimedQuestXpThisWeek,
    rewardState?.videoXpTotal,
    rewardState?.videoXpWeekKey,
    rewardState?.videoXpThisWeek,
    gradeHint,
    weeklyTarget,
  ]);

  const baseProgression = useMemo(
    () =>
      computeStudentProgression(
        entries,
        new Set(canonicalMetrics.cleanTheoryIds),
        new Set(canonicalMetrics.cleanSolvedLabIds),
        undefined,
        canonicalMetrics.streak,
        submissions,
        doubleXpSubSet,
        new Set(canonicalMetrics.cleanLabIds),
        gradeHint,
        new Set(canonicalMetrics.cleanTheoryIds),
        new Set(canonicalMetrics.cleanChapterIds),
        new Set(canonicalMetrics.cleanLabIds)
      ),
    [entries, canonicalMetrics, submissions, doubleXpSubSet, gradeHint]
  );

  const weeklyKpi = useMemo(() => {
    const baseKpi = computeStudentWeeklyKpi({
      entries,
      progression: baseProgression,
      weeklyTarget,
      attendanceBonusScore,
      weeklyBonusXp: canonicalMetrics.weeklyBonusXp,
      maxTotalXp: canonicalMetrics.totalXp,
      extraActiveDates: canonicalMetrics.activeDates,
      rawStreakCount: canonicalMetrics.rawStreak,
      todayCompleted: streakSummary.todayCompleted,
    });
    const authoritativeStreak = resolveActiveStreakDisplay(
      rewardState?.streak,
      rewardState?.lastActiveDate
    );
    const mergedStreak = Math.max(canonicalMetrics.streak, authoritativeStreak);
    return {
      ...baseKpi,
      weeklyXp: canonicalMetrics.weeklyXp,
      effectiveStreakCount: mergedStreak,
      rawStreakCount: Math.max(canonicalMetrics.rawStreak, authoritativeStreak),
      prevWeekXp: canonicalMetrics.prevWeekXp,
      needsMakeup: canonicalMetrics.needsMakeup,
      prevWeekMissed: canonicalMetrics.prevWeekMissed,
    };
  }, [
    entries,
    baseProgression,
    weeklyTarget,
    attendanceBonusScore,
    canonicalMetrics,
    streakSummary.todayCompleted,
    rewardState?.streak,
    rewardState?.lastActiveDate,
  ]);

  const progression = useMemo(() => {
    const rankInfo = getRankForXp(canonicalMetrics.totalXp, gradeHint);
    return {
      ...baseProgression,
      ...rankInfo,
      totalXp: canonicalMetrics.totalXp,
      examXp: canonicalMetrics.xpLamBai,
      theoryXp: canonicalMetrics.xpLiThuyet,
      labXp: canonicalMetrics.xpThucHanh,
    };
  }, [baseProgression, canonicalMetrics, gradeHint]);

  // Separate Competency Track & Mandatory Diagnostic Gate per grade
  const compTrackId = useMemo(
    () => getTrackIdForGrade(gradeHint || '12'),
    [gradeHint]
  );
  const [curriculumTrack, setCurriculumTrack] = useState<CurriculumTrack>(
    () => CANONICAL_CURRICULUM_TRACKS[compTrackId]
  );
  const [competencyState, setCompetencyState] = useState<StudentCompetencyTrack>(() =>
    createInitialCompetencyTrack(CANONICAL_CURRICULUM_TRACKS[compTrackId])
  );
  const [competencyNotice, setCompetencyNotice] = useState<string | null>(null);
  const [showCompetencySection, setShowCompetencySection] = useState(true);

  const compXpProfile = useMemo(
    () => resolveXpProfile(progression.totalXp, weeklyKpi.effectiveStreakCount),
    [progression.totalXp, weeklyKpi.effectiveStreakCount]
  );

  useEffect(() => {
    let active = true;
    async function loadComp() {
      try {
        const track = await loadCurriculumTrack(compTrackId);
        const state = await loadStudentCompetencyState({
          studentUid,
          studentKey,
          track,
          xpProfile: compXpProfile,
        });
        if (!active) return;
        setCurriculumTrack(track);
        setCompetencyState(state);
      } catch (err) {
        console.warn('Progress competency load warning:', err);
      }
    }
    void loadComp();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compTrackId, studentUid, studentKey]);

  const diagnosticQuestions = useMemo(
    () => getDiagnosticQuestionsForTrack(curriculumTrack.trackId),
    [curriculumTrack.trackId]
  );
  const isDiagnosticDone = competencyState.diagnosticStatus === 'completed';

  const handlePersistCompetency = async (
    nextState: StudentCompetencyTrack,
    noticeText?: string
  ) => {
    setCompetencyState(nextState);
    const saved = await persistStudentCompetencyState({
      studentUid,
      studentKey,
      studentName: rawStudentName || studentName,
      studentCode: rawStudentCode || studentCode,
      classJoinCode: classJoinCode || activeClassRoster?.joinCode,
      teacherId: boundTeacherId || activeClassRoster?.teacherId,
      track: curriculumTrack,
      competencyTrack: nextState,
      xpProfile: compXpProfile,
    });
    setCompetencyState(saved);
    if (noticeText) {
      setCompetencyNotice(noticeText);
    }
  };

  const handleOpenNodeInWorkbook = (node: CurriculumNode) => {
    if (!onOpenChapter3Workbook) return;
    const m = node.lessonRange.match(/Bài\s+(\d+)/i);
    if (m) {
      onOpenChapter3Workbook(`Bài ${m[1]}`);
    } else {
      onOpenChapter3Workbook();
    }
  };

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

  const studentGrade = useMemo<'10' | '11' | '12'>(() => {
    if (gradeHint) return gradeHint;
    const fromClass = normalizeGradeKey(className);
    if (fromClass) return fromClass;
    const urlParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlExamCode = urlParams?.get('exam') || urlParams?.get('examCode') || '';
    if (urlExamCode) {
      const matched = availableExams.find(
        (e) => e.examCode.toLowerCase() === urlExamCode.toLowerCase()
      );
      const fromExam = (matched ? inferExamGrade(matched) : null) || normalizeGradeKey(urlExamCode);
      if (fromExam) return fromExam;
    }
    for (const entry of entries) {
      const g = normalizeGradeKey(entry.className) || normalizeGradeKey(entry.examTitle);
      if (g) return g;
    }
    return '12';
  }, [gradeHint, className, availableExams, entries]);

  const gradeKnowledge = useMemo(
    () =>
      computeGradeKnowledgeProgress({
        grade: studentGrade,
        progression,
        entries,
        topicStats: topicReport.topics,
        masteredIds,
      }),
    [studentGrade, progression, entries, topicReport.topics, masteredIds]
  );

  const certificateBadges = useMemo(
    () =>
      computeCertificateBadges({
        progression,
        entries,
        submissions,
        streakCount: weeklyKpi.effectiveStreakCount,
      }),
    [progression, entries, submissions, weeklyKpi.effectiveStreakCount]
  );

  const activePinnedTitle = useMemo(() => {
    if (rewardState?.pinnedTitleId) {
      const found = gradeKnowledge.titles.find(
        (t) => t.id === rewardState.pinnedTitleId && t.tier !== 'locked'
      );
      if (found) return found;
    }
    return gradeKnowledge.currentTitle;
  }, [rewardState?.pinnedTitleId, gradeKnowledge]);

  const featuredCertBadge = useMemo(() => {
    if (rewardState?.pinnedCertBadgeId) {
      const found = certificateBadges.find(
        (b) => b.id === rewardState.pinnedCertBadgeId && b.tier !== 'locked'
      );
      if (found) return found;
    }
    const tierRank: Record<EvolutionTier, number> = {
      locked: 0,
      bronze: 1,
      silver: 2,
      gold: 3,
    };
    const unlocked = [...certificateBadges]
      .filter((b) => b.tier !== 'locked')
      .sort((a, b) => tierRank[b.tier] - tierRank[a.tier] || b.pct - a.pct);
    return unlocked[0] ?? null;
  }, [rewardState?.pinnedCertBadgeId, certificateBadges]);

  const topHonorBadge = useMemo(
    () => progression.badges.find((b) => b.unlocked) ?? null,
    [progression.badges]
  );

  // Unlock celebration detector with localStorage baseline guard
  useEffect(() => {
    if (loading) return;
    if (entries.length === 0 && progression.totalXp === 0) return;
    const tierRank = (t: EvolutionTier, isSup?: boolean) =>
      isSup ? 4 : t === 'gold' ? 3 : t === 'silver' ? 2 : t === 'bronze' ? 1 : 0;

    const storageKey = `diem10_unlock_seen_v1_${(studentKey || 'guest').replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    )}_${studentGrade}`;

    const currentSnapshot: {
      titles: Record<string, number>;
      certs: Record<string, number>;
    } = {
      titles: {},
      certs: {},
    };
    gradeKnowledge.titles.forEach((t) => {
      currentSnapshot.titles[t.id] = tierRank(t.tier, t.isSupreme);
    });
    certificateBadges.forEach((c) => {
      currentSnapshot.certs[c.id] = tierRank(c.tier, false);
    });

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        window.localStorage.setItem(storageKey, JSON.stringify(currentSnapshot));
        return;
      }
      const prev = JSON.parse(raw) as {
        titles?: Record<string, number>;
        certs?: Record<string, number>;
      };
      const newItems: UnlockCelebrationItem[] = [];

      gradeKnowledge.titles.forEach((t) => {
        const curRank = currentSnapshot.titles[t.id] ?? 0;
        const prevRank = prev.titles?.[t.id] ?? 0;
        if (curRank > prevRank && t.tier !== 'locked') {
          newItems.push({
            key: `title_${t.id}_${curRank}`,
            kind: 'title',
            id: t.id,
            title: t.displayTitle,
            subtitle: `Danh hiệu Kiến thức Khối ${studentGrade} · ${t.focusDomain}`,
            description: t.isSupreme
              ? `Xuất sắc! Em đã chạm đỉnh Tối thượng Khối ${studentGrade}. Hãy ghim danh hiệu này lên Bảng thi đua lớp!`
              : `Em đã đạt bậc ${t.tierLabel} cho danh hiệu "${t.displayTitle}". Tiếp tục luyện tập để tiến hóa lên bậc cao hơn nhé!`,
            emoji: t.emoji,
            tier: t.tier,
            isSupreme: t.isSupreme,
          });
        }
      });

      certificateBadges.forEach((c) => {
        const curRank = currentSnapshot.certs[c.id] ?? 0;
        const prevRank = prev.certs?.[c.id] ?? 0;
        if (curRank > prevRank && c.tier !== 'locked') {
          newItems.push({
            key: `cert_${c.id}_${curRank}`,
            kind: 'certificate',
            id: c.id,
            title: c.title,
            subtitle: `Huy hiệu Chứng nhận · ${c.domain}`,
            description: `Chúc mừng em đã chứng nhận năng lực "${c.domain}" ở bậc ${c.tierLabel} (${c.progressLabel}).`,
            emoji: c.emoji,
            tier: c.tier,
          });
        }
      });

      if (newItems.length > 0) {
        window.localStorage.setItem(storageKey, JSON.stringify(currentSnapshot));
        triggerTetBloom();
        setUnlockQueue((q) => {
          const existingKeys = new Set(q.map((x) => x.key));
          const merged = [...q];
          newItems.forEach((it) => {
            if (!existingKeys.has(it.key)) merged.push(it);
          });
          return merged;
        });
      }
    } catch {
      // Ignore storage failure
    }
  }, [
    loading,
    entries.length,
    progression.totalXp,
    studentKey,
    studentGrade,
    gradeKnowledge,
    certificateBadges,
    triggerTetBloom,
  ]);

  const activeUnlockModal = unlockQueue[0] ?? null;

  return (
    <div className="space-y-6">
      <UnlockCelebrationModal
        item={activeUnlockModal}
        isPinned={
          activeUnlockModal
            ? activeUnlockModal.kind === 'title'
              ? rewardState?.pinnedTitleId === activeUnlockModal.id
              : rewardState?.pinnedCertBadgeId === activeUnlockModal.id
            : false
        }
        onPin={() => {
          if (!activeUnlockModal || !onPinShowcase) return;
          if (activeUnlockModal.kind === 'title') {
            onPinShowcase({ pinnedTitleId: activeUnlockModal.id });
          } else {
            onPinShowcase({ pinnedCertBadgeId: activeUnlockModal.id });
          }
        }}
        onClose={() => setUnlockQueue((q) => q.slice(1))}
      />

      {/* 3-Tier Recognition Header Banner */}
      <section className="relative overflow-hidden theme-student-hero christmas-card-frame border-2 border-white rounded-3xl p-5 sm:p-7 space-y-5 shadow-[0_14px_34px_-14px_rgba(79,70,229,0.25)]">
        {effectiveTheme === 'christmas' && (
          <>
            <ChristmasPineGarlandCorner
              side="left"
              className="absolute -top-1 -left-2 w-24 h-14 opacity-90 z-10"
            />
            <ChristmasPineGarlandCorner
              side="right"
              className="absolute -top-1 -right-2 w-24 h-14 opacity-90 z-10"
            />
          </>
        )}

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[11px] font-extrabold tracking-[0.08em] uppercase"
                style={{ color: 'var(--student-accent-primary)' }}
              >
                Hệ thống Ghi nhận 3 Tầng · Tiến độ &amp; Danh hiệu
              </span>
              <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${statusToneStyle}`}>
                {metrics.statusLabel}
              </span>
              {effectiveTheme === 'exam' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-700 text-white text-xs font-bold tabular-nums">
                  🎯 {examCountdown.label}: {examCountdown.statusText}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {equippedFrame ? (
                effectiveTheme === 'tet' ? (
                  <TetNameFrameBanner
                    frame={equippedFrame}
                    name={studentName || 'Học sinh'}
                    subtext={`${equippedFrame.shortTag} · Cấp ${progression.currentRank.level}`}
                    avatarConfig={rewardState?.avatarConfig}
                    level={progression.currentRank.level}
                    size="lg"
                  />
                ) : (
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
                )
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
              <span className="px-2 py-0.5 rounded-md bg-white/85 border border-indigo-200 font-extrabold text-[#4338CA] text-xs">
                Khối {studentGrade}
              </span>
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
              <span>{metrics.count} bài đã nộp</span>
              <span aria-hidden="true">·</span>
              <span>
                {progression.masteredFormsCount}/{progression.totalFormsCount} dạng lí thuyết
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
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
        </div>

        {/* 3 Distinct Recognition Tiers */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Tier 1: Account Level (3-year XP) */}
          <div
            className={`relative overflow-hidden rounded-2xl text-white p-4 shadow-md flex flex-col justify-between gap-2.5 ${
              effectiveTheme === 'tet'
                ? 'bg-gradient-to-br from-[#8F1D1D] via-[#B4251E] to-[#6E1212] border border-[#E8B84E]/80'
                : 'bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 border-t-4 border-t-white/90'
            }`}
          >
            {effectiveTheme === 'christmas' && (
              <div className="absolute inset-y-0 right-0 pointer-events-none opacity-95">
                <ChristmasBadgeArtwork
                  artworkId="santa_chick_medal"
                  className="h-full"
                  fadeEdge="left"
                />
              </div>
            )}
            {effectiveTheme === 'tet' && (
              <div className="absolute inset-y-0 right-2 flex items-center pointer-events-none opacity-95">
                <TetBadgeMedallion
                  src="/assets/aistudio/tet_badges/honor_all_rounder.png"
                  className="w-20 h-20"
                />
              </div>
            )}
            <div
              className={`relative z-10 flex items-start justify-between gap-2 ${
                effectiveTheme === 'christmas'
                  ? 'pr-24'
                  : effectiveTheme === 'tet'
                    ? 'pr-20'
                    : ''
              }`}
            >
              <div className="space-y-0.5">
                <div
                  className={`text-[10px] font-extrabold uppercase tracking-wider ${
                    effectiveTheme === 'tet' ? 'text-[#FDE68A]' : 'text-indigo-100'
                  }`}
                >
                  Tầng 1 · Cấp độ Tài khoản (3 năm)
                </div>
                <div className="text-lg font-extrabold leading-snug">
                  Cấp {progression.currentRank.level} · {progression.currentRank.title}
                </div>
              </div>
              {effectiveTheme !== 'christmas' && effectiveTheme !== 'tet' && (
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5 text-amber-300" />
                </div>
              )}
            </div>
            <div className="relative z-10 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                <span className="text-amber-200">
                  {progression.totalXp.toLocaleString('vi-VN')} XP tích lũy
                </span>
                <span className={effectiveTheme === 'tet' ? 'text-[#FEF3C7]' : 'text-indigo-100'}>
                  {progression.nextRank
                    ? `Còn ${progression.xpNeededForNext} XP → Cấp ${progression.nextRank.level}`
                    : 'Đỉnh cao'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 transition-all duration-500"
                  style={{ width: `${Math.max(6, progression.levelProgressPct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Tier 2: Current Grade Knowledge Title */}
          {(() => {
            const titleStyle = getEvolutionTierStyle(
              activePinnedTitle.tier,
              activePinnedTitle.isSupreme
            );
            const tetKnowledgeArt = getTetKnowledgeBadgeArt(activePinnedTitle.id);
            return (
              <div
                className={`relative overflow-hidden rounded-2xl text-white p-4 shadow-md flex flex-col justify-between gap-2.5 ${
                  effectiveTheme === 'tet'
                    ? 'bg-gradient-to-br from-[#A84308] via-[#CF6A11] to-[#7D2B05] border border-[#FDE68A]/80'
                    : 'bg-gradient-to-br from-amber-400 via-orange-400 to-red-500 border-t-4 border-t-white/90'
                }`}
              >
                {effectiveTheme === 'christmas' && (
                  <div className="absolute inset-y-0 right-0 pointer-events-none opacity-90">
                    <ChristmasBadgeArtwork
                      artworkId={getKnowledgeTitleArtworkId(activePinnedTitle.id)}
                      className="h-full"
                      fadeEdge="left"
                    />
                  </div>
                )}
                {effectiveTheme === 'tet' && (
                  <div className="absolute inset-y-0 right-2 flex items-center pointer-events-none opacity-95">
                    <TetBadgeMedallion
                      src={tetKnowledgeArt.src}
                      className="w-20 h-20"
                    />
                  </div>
                )}
                <div
                  className={`relative z-10 flex items-start justify-between gap-2 ${
                    effectiveTheme === 'christmas' || effectiveTheme === 'tet' ? 'pr-20' : ''
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-50">
                      Tầng 2 · Danh hiệu Kiến thức Khối {studentGrade}
                    </div>
                    <div className="text-lg font-extrabold leading-snug text-white">
                      {effectiveTheme === 'christmas' || effectiveTheme === 'tet'
                        ? activePinnedTitle.displayTitle
                        : `${activePinnedTitle.emoji} ${activePinnedTitle.displayTitle}`}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 ${titleStyle.pill}`}
                  >
                    {titleStyle.shortLabel}
                  </span>
                </div>
                <div className="relative z-10 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold tabular-nums text-amber-50">
                    <span>{activePinnedTitle.focusDomain}</span>
                    <span>
                      {gradeKnowledge.unlockedCount}/10 danh hiệu · {activePinnedTitle.pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-black/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-500"
                      style={{ width: `${Math.max(6, activePinnedTitle.pct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Tier 3: Featured Special Badge + Frame */}
          <div
            className={`relative overflow-hidden rounded-2xl text-white p-4 shadow-md flex flex-col justify-between gap-2.5 ${
              effectiveTheme === 'tet'
                ? 'bg-gradient-to-br from-[#0F5243] via-[#136F5B] to-[#083B30] border border-[#E8B84E]/80'
                : 'bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 border-t-4 border-t-white/90'
            }`}
          >
            {effectiveTheme === 'christmas' && (
              <div className="absolute inset-y-0 right-0 pointer-events-none opacity-90">
                <ChristmasBadgeArtwork
                  artworkId={
                    featuredCertBadge
                      ? getCertificateBadgeArtworkId(featuredCertBadge.id)
                      : topHonorBadge
                        ? getHonorBadgeArtworkId(topHonorBadge.id)
                        : 'honor_score_9'
                  }
                  className="h-full"
                  fadeEdge="left"
                />
              </div>
            )}
            {effectiveTheme === 'tet' && (
              <div className="absolute inset-y-0 right-2 flex items-center pointer-events-none opacity-95">
                <TetBadgeMedallion
                  src={
                    featuredCertBadge
                      ? getTetCertificateBadgeArt(featuredCertBadge.id).src
                      : topHonorBadge
                        ? getTetHonorBadgeArt(topHonorBadge.id).src
                        : '/assets/aistudio/tet_badges/honor_score_9.png'
                  }
                  className="w-20 h-20"
                />
              </div>
            )}
            <div
              className={`relative z-10 flex items-start justify-between gap-2 ${
                effectiveTheme === 'christmas' || effectiveTheme === 'tet' ? 'pr-20' : ''
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-100">
                  Tầng 3 · Huy hiệu Đặc biệt Nổi bật
                </div>
                <div className="text-lg font-extrabold leading-snug">
                  {featuredCertBadge
                    ? effectiveTheme === 'christmas' || effectiveTheme === 'tet'
                      ? featuredCertBadge.title
                      : `${featuredCertBadge.emoji} ${featuredCertBadge.title}`
                    : topHonorBadge
                      ? effectiveTheme === 'christmas' || effectiveTheme === 'tet'
                        ? topHonorBadge.title
                        : `${getHonorBadgeVisualStyle(topHonorBadge.id, true).emoji} ${topHonorBadge.title}`
                      : effectiveTheme === 'christmas' || effectiveTheme === 'tet'
                        ? 'Chinh phục Chứng nhận đầu tiên'
                        : '🏅 Chinh phục Chứng nhận đầu tiên'}
                </div>
              </div>
              {featuredCertBadge && (
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 ${
                    getEvolutionTierStyle(featuredCertBadge.tier).pill
                  }`}
                >
                  {getEvolutionTierStyle(featuredCertBadge.tier).shortLabel}
                </span>
              )}
            </div>
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-50 font-semibold">
              <span>
                {featuredCertBadge
                  ? `${featuredCertBadge.domain} · ${featuredCertBadge.progressLabel}`
                  : topHonorBadge
                    ? topHonorBadge.progressLabel
                    : 'Đạt 60% ở bất kì chứng nhận nào để mở khóa'}
              </span>
              {equippedFrame && (
                <span className="px-2 py-0.5 rounded-full bg-white/20 border border-white/30 text-[10px] font-extrabold text-white">
                  Khung: {equippedFrame.shortTag}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dual Axis: XP (Effort) vs Competency Track & Mandatory Diagnostic Gate */}
      <section className="space-y-3.5">
        <CompetencyDualBadges
          track={curriculumTrack}
          competency={competencyState}
          xpProfile={compXpProfile}
          onOpenRoadmap={() => setShowCompetencySection((prev) => !prev)}
        />

        {competencyNotice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-bold text-emerald-900 flex items-center justify-between gap-2">
            <span>{competencyNotice}</span>
            <button
              type="button"
              onClick={() => setCompetencyNotice(null)}
              className="underline cursor-pointer shrink-0"
            >
              Đóng
            </button>
          </div>
        )}

        {showCompetencySection && (
          <div className="rounded-3xl bg-[#FFFDF7] border border-[#E2CFAF] p-5 sm:p-6 shadow-[0_12px_28px_-16px_rgba(74,42,16,0.28)]">
            {!isDiagnosticDone ? (
              <DiagnosticGatePanel
                track={curriculumTrack}
                questions={diagnosticQuestions}
                xpProfile={compXpProfile}
                studentId={studentUid || rawStudentCode || studentCode || studentKey}
                onCompleteDiagnostic={async (nextCompetency, summary) => {
                  await handlePersistCompetency(
                    nextCompetency,
                    `Đã hoàn thành bài chẩn đoán đầu vào (${summary.overallScorePct}%) và cập nhật vị trí nấc Khối ${curriculumTrack.grade}!`
                  );
                }}
              />
            ) : (
              <CompetencyTrackPanel
                track={curriculumTrack}
                competency={competencyState}
                xpProfile={compXpProfile}
                onUpdateCompetency={handlePersistCompetency}
                onSelectNodeForWorkbook={
                  curriculumTrack.grade === '12' && onOpenChapter3Workbook
                    ? handleOpenNodeInWorkbook
                    : undefined
                }
              />
            )}
          </div>
        )}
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
      <section className="relative overflow-hidden bg-white border border-indigo-100 christmas-card-frame rounded-3xl p-6 space-y-5 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.2)]">
        {effectiveTheme === 'christmas' && (
          <>
            <ChristmasPineGarlandCorner
              side="left"
              className="absolute -top-1 -left-2 w-24 h-14 opacity-90 z-10"
            />
            <ChristmasPineGarlandCorner
              side="right"
              className="absolute -top-1 -right-2 w-24 h-14 opacity-90 z-10"
            />
          </>
        )}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-indigo-50">
          <div className="flex items-start gap-3.5">
            {effectiveTheme === 'christmas' ? (
              <div
                role="button"
                tabIndex={0}
                title="Bấm để tự tạo Avatar cá nhân ✨"
                onClick={() => setIsAvatarBuilderOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsAvatarBuilderOpen(true);
                  }
                }}
                className={`relative w-[76px] h-[78px] shrink-0 cursor-pointer hover:scale-105 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-full ${equippedFrame ? equippedFrame.avatarRingClass : ''}`}
              >
                {rewardState?.avatarConfig ? (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden shadow-inner pointer-events-none select-none z-0 bg-[#FFF7ED]"
                    style={{ top: '52.5%', left: '50.2%', width: '58%', height: '57%' }}
                  >
                    <StudentAvatarSvg config={rewardState.avatarConfig} className="w-full h-full" />
                  </div>
                ) : null}
                <img
                  src="/assets/aistudio/frames/profile_avatar_frame.png"
                  alt=""
                  aria-hidden="true"
                  className="relative z-10 w-full h-full object-contain pointer-events-none select-none"
                />
                {!rewardState?.avatarConfig && (
                  <span
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2 text-lg font-extrabold text-white drop-shadow-[0_1px_2px_rgba(124,45,18,0.45)] pointer-events-none select-none"
                    style={{ top: '52.5%', left: '50.2%' }}
                  >
                    {(studentName || 'H').trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() || 'H'}
                  </span>
                )}
                <span
                  className="absolute z-20 -translate-x-1/2 -translate-y-1/2 text-[9px] font-extrabold tracking-tight text-[#5C3A06] uppercase whitespace-nowrap leading-none pointer-events-none select-none"
                  style={{ top: '88.5%', left: '49%' }}
                >
                  Cấp {progression.currentRank.level}
                </span>
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                title="Bấm để tự tạo Avatar cá nhân ✨"
                onClick={() => setIsAvatarBuilderOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsAvatarBuilderOpen(true);
                  }
                }}
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${progression.currentRank.badgeBgClass} ${progression.currentRank.badgeBorderClass} ${progression.currentRank.badgeTextClass}`}
              >
                {rewardState?.avatarConfig ? (
                  <StudentAvatarSvg config={rewardState.avatarConfig} className="w-full h-full" />
                ) : (
                  <Trophy className="w-6 h-6" />
                )}
              </div>
            )}
            <div className="space-y-1">
              <div
                className="text-[11px] font-extrabold uppercase tracking-[0.08em]"
                style={{
                  color:
                    effectiveTheme === 'christmas' ? '#B45309' : '#6D28D9',
                }}
              >
                Danh hiệu hiện tại · Cấp {progression.currentRank.level}
              </div>
              {effectiveTheme === 'christmas' ? (
                <div className="relative inline-flex w-[212px] h-[49px] max-w-full my-0.5">
                  <img
                    src="/assets/aistudio/frames/profile_title_pill.png"
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-fill pointer-events-none select-none"
                  />
                  <h2 className="absolute inset-0 pl-[23%] pr-[8%] flex items-center justify-center text-xs sm:text-[13px] font-extrabold text-[#451A03] truncate">
                    {progression.currentRank.title}
                  </h2>
                </div>
              ) : (
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] flex items-center gap-2">
                  <span>{progression.currentRank.title}</span>
                </h2>
              )}
              <p className="text-xs text-slate-600 leading-relaxed">
                {progression.currentRank.tagline}
              </p>
            </div>
            {effectiveTheme === 'christmas' && (
              <Christmas3DChickSanta className="w-13 h-13 shrink-0 hidden sm:block ml-1" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              className={`px-4 py-2.5 rounded-2xl border text-xs space-y-0.5 tabular-nums ${
                effectiveTheme === 'christmas'
                  ? 'bg-gradient-to-br from-[#F0F9FF] via-[#FFFDF9] to-[#FEF2F2] border-red-200/80'
                  : 'bg-[#F5F7FF] border-indigo-100'
              }`}
            >
              <div className="text-[#4338CA] font-bold">Tổng kinh nghiệm tích lũy</div>
              <div
                className={`text-2xl font-extrabold ${
                  effectiveTheme === 'christmas' ? 'text-[#DC2626]' : 'text-[#FF5500]'
                }`}
              >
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
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-bold cursor-pointer ${
                effectiveTheme === 'christmas'
                  ? 'border-amber-300 bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] text-[#92400E] hover:brightness-98 shadow-2xs'
                  : 'border-indigo-200 bg-white text-[#5B21B6] hover:bg-indigo-50'
              }`}
            >
              {effectiveTheme === 'christmas' && (
                <Christmas3DCrown className="w-4 h-4 shrink-0" />
              )}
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
            <span
              className={`font-mono font-bold tabular-nums ${
                effectiveTheme === 'christmas' ? 'text-[#B91C1C]' : 'text-[#6D28D9]'
              }`}
            >
              {progression.nextRank
                ? `${progression.totalXp.toLocaleString('vi-VN')} / ${progression.nextRank.minXp.toLocaleString('vi-VN')} XP (còn ${progression.xpNeededForNext.toLocaleString('vi-VN')} XP để lên Cấp ${progression.nextRank.level})`
                : `${progression.totalXp.toLocaleString('vi-VN')} XP · Đỉnh cao tối thượng`}
            </span>
          </div>
          <div className="relative flex items-center gap-1.5">
            <div className="flex-1 h-3.5 rounded-full bg-indigo-50 overflow-hidden border border-indigo-100">
              <div
                className="h-full rounded-full theme-student-xp-bar transition-all duration-500 shadow-sm"
                style={{ width: `${progression.levelProgressPct}%` }}
              />
            </div>
            {effectiveTheme === 'christmas' && (
              <Christmas3DStar className="w-6 h-6 shrink-0 -ml-3 drop-shadow-xs" />
            )}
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
              <span>
                {effectiveTheme !== 'default' ? `${themeMeta.giftBoxEmoji} ` : ''}
                Lộ trình Mở khóa Đặc quyền theo Cấp độ
              </span>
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
                artworkId: 'gift_avatar_frame' as const,
                unlocked: progression.currentRank.level >= 2,
              },
              {
                levelReq: 5,
                title: 'Thẻ Bảo vệ Streak',
                desc: 'Tự động giữ chuỗi 1 ngày nếu bạn lỡ quên đăng nhập',
                artworkId: 'gift_streak_shield' as const,
                unlocked: progression.currentRank.level >= 5,
              },
              {
                levelReq: 8,
                title: 'Thẻ Gợi ý AI',
                desc: 'Mở khóa gợi ý thông minh từ AI khi luyện tập nâng cao',
                artworkId: 'gift_ai_hint' as const,
                unlocked: progression.currentRank.level >= 8,
              },
              {
                levelReq: 10,
                title: 'Cửa hàng Đặc quyền',
                desc: 'Đổi vật phẩm/XP thành phiếu thưởng (Miễn trả bài, Điểm cộng...) để GV duyệt',
                artworkId: 'gift_voucher_bonus' as const,
                unlocked: progression.currentRank.level >= 10,
              },
            ].map((perk) => {
              const reached = progression.currentRank.level >= perk.levelReq;
              if (effectiveTheme === 'christmas') {
                return (
                  <ChristmasFullBleedRewardCard
                    key={perk.levelReq}
                    artworkId={perk.artworkId}
                    locked={!reached}
                    topRightPill={
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold shadow-xs ${
                          reached
                            ? 'bg-emerald-600 text-white border-white/70'
                            : 'bg-slate-900/85 text-slate-100 border-white/30'
                        }`}
                      >
                        {reached ? 'Đã mở khóa 🎄' : `Cấp ${perk.levelReq}+`}
                      </span>
                    }
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs sm:text-sm font-extrabold leading-snug">
                        Cấp {perk.levelReq}+ · {perk.title}
                      </div>
                      <p className="text-[11px] opacity-90 leading-snug line-clamp-2">
                        {perk.desc}
                      </p>
                    </div>
                    <div
                      className={`w-full py-1.5 px-3 rounded-xl text-[11px] font-extrabold ${
                        reached
                          ? 'bg-gradient-to-r from-[#FEF08A] via-[#FDE047] to-[#FACC15] text-[#451A03] shadow-xs'
                          : 'bg-slate-950/55 border border-white/25 text-white'
                      }`}
                    >
                      {reached ? 'Đã kích hoạt đặc quyền ✓' : `Đạt Cấp ${perk.levelReq} để mở`}
                    </div>
                  </ChristmasFullBleedRewardCard>
                );
              }
              return (
                <div
                  key={perk.levelReq}
                  className={`p-3 rounded-xl border text-xs flex flex-col gap-2.5 transition-all ${
                    reached
                      ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-2xs'
                      : 'bg-white/70 border-slate-200 text-slate-500'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 font-extrabold">
                      <span className={reached ? 'text-emerald-800' : 'text-slate-700'}>
                        Cấp {perk.levelReq}+ · {perk.title}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          reached
                            ? 'bg-emerald-200 text-emerald-900'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {reached ? 'Đã mở khóa' : 'Chưa đạt'}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug opacity-90">{perk.desc}</p>
                  </div>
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

        {/* Grade Knowledge Titles (10 Titles by Grade with Bronze/Silver/Gold Evolution) */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
              {effectiveTheme === 'christmas' ? (
                <Christmas3DCrown className="w-4.5 h-4.5 shrink-0" />
              ) : (
                <Crown className="w-4 h-4 shrink-0 text-[#B45309]" />
              )}
              <span>
                10 Danh hiệu Kiến thức Khối {studentGrade} ({gradeKnowledge.unlockedCount}/10 đã mở ·{' '}
                {gradeKnowledge.goldCount} Vàng)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowGradeTitlesRoadmap((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-extrabold text-amber-950 cursor-pointer"
            >
              <span>{showGradeTitlesRoadmap ? 'Thu gọn danh sách' : 'Xem đủ 10 Danh hiệu & Ghim'}</span>
              {showGradeTitlesRoadmap ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div
            className={`grid gap-3 ${
              showGradeTitlesRoadmap
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
            }`}
          >
            {(showGradeTitlesRoadmap
              ? gradeKnowledge.titles
              : gradeKnowledge.titles.slice(0, 5)
            ).map((item) => {
              const tStyle = getEvolutionTierStyle(item.tier, item.isSupreme);
              const unlocked = item.tier !== 'locked';
              const isPinned = rewardState?.pinnedTitleId === item.id;
              const titleArtId = getKnowledgeTitleArtworkId(item.id);
              const titleSpec = ARTWORK_SPECS[titleArtId];

              if (effectiveTheme === 'tet') {
                const tetKnowledge = getTetKnowledgeBadgeArt(item.id);
                return (
                  <div
                    key={item.id}
                    className={`relative overflow-hidden rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 min-h-[250px] transition-all ${
                      tetKnowledge.cardBgClass
                    } ${tetKnowledge.darkText ? 'text-[#3B2814]' : 'text-white'} ${
                      unlocked
                        ? 'shadow-[0_10px_22px_-10px_rgba(120,24,18,0.42)] hover:-translate-y-0.5'
                        : 'opacity-90'
                    }`}
                  >
                    <img
                      src="/assets/aistudio/tet/card_blossom_corner.png"
                      alt=""
                      aria-hidden="true"
                      className={`pointer-events-none select-none absolute -top-2 -right-2 w-16 h-auto object-contain ${
                        tetKnowledge.darkText ? 'mix-blend-multiply opacity-65' : 'opacity-25'
                      }`}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide ${
                          tetKnowledge.darkText
                            ? 'bg-[#7A1812]/12 text-[#7A1812] border border-[#D99E1F]/40'
                            : 'bg-black/30 text-[#FEF3C7] border border-white/25'
                        }`}
                      >
                        #{item.order} · K{item.grade}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${tStyle.pill}`}
                      >
                        {tStyle.shortLabel}
                      </span>
                    </div>

                    <div className="relative z-10 flex justify-center py-0.5">
                      <TetBadgeMedallion
                        src={tetKnowledge.src}
                        alt={item.displayTitle}
                        className="w-24 h-24"
                        locked={!unlocked}
                        showLockBadge={!unlocked}
                      />
                    </div>

                    <div className="relative z-10 space-y-2 text-center">
                      <div className="space-y-0.5">
                        <div className="font-extrabold text-xs leading-snug">
                          {item.displayTitle}
                        </div>
                        <p
                          className={`text-[10.5px] leading-snug line-clamp-1 ${
                            tetKnowledge.darkText ? 'text-[#7A6245]' : 'text-white/85'
                          }`}
                        >
                          {item.focusDomain}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <div
                          className={`flex justify-between text-[10px] font-bold tabular-nums ${
                            tetKnowledge.darkText ? 'text-[#6F5B42]' : 'text-white/90'
                          }`}
                        >
                          <span>60% · 80% · 100%</span>
                          <span>{item.pct}%</span>
                        </div>
                        <div
                          className={`h-1.5 rounded-full overflow-hidden ${
                            tetKnowledge.darkText ? 'bg-black/10' : 'bg-black/25'
                          }`}
                        >
                          <div
                            className={`h-full rounded-full ${
                              item.tier === 'gold'
                                ? 'bg-amber-300'
                                : item.tier === 'silver'
                                  ? 'bg-slate-200'
                                  : item.tier === 'bronze'
                                    ? 'bg-orange-300'
                                    : tetKnowledge.darkText
                                      ? 'bg-[#B45309]'
                                      : 'bg-[#FDE68A]'
                            }`}
                            style={{ width: `${Math.max(4, item.pct)}%` }}
                          />
                        </div>
                      </div>

                      {unlocked && onPinShowcase ? (
                        <button
                          type="button"
                          onClick={() =>
                            onPinShowcase({ pinnedTitleId: isPinned ? null : item.id })
                          }
                          className={`w-full py-1 px-2 rounded-lg text-[10px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                            isPinned
                              ? 'bg-[#DC2626] text-white shadow-xs'
                              : tetKnowledge.darkText
                                ? 'bg-white/90 border border-[#D99E1F]/50 text-[#5C3A06] hover:bg-amber-100'
                                : 'bg-white/95 text-[#5C3A06] hover:bg-amber-100 shadow-xs'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                          <span>{isPinned ? 'Đang ghim trên BXH' : 'Ghim cạnh tên'}</span>
                        </button>
                      ) : (
                        <div
                          className={`text-[10px] font-bold text-center ${
                            tetKnowledge.darkText ? 'text-[#7A6245]' : 'text-white/85'
                          }`}
                        >
                          Đạt 60% để mở bậc Đồng
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              if (effectiveTheme === 'christmas') {
                return (
                  <div
                    key={item.id}
                    className={`relative overflow-hidden rounded-2xl border-2 flex flex-col justify-between min-h-[235px] transition-all ${
                      titleSpec.darkText
                        ? 'text-[#1E1B4B] border-amber-300'
                        : 'text-white border-white/80'
                    } ${unlocked ? 'shadow-md hover:-translate-y-0.5' : 'opacity-90 border-slate-300'}`}
                    style={{
                      background: titleSpec.bgGradient,
                    }}
                  >
                    {/* Full-bleed edge-to-edge card artwork */}
                    <div className="relative w-full">
                      <ChristmasBadgeArtwork
                        artworkId={titleArtId}
                        className="w-full"
                        fadeEdge="bottom"
                        locked={!unlocked}
                        showLockBadge={!unlocked}
                      />
                      <div className="absolute top-2 left-2 right-2 z-20 flex items-center justify-between gap-1">
                        <span className="px-2 py-0.5 rounded-full bg-slate-950/75 text-white text-[10px] font-extrabold tracking-wide">
                          #{item.order} · K{item.grade}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${tStyle.pill}`}
                        >
                          {tStyle.shortLabel}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`relative z-10 -mt-7 px-3 pb-3 pt-4 flex-1 flex flex-col justify-between gap-2 ${
                        titleSpec.darkText
                          ? 'bg-gradient-to-t from-[#fbf3e0] via-[#fbf3e0]/95 to-transparent'
                          : 'bg-gradient-to-t from-black/65 via-black/35 to-transparent'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="font-extrabold text-xs leading-snug drop-shadow-2xs">
                          {item.displayTitle}
                        </div>
                        <p className="text-[11px] opacity-85 leading-snug line-clamp-1">
                          {item.focusDomain}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-bold tabular-nums opacity-90">
                            <span>60% · 80% · 100%</span>
                            <span>{item.pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-black/20 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                item.tier === 'gold'
                                  ? 'bg-amber-300'
                                  : item.tier === 'silver'
                                    ? 'bg-slate-200'
                                    : item.tier === 'bronze'
                                      ? 'bg-orange-300'
                                      : 'bg-white/80'
                              }`}
                              style={{ width: `${Math.max(4, item.pct)}%` }}
                            />
                          </div>
                        </div>

                        {unlocked && onPinShowcase ? (
                          <button
                            type="button"
                            onClick={() =>
                              onPinShowcase({ pinnedTitleId: isPinned ? null : item.id })
                            }
                            className={`w-full py-1 px-2 rounded-lg text-[10px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                              isPinned
                                ? 'bg-[#DC2626] text-white shadow-xs'
                                : 'bg-white/95 text-[#451A03] hover:bg-amber-100 shadow-xs'
                            }`}
                          >
                            <Pin className="w-3 h-3" />
                            <span>{isPinned ? 'Đang ghim trên BXH' : 'Ghim cạnh tên'}</span>
                          </button>
                        ) : (
                          <div className="text-[10px] font-bold text-center opacity-85">
                            Đạt 60% để mở bậc Đồng
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className={`relative rounded-xl border p-3.5 border-t-4 border-t-white/90 flex flex-col justify-between gap-2.5 transition-all ${
                    item.isSupreme
                      ? 'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-400 text-amber-950 shadow-md'
                      : unlocked
                        ? 'bg-gradient-to-br from-amber-50 via-white to-yellow-50 text-[#1E1B4B] shadow-sm'
                        : 'bg-slate-100/90 text-slate-600'
                  } ${tStyle.frame}`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                        #{item.order} · Khối {item.grade}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${tStyle.pill}`}
                      >
                        {tStyle.shortLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                        {item.emoji}
                      </span>
                      <div className="font-extrabold text-xs leading-snug">
                        {item.displayTitle}
                      </div>
                    </div>
                    <p className="text-[11px] opacity-80 leading-snug">{item.focusDomain}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold tabular-nums opacity-85">
                        <span>Đồng 60% · Bạc 80% · Vàng 100%</span>
                        <span>{item.pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.tier === 'gold'
                              ? 'bg-amber-500'
                              : item.tier === 'silver'
                                ? 'bg-slate-500'
                                : item.tier === 'bronze'
                                  ? 'bg-orange-500'
                                  : 'bg-indigo-400'
                          }`}
                          style={{ width: `${Math.max(4, item.pct)}%` }}
                        />
                      </div>
                    </div>

                    {unlocked && onPinShowcase ? (
                      <button
                        type="button"
                        onClick={() =>
                          onPinShowcase({ pinnedTitleId: isPinned ? null : item.id })
                        }
                        className={`w-full py-1 px-2 rounded-lg text-[10px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          isPinned
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-white/90 border border-amber-300 text-amber-950 hover:bg-amber-100'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                        <span>{isPinned ? 'Đang ghim trên BXH' : 'Ghim cạnh tên'}</span>
                      </button>
                    ) : (
                      <div className="text-[10px] font-bold text-center opacity-75">
                        Đạt 60% để mở bậc Đồng
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Certificate Badges Collection (6 Domains) */}
        <div className="space-y-3 pt-2 border-t border-indigo-50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
              <Award className="w-4 h-4 text-[#DC2626]" />
              <span>
                Bộ sưu tập Huy hiệu Chứng nhận ({certificateBadges.filter((b) => b.tier !== 'locked').length}/{certificateBadges.length} chứng nhận)
              </span>
            </div>
            <span className="text-[11px] font-semibold text-slate-600">
              Ghim 1 Danh hiệu + 1 Huy hiệu để tỏa sáng trên Bảng thi đua lớp
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {certificateBadges.map((cert) => {
              const cStyle = getEvolutionTierStyle(cert.tier);
              const unlocked = cert.tier !== 'locked';
              const isPinned = rewardState?.pinnedCertBadgeId === cert.id;
              const christmasGradientMap: Record<string, string> = {
                cert_graph: 'bg-gradient-to-br from-sky-500 to-indigo-600',
                cert_calc: 'bg-gradient-to-br from-amber-500 to-orange-600',
                cert_lab: 'bg-gradient-to-br from-teal-500 to-emerald-600',
                cert_diligence: 'bg-gradient-to-br from-rose-500 to-pink-600',
                cert_theory: 'bg-gradient-to-br from-purple-500 to-indigo-600',
                cert_exam: 'bg-gradient-to-br from-yellow-500 to-amber-600',
              };
              const tetCert = getTetCertificateBadgeArt(cert.id);
              const cardGradientClass =
                effectiveTheme === 'tet'
                  ? tetCert.cardBgClass
                  : effectiveTheme === 'christmas'
                    ? christmasGradientMap[cert.id] || cert.gradientClass
                    : cert.gradientClass;
              return (
                <div key={cert.id} className="relative overflow-visible">
                  {effectiveTheme === 'christmas' && (
                    <>
                      <ChristmasCardHollyCorner className="absolute -top-2 -left-2 w-7 h-7 -rotate-6 z-20" />
                      <ChristmasCardSnowCap className="absolute -top-1.5 right-3 w-16 h-4 z-20" />
                    </>
                  )}
                  <div
                    className={`relative overflow-hidden rounded-2xl p-4 text-white flex flex-col justify-between gap-3 transition-transform h-full shadow-md ${cardGradientClass} ${
                      effectiveTheme === 'tet'
                        ? 'border'
                        : effectiveTheme === 'christmas'
                          ? 'border border-white/25'
                          : `border-t-4 border-t-white/90 ${cStyle.frame}`
                    } ${unlocked ? 'hover:-translate-y-0.5' : 'opacity-95'}`}
                  >
                    {effectiveTheme === 'tet' && (
                      <img
                        src="/assets/aistudio/tet/card_blossom_corner.png"
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute -top-2 -right-2 w-20 h-auto object-contain opacity-25"
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {effectiveTheme === 'tet' ? (
                          <TetBadgeMedallion
                            src={tetCert.src}
                            alt={cert.title}
                            className="w-16 h-16"
                            locked={!unlocked}
                            showLockBadge={!unlocked}
                          />
                        ) : effectiveTheme === 'christmas' ? (
                          <ChristmasCertificateIcon
                            certId={cert.id}
                            alt={cert.title}
                            className="w-14 h-14"
                            locked={!unlocked}
                          />
                        ) : (
                          <div className="relative w-12 h-12 rounded-full bg-white/20 ring-2 ring-white/50 shadow-lg flex items-center justify-center text-2xl shrink-0">
                            <span aria-hidden="true">{cert.emoji}</span>
                            {!unlocked && (
                              <span
                                aria-hidden="true"
                                className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-slate-900/90 border border-white flex items-center justify-center"
                              >
                                <Lock className="w-2.5 h-2.5 text-white" />
                              </span>
                            )}
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/90 whitespace-nowrap truncate">
                            {cert.domain}
                          </div>
                          <div className="text-sm font-extrabold leading-snug text-white drop-shadow-2xs">
                            {cert.title}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 whitespace-nowrap ${cStyle.pill}`}
                      >
                        {cStyle.shortLabel}
                      </span>
                    </div>

                    <p className="relative z-10 text-[11px] text-white/95 leading-snug">{cert.description}</p>

                    <div className="relative z-10 space-y-2">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold tabular-nums text-white/95">
                          <span>{cert.progressLabel}</span>
                          <span>{cert.pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-black/20 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-white transition-all duration-500"
                            style={{ width: `${Math.max(4, cert.pct)}%` }}
                          />
                        </div>
                      </div>

                      {unlocked && onPinShowcase ? (
                        <button
                          type="button"
                          onClick={() =>
                            onPinShowcase({ pinnedCertBadgeId: isPinned ? null : cert.id })
                          }
                          className={`w-full py-1.5 px-3 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs ${
                            isPinned
                              ? 'bg-white text-[#DC2626]'
                              : 'bg-white/20 hover:bg-white/30 text-white border border-white/55'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                          <span>{isPinned ? 'Đang ghim trên Bảng thi đua' : 'Ghim lên Bảng thi đua'}</span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-white/15 border border-white/40 text-[11px] font-extrabold text-white shadow-xs">
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>Đạt 60% để nhận chứng nhận Đồng</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Honor Badges — Vibrant 5-Column Vertical Gradient Grid */}
        <div className="space-y-3 pt-2 border-t border-indigo-50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
              <Star className="w-4 h-4 text-[#FF7A00] fill-[#FF8A00]" />
              <span>
                Huy hiệu danh dự ({progression.unlockedBadgesCount}/{progression.badges.length})
              </span>
            </div>
          </div>

          <div
            className={`grid gap-3 ${
              effectiveTheme === 'christmas' || effectiveTheme === 'tet'
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-2 md:grid-cols-5'
            }`}
          >
            {progression.badges.map((badge) => {
              const vStyle = getHonorBadgeVisualStyle(badge.id, badge.unlocked);
              const honorArtId = getHonorBadgeArtworkId(badge.id);
              const honorSpec = ARTWORK_SPECS[honorArtId];

              if (effectiveTheme === 'tet') {
                const tetHonor = getTetHonorBadgeArt(badge.id);
                return (
                  <div
                    key={badge.id}
                    title={badge.description}
                    className={`relative overflow-hidden rounded-2xl border p-3.5 shadow-sm flex items-center gap-3 min-h-[144px] h-full transition-transform ${
                      tetHonor.cardBgClass
                    } ${tetHonor.darkText ? 'text-[#3B2814]' : 'text-white'} ${
                      badge.unlocked
                        ? 'shadow-[0_10px_22px_-12px_rgba(120,24,18,0.4)] hover:-translate-y-0.5'
                        : 'opacity-85'
                    }`}
                  >
                    <img
                      src="/assets/aistudio/tet/card_blossom_corner.png"
                      alt=""
                      aria-hidden="true"
                      className={`pointer-events-none select-none absolute -top-2 -right-2 w-16 h-auto object-contain ${
                        tetHonor.darkText ? 'mix-blend-multiply opacity-60' : 'opacity-25'
                      }`}
                    />
                    <TetBadgeMedallion
                      src={tetHonor.src}
                      alt={badge.title}
                      className="w-20 h-20 z-10"
                      locked={!badge.unlocked}
                      showLockBadge={!badge.unlocked}
                    />
                    <div className="relative z-10 min-w-0 flex-1 flex flex-col justify-between gap-1.5 h-full">
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="font-extrabold text-xs sm:text-[13px] leading-snug">
                          {badge.title}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 border ${
                            badge.unlocked
                              ? 'bg-emerald-600 text-white border-emerald-400/70'
                              : tetHonor.darkText
                                ? 'bg-[#7A6245]/15 text-[#5C4527] border-[#BFA888]'
                                : 'bg-black/35 text-white/90 border-white/25'
                          }`}
                        >
                          {!badge.unlocked && <Lock className="w-2.5 h-2.5" />}
                          <span>{badge.unlocked ? 'ĐÃ ĐẠT' : 'CHƯA ĐẠT'}</span>
                        </span>
                      </div>

                      <p
                        className={`text-[11px] leading-snug line-clamp-2 ${
                          tetHonor.darkText ? 'text-[#6F5B42]' : 'text-white/90'
                        }`}
                      >
                        {badge.description}
                      </p>

                      <div
                        className={`text-[11px] font-extrabold tabular-nums ${
                          tetHonor.darkText ? 'text-[#9A3412]' : 'text-[#FDE68A]'
                        }`}
                      >
                        {badge.progressLabel}
                      </div>
                    </div>
                  </div>
                );
              }

              if (effectiveTheme === 'christmas') {
                return (
                  <div
                    key={badge.id}
                    title={badge.description}
                    className="relative overflow-visible"
                  >
                    <ChristmasCardHollyCorner className="absolute -top-2 -left-2 w-7 h-7 -rotate-6 z-20" />
                    <ChristmasCardSnowCap className="absolute -top-1.5 right-3 w-16 h-4 z-20" />
                    <div
                      className={`relative overflow-hidden rounded-2xl border-2 shadow-sm flex flex-col justify-between min-h-[150px] h-full transition-transform ${
                        badge.unlocked
                          ? 'border-amber-300/90 hover:-translate-y-0.5 shadow-md'
                          : 'border-slate-200 opacity-90'
                      }`}
                      style={{ background: honorSpec.bgGradient }}
                    >
                      {/* Full-bleed left medallion + snow + bow + banner */}
                      <div className="absolute inset-y-0 left-0 pointer-events-none">
                        <ChristmasBadgeArtwork
                          artworkId={honorArtId}
                          className="h-full"
                          fadeEdge="right"
                          locked={!badge.unlocked}
                        />
                      </div>

                      <div className="relative z-10 pl-[46%] p-3.5 flex-1 flex flex-col justify-between gap-2">
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="font-extrabold text-xs sm:text-[13px] leading-snug text-[#1E1B4B]">
                            {badge.title}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 border ${
                              badge.unlocked
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : 'bg-slate-200 text-slate-700 border-slate-300'
                            }`}
                          >
                            {!badge.unlocked && <Lock className="w-2.5 h-2.5" />}
                            <span>{badge.unlocked ? 'ĐÃ ĐẠT' : 'CHƯA ĐẠT'}</span>
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                          {badge.description}
                        </p>

                        <div className="flex items-center justify-between text-[11px] font-extrabold tabular-nums text-[#9A3412]">
                          <span>{badge.progressLabel}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={badge.id}
                  title={badge.description}
                  className={`relative overflow-hidden p-3.5 pt-4 border-t-4 border-t-white/90 rounded-xl shadow-md flex flex-col items-center justify-between text-center min-h-[178px] transition-transform ${
                    vStyle.gradientClass
                  } ${vStyle.textClass} ${
                    badge.unlocked ? 'hover:-translate-y-1' : 'opacity-80'
                  }`}
                >
                  {badge.unlocked && (
                    <span className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded-full bg-emerald-600 text-white border border-white/85 text-[9px] font-extrabold tracking-wide shadow-xs">
                      ĐÃ ĐẠT
                    </span>
                  )}

                  <div className="mt-1 w-full flex items-center justify-center">
                    {vStyle.forceWhiteLock ? (
                      <div className="w-13 h-13 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center shadow-inner">
                        <Lock className="w-6 h-6 text-white" />
                      </div>
                    ) : !badge.unlocked ? (
                      <div className="w-13 h-13 rounded-2xl bg-black/15 border border-white/30 flex items-center justify-center">
                        <Lock className="w-6 h-6 text-white" />
                      </div>
                    ) : (
                      <div className="w-13 h-13 rounded-2xl bg-white/85 border border-white flex items-center justify-center text-2xl shadow-sm">
                        <span aria-hidden="true">{vStyle.emoji}</span>
                      </div>
                    )}
                  </div>

                  <div className="w-full space-y-1 mt-2">
                    <div className="font-extrabold text-xs sm:text-[13px] leading-snug break-words">
                      {badge.title}
                    </div>
                    <div
                      className={`text-[11px] font-bold tabular-nums ${vStyle.subTextClass}`}
                    >
                      {badge.progressLabel}
                    </div>
                  </div>
                </div>
              );
            })}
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

      <StudentAvatarBuilderModal
        isOpen={isAvatarBuilderOpen}
        onClose={() => setIsAvatarBuilderOpen(false)}
        studentName={studentName}
        level={progression.currentRank.level}
        rankTitle={progression.currentRank.title}
        initialConfig={rewardState?.avatarConfig}
        equippedFrameId={rewardState?.equippedFrameId ?? null}
        unlockedFrameIds={rewardState?.unlockedFrameIds}
        onSave={async (config) => {
          if (onSaveAvatarConfig) {
            await onSaveAvatarConfig(config);
          }
        }}
      />
    </div>
  );
}
