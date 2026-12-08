import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  generateSimilarPracticeWithAi,
  type SimilarPracticeOutput,
} from '../services/geminiService';
import type { Exam, QuestionType, Submission } from '../types';
import { isShortOrFillBlankCorrect } from '../utils/examScoring';
import { formatScore } from '../utils/formatters';
import {
  extractWrongQuestionsFromSubmissions,
  type WrongQuestionNotebookItem,
} from '../utils/physicsTopics';
import { MathText } from './MathText';
import type { PracticeQuestion } from './RemedialPracticePanel';

const MASTERED_NOTEBOOK_STORAGE_KEY = 'diem10_wrong_notebook_mastered_v1';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const TF_LETTERS = ['a', 'b', 'c', 'd'];

interface WrongQuestionNotebookViewProps {
  studentName: string;
  studentKey: string;
  submissions: Submission[];
  examsById: Map<string, Exam>;
  loading: boolean;
  initialTopicFilter?: string;
  onRefresh: () => void;
  onGoToExamRoom: () => void;
  onGoToProgress: () => void;
}

interface PracticeAttemptState {
  mcqPicks: Record<string, number>;
  tfPicks: Record<string, (boolean | null)[]>;
  shortInputs: Record<string, string>;
  checked: boolean;
}

function createEmptyAttemptState(): PracticeAttemptState {
  return {
    mcqPicks: {},
    tfPicks: {},
    shortInputs: {},
    checked: false,
  };
}

