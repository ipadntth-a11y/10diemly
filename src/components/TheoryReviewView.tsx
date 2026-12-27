import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  FileText,
  Flame,
  GraduationCap,
  HelpCircle,
  Layers,
  List,
  Loader2,
  Maximize2,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  GRADE_CURRICULUM_PACKS,
  type PhysicsGradeId,
} from '../data/physicsTheoryCurriculum';
import {
  getMiniQuizPassThreshold,
  getMiniQuizQuestionsForForm,
  type TheoryMiniQuizQuestion,
} from '../data/theoryMiniQuizBank';
import {
  getChapterTheme,
  getTopicIllustration,
} from '../data/theoryVisualThemes';
import type {
  TheoryChapter,
  TheoryForm,
  TheoryTopic,
} from '../data/vatLi12TheoryData';
import type { ReferenceMaterial, StudentJournalEntry } from '../types';
import { resolveActiveStreakDisplay } from '../utils/dailyStreak';
import {
  awardTheoryQuizCompletion,
  loadStudentRewardState,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  computeStudentProgression,
  loadMasteredFormIds,
  THEORY_UPDATED_EVENT,
} from '../utils/studentGamification';
import { MathText } from './MathText';
import { TheoryInteractiveLabPanel } from './TheoryInteractiveLabPanel';

interface TheoryReviewViewProps {
  referenceMaterials?: ReferenceMaterial[];
  roleLabel?: 'teacher' | 'student';
  entries?: StudentJournalEntry[];
  initialGrade?: PhysicsGradeId;
  onOpenProgress?: () => void;
  studentKey?: string;
  awardedTheoryIds?: string[];
  awardedChapterIds?: string[];
  onTheoryQuizCompleted?: (nextRewardState: StudentRewardState) => void;
  onOpenChapter3Workbook?: (lesson?: string) => void;
}

function formMatchesQuery(form: TheoryForm, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (
    form.code.toLowerCase().includes(q) ||
    form.title.toLowerCase().includes(q) ||
    form.recognition.toLowerCase().includes(q)
  ) {
    return true;
  }
  if (form.corePoints.some((pt) => pt.toLowerCase().includes(q))) return true;
  if (form.pitfalls.some((pt) => pt.toLowerCase().includes(q))) return true;
  if (
    form.formulas.some(
      (f) =>
        f.label.toLowerCase().includes(q) ||
        f.variables.toLowerCase().includes(q) ||
        (f.condition || '').toLowerCase().includes(q)
    )
  ) {
    return true;
  }
  if (
    form.tables?.some(
      (tb) =>
        tb.title.toLowerCase().includes(q) ||
        tb.rows.some((row) => row.some((cell) => cell.toLowerCase().includes(q)))
    )
  ) {
    return true;
  }
  return false;
}

function topicMatchesQuery(topic: TheoryTopic, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (
    topic.order.toLowerCase().includes(q) ||
    topic.title.toLowerCase().includes(q) ||
    topic.summary.toLowerCase().includes(q)
  ) {
    return true;
  }
  return topic.forms.some((f) => formMatchesQuery(f, q));
}

