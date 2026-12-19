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
  FlaskConical,
  GraduationCap,
  HelpCircle,
  Layers,
  Maximize2,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
import {
  awardTheoryQuizCompletion,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  computeStudentProgression,
  loadMasteredFormIds,
  THEORY_UPDATED_EVENT,
} from '../utils/studentGamification';
import { MathText } from './MathText';
import { TheoryDiagram } from './TheoryDiagramSvg';
import { TheoryTopicSchematic } from './TheoryTopicSchematic';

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
}: TheoryReviewViewProps) {
  const [activeGrade, setActiveGrade] = useState<PhysicsGradeId>(initialGrade);
  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    GRADE_CURRICULUM_PACKS[initialGrade].chapters[0]?.topics[0]?.id || ''
  );
  const [activeFormFilterId, setActiveFormFilterId] = useState<string | null>(null);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => loadMasteredFormIds());
  const [needsReviewIds, setNeedsReviewIds] = useState<Set<string>>(() => new Set());
  const [showRefSummaries, setShowRefSummaries] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [xpRewardBanner, setXpRewardBanner] = useState<{
    xpGained: number;
    formTitle: string;
    newRankTitle?: string;
    chapterBonus?: boolean;
  } | null>(null);
  const [activeQuizModal, setActiveQuizModal] = useState<{
    form: TheoryForm;
    chapter: TheoryChapter;
    questions: TheoryMiniQuizQuestion[];
  } | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number | boolean>>({});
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
    const syncMastered = () => {
      setMasteredIds(loadMasteredFormIds());
    };
    window.addEventListener(THEORY_UPDATED_EVENT, syncMastered);
    window.addEventListener('storage', syncMastered);
    return () => {
      window.removeEventListener(THEORY_UPDATED_EVENT, syncMastered);
      window.removeEventListener('storage', syncMastered);
    };
  }, []);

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

  const visibleForms = useMemo(() => {
    if (!activeEntry) return [];
    if (!activeFormFilterId) return activeEntry.topic.forms;
    const single = activeEntry.topic.forms.find((f) => f.id === activeFormFilterId);
    return single ? [single] : activeEntry.topic.forms;
  }, [activeEntry, activeFormFilterId]);

  const openMiniQuiz = (form: TheoryForm, chapter: TheoryChapter) => {
    const questions = getMiniQuizQuestionsForForm(form.id, chapter.id);
    setQuizAnswers({});
    setQuizResult(null);
    setActiveQuizModal({ form, chapter, questions });
  };

  const handleRetryMiniQuiz = () => {
    setQuizAnswers({});
    setQuizResult(null);
  };

  const handleSubmitMiniQuiz = () => {
    if (!activeQuizModal) return;
    const { form, chapter, questions } = activeQuizModal;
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

    onTheoryQuizCompleted?.(awardOutcome.state);

    const xpDelta = Math.max(0, nextProg.totalXp - prevProg.totalXp);
    const actualXpGained = wasAlreadyCompleted ? 0 : xpDelta;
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
  };

  // Optional pure-theory summaries from Teacher's Reference Bank (strictly knowledgeSummary only, NEVER questions)
  const theorySummariesFromBank = useMemo(
    () =>
      referenceMaterials.filter(
        (m) => m.isActiveForAi && (m.knowledgeSummary || '').trim().length > 0
      ),
    [referenceMaterials]
  );

  const progressPct = gradeFormStats.pct;

  return (
    <div className="space-y-6">
      {/* Grade Switcher Bar (Vật lí 10 · Vật lí 11 · Vật lí 12) */}
      <div
        role="tablist"
        aria-label="Chọn khối lớp Vật lí"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
      >
        {(['10', '11', '12'] as PhysicsGradeId[]).map((gradeKey) => {
          const meta = GRADE_CURRICULUM_PACKS[gradeKey];
          const isSelected = activeGrade === gradeKey;
          const totalInGrade = meta.chapters.reduce(
            (s, c) => s + c.topics.reduce((ts, t) => ts + t.forms.length, 0),
            0
          );
          const doneInGrade = meta.chapters.reduce(
            (s, c) =>
              s +
              c.topics.reduce(
                (ts, t) => ts + t.forms.filter((f) => completedIds.has(f.id)).length,
                0
              ),
            0
          );

          return (
            <button
              key={gradeKey}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectGrade(gradeKey)}
              className={`text-left px-4 py-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                isSelected
                  ? roleLabel === 'student'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] border-transparent text-white shadow-[0_10px_24px_-10px_rgba(79,70,229,0.55)]'
                    : 'bg-slate-900 border-slate-900 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/30'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <GraduationCap
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-amber-300' : 'text-indigo-600'
                    }`}
                  />
                  <span className="text-sm font-extrabold whitespace-nowrap">
                    {meta.label}
                  </span>
                </div>
                <div
                  className={`text-[11px] truncate mt-0.5 ${
                    isSelected ? 'text-indigo-100' : 'text-slate-500'
                  }`}
                >
                  {meta.chapters.length} chương · {totalInGrade} dạng bài học
                </div>
              </div>
              <span
                className={`text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${
                  isSelected ? 'text-amber-200' : 'text-emerald-700'
                }`}
              >
                {doneInGrade}/{totalInGrade}
              </span>
            </button>
          );
        })}
      </div>

      {/* Editorial Header with Vibrant Chapter Palette */}
      <header
        className={`rounded-3xl p-5 sm:p-6 space-y-5 ${
          roleLabel === 'student'
            ? 'bg-gradient-to-br from-[#D8F3FF]/85 via-[#E8EAFF]/90 to-[#EAE0FF]/85 border-2 border-white shadow-[0_14px_32px_-14px_rgba(79,70,229,0.22)]'
            : 'bg-white border border-slate-200 rounded-2xl shadow-2xs'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div
              className={`text-xs font-extrabold uppercase tracking-[0.08em] ${
                roleLabel === 'student' ? 'text-[#6D28D9]' : 'text-sky-700'
              }`}
            >
              {activeGradeMeta.label} · {activeGradeMeta.programSubtitle}
            </div>
            <h1
              className={`text-2xl sm:text-3xl text-balance ${
                roleLabel === 'student'
                  ? 'font-extrabold text-[#1E1B4B]'
                  : 'font-serif font-semibold text-slate-900'
              }`}
            >
              Bài học &amp; Hệ thống Lí thuyết {activeGradeMeta.label}
            </h1>
            <p
              className={`text-sm max-w-3xl leading-relaxed ${
                roleLabel === 'student' ? 'text-[#312E81]/85 font-medium' : 'text-slate-600'
              }`}
            >
              {activeGradeMeta.description}{' '}
              {roleLabel === 'student'
                ? 'Vượt qua kiểm tra nhanh mỗi dạng lí thuyết để được cộng +25 XP (+50 XP khi trọn chương)!'
                : 'Tài liệu trình chiếu & ôn tập lí thuyết thuần túy, phân màu theo từng Chương.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {roleLabel === 'student' && (
              <div className="px-4 py-2.5 rounded-2xl border border-white bg-white/90 min-w-[220px] shadow-2xs">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1 text-[#6D28D9]">
                    <Award className="w-3.5 h-3.5 text-[#FF7A00] shrink-0" />
                    <span>
                      Cấp {progression.currentRank.level} · {progression.currentRank.title}
                    </span>
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-0.5">
                  <div className="text-xl font-extrabold text-[#FF5500] tabular-nums">
                    {progression.totalXp} XP
                  </div>
                  {onOpenProgress && (
                    <button
                      type="button"
                      onClick={onOpenProgress}
                      className="text-[11px] font-bold text-[#5B21B6] hover:underline cursor-pointer"
                    >
                      Xem danh hiệu
                    </button>
                  )}
                </div>
                <div className="w-full h-1.5 rounded-full bg-indigo-50 mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF8A00] to-[#6D28D9] transition-all duration-300"
                    style={{ width: `${progression.levelProgressPct}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-600 mt-1 tabular-nums">
                  {progression.nextRank
                    ? `Còn ${progression.xpNeededForNext} XP lên "${progression.nextRank.title}"`
                    : 'Đã đạt danh hiệu tối thượng!'}
                </div>
              </div>
            )}

            <div
              className={`px-4 py-2.5 rounded-2xl border min-w-[180px] ${
                roleLabel === 'student'
                  ? 'bg-white/90 border-white shadow-2xs'
                  : 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200'
              }`}
            >
              <div
                className={`flex items-center justify-between gap-3 text-[11px] font-bold ${
                  roleLabel === 'student' ? 'text-[#4338CA]' : 'text-emerald-800'
                }`}
              >
                <span>Tiến độ {activeGradeMeta.shortLabel}</span>
                <span className="tabular-nums">{progressPct}%</span>
              </div>
              <div
                className={`text-xl tabular-nums mt-0.5 ${
                  roleLabel === 'student'
                    ? 'font-extrabold text-[#1E1B4B]'
                    : 'font-serif font-semibold text-emerald-950'
                }`}
              >
                {gradeFormStats.done}/{gradeFormStats.total} dạng
              </div>
              <div
                className={`w-full h-1.5 rounded-full mt-1.5 overflow-hidden ${
                  roleLabel === 'student' ? 'bg-indigo-100' : 'bg-emerald-200/70'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    roleLabel === 'student'
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5]'
                      : 'bg-emerald-600'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Chapter Filter + Search Bar */}
        <div
          className={`flex flex-col md:flex-row md:items-center justify-between gap-3 pt-4 border-t ${
            roleLabel === 'student' ? 'border-white/70' : 'border-slate-100'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedChapterId('all');
                setActiveFormFilterId(null);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedChapterId === 'all'
                  ? roleLabel === 'student'
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] border-transparent text-white shadow-xs'
                    : 'bg-slate-900 border-slate-900 text-white shadow-xs'
                  : 'bg-white/90 border-indigo-100 text-[#312E81] hover:bg-white'
              }`}
            >
              Tất cả ({gradeChapters.length} chương)
            </button>

            {gradeChapters.map((ch) => {
              const active = selectedChapterId === ch.id;
              const chTheme = getChapterTheme(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setSelectedChapterId(ch.id);
                    setActiveFormFilterId(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? chTheme.activeTabClass
                      : `${chTheme.softBgClass} ${chTheme.softBorderClass} ${chTheme.titleColorClass} hover:opacity-90`
                  }`}
                >
                  {ch.code}: {ch.title}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Tìm định luật, công thức ${activeGradeMeta.shortLabel}...`}
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:border-sky-600 focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* XP & Level-Up Celebration Banner for Students */}
      {roleLabel === 'student' && xpRewardBanner && (
        <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-emerald-50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-slate-900 flex flex-wrap items-center gap-2">
                <span className="text-emerald-700 tabular-nums">
                  +{xpRewardBanner.xpGained} XP thăng cấp
                </span>
                <span>· Đã ghi nhớ "{xpRewardBanner.formTitle}"</span>
                {xpRewardBanner.chapterBonus && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-900 font-bold">
                    +50 XP thưởng trọn chương!
                  </span>
                )}
              </div>
              {xpRewardBanner.newRankTitle ? (
                <div className="text-amber-900 font-semibold">
                  Chúc mừng bạn đã thăng cấp danh hiệu mới: {xpRewardBanner.newRankTitle}!
                </div>
              ) : (
                <div className="text-slate-600 tabular-nums">
                  Tổng kinh nghiệm hiện tại: <strong>{progression.totalXp} XP</strong>
                  {progression.nextRank
                    ? ` · Còn ${progression.xpNeededForNext} XP lên "${progression.nextRank.title}"`
                    : ''}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenProgress && (
              <button
                type="button"
                onClick={onOpenProgress}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer"
              >
                Xem bảng danh hiệu
              </button>
            )}
            <button
              type="button"
              onClick={() => setXpRewardBanner(null)}
              aria-label="Đóng thông báo cộng điểm"
              className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Split Workspace */}
      {flatVisibleTopics.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-sky-500 mx-auto" />
          <div className="font-serif text-lg font-semibold text-slate-900">
            Không tìm thấy chủ đề phù hợp trong {activeGradeMeta.label}
          </div>
          <p className="text-xs text-slate-600">
            Thử nhập từ khóa ngắn hơn hoặc chuyển sang khối lớp bên dưới nếu từ khóa thuộc chương trình khác.
          </p>
          {otherGradeSearchMatches.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {otherGradeSearchMatches.map((m) => (
                <button
                  key={m.grade}
                  type="button"
                  onClick={() => handleSelectGrade(m.grade)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                >
                  Tìm thấy {m.count} chủ đề ở {m.label} →
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT NAVIGATION RAIL: Chương -> Chủ đề -> Dạng bài */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto shadow-2xs">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800">
                <Layers className="w-4 h-4 text-sky-600" />
                <span>Mục lục Chủ đề &amp; Dạng</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                {flatVisibleTopics.length} chủ đề
              </span>
            </div>

            <div className="space-y-4">
              {filteredChapters.map((chapter) => {
                const chTheme = getChapterTheme(chapter.id);
                return (
                  <div key={chapter.id} className="space-y-2">
                    <div className={`px-2 text-[11px] font-bold uppercase tracking-wider ${chTheme.kickerColorClass}`}>
                      {chapter.code} · {chapter.title}
                    </div>

                    <div className="space-y-1.5">
                      {chapter.topics.map((topic) => {
                        const isTopicSelected = activeEntry?.topic.id === topic.id;
                        const doneInTopic = topic.forms.filter((f) =>
                          completedIds.has(f.id)
                        ).length;

                        return (
                          <div key={topic.id} className="space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTopicId(topic.id);
                                setActiveFormFilterId(null);
                              }}
                              className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                                isTopicSelected
                                  ? chTheme.activeTopicCardClass
                                  : 'bg-slate-50/75 border-slate-200/80 text-slate-700 hover:bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                                <span
                                  className={
                                    isTopicSelected ? chTheme.kickerColorClass : 'text-slate-500'
                                  }
                                >
                                  {topic.order}
                                </span>
                                <span className="tabular-nums text-slate-500">
                                  {doneInTopic}/{topic.forms.length} dạng
                                </span>
                              </div>
                              <div className="text-xs font-semibold mt-0.5 leading-snug">
                                {topic.title}
                              </div>
                            </button>

                            {/* Nested Forms inside active Topic */}
                            {isTopicSelected && (
                              <div className="pl-3 space-y-1 pt-0.5">
                                {topic.forms.map((form) => {
                                  const isFormDone = completedIds.has(form.id);
                                  const isFormFocused = activeFormFilterId === form.id;
                                  return (
                                    <button
                                      key={form.id}
                                      type="button"
                                      onClick={() =>
                                        setActiveFormFilterId((prev) =>
                                          prev === form.id ? null : form.id
                                        )
                                      }
                                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-[11px] transition-colors cursor-pointer ${
                                        isFormFocused
                                          ? chTheme.activeFormRowClass
                                          : 'text-slate-700 hover:bg-slate-100'
                                      }`}
                                    >
                                      <span className="truncate">
                                        <strong className="mr-1">{form.code}:</strong>
                                        {form.title}
                                      </span>
                                      {isFormDone && (
                                        <CheckCircle2
                                          className={`w-3.5 h-3.5 shrink-0 ${
                                            isFormFocused ? 'text-white' : 'text-emerald-600'
                                          }`}
                                        />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* RIGHT READING CANVAS: Selected Topic Banner + Custom Illustration + Theory Forms */}
          {activeEntry && (
            <section className="lg:col-span-8 space-y-5 min-w-0">
              {/* Topic Hero Banner with Scientific Illustration */}
              <div
                className={`rounded-2xl border ${activeTheme.softBorderClass} ${activeTheme.heroWashClass} p-5 sm:p-6 shadow-2xs`}
              >
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                  <div className="xl:col-span-7 flex flex-col justify-between space-y-3">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className={`text-xs font-bold ${activeTheme.kickerColorClass}`}>
                          {activeEntry.chapter.code}: {activeEntry.chapter.title} ·{' '}
                          {activeEntry.topic.order} · {activeEntry.topic.forms.length} dạng kiến thức
                        </div>
                        {activeFormFilterId && (
                          <button
                            type="button"
                            onClick={() => setActiveFormFilterId(null)}
                            className={`text-xs font-bold hover:underline whitespace-nowrap shrink-0 cursor-pointer ${activeTheme.kickerColorClass}`}
                          >
                            Hiện toàn bộ {activeEntry.topic.forms.length} dạng
                          </button>
                        )}
                      </div>

                      <h2 className="font-serif text-2xl sm:text-[26px] font-semibold text-slate-900 leading-snug text-balance">
                        {activeEntry.topic.title}
                      </h2>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {activeEntry.topic.summary}
                      </p>
                    </div>
                  </div>

                  {/* Topic Scientific Illustration / Vector Schematic Card */}
                  {activeIllustration ? (
                    <div className="xl:col-span-5 flex flex-col">
                      <div
                        className={`relative flex-1 min-h-[190px] rounded-xl overflow-hidden border ${activeTheme.illustrationFrameClass} group`}
                      >
                        {!failedImages[activeIllustration.imageSrc] ? (
                          <img
                            src={activeIllustration.imageSrc}
                            alt={activeIllustration.alt}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({
                                ...prev,
                                [activeIllustration.imageSrc]: true,
                              }))
                            }
                            className="w-full h-full object-cover min-h-[190px] max-h-[240px] xl:max-h-full transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        ) : (
                          <div
                            className={`w-full h-full min-h-[190px] bg-gradient-to-br ${activeTheme.fallbackGradientClass} flex flex-col items-center justify-center p-5 text-white text-center`}
                          >
                            <FlaskConical className="w-9 h-9 mb-2 opacity-90" />
                            <div className="font-serif text-sm font-semibold">
                              {activeIllustration.captionTitle}
                            </div>
                          </div>
                        )}

                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent p-3.5 text-white">
                          <div className="text-xs font-bold leading-snug">
                            {activeIllustration.captionTitle}
                          </div>
                          <div className="text-[11px] text-slate-200 leading-snug line-clamp-2 mt-0.5">
                            {activeIllustration.captionSubtitle}
                          </div>
                        </div>

                        {!failedImages[activeIllustration.imageSrc] && (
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
                            aria-label="Phóng to hình minh họa bài học"
                            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/70 hover:bg-slate-950/90 text-white text-[11px] font-semibold backdrop-blur-xs cursor-pointer transition-colors"
                          >
                            <Maximize2 className="w-3 h-3" />
                            <span>Phóng to</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="xl:col-span-5 flex flex-col">
                      <TheoryTopicSchematic
                        chapterId={activeEntry.chapter.id}
                        captionTitle={activeEntry.topic.title}
                        captionSubtitle={activeEntry.topic.summary}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Forms List inside Topic */}
              {visibleForms.map((form) => {
                const isCompleted = completedIds.has(form.id);
                const needsReview = !isCompleted && needsReviewIds.has(form.id);
                const formQuizQuestions = getMiniQuizQuestionsForForm(
                  form.id,
                  activeEntry.chapter.id
                );
                return (
                  <article
                    key={form.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs"
                  >
                    {/* Form Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
                      <div className="space-y-1 min-w-0">
                        <div className={`text-xs font-bold ${activeTheme.kickerColorClass}`}>
                          {form.code}
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-slate-900">
                          {form.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {isCompleted ? (
                          <>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-emerald-50 border-emerald-300 text-emerald-800 text-xs font-bold whitespace-nowrap">
                              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                              <span>
                                {roleLabel === 'student'
                                  ? 'Đã hoàn thành · Đã nhận XP'
                                  : 'Đã hoàn thành kiểm tra'}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => openMiniQuiz(form, activeEntry.chapter)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                              <span>Ôn lại câu hỏi</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap ${
                                needsReview
                                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                                  : 'bg-slate-100 border-slate-200 text-slate-600'
                              }`}
                            >
                              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{needsReview ? 'Cần ôn lại' : 'Chưa kiểm tra'}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => openMiniQuiz(form, activeEntry.chapter)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold shadow-xs hover:brightness-105 whitespace-nowrap cursor-pointer transition-all"
                            >
                              <ClipboardCheck className="w-4 h-4 shrink-0" />
                              <span>
                                {roleLabel === 'student'
                                  ? `Kiểm tra nhanh (${formQuizQuestions.length} câu)`
                                  : `Xem kiểm tra nhanh (${formQuizQuestions.length} câu)`}
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Dấu hiệu nhận dạng */}
                    <div className="p-3.5 rounded-xl bg-amber-50/85 border border-amber-200 text-xs sm:text-sm text-amber-950 leading-relaxed flex items-start gap-2.5">
                      <Compass className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-amber-900 mr-1.5">
                          Nhận dạng &amp; trọng tâm:
                        </span>
                        <MathText text={form.recognition} inline />
                      </div>
                    </div>

                    {/* Kiến thức lí thuyết cốt lõi */}
                    <div className="space-y-3">
                      <div className={`text-xs font-bold uppercase tracking-wider ${activeTheme.kickerColorClass}`}>
                        1. Nội dung lí thuyết trọng tâm
                      </div>
                      <ul className="space-y-2.5 text-sm text-slate-800 leading-relaxed">
                        {form.corePoints.map((pt, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span
                              className={`w-6 h-6 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${activeTheme.numberBadgeClass}`}
                            >
                              {idx + 1}
                            </span>
                            <MathText text={pt} className="flex-1 leading-relaxed" />
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Hệ thống công thức & Đơn vị */}
                    {form.formulas.length > 0 && (
                      <div className="space-y-3">
                        <div className={`text-xs font-bold uppercase tracking-wider ${activeTheme.kickerColorClass}`}>
                          2. Công thức &amp; Đơn vị chuẩn
                        </div>
                        <div className="space-y-2.5">
                          {form.formulas.map((f, fIdx) => (
                            <div
                              key={fIdx}
                              className={`p-4 rounded-xl border ${activeTheme.softBorderClass} ${activeTheme.softBgClass} space-y-2`}
                            >
                              <div className={`text-xs font-bold ${activeTheme.titleColorClass}`}>
                                {f.label}
                              </div>
                              <div className="p-3 rounded-lg bg-white border border-slate-200/90 overflow-x-auto text-slate-950">
                                <MathText text={`$$${f.latex}$$`} />
                              </div>
                              <div className="text-xs text-slate-700 space-y-1 leading-relaxed">
                                <div>
                                  <strong className="text-sky-800">Đại lượng &amp; đơn vị:</strong>{' '}
                                  <MathText text={f.variables} inline />
                                </div>
                                {f.condition && (
                                  <div>
                                    <strong className="text-amber-800">Điều kiện áp dụng:</strong>{' '}
                                    <MathText text={f.condition} inline />
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Interactive Colorful Physics Diagram */}
                    {form.diagram && <TheoryDiagram kind={form.diagram} />}

                    {/* Tables */}
                    {form.tables &&
                      form.tables.map((tb, tIdx) => (
                        <div key={tIdx} className="space-y-2">
                          <div className={`text-xs font-bold uppercase tracking-wider ${activeTheme.kickerColorClass}`}>
                            {tb.title}
                          </div>
                          <div className="overflow-x-auto border border-slate-200 rounded-xl">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className={activeTheme.tableHeaderClass}>
                                  {tb.headers.map((h, hIdx) => (
                                    <th key={hIdx} className="px-3.5 py-2.5 font-bold">
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 bg-white">
                                {tb.rows.map((row, rIdx) => (
                                  <tr
                                    key={rIdx}
                                    className={
                                      rIdx % 2 === 1
                                        ? 'bg-slate-50/70 hover:bg-slate-100/70'
                                        : 'hover:bg-slate-50/80'
                                    }
                                  >
                                    {row.map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        className={`px-3.5 py-2.5 text-slate-800 leading-relaxed ${
                                          cIdx === 0 ? 'font-semibold text-slate-950' : ''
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

                    {/* Lỗi sai hay gặp */}
                    {form.pitfalls.length > 0 && (
                      <div className="p-4 rounded-xl bg-rose-50/85 border border-rose-200 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-800">
                          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                          <span>Lỗi sai hay gặp &amp; Cách tránh</span>
                        </div>
                        <ul className="space-y-1.5 text-xs text-rose-950 leading-relaxed list-disc pl-5">
                          {form.pitfalls.map((p, pIdx) => (
                            <li key={pIdx}>
                              <MathText text={p} inline />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                );
              })}

              {/* Prev / Next Topic Footer Navigation */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={activeEntryIndex <= 0}
                  onClick={() => {
                    if (activeEntryIndex > 0) {
                      setSelectedTopicId(flatVisibleTopics[activeEntryIndex - 1].topic.id);
                      setActiveFormFilterId(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Chủ đề trước</span>
                </button>

                <div className="text-xs font-medium text-slate-500 tabular-nums hidden sm:block">
                  Chủ đề {activeEntryIndex + 1} / {flatVisibleTopics.length}
                </div>

                <button
                  type="button"
                  disabled={
                    activeEntryIndex < 0 ||
                    activeEntryIndex >= flatVisibleTopics.length - 1
                  }
                  onClick={() => {
                    if (
                      activeEntryIndex >= 0 &&
                      activeEntryIndex < flatVisibleTopics.length - 1
                    ) {
                      setSelectedTopicId(flatVisibleTopics[activeEntryIndex + 1].topic.id);
                      setActiveFormFilterId(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer ${activeTheme.activeTabClass}`}
                >
                  <span>Chủ đề tiếp theo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}
        </div>
      )}



      {/* Optional Supplementary Theory Notes from Teacher's Reference Bank */}
      {theorySummariesFromBank.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <div>
                <h2 className="font-serif text-lg font-semibold text-slate-900">
                  Ghi chú lí thuyết bổ sung từ Kho chuẩn của Giáo viên ({theorySummariesFromBank.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Chỉ hiển thị phần tóm tắt kiến thức lí thuyết cốt lõi từ tài liệu đã nạp (đã ẩn toàn bộ câu hỏi bài tập).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowRefSummaries((v) => !v)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showRefSummaries ? 'Thu gọn ghi chú' : 'Xem ghi chú kho chuẩn'}
            </button>
          </div>

          {showRefSummaries && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {theorySummariesFromBank.map((mat) => (
                <div
                  key={mat.id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {mat.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {mat.subject} · {mat.topic}
                      </div>
                    </div>
                  </div>
                  <MathText
                    text={mat.knowledgeSummary}
                    className="text-xs text-slate-700 leading-relaxed whitespace-pre-line"
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Mini-Quiz Modal for Theory Verification */}
      {activeQuizModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => setActiveQuizModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Kiểm tra nhanh ${activeQuizModal.form.title}`}
            className="w-full max-w-2xl max-h-[92vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-indigo-50/90 via-white to-violet-50/80 flex items-start justify-between gap-3 shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                  <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {activeQuizModal.form.code} · {activeQuizModal.chapter.code}
                  </span>
                </div>
                <h3 className="font-serif text-lg sm:text-xl font-semibold text-slate-900 break-words">
                  Kiểm tra nhanh: {activeQuizModal.form.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {completedIds.has(activeQuizModal.form.id) ? (
                    <span>
                      Bạn đã hoàn thành dạng lí thuyết này trước đó. Lượt ôn lại giúp củng cố kiến thức (không cộng trùng XP).
                    </span>
                  ) : (
                    <span>
                      Trả lời đúng tối thiểu{' '}
                      <strong>
                        {getMiniQuizPassThreshold(activeQuizModal.questions.length)}/
                        {activeQuizModal.questions.length} câu
                      </strong>{' '}
                      để được công nhận Đã nắm vững
                      {roleLabel === 'student' ? ' và nhận +25 XP' : ''}.
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuizModal(null)}
                aria-label="Đóng hộp thoại kiểm tra nhanh"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Questions Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 bg-slate-50/50">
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
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 text-[11px] font-bold tabular-nums">
                          Câu {qIdx + 1}/{activeQuizModal.questions.length}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {q.type === 'mcq' ? 'Trắc nghiệm' : 'Đúng / Sai'}
                        </span>
                      </div>
                      {isSubmitted && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            isRight ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isRight ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>Đúng</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 shrink-0" />
                              <span>Chưa đúng</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-semibold text-slate-900 leading-relaxed break-words [overflow-wrap:anywhere]">
                      <MathText text={q.prompt} />
                    </div>

                    {q.type === 'mcq' ? (
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isSelected = chosen === optIdx;
                          const isCorrectOpt = q.correctOption === optIdx;

                          let btnClass =
                            'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40';
                          if (!isSubmitted && isSelected) {
                            btnClass =
                              'border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500/30';
                          } else if (isSubmitted) {
                            if (isCorrectOpt) {
                              btnClass =
                                'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                            } else if (isSelected && !isCorrectOpt) {
                              btnClass = 'border-rose-400 bg-rose-50 text-rose-900';
                            } else {
                              btnClass = 'border-slate-200 bg-white text-slate-500 opacity-80';
                            }
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={isSubmitted}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm flex items-start gap-2.5 transition-all whitespace-normal break-words [overflow-wrap:anywhere] ${
                                isSubmitted ? 'cursor-default' : 'cursor-pointer'
                              } ${btnClass}`}
                            >
                              <span
                                className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                                  isSubmitted && isCorrectOpt
                                    ? 'bg-emerald-600 text-white'
                                    : isSubmitted && isSelected && !isCorrectOpt
                                      ? 'bg-rose-600 text-white'
                                      : isSelected
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-white border border-slate-300 text-slate-700'
                                }`}
                              >
                                {letter}
                              </span>
                              <span className="flex-1 min-w-0 leading-relaxed">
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

                          let btnClass =
                            'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40';
                          if (!isSubmitted && isSelected) {
                            btnClass =
                              'border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500/30';
                          } else if (isSubmitted) {
                            if (isCorrectBool) {
                              btnClass =
                                'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                            } else if (isSelected && !isCorrectBool) {
                              btnClass = 'border-rose-400 bg-rose-50 text-rose-900';
                            } else {
                              btnClass = 'border-slate-200 bg-white text-slate-500 opacity-80';
                            }
                          }

                          return (
                            <button
                              key={String(boolVal)}
                              type="button"
                              disabled={isSubmitted}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: boolVal }))
                              }
                              className={`min-h-[46px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                                isSubmitted ? 'cursor-default' : 'cursor-pointer'
                              } ${btnClass}`}
                            >
                              <span>{boolVal ? 'Đúng' : 'Sai'}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {isSubmitted && (
                      <div
                        className={`p-3 rounded-xl border text-xs leading-relaxed break-words ${
                          isRight
                            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                            : 'bg-amber-50/90 border-amber-200 text-amber-950'
                        }`}
                      >
                        <strong className="mr-1">
                          {isRight ? 'Giải thích:' : 'Gợi ý ôn lại:'}
                        </strong>
                        <MathText text={q.explanation} inline />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-4 border-t border-slate-200 bg-white space-y-3 shrink-0">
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
                          : roleLabel === 'student'
                            ? `Hoàn thành ôn tập (${quizResult.correctCount}/${quizResult.totalCount} câu đúng)!`
                            : `Đạt yêu cầu (${quizResult.correctCount}/${quizResult.totalCount} câu đúng)!`
                        : `Chưa đạt (${quizResult.correctCount}/${quizResult.totalCount} câu đúng — cần tối thiểu ${quizResult.requiredCount}/${quizResult.totalCount} câu).`}
                    </div>
                    <div className="text-xs opacity-90">
                      {quizResult.passed ? (
                        quizResult.xpGained > 0 ? (
                          <span>
                            Dạng lí thuyết đã được ghi nhận "Đã nắm vững".
                            {quizResult.chapterBonus ? ' Đã mở khóa +50 XP thưởng trọn chương!' : ''}
                            {quizResult.newRankTitle
                              ? ` Chúc mừng thăng cấp: ${quizResult.newRankTitle}!`
                              : ''}
                          </span>
                        ) : roleLabel === 'student' ? (
                          'Dạng này đã được công nhận và cộng XP trước đó (không cộng trùng XP).'
                        ) : (
                          'Chế độ xem trước của Giáo viên.'
                        )
                      ) : (
                        'Bạn chưa được cộng XP (0 XP). Hãy đọc lại gợi ý ở trên và bấm Thử lại nhé!'
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {!quizResult?.submitted ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveQuizModal(null)}
                      className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Đóng
                    </button>
                    <button
                      type="button"
                      disabled={activeQuizModal.questions.some(
                        (q) => quizAnswers[q.id] === undefined
                      )}
                      onClick={handleSubmitMiniQuiz}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold shadow-xs hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Kiểm tra kết quả (
                      {
                        activeQuizModal.questions.filter(
                          (q) => quizAnswers[q.id] !== undefined
                        ).length
                      }
                      /{activeQuizModal.questions.length})
                    </button>
                  </>
                ) : quizResult.passed ? (
                  <button
                    type="button"
                    onClick={() => setActiveQuizModal(null)}
                    className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    Hoàn tất
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveQuizModal(null)}
                      className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Đóng để ôn lại
                    </button>
                    <button
                      type="button"
                      onClick={handleRetryMiniQuiz}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 cursor-pointer"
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

      {/* Lightbox Modal for Zooming Topic Illustration */}
      {zoomedIllustration && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomedIllustration(null)}
        >
          <div
            className="max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
              <div>
                <div className="font-serif text-base font-semibold text-slate-900">
                  {zoomedIllustration.title}
                </div>
                <div className="text-xs text-slate-600">{zoomedIllustration.subtitle}</div>
              </div>
              <button
                type="button"
                onClick={() => setZoomedIllustration(null)}
                aria-label="Đóng hình minh họa"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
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
