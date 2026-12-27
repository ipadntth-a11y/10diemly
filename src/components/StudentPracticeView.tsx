import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Gamepad2,
  Heart,
  Layers,
  Loader2,
  Play,
  Rocket,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  ClassRoster,
  Classroom,
  Exam,
  StudentAnswer,
  StudentJournalEntry,
} from '../types';
import {
  formatGradeLabel,
  GRADE_LEVEL_OPTIONS,
  inferExamGrade,
  inferRosterGrade,
  isExamAssignedToClass,
  type GradeKey,
} from '../utils/examAssignment';
import type { StudentAvatarConfig } from '../utils/studentAvatar';
import {
  ensureEssayGameVariants,
  type EssayGameVariant,
} from '../utils/practiceEssaySmart';
import {
  PracticeGameModeRunner,
  type PracticeGameFinishSummary,
  type PracticeGameModeId,
} from './PracticeGameModeRunner';

interface StudentPracticeViewProps {
  availableExams: Exam[];
  journalEntries: StudentJournalEntry[];
  activeClassRoster?: ClassRoster | null;
  selectableClassRosters?: ClassRoster[];
  teacherClasses?: Classroom[];
  studentName?: string;
  avatarConfig?: StudentAvatarConfig | null;
  equippedFrameId?: string | null;
  isGuestMode?: boolean;
  onFinishPracticeGame?: (params: {
    exam: Exam;
    answers: StudentAnswer[];
    durationSeconds: number;
  }) => PracticeGameFinishSummary;
  onSelectClassJoinCode?: (joinCode: string) => void;
  onSelectExamToStart: (exam: Exam, isPractice: boolean) => void;
  onGoToExamRoom: () => void;
  onOpenChapter3Workbook?: (lesson?: string) => void;
}

type PracticeCategory = 'all' | 'chapter' | 'semester' | 'tnpt';

export const PRACTICE_GAME_MODE_CARDS: Array<{
  id: PracticeGameModeId;
  emoji: string;
  title: string;
  badge: string;
  desc: string;
  highlights: string[];
  startButtonLabel: string;
  cardClass: string;
  activeRingClass: string;
  iconBg: string;
  btnClass: string;
}> = [
  {
    id: 'classic',
    emoji: '📝',
    title: 'Cổ điển',
    badge: 'Có gợi ý AI',
    desc: 'Làm bài bình thường, có gợi ý hướng giải AI từng câu.',
    highlights: ['Gợi ý AI từng câu', 'Hỗ trợ cả tự luận', 'Không giới hạn tim'],
    startButtonLabel: 'Bắt đầu Luyện tập (Cổ điển)',
    cardClass: 'from-indigo-50 via-white to-sky-50 border-indigo-200 hover:border-indigo-400',
    activeRingClass: 'border-indigo-600 ring-2 ring-indigo-500/30',
    iconBg: 'bg-indigo-100 text-indigo-700',
    btnClass: 'from-indigo-600 to-blue-600',
  },
  {
    id: 'speed_combo',
    emoji: '⚡',
    title: 'Combo Tốc độ',
    badge: 'Nhân điểm ×5',
    desc: 'Đếm ngược từng câu, đúng liên tiếp nhân chuỗi Combo (x2, x3, x5).',
    highlights: ['Đếm ngược năng lượng', 'Combo ×2 / ×3 / ×5', 'Hiệu ứng chúc mừng'],
    startButtonLabel: 'Bắt đầu Đua Tốc Độ',
    cardClass: 'from-amber-50 via-white to-orange-50 border-amber-200 hover:border-amber-400',
    activeRingClass: 'border-orange-500 ring-2 ring-orange-400/35',
    iconBg: 'bg-amber-100 text-amber-700',
    btnClass: 'from-amber-500 to-orange-500',
  },
  {
    id: 'survival_3_hearts',
    emoji: '❤️',
    title: 'Thử thách 3 Tim',
    badge: 'Sinh tồn · 50/50',
    desc: 'Có 3 trái tim & 1 lượt trợ giúp 50/50 loại bỏ 2 đáp án sai.',
    highlights: ['3 trái tim sinh tồn', '1 lượt trợ giúp 50/50', 'Ôn lại câu sai cuối lượt'],
    startButtonLabel: 'Bắt đầu Thử thách 3 Tim',
    cardClass: 'from-rose-50 via-white to-pink-50 border-rose-200 hover:border-rose-400',
    activeRingClass: 'border-rose-500 ring-2 ring-rose-400/35',
    iconBg: 'bg-rose-100 text-rose-700',
    btnClass: 'from-rose-500 to-pink-500',
  },
  {
    id: 'physics_race',
    emoji: '🚀',
    title: 'Đường đua Vật lí',
    badge: 'Đua về đích',
    desc: 'Trả lời đúng đưa Avatar/Robot tiến từng chặng về đích.',
    highlights: ['Đường đua mini trực quan', 'Avatar phóng theo câu đúng', 'Pháo hoa khi về đích'],
    startButtonLabel: 'Bắt đầu Đường đua Vật lí',
    cardClass: 'from-emerald-50 via-white to-teal-50 border-emerald-200 hover:border-emerald-400',
    activeRingClass: 'border-emerald-600 ring-2 ring-emerald-500/30',
    iconBg: 'bg-emerald-100 text-emerald-700',
    btnClass: 'from-emerald-500 to-teal-500',
  },
];