export function TheoryReviewView({
  referenceMaterials = [],
  roleLabel = 'teacher',
  entries = [],
  initialGrade = '12',
  onOpenProgress,
  studentKey = 'guest',
  awardedTheoryIds = [],
  awardedChapterIds = [],
  onTheoryQuizCompleted,
  onOpenChapter3Workbook,
}: TheoryReviewViewProps) {
  const { effectiveTheme } = useAppTheme();
  const isTet = effectiveTheme === 'tet';

  const [activeGrade, setActiveGrade] = useState<PhysicsGradeId>(initialGrade);
  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    GRADE_CURRICULUM_PACKS[initialGrade].chapters[0]?.topics[0]?.id || ''
  );
  const [activeFormFilterId, setActiveFormFilterId] = useState<string | null>(null);
  const [isTocOpen, setIsTocOpen] = useState(false);

  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => loadMasteredFormIds());
  const [needsReviewIds, setNeedsReviewIds] = useState<Set<string>>(() => new Set());
  const [showRefSummaries, setShowRefSummaries] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [quickPickByQuestionId, setQuickPickByQuestionId] = useState<
    Record<string, number | boolean>
  >({});

  const [localStreakCount, setLocalStreakCount] = useState<number>(() => {
    const r = loadStudentRewardState(studentKey);
    return resolveActiveStreakDisplay(r.streak, r.lastActiveDate);
  });

  const [xpRewardBanner, setXpRewardBanner] = useState<{
    xpGained: number;
    formTitle: string;
    newRankTitle?: string;
    chapterBonus?: boolean;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [activeQuizModal, setActiveQuizModal] = useState<{
    form: TheoryForm;
    chapter: TheoryChapter;
    questions: TheoryMiniQuizQuestion[];
  } | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number | boolean>>({});
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizResult, setQuizResult] = useState<{
    submitted: boolean;
    correctCount: number;
    totalCount: number;
    requiredCount: number;
    passed: boolean;
    xpGained: number;
    alreadyAwarded: boolean;
    chapterBonus: boolean;
    newRankTitle?: string;
  } | null>(null);

  const [zoomedIllustration, setZoomedIllustration] = useState<{
    src: string;
    alt: string;
    title: string;
    subtitle: string;
  } | null>(null);

  useEffect(() => {
    setActiveGrade(initialGrade);
    setSelectedChapterId('all');
    setActiveFormFilterId(null);
    setSelectedTopicId(
      GRADE_CURRICULUM_PACKS[initialGrade].chapters[0]?.topics[0]?.id || ''
    );
  }, [initialGrade]);

  useEffect(() => {
    const r = loadStudentRewardState(studentKey);
    setLocalStreakCount(resolveActiveStreakDisplay(r.streak, r.lastActiveDate));
  }, [studentKey, awardedTheoryIds.length, awardedChapterIds.length]);

  useEffect(() => {
    const syncMastered = () => {
      setMasteredIds(loadMasteredFormIds());
      const r = loadStudentRewardState(studentKey);
      setLocalStreakCount(resolveActiveStreakDisplay(r.streak, r.lastActiveDate));
    };
    window.addEventListener(THEORY_UPDATED_EVENT, syncMastered);
    window.addEventListener('storage', syncMastered);
    return () => {
      window.removeEventListener(THEORY_UPDATED_EVENT, syncMastered);
      window.removeEventListener('storage', syncMastered);
    };
  }, [studentKey]);

  const awardedTheorySet = useMemo(
    () => new Set(awardedTheoryIds),
    [awardedTheoryIds]
  );
  const awardedChapterSet = useMemo(
    () => new Set(awardedChapterIds),
    [awardedChapterIds]
  );
  const completedIds = useMemo(
    () => new Set([...masteredIds, ...awardedTheorySet]),
    [masteredIds, awardedTheorySet]
  );

  const activeGradeMeta = GRADE_CURRICULUM_PACKS[activeGrade];
  const gradeChapters = activeGradeMeta.chapters;

  const progression = useMemo(
    () =>
      computeStudentProgression(
        entries,
        completedIds,
        undefined,
        undefined,
        0,
        undefined,
        undefined,
        undefined,
        activeGrade,
        awardedTheorySet,
        awardedChapterSet
      ),
    [entries, completedIds, activeGrade, awardedTheorySet, awardedChapterSet]
  );

  const gradeFormStats = useMemo(() => {
    const allIds = gradeChapters.flatMap((ch) =>
      ch.topics.flatMap((t) => t.forms.map((f) => f.id))
    );
    const done = allIds.filter((id) => completedIds.has(id)).length;
    return {
      total: allIds.length,
      done,
      pct: allIds.length > 0 ? Math.round((done / allIds.length) * 100) : 0,
    };
  }, [gradeChapters, completedIds]);

  const handleSelectGrade = (grade: PhysicsGradeId) => {
    setActiveGrade(grade);
    setSelectedChapterId('all');
    setActiveFormFilterId(null);
    const firstTopic = GRADE_CURRICULUM_PACKS[grade].chapters[0]?.topics[0]?.id || '';
    setSelectedTopicId(firstTopic);
  };

  const filteredChapters = useMemo(() => {
    const baseChapters: TheoryChapter[] =
      selectedChapterId === 'all'
        ? gradeChapters
        : gradeChapters.filter((ch) => ch.id === selectedChapterId);

    const q = searchQuery.trim();
    if (!q) return baseChapters;

    return baseChapters
      .map((ch) => {
        const matchedTopics = ch.topics
          .filter((t) => topicMatchesQuery(t, q))
          .map((t) => {
            const matchedForms = t.forms.filter((f) => formMatchesQuery(f, q));
            return {
              ...t,
              forms: matchedForms.length > 0 ? matchedForms : t.forms,
            };
          });
        return { ...ch, topics: matchedTopics };
      })
      .filter((ch) => ch.topics.length > 0);
  }, [gradeChapters, selectedChapterId, searchQuery]);

  const otherGradeSearchMatches = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return (['10', '11', '12'] as PhysicsGradeId[])
      .filter((g) => g !== activeGrade)
      .map((g) => {
        const pack = GRADE_CURRICULUM_PACKS[g];
        const count = pack.chapters.reduce(
          (sum, ch) => sum + ch.topics.filter((t) => topicMatchesQuery(t, q)).length,
          0
        );
        return { grade: g, label: pack.label, count };
      })
      .filter((item) => item.count > 0);
  }, [activeGrade, searchQuery]);

  const flatVisibleTopics = useMemo(
    () =>
      filteredChapters.flatMap((ch) =>
        ch.topics.map((topic) => ({
          chapter: ch,
          topic,
        }))
      ),
    [filteredChapters]
  );

  useEffect(() => {
    if (flatVisibleTopics.length === 0) return;
    const stillVisible = flatVisibleTopics.some(
      (entry) => entry.topic.id === selectedTopicId
    );
    if (!stillVisible) {
      setSelectedTopicId(flatVisibleTopics[0].topic.id);
      setActiveFormFilterId(null);
    }
  }, [flatVisibleTopics, selectedTopicId]);

  const activeEntryIndex = useMemo(
    () => flatVisibleTopics.findIndex((entry) => entry.topic.id === selectedTopicId),
    [flatVisibleTopics, selectedTopicId]
  );

  const activeEntry =
    activeEntryIndex >= 0
      ? flatVisibleTopics[activeEntryIndex]
      : flatVisibleTopics[0] || null;

  const activeTheme = getChapterTheme(
    activeEntry?.chapter.id || gradeChapters[0]?.id || 'ch1_nhiet'
  );
  const activeIllustration = activeEntry
    ? getTopicIllustration(activeEntry.topic.id, activeEntry.chapter.id)
    : null;

  // Primary active form displayed cleanly on the 2-sheet worksheet
  const activeForm: TheoryForm | null = useMemo(() => {
    if (!activeEntry || activeEntry.topic.forms.length === 0) return null;
    if (activeFormFilterId) {
      return (
        activeEntry.topic.forms.find((f) => f.id === activeFormFilterId) ||
        activeEntry.topic.forms[0]
      );
    }
    return activeEntry.topic.forms[0];
  }, [activeEntry, activeFormFilterId]);

  const activeFormQuestions = useMemo(() => {
    if (!activeEntry || !activeForm) return [];
    return getMiniQuizQuestionsForForm(activeForm.id, activeEntry.chapter.id);
  }, [activeEntry, activeForm]);

  const quickQuestion = activeFormQuestions[0] || null;

  const openMiniQuiz = (form: TheoryForm, chapter: TheoryChapter) => {
    try {
      const questions = getMiniQuizQuestionsForForm(form.id, chapter.id);
      setQuizAnswers({});
      setQuizResult(null);
      setQuizError(null);
      setActionError(null);
      setActiveQuizModal({ form, chapter, questions });
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Không thể mở bài luyện tập. Vui lòng thử lại.'
      );
    }
  };

  const handleRetryMiniQuiz = () => {
    setQuizAnswers({});
    setQuizResult(null);
    setQuizError(null);
  };

  const handleSubmitMiniQuiz = async () => {
    if (!activeQuizModal || isSubmittingQuiz) return;
    setIsSubmittingQuiz(true);
    setQuizError(null);
    setActionError(null);

    try {
      const { form, chapter, questions } = activeQuizModal;
      const unanswered = questions.filter((q) => quizAnswers[q.id] === undefined);
      if (unanswered.length > 0) {
        setQuizError(`Bạn còn ${unanswered.length} câu chưa chọn đáp án.`);
        return;
      }

      let correctCount = 0;
      questions.forEach((q) => {
        const chosen = quizAnswers[q.id];
        if (q.type === 'mcq' && chosen === q.correctOption) {
          correctCount += 1;
        } else if (q.type === 'true_false' && chosen === q.correctBool) {
          correctCount += 1;
        }
      });

      const totalCount = questions.length;
      const requiredCount = getMiniQuizPassThreshold(totalCount);
      const passed = correctCount >= requiredCount;

      if (!passed) {
        setNeedsReviewIds((prev) => {
          const next = new Set(prev);
          next.add(form.id);
          return next;
        });
        setQuizResult({
          submitted: true,
          correctCount,
          totalCount,
          requiredCount,
          passed: false,
          xpGained: 0,
          alreadyAwarded: completedIds.has(form.id),
          chapterBonus: false,
        });
        return;
      }

      setNeedsReviewIds((prev) => {
        if (!prev.has(form.id)) return prev;
        const next = new Set(prev);
        next.delete(form.id);
        return next;
      });

      if (roleLabel !== 'student') {
        setQuizResult({
          submitted: true,
          correctCount,
          totalCount,
          requiredCount,
          passed: true,
          xpGained: 0,
          alreadyAwarded: true,
          chapterBonus: false,
        });
        return;
      }

      const wasAlreadyCompleted = completedIds.has(form.id);
      const prevProg = computeStudentProgression(
        entries,
        completedIds,
        undefined,
        undefined,
        0,
        undefined,
        undefined,
        undefined,
        activeGrade,
        awardedTheorySet,
        awardedChapterSet
      );

      const chapterFormIds = chapter.topics.flatMap((t) => t.forms.map((f) => f.id));
      // Unified XP + Vietnam-timezone streak award path (awardXPAndUpdateStreak)
      const awardOutcome = awardTheoryQuizCompletion({
        studentKey,
        theoryId: form.id,
        chapterId: chapter.id,
        chapterFormIds,
      });

      const nextMastered = loadMasteredFormIds();
      setMasteredIds(nextMastered);

      const nextAwardedTheory = new Set(awardOutcome.state.awardedTheoryIds);
      const nextAwardedChapter = new Set(awardOutcome.state.awardedChapterIds);
      const nextCompleted = new Set([...nextMastered, ...nextAwardedTheory]);

      setLocalStreakCount(
        resolveActiveStreakDisplay(
          awardOutcome.state.streak,
          awardOutcome.state.lastActiveDate
        )
      );

      const nextProg = computeStudentProgression(
        entries,
        nextCompleted,
        undefined,
        undefined,
        0,
        undefined,
        undefined,
        undefined,
        activeGrade,
        nextAwardedTheory,
        nextAwardedChapter
      );

      if (onTheoryQuizCompleted) {
        await Promise.resolve(onTheoryQuizCompleted(awardOutcome.state));
      }

      const xpDelta = Math.max(0, nextProg.totalXp - prevProg.totalXp);
      const actualXpGained = wasAlreadyCompleted ? 0 : Math.max(xpDelta, awardOutcome.xpGained);
      const chapterBonus =
        !wasAlreadyCompleted &&
        (awardOutcome.chapterAwardedNow ||
          nextProg.completedChaptersCount > prevProg.completedChaptersCount);
      const newRankTitle =
        nextProg.currentRank.level > prevProg.currentRank.level
          ? nextProg.currentRank.title
          : undefined;

      if (actualXpGained > 0) {
        setXpRewardBanner({
          xpGained: actualXpGained,
          formTitle: form.title,
          newRankTitle,
          chapterBonus,
        });
      }

      setQuizResult({
        submitted: true,
        correctCount,
        totalCount,
        requiredCount,
        passed: true,
        xpGained: actualXpGained,
        alreadyAwarded: wasAlreadyCompleted || actualXpGained === 0,
        chapterBonus,
        newRankTitle,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể lưu kết quả hoặc cộng XP lúc này. Vui lòng thử lại.';
      setQuizError(message);
      setActionError(message);
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const handleGoPrev = () => {
    if (activeEntryIndex > 0) {
      setSelectedTopicId(flatVisibleTopics[activeEntryIndex - 1].topic.id);
      setActiveFormFilterId(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleGoNext = () => {
    if (activeEntryIndex >= 0 && activeEntryIndex < flatVisibleTopics.length - 1) {
      setSelectedTopicId(flatVisibleTopics[activeEntryIndex + 1].topic.id);
      setActiveFormFilterId(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const theorySummariesFromBank = useMemo(
    () =>
      referenceMaterials.filter(
        (m) => m.isActiveForAi && (m.knowledgeSummary || '').trim().length > 0
      ),
    [referenceMaterials]
  );

  const isFormCompleted = activeForm ? completedIds.has(activeForm.id) : false;
  const isFormNeedsReview = activeForm
    ? !isFormCompleted && needsReviewIds.has(activeForm.id)
    : false;

  const ctaLabel = roleLabel === 'student'
    ? isTet
      ? 'Luyện tập nhận Lì xì +25 XP Tết'
      : 'Luyện tập ngay & Nhận +25 XP'
    : 'Xem bài kiểm tra nhanh';

  return (
    <div
      className="relative rounded-3xl overflow-x-hidden min-h-[calc(100vh-5rem)] p-3 sm:p-5 lg:p-6 space-y-4 sm:space-y-5 border border-[#E5D4B6]"
      style={{
        background:
          'linear-gradient(180deg, #FBF3E4 0%, #F3E4CA 52%, #E8D2AE 100%)',
      }}
    >
      {/* Subtle oak grain + minimalist desk edge props (strictly pointer-events-none) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(160,115,62,0.06) 0px, rgba(160,115,62,0.06) 2px, transparent 2px, transparent 28px), repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 6px)',
        }}
      />
      {/* Top-left subtle desk lamp glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-amber-200/35 blur-3xl"
      />
      {/* Bottom-left minimal wooden ruler corner */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:flex items-end gap-1.5 absolute bottom-5 left-5 px-3 py-1.5 rounded-lg bg-[#E4CFA8]/80 border border-[#C8AC7D]/70 shadow-sm -rotate-3 opacity-80"
      >
        {Array.from({ length: 9 }).map((_, idx) => (
          <span
            key={idx}
            className={`w-[1.5px] rounded-full bg-[#8B6338]/70 ${
              idx % 2 === 0 ? 'h-3.5' : 'h-2'
            }`}
          />
        ))}
      </div>
      {/* Optional soft Tet blossom edge sprig when Tet theme active */}
      {isTet && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 80"
          className="pointer-events-none select-none hidden md:block absolute top-2 right-2 w-28 h-20 opacity-80"
        >
          <path d="M 118 8 Q 82 26 42 18 T 8 36" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="90" cy="18" r="8" fill="#FACC15" />
          <circle cx="62" cy="20" r="7" fill="#FBBF24" />
          <circle cx="32" cy="26" r="6" fill="#FDE047" />
          <circle cx="90" cy="18" r="2.5" fill="#B45309" />
          <circle cx="62" cy="20" r="2.2" fill="#B45309" />
        </svg>
      )}

      {/* ============ FLOATING TOP PILL NAVIGATION BAR ============ */}
      <header className="relative z-20 mx-auto max-w-6xl">
        <div
          className={`rounded-2xl sm:rounded-full px-3.5 sm:px-5 py-2.5 sm:py-3 border backdrop-blur-sm shadow-[0_10px_28px_-14px_rgba(92,54,18,0.34)] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${
            isTet
              ? 'bg-[#FFF8EB]/95 border-[#E2A95F]'
              : 'bg-[#FFFDF8]/95 border-[#DFCFAF]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsTocOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5E7CE] hover:bg-[#ECD7B2] border border-[#D9BC8A] text-[#5B3A1B] text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <List className="w-3.5 h-3.5 text-[#B45309]" />
              <span>Mục lục ({flatVisibleTopics.length})</span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] truncate">
                {activeGradeMeta.shortLabel} · {activeEntry?.chapter.code} · {activeEntry?.topic.order}
              </div>
              <h1 className="text-sm sm:text-base font-extrabold text-[#4A2611] truncate leading-tight">
                {activeEntry?.topic.title || `Bài học ${activeGradeMeta.label}`}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-full bg-[#F4E8D2] border border-[#DEC9A5] p-0.5">
              {(['10', '11', '12'] as PhysicsGradeId[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleSelectGrade(g)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    activeGrade === g
                      ? 'bg-[#B45309] text-white shadow-2xs'
                      : 'text-[#6B4E2E] hover:text-[#3E240D]'
                  }`}
                >
                  VL {g}
                </button>
              ))}
            </div>

            {roleLabel === 'student' ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FEF3C7] border border-[#F2C97D] text-[#78350F] text-xs font-extrabold tabular-nums">
                <Award className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span>{progression.totalXp} XP</span>
                <span className="text-[#D4A459]">•</span>
                <Flame className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span>Chuỗi {localStreakCount} ngày</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4E8D2] border border-[#DEC9A5] text-[#5B3A1B] text-xs font-bold tabular-nums">
                <GraduationCap className="w-3.5 h-3.5 text-[#B45309]" />
                <span>
                  {gradeFormStats.done}/{gradeFormStats.total} dạng
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Error / XP Reward Banners */}
      <div className="relative z-10 mx-auto max-w-6xl space-y-2.5">
        {actionError && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-900 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="p-1 rounded-lg hover:bg-rose-100 cursor-pointer"
              aria-label="Đóng thông báo lỗi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {roleLabel === 'student' && xpRewardBanner && (
          <div className="rounded-2xl border border-amber-300 bg-[#FFFDF5] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5 text-xs">
              <Trophy className="w-5 h-5 text-amber-600 shrink-0" />
              <div className="text-[#4A2E14]">
                <strong className="text-emerald-700 tabular-nums">
                  +{xpRewardBanner.xpGained} XP
                </strong>{' '}
                · Đã hoàn thành <strong>&ldquo;{xpRewardBanner.formTitle}&rdquo;</strong>
                {xpRewardBanner.chapterBonus && (
                  <span className="ml-2 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                    +50 XP trọn chương!
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onOpenProgress && (
                <button
                  type="button"
                  onClick={onOpenProgress}
                  className="px-3 py-1 rounded-full bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 cursor-pointer"
                >
                  Xem danh hiệu
                </button>
              )}
              <button
                type="button"
                onClick={() => setXpRewardBanner(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Đóng thông báo XP"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============ MAIN 2-SHEET PAPER WORKSHEET (FLAT A4 NOTE CARDS) ============ */}
      <main className="relative z-10 mx-auto max-w-6xl">
        {flatVisibleTopics.length === 0 || !activeEntry || !activeForm ? (
          <div className="bg-[#FFFDF8] border border-[#E4D5BC] rounded-2xl p-10 text-center space-y-3 shadow-[0_14px_34px_-16px_rgba(92,59,23,0.28)]">
            <BookOpen className="w-8 h-8 text-[#B45309] mx-auto" />
            <div className="text-lg font-extrabold text-[#4A2611]">
              Không tìm thấy chủ đề phù hợp trong {activeGradeMeta.label}
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedChapterId('all');
              }}
              className="px-4 py-2 rounded-full bg-[#B45309] text-white text-xs font-bold hover:bg-[#92400E] cursor-pointer"
            >
              Hiển thị lại toàn bộ mục lục
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
            {/* LEFT PAPER SHEET: Core Theory, Formula Table & Pitfalls */}
            <article className="xl:col-span-6 bg-[#FFFDF8] border border-[#E4D5BC] rounded-2xl p-4 sm:p-6 shadow-[0_14px_34px_-16px_rgba(92,59,23,0.3)] flex flex-col gap-4 min-w-0">
              <div className="space-y-2 pb-3 border-b border-[#EFE3CE]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                    1. Tóm tắt lí thuyết cốt lõi · {activeForm.code}
                  </span>
                  {isFormCompleted ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đã nắm vững
                    </span>
                  ) : isFormNeedsReview ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                      <HelpCircle className="w-3.5 h-3.5" />
                      Cần ôn lại
                    </span>
                  ) : null}
                </div>

                <h2 className="text-lg sm:text-xl font-extrabold text-[#4A2611] leading-snug">
                  {activeForm.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#6B4E2E] leading-relaxed">
                  {activeEntry.topic.summary}
                </p>

                {/* Form selector tabs if topic has multiple forms */}
                {activeEntry.topic.forms.length > 1 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeEntry.topic.forms.map((f) => {
                      const isSel = f.id === activeForm.id;
                      const done = completedIds.has(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setActiveFormFilterId(f.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-[#7C3A16] border-[#7C3A16] text-white'
                              : 'bg-[#FAF3E6] border-[#E0CFAF] text-[#5B3A1B] hover:bg-[#F3E5CE]'
                          }`}
                        >
                          <span>{f.code}</span>
                          {done && <CheckCircle2 className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Recognition callout */}
              <div className="rounded-xl bg-[#FBF3E4] border border-[#E9D7B7] px-3.5 py-2.5 text-xs sm:text-sm text-[#5B3A1B] leading-relaxed flex items-start gap-2">
                <Compass className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#78350F] mr-1">Trọng tâm:</strong>
                  <MathText text={activeForm.recognition} inline />
                </div>
              </div>

              {/* Numbered Core Theory Cards */}
              <div className="space-y-2.5">
                {activeForm.corePoints.map((pt, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#FCF8EF] border border-[#EADBC2] p-3 sm:p-3.5 flex items-start gap-3 shadow-[0_3px_10px_-6px_rgba(92,59,23,0.18)]"
                  >
                    <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#D96B27] to-[#B45309] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums shadow-2xs">
                      {idx + 1}
                    </span>
                    <div className="text-xs sm:text-sm text-[#3E240D] leading-relaxed min-w-0 flex-1">
                      <MathText text={pt} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Formula Sheet */}
              {activeForm.formulas.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#8B5A2B]">
                    Công thức &amp; Đơn vị chuẩn
                  </div>
                  <div className="space-y-2">
                    {activeForm.formulas.map((f, fIdx) => (
                      <div
                        key={fIdx}
                        className="rounded-xl border border-[#E5D5B8] bg-[#FAF4E8] p-3 space-y-1.5"
                      >
                        <div className="text-xs font-bold text-[#6B3E17]">{f.label}</div>
                        <div className="px-3 py-2 rounded-lg bg-white border border-[#E9DCC5] overflow-x-auto text-slate-950">
                          <MathText text={`$$${f.latex}$$`} />
                        </div>
                        <div className="text-xs text-[#5B3A1B] leading-relaxed space-y-0.5">
                          <div>
                            <strong className="text-[#0F766E]">Đại lượng:</strong>{' '}
                            <MathText text={f.variables} inline />
                          </div>
                          {f.condition && (
                            <div>
                              <strong className="text-[#B45309]">Điều kiện:</strong>{' '}
                              <MathText text={f.condition} inline />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pitfalls Box */}
              {activeForm.pitfalls.length > 0 && (
                <div className="mt-auto rounded-xl bg-[#FDF2E2] border border-[#EBC796] p-3.5 sm:p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#9A3412]">
                    <AlertTriangle className="w-4 h-4 text-[#C2410C] shrink-0" />
                    <span>Lỗi sai hay gặp &amp; cách tránh</span>
                  </div>
                  <ul className="space-y-1 text-xs sm:text-sm text-[#5C2D12] leading-relaxed list-disc pl-5">
                    {activeForm.pitfalls.map((p, pIdx) => (
                      <li key={pIdx}>
                        <MathText text={p} inline />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>

            {/* RIGHT PAPER SHEET: Data Table + Interactive Lab Simulation + Quick Question */}
            <section className="xl:col-span-6 bg-[#FFFDF8] border border-[#E4D5BC] rounded-2xl p-4 sm:p-6 shadow-[0_14px_34px_-16px_rgba(92,59,23,0.3)] flex flex-col gap-4 min-w-0">
              <div className="pb-2.5 border-b border-[#EFE3CE] flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                  2. Bảng dữ liệu &amp; Trực quan tương tác
                </span>
                {activeIllustration && !failedImages[activeIllustration.imageSrc] && (
                  <button
                    type="button"
                    onClick={() =>
                      setZoomedIllustration({
                        src: activeIllustration.imageSrc,
                        alt: activeIllustration.alt,
                        title: activeIllustration.captionTitle,
                        subtitle: activeIllustration.captionSubtitle,
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7C3A16] hover:underline cursor-pointer shrink-0"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Xem ảnh bài</span>
                  </button>
                )}
              </div>

              {/* Dynamic Interactive Physics Lab Panel */}
              <TheoryInteractiveLabPanel
                chapterId={activeEntry.chapter.id}
                topicId={activeEntry.topic.id}
                variantId={activeForm.id}
                topicTitle={activeEntry.topic.title}
                topicSummary={activeEntry.topic.summary}
                diagramKind={activeForm.diagram}
                illustration={activeIllustration}
                failedImage={
                  activeIllustration ? Boolean(failedImages[activeIllustration.imageSrc]) : false
                }
                onImageError={(src) =>
                  setFailedImages((prev) => ({ ...prev, [src]: true }))
                }
                onZoomIllustration={setZoomedIllustration}
                onOpenPractice={() => openMiniQuiz(activeForm, activeEntry.chapter)}
              />

              {/* Reference Data Tables */}
              {activeForm.tables && activeForm.tables.length > 0 && (
                <div className="space-y-3">
                  {activeForm.tables.map((tb, tIdx) => (
                    <div key={tIdx} className="space-y-1.5">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#6B3E17]">
                        {tb.title}
                      </div>
                      <div className="overflow-x-auto rounded-xl border border-[#E5D5B8]">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#EFE0C5] text-[#4A2611]">
                              {tb.headers.map((h, hIdx) => (
                                <th key={hIdx} className="px-3 py-2 font-extrabold whitespace-nowrap">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE5D2] bg-white">
                            {tb.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className={rIdx % 2 === 1 ? 'bg-[#FCF8F0]' : 'bg-white'}
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`px-3 py-2 text-[#3E240D] leading-relaxed ${
                                      cIdx === 0 ? 'font-bold text-[#4A2611]' : ''
                                    }`}
                                  >
                                    <MathText text={cell} inline />
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Grade 12 Chapter 3 Digital Workbook Callout */}
              {activeEntry.chapter.id === 'ch3_tutruong' && onOpenChapter3Workbook && (
                <div className="rounded-xl bg-[#EEF4FF] border border-[#BFD3F6] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[11px] font-black uppercase tracking-wide text-[#19325A] flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Vở bài tập Chương 3 · Từ trường (145 trang · Bài 14–19)</span>
                    </div>
                    <p className="text-xs text-[#334155]">
                      Mở vở bài tập in số hóa gáy xoắn với phiếu PDF gốc &amp; chấm điểm tự động (TN · Đúng/Sai · Trả lời ngắn).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const mappedLesson =
                        activeEntry.topic.id === 'ch3_t1_tutruong'
                          ? 'Bài 14 · Từ trường'
                          : activeEntry.topic.id === 'ch3_t2_luctu'
                            ? 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ'
                            : activeEntry.topic.id === 'ch3_t3_camung'
                              ? 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ'
                              : undefined;
                      onOpenChapter3Workbook(mappedLesson);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#19325A] hover:bg-[#1E40AF] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Mở Vở bài tập Chương 3 →</span>
                  </button>
                </div>
              )}

              {/* Embedded Quick Question Card */}
              {quickQuestion && (
                <div className="mt-auto rounded-xl bg-[#FAF3E6] border border-[#E4D1B0] p-3.5 sm:p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#5B3A1B]">
                      <CheckCircle2 className="w-4 h-4 text-[#B45309]" />
                      <span>Câu hỏi nhanh</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openMiniQuiz(activeForm, activeEntry.chapter)}
                      className="text-[11px] font-bold text-[#B45309] hover:underline cursor-pointer"
                    >
                      Mở đủ {activeFormQuestions.length} câu →
                    </button>
                  </div>

                  <div className="text-xs sm:text-sm font-semibold text-[#3E240D] leading-relaxed">
                    <MathText text={quickQuestion.prompt} />
                  </div>

                  {(() => {
                    const picked = quickPickByQuestionId[quickQuestion.id];
                    const hasPicked = picked !== undefined;
                    const isCorrect =
                      quickQuestion.type === 'mcq'
                        ? picked === quickQuestion.correctOption
                        : picked === quickQuestion.correctBool;

                    return (
                      <div className="space-y-2">
                        {quickQuestion.type === 'mcq' ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {quickQuestion.options.map((opt, optIdx) => {
                              const letter = String.fromCharCode(65 + optIdx);
                              const selected = picked === optIdx;
                              const correct = optIdx === quickQuestion.correctOption;
                              let cls =
                                'bg-white border-[#DFCFAF] text-[#3E240D] hover:border-[#B45309] hover:bg-[#FFF9EE]';
                              if (hasPicked && correct) {
                                cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                              } else if (hasPicked && selected && !correct) {
                                cls = 'bg-rose-50 border-rose-400 text-rose-900';
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    setQuickPickByQuestionId((prev) => ({
                                      ...prev,
                                      [quickQuestion.id]: optIdx,
                                    }))
                                  }
                                  className={`px-3 py-2 rounded-xl border text-left text-xs flex items-start gap-2 transition-colors cursor-pointer ${cls}`}
                                >
                                  <span className="font-extrabold text-[#B45309] shrink-0">
                                    [{letter}]
                                  </span>
                                  <span className="min-w-0 leading-snug">
                                    <MathText text={opt} inline />
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            {([true, false] as const).map((val) => {
                              const selected = picked === val;
                              const correct = val === quickQuestion.correctBool;
                              let cls =
                                'bg-white border-[#DFCFAF] text-[#3E240D] hover:border-[#B45309]';
                              if (hasPicked && correct) {
                                cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                              } else if (hasPicked && selected && !correct) {
                                cls = 'bg-rose-50 border-rose-400 text-rose-900';
                              }
                              return (
                                <button
                                  key={String(val)}
                                  type="button"
                                  onClick={() =>
                                    setQuickPickByQuestionId((prev) => ({
                                      ...prev,
                                      [quickQuestion.id]: val,
                                    }))
                                  }
                                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${cls}`}
                                >
                                  {val ? 'Đúng' : 'Sai'}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {hasPicked && (
                          <div
                            className={`rounded-lg px-3 py-2 text-xs leading-relaxed border ${
                              isCorrect
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                                : 'bg-amber-50 border-amber-200 text-amber-950'
                            }`}
                          >
                            <strong className="mr-1">
                              {isCorrect ? 'Chính xác!' : 'Chưa đúng:'}
                            </strong>
                            <MathText text={quickQuestion.explanation} inline />
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Supplementary Teacher Reference Summaries (collapsible) */}
        {theorySummariesFromBank.length > 0 && (
          <div className="mt-5 rounded-2xl bg-[#FFFDF8]/95 border border-[#E4D5BC] p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#4A2611]">
                <Sparkles className="w-4 h-4 text-[#D97706]" />
                <span>Ghi chú lí thuyết bổ sung từ Kho chuẩn ({theorySummariesFromBank.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setShowRefSummaries((v) => !v)}
                className="px-3 py-1 rounded-full bg-[#F5E7CE] border border-[#DEC9A5] text-xs font-bold text-[#5B3A1B] cursor-pointer"
              >
                {showRefSummaries ? 'Thu gọn' : 'Xem ghi chú'}
              </button>
            </div>
            {showRefSummaries && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {theorySummariesFromBank.map((mat) => (
                  <div
                    key={mat.id}
                    className="p-3.5 rounded-xl bg-[#FAF4E8] border border-[#E5D5B8] space-y-1.5"
                  >
                    <div className="flex items-start gap-2">
                      <FileText className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#4A2611] truncate">{mat.title}</div>
                        <div className="text-[10px] text-[#7C5F3B]">{mat.subject} · {mat.topic}</div>
                      </div>
                    </div>
                    <MathText
                      text={mat.knowledgeSummary}
                      className="text-xs text-[#3E240D] leading-relaxed whitespace-pre-line"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ============ FLOATING BOTTOM PILL NAVIGATION BAR ============ */}
      {flatVisibleTopics.length > 0 && activeEntry && activeForm && (
        <nav
          aria-label="Điều hướng bài học"
          className="sticky bottom-3 z-30 mx-auto max-w-fit pt-1"
        >
          <div className="rounded-2xl sm:rounded-full bg-[#FFFDF8]/95 backdrop-blur-md border border-[#DFCFAF] shadow-[0_14px_34px_-12px_rgba(74,42,16,0.38)] px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={activeEntryIndex <= 0}
              onClick={handleGoPrev}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#E2D2B6] bg-[#FAF4E8] hover:bg-[#F2E4CB] text-xs font-bold text-[#4A2611] disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Bài trước</span>
            </button>

            <span className="px-2 text-xs font-extrabold text-[#6B4E2E] tabular-nums whitespace-nowrap">
              Trang {activeEntryIndex + 1} / {flatVisibleTopics.length}
            </span>

            <button
              type="button"
              disabled={activeEntryIndex < 0 || activeEntryIndex >= flatVisibleTopics.length - 1}
              onClick={handleGoNext}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#E2D2B6] bg-[#FAF4E8] hover:bg-[#F2E4CB] text-xs font-bold text-[#4A2611] disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <span>Bài tiếp theo</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => openMiniQuiz(activeForm, activeEntry.chapter)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#D97706] to-[#C2410C] text-white text-xs font-extrabold shadow-xs hover:brightness-105 cursor-pointer whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{ctaLabel}</span>
            </button>
          </div>
        </nav>
      )}

      {/* ============ COLLAPSIBLE MỤC LỤC DRAWER ============ */}
      {isTocOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex justify-start"
          onClick={() => setIsTocOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mục lục chủ đề Vật lí"
            className="w-full max-w-sm h-full bg-[#FFFDF8] border-r border-[#E2D2B6] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#EFE3CE] bg-[#FAF2E1] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#4A2611]">
                  <Layers className="w-4 h-4 text-[#B45309]" />
                  <span>Mục lục {activeGradeMeta.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTocOpen(false)}
                  aria-label="Đóng mục lục"
                  className="p-1.5 rounded-lg text-[#6B4E2E] hover:bg-[#EFE1C6] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#9C7A54] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm định luật, công thức, chủ đề..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#DFCFAF] bg-white text-xs text-[#3E240D] focus:outline-none focus:border-[#B45309]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 cursor-pointer"
                    aria-label="Xóa tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Chapter filter chips */}
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setSelectedChapterId('all')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                    selectedChapterId === 'all'
                      ? 'bg-[#B45309] border-[#B45309] text-white'
                      : 'bg-white border-[#DFCFAF] text-[#5B3A1B]'
                  }`}
                >
                  Tất cả ({gradeChapters.length})
                </button>
                {gradeChapters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapterId(ch.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                      selectedChapterId === ch.id
                        ? 'bg-[#7C3A16] border-[#7C3A16] text-white'
                        : 'bg-white border-[#DFCFAF] text-[#5B3A1B]'
                    }`}
                  >
                    {ch.code}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
              {otherGradeSearchMatches.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {otherGradeSearchMatches.map((m) => (
                    <button
                      key={m.grade}
                      type="button"
                      onClick={() => handleSelectGrade(m.grade)}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900 cursor-pointer"
                    >
                      {m.count} chủ đề ở {m.label} →
                    </button>
                  ))}
                </div>
              )}

              {filteredChapters.map((chapter) => {
                const chTheme = getChapterTheme(chapter.id);
                return (
                  <div key={chapter.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className={`text-[11px] font-extrabold uppercase tracking-wider ${chTheme.kickerColorClass}`}>
                        {chapter.code} · {chapter.title}
                      </div>
                      {chapter.id === 'ch3_tutruong' && onOpenChapter3Workbook && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsTocOpen(false);
                            onOpenChapter3Workbook();
                          }}
                          className="px-2 py-0.5 rounded-md bg-[#19325A] text-white text-[10px] font-extrabold whitespace-nowrap cursor-pointer hover:bg-[#1E40AF]"
                        >
                          Vở BT 145 tr. →
                        </button>
                      )}
                    </div>
                    {chapter.topics.map((topic) => {
                      const isSel = activeEntry?.topic.id === topic.id;
                      const doneInTopic = topic.forms.filter((f) => completedIds.has(f.id)).length;
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => {
                            setSelectedTopicId(topic.id);
                            setActiveFormFilterId(null);
                            setIsTocOpen(false);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-[#FBF0D9] border-[#D6A661] text-[#4A2611]'
                              : 'bg-[#FAF6EE] border-[#EAE0CC] text-[#5B3A1B] hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold text-[#8C6D46]">
                            <span>{topic.order}</span>
                            <span className="tabular-nums">
                              {doneInTopic}/{topic.forms.length} dạng
                            </span>
                          </div>
                          <div className="text-xs font-bold leading-snug mt-0.5">{topic.title}</div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* ============ MINI-QUIZ MODAL (with try/catch/finally) ============ */}
      {activeQuizModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => {
            if (!isSubmittingQuiz) setActiveQuizModal(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Kiểm tra nhanh ${activeQuizModal.form.title}`}
            className="w-full max-w-2xl max-h-[92vh] bg-[#FFFDF8] rounded-2xl border border-[#E2D2B6] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-4 border-b border-[#EFE3CE] bg-gradient-to-r from-[#FBF1DF] via-[#FFFDF8] to-[#F7E8CC] flex items-start justify-between gap-3 shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                  <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {activeQuizModal.form.code} · {activeQuizModal.chapter.code}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#4A2611] break-words">
                  Kiểm tra nhanh: {activeQuizModal.form.title}
                </h3>
                <p className="text-xs text-[#6B4E2E]">
                  {completedIds.has(activeQuizModal.form.id) ? (
                    'Bạn đã hoàn thành dạng này trước đó (không cộng trùng XP).'
                  ) : (
                    <>
                      Đúng tối thiểu{' '}
                      <strong>
                        {getMiniQuizPassThreshold(activeQuizModal.questions.length)}/
                        {activeQuizModal.questions.length} câu
                      </strong>{' '}
                      để hoàn thành{roleLabel === 'student' ? ' và nhận +25 XP' : ''}.
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={isSubmittingQuiz}
                onClick={() => setActiveQuizModal(null)}
                aria-label="Đóng hộp thoại"
                className="p-1.5 rounded-lg text-[#6B4E2E] hover:bg-[#EFE1C6] cursor-pointer shrink-0 disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 bg-[#FBF6EC]">
              {activeQuizModal.questions.map((q, qIdx) => {
                const chosen = quizAnswers[q.id];
                const isSubmitted = Boolean(quizResult?.submitted);
                const isRight =
                  q.type === 'mcq' ? chosen === q.correctOption : chosen === q.correctBool;

                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl border p-4 space-y-3 bg-white ${
                      isSubmitted
                        ? isRight
                          ? 'border-emerald-300 bg-emerald-50/30'
                          : 'border-rose-300 bg-rose-50/25'
                        : 'border-[#E5D5B8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-[#F5E7CE] text-[#78350F] text-[11px] font-bold tabular-nums">
                        Câu {qIdx + 1}/{activeQuizModal.questions.length}
                      </span>
                      {isSubmitted && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            isRight ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isRight ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Đúng</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" />
                              <span>Chưa đúng</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-semibold text-[#3E240D] leading-relaxed">
                      <MathText text={q.prompt} />
                    </div>

                    {q.type === 'mcq' ? (
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isSelected = chosen === optIdx;
                          const isCorrectOpt = q.correctOption === optIdx;
                          let btnClass =
                            'border-[#E5D5B8] bg-[#FCF9F2] text-[#3E240D] hover:border-[#B45309]';
                          if (!isSubmitted && isSelected) {
                            btnClass = 'border-[#B45309] bg-[#FEF3C7] text-[#4A2611] font-semibold';
                          } else if (isSubmitted) {
                            if (isCorrectOpt) {
                              btnClass = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                            } else if (isSelected && !isCorrectOpt) {
                              btnClass = 'border-rose-400 bg-rose-50 text-rose-900';
                            } else {
                              btnClass = 'border-slate-200 bg-white text-slate-500 opacity-75';
                            }
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={isSubmitted || isSubmittingQuiz}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm flex items-start gap-2.5 cursor-pointer ${btnClass}`}
                            >
                              <span className="font-extrabold text-[#B45309] shrink-0">
                                {letter}.
                              </span>
                              <span className="min-w-0 leading-relaxed">
                                <MathText text={opt} inline />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        {([true, false] as const).map((boolVal) => {
                          const isSelected = chosen === boolVal;
                          const isCorrectBool = q.correctBool === boolVal;
                          let btnClass = 'border-[#E5D5B8] bg-[#FCF9F2] text-[#3E240D]';
                          if (!isSubmitted && isSelected) {
                            btnClass = 'border-[#B45309] bg-[#FEF3C7] text-[#4A2611] font-bold';
                          } else if (isSubmitted) {
                            if (isCorrectBool) {
                              btnClass = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                            } else if (isSelected && !isCorrectBool) {
                              btnClass = 'border-rose-400 bg-rose-50 text-rose-900';
                            }
                          }
                          return (
                            <button
                              key={String(boolVal)}
                              type="button"
                              disabled={isSubmitted || isSubmittingQuiz}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: boolVal }))
                              }
                              className={`py-2.5 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer ${btnClass}`}
                            >
                              {boolVal ? 'Đúng' : 'Sai'}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {isSubmitted && (
                      <div
                        className={`p-3 rounded-xl border text-xs leading-relaxed ${
                          isRight
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : 'bg-amber-50 border-amber-200 text-amber-950'
                        }`}
                      >
                        <strong className="mr-1">
                          {isRight ? 'Giải thích:' : 'Gợi ý:'}
                        </strong>
                        <MathText text={q.explanation} inline />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-[#EFE3CE] bg-white space-y-3 shrink-0">
              {quizError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-900 font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{quizError}</span>
                </div>
              )}

              {quizResult?.submitted && (
                <div
                  className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                    quizResult.passed
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}
                >
                  {quizResult.passed ? (
                    <Trophy className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="font-bold">
                      {quizResult.passed
                        ? quizResult.xpGained > 0
                          ? `Xuất sắc! Đúng ${quizResult.correctCount}/${quizResult.totalCount} câu — Nhận +${quizResult.xpGained} XP!`
                          : `Hoàn thành (${quizResult.correctCount}/${quizResult.totalCount} câu đúng)!`
                        : `Chưa đạt (${quizResult.correctCount}/${quizResult.totalCount} — cần ${quizResult.requiredCount}/${quizResult.totalCount} câu).`}
                    </div>
                    <div className="text-xs opacity-90">
                      {quizResult.passed
                        ? quizResult.chapterBonus
                          ? 'Đã mở khóa +50 XP thưởng trọn chương và cập nhật chuỗi ngày!'
                          : 'Đã cập nhật tiến độ học tập và chuỗi ngày.'
                        : 'Đọc lại gợi ý và bấm Thử lại để nhận XP nhé!'}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {!quizResult?.submitted ? (
                  <>
                    <button
                      type="button"
                      disabled={isSubmittingQuiz}
                      onClick={() => setActiveQuizModal(null)}
                      className="px-4 py-2 rounded-full border border-[#DFCFAF] bg-white text-xs font-bold text-[#5B3A1B] cursor-pointer disabled:opacity-50"
                    >
                      Đóng
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingQuiz}
                      onClick={() => void handleSubmitMiniQuiz()}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-[#D97706] to-[#B45309] text-white text-xs font-extrabold shadow-xs hover:brightness-105 disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmittingQuiz && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>
                        {isSubmittingQuiz
                          ? 'Đang nộp bài...'
                          : `Kiểm tra kết quả (${
                              activeQuizModal.questions.filter(
                                (q) => quizAnswers[q.id] !== undefined
                              ).length
                            }/${activeQuizModal.questions.length})`}
                      </span>
                    </button>
                  </>
                ) : quizResult.passed ? (
                  <button
                    type="button"
                    onClick={() => setActiveQuizModal(null)}
                    className="px-5 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    Hoàn tất
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveQuizModal(null)}
                      className="px-4 py-2 rounded-full border border-[#DFCFAF] bg-white text-xs font-bold text-[#5B3A1B] cursor-pointer"
                    >
                      Đóng để ôn lại
                    </button>
                    <button
                      type="button"
                      onClick={handleRetryMiniQuiz}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Thử lại</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ ILLUSTRATION ZOOM MODAL ============ */}
      {zoomedIllustration && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomedIllustration(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#FFFDF8] rounded-2xl overflow-hidden shadow-2xl border border-[#DFCFAF]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#EFE3CE]">
              <div>
                <div className="text-sm font-extrabold text-[#4A2611]">
                  {zoomedIllustration.title}
                </div>
                <div className="text-xs text-[#6B4E2E]">{zoomedIllustration.subtitle}</div>
              </div>
              <button
                type="button"
                onClick={() => setZoomedIllustration(null)}
                aria-label="Đóng hình minh họa"
                className="p-1.5 rounded-lg text-[#6B4E2E] hover:bg-[#EFE1C6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-900">
              <img
                src={zoomedIllustration.src}
                alt={zoomedIllustration.alt}
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain mx-auto"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
