import {
  CheckCircle2,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Exam, ExamQuestion, StudentAnswer } from '../types';
import { markStreakActivityToday } from '../utils/dailyStreak';
import {
  COGNITIVE_LEVEL_LABELS,
  diagnoseQuestionMistake,
  gradeQuestionFromDraft,
  type AnswerDraftSnapshot,
} from '../utils/examScoring';
import { formatScore } from '../utils/formatters';
import { MathText } from './MathText';
import { recordConqueredQuestions } from '../utils/studentGamification';

interface RetryWrongQuestionsPanelProps {
  exam: Exam;
  wrongItems: Array<{ q: ExamQuestion; prevAnswer: StudentAnswer | undefined }>;
  onRetakeExam?: () => void;
  onOpenAiPractice?: () => void;
  onConqueredIdsChange?: (conqueredIds: string[]) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const TF_LETTERS = ['a', 'b', 'c', 'd'];

export function RetryWrongQuestionsPanel({
  exam,
  wrongItems,
  onRetakeExam,
  onOpenAiPractice,
  onConqueredIdsChange,
}: RetryWrongQuestionsPanelProps) {
  const [activeSubsetIds, setActiveSubsetIds] = useState<string[] | null>(null);
  const [mcqSelections, setMcqSelections] = useState<Record<string, number>>({});
  const [tfSelections, setTfSelections] = useState<Record<string, (boolean | null)[]>>({});
  const [shortAnswers, setShortAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [conqueredSessionIds, setConqueredSessionIds] = useState<string[]>([]);

  useEffect(() => {
    setActiveSubsetIds(null);
    setMcqSelections({});
    setTfSelections({});
    setShortAnswers({});
    setChecked(false);
    setConqueredSessionIds([]);
  }, [exam.id, wrongItems.length]);

  const displayedItems = useMemo(() => {
    if (!activeSubsetIds) return wrongItems;
    const idSet = new Set(activeSubsetIds);
    return wrongItems.filter((item) => idSet.has(item.q.id));
  }, [wrongItems, activeSubsetIds]);

  const draftSnapshot: AnswerDraftSnapshot = useMemo(
    () => ({
      mcqSelections,
      tfSelections,
      shortBoxes: {},
      shortAnswers,
      shortAnswerImages: {},
      questionSeconds: {},
    }),
    [mcqSelections, tfSelections, shortAnswers]
  );

  const gradedMap = useMemo(() => {
    const map = new Map<string, StudentAnswer>();
    displayedItems.forEach(({ q }) => {
      map.set(q.id, gradeQuestionFromDraft(q, draftSnapshot));
    });
    return map;
  }, [displayedItems, draftSnapshot]);

  const autoQuestions = useMemo(
    () => displayedItems.filter(({ q }) => q.type !== 'essay'),
    [displayedItems]
  );
  const essayQuestions = useMemo(
    () => displayedItems.filter(({ q }) => q.type === 'essay'),
    [displayedItems]
  );

  const conqueredAutoCount = useMemo(() => {
    if (!checked) return 0;
    return autoQuestions.filter(({ q }) => {
      const graded = gradedMap.get(q.id);
      return Boolean(graded && graded.score >= q.maxScore - 0.001);
    }).length;
  }, [checked, autoQuestions, gradedMap]);

  const remainingWrongIds = useMemo(() => {
    if (!checked) return [];
    return autoQuestions
      .filter(({ q }) => {
        const graded = gradedMap.get(q.id);
        return !graded || graded.score < q.maxScore - 0.001;
      })
      .map(({ q }) => q.id);
  }, [checked, autoQuestions, gradedMap]);

  const handleCheck = () => {
    setChecked(true);
    markStreakActivityToday();

    const newlyConquered = autoQuestions
      .filter(({ q }) => {
        const graded = gradedMap.get(q.id);
        return Boolean(graded && graded.score >= q.maxScore - 0.001);
      })
      .map(({ q }) => q.id);

    if (newlyConquered.length > 0) {
      const merged = Array.from(new Set([...conqueredSessionIds, ...newlyConquered]));
      setConqueredSessionIds(merged);
      onConqueredIdsChange?.(merged);
      recordConqueredQuestions(newlyConquered.map((qId) => `q_${exam.id}_${qId}`));
    }
  };

  const handleResetAll = () => {
    setActiveSubsetIds(null);
    setMcqSelections({});
    setTfSelections({});
    setShortAnswers({});
    setChecked(false);
  };

  const handleRetryRemainingOnly = () => {
    if (remainingWrongIds.length === 0) return;
    setActiveSubsetIds(remainingWrongIds);
    setMcqSelections((prev) => {
      const next = { ...prev };
      remainingWrongIds.forEach((id) => delete next[id]);
      return next;
    });
    setTfSelections((prev) => {
      const next = { ...prev };
      remainingWrongIds.forEach((id) => delete next[id]);
      return next;
    });
    setShortAnswers((prev) => {
      const next = { ...prev };
      remainingWrongIds.forEach((id) => delete next[id]);
      return next;
    });
    setChecked(false);
  };

  if (wrongItems.length === 0) {
    return (
      <div className="bg-white border border-emerald-200 rounded-2xl p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-extrabold text-[#1E1B4B]">
          Bạn đã trả lời đúng trọn vẹn toàn bộ câu hỏi!
        </h3>
        <p className="text-sm text-[#475569] max-w-md mx-auto">
          Không có câu sai hay câu bỏ sót nào cần luyện lại trong đề này. Bạn có thể thi lại bất cứ lúc nào để giữ phong độ.
        </p>
        {onRetakeExam && (
          <button
            type="button"
            onClick={onRetakeExam}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Thi lại đề này</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="bg-gradient-to-br from-[#D8F3FF]/65 via-[#E8EAFF]/85 to-[#FEF3C7]/60 border border-indigo-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
            <RotateCcw className="w-4 h-4 text-[#4F46E5]" />
            <span>Chế độ Luyện lại câu sai ({displayedItems.length} câu)</span>
          </div>
          <p className="text-xs sm:text-sm text-[#1E1B4B] leading-relaxed">
            Các đáp án cũ đã được làm mới để bạn tự tay giải lại chính những câu chưa trọn vẹn vừa rồi, kiểm tra ngay và đối chiếu lời giải từng bước.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeSubsetIds && (
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-[#F5F7FF] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Hiện đủ {wrongItems.length} câu</span>
            </button>
          )}
          {onOpenAiPractice && (
            <button
              type="button"
              onClick={onOpenAiPractice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-[#9A3412] hover:bg-amber-100 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Luyện thêm câu tương tự AI</span>
            </button>
          )}
        </div>
      </div>

      {/* Checked Summary */}
      {checked && (
        <div
          className={`rounded-2xl border p-5 space-y-3 ${
            autoQuestions.length > 0 && conqueredAutoCount === autoQuestions.length
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-white border-indigo-200 text-[#1E1B4B]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              {autoQuestions.length > 0 && conqueredAutoCount === autoQuestions.length ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Lightbulb className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="text-sm font-extrabold tabular-nums">
                  {autoQuestions.length > 0
                    ? `Kết quả luyện lại: Khắc phục đúng ${conqueredAutoCount}/${autoQuestions.length} câu tự chấm`
                    : `Đã hoàn tất lượt tự ôn ${essayQuestions.length} câu tự luận`}
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {remainingWrongIds.length === 0 && autoQuestions.length > 0
                    ? 'Tuyệt vời! Bạn đã tự giải đúng toàn bộ các câu từng nhầm. Hãy thử thi lại đề này để củng cố phản xạ nhé.'
                    : 'Mỗi lần kiểm tra lại là một lần ghi nhớ sâu hơn. Xem lời giải chi tiết bên dưới rồi luyện tiếp những câu còn vướng nhé!'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {remainingWrongIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleRetryRemainingOnly}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Luyện lại {remainingWrongIds.length} câu chưa đúng</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-[#F5F7FF] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Làm lại tất cả</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question List */}
      <div className="space-y-4">
        {displayedItems.map(({ q, prevAnswer }) => {
          const graded = gradedMap.get(q.id);
          const isAutoCorrect =
            checked && q.type !== 'essay' && Boolean(graded && graded.score >= q.maxScore - 0.001);
          const mistakeDiag = checked
            ? diagnoseQuestionMistake(q, graded, Array.from(gradedMap.values()), exam.questions)
            : diagnoseQuestionMistake(q, prevAnswer, prevAnswer ? [prevAnswer] : [], exam.questions);

          const typeLabel =
            q.type === 'mcq'
              ? 'Trắc nghiệm'
              : q.type === 'true_false'
                ? 'Đúng / Sai'
                : q.type === 'short_answer'
                  ? q.questionFormat === 'fill_blank'
                    ? 'Điền khuyết'
                    : 'Trả lời ngắn'
                  : 'Tự luận';

          return (
            <div
              key={q.id}
              className={`bg-white border rounded-2xl p-5 space-y-4 ${
                checked
                  ? q.type === 'essay'
                    ? 'border-indigo-200'
                    : isAutoCorrect
                      ? 'border-emerald-300'
                      : 'border-[#FCA5A5]'
                  : 'border-indigo-100'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-[#475569]">
                  <span className="font-extrabold text-[#4F46E5]">
                    Câu {q.index} · {typeLabel}
                  </span>
                  {q.topic && (
                    <span className="px-2 py-0.5 rounded-md bg-[#F5F7FF] border border-indigo-100 text-[#4338CA] font-semibold">
                      {q.topic}
                    </span>
                  )}
                  {q.cognitiveLevel && q.cognitiveLevel !== 'chua_xac_dinh' && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[#9A3412] font-semibold">
                      {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel]}
                    </span>
                  )}
                  <span className="tabular-nums text-[#64748B]">
                    Lượt trước: {formatScore(prevAnswer?.score || 0)}/{q.maxScore}đ
                  </span>
                </div>

                {checked && q.type !== 'essay' && (
                  <span
                    className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                      isAutoCorrect ? 'text-emerald-700' : 'text-[#B91C1C]'
                    }`}
                  >
                    {isAutoCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Đã đúng ({formatScore(graded?.score || 0)}/{q.maxScore}đ)</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>
                          Đạt {formatScore(graded?.score || 0)}/{q.maxScore}đ
                        </span>
                      </>
                    )}
                  </span>
                )}
              </div>

              <MathText
                text={q.prompt}
                className="text-sm sm:text-base text-[#1E1B4B] whitespace-pre-line leading-relaxed"
              />

              {q.imageUrls && q.imageUrls.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {q.imageUrls.map((url, uIdx) => (
                    <img
                      key={uIdx}
                      src={url}
                      alt={`Hình minh hoạ câu ${q.index}`}
                      className="max-h-48 rounded-lg border border-indigo-100 object-contain bg-white"
                    />
                  ))}
                </div>
              )}

              {/* MCQ */}
              {q.type === 'mcq' && q.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const picked = mcqSelections[q.id] === optIdx;
                    const isKey = q.correctOption === optIdx;
                    let cls =
                      'border-indigo-100 bg-white text-[#334155] hover:border-[#4F46E5] hover:bg-[#F5F7FF]';
                    if (checked) {
                      if (isKey) {
                        cls = 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold';
                      } else if (picked && !isKey) {
                        cls = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] font-semibold';
                      } else {
                        cls = 'border-indigo-100 bg-[#FAFBFD] text-[#64748B]';
                      }
                    } else if (picked) {
                      cls =
                        'border-[#6D28D9] bg-[#EDE9FE] text-[#1E1B4B] font-semibold ring-1 ring-[#6D28D9]/35';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={checked}
                        onClick={() =>
                          setMcqSelections((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`text-left p-3 rounded-xl border text-sm transition-colors flex items-start justify-between gap-2 ${
                          checked ? 'cursor-default' : 'cursor-pointer'
                        } ${cls}`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="font-mono font-bold shrink-0">
                            {OPTION_LETTERS[optIdx]}.
                          </span>
                          <MathText text={opt} className="leading-relaxed" inline />
                        </div>
                        {checked && isKey && (
                          <span className="text-[10px] uppercase tracking-wider shrink-0 text-emerald-700 font-bold">
                            Đúng
                          </span>
                        )}
                        {checked && picked && !isKey && (
                          <span className="text-[10px] uppercase tracking-wider shrink-0 text-[#DC2626] font-bold">
                            Bạn chọn
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* True / False */}
              {q.type === 'true_false' && q.statements && (
                <div className="space-y-2">
                  {q.statements.map((st, sIdx) => {
                    const picks = tfSelections[q.id] || [null, null, null, null];
                    const picked = picks[sIdx];
                    const stRight = checked && picked === st.isTrue;
                    return (
                      <div
                        key={sIdx}
                        className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          checked
                            ? stRight
                              ? 'border-emerald-200 bg-emerald-50'
                              : 'border-[#FECACA] bg-[#FEF2F2]'
                            : 'border-indigo-100 bg-[#FAFBFD]'
                        }`}
                      >
                        <div className="flex items-start gap-2 text-sm text-[#1E1B4B]">
                          <span className="font-mono font-bold shrink-0 text-[#4F46E5]">
                            {TF_LETTERS[sIdx]})
                          </span>
                          <MathText text={st.text} className="leading-relaxed" inline />
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {[true, false].map((val) => {
                            const active = picked === val;
                            return (
                              <button
                                key={String(val)}
                                type="button"
                                disabled={checked}
                                onClick={() =>
                                  setTfSelections((prev) => {
                                    const cur = [...(prev[q.id] || [null, null, null, null])];
                                    cur[sIdx] = cur[sIdx] === val ? null : val;
                                    return { ...prev, [q.id]: cur };
                                  })
                                }
                                className={`px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
                                  checked ? 'cursor-default' : 'cursor-pointer'
                                } ${
                                  active
                                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white border-[#5B21B6]'
                                    : 'bg-white text-[#334155] border-indigo-200 hover:bg-[#EDE9FE]'
                                }`}
                              >
                                {val ? 'Đúng' : 'Sai'}
                              </button>
                            );
                          })}
                          {checked && (
                            <span className="text-[11px] font-bold text-[#4338CA] ml-1">
                              Đáp án: {st.isTrue ? 'Đúng' : 'Sai'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Short Answer / Fill Blank */}
              {q.type === 'short_answer' && (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    disabled={checked}
                    value={shortAnswers[q.id] || ''}
                    onChange={(e) =>
                      setShortAnswers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      q.questionFormat === 'fill_blank'
                        ? 'Điền từ hoặc giá trị vào chỗ trống...'
                        : 'Nhập đáp số của bạn (VD: -2,5)...'
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm font-semibold text-[#1E1B4B] w-full sm:w-80 focus:outline-none focus:border-[#4F46E5]"
                  />
                  {checked && q.correctAnswer && (
                    <span className="text-xs font-bold text-emerald-700">
                      Đáp án chuẩn:{' '}
                      <span className="font-mono px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                        <MathText text={q.correctAnswer} inline />
                      </span>
                    </span>
                  )}
                </div>
              )}

              {/* Essay */}
              {q.type === 'essay' && (
                <div className="space-y-2.5">
                  <textarea
                    rows={3}
                    disabled={checked}
                    value={shortAnswers[q.id] || ''}
                    onChange={(e) =>
                      setShortAnswers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    placeholder="Viết lại hướng lập luận, các bước trình bày và kết luận đầy đủ đơn vị để tự đối chiếu với đáp án chuẩn..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                  />
                  {prevAnswer?.aiFeedback && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-[#92400E]">
                      <span className="font-bold">Gợi ý từ lượt làm trước: </span>
                      <MathText text={prevAnswer.aiFeedback} inline />
                    </div>
                  )}
                </div>
              )}

              {/* Mistake diagnosis + Explanation after checking */}
              {checked && (
                <div className="space-y-2.5">
                  {mistakeDiag && q.type !== 'essay' && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-[#92400E]">
                      <span className="font-bold">Nhận diện lỗi: {mistakeDiag.tag}. </span>
                      <span>{mistakeDiag.detail}</span>
                    </div>
                  )}
                  {(q.explanation || (q.type === 'essay' && q.correctAnswer)) && (
                    <div className="p-3.5 rounded-xl bg-[#EEF2FF] border border-indigo-200 text-xs text-[#1E1B4B] space-y-1.5">
                      <div className="uppercase tracking-wider font-extrabold text-[#4F46E5]">
                        Lời giải chi tiết:
                      </div>
                      {q.correctAnswer && q.type === 'essay' && (
                        <div className="font-semibold text-emerald-800">
                          Đáp án trọng tâm: <MathText text={q.correctAnswer} inline />
                        </div>
                      )}
                      {q.explanation && (
                        <MathText
                          text={q.explanation}
                          className="whitespace-pre-line leading-relaxed"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {!checked ? (
          <button
            type="button"
            onClick={handleCheck}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-sm font-extrabold hover:opacity-95 cursor-pointer shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4 text-amber-100" />
            <span>Kiểm tra kết quả luyện lại</span>
          </button>
        ) : (
          <>
            {remainingWrongIds.length > 0 && (
              <button
                type="button"
                onClick={handleRetryRemainingOnly}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-sm font-bold hover:opacity-95 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Luyện lại {remainingWrongIds.length} câu chưa đúng</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm font-bold text-[#4338CA] hover:bg-[#F5F7FF] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Làm lại danh sách này</span>
            </button>
            {onRetakeExam && (
              <button
                type="button"
                onClick={onRetakeExam}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-sm font-bold hover:opacity-95 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Thi lại cả đề</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
