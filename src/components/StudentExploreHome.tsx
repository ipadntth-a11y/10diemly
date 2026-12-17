import {
  ArrowRight,
  Award,
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  Flame,
  FlaskConical,
  Gift,
  Lightbulb,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  GRADE_CURRICULUM_PACKS,
  type PhysicsGradeId,
} from '../data/physicsTheoryCurriculum';
import { PHYSICS_SHOWCASE_IMAGES } from '../data/physicsShowcaseAssets';
import { VAT_LI_12_EXPERIMENT_QUESTIONS } from '../data/vatLi12ExperimentBank';
import {
  fetchClassBreakthroughLeaderboard,
  type ClassBreakthroughLeaderEntry,
} from '../services/firestoreService';
import type { ClassRoster, Classroom, Exam, StudentJournalEntry } from '../types';
import type { DailyStreakSummary } from '../utils/dailyStreak';
import {
  formatGradeLabel,
  GRADE_LEVEL_OPTIONS,
  inferExamGrade,
  inferRosterGrade,
  isExamAssignedToClass,
  type GradeKey,
} from '../utils/examAssignment';
import {
  getNameFrameMeta,
  type PendingMysteryBox,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import type { StudentProgressionSummary } from '../utils/studentGamification';
import { maskStudentDisplayName } from '../utils/studentPrivacy';
import type { StudentWeeklyKpiSummary } from '../utils/weeklyKpi';
import {
  Christmas3DGiftBox,
  ChristmasPineGarlandCorner,
} from './Christmas3DIcons';

interface StudentExploreHomeProps {
  studentName: string;
  availableExams: Exam[];
  journalEntries: StudentJournalEntry[];
  progression: StudentProgressionSummary;
  streak: DailyStreakSummary;
  weeklyKpi?: StudentWeeklyKpiSummary;
  activeClassRoster?: ClassRoster | null;
  selectableClassRosters?: ClassRoster[];
  teacherClasses?: Classroom[];
  privacyMaskIdentity?: boolean;
  rewardState?: StudentRewardState;
  onOpenPendingBox?: (box: PendingMysteryBox) => void;
  onOpenRewardBag?: () => void;
  onSelectClassJoinCode?: (joinCode: string) => void;
  onSelectExamToStart: (exam: Exam, practiceMode?: boolean) => void;
  onGoToExamRoom: () => void;
  onGoToPracticeRoom?: () => void;
  onGoToTheory: (grade?: PhysicsGradeId) => void;
  onGoToLab: (tab: 'sim' | 'virtual' | 'practice') => void;
  onGoToProgress: () => void;
}

type ExploreMode = 'sim' | 'virtual' | 'practice';
type DomainFilter = 'all' | 'thermal' | 'em' | 'nuclear';

export function StudentExploreHome({
  studentName,
  availableExams,
  journalEntries,
  progression,
  streak,
  weeklyKpi,
  activeClassRoster = null,
  selectableClassRosters = [],
  teacherClasses = [],
  privacyMaskIdentity = false,
  rewardState,
  onOpenPendingBox,
  onOpenRewardBag,
  onSelectClassJoinCode,
  onSelectExamToStart,
  onGoToExamRoom,
  onGoToPracticeRoom,
  onGoToTheory,
  onGoToLab,
  onGoToProgress,
}: StudentExploreHomeProps) {
  const { effectiveTheme, themeMeta, examCountdown } = useAppTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [exploreMode, setExploreMode] = useState<ExploreMode>('sim');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('all');
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});
  const [selectedLeaderboardJoinCode, setSelectedLeaderboardJoinCode] = useState<string>('');
  const [browseGradeFilter, setBrowseGradeFilter] = useState<GradeKey>(() =>
    (activeClassRoster ? inferRosterGrade(activeClassRoster, teacherClasses) : null) || '12'
  );
  const [leaderboardRows, setLeaderboardRows] = useState<ClassBreakthroughLeaderEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [leaderboardReloadTick, setLeaderboardReloadTick] = useState(0);

  const activeRosterGrade = useMemo(
    () => (activeClassRoster ? inferRosterGrade(activeClassRoster, teacherClasses) : null),
    [activeClassRoster, teacherClasses]
  );

  useEffect(() => {
    if (activeRosterGrade) {
      setBrowseGradeFilter(activeRosterGrade);
    }
  }, [activeRosterGrade]);

  const effectiveGradeKey: GradeKey = activeRosterGrade || browseGradeFilter;
  const rostersInSelectedGrade = useMemo(
    () =>
      selectableClassRosters.filter((r) => {
        const g = inferRosterGrade(r, teacherClasses);
        return g === null || g === effectiveGradeKey;
      }),
    [selectableClassRosters, teacherClasses, effectiveGradeKey]
  );

  const effectiveLeaderboardRoster = useMemo(() => {
    if (selectedLeaderboardJoinCode) {
      const picked = selectableClassRosters.find(
        (r) => r.joinCode.toUpperCase() === selectedLeaderboardJoinCode.toUpperCase()
      );
      if (picked) return picked;
    }
    if (activeClassRoster) return activeClassRoster;
    return selectableClassRosters[0] || null;
  }, [selectedLeaderboardJoinCode, activeClassRoster, selectableClassRosters]);

  useEffect(() => {
    if (!effectiveLeaderboardRoster) {
      setLeaderboardRows([]);
      setLeaderboardError(null);
      return;
    }
    let active = true;
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    fetchClassBreakthroughLeaderboard(effectiveLeaderboardRoster, leaderboardReloadTick > 0)
      .then((rows) => {
        if (!active) return;
        setLeaderboardRows(rows);
      })
      .catch(() => {
        if (!active) return;
        setLeaderboardError('Chưa tải được bảng xếp hạng lớp lúc này.');
      })
      .finally(() => {
        if (active) setLeaderboardLoading(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveLeaderboardRoster, leaderboardReloadTick]);

  const markFailed = (key: string) => {
    setFailedImgs((prev) => ({ ...prev, [key]: true }));
  };

  const totalPracticeQuestions = VAT_LI_12_EXPERIMENT_QUESTIONS.length;
  const solvedCount = progression.solvedLabCount;
  const practiceRingPct = Math.min(
    100,
    Math.round((solvedCount / Math.max(1, totalPracticeQuestions)) * 100)
  );
  const ringCircumference = 2 * Math.PI * 16;
  const ringDashOffset =
    ringCircumference - (practiceRingPct / 100) * ringCircumference;

  const showcaseItems: Array<{
    id: string;
    domain: Exclude<DomainFilter, 'all'>;
    mode: ExploreMode;
    tag: string;
    title: string;
    description: string;
    xpText: string;
    ctaLabel: string;
    imgKey: keyof typeof PHYSICS_SHOWCASE_IMAGES;
    onOpen: () => void;
  }> = [
    {
      id: 'flux_3d',
      domain: 'em',
      mode: 'sim',
      tag: '3D tương tác · Từ trường',
      title: 'Từ thông 3D qua khung dây',
      description:
        'Khám phá từ trường qua khung dây, thay đổi góc nghiêng α và diện tích vòng dây.',
      xpText: '+15 XP',
      ctaLabel: 'Khám phá',
      imgKey: 'simFlux3d',
      onOpen: () => onGoToLab('sim'),
    },
    {
      id: 'specific_heat_3d',
      domain: 'thermal',
      mode: 'sim',
      tag: '3D tương tác · Vật lí nhiệt',
      title: 'Nhiệt dung riêng (Q = mcΔT)',
      description:
        'Đo nhiệt lượng cấp vào nước và kim loại bằng nhiệt lượng kế 3D và đồ thị T(t).',
      xpText: '+15 XP',
      ctaLabel: 'Khám phá',
      imgKey: 'simCalorimeter3d',
      onOpen: () => onGoToLab('sim'),
    },
    {
      id: 'latent_fusion_3d',
      domain: 'thermal',
      mode: 'sim',
      tag: '3D tương tác · Chuyển thể',
      title: 'Nhiệt nóng chảy riêng (Q = λm)',
      description:
        'Quan sát nước đá chuyển pha ở 0°C với đường đẳng nhiệt và cảm biến nhiệt độ 3D.',
      xpText: '+15 XP',
      ctaLabel: 'Khám phá',
      imgKey: 'simFusion3d',
      onOpen: () => onGoToLab('sim'),
    },
    {
      id: 'ideal_gas_3d',
      domain: 'thermal',
      mode: 'virtual',
      tag: 'PhET & PTN Ảo · Khí lí tưởng',
      title: 'PhET Chất khí & Định luật Boyle, Charles',
      description:
        'Tương tác PhET Gas Properties / Xi-lanh 3D và hoàn thành phiếu thực hành (≥ 80%).',
      xpText: '+30 XP',
      ctaLabel: 'Thực hành',
      imgKey: 'idealGas',
      onOpen: () => onGoToLab('virtual'),
    },
    {
      id: 'nuclear_theory',
      domain: 'nuclear',
      mode: 'practice',
      tag: 'Chuyên đề · Vật lí hạt nhân',
      title: 'Hạt nhân, Phóng xạ & Luyện đề',
      description: `Hệ thống ${progression.totalFormsCount} dạng lí thuyết trọng tâm và ${totalPracticeQuestions} câu thực hành chuẩn SGK.`,
      xpText: '+25 XP',
      ctaLabel: 'Ôn luyện',
      imgKey: 'nuclear',
      onOpen: () => onGoToTheory('12'),
    },
  ];

  const visibleShowcase = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return showcaseItems.filter((item) => {
      if (domainFilter !== 'all' && item.domain !== domainFilter) return false;
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.tag.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [domainFilter, searchQuery]);

  const assignedExamsForActiveClass = useMemo(() => {
    if (!activeClassRoster) return [];
    const isRealClass =
      Boolean(activeClassRoster.teacherId) &&
      activeClassRoster.teacherId !== 'sample_teacher';
    return availableExams.filter((ex) => {
      if (isRealClass && ex.teacherId !== activeClassRoster.teacherId) {
        return false;
      }
      const strictOk = isExamAssignedToClass(
        ex,
        {
          classId: activeClassRoster.classId,
          className: activeClassRoster.className,
        },
        { strict: isRealClass || ex.teacherId !== 'sample_teacher' }
      );
      if (!strictOk) return false;
      if (activeRosterGrade) {
        const exGrade = inferExamGrade(ex, teacherClasses);
        if (exGrade && exGrade !== activeRosterGrade) return false;
      }
      return true;
    });
  }, [availableExams, activeClassRoster, activeRosterGrade, teacherClasses]);

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return assignedExamsForActiveClass.slice(0, 6);
    return assignedExamsForActiveClass.filter(
      (ex) =>
        ex.title.toLowerCase().includes(q) ||
        ex.examCode.toLowerCase().includes(q) ||
        ex.subject.toLowerCase().includes(q)
    );
  }, [assignedExamsForActiveClass, searchQuery]);

  const greetingName = studentName.trim() || 'bạn';

  return (
    <div className="space-y-6">
      {/* Top Search Bar & Rank Quick Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-[#6D28D9]/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mô phỏng 3D, chuyên đề, mã đề kiểm tra..."
            className="w-full h-11 pl-10 pr-10 rounded-full bg-white border border-indigo-100 text-sm text-[#1E1B4B] placeholder:text-slate-400 focus:outline-none focus:border-[#6D28D9] shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          {rewardState && rewardState.pendingBoxes.length > 0 && onOpenPendingBox && (
            <button
              type="button"
              onClick={() => onOpenPendingBox(rewardState.pendingBoxes[0])}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-white text-xs font-extrabold shadow-xs hover:brightness-105 cursor-pointer whitespace-nowrap ${
                effectiveTheme === 'christmas'
                  ? 'bg-gradient-to-r from-[#DC2626] to-[#15803D]'
                  : effectiveTheme === 'tet'
                    ? 'bg-gradient-to-r from-[#E11D48] to-[#F59E0B]'
                    : 'bg-gradient-to-r from-[#FF8A00] to-[#FF5500]'
              }`}
            >
              {effectiveTheme === 'christmas' ? (
                <Christmas3DGiftBox className="w-4 h-4 shrink-0" />
              ) : effectiveTheme === 'tet' ? (
                <span className="text-sm leading-none">{themeMeta.giftBoxEmoji}</span>
              ) : (
                <Gift className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                Mở {themeMeta.giftBoxShortName} ({rewardState.pendingBoxes.length})
              </span>
            </button>
          )}
          {(() => {
            const activeFrame = getNameFrameMeta(rewardState?.equippedFrameId);
            return (
              <button
                type="button"
                onClick={onOpenRewardBag ?? onGoToProgress}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold text-[#1E1B4B] cursor-pointer transition-colors tabular-nums whitespace-nowrap ${
                  activeFrame
                    ? activeFrame.containerClass
                    : 'bg-white border border-indigo-100 hover:border-[#6D28D9] shadow-2xs'
                }`}
              >
                <Award className="w-4 h-4 text-[#FF7A00] shrink-0" />
                <span>
                  Chào {greetingName} · Cấp {progression.currentRank.level} ·{' '}
                  {progression.totalXp.toLocaleString('vi-VN')} XP
                </span>
              </button>
            );
          })()}
        </div>
      </div>

      {/* Radiant Outer-Cover-Matched Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl theme-student-hero christmas-card-frame border-2 border-white shadow-[0_18px_42px_-16px_rgba(79,70,229,0.28)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {effectiveTheme === 'christmas' && (
          <ChristmasPineGarlandCorner
            side="left"
            className="absolute -top-1 -left-2 w-24 h-14 opacity-90 z-20"
          />
        )}
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-3.5 z-10">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="text-[11px] font-extrabold tracking-[0.08em] uppercase"
              style={{ color: 'var(--student-accent-primary)' }}
            >
              {effectiveTheme !== 'default' ? `${themeMeta.giftBoxEmoji} ` : ''}
              HỌC QUA TRẢI NGHIỆM · VẬT LÍ {effectiveGradeKey}
            </div>
            {effectiveTheme === 'exam' && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-700 text-white text-[11px] font-extrabold shadow-2xs tabular-nums">
                <Flame className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  Đếm ngược {examCountdown.label}: {examCountdown.statusText} ({examCountdown.formattedDate})
                </span>
              </div>
            )}
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold leading-[1.15] text-balance">
            <span className="text-[#1E1B4B]">Chạm vào khoa học, </span>
            <span style={{ color: 'var(--student-accent-warm)' }}>hiểu sâu Vật lí!</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#312E81]/85 max-w-lg leading-relaxed font-medium">
            Quan sát mô phỏng 3D trực quan · Thực hành PTN Ảo · Vận dụng làm bài kiểm tra tích lũy XP và nâng cấp danh hiệu mỗi ngày.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => (onGoToPracticeRoom ? onGoToPracticeRoom() : onGoToExamRoom())}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-xs sm:text-sm font-extrabold shadow-[0_8px_20px_-6px_rgba(255,85,0,0.5)] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Luyện tập chinh phục (&gt;80%)</span>
            </button>
            <button
              type="button"
              onClick={onGoToExamRoom}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/95 border border-[#C4B5FD] hover:border-[#6D28D9] text-[#4C1D95] text-xs sm:text-sm font-bold shadow-2xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#6D28D9]" />
              <span>Vào phòng thi</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[210px]">
          {!failedImgs.studentBanner ? (
            <img
              src={PHYSICS_SHOWCASE_IMAGES.studentBanner}
              alt="Mô phỏng nam châm và cuộn dây Vật lí 3D"
              referrerPolicy="no-referrer"
              onError={() => markFailed('studentBanner')}
              className="w-full h-full object-cover block"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8 text-[#5B21B6]">
              <FlaskConical className="w-14 h-14" />
            </div>
          )}
        </div>
      </section>

      {/* 4-Card Progress Strip (Streak / Conquered Questions / Rank & XP / Honor Badges) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-indigo-100 christmas-card-frame px-4 py-3.5 shadow-[0_8px_22px_-12px_rgba(79,70,229,0.18)] flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FFEDD5] to-[#FED7AA] border border-orange-200 flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6 text-[#FF5500] fill-[#FF8A00]" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#9A3412] uppercase tracking-wider">
              Chuỗi ngày ôn tập
            </div>
            <div className="text-base font-extrabold text-[#1E1B4B] tabular-nums">
              {streak.streakCount} ngày liên tiếp
            </div>
            <div className="text-[11px] text-slate-500">
              {streak.todayCompleted ? 'Đã hoàn thành hôm nay' : 'Làm 1 câu để giữ chuỗi'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (onGoToPracticeRoom ? onGoToPracticeRoom() : onGoToLab('practice'))}
          className="text-left rounded-2xl bg-white border border-indigo-100 hover:border-[#7C3AED]/50 px-4 py-3.5 shadow-[0_8px_22px_-12px_rgba(79,70,229,0.18)] flex items-center gap-3.5 transition-colors cursor-pointer"
        >
          <svg viewBox="0 0 40 40" className="w-11 h-11 shrink-0" aria-hidden="true">
            <circle
              cx="20"
              cy="20"
              r="16"
              fill="none"
              stroke="#E0E7FF"
              strokeWidth="4.5"
            />
            <circle
              cx="20"
              cy="20"
              r="16"
              fill="none"
              stroke="#6D28D9"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringDashOffset}
              transform="rotate(-90 20 20)"
            />
          </svg>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#6D28D9] uppercase tracking-wider">
              Câu đã chinh phục
            </div>
            <div className="text-base font-extrabold text-[#1E1B4B] tabular-nums">
              {progression.conqueredQuestionsCount} câu
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              Gồm {solvedCount}/{totalPracticeQuestions} câu thí nghiệm
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToProgress}
          className="text-left rounded-2xl bg-white border border-indigo-100 hover:border-[#7C3AED]/50 px-4 py-3.5 shadow-[0_8px_22px_-12px_rgba(79,70,229,0.18)] flex items-center gap-3.5 transition-colors cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE] border border-indigo-200 flex items-center justify-center shrink-0">
            <Star className="w-6 h-6 text-[#6D28D9] fill-[#7C3AED]" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-base font-extrabold text-[#1E1B4B] tabular-nums">
                {progression.totalXp.toLocaleString('vi-VN')} XP
              </span>
              <span className="text-[11px] font-semibold text-[#6D28D9] tabular-nums truncate">
                Cấp {progression.currentRank.level}/8
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-indigo-50 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF8A00] to-[#6D28D9] transition-all duration-300"
                style={{ width: `${Math.max(6, progression.levelProgressPct)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-600 truncate tabular-nums">
              {progression.nextRank
                ? `Còn ${progression.xpNeededForNext.toLocaleString('vi-VN')} XP lên Cấp ${progression.nextRank.level}`
                : `${progression.currentRank.title} · Đỉnh cao Cấp 8`}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToProgress}
          className="text-left rounded-2xl bg-white border border-indigo-100 hover:border-[#7C3AED]/50 px-4 py-3.5 shadow-[0_8px_22px_-12px_rgba(79,70,229,0.18)] flex items-center gap-3.5 transition-colors cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] border border-amber-200 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6 text-[#D97706]" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#B45309] uppercase tracking-wider">
              Huy hiệu đạt được
            </div>
            <div className="text-base font-extrabold text-[#1E1B4B] tabular-nums">
              {progression.unlockedBadgesCount}/{progression.badges.length} huy hiệu
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              Bấm xem bộ sưu tập danh hiệu
            </div>
          </div>
        </button>
      </div>

      {/* Honor Badges + Class 'Top bứt phá' Leaderboard */}
      <section
        aria-label="Huy hiệu và Bảng xếp hạng Top bứt phá của lớp"
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* Left: Honor Badges Showcase */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-indigo-100 p-5 shadow-[0_12px_26px_-14px_rgba(79,70,229,0.18)] space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#1E1B4B] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#F59E0B] shrink-0" />
              <span>Huy hiệu chinh phục</span>
            </h2>
            <button
              type="button"
              onClick={onGoToProgress}
              className="text-xs font-bold text-[#6D28D9] hover:underline cursor-pointer whitespace-nowrap"
            >
              Xem tất cả →
            </button>
          </div>

          <div className="divide-y divide-indigo-50">
            {progression.badges.slice(0, 5).map((badge) => (
              <div
                key={badge.id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      badge.unlocked
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-extrabold truncate ${
                        badge.unlocked ? 'text-[#1E1B4B]' : 'text-slate-600'
                      }`}
                    >
                      {badge.title}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1">
                      {badge.description}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold tabular-nums shrink-0 ${
                    badge.unlocked ? 'text-emerald-700' : 'text-[#6D28D9]'
                  }`}
                >
                  {badge.unlocked ? 'Đã mở' : badge.progressLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Class 'Top bứt phá' Leaderboard */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-indigo-100 p-5 shadow-[0_12px_26px_-14px_rgba(79,70,229,0.18)] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#1E1B4B] flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#FF5500] shrink-0" />
                <span>Bảng xếp hạng «Top bứt phá»</span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Xếp theo mức tăng điểm qua các lần luyện tập &amp; tỷ lệ câu chinh phục thực tế của lớp
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectableClassRosters.length > 0 && (
                <select
                  aria-label="Chọn lớp xem bảng xếp hạng"
                  value={effectiveLeaderboardRoster?.joinCode || ''}
                  onChange={(e) => setSelectedLeaderboardJoinCode(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                >
                  {selectableClassRosters.map((r) => (
                    <option key={r.joinCode} value={r.joinCode}>
                      Lớp {r.className}
                    </option>
                  ))}
                </select>
              )}
              {effectiveLeaderboardRoster && (
                <button
                  type="button"
                  disabled={leaderboardLoading}
                  onClick={() => setLeaderboardReloadTick((t) => t + 1)}
                  aria-label="Làm mới bảng xếp hạng lớp"
                  className="p-1.5 rounded-xl border border-indigo-100 bg-white text-[#4F46E5] hover:bg-[#F5F7FF] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${leaderboardLoading ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
          </div>

          {!effectiveLeaderboardRoster ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Chọn lớp học trong Phòng thi hoặc đăng nhập tài khoản học sinh để xem bảng xếp hạng Top bứt phá của lớp.
            </div>
          ) : leaderboardLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs font-semibold text-[#4F46E5]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang tổng hợp dữ liệu bứt phá Lớp {effectiveLeaderboardRoster.className}...</span>
            </div>
          ) : leaderboardError ? (
            <div className="py-5 text-center text-xs text-[#B91C1C]">
              {leaderboardError}
            </div>
          ) : leaderboardRows.length === 0 ? (
            <div className="py-6 text-center space-y-1.5 text-xs text-slate-500">
              <div className="font-bold text-[#1E1B4B]">
                Lớp {effectiveLeaderboardRoster.className} chưa có bài nộp trên hệ thống
              </div>
              <p>
                Hoàn thành bài kiểm tra hoặc bài luyện đầu tiên để ghi danh vào Top bứt phá của lớp!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-indigo-50">
              {leaderboardRows.slice(0, 6).map((row, idx) => {
                const isMe =
                  studentName.trim().length > 0 &&
                  row.studentName.trim().toLowerCase() === studentName.trim().toLowerCase();
                const shownName =
                  privacyMaskIdentity && !isMe
                    ? maskStudentDisplayName(row.studentName, true)
                    : row.studentName;
                return (
                  <div
                    key={row.studentKey}
                    className={`py-2.5 px-2 rounded-xl flex items-center justify-between gap-3 ${
                      isMe ? 'bg-[#EEF2FF]/75' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                          idx === 0
                            ? 'bg-amber-100 text-[#B45309]'
                            : idx === 1
                              ? 'bg-slate-200 text-slate-800'
                              : idx === 2
                                ? 'bg-orange-100 text-[#9A3412]'
                                : 'bg-indigo-50 text-[#4338CA]'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#1E1B4B] truncate">
                          {shownName}
                          {isMe ? ' (Bạn)' : ''}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {row.attemptsCount} bài · {row.conqueredQuestions} câu đúng
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-xs font-extrabold text-[#1E1B4B]">
                        {row.latestScore10.toFixed(1)}/10
                      </div>
                      <div
                        className={`text-[11px] font-bold inline-flex items-center gap-0.5 ${
                          row.improvementDelta10 > 0
                            ? 'text-emerald-700'
                            : 'text-[#4F46E5]'
                        }`}
                      >
                        {row.improvementDelta10 > 0 ? (
                          <>
                            <TrendingUp className="w-3 h-3" />
                            <span>+{row.improvementDelta10.toFixed(1)}đ bứt phá</span>
                          </>
                        ) : (
                          <span>Cao nhất {row.bestScore10.toFixed(1)}đ</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Main 2-Column Interactive Workspace + Right Companion Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Area (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Interactive Mode Bar matching cover buttons */}
          <div className="rounded-2xl bg-white border border-indigo-100 p-1.5 shadow-2xs flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'sim' as const,
                  label: 'Mô phỏng 3D (8)',
                  icon: Box,
                  onClick: () => setExploreMode('sim'),
                },
                {
                  id: 'virtual' as const,
                  label: 'Phòng thí nghiệm ảo (2)',
                  icon: FlaskConical,
                  onClick: () => setExploreMode('virtual'),
                },
                {
                  id: 'practice' as const,
                  label: `Thực hành (${totalPracticeQuestions} câu)`,
                  icon: Lightbulb,
                  onClick: () => setExploreMode('practice'),
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = exploreMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    tab.onClick();
                    onGoToLab(tab.id);
                  }}
                  className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white shadow-sm'
                      : 'text-[#312E81] hover:bg-indigo-50/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Section Heading + Domain Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1E1B4B] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FF7A00] shrink-0" />
              <span>Khám phá mô phỏng &amp; chuyên đề</span>
            </h2>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'thermal', label: 'Nhiệt & Khí' },
                  { id: 'em', label: 'Điện từ học' },
                  { id: 'nuclear', label: 'Hạt nhân' },
                ] as const
              ).map((f) => {
                const active = domainFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDomainFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-2xs'
                        : 'bg-white border border-indigo-100 text-[#312E81] hover:border-indigo-300'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D Showcase Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {visibleShowcase.map((card) => (
              <div
                key={card.id}
                className="group rounded-3xl bg-white border border-indigo-100 hover:border-[#7C3AED]/50 shadow-[0_12px_26px_-14px_rgba(79,70,229,0.22)] hover:-translate-y-0.5 transition-all duration-200 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#D8F3FF] to-[#EAE0FF] aspect-[4/3]">
                    {!failedImgs[card.imgKey] ? (
                      <img
                        src={PHYSICS_SHOWCASE_IMAGES[card.imgKey]}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        onError={() => markFailed(card.imgKey)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 block"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#5B21B6]">
                        <Box className="w-9 h-9" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 px-0.5">
                    <div className="text-[11px] font-bold text-[#6D28D9]">
                      {card.tag}
                    </div>
                    <h3 className="text-sm font-extrabold text-[#1E1B4B] leading-snug group-hover:text-[#5B21B6] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {card.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 px-0.5">
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#B45309] tabular-nums">
                    <Star className="w-3.5 h-3.5 text-[#F59E0B] fill-[#FBBF24]" />
                    <span>{card.xpText}</span>
                  </span>

                  <button
                    type="button"
                    onClick={card.onOpen}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-xs font-extrabold shadow-2xs cursor-pointer whitespace-nowrap"
                  >
                    <span>{card.ctaLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Companion Sidebar (4 cols): Daily Challenge + Discovery Roadmap + 7-Day Streak */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Today's Challenge Card */}
          <div className="rounded-3xl bg-gradient-to-br from-[#FFF9DB] via-[#FEF3C7] to-[#FDE68A] border-2 border-white shadow-[0_14px_30px_-14px_rgba(245,158,11,0.35)] p-5 space-y-3.5 text-center">
            <div className="flex items-center justify-center">
              <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-white/90 bg-[#FEF3C7] shadow-[0_10px_22px_-8px_rgba(217,119,6,0.4)] flex items-center justify-center">
                {!failedImgs.trophy3d ? (
                  <img
                    src={PHYSICS_SHOWCASE_IMAGES.trophy3d}
                    alt="Cúp vàng 3D thử thách hôm nay"
                    referrerPolicy="no-referrer"
                    onError={() => markFailed('trophy3d')}
                    className="w-full h-full object-cover scale-110 block"
                  />
                ) : (
                  <Star className="w-10 h-10 text-[#F59E0B] fill-[#FBBF24]" />
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9A3412]">
                Thử thách hôm nay
              </div>
              <h3 className="text-lg font-extrabold text-[#1E1B4B]">
                Chinh phục mục tiêu +15 XP
              </h3>
              <p className="text-xs text-[#4338CA]/85 leading-relaxed">
                Hoàn thành 1 mô phỏng trực quan hoặc 1 câu thực hành để giữ chuỗi học tập hôm nay.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onGoToLab('sim')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <span>Tham gia ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Discovery Roadmap Card */}
          <div className="rounded-3xl bg-white border border-indigo-100 p-5 shadow-[0_12px_26px_-14px_rgba(79,70,229,0.2)] space-y-3.5">
            <h3 className="text-base font-extrabold text-[#1E1B4B]">
              Lộ trình khám phá hiệu quả
            </h3>
            <div className="space-y-2.5">
              {[
                {
                  step: '1',
                  title: 'Quan sát mô phỏng 3D',
                  sub: 'Kéo thanh trượt & xem đồ thị trực tiếp',
                  onClick: () => onGoToLab('sim'),
                },
                {
                  step: '2',
                  title: 'Thực hành PTN Ảo',
                  sub: 'Thí nghiệm Chất khí & Từ trường',
                  onClick: () => onGoToLab('virtual'),
                },
                {
                  step: '3',
                  title: 'Ôn lí thuyết & Thi thử',
                  sub: 'Ghi nhớ công thức Lớp 10 · 11 · 12',
                  onClick: () => onGoToTheory('12'),
                },
              ].map((item) => (
                <button
                  key={item.step}
                  type="button"
                  onClick={item.onClick}
                  className="w-full text-left p-2.5 rounded-2xl bg-[#F6F8FF] hover:bg-[#EDE9FE]/70 border border-indigo-50 flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF8A00] to-[#FF5500] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#1E1B4B] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {item.sub}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Weekly KPI & Attendance Status Mini Card */}
          {weeklyKpi && (
            <div
              className={`rounded-3xl border p-5 shadow-[0_12px_26px_-14px_rgba(79,70,229,0.2)] space-y-3 ${
                weeklyKpi.needsMakeup
                  ? 'bg-[#FEF2F2] border-[#FECACA]'
                  : weeklyKpi.attendanceAchieved
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-white border-indigo-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">
                  KPI Tuần ({weeklyKpi.weekLabel})
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${
                    weeklyKpi.attendanceAchieved
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                      : weeklyKpi.needsMakeup
                        ? 'bg-red-100 border-red-300 text-[#B91C1C]'
                        : weeklyKpi.progressBarTone === 'orange'
                          ? 'bg-amber-100 border-amber-300 text-[#9A3412]'
                          : 'bg-red-50 border-red-200 text-[#B91C1C]'
                  }`}
                >
                  {weeklyKpi.needsMakeup
                    ? 'Cần làm bài bù'
                    : weeklyKpi.attendanceAchieved
                      ? `Đạt chuyên cần (+${weeklyKpi.convertedAttendanceScore}đ)`
                      : weeklyKpi.kpiStatusLabel}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                  <span className="font-extrabold text-[#1E1B4B]">
                    {weeklyKpi.weeklyXp.toLocaleString('vi-VN')} /{' '}
                    {weeklyKpi.weeklyTarget.toLocaleString('vi-VN')} XP
                  </span>
                  <span className="font-bold text-slate-600">{weeklyKpi.progressPct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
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

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-600 font-medium tabular-nums">
                  {weeklyKpi.attendanceAchieved
                    ? `Thưởng chuyên cần: +${weeklyKpi.convertedAttendanceScore}đ`
                    : `Thiếu ${(weeklyKpi.weeklyTarget - weeklyKpi.weeklyXp).toLocaleString('vi-VN')} XP để đạt +${weeklyKpi.attendanceBonusScore}đ`}
                </span>
                <button
                  type="button"
                  onClick={onGoToProgress}
                  className="font-extrabold text-[#5B21B6] hover:underline cursor-pointer shrink-0"
                >
                  {weeklyKpi.needsMakeup ? 'Làm bù ngay →' : 'Chi tiết →'}
                </button>
              </div>
            </div>
          )}

          {/* 7-Day Streak Mini Card */}
          <div className="rounded-3xl bg-white border border-indigo-100 p-5 shadow-[0_12px_26px_-14px_rgba(79,70,229,0.2)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame
                  className={`w-5 h-5 ${
                    (weeklyKpi?.effectiveStreakCount ?? streak.streakCount) > 0
                      ? 'text-[#FF5500] fill-[#FF8A00]'
                      : 'text-amber-500 fill-amber-400'
                  }`}
                />
                <span className="text-sm font-extrabold text-[#1E1B4B] tabular-nums">
                  Chuỗi {weeklyKpi?.effectiveStreakCount ?? streak.streakCount} ngày
                </span>
              </div>
              <span className="text-[11px] font-semibold text-[#6D28D9]">
                {weeklyKpi?.needsMakeup
                  ? 'Reset (thiếu KPI tuần trước)'
                  : streak.todayCompleted
                    ? 'Đã học hôm nay'
                    : 'Học ngay'}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {streak.days.map((d) => (
                <div key={d.isoDate} className="flex flex-col items-center gap-1">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      d.completed
                        ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white'
                        : d.isToday
                        ? 'bg-[#EDE9FE] border-2 border-[#6D28D9] text-[#6D28D9]'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {d.completed ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    ) : d.isToday ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9]" />
                    ) : (
                      <X className="w-3 h-3" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-bold ${
                      d.isToday ? 'text-[#6D28D9]' : 'text-slate-500'
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Section: Bài kiểm tra được giao theo Khối lớp */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1E1B4B] flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#FF5500] fill-[#FF8A00] shrink-0" />
              <span>
                {activeClassRoster
                  ? `Đề được giao · ${formatGradeLabel(effectiveGradeKey)} · Lớp ${activeClassRoster.className}`
                  : 'Đề kiểm tra được giao theo khối lớp'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Chỉ hiển thị các đề đã được giáo viên giao đúng cho lớp và khối học của bạn.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToExamRoom}
            className="text-xs font-extrabold text-[#6D28D9] hover:underline cursor-pointer whitespace-nowrap"
          >
            Vào phòng thi đầy đủ →
          </button>
        </div>

        {!activeClassRoster ? (
          <div className="rounded-2xl bg-white border border-indigo-100 p-5 space-y-3.5 shadow-[0_10px_24px_-14px_rgba(79,70,229,0.14)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#1E1B4B]">
                Chọn Khối lớp &amp; Lớp của bạn để xem đề được giao:
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF2FF]">
                {GRADE_LEVEL_OPTIONS.map((opt) => {
                  const active = browseGradeFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setBrowseGradeFilter(opt.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#5B21B6] shadow-2xs'
                          : 'text-[#475569] hover:text-[#1E1B4B]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {rostersInSelectedGrade.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {rostersInSelectedGrade.map((r) => (
                  <button
                    key={r.joinCode}
                    type="button"
                    onClick={() => {
                      if (onSelectClassJoinCode) {
                        onSelectClassJoinCode(r.joinCode);
                      } else {
                        onGoToExamRoom();
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] hover:bg-[#EDE9FE] hover:border-[#6D28D9] text-xs font-bold text-[#1E1B4B] transition-colors cursor-pointer"
                  >
                    Lớp {r.className} ({r.joinCode})
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Chưa có lớp thuộc {formatGradeLabel(browseGradeFilter)}. Bạn có thể{' '}
                <button
                  type="button"
                  onClick={onGoToExamRoom}
                  className="font-bold text-[#6D28D9] underline cursor-pointer"
                >
                  nhập mã lớp trong Phòng thi
                </button>{' '}
                để xem đề được giao.
              </div>
            )}
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="rounded-2xl bg-white border border-indigo-100 p-6 text-center text-sm text-slate-500">
            {searchQuery.trim()
              ? `Không tìm thấy đề được giao nào khớp với từ khóa "${searchQuery}".`
              : `Lớp ${activeClassRoster.className} (${formatGradeLabel(effectiveGradeKey)}) hiện chưa được giao đề kiểm tra nào.`}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredExams.map((exam) => {
              const latestAttempt = journalEntries.find((j) => j.examId === exam.id);
              const examGrade = inferExamGrade(exam, teacherClasses);
              return (
                <div
                  key={exam.id}
                  className="rounded-2xl bg-white border border-indigo-100 p-4 flex flex-col justify-between gap-3 hover:border-[#7C3AED]/50 transition-colors shadow-[0_10px_24px_-14px_rgba(79,70,229,0.18)]"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-bold text-[#6D28D9]">
                        {examGrade ? `${formatGradeLabel(examGrade)} · ` : ''}
                        {exam.subject}
                      </span>
                      <span className="font-mono text-slate-500">Mã: {exam.examCode}</span>
                    </div>
                    <h3 className="font-extrabold text-sm text-[#1E1B4B] leading-snug line-clamp-2">
                      {exam.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span>{exam.durationMinutes} phút</span>
                      <span aria-hidden="true">·</span>
                      <span>{exam.questions.length || exam.questionCount} câu</span>
                      {latestAttempt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-emerald-700">
                            Đã làm ({latestAttempt.score10.toFixed(1)}đ)
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectExamToStart(exam, true)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      <span>Luyện tập</span>
                      <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectExamToStart(exam, false)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      <span>{latestAttempt ? 'Thi lại' : 'Kiểm tra'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section: Kho Bài học theo Khối lớp (10 · 11 · 12) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#1E1B4B] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#6D28D9] shrink-0" />
            <span>Bài học &amp; Sổ tay công thức theo Lớp</span>
          </h2>
          <button
            type="button"
            onClick={() => onGoToTheory('12')}
            className="text-xs font-extrabold text-[#6D28D9] hover:underline cursor-pointer whitespace-nowrap"
          >
            Mở toàn bộ kho bài học →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['10', '11', '12'] as PhysicsGradeId[]).map((gradeKey) => {
            const pack = GRADE_CURRICULUM_PACKS[gradeKey];
            const formCount = pack.chapters.reduce(
              (s, c) => s + c.topics.reduce((ts, t) => ts + t.forms.length, 0),
              0
            );
            return (
              <button
                key={gradeKey}
                type="button"
                onClick={() => onGoToTheory(gradeKey)}
                className="text-left rounded-2xl bg-white border border-indigo-100 hover:border-[#6D28D9] p-4 shadow-[0_10px_24px_-14px_rgba(79,70,229,0.18)] flex flex-col justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#6D28D9]">
                    <span>{pack.shortLabel}</span>
                    <span className="tabular-nums text-slate-500">
                      {pack.chapters.length} chương · {formCount} dạng
                    </span>
                  </div>
                  <div className="text-base font-extrabold text-[#1E1B4B]">
                    {pack.label}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {pack.programSubtitle}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FF5500]">
                  <span>Học bài ngay</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Friendly Study Coaching Strip */}
      <div className="rounded-2xl bg-gradient-to-r from-[#E0F2FE] via-[#EDE9FE] to-[#FEF3C7]/80 border border-indigo-100 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#1E1B4B]">
          <Sparkles className="w-4 h-4 text-[#FF5500] shrink-0" />
          <span>
            <strong>Mẹo học 10diemly:</strong> Hãy thay đổi từng đại lượng trong mô phỏng 3D và đối chiếu ngay với đồ thị biến thiên để nhớ công thức lâu hơn nhé!
          </span>
        </div>
        <button
          type="button"
          onClick={() => onGoToTheory('12')}
          className="text-xs font-extrabold text-[#5B21B6] hover:underline cursor-pointer whitespace-nowrap"
        >
          Xem tóm tắt công thức →
        </button>
      </div>
    </div>
  );
}
