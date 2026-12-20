import { CheckCircle2, ChevronDown, ChevronUp, Loader2, MessageSquareHeart, Send, Star } from 'lucide-react';
import { useState } from 'react';
import { submitExamFeedback } from '../services/feedbackChatService';
import type { ExamDifficultyRating } from '../types';

export const DIFFICULTY_OPTIONS: Array<{
  id: ExamDifficultyRating;
  emoji: string;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'easy',
    emoji: '😊',
    label: 'Dễ',
    activeClass: 'bg-emerald-50 border-emerald-400 text-emerald-900 ring-2 ring-emerald-200',
  },
  {
    id: 'medium',
    emoji: '🙂',
    label: 'Vừa sức',
    activeClass: 'bg-sky-50 border-sky-400 text-sky-900 ring-2 ring-sky-200',
  },
  {
    id: 'hard',
    emoji: '😓',
    label: 'Hơi khó',
    activeClass: 'bg-amber-50 border-amber-400 text-amber-900 ring-2 ring-amber-200',
  },
  {
    id: 'very_hard',
    emoji: '🤯',
    label: 'Rất khó',
    activeClass: 'bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-200',
  },
];

interface ExamFeedbackCardProps {
  teacherId: string;
  studentId: string;
  studentName: string;
  studentCode?: string;
  className: string;
  classJoinCode?: string;
  examId: string;
  examTitle: string;
  submissionId?: string;
  score10: number;
  onOpenChatTeacher?: (prefill?: string) => void;
}

export function ExamFeedbackCard({
  teacherId,
  studentId,
  studentName,
  studentCode,
  className,
  classJoinCode,
  examId,
  examTitle,
  submissionId,
  score10,
  onOpenChatTeacher,
}: ExamFeedbackCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [difficulty, setDifficulty] = useState<ExamDifficultyRating>('medium');
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (submitted) {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="text-sm font-extrabold text-emerald-950">
              Cảm ơn em đã gửi cảm nhận!
            </div>
            <p className="text-xs text-emerald-800">
              Đánh giá và lời nhắn của em đã được gửi trực tiếp đến cô/thầy cho đề <strong>{examTitle}</strong>.
            </p>
          </div>
        </div>
        {onOpenChatTeacher && (
          <button
            type="button"
            onClick={() => onOpenChatTeacher()}
            className="px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap self-start sm:self-center"
          >
            Nhắn thêm với cô/thầy
          </button>
        )}
      </section>
    );
  }

  if (collapsed) {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-indigo-100 bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1E1B4B]">
          <MessageSquareHeart className="w-4 h-4 text-[#7C3AED]" />
          <span>Cảm nhận sau khi làm bài (tùy chọn)</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EEF2FF] text-xs font-bold text-[#4338CA] hover:bg-indigo-100 cursor-pointer"
        >
          <span>Đánh giá đề</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await submitExamFeedback({
        teacherId,
        studentId,
        studentName,
        studentCode,
        className,
        classJoinCode,
        examId,
        examTitle,
        submissionId,
        score: score10,
        rating,
        difficulty,
        message,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi đánh giá lúc này. Em thử lại sau nhé.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Cảm nhận sau khi làm bài"
      className="rounded-2xl border border-indigo-100 bg-white p-4 sm:p-5 shadow-[0_6px_20px_rgba(79,70,229,0.05)] space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-[#1E1B4B]">
            <MessageSquareHeart className="w-4 h-4 text-[#7C3AED]" />
            <span>Cảm nhận sau khi làm bài</span>
          </div>
          <p className="text-xs text-[#475569]">
            Giúp cô/thầy hiểu cảm nhận của em về độ khó và chất lượng đề thi này nhé!
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#64748B] hover:bg-slate-100 hover:text-[#1E1B4B] cursor-pointer shrink-0"
        >
          <span>Bỏ qua</span>
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4 Emoji Difficulty Buttons */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#334155]">Độ khó của đề thi:</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDifficulty(opt.id)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? opt.activeClass
                    : 'bg-[#FAFBFD] border-slate-200 text-[#475569] hover:border-indigo-200 hover:bg-indigo-50/40'
                }`}
              >
                <span className="text-lg leading-none">{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1-5 Star Rating */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#334155]">Đánh giá đề:</span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                aria-label={`${star} sao`}
                onClick={() => setRating(star)}
                className="p-0.5 cursor-pointer transition-transform hover:scale-110"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= rating
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-300 fill-transparent'
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="text-xs font-bold text-[#B45309] tabular-nums">{rating}/5</span>
        </div>
      </div>

      {/* Optional Message Input */}
      <div className="space-y-1.5">
        <label
          htmlFor="exam-feedback-note"
          className="block text-xs font-bold text-[#334155]"
        >
          Đôi lời muốn nhắn với giáo viên (không bắt buộc)
        </label>
        <textarea
          id="exam-feedback-note"
          rows={2}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ví dụ: Câu 5 đề hơi mờ, phần Điện trường em chưa hiểu rõ, thời gian làm bài vừa đủ..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-[#FAFBFD] text-xs sm:text-sm text-[#1E1B4B] placeholder:text-slate-400 focus:outline-none focus:border-[#4F46E5] focus:bg-white resize-none"
        />
      </div>

      {error && (
        <div className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-[11px] text-slate-500">
          {message.length}/1000 ký tự
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#475569] hover:bg-slate-50 cursor-pointer"
          >
            Để sau
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs sm:text-sm font-extrabold hover:opacity-95 disabled:opacity-60 cursor-pointer shadow-xs"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang gửi...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Gửi phản hồi</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