function loadMasteredKeys(studentKey: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(MASTERED_NOTEBOOK_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as Record<string, string[]>;
    const list = parsed?.[studentKey];
    return Array.isArray(list) ? new Set(list.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveMasteredKeys(studentKey: string, keys: Set<string>): void {
  try {
    const raw = window.localStorage.getItem(MASTERED_NOTEBOOK_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    const next = parsed && typeof parsed === 'object' ? parsed : {};
    next[studentKey] = Array.from(keys).slice(0, 300);
    window.localStorage.setItem(MASTERED_NOTEBOOK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors safely
  }
}

function isPracticeQuestionCorrect(
  pq: PracticeQuestion,
  attempt: PracticeAttemptState
): boolean {
  if (pq.type === 'mcq') {
    return (
      attempt.mcqPicks[pq.id] !== undefined &&
      attempt.mcqPicks[pq.id] === pq.correctOption
    );
  }
  if (pq.type === 'true_false') {
    const picks = attempt.tfPicks[pq.id] || [null, null, null, null];
    const sts = pq.statements || [];
    return sts.length > 0 && sts.every((st, i) => picks[i] === st.isTrue);
  }
  return isShortOrFillBlankCorrect(
    attempt.shortInputs[pq.id] || '',
    pq.correctAnswer || ''
  );
}

function formatQuestionTypeLabel(type: QuestionType): string {
  switch (type) {
    case 'mcq':
      return 'Trắc nghiệm';
    case 'true_false':
      return 'Đúng / Sai';
    case 'short_answer':
      return 'Trả lời ngắn';
    case 'essay':
      return 'Tự luận';
  }
}

function formatDateShort(ms: number): string {
  if (!ms || ms <= 0) return 'Vừa xong';
  return new Date(ms).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  });
}

export function WrongQuestionNotebookView({
  studentName,
  studentKey,
  submissions,
  examsById,
  loading,
  initialTopicFilter = 'all',
  onRefresh,
  onGoToExamRoom,
  onGoToProgress,
}: WrongQuestionNotebookViewProps) {
  const [topicFilter, setTopicFilter] = useState<string>(initialTopicFilter || 'all');
  const [typeFilter, setTypeFilter] = useState<'all' | QuestionType>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [hideMastered, setHideMastered] = useState(false);

  const [masteredKeys, setMasteredKeys] = useState<Set<string>>(() =>
    loadMasteredKeys(studentKey || 'default')
  );
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  const [activePracticeKey, setActivePracticeKey] = useState<string | null>(null);

  const [generatedByKey, setGeneratedByKey] = useState<
    Record<string, SimilarPracticeOutput>
  >({});
  const [loadingByKey, setLoadingByKey] = useState<Record<string, boolean>>({});
  const [errorByKey, setErrorByKey] = useState<Record<string, string | null>>({});
  const [attemptsByKey, setAttemptsByKey] = useState<
    Record<string, PracticeAttemptState>
  >({});

  useEffect(() => {
    setMasteredKeys(loadMasteredKeys(studentKey || 'default'));
  }, [studentKey]);

  useEffect(() => {
    if (initialTopicFilter) {
      setTopicFilter(initialTopicFilter);
    }
  }, [initialTopicFilter]);

  const allWrongItems = useMemo(
    () => extractWrongQuestionsFromSubmissions(submissions, examsById),
    [submissions, examsById]
  );

  const availableTopics = useMemo(() => {
    const counts = new Map<string, number>();
    allWrongItems.forEach((item) => {
      counts.set(item.topic, (counts.get(item.topic) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic, 'vi'));
  }, [allWrongItems]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allWrongItems.filter((item) => {
      if (topicFilter !== 'all' && item.topic !== topicFilter) return false;
      if (typeFilter !== 'all' && item.question.type !== typeFilter) return false;
      if (hideMastered && masteredKeys.has(item.notebookKey)) return false;
      if (q) {
        const hay = [
          item.topic,
          item.examTitle,
          item.question.prompt,
          item.latestStudentAnswerText,
          item.correctAnswerText,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allWrongItems, topicFilter, typeFilter, hideMastered, masteredKeys, searchTerm]);

  const masteredCount = useMemo(
    () => allWrongItems.filter((i) => masteredKeys.has(i.notebookKey)).length,
    [allWrongItems, masteredKeys]
  );

  const toggleMastered = (notebookKey: string) => {
    setMasteredKeys((prev) => {
      const next = new Set(prev);
      if (next.has(notebookKey)) {
        next.delete(notebookKey);
      } else {
        next.add(notebookKey);
      }
      saveMasteredKeys(studentKey || 'default', next);
      return next;
    });
  };

  const handleGenerateFiveSimilar = async (
    item: WrongQuestionNotebookItem,
    forceRegenerate = false
  ) => {
    const key = item.notebookKey;
    setActivePracticeKey(key);

    if (!forceRegenerate && generatedByKey[key]?.practiceQuestions?.length) {
      return;
    }

    setLoadingByKey((prev) => ({ ...prev, [key]: true }));
    setErrorByKey((prev) => ({ ...prev, [key]: null }));

    try {
      const data = await generateSimilarPracticeWithAi({
        topic: item.topic,
        examTitle: item.examTitle,
        question: {
          id: item.question.id,
          index: item.question.index,
          type: item.question.type,
          prompt: item.question.prompt,
          ...(item.question.options ? { options: item.question.options } : {}),
          ...(typeof item.question.correctOption === 'number'
            ? { correctOption: item.question.correctOption }
            : {}),
          ...(item.question.statements ? { statements: item.question.statements } : {}),
          ...(item.question.correctAnswer
            ? { correctAnswer: item.question.correctAnswer }
            : {}),
          ...(item.question.explanation ? { explanation: item.question.explanation } : {}),
        },
        previousStudentAnswer: item.latestStudentAnswerText,
      });

      setGeneratedByKey((prev) => ({ ...prev, [key]: data }));
      setAttemptsByKey((prev) => ({ ...prev, [key]: createEmptyAttemptState() }));
    } catch (err) {
      setErrorByKey((prev) => ({
        ...prev,
        [key]:
          err instanceof Error
            ? err.message
            : 'Không thể tạo 5 câu hỏi tương tự lúc này. Vui lòng thử lại.',
      }));
    } finally {
      setLoadingByKey((prev) => ({ ...prev, [key]: false }));
    }
  };

  const updateAttempt = (
    notebookKey: string,
    updater: (prev: PracticeAttemptState) => PracticeAttemptState
  ) => {
    setAttemptsByKey((prev) => {
      const current = prev[notebookKey] || createEmptyAttemptState();
      return {
        ...prev,
        [notebookKey]: updater(current),
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-gradient-to-br from-[#D8F3FF] via-[#E8EAFF] to-[#EAE0FF] border-2 border-white rounded-3xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-[0_14px_34px_-14px_rgba(79,70,229,0.22)]">
        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold tracking-[0.08em] text-[#6D28D9] uppercase">
            Kho câu sai &amp; Luyện tập cá nhân hoá
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
            Sổ tay câu sai {studentName ? `— ${studentName}` : ''}
          </h1>
          <p className="text-xs sm:text-sm text-[#312E81]/85 max-w-2xl leading-relaxed">
            Tự động tổng hợp những câu bạn từng làm sai hoặc chưa trọn vẹn điểm từ các lần nộp bài. Bấm{' '}
            <strong className="text-[#1E1B4B]">Luyện lại dạng bài này</strong> để AI sinh ngay 5 câu tương tự đổi số liệu và chấm điểm trực tiếp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#312E81] hover:border-[#6D28D9] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#6D28D9] ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={onGoToProgress}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-[#F5F7FF] cursor-pointer"
          >
            <span>Thống kê chuyên đề</span>
          </button>
          <button
            type="button"
            onClick={onGoToExamRoom}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Vào phòng thi</span>
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      {allWrongItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-indigo-100 rounded-2xl p-4 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
              Tổng câu cần củng cố
            </div>
            <div className="text-2xl font-extrabold text-[#1E1B4B] tabular-nums">
              {allWrongItems.length} câu
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              Còn {Math.max(0, allWrongItems.length - masteredCount)} câu chưa đánh dấu nắm vững
            </div>
          </div>

          <div className="bg-white border border-indigo-100 rounded-2xl p-4 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
              Chuyên đề xuất hiện lỗi
            </div>
            <div className="text-2xl font-extrabold text-[#1E1B4B] tabular-nums">
              {availableTopics.length} chuyên đề
            </div>
            <div className="text-xs text-slate-500 truncate">
              {availableTopics[0]
                ? `Nhiều nhất: ${availableTopics[0].topic} (${availableTopics[0].count} câu)`
                : 'Tất cả chuyên đề'}
            </div>
          </div>

          <div className="bg-white border border-indigo-100 rounded-2xl p-4 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Đã nắm vững
            </div>
            <div className="text-2xl font-extrabold text-emerald-800 tabular-nums">
              {masteredCount}/{allWrongItems.length} câu
            </div>
            <div className="text-xs text-slate-500">
              Bấm Luyện lại để chinh phục từng dạng bài
            </div>
          </div>
        </div>
      )}

      {/* Empty / Loading States */}
      {loading && allWrongItems.length === 0 ? (
        <div className="bg-white border border-indigo-100 rounded-3xl p-12 text-center space-y-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#6D28D9] mx-auto" />
          <p className="text-sm text-slate-600">Đang tổng hợp các câu sai từ lịch sử bài nộp...</p>
        </div>
      ) : allWrongItems.length === 0 ? (
        <div className="bg-white border border-indigo-100 rounded-3xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-xl font-extrabold text-[#1E1B4B]">
              Sổ tay câu sai hiện đang trống
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {submissions.length === 0
                ? 'Bạn chưa có bài nộp nào được lưu trong phiên này. Hãy hoàn thành 1 bài kiểm tra để hệ thống tự động thống kê chuyên đề và lưu các câu làm sai tại đây.'
                : 'Tuyệt vời! Toàn bộ các câu bạn đã làm trong các bài nộp gần đây đều đạt điểm tối đa.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToExamRoom}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-sm font-extrabold hover:opacity-95 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Vào phòng thi làm bài ngay</span>
          </button>
        </div>
      ) : (
        <>
          {/* Filter Bar */}
          <div className="bg-white border border-indigo-100 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm theo nội dung câu hỏi, tên đề hoặc chuyên đề..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-indigo-200 bg-[#FAFBFD] text-xs text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={topicFilter}
                  onChange={(e) => setTopicFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                >
                  <option value="all">Tất cả chuyên đề ({allWrongItems.length})</option>
                  {availableTopics.map((t) => (
                    <option key={t.topic} value={t.topic}>
                      {t.topic} ({t.count})
                    </option>
                  ))}
                </select>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'all' | QuestionType)}
                  className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                >
                  <option value="all">Mọi dạng câu</option>
                  <option value="mcq">Trắc nghiệm</option>
                  <option value="true_false">Đúng / Sai</option>
                  <option value="short_answer">Trả lời ngắn</option>
                  <option value="essay">Tự luận</option>
                </select>

                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-indigo-100 bg-[#F5F7FF] text-xs font-semibold text-[#312E81] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hideMastered}
                    onChange={(e) => setHideMastered(e.target.checked)}
                    className="rounded border-indigo-300 accent-[#4F46E5]"
                  />
                  <span>Ẩn câu đã nắm vững</span>
                </label>
              </div>
            </div>
          </div>

          {/* Wrong Questions List */}
          {filteredItems.length === 0 ? (
            <div className="bg-white border border-indigo-100 rounded-2xl p-8 text-center text-xs text-slate-500">
              Không tìm thấy câu sai nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => {
                const key = item.notebookKey;
                const isMastered = masteredKeys.has(key);
                const solutionOpen = Boolean(openSolutions[key]);
                const practiceOpen = activePracticeKey === key;
                const simData = generatedByKey[key];
                const simLoading = Boolean(loadingByKey[key]);
                const simError = errorByKey[key] || null;
                const attempt = attemptsByKey[key] || createEmptyAttemptState();
                const simQuestions = simData?.practiceQuestions || [];
                const simCorrectCount = attempt.checked
                  ? simQuestions.filter((pq) => isPracticeQuestionCorrect(pq, attempt)).length
                  : 0;

                return (
                  <article
                    key={key}
                    className={`bg-white border rounded-2xl p-5 sm:p-6 space-y-4 transition-colors ${
                      isMastered ? 'border-emerald-200 bg-emerald-50/15' : 'border-indigo-100'
                    }`}
                  >
                    {/* Metadata line — clean text hierarchy, no static pills */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-indigo-50 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-slate-600 tabular-nums">
                        <span className="font-extrabold text-[#6D28D9]">{item.topic}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-[#1E1B4B]">
                          Câu {item.question.index} ({formatQuestionTypeLabel(item.question.type)})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.examTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B91C1C]">
                          {item.mistakeCount > 1
                            ? `Sai ${item.mistakeCount} lần`
                            : 'Chưa đạt điểm tối đa'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#475569]">
                          {formatScore(item.latestScore)}/{formatScore(item.maxScore)}đ ·{' '}
                          {formatDateShort(item.latestSubmittedAtMs)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleMastered(key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                          isMastered
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white border-indigo-200 text-slate-600 hover:border-emerald-400 hover:text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isMastered ? 'Đã nắm vững' : 'Đánh dấu nắm vững'}</span>
                      </button>
                    </div>

                    {/* Question prompt + images */}
                    <div className="space-y-3">
                      <MathText
                        text={item.question.prompt}
                        className="text-sm sm:text-base text-[#1E1B4B] font-medium whitespace-pre-line leading-relaxed"
                      />

                      {item.question.imageUrls && item.question.imageUrls.length > 0 && (
                        <div className="flex flex-wrap gap-2.5">
                          {item.question.imageUrls.map((url, imgIdx) => (
                            <img
                              key={imgIdx}
                              src={url}
                              alt={`Hình minh họa câu ${item.question.index}`}
                              className="max-h-44 rounded-xl border border-indigo-100 object-contain bg-white"
                            />
                          ))}
                        </div>
                      )}

                      {item.question.type === 'mcq' && item.question.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {item.question.options.map((opt, optIdx) => {
                            const isCorrectOpt = item.question.correctOption === optIdx;
                            const isStudentPicked = item.latestStudentAnswerText.startsWith(
                              `${OPTION_LETTERS[optIdx]}.`
                            );
                            return (
                              <div
                                key={optIdx}
                                className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                                  isCorrectOpt
                                    ? 'bg-emerald-50/75 border-emerald-300 text-emerald-950 font-semibold'
                                    : isStudentPicked
                                      ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D]'
                                      : 'bg-[#FAFBFD] border-indigo-100 text-slate-600'
                                }`}
                              >
                                <span className="font-mono font-bold shrink-0">
                                  {OPTION_LETTERS[optIdx]}.
                                </span>
                                <MathText text={opt} inline />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Student Wrong Answer vs Correct Answer */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-[#FEF2F2]/75 border border-[#FECACA] space-y-1">
                        <div className="font-bold text-[#B91C1C]">Bạn đã trả lời:</div>
                        <MathText
                          text={item.latestStudentAnswerText}
                          className="text-[#7F1D1D] leading-relaxed"
                        />
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50/75 border border-emerald-200 space-y-1">
                        <div className="font-bold text-emerald-800">Đáp án chuẩn:</div>
                        <MathText
                          text={item.correctAnswerText}
                          className="text-emerald-950 font-medium leading-relaxed"
                        />
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSolutions((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-bold text-[#4338CA] hover:bg-indigo-100 cursor-pointer"
                      >
                        {solutionOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                        <span>{solutionOpen ? 'Ẩn lời giải gốc' : 'Xem lời giải gốc'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={simLoading}
                        onClick={() => {
                          if (practiceOpen && simData && !simLoading) {
                            setActivePracticeKey(null);
                          } else {
                            void handleGenerateFiveSimilar(item, false);
                          }
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-extrabold hover:opacity-95 disabled:opacity-60 cursor-pointer shadow-xs"
                      >
                        {simLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                        )}
                        <span>
                          {simLoading
                            ? 'AI đang tạo 5 câu tương tự...'
                            : practiceOpen && simData
                              ? 'Thu gọn 5 bài luyện'
                              : simData
                                ? 'Mở lại 5 bài luyện'
                                : 'Luyện lại dạng bài này'}
                        </span>
                      </button>
                    </div>

                    {/* Original Solution */}
                    {solutionOpen && (
                      <div className="p-4 rounded-xl bg-[#FAFBFD] border border-indigo-100 text-xs text-[#1E1B4B] space-y-1.5">
                        <div className="font-extrabold uppercase tracking-wider text-[#5B21B6]">
                          Lời giải / Hướng dẫn bài gốc:
                        </div>
                        {item.question.explanation ? (
                          <MathText
                            text={item.question.explanation}
                            className="whitespace-pre-line leading-relaxed"
                          />
                        ) : item.latestAiFeedback ? (
                          <MathText
                            text={item.latestAiFeedback}
                            className="whitespace-pre-line leading-relaxed"
                          />
                        ) : (
                          <p className="text-slate-500">
                            Câu hỏi này chưa có lời giải chi tiết sẵn. Bạn có thể bấm «Luyện lại dạng bài này» để AI nhắc công thức và tạo 5 bài kèm lời giải từng bước.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Interactive 5-Question AI Practice Session */}
                    {practiceOpen && (
                      <div className="mt-2 pt-4 border-t border-indigo-100 space-y-4">
                        {simLoading ? (
                          <div className="p-6 rounded-2xl bg-[#F5F7FF] border border-indigo-200 text-center space-y-2">
                            <Loader2 className="w-5 h-5 animate-spin text-[#4F46E5] mx-auto" />
                            <div className="text-sm font-bold text-[#1E1B4B]">
                              AI đang soạn 5 câu hỏi tương tự (thay đổi số liệu) cho chuyên đề {item.topic}...
                            </div>
                            <p className="text-xs text-slate-600">
                              Các câu hỏi giữ nguyên quy luật Vật lí để bạn tự tính lại và chấm điểm ngay.
                            </p>
                          </div>
                        ) : simError ? (
                          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2.5">
                            <div className="flex items-start gap-2 text-xs text-[#B91C1C]">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{simError}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleGenerateFiveSimilar(item, true)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#4F46E5] text-white text-xs font-bold cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Thử tạo lại 5 câu</span>
                            </button>
                          </div>
                        ) : simQuestions.length > 0 ? (
                          <div className="p-4 sm:p-5 rounded-2xl bg-[#F5F7FF]/70 border border-indigo-200 space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
                                  <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                                  <span>
                                    Luyện tập 5 câu tương tự · {simData.focusTopic}
                                  </span>
                                </div>
                                {simData.formulaReminder && (
                                  <div className="text-xs text-[#1E1B4B] bg-white border border-indigo-100 rounded-xl px-3 py-2">
                                    <span className="font-bold text-[#4338CA]">Ghi nhớ công thức: </span>
                                    <MathText text={simData.formulaReminder} inline />
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => void handleGenerateFiveSimilar(item, true)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-indigo-50 cursor-pointer shrink-0"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>Tạo 5 câu mới khác số liệu</span>
                              </button>
                            </div>

                            {attempt.checked && (
                              <div
                                className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                                  simCorrectCount === simQuestions.length
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                    : 'bg-white border-indigo-200 text-[#1E1B4B]'
                                }`}
                              >
                                <div className="space-y-0.5">
                                  <div className="text-sm font-extrabold tabular-nums">
                                    Kết quả tự luyện: {simCorrectCount}/{simQuestions.length} câu đúng (
                                    {Math.round((simCorrectCount / simQuestions.length) * 100)}%)
                                  </div>
                                  <p className="text-xs text-slate-600">
                                    {simCorrectCount === simQuestions.length
                                      ? 'Xuất sắc! Bạn đã nắm chắc dạng bài này. Bạn có thể đánh dấu «Đã nắm vững».'
                                      : 'Xem lời giải chi tiết dưới mỗi câu rồi bấm Làm lại hoặc đổi bộ số liệu mới.'}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {simCorrectCount >= 4 && !isMastered && (
                                    <button
                                      type="button"
                                      onClick={() => toggleMastered(key)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Đánh dấu đã nắm vững</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAttemptsByKey((prev) => ({
                                        ...prev,
                                        [key]: createEmptyAttemptState(),
                                      }))
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-bold text-[#1E1B4B] hover:bg-[#F5F7FF] cursor-pointer"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Làm lại 5 câu này</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* 5 Practice Questions */}
                            <div className="space-y-3">
                              {simQuestions.map((pq, pqIdx) => {
                                const right = attempt.checked
                                  ? isPracticeQuestionCorrect(pq, attempt)
                                  : false;
                                return (
                                  <div
                                    key={pq.id}
                                    className={`bg-white border rounded-xl p-4 space-y-3 ${
                                      attempt.checked
                                        ? right
                                          ? 'border-emerald-300'
                                          : 'border-[#FCA5A5]'
                                        : 'border-indigo-100'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                      <span className="font-extrabold text-[#4338CA] tabular-nums">
                                        Bài luyện {pqIdx + 1}/5 · {formatQuestionTypeLabel(pq.type)}
                                      </span>
                                      {attempt.checked && (
                                        <span
                                          className={`inline-flex items-center gap-1 font-bold ${
                                            right ? 'text-emerald-700' : 'text-[#B91C1C]'
                                          }`}
                                        >
                                          {right ? (
                                            <>
                                              <CheckCircle2 className="w-3.5 h-3.5" />
                                              <span>Chính xác</span>
                                            </>
                                          ) : (
                                            <>
                                              <XCircle className="w-3.5 h-3.5" />
                                              <span>Chưa đúng</span>
                                            </>
                                          )}
                                        </span>
                                      )}
                                    </div>

                                    <MathText
                                      text={pq.prompt}
                                      className="text-sm text-[#1E1B4B] font-medium whitespace-pre-line leading-relaxed"
                                    />

                                    {pq.type === 'mcq' && pq.options && (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {pq.options.map((opt, optIdx) => {
                                          const picked = attempt.mcqPicks[pq.id] === optIdx;
                                          const isKey = pq.correctOption === optIdx;
                                          let cls =
                                            'border-indigo-200 bg-white text-[#1E1B4B] hover:border-[#4F46E5]';
                                          if (attempt.checked) {
                                            if (isKey) {
                                              cls =
                                                'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                                            } else if (picked && !isKey) {
                                              cls =
                                                'border-[#DC2626] bg-[#FEF2F2] text-[#7F1D1D]';
                                            } else {
                                              cls =
                                                'border-slate-200 bg-slate-50 text-slate-500';
                                            }
                                          } else if (picked) {
                                            cls =
                                              'border-[#4F46E5] bg-[#EEF2FF] text-[#1E1B4B] font-semibold ring-1 ring-[#6D28D9]/30';
                                          }
                                          return (
                                            <button
                                              key={optIdx}
                                              type="button"
                                              disabled={attempt.checked}
                                              onClick={() =>
                                                updateAttempt(key, (prev) => ({
                                                  ...prev,
                                                  mcqPicks: { ...prev.mcqPicks, [pq.id]: optIdx },
                                                }))
                                              }
                                              className={`text-left p-2.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2 transition-colors ${
                                                attempt.checked ? 'cursor-default' : 'cursor-pointer'
                                              } ${cls}`}
                                            >
                                              <span className="font-mono font-bold shrink-0">
                                                {OPTION_LETTERS[optIdx]}.
                                              </span>
                                              <MathText text={opt} inline />
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}

                                    {pq.type === 'true_false' && pq.statements && (
                                      <div className="space-y-2">
                                        {pq.statements.map((st, sIdx) => {
                                          const picks =
                                            attempt.tfPicks[pq.id] || [null, null, null, null];
                                          const picked = picks[sIdx];
                                          const stRight = attempt.checked && picked === st.isTrue;
                                          return (
                                            <div
                                              key={sIdx}
                                              className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                                                attempt.checked
                                                  ? stRight
                                                    ? 'border-emerald-300 bg-emerald-50/75'
                                                    : 'border-[#FECACA] bg-[#FEF2F2]'
                                                  : 'border-indigo-100 bg-[#FAFBFD]'
                                              }`}
                                            >
                                              <div className="flex items-start gap-2 text-[#1E1B4B]">
                                                <span className="font-mono font-bold shrink-0">
                                                  {TF_LETTERS[sIdx]})
                                                </span>
                                                <MathText text={st.text} inline />
                                              </div>
                                              <div className="flex items-center gap-1.5 shrink-0">
                                                {[true, false].map((val) => {
                                                  const active = picked === val;
                                                  return (
                                                    <button
                                                      key={String(val)}
                                                      type="button"
                                                      disabled={attempt.checked}
                                                      onClick={() =>
                                                        updateAttempt(key, (prev) => {
                                                          const cur = [
                                                            ...(prev.tfPicks[pq.id] || [
                                                              null,
                                                              null,
                                                              null,
                                                              null,
                                                            ]),
                                                          ];
                                                          cur[sIdx] = val;
                                                          return {
                                                            ...prev,
                                                            tfPicks: {
                                                              ...prev.tfPicks,
                                                              [pq.id]: cur,
                                                            },
                                                          };
                                                        })
                                                      }
                                                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${
                                                        attempt.checked
                                                          ? 'cursor-default'
                                                          : 'cursor-pointer'
                                                      } ${
                                                        active
                                                          ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                                                          : 'bg-white text-slate-700 border-indigo-200 hover:border-[#4F46E5]'
                                                      }`}
                                                    >
                                                      {val ? 'Đúng' : 'Sai'}
                                                    </button>
                                                  );
                                                })}
                                                {attempt.checked && (
                                                  <span className="text-[11px] font-bold text-emerald-700 ml-1">
                                                    Đáp án: {st.isTrue ? 'Đúng' : 'Sai'}
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}

                                    {pq.type === 'short_answer' && (
                                      <div className="flex flex-wrap items-center gap-3">
                                        <input
                                          type="text"
                                          disabled={attempt.checked}
                                          value={attempt.shortInputs[pq.id] || ''}
                                          onChange={(e) =>
                                            updateAttempt(key, (prev) => ({
                                              ...prev,
                                              shortInputs: {
                                                ...prev.shortInputs,
                                                [pq.id]: e.target.value,
                                              },
                                            }))
                                          }
                                          placeholder="Nhập đáp số của bạn..."
                                          maxLength={60}
                                          className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-white font-mono text-sm font-bold text-[#1E1B4B] w-64 focus:outline-none focus:border-[#4F46E5]"
                                        />
                                        {attempt.checked && pq.correctAnswer && (
                                          <span className="text-xs font-bold text-emerald-700">
                                            Đáp án chuẩn:{' '}
                                            <span className="font-mono px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                                              {pq.correctAnswer}
                                            </span>
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    {attempt.checked && pq.explanation && (
                                      <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-[#1E1B4B] space-y-1">
                                        <div className="font-extrabold uppercase tracking-wider text-emerald-800">
                                          Lời giải chi tiết:
                                        </div>
                                        <MathText
                                          text={pq.explanation}
                                          className="whitespace-pre-line leading-relaxed"
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {!attempt.checked && (
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateAttempt(key, (prev) => ({
                                      ...prev,
                                      checked: true,
                                    }))
                                  }
                                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-xs sm:text-sm font-extrabold hover:opacity-95 cursor-pointer shadow-xs"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>Nộp &amp; Chấm điểm ngay</span>
                                </button>
                              </div>
                            )}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
