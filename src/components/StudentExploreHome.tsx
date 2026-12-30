import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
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
import {
  listPublishedWorkbookAssignments,
  listPublishedWorkbookPdfParts,
  listStudentPdfSubmissions,
  loadStudentWorkbook,
} from '../services/workbookService';
import type {
  ClassRoster,
  Classroom,
  Exam,
  StudentJournalEntry,
  StudentWorkbookDoc,
  WorkbookAssignment,
  WorkbookDeepLinkParams,
  WorkbookPdfPart,
  WorkbookPdfSubmission,
} from '../types';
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
import { TetNameFrameBanner } from './TetNameFrameAssets';

interface StudentExploreHomeProps {
  studentName: string;
  studentUid?: string | null;
  studentKey?: string;
  isGuestMode?: boolean;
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
  onGoToWorkbook?: (params?: WorkbookDeepLinkParams) => void;
  onGoToProgress: () => void;
}

type ExploreMode = 'sim' | 'virtual' | 'practice';
type DomainFilter = 'all' | 'thermal' | 'em' | 'nuclear';

export function StudentExploreHome({
  studentName,
  studentUid = null,
  studentKey = '',
  isGuestMode = false,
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
  onGoToWorkbook,
  onGoToProgress,
}: StudentExploreHomeProps) {
  const { effectiveTheme, themeMeta, examCountdown } = useAppTheme();
  const isTet = effectiveTheme === 'tet';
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

  const [classWorkbookAssignments, setClassWorkbookAssignments] = useState<WorkbookAssignment[]>([]);
  const [classPdfParts, setClassPdfParts] = useState<WorkbookPdfPart[]>([]);
  const [pdfSubMap, setPdfSubMap] = useState<Record<string, WorkbookPdfSubmission>>({});
  const [workbookDocMap, setWorkbookDocMap] = useState<Record<string, StudentWorkbookDoc>>({});
  const [loadingTasks, setLoadingTasks] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadAssignedWorkbookTasks() {
      const joinCode = activeClassRoster?.joinCode;
      const classId = activeClassRoster?.classId;
      if (!joinCode && !classId) {
        setClassWorkbookAssignments([]);
        setClassPdfParts([]);
        return;
      }
      setLoadingTasks(true);
      try {
        const [assignRows, partRows, cloudPdfSubs] = await Promise.all([
          listPublishedWorkbookAssignments(joinCode, classId).catch(() => [] as WorkbookAssignment[]),
          listPublishedWorkbookPdfParts(joinCode, classId).catch(() => [] as WorkbookPdfPart[]),
          studentUid && !isGuestMode
            ? listStudentPdfSubmissions(studentUid).catch(() => [] as WorkbookPdfSubmission[])
            : Promise.resolve([] as WorkbookPdfSubmission[]),
        ]);
        if (!active) return;

        const nextPdfMap: Record<string, WorkbookPdfSubmission> = {};
        partRows.forEach((p) => {
          if (studentKey) {
            try {
              const raw = localStorage.getItem(`diem10_pdf_sub_v1_${studentKey}_${p.partId}`);
              if (raw) nextPdfMap[p.partId] = JSON.parse(raw) as WorkbookPdfSubmission;
            } catch {
              // ignore
            }
          }
        });
        cloudPdfSubs.forEach((s) => {
          nextPdfMap[s.partId] = s;
        });

        const uniqueBookIds = Array.from(new Set(assignRows.map((a) => a.bookId).filter(Boolean)));
        const nextBookDocs: Record<string, StudentWorkbookDoc> = {};
        await Promise.all(
          uniqueBookIds.map(async (bookId) => {
            if (studentUid && !isGuestMode) {
              try {
                const cloudDoc = await loadStudentWorkbook(studentUid, bookId);
                if (cloudDoc) {
                  nextBookDocs[bookId] = cloudDoc;
                  return;
                }
              } catch {
                // fallback local
              }
            }
            if (studentKey) {
              try {
                const raw = localStorage.getItem(`diem10_student_workbook_v1_${studentKey}_${bookId}`);
                if (raw) nextBookDocs[bookId] = JSON.parse(raw) as StudentWorkbookDoc;
              } catch {
                // ignore
              }
            }
          })
        );

        if (!active) return;
        setClassWorkbookAssignments(assignRows);
        setClassPdfParts(partRows);
        setPdfSubMap(nextPdfMap);
        setWorkbookDocMap(nextBookDocs);
      } finally {
        if (active) setLoadingTasks(false);
      }
    }
    void loadAssignedWorkbookTasks();
    return () => {
      active = false;
    };
  }, [activeClassRoster?.joinCode, activeClassRoster?.classId, studentUid, studentKey, isGuestMode]);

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
          <Search
            className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${
              isTet ? 'text-[#B88224]' : 'text-[#B45309]/70'
            }`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mô phỏng 3D, chuyên đề, mã đề kiểm tra..."
            className={`w-full h-11 pl-10 pr-10 rounded-full text-sm focus:outline-none shadow-2xs ${
              isTet
                ? 'bg-[#FFFDF7] border border-[#E4C585] text-[#4E1A10] placeholder:text-[#9C7D56] focus:border-[#C2871E]'
                : 'bg-white border border-amber-200 text-[#4B2C0A] placeholder:text-slate-400 focus:border-amber-500'
            }`}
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
                  : isTet
                    ? 'bg-gradient-to-r from-[#DC2F1F] to-[#A91610] border border-[#E8B84E]'
                    : 'bg-gradient-to-r from-[#F59E0B] to-[#EA580C]'
              }`}
            >
              {effectiveTheme === 'christmas' ? (
                <Christmas3DGiftBox className="w-4 h-4 shrink-0" />
              ) : isTet ? (
                <span className="text-sm leading-none">🧧</span>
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
            if (isTet && activeFrame) {
              return (
                <button
                  type="button"
                  onClick={onOpenRewardBag ?? onGoToProgress}
                  className="cursor-pointer transition-transform hover:scale-[1.01] text-left"
                >
                  <TetNameFrameBanner
                    frame={activeFrame}
                    name={`Chào ${greetingName}`}
                    subtext={`Cấp ${progression.currentRank.level} · ${progression.totalXp.toLocaleString('vi-VN')} XP`}
                    avatarConfig={rewardState?.avatarConfig}
                    level={progression.currentRank.level}
                    size="md"
                  />
                </button>
              );
            }
            return (
              <button
                type="button"
                onClick={onOpenRewardBag ?? onGoToProgress}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors tabular-nums whitespace-nowrap ${
                  activeFrame
                    ? activeFrame.containerClass
                    : isTet
                      ? 'bg-transparent text-[#5A120E] hover:bg-[#FFF2D2]/80'
                      : 'bg-white border border-amber-200 text-[#4B2C0A] hover:border-amber-400 shadow-2xs'
                }`}
              >
                {isTet ? (
                  <span className="text-sm leading-none shrink-0">🧧</span>
                ) : (
                  <Award className="w-4 h-4 text-[#D97706] shrink-0" />
                )}
                <span>
                  Chào {greetingName} · Cấp {progression.currentRank.level} ·{' '}
                  {progression.totalXp.toLocaleString('vi-VN')} XP
                </span>
              </button>
            );
          })()}
        </div>
      </div>

      {/* Hero Banner */}
      {isTet ? (
        <section className="relative overflow-hidden rounded-3xl border border-[#E4C27D] shadow-[0_16px_38px_-16px_rgba(120,40,12,0.28)] min-h-[268px] sm:min-h-[296px] flex items-center">
          <img
            src="/assets/aistudio/tet_student/hero_banner_tet.jpg"
            alt="Mô phỏng nam châm và cuộn dây Vật lí 3D chủ đề Tết"
            className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
          />
          <div className="relative z-10 max-w-xl p-6 sm:p-8 flex flex-col justify-center space-y-3.5 bg-gradient-to-r from-[#FFF6E4]/85 via-[#FFF6E4]/65 to-transparent lg:bg-none">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.08em] uppercase text-[#9A2118]">
              <span aria-hidden="true">🌸</span>
              <span>HỌC QUA TRẢI NGHIỆM · VẬT LÍ {effectiveGradeKey} · XUÂN ĐINH MÙI 2027</span>
            </div>
            <h1 className="text-2xl sm:text-[38px] font-black leading-[1.13] tracking-tight text-[#5E0F0C] text-balance">
              Chạm vào khoa học,
              <br />
              hiểu sâu Vật lí!
            </h1>
            <p className="text-xs sm:text-sm text-[#4F2C1B] max-w-md leading-relaxed font-medium">
              Quan sát mô phỏng 3D trực quan · Thực hành PTN Ảo · Vận dụng làm bài kiểm tra tích lũy XP và nâng cấp danh hiệu mỗi ngày.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => (onGoToPracticeRoom ? onGoToPracticeRoom() : onGoToExamRoom())}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#DC2F1F] via-[#C12217] to-[#A61710] border border-[#EAB851] hover:brightness-105 text-[#FFFDF5] text-xs sm:text-sm font-extrabold shadow-[0_8px_18px_-6px_rgba(140,18,12,0.55)] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-[#FFFDF5]" />
                <span>Luyện tập chinh phục (&gt;80%)</span>
              </button>
              <button
                type="button"
                onClick={onGoToExamRoom}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFFDF7]/95 border border-[#DFBE7B] hover:border-[#C28E28] hover:bg-white text-[#5E1A12] text-xs sm:text-sm font-bold shadow-2xs transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-[#9A2118]" />
                <span>Vào phòng thi</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="relative overflow-hidden rounded-3xl theme-student-hero christmas-card-frame border-2 border-white shadow-[0_18px_42px_-16px_rgba(180,83,9,0.22)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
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
              <span className="text-[#4B2C0A]">Chạm vào khoa học, </span>
              <span style={{ color: 'var(--student-accent-warm)' }}>hiểu sâu Vật lí!</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#5C3A16]/85 max-w-lg leading-relaxed font-medium">
              Quan sát mô phỏng 3D trực quan · Thực hành PTN Ảo · Vận dụng làm bài kiểm tra tích lũy XP và nâng cấp danh hiệu mỗi ngày.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => (onGoToPracticeRoom ? onGoToPracticeRoom() : onGoToExamRoom())}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EA580C] hover:brightness-105 text-white text-xs sm:text-sm font-extrabold shadow-[0_8px_20px_-6px_rgba(234,88,12,0.5)] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Luyện tập chinh phục (&gt;80%)</span>
              </button>
              <button
                type="button"
                onClick={onGoToExamRoom}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/95 border border-amber-300 hover:border-amber-500 text-[#92400E] text-xs sm:text-sm font-bold shadow-2xs transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-[#D97706]" />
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
              <div className="w-full h-full flex items-center justify-center p-8 text-[#B45309]">
                <FlaskConical className="w-14 h-14" />
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4-Card Progress Strip (Streak / Conquered Questions / Rank & XP / Honor Badges) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          className={`relative overflow-hidden rounded-2xl px-4 py-3.5 flex items-center gap-3.5 ${
            isTet
              ? 'tet-student-card'
              : 'bg-white border border-amber-200/90 christmas-card-frame shadow-[0_8px_22px_-12px_rgba(180,83,9,0.16)]'
          }`}
        >
          {isTet && (
            <>
              <img
                src="/assets/aistudio/tet_student/kpi_blossom_tr.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute -bottom-0.5 -left-0.5 w-14 h-auto opacity-90 rotate-180"
              />
              <img
                src="/assets/aistudio/tet_student/kpi_lantern_mini.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute top-0 right-1.5 w-9 h-auto opacity-95"
              />
            </>
          )}
          <div
            className={`relative z-10 w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
              isTet
                ? 'bg-gradient-to-br from-[#FFE8DE] to-[#FFD4C2] border-[#F2B7A0]'
                : 'bg-gradient-to-br from-[#FFEDD5] to-[#FED7AA] border-orange-200'
            }`}
          >
            <Flame className="w-6 h-6 text-[#EA580C] fill-[#F59E0B]" />
          </div>
          <div className="relative z-10 min-w-0">
            <div
              className={`text-[11px] font-extrabold uppercase tracking-wider ${
                isTet ? 'text-[#9A2118]' : 'text-[#9A3412]'
              }`}
            >
              Chuỗi ngày ôn tập
            </div>
            <div className={`text-base font-extrabold tabular-nums ${isTet ? 'text-[#5A120E]' : 'text-[#4B2C0A]'}`}>
              {streak.streakCount} ngày liên tiếp
            </div>
            <div className="text-[11px] text-[#7A5B3A]">
              {streak.todayCompleted
                ? 'Đã hoàn thành hôm nay'
                : isTet
                  ? 'Làm 1 câu để giữ chuỗi lộc xuân!'
                  : 'Làm 1 câu để giữ chuỗi'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (onGoToPracticeRoom ? onGoToPracticeRoom() : onGoToLab('practice'))}
          className={`relative overflow-hidden text-left rounded-2xl px-4 py-3.5 flex items-center gap-3.5 transition-colors cursor-pointer ${
            isTet
              ? 'tet-student-card hover:border-[#C28E28]'
              : 'bg-white border border-amber-200/90 hover:border-amber-400 shadow-[0_8px_22px_-12px_rgba(180,83,9,0.16)]'
          }`}
        >
          {isTet && (
            <img
              src="/assets/aistudio/tet_student/kpi_blossom_tr.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-0.5 -right-0.5 w-16 h-auto opacity-95"
            />
          )}
          <svg viewBox="0 0 40 40" className="relative z-10 w-11 h-11 shrink-0" aria-hidden="true">
            <circle
              cx="20"
              cy="20"
              r="16"
              fill="none"
              stroke={isTet ? '#F9DCCB' : '#FEF3C7'}
              strokeWidth="4.5"
            />
            <circle
              cx="20"
              cy="20"
              r="16"
              fill="none"
              stroke={isTet ? '#B91C1C' : '#D97706'}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringDashOffset}
              transform="rotate(-90 20 20)"
            />
          </svg>
          <div className="relative z-10 min-w-0">
            <div className={`text-[11px] font-extrabold uppercase tracking-wider ${isTet ? 'text-[#9A2118]' : 'text-[#B45309]'}`}>
              Câu đã chinh phục
            </div>
            <div className={`text-base font-extrabold tabular-nums ${isTet ? 'text-[#5A120E]' : 'text-[#4B2C0A]'}`}>
              {progression.conqueredQuestionsCount} câu
            </div>
            <div className="text-[11px] text-[#7A5B3A] tabular-nums">
              Gồm {solvedCount}/{totalPracticeQuestions} câu thí nghiệm
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToProgress}
          className={`relative overflow-hidden text-left rounded-2xl px-4 py-3.5 flex items-center gap-3.5 transition-colors cursor-pointer ${
            isTet
              ? 'tet-student-card hover:border-[#C28E28]'
              : 'bg-white border border-amber-200/90 hover:border-amber-400 shadow-[0_8px_22px_-12px_rgba(180,83,9,0.16)]'
          }`}
        >
          {isTet && (
            <img
              src="/assets/aistudio/tet_student/kpi_blossom_tr.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -bottom-0.5 -left-0.5 w-14 h-auto opacity-90 rotate-180"
            />
          )}
          <div className="relative z-10 w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] border border-amber-200 flex items-center justify-center shrink-0">
            <Star className="w-6 h-6 text-[#D97706] fill-[#F59E0B]" />
          </div>
          <div className="relative z-10 min-w-0 flex-1 space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className={`text-base font-extrabold tabular-nums ${isTet ? 'text-[#5A120E]' : 'text-[#4B2C0A]'}`}>
                {progression.totalXp.toLocaleString('vi-VN')} XP
              </span>
              <span className={`text-[11px] font-bold tabular-nums truncate ${isTet ? 'text-[#9A2118]' : 'text-[#B45309]'}`}>
                Cấp {progression.currentRank.level}/8
              </span>
            </div>
            <div className={`w-full h-2 rounded-full overflow-hidden ${isTet ? 'bg-[#F5E4C3]' : 'bg-amber-100'}`}>
              <div
                className="h-full rounded-full theme-student-xp-bar transition-all duration-300"
                style={{ width: `${Math.max(6, progression.levelProgressPct)}%` }}
              />
            </div>
            <div className="text-[11px] text-[#7A5B3A] truncate tabular-nums">
              {progression.nextRank
                ? `Còn ${progression.xpNeededForNext.toLocaleString('vi-VN')} XP lên Cấp ${progression.nextRank.level}`
                : `${progression.currentRank.title} · Đỉnh cao Cấp 8`}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToProgress}
          className={`relative overflow-hidden text-left rounded-2xl px-4 py-3.5 flex items-center gap-3.5 transition-colors cursor-pointer ${
            isTet
              ? 'tet-student-card hover:border-[#C28E28]'
              : 'bg-white border border-amber-200/90 hover:border-amber-400 shadow-[0_8px_22px_-12px_rgba(180,83,9,0.16)]'
          }`}
        >
          {isTet && (
            <img
              src="/assets/aistudio/tet_student/kpi_blossom_tr.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-0.5 -right-0.5 w-16 h-auto opacity-95"
            />
          )}
          <div className="relative z-10 w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] border border-amber-200 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6 text-[#D97706]" />
          </div>
          <div className="relative z-10 min-w-0">
            <div className={`text-[11px] font-extrabold uppercase tracking-wider ${isTet ? 'text-[#9A2118]' : 'text-[#B45309]'}`}>
              Huy hiệu đạt được
            </div>
            <div className={`text-base font-extrabold tabular-nums ${isTet ? 'text-[#5A120E]' : 'text-[#4B2C0A]'}`}>
              {progression.unlockedBadgesCount}/{progression.badges.length} huy hiệu
            </div>
            <div className="text-[11px] text-[#7A5B3A] truncate">
              Bấm xem bộ sưu tập danh hiệu
            </div>
          </div>
        </button>
      </div>

      {/* Post-Login Assigned Workbook Tasks & Deadlines (dueAt) Card */}
      {activeClassRoster && (loadingTasks || classPdfParts.length > 0 || classWorkbookAssignments.length > 0) && (
        <section
          aria-label="Nhiệm vụ vở bài tập được giao và hạn nộp"
          className={`rounded-3xl p-5 space-y-3.5 ${
            isTet
              ? 'tet-student-card border-2 border-[#E4BE72]'
              : 'bg-white border border-indigo-200 shadow-[0_12px_26px_-14px_rgba(79,70,229,0.18)]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`text-base sm:text-lg font-extrabold flex items-center gap-2 ${isTet ? 'text-[#6E1610]' : 'text-[#1E1B4B]'}`}>
                <ClipboardList className={`w-5 h-5 shrink-0 ${isTet ? 'text-[#C8251C]' : 'text-[#4F46E5]'}`} />
                <span>Nhiệm vụ Vở bài tập được giao · Lớp {activeClassRoster.className}</span>
              </h2>
              <p className="text-xs text-[#6B5439] mt-0.5">
                Theo dõi hạn nộp &amp; trạng thái hoàn thành Đúng/Sai của riêng lớp bạn.
              </p>
            </div>
            {onGoToWorkbook && (
              <button
                type="button"
                onClick={() => onGoToWorkbook()}
                className={`text-xs font-extrabold hover:underline cursor-pointer whitespace-nowrap ${
                  isTet ? 'text-[#9A2118]' : 'text-[#4F46E5]'
                }`}
              >
                Mở toàn bộ Vở bài tập →
              </button>
            )}
          </div>

          {!loadingTasks && (classPdfParts.length > 0 || classWorkbookAssignments.length > 0) && (() => {
            const nowMs = Date.now();
            let goodCount = 0;
            let improvingCount = 0;
            let alertCount = 0;
            classPdfParts.forEach((p) => {
              const sub = pdfSubMap[p.partId];
              const dueMs = (p.dueAt || p.deadlineAtIso) ? new Date(p.dueAt || p.deadlineAtIso || '').getTime() : NaN;
              const isOverdue = sub?.status !== 'submitted' && Number.isFinite(dueMs) && dueMs > 0 && nowMs > dueMs;
              if (isOverdue || sub?.conductLevel === 'poor_conduct') alertCount += 1;
              else if (sub?.status === 'submitted' && (sub.conductLevel === 'good' || (sub.accuracyPct ?? 100) >= 65)) goodCount += 1;
              else improvingCount += 1;
            });
            classWorkbookAssignments.forEach((a) => {
              const wb = workbookDocMap[a.bookId];
              const done = Boolean(wb?.submittedAssignIds?.includes(a.id));
              const dueMs = (a.dueAt || a.deadlineAtIso) ? new Date(a.dueAt || a.deadlineAtIso || '').getTime() : NaN;
              const isOverdue = !done && Number.isFinite(dueMs) && dueMs > 0 && nowMs > dueMs;
              if (isOverdue) alertCount += 1;
              else if (done) goodCount += 1;
              else improvingCount += 1;
            });
            return (
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="text-[#475569] uppercase tracking-wide text-[10px] font-extrabold">
                  Phản hồi 3 mức:
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800">
                  Mức 1 · Tốt/Đã nộp: <strong className="tabular-nums">{goodCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                  Mức 2 · Đang rèn/Chưa nộp: <strong className="tabular-nums">{improvingCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  Mức 3 · Quá hạn/Cần chú ý: <strong className="tabular-nums">{alertCount}</strong>
                </span>
              </div>
            );
          })()}

          {loadingTasks ? (
            <div className="flex items-center gap-2 py-4 text-xs font-bold text-[#6B5439]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang tải danh sách bài được giao cho lớp...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {classPdfParts.map((part) => {
                const sub = pdfSubMap[part.partId];
                const dueIso = part.dueAt || part.deadlineAtIso;
                const dueMs = dueIso ? new Date(dueIso).getTime() : NaN;
                const isSubmitted = sub?.status === 'submitted';
                const isOverdue = !isSubmitted && Number.isFinite(dueMs) && dueMs > 0 && Date.now() > dueMs;
                const totalQ = sub?.totalQuestions || part.pins?.length || part.extractedQuestions?.length || 0;
                const correctQ = sub?.correctCount ?? 0;

                return (
                  <div
                    key={`part-${part.partId}`}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      isOverdue
                        ? 'border-rose-300 bg-rose-50/75'
                        : isSubmitted
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : isTet
                            ? 'border-[#E6C987] bg-[#FFFDF7]'
                            : 'border-indigo-100 bg-[#F8FAFF]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-extrabold">
                        <span className={isTet ? 'text-[#9A2118]' : 'text-[#4F46E5]'}>
                          {part.mode === 'assessment' ? 'Kiểm tra chốt' : 'Luyện tập'} · Lớp {part.grade}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            isSubmitted
                              ? 'bg-emerald-100 text-emerald-800'
                              : isOverdue
                                ? 'bg-rose-600 text-white'
                                : sub?.status === 'draft'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isSubmitted
                            ? 'Đã nộp'
                            : isOverdue
                              ? 'Quá hạn'
                              : sub?.status === 'draft'
                                ? 'Đang làm'
                                : 'Chưa nộp'}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#162B4D] line-clamp-2 leading-snug">
                        {part.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-[#5B4B3A] tabular-nums">
                        {dueIso && (
                          <span className={`inline-flex items-center gap-1 ${isOverdue ? 'text-rose-700 font-extrabold' : 'text-amber-800'}`}>
                            {isOverdue ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            <span>Hạn: {new Date(dueIso).toLocaleString('vi-VN')}</span>
                          </span>
                        )}
                        {isSubmitted && totalQ > 0 && (
                          <span className="text-emerald-700 font-extrabold">
                            Đúng {correctQ}/{totalQ} câu
                          </span>
                        )}
                      </div>
                    </div>

                    {onGoToWorkbook && (
                      <button
                        type="button"
                        onClick={() =>
                          onGoToWorkbook({
                            partId: part.partId,
                            assignId: part.assignId || part.partId,
                          })
                        }
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                          isTet
                            ? 'bg-gradient-to-r from-[#C8251C] to-[#9A1812] text-[#FFFDF5] border border-[#EAB851]'
                            : 'bg-[#19325A] hover:bg-[#1E40AF] text-white'
                        }`}
                      >
                        <span>{isSubmitted ? 'Xem lại bài nộp' : 'Vào làm bài ngay'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}

              {classWorkbookAssignments.map((assign) => {
                const wbDoc = workbookDocMap[assign.bookId];
                const isSubmitted = Boolean(wbDoc?.submittedAssignIds?.includes(assign.id));
                const isInProgress = Boolean(wbDoc?.inProgressAssignIds?.includes(assign.id));
                const dueIso = assign.dueAt || assign.deadlineAtIso;
                const dueMs = dueIso ? new Date(dueIso).getTime() : NaN;
                const isOverdue = !isSubmitted && Number.isFinite(dueMs) && dueMs > 0 && Date.now() > dueMs;

                const modeAnsMap =
                  assign.mode === 'assessment'
                    ? wbDoc?.answersByMode?.assessment || {}
                    : wbDoc?.answersByMode?.practice || wbDoc?.answers || {};
                const correctCount = assign.questionIds.filter((qId) => modeAnsMap[qId]?.isCorrect).length;

                return (
                  <div
                    key={`assign-${assign.id}`}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      isOverdue
                        ? 'border-rose-300 bg-rose-50/75'
                        : isSubmitted
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : isTet
                            ? 'border-[#E6C987] bg-[#FFFDF7]'
                            : 'border-indigo-100 bg-[#F8FAFF]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-extrabold">
                        <span className={isTet ? 'text-[#9A2118]' : 'text-[#4F46E5]'}>
                          {assign.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'} · {assign.questionIds.length} câu
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            isSubmitted
                              ? 'bg-emerald-100 text-emerald-800'
                              : isOverdue
                                ? 'bg-rose-600 text-white'
                                : isInProgress
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isSubmitted
                            ? 'Đã nộp'
                            : isOverdue
                              ? 'Quá hạn'
                              : isInProgress
                                ? 'Đang làm'
                                : 'Chưa nộp'}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#162B4D] line-clamp-2 leading-snug">
                        {assign.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-[#5B4B3A] tabular-nums">
                        {dueIso && (
                          <span className={`inline-flex items-center gap-1 ${isOverdue ? 'text-rose-700 font-extrabold' : 'text-amber-800'}`}>
                            {isOverdue ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            <span>Hạn: {new Date(dueIso).toLocaleString('vi-VN')}</span>
                          </span>
                        )}
                        {(isSubmitted || isInProgress) && (
                          <span className="text-emerald-700 font-extrabold">
                            Đúng {correctCount}/{assign.questionIds.length} câu
                          </span>
                        )}
                      </div>
                    </div>

                    {onGoToWorkbook && (
                      <button
                        type="button"
                        onClick={() =>
                          onGoToWorkbook({
                            assignId: assign.id,
                            book: assign.bookId,
                            fromPage: assign.fromPage,
                            toPage: assign.toPage,
                          })
                        }
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                          isTet
                            ? 'bg-gradient-to-r from-[#C8251C] to-[#9A1812] text-[#FFFDF5] border border-[#EAB851]'
                            : 'bg-[#19325A] hover:bg-[#1E40AF] text-white'
                        }`}
                      >
                        <span>{isSubmitted ? 'Xem lại kết quả' : 'Vào làm bài ngay'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Honor Badges + Class 'Top bứt phá' Leaderboard */}
      <section
        aria-label="Huy hiệu và Bảng xếp hạng Top bứt phá của lớp"
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* Left: Honor Badges Showcase */}
        <div
          className={`relative overflow-hidden lg:col-span-5 rounded-3xl p-5 space-y-3.5 ${
            isTet
              ? 'tet-student-card'
              : 'bg-white border border-amber-200/90 shadow-[0_12px_26px_-14px_rgba(180,83,9,0.16)]'
          }`}
        >
          {isTet && (
            <img
              src="/assets/aistudio/tet_student/kpi_blossom_tr.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-0.5 -left-0.5 w-20 h-auto opacity-90 -scale-x-100"
            />
          )}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <h2 className={`text-base sm:text-lg font-extrabold flex items-center gap-2 ${isTet ? 'text-[#6E1610]' : 'text-[#4B2C0A]'}`}>
              <Award className={`w-5 h-5 shrink-0 ${isTet ? 'text-[#C8251C]' : 'text-[#F59E0B]'}`} />
              <span>Huy hiệu chinh phục</span>
            </h2>
            <button
              type="button"
              onClick={onGoToProgress}
              className={`text-xs font-bold hover:underline cursor-pointer whitespace-nowrap ${
                isTet ? 'text-[#9A2118]' : 'text-[#B45309]'
              }`}
            >
              Xem tất cả →
            </button>
          </div>

          <div className={`relative z-10 divide-y ${isTet ? 'divide-[#F0DFB7]' : 'divide-amber-100'}`}>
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
                        : isTet
                          ? 'bg-[#F7EEDB] text-[#A18868]'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-extrabold truncate ${
                        badge.unlocked
                          ? isTet ? 'text-[#5A120E]' : 'text-[#4B2C0A]'
                          : 'text-[#6B5439]'
                      }`}
                    >
                      {badge.title}
                    </div>
                    <div className="text-[11px] text-[#7A5B3A] line-clamp-1">
                      {badge.description}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold tabular-nums shrink-0 ${
                    badge.unlocked
                      ? 'text-emerald-700'
                      : isTet ? 'text-[#9A2118]' : 'text-[#B45309]'
                  }`}
                >
                  {badge.unlocked ? 'Đã mở' : badge.progressLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Class 'Top bứt phá' Leaderboard */}
        <div
          className={`relative overflow-hidden lg:col-span-7 rounded-3xl p-5 space-y-3.5 ${
            isTet
              ? 'tet-student-card'
              : 'bg-white border border-amber-200/90 shadow-[0_12px_26px_-14px_rgba(180,83,9,0.16)]'
          }`}
        >
          {isTet && (
            <img
              src="/assets/aistudio/tet_student/leaderboard_corner_mai.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-1 -right-1 w-28 sm:w-32 h-auto opacity-95"
            />
          )}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pr-14 sm:pr-24">
            <div>
              <h2 className={`text-base sm:text-lg font-extrabold flex items-center gap-2 ${isTet ? 'text-[#6E1610]' : 'text-[#4B2C0A]'}`}>
                <Trophy className={`w-5 h-5 shrink-0 ${isTet ? 'text-[#D97706]' : 'text-[#EA580C]'}`} />
                <span>Bảng xếp hạng «Top bứt phá»</span>
              </h2>
              <p className="text-[11px] text-[#7A5B3A] mt-0.5">
                Xếp theo mức tăng điểm qua các lần luyện tập &amp; tỷ lệ câu chinh phục thực tế của lớp
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectableClassRosters.length > 0 && (
                <select
                  aria-label="Chọn lớp xem bảng xếp hạng"
                  value={effectiveLeaderboardRoster?.joinCode || ''}
                  onChange={(e) => setSelectedLeaderboardJoinCode(e.target.value)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold focus:outline-none ${
                    isTet
                      ? 'border-[#DFBE7B] bg-[#FFF8E6] text-[#5A120E] focus:border-[#B88224]'
                      : 'border-amber-200 bg-amber-50 text-[#4B2C0A] focus:border-amber-500'
                  }`}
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
                  className={`p-1.5 rounded-xl border bg-white cursor-pointer disabled:opacity-50 ${
                    isTet
                      ? 'border-[#DFBE7B] text-[#9A2118] hover:bg-[#FFF5DC]'
                      : 'border-amber-200 text-[#B45309] hover:bg-amber-50'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${leaderboardLoading ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
          </div>

          {!effectiveLeaderboardRoster ? (
            <div
              className={`relative z-10 rounded-2xl py-6 px-4 text-center text-xs ${
                isTet
                  ? 'bg-[#FBF1DA]/85 border border-[#EED9A8] text-[#7A5B3A]'
                  : 'text-slate-500'
              }`}
            >
              Chọn lớp học trong Phòng thi hoặc đăng nhập tài khoản học sinh để xem bảng xếp hạng Top bứt phá của lớp.
            </div>
          ) : leaderboardLoading ? (
            <div
              className={`relative z-10 rounded-2xl py-6 px-4 flex items-center justify-center gap-2 text-xs font-semibold ${
                isTet
                  ? 'bg-[#FBF1DA]/85 border border-[#EED9A8] text-[#9A2118]'
                  : 'text-[#B45309]'
              }`}
            >
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang tổng hợp dữ liệu bứt phá Lớp {effectiveLeaderboardRoster.className}...</span>
            </div>
          ) : leaderboardError ? (
            <div className="relative z-10 py-5 text-center text-xs text-[#B91C1C]">
              {leaderboardError}
            </div>
          ) : leaderboardRows.length === 0 ? (
            <div
              className={`relative z-10 rounded-2xl py-6 px-4 text-center space-y-1.5 text-xs ${
                isTet
                  ? 'bg-[#FBF1DA]/85 border border-[#EED9A8] text-[#7A5B3A]'
                  : 'bg-amber-50/70 border border-amber-200/70 text-slate-600'
              }`}
            >
              <div className={`font-bold ${isTet ? 'text-[#5A120E]' : 'text-[#4B2C0A]'}`}>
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
