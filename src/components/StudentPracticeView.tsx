import { BookOpen, CheckCircle2, Clock, Play, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Exam, StudentJournalEntry } from '../types';

interface StudentPracticeViewProps {
  availableExams: Exam[];
  journalEntries: StudentJournalEntry[];
  onSelectExamToStart: (exam: Exam, isPractice: boolean) => void;
  onGoToExamRoom: () => void;
}

type PracticeCategory = 'all' | 'chapter' | 'semester' | 'tnpt';

export function StudentPracticeView({
  availableExams,
  journalEntries,
  onSelectExamToStart,
  onGoToExamRoom,
}: StudentPracticeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<PracticeCategory>('all');

  const categorizedExams = useMemo(() => {
    return availableExams.map((exam) => {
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
        category,
        categoryLabel,
        attemptsCount: attempts.length,
        bestScore,
      };
    });
  }, [availableExams, journalEntries]);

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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 border border-indigo-100 text-xs font-extrabold text-[#6D28D9]">
            <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
            <span>KHO ĐỀ LUYỆN TẬP CHUẨN SGK &amp; TNPT</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] leading-tight">
            Luyện tập tự do &amp; Không áp lực kiểm tra
          </h1>
          <p className="text-xs sm:text-sm text-[#312E81]/85 leading-relaxed font-medium">
            Mở đề làm trực tiếp không cần nhập mã lớp hay khóa màn hình. Kết quả được lưu riêng trên tài khoản của bạn để tiện ôn tập và xem lại lời giải.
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

      {/* Search & Category Filter Bar */}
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

      {/* Exam Cards Grid */}
      {filteredExams.length === 0 ? (
        <div className="rounded-2xl bg-white border border-indigo-100 p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-[#1E1B4B]">
            Không tìm thấy đề thi phù hợp
          </div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác để xem danh sách đề ôn tập.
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
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide uppercase ${
                        isTnpt
                          ? 'bg-amber-100 text-amber-900 border border-amber-200'
                          : isSemester
                          ? 'bg-purple-100 text-purple-900 border border-purple-200'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                      }`}
                    >
                      {exam.categoryLabel}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg">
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