const GAME_MODE_CARDS = PRACTICE_GAME_MODE_CARDS;

export function StudentPracticeView({
  availableExams,
  journalEntries,
  activeClassRoster = null,
  selectableClassRosters = [],
  teacherClasses = [],
  studentName = 'Học sinh',
  avatarConfig = null,
  equippedFrameId = null,
  isGuestMode = false,
  onFinishPracticeGame,
  onSelectClassJoinCode,
  onSelectExamToStart,
  onGoToExamRoom,
  onOpenChapter3Workbook,
}: StudentPracticeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<PracticeCategory>('all');
  const [selectedGrade, setSelectedGrade] = useState<GradeKey>(() =>
    (activeClassRoster ? inferRosterGrade(activeClassRoster, teacherClasses) : null) || '12'
  );
  const [pendingExamForMode, setPendingExamForMode] = useState<Exam | null>(null);
  const [preparingGameMode, setPreparingGameMode] = useState<{
    examTitle: string;
    essayCount: number;
  } | null>(null);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const [activeGame, setActiveGame] = useState<{
    exam: Exam;
    mode: Exclude<PracticeGameModeId, 'classic'>;
    essayVariants: Record<string, EssayGameVariant>;
    convertWarning?: string;
  } | null>(null);

  const activeRosterGrade = useMemo(
    () => (activeClassRoster ? inferRosterGrade(activeClassRoster, teacherClasses) : null),
    [activeClassRoster, teacherClasses]
  );

  useEffect(() => {
    if (activeRosterGrade) {
      setSelectedGrade(activeRosterGrade);
    }
  }, [activeRosterGrade]);

  const effectiveGrade: GradeKey = activeRosterGrade || selectedGrade;
  const rostersInGrade = useMemo(
    () =>
      selectableClassRosters.filter((r) => {
        const g = inferRosterGrade(r, teacherClasses);
        return g === null || g === effectiveGrade;
      }),
    [selectableClassRosters, teacherClasses, effectiveGrade]
  );

  const assignedExams = useMemo(() => {
    if (isGuestMode) {
      return availableExams.filter((ex) => {
        const exGrade = inferExamGrade(ex, teacherClasses);
        if (exGrade && exGrade !== selectedGrade) {
          return false;
        }
        return true;
      });
    }
    if (!activeClassRoster) return [];
    const isRealClass =
      Boolean(activeClassRoster.teacherId) &&
      activeClassRoster.teacherId !== 'sample_teacher';
    return availableExams.filter((ex) => {
      if (isRealClass && ex.teacherId !== activeClassRoster.teacherId) {
        return false;
      }
      const assigned = isExamAssignedToClass(
        ex,
        {
          classId: activeClassRoster.classId,
          className: activeClassRoster.className,
        },
        { strict: isRealClass || ex.teacherId !== 'sample_teacher' }
      );
      if (!assigned) return false;
      const exGrade = inferExamGrade(ex, teacherClasses);
      if (activeRosterGrade && exGrade && exGrade !== activeRosterGrade) {
        return false;
      }
      return true;
    });
  }, [availableExams, activeClassRoster, activeRosterGrade, teacherClasses, isGuestMode, selectedGrade]);

  const categorizedExams = useMemo(() => {
    return assignedExams.map((exam) => {
      const titleLower = exam.title.toLowerCase();
      const codeLower = exam.examCode.toLowerCase();

      let category: Exclude<PracticeCategory, 'all'> = 'chapter';
      let categoryLabel = 'Ôn tập chương';

      if (
        titleLower.includes('tnpt') ||
        titleLower.includes('tốt nghiệp') ||
        titleLower.includes('quốc gia') ||
        codeLower.includes('tnpt') ||
        titleLower.includes('thi thử')
      ) {
        category = 'tnpt';
        categoryLabel = 'Ôn thi TNPT';
      } else if (
        titleLower.includes('học kỳ') ||
        titleLower.includes('hk') ||
        codeLower.includes('hk') ||
        titleLower.includes('cuối kỳ') ||
        titleLower.includes('giữa kỳ')
      ) {
        category = 'semester';
        categoryLabel = 'Ôn tập học kỳ';
      } else {
        category = 'chapter';
        categoryLabel = 'Ôn tập chương';
      }

      const attempts = journalEntries.filter((j) => j.examId === exam.id);
      const bestScore =
        attempts.length > 0 ? Math.max(...attempts.map((a) => a.score10)) : null;

      return {
        ...exam,
        gradeLabel: formatGradeLabel(inferExamGrade(exam, teacherClasses) || effectiveGrade),
        category,
        categoryLabel,
        attemptsCount: attempts.length,
        bestScore,
      };
    });
  }, [assignedExams, journalEntries, teacherClasses, effectiveGrade]);

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categorizedExams.filter((ex) => {
      if (categoryFilter !== 'all' && ex.category !== categoryFilter) {
        return false;
      }
      if (q) {
        return (
          ex.title.toLowerCase().includes(q) ||
          ex.examCode.toLowerCase().includes(q) ||
          ex.subject.toLowerCase().includes(q) ||
          ex.categoryLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [categorizedExams, searchQuery, categoryFilter]);

  const counts = useMemo(() => {
    return {
      all: categorizedExams.length,
      chapter: categorizedExams.filter((e) => e.category === 'chapter').length,
      semester: categorizedExams.filter((e) => e.category === 'semester').length,
      tnpt: categorizedExams.filter((e) => e.category === 'tnpt').length,
    };
  }, [categorizedExams]);

  const handlePickMode = async (modeId: PracticeGameModeId) => {
    const targetExam = pendingExamForMode;
    if (!targetExam) return;
    setPrepareError(null);
    if (modeId === 'classic') {
      setPendingExamForMode(null);
      onSelectExamToStart(targetExam, true);
      return;
    }

    const essayQuestions = targetExam.questions.filter((q) => q.type === 'essay');
    if (essayQuestions.length === 0) {
      setPendingExamForMode(null);
      setActiveGame({ exam: targetExam, mode: modeId, essayVariants: {} });
      return;
    }

    setPreparingGameMode({
      examTitle: targetExam.title,
      essayCount: essayQuestions.length,
    });
    try {
      const converted = await ensureEssayGameVariants({
        examId: targetExam.id,
        subject: targetExam.subject || 'Vật lí',
        essayQuestions,
        isGuestMode,
      });

      const autoCount = targetExam.questions.length - essayQuestions.length;
      const convertedCount = Object.keys(converted.variantsByQuestionId).length;
      if (autoCount + convertedCount === 0) {
        setPrepareError(
          converted.errorMessage ||
            'Chưa thể chuyển đổi câu tự luận để chơi nhanh lúc này. Em có thể chọn chế độ Cổ điển để làm ngay nhé!'
        );
        return;
      }

      setPendingExamForMode(null);
      setActiveGame({
        exam: targetExam,
        mode: modeId,
        essayVariants: converted.variantsByQuestionId,
        convertWarning:
          converted.failedCount > 0
            ? isGuestMode
              ? `Chế độ Khách bỏ qua ${converted.failedCount} câu tự luận chưa có sẵn bản chơi nhanh để tiết kiệm tài nguyên AI. Em có thể chọn Cổ điển để xem lời giải mẫu!`
              : `Có ${converted.failedCount} câu tự luận tạm chưa chuyển đổi được nên được bỏ qua trong lượt chơi này.`
            : undefined,
      });
    } finally {
      setPreparingGameMode(null);
    }
  };

  const renderModeIcon = (modeId: PracticeGameModeId) => {
    switch (modeId) {
      case 'speed_combo':
        return <Zap className="w-5 h-5" />;
      case 'survival_3_hearts':
        return <Heart className="w-5 h-5" />;
      case 'physics_race':
        return <Rocket className="w-5 h-5" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  if (activeGame) {
    return (
      <PracticeGameModeRunner
        exam={activeGame.exam}
        mode={activeGame.mode}
        essayVariants={activeGame.essayVariants}
        convertWarning={activeGame.convertWarning}
        studentName={studentName}
        avatarConfig={avatarConfig}
        equippedFrameId={equippedFrameId}
        onFinishSave={(params) => {
          if (onFinishPracticeGame) {
            return onFinishPracticeGame(params);
          }
          const totalScore = Number(
            params.answers.reduce((sum, a) => sum + a.score, 0).toFixed(2)
          );
          const maxScore = Number(
            params.exam.questions.reduce((sum, q) => sum + q.maxScore, 0).toFixed(2)
          );
          const score10 = maxScore > 0 ? Number(((totalScore / maxScore) * 10).toFixed(2)) : 0;
          const wrongCount = params.answers.filter((a) => !a.isCorrect).length;
          return {
            savedXp: 0,
            score10,
            totalScore,
            maxScore,
            wrongCount,
          };
        }}
        onSwitchMode={() => {
          const currentExam = activeGame.exam;
          setActiveGame(null);
          setPendingExamForMode(currentExam);
        }}
        onExit={() => setActiveGame(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#EDE9FE] via-[#E8EAFF] to-[#D8F3FF] border-2 border-white shadow-[0_16px_36px_-14px_rgba(79,70,229,0.22)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6D28D9]">
            <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
            <span>
              {isGuestMode
                ? `LUYỆN TẬP TỰ DO (KHÁCH) · ${formatGradeLabel(effectiveGrade).toUpperCase()}`
                : `KHO ĐỀ LUYỆN TẬP ĐƯỢC GIAO · ${formatGradeLabel(effectiveGrade).toUpperCase()}${activeClassRoster ? ` · LỚP ${activeClassRoster.className}` : ''}`}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] leading-tight">
            {isGuestMode
              ? 'Kho đề ôn tập Vật lí tự do'
              : 'Luyện tập theo đúng khối & lớp được giao'}
          </h1>
          <p className="text-xs sm:text-sm text-[#312E81]/85 leading-relaxed font-medium">
            {isGuestMode
              ? 'Làm đầy đủ Trắc nghiệm, Đúng–Sai, Điền số và các chế độ Game Mode (Combo Tốc độ, 3 Tim, Đường đua). Tiến độ, XP & Streak chỉ lưu trên thiết bị này.'
              : 'Hệ thống chỉ hiển thị các đề giáo viên đã giao cho lớp của bạn để tránh làm nhầm đề khối khác. Có gợi ý hướng giải và luyện lại các câu sai.'}
          </p>
        </div>

        {!isGuestMode && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGoToExamRoom}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-xs sm:text-sm font-extrabold shadow-[0_8px_20px_-6px_rgba(255,85,0,0.4)] transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Vào phòng thi chính thức</span>
            </button>
          </div>
        )}
      </div>

      {/* Grade & Class Routing Bar (when unbound or showing current bound class) */}
      <div className="bg-white border border-indigo-100 rounded-2xl p-4 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E1B4B]">
            <Layers className="w-4 h-4 text-[#6D28D9]" />
            <span>
              {isGuestMode
                ? `Chọn Khối lớp muốn ôn tập (đang xem ${formatGradeLabel(effectiveGrade)})`
                : activeClassRoster
                  ? `Đang lọc đề cho ${formatGradeLabel(effectiveGrade)} · Lớp ${activeClassRoster.className}`
                  : 'Bước 1: Chọn Khối lớp & Lớp của bạn'}
            </span>
          </div>

          {isGuestMode || !activeClassRoster ? (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF2FF]">
              {GRADE_LEVEL_OPTIONS.map((opt) => {
                const active = selectedGrade === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedGrade(opt.key)}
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
          ) : (
            <button
              type="button"
              onClick={onGoToExamRoom}
              className="text-xs font-bold text-[#4F46E5] hover:underline cursor-pointer"
            >
              Đổi lớp ở Phòng thi →
            </button>
          )}
        </div>

        {!isGuestMode && !activeClassRoster && (
          <div className="pt-2 border-t border-indigo-50">
            {rostersInGrade.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">
                  Chọn lớp thuộc {formatGradeLabel(effectiveGrade)}:
                </span>
                {rostersInGrade.map((r) => (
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
                    className="px-3.5 py-1.5 rounded-xl border border-indigo-200 bg-[#F5F7FF] hover:bg-[#EDE9FE] hover:border-[#6D28D9] text-xs font-bold text-[#1E1B4B] transition-colors cursor-pointer"
                  >
                    Lớp {r.className} ({r.joinCode})
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Chưa có lớp nào thuộc {formatGradeLabel(effectiveGrade)}. Bạn hãy vào Phòng thi để nhập mã lớp do thầy cô cung cấp.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Featured Grade 12 Chapter 3 Spiral Workbook Card */}
      {effectiveGrade === '12' && onOpenChapter3Workbook && (
        <section className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-4 sm:p-5 shadow-[0_10px_26px_-14px_rgba(92,54,18,0.22)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#9A5B13]">
              <BookOpen className="w-4 h-4 text-[#19325A]" />
              <span>Vở bài tập Chương 3 · Vật lí 12 HK2 (145 trang PDF)</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#162B4D]">
              Chương 3: Từ trường — Vở bài tập số hóa (Bài 14 – Bài 19)
            </h2>
            <p className="text-xs sm:text-sm text-[#5B4B3A] max-w-2xl">
              Làm bài trực tiếp trên vở gáy xoắn hai trang, xem song song 145 trang phiếu gốc PDF, tự chấm Trắc nghiệm · Đúng/Sai · Trả lời ngắn và nhận XP giữ chuỗi.
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {[
                { label: 'Bài 14 · Từ trường', key: 'Bài 14 · Từ trường' },
                { label: 'Bài 15 · Lực từ & B', key: 'Bài 15 · Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ' },
                { label: 'Bài 16 · Cảm ứng điện từ', key: 'Bài 16 · Từ thông. Hiện tượng cảm ứng điện từ' },
                { label: 'Bài 17 · Máy phát XC', key: 'Bài 17 · Máy phát điện xoay chiều' },
                { label: 'Bài 18 · Ứng dụng CƯĐT', key: 'Bài 18 · Ứng dụng hiện tượng cảm ứng điện từ' },
                { label: 'Bài 19 · Sóng điện từ', key: 'Bài 19 · Điện từ trường. Mô hình sóng điện từ' },
              ].map((b) => (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => onOpenChapter3Workbook(b.key)}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF3E4] hover:bg-[#EFE1C6] border border-[#E0CFAF] text-[11px] font-bold text-[#4A2611] cursor-pointer transition-colors"
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenChapter3Workbook()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#19325A] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-extrabold whitespace-nowrap shadow-xs cursor-pointer shrink-0 transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Mở Vở bài tập Chương 3</span>
          </button>
        </section>
      )}

      {/* Search & Category Filter Bar */}
      {(isGuestMode || activeClassRoster) && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-indigo-100 p-3.5 rounded-2xl shadow-2xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6D28D9]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên đề, mã đề hoặc từ khóa..."
              className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#F8FAFC] border border-indigo-100 text-xs sm:text-sm text-[#1E1B4B] placeholder:text-slate-400 focus:outline-none focus:border-[#6D28D9]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {(
              [
                { id: 'all' as const, label: `Tất cả (${counts.all})` },
                { id: 'chapter' as const, label: `Ôn tập chương (${counts.chapter})` },
                { id: 'semester' as const, label: `Ôn tập học kỳ (${counts.semester})` },
                { id: 'tnpt' as const, label: `Ôn thi TNPT (${counts.tnpt})` },
              ] as const
            ).map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-xs'
                      : 'bg-indigo-50/60 hover:bg-indigo-100/70 text-[#312E81]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Exam Cards Grid */}
      {!isGuestMode && !activeClassRoster ? (
        <div className="rounded-2xl bg-white border border-indigo-100 p-10 text-center space-y-2.5">
          <BookOpen className="w-9 h-9 text-[#6D28D9]/50 mx-auto" />
          <div className="text-sm font-bold text-[#1E1B4B]">
            Chọn Khối &amp; Lớp của bạn ở trên để mở danh sách đề được giao
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Hệ thống tách riêng đề theo từng Khối 10, Khối 11, Khối 12 và từng lớp để đảm bảo bạn không làm nhầm đề.
          </p>
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="rounded-2xl bg-white border border-indigo-100 p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-[#1E1B4B]">
            {searchQuery.trim() || categoryFilter !== 'all'
              ? 'Không tìm thấy đề phù hợp bộ lọc'
              : isGuestMode
                ? `Chưa có đề luyện tập nào cho ${formatGradeLabel(effectiveGrade)}`
                : `Lớp ${activeClassRoster?.className || ''} (${formatGradeLabel(effectiveGrade)}) chưa có đề luyện tập nào được giao`}
          </div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery.trim() || categoryFilter !== 'all'
              ? 'Thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác để xem danh sách đề được giao.'
              : isGuestMode
                ? 'Hãy chuyển sang khối lớp khác hoặc quay lại sau khi giáo viên xuất bản thêm đề.'
                : 'Khi giáo viên giao đề cho lớp của bạn, đề sẽ tự động xuất hiện tại đây.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExams.map((exam) => {
            const isTnpt = exam.category === 'tnpt';
            const isSemester = exam.category === 'semester';

            return (
              <div
                key={exam.id}
                className="group rounded-3xl bg-white border border-indigo-100 hover:border-[#7C3AED]/60 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.18)] hover:-translate-y-0.5 transition-all duration-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-extrabold ${
                        isTnpt
                          ? 'text-amber-700'
                          : isSemester
                            ? 'text-[#6D28D9]'
                            : 'text-emerald-700'
                      }`}
                    >
                      {exam.gradeLabel} · {exam.categoryLabel}
                    </span>
                    <span className="font-mono font-bold text-slate-500">
                      {exam.examCode}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-extrabold text-base text-[#1E1B4B] leading-snug group-hover:text-[#5B21B6] transition-colors line-clamp-2">
                      {exam.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{exam.durationMinutes} phút</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{exam.questions.length || exam.questionCount} câu hỏi</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-indigo-50 flex items-center justify-between gap-3">
                  {exam.bestScore !== null ? (
                    <div className="text-xs font-extrabold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Đã luyện ({exam.bestScore.toFixed(1)}đ)</span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">Chưa luyện tập</div>
                  )}

                  <button
                    type="button"
                    onClick={() => setPendingExamForMode(exam)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] hover:brightness-105 text-white text-xs font-extrabold shadow-2xs cursor-pointer transition-all whitespace-nowrap"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>{exam.bestScore !== null ? 'Luyện lại' : 'Vào làm ngay'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Game Mode Selection Modal (Practice ONLY) */}
      {pendingExamForMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Chọn chế độ luyện tập"
          onClick={() => setPendingExamForMode(null)}
        >
          <div
            className="animate-game-pop w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white border-2 border-indigo-100 shadow-2xl p-5 sm:p-7 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6D28D9]">
                  <Gamepad2 className="w-4 h-4 text-[#FF7A00]" />
                  <span>CHỌN CHẾ ĐỘ LUYỆN TẬP</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] leading-tight">
                  {pendingExamForMode.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Mở đầy đủ {pendingExamForMode.questions.length || pendingExamForMode.questionCount} câu hỏi · Không tính điểm kiểm tra · Bật gợi ý/lời giải · Cộng XP luyện tập có giới hạn &amp; giữ Streak thật.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingExamForMode(null)}
                aria-label="Đóng"
                className="shrink-0 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {prepareError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {prepareError}
              </div>
            )}

            {preparingGameMode ? (
              <div className="py-10 px-4 text-center space-y-3 rounded-2xl bg-indigo-50/70 border border-indigo-200">
                <Loader2 className="w-9 h-9 text-[#6D28D9] animate-spin mx-auto" />
                <div className="text-base font-extrabold text-[#1E1B4B]">
                  Đang chuyển đổi {preparingGameMode.essayCount} câu tự luận sang dạng chơi nhanh...
                </div>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                  AI đang biến thể thành Trắc nghiệm nhanh, Điền số ngắn hoặc Sắp xếp bước giải và lưu bộ nhớ đệm cho các lượt chơi sau không cần chờ.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {GAME_MODE_CARDS.map((card) => {
                  const essayCount = pendingExamForMode.questions.filter(
                    (q) => q.type === 'essay'
                  ).length;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => void handlePickMode(card.id)}
                      className={`group text-left rounded-2xl border-2 bg-gradient-to-br p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all duration-200 ${card.cardClass} cursor-pointer hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs ${card.iconBg}`}
                            >
                              {renderModeIcon(card.id)}
                            </span>
                            <div>
                              <div className="text-base font-extrabold text-[#1E1B4B] leading-tight">
                                {card.emoji} {card.title}
                              </div>
                              <div className="text-[11px] font-bold text-slate-500">
                                {card.badge}
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {card.desc}
                        </p>

                        <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] font-bold text-slate-600">
                          {card.highlights.map((h) => (
                            <span key={h} className="inline-flex items-center gap-1">
                              <span className="text-emerald-600">✓</span>
                              <span>{h}</span>
                            </span>
                          ))}
                        </div>

                        {card.id !== 'classic' && essayCount > 0 && (
                          <div className="text-[11px] font-bold text-[#6D28D9]">
                            {isGuestMode
                              ? `ℹ️ Chế độ Khách bỏ qua ${essayCount} câu tự luận (chỉ dùng Trắc nghiệm, Đúng–Sai, Điền số)`
                              : `✨ AI tự chuyển ${essayCount} câu tự luận thành dạng chơi nhanh`}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-500">
                          {pendingExamForMode.questions.length} câu hỏi
                          {essayCount > 0 && card.id !== 'classic' && !isGuestMode
                            ? ` (gồm ${essayCount} tự luận biến thể)`
                            : ''}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-gradient-to-r ${card.btnClass} text-white text-xs font-extrabold shadow-xs group-hover:brightness-105`}
                        >
                          <Play className="w-3 h-3 fill-white" />
                          <span>Bắt đầu</span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1 text-[11px] text-slate-500">
              <span>Chế độ trò chơi chỉ áp dụng cho mục Luyện tập, không áp dụng trong Phòng thi chính thức.</span>
              <button
                type="button"
                onClick={() => setPendingExamForMode(null)}
                className="shrink-0 font-bold text-slate-600 hover:text-[#1E1B4B] cursor-pointer"
              >
                Quay lại
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
