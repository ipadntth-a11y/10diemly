import {
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ExamQuestion } from '../types';
import {
  checkNumericEssayAnswer,
  detectNumericOnlyEssay,
  gradePracticeEssayWithAI,
  type PracticeEssayGradeResult,
} from '../utils/practiceEssaySmart';
import { MathText } from './MathText';

interface PracticeEssaySmartPanelProps {
  question: ExamQuestion;
  subject?: string;
  studentText: string;
  studentImages?: string[];
  isGuestMode?: boolean;
  onQuickNumericChange?: (val: string) => void;
}

export function PracticeEssaySmartPanel({
  question,
  subject = 'Vật lí',
  studentText,
  studentImages = [],
  isGuestMode = false,
  onQuickNumericChange,
}: PracticeEssaySmartPanelProps) {
  const numericInfo = useMemo(() => detectNumericOnlyEssay(question), [question]);
  const [numericDraft, setNumericDraft] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PracticeEssayGradeResult | null>(null);
  const [showSolution, setShowSolution] = useState(false);

  const handleInstantNumericCheck = () => {
    setErrorMsg(null);
    const input = (studentText.trim() || numericDraft.trim());
    if (!input) {
      setErrorMsg('Em hãy nhập đáp số trước khi kiểm tra nhé (chấp nhận cả dấu , và .).');
      return;
    }

    const check = checkNumericEssayAnswer(input, question.correctAnswer || '');
    const isMatch = check.isMatch;
    const scorePercent = isMatch ? 100 : 0;
    const score = isMatch ? question.maxScore : 0;

    setResult({
      mode: 'numeric_instant',
      scorePercent,
      score,
      maxScore: question.maxScore,
      isCorrect: isMatch,
      checkedAnswerText: input,
      criteria: [
        {
          key: 'result_unit',
          label: 'Kết quả số',
          scorePercent,
          comment: isMatch
            ? `Đáp số khớp chuẩn ${question.correctAnswer || ''}${numericInfo.unitHint ? '' : ''}`
            : `Đáp số em nhập (${input}) chưa khớp với kết quả chuẩn (chấp nhận sai số ±2%).`,
        },
      ],
      advice: isMatch
        ? 'Tuyệt vời! Em đã tính đúng đáp số. Đừng quên kiểm tra lại bước đổi đơn vị khi đi thi tự luận nhé.'
        : 'Em thử kiểm tra lại công thức, đơn vị hoặc bấm "Chấm bằng AI" nếu muốn xem mình sai ở bước nào.',
    });
  };

  const handleAiGrade = async () => {
    setErrorMsg(null);
    if (isGuestMode) {
      setErrorMsg('Chế độ Khách đã tắt chấm tự luận bằng AI để bảo vệ dung lượng. Em hãy xem lời giải mẫu bên cạnh nhé!');
      return;
    }
    if (!studentText.trim() && studentImages.length === 0) {
      setErrorMsg('Em hãy nhập lời giải hoặc tải ảnh bài làm trước khi bấm Chấm bằng AI nhé.');
      return;
    }

    setLoadingAi(true);
    try {
      const graded = await gradePracticeEssayWithAI({
        question,
        subject,
        studentText: studentText.trim(),
        studentImages,
      });
      setResult(graded);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Chưa thể chấm bài bằng AI lúc này.'
      );
    } finally {
      setLoadingAi(false);
    }
  };

  const barColor = (pct: number) => {
    if (pct >= 80) return 'bg-emerald-500';
    if (pct >= 50) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const badgeTextColor = (pct: number) => {
    if (pct >= 80) return 'text-emerald-700';
    if (pct >= 50) return 'text-amber-700';
    return 'text-rose-700';
  };

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-[#F5F3FF] via-white to-[#EEF2FF] p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#4338CA]">
          <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
          <span>
            {numericInfo.isNumericOnly
              ? 'Tự luận đáp số nhanh (Luyện tập)'
              : isGuestMode
                ? 'Tự luận đối chiếu lời giải mẫu (Chế độ Khách)'
                : 'Chấm tự luận thông minh bằng AI (Luyện tập)'}
          </span>
        </div>
        <span className="text-[10px] font-bold text-slate-500">
          {isGuestMode
            ? 'Không dùng AI / Google Drive trong chế độ Khách'
            : 'Chấm theo: Công thức · Thay số · Kết quả & Đơn vị'}
        </span>
      </div>

      {/* Numeric-only quick check row */}
      {numericInfo.isNumericOnly && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex-1 flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={studentText || numericDraft}
              onChange={(e) => {
                setNumericDraft(e.target.value);
                if (onQuickNumericChange) onQuickNumericChange(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleInstantNumericCheck();
                }
              }}
              placeholder={`Nhập đáp số nhanh (VD: 12,5 hoặc 12.5${numericInfo.unitHint ? ` ${numericInfo.unitHint}` : ''})`}
              className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-emerald-200 bg-white text-sm font-bold text-[#1E1B4B] focus:outline-none focus:border-emerald-500"
            />
            {numericInfo.unitHint && (
              <span className="text-xs font-extrabold text-emerald-700 shrink-0">
                {numericInfo.unitHint}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleInstantNumericCheck}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition-colors shrink-0"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Chấm đáp số ngay</span>
          </button>
        </div>
      )}

      {/* AI grading & solution toggle actions */}
      <div className="flex flex-wrap items-center gap-2">
        {!isGuestMode && (
          <button
            type="button"
            disabled={loadingAi}
            onClick={() => void handleAiGrade()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] hover:brightness-105 text-white text-xs font-extrabold shadow-2xs cursor-pointer disabled:opacity-60 transition-all"
          >
            {loadingAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            )}
            <span>{loadingAi ? 'AI đang chấm bài...' : 'Chấm bằng AI'}</span>
          </button>
        )}

        {(question.correctAnswer || question.explanation) && (
          <button
            type="button"
            onClick={() => setShowSolution((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-200 hover:bg-indigo-50 text-[#4338CA] text-xs font-bold cursor-pointer transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{showSolution ? 'Ẩn lời giải mẫu' : 'Xem lời giải mẫu'}</span>
            {showSolution ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        <span className="text-[11px] text-slate-500">
          {isGuestMode
            ? 'Chế độ Khách: Tắt chấm AI — hãy tự so sánh với lời giải mẫu có sẵn.'
            : studentImages.length > 0
              ? `Sẽ chấm cả ${studentImages.length} ảnh bài làm`
              : 'Có thể gõ lời giải hoặc đính kèm ảnh bài làm bên dưới'}
        </span>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Grading Result Card */}
      {result && (
        <div
          className={`animate-game-pop rounded-2xl border-2 p-3.5 space-y-3 ${
            result.scorePercent >= 80
              ? 'bg-emerald-50/75 border-emerald-300'
              : result.scorePercent >= 50
                ? 'bg-amber-50/75 border-amber-300'
                : 'bg-rose-50/75 border-rose-300'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {result.scorePercent >= 80 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <div>
                <div className="text-sm font-extrabold text-[#1E1B4B]">
                  {result.mode === 'numeric_instant'
                    ? result.isCorrect
                      ? 'Đáp số chính xác!'
                      : 'Đáp số chưa chính xác'
                    : `Kết quả AI chấm thử: ${result.scorePercent}%`}
                </div>
                <div className="text-[11px] font-semibold text-slate-600">
                  Ước tính điểm câu này:{' '}
                  <strong className={badgeTextColor(result.scorePercent)}>
                    {result.score} / {result.maxScore} điểm
                  </strong>
                </div>
              </div>
            </div>
            <div
              className={`text-lg font-black tabular-nums ${badgeTextColor(result.scorePercent)}`}
            >
              {result.scorePercent}%
            </div>
          </div>

          {result.recognizedText && (
            <div className="p-2.5 rounded-xl bg-white/80 border border-slate-200 text-xs text-slate-700">
              <span className="font-bold text-[#4338CA]">AI đọc từ ảnh: </span>
              <MathText text={result.recognizedText} inline />
            </div>
          )}

          {/* Rubric breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {result.criteria.map((c) => (
              <div
                key={c.key}
                className="rounded-xl bg-white/90 border border-slate-200/80 p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="font-extrabold text-[#1E1B4B]">{c.label}</span>
                  <span className={`font-black tabular-nums ${badgeTextColor(c.scorePercent)}`}>
                    {c.scorePercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor(c.scorePercent)}`}
                    style={{ width: `${c.scorePercent}%` }}
                  />
                </div>
                {c.comment && (
                  <div className="text-[11px] text-slate-600 leading-snug">
                    <MathText text={c.comment} inline />
                  </div>
                )}
              </div>
            ))}
          </div>

          {result.advice && (
            <div className="p-2.5 rounded-xl bg-white/90 border border-indigo-100 text-xs text-[#1E1B4B] leading-relaxed">
              <span className="font-extrabold text-[#5B21B6]">Lời khuyên: </span>
              <MathText text={result.advice} inline />
            </div>
          )}
        </div>
      )}

      {/* Collapsible Full Sample Solution */}
      {showSolution && (
        <div className="rounded-xl bg-white border border-indigo-200 p-3 space-y-2 text-xs text-[#1E1B4B]">
          {question.correctAnswer && (
            <div>
              <span className="font-extrabold text-emerald-700">Đáp án chuẩn: </span>
              <MathText text={question.correctAnswer} inline />
            </div>
          )}
          {question.explanation && (
            <div className="leading-relaxed whitespace-pre-line overflow-x-auto">
              <div className="font-extrabold text-[#4338CA] mb-0.5">
                Hướng dẫn trình bày chi tiết:
              </div>
              <MathText text={question.explanation} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
