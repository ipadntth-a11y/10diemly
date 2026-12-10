import { BookOpen, CheckCircle2, Clock, Layers, Play, Search, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ClassRoster, Classroom, Exam, StudentJournalEntry } from '../types';
import {
  formatGradeLabel,
  GRADE_LEVEL_OPTIONS,
  inferExamGrade,
  inferRosterGrade,
  isExamAssignedToClass,
  type GradeKey,
} from '../utils/examAssignment';

interface StudentPracticeViewProps {
  availableExams: Exam[];
  journalEntries: StudentJournalEntry[];
  activeClassRoster?: ClassRoster | null;
  selectableClassRosters?: ClassRoster[];
  teacherClasses?: Classroom[];
  onSelectClassJoinCode?: (joinCode: string) => void;
  onSelectExamToStart: (exam: Exam, isPractice: boolean) => void;
  onGoToExamRoom: () => void;
}

type PracticeCategory = 'all' | 'chapter' | 'semester' | 'tnpt';

export function StudentPracticeView({
  availableExams,
  journalEntries,
  activeClassRoster = null,
  selectableClassRosters = [],
  teacherClasses = [],
  onSelectClassJoinCode,
  onSelectExamToStart,
  onGoToExamRoom,
}: StudentPracticeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<PracticeCategory>('all');
  const [selectedGrade, setSelectedGrade] = useState<GradeKey>(() =>
    (activeClassRoster ? inferRosterGrade(activeClassRoster, teacherClasses) : null) || '12'
  );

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
  }, [availableExams, activeClassRoster, activeRosterGrade, teacherClasses]);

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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#EDE9FE] via-[#E8EAFF] to-[#D8F3FF] border-2 border-white shadow-[0_16px_36px_-14px_rgba(79,70,229,0.22)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6D28D9]">
            <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
            <span>
              KHO ĐỀ LUYỆN TẬP ĐƯỢC GIAO · {formatGradeLabel(effectiveGrade).toUpperCase()}
              {activeClassRoster ? ` · LỚP ${activeClassRoster.className}` : ''}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] leading-tight">
            Luyện tập theo đúng khối &amp; lớp được giao
          </h1>
          <p className="text-xs sm:text-sm text-[#312E81]/85 leading-relaxed font-medium">
            Hệ thống chỉ hiển thị các đề giáo viên đã giao cho lớp của bạn để tránh làm nhầm đề khối khác. Có gợi ý hướng giải và luyện lại các câu sai.
          </p>
        </div>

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
      </div>

      {/* Grade & Class Routing Bar (when unbound or showing current bound class) */}
      <div className="bg-white border border-indigo-100 rounded-2xl p-4 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E1B4B]">
            <Layers className="w-4 h-4 text-[#6D28D9]" />
            <span>
              {activeClassRoster
                ? `Đang lọc đề cho ${formatGradeLabel(effectiveGrade)} · Lớp ${activeClassRoster.className}`
                : 'Bước 1: Chọn Khối lớp & Lớp của bạn'}
            </span>
          </div>

          {!activeClassRoster ? (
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

        {!activeClassRoster && (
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

      {/* Search & Category Filter Bar */}
      {activeClassRoster && (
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
      {!activeClassRoster ? (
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
              : `Lớp ${activeClassRoster.className} (${formatGradeLabel(effectiveGrade)}) chưa có đề luyện tập nào được giao`}
          </div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery.trim() || categoryFilter !== 'all'
              ? 'Thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác để xem danh sách đề được giao.'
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
                    onClick={() => onSelectExamToStart(exam, true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] hover:brightness-105 text-white text-xs font-extrabold shadow-2xs cursor-pointer transition-all whitespace-nowrap"
                  >
                    <span>{exam.bestScore !== null ? 'Luyện lại' : 'Vào làm ngay'}</span>
                    <Play className="w-3 h-3 fill-white" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
