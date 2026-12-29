import {
  CheckCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  MessageSquareHeart,
  Send,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatShortVietnameseTime,
  getCreatedAtMs,
  markAllExamFeedbacksRead,
  markExamFeedbackRead,
  markMessagesReadByTeacher,
  sendDirectMessage,
} from '../services/feedbackChatService';
import { isRemoteHttpUrl } from '../services/driveUploadService';
import type {
  DirectChatMessage,
  Exam,
  ExamFeedback,
  ExamQuestion,
  Submission,
} from '../types';
import { DIFFICULTY_OPTIONS } from './ExamFeedbackCard';
import { MathText } from './MathText';

interface TeacherFeedbackMessagesViewProps {
  teacherId: string;
  teacherName: string;
  feedbacks: ExamFeedback[];
  messages: DirectChatMessage[];
  submissions?: Submission[];
  exams?: Exam[];
  onOpenSubmission?: (submissionId: string) => void;
}

interface ThreadSummary {
  threadId: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  studentCode?: string;
  className: string;
  classJoinCode?: string;
  lastMessage: DirectChatMessage;
  unreadCount: number;
  messages: DirectChatMessage[];
}

export function TeacherFeedbackMessagesView({
  teacherId,
  teacherName,
  feedbacks,
  messages,
  submissions = [],
  exams = [],
  onOpenSubmission,
}: TeacherFeedbackMessagesViewProps) {
  const [subTab, setSubTab] = useState<'feedback' | 'chat'>('feedback');
  const [selectedExamFilter, setSelectedExamFilter] = useState<string>('all');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [expandedContextIds, setExpandedContextIds] = useState<Set<string>>(() => new Set());
  const [zoomImgUrl, setZoomImgUrl] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const toggleExpandContext = (msgId: string) => {
    setExpandedContextIds((prev) => {
      const next = new Set(prev);
      if (next.has(msgId)) next.delete(msgId);
      else next.add(msgId);
      return next;
    });
  };

  const resolveMessageContext = (m: DirectChatMessage) => {
    const hasAnyContext = Boolean(
      m.examId ||
        m.examTitle ||
        m.questionIndex ||
        m.questionSnippet ||
        m.questionPrompt ||
        m.questionImageUrl ||
        m.studentAnswer ||
        m.correctAnswer ||
        m.workImageUrl
    );
    if (!hasAnyContext) return null;

    const matchedExam =
      (m.examId ? exams.find((ex) => ex.id === m.examId) : undefined) ||
      (m.examTitle ? exams.find((ex) => ex.title === m.examTitle) : undefined);

    const matchedQuestion: ExamQuestion | undefined = matchedExam
      ? matchedExam.questions.find(
          (q) =>
            (m.questionId && q.id === m.questionId) ||
            (typeof m.questionIndex === 'number' && q.index === m.questionIndex)
        )
      : undefined;

    const targetName = (m.studentName || '').trim().toLowerCase();
    const targetCode = (m.studentCode || '').trim().toUpperCase();
    const matchedSubmission =
      (m.submissionId ? submissions.find((s) => s.id === m.submissionId) : undefined) ||
      (matchedExam || m.examId
        ? submissions.find((s) => {
            if (m.examId && s.examId !== m.examId) return false;
            if (!m.examId && matchedExam && s.examId !== matchedExam.id) return false;
            if (targetCode && (s.studentCode || '').trim().toUpperCase() === targetCode) return true;
            return Boolean(targetName && (s.studentName || '').trim().toLowerCase() === targetName);
          })
        : undefined);

    const matchedSubAnswer = matchedSubmission
      ? matchedSubmission.answers?.find(
          (a) =>
            (m.questionId && a.questionId === m.questionId) ||
            (matchedQuestion && a.questionId === matchedQuestion.id)
        )
      : undefined;

    const promptText =
      m.questionPrompt?.trim() ||
      matchedQuestion?.prompt?.trim() ||
      m.questionSnippet?.trim() ||
      '';

    const questionImg =
      m.questionImageUrl?.trim() ||
      matchedQuestion?.imageUrls?.find((u) => typeof u === 'string' && u.trim().length > 0) ||
      '';

    const workImg =
      m.workImageUrl?.trim() ||
      matchedSubAnswer?.imageUrls?.find((u) => typeof u === 'string' && u.trim().length > 0) ||
      matchedSubAnswer?.imageDataUrl ||
      (matchedQuestion?.type === 'essay'
        ? matchedSubmission?.submissionImageUrls?.find(
            (u) => typeof u === 'string' && u.trim().length > 0
          )
        : '') ||
      '';

    let studentAnswerText = m.studentAnswer?.trim() || '';
    if (!studentAnswerText && matchedSubAnswer && matchedQuestion) {
      if (
        matchedQuestion.type === 'mcq' &&
        typeof matchedSubAnswer.selectedOption === 'number' &&
        matchedSubAnswer.selectedOption >= 0
      ) {
        const l = 'ABCD'[matchedSubAnswer.selectedOption] ?? String(matchedSubAnswer.selectedOption + 1);
        const opt = matchedQuestion.options?.[matchedSubAnswer.selectedOption]?.trim() || '';
        studentAnswerText = opt ? `${l}. ${opt}` : l;
      } else if (matchedQuestion.type === 'true_false' && matchedQuestion.statements?.length) {
        studentAnswerText = matchedQuestion.statements
          .map((st, si) => {
            const label = 'abcdefgh'[si] || String(si + 1);
            const v = matchedSubAnswer.statementAnswers?.[si];
            return `${label}) ${v === true ? 'Đúng' : v === false ? 'Sai' : '—'}`;
          })
          .join(' · ');
      } else if (matchedSubAnswer.textAnswer?.trim()) {
        studentAnswerText = matchedSubAnswer.textAnswer.trim();
      }
    }

    let correctAnswerText = m.correctAnswer?.trim() || '';
    if (!correctAnswerText && matchedQuestion) {
      if (
        matchedQuestion.type === 'mcq' &&
        typeof matchedQuestion.correctOption === 'number' &&
        matchedQuestion.correctOption >= 0
      ) {
        const l = 'ABCD'[matchedQuestion.correctOption] ?? String(matchedQuestion.correctOption + 1);
        const opt = matchedQuestion.options?.[matchedQuestion.correctOption]?.trim() || '';
        correctAnswerText = opt ? `${l}. ${opt}` : l;
      } else if (matchedQuestion.type === 'true_false' && matchedQuestion.statements?.length) {
        correctAnswerText = matchedQuestion.statements
          .map((st, si) => {
            const label = 'abcdefgh'[si] || String(si + 1);
            return `${label}) ${st.isTrue ? 'Đúng' : 'Sai'}`;
          })
          .join(' · ');
      } else if (matchedQuestion.correctAnswer?.trim()) {
        correctAnswerText = matchedQuestion.correctAnswer.trim();
      }
    }

    return {
      examTitle: m.examTitle || matchedExam?.title || '',
      questionIndex: m.questionIndex ?? matchedQuestion?.index,
      promptText,
      questionImg,
      workImg,
      studentAnswerText,
      correctAnswerText,
      submissionId: matchedSubmission?.id || m.submissionId || '',
      askReason: m.askReason || '',
    };
  };

  const unreadFeedbackCount = useMemo(
    () => feedbacks.filter((f) => !f.readByTeacher).length,
    [feedbacks]
  );

  const threads = useMemo<ThreadSummary[]>(() => {
    const map = new Map<string, DirectChatMessage[]>();
    messages.forEach((m) => {
      const list = map.get(m.threadId) || [];
      list.push(m);
      map.set(m.threadId, list);
    });

    const summaries: ThreadSummary[] = [];
    map.forEach((list, threadId) => {
      const sorted = [...list].sort(
        (a, b) => getCreatedAtMs(a.createdAt) - getCreatedAtMs(b.createdAt)
      );
      const last = sorted[sorted.length - 1];
      const unreadCount = sorted.filter(
        (m) => m.senderRole === 'student' && !m.readByTeacher
      ).length;
      const firstStudent = sorted.find((m) => m.senderRole === 'student') || last;
      summaries.push({
        threadId,
        studentId: firstStudent.studentId,
        studentUid: firstStudent.studentUid,
        studentName: firstStudent.studentName,
        studentCode: firstStudent.studentCode,
        className: firstStudent.className,
        classJoinCode: firstStudent.classJoinCode,
        lastMessage: last,
        unreadCount,
        messages: sorted,
      });
    });

    return summaries.sort((a, b) => {
      if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
      if (b.unreadCount > 0 && a.unreadCount === 0) return 1;
      return getCreatedAtMs(b.lastMessage.createdAt) - getCreatedAtMs(a.lastMessage.createdAt);
    });
  }, [messages]);

  const unreadMessageCount = useMemo(
    () => threads.reduce((sum, t) => sum + t.unreadCount, 0),
    [threads]
  );

  useEffect(() => {
    if (!selectedThreadId && threads.length > 0) {
      setSelectedThreadId(threads[0].threadId);
    }
  }, [threads, selectedThreadId]);

  const activeThread = useMemo(
    () => threads.find((t) => t.threadId === selectedThreadId) || null,
    [threads, selectedThreadId]
  );

  useEffect(() => {
    if (subTab === 'chat' && activeThread && activeThread.unreadCount > 0) {
      void markMessagesReadByTeacher(activeThread.messages);
    }
  }, [subTab, activeThread]);

  useEffect(() => {
    if (subTab === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [subTab, activeThread?.messages.length]);

  const examStats = useMemo(() => {
    const map = new Map<
      string,
      {
        examId: string;
        examTitle: string;
        total: number;
        ratingSum: number;
        counts: Record<'easy' | 'medium' | 'hard' | 'very_hard', number>;
      }
    >();
    feedbacks.forEach((f) => {
      const existing = map.get(f.examId) || {
        examId: f.examId,
        examTitle: f.examTitle,
        total: 0,
        ratingSum: 0,
        counts: { easy: 0, medium: 0, hard: 0, very_hard: 0 },
      };
      existing.total += 1;
      existing.ratingSum += Number(f.rating || 0);
      existing.counts[f.difficulty] = (existing.counts[f.difficulty] || 0) + 1;
      map.set(f.examId, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [feedbacks]);

  const filteredFeedbacks = useMemo(() => {
    if (selectedExamFilter === 'all') return feedbacks;
    return feedbacks.filter((f) => f.examId === selectedExamFilter);
  }, [feedbacks, selectedExamFilter]);

  const handleSendReply = async () => {
    if (!activeThread || !replyDraft.trim() || sendingReply) return;
    setReplyError(null);
    setSendingReply(true);
    try {
      await sendDirectMessage({
        teacherId,
        studentId: activeThread.studentId,
        studentUid: activeThread.studentUid,
        studentName: activeThread.studentName,
        studentCode: activeThread.studentCode,
        className: activeThread.className,
        classJoinCode: activeThread.classJoinCode,
        senderRole: 'teacher',
        senderName: teacherName || 'Giáo viên',
        content: replyDraft.trim(),
      });
      setReplyDraft('');
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Không gửi được phản hồi lúc này.');
    } finally {
      setSendingReply(false);
    }
  };

  const diffMeta = (id: ExamFeedback['difficulty']) =>
    DIFFICULTY_OPTIONS.find((d) => d.id === id) || DIFFICULTY_OPTIONS[1];

  const extractSubmissionDriveUrls = (sub?: Submission | null): string[] => {
    if (!sub) return [];
    const top = Array.isArray(sub.submissionImageUrls) ? sub.submissionImageUrls : [];
    const nested = Array.isArray(sub.answers)
      ? sub.answers.flatMap((a) => (Array.isArray(a.imageUrls) ? a.imageUrls : []))
      : [];
    return Array.from(
      new Set([...top, ...nested].filter((u) => isRemoteHttpUrl(u)))
    );
  };

  const getFeedbackDriveUrls = (fb: ExamFeedback): string[] => {
    if (fb.submissionId) {
      const exact = submissions.find((s) => s.id === fb.submissionId);
      const urls = extractSubmissionDriveUrls(exact);
      if (urls.length > 0) return urls;
    }
    const targetName = (fb.studentName || '').trim().toLowerCase();
    const targetCode = (fb.studentCode || '').trim().toUpperCase();
    const matched = submissions.find((s) => {
      if (s.examId !== fb.examId) return false;
      if (targetCode && (s.studentCode || '').trim().toUpperCase() === targetCode) return true;
      return targetName && (s.studentName || '').trim().toLowerCase() === targetName;
    });
    return extractSubmissionDriveUrls(matched);
  };

  const activeThreadDriveUrls = useMemo(() => {
    if (!activeThread) return [];
    const targetName = (activeThread.studentName || '').trim().toLowerCase();
    const targetCode = (activeThread.studentCode || '').trim().toUpperCase();
    const examIds = new Set(
      activeThread.messages.map((m) => m.examId).filter(Boolean) as string[]
    );
    const matching = submissions.filter((s) => {
      const studentMatches =
        (targetCode && (s.studentCode || '').trim().toUpperCase() === targetCode) ||
        (targetName && (s.studentName || '').trim().toLowerCase() === targetName);
      if (!studentMatches) return false;
      if (examIds.size > 0 && !examIds.has(s.examId)) return false;
      return extractSubmissionDriveUrls(s).length > 0;
    });
    if (matching.length > 0) {
      return extractSubmissionDriveUrls(matching[0]);
    }
    const anyWithDrive = submissions.find((s) => {
      const studentMatches =
        (targetCode && (s.studentCode || '').trim().toUpperCase() === targetCode) ||
        (targetName && (s.studentName || '').trim().toLowerCase() === targetName);
      return studentMatches && extractSubmissionDriveUrls(s).length > 0;
    });
    return extractSubmissionDriveUrls(anyWithDrive);
  }, [activeThread, submissions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E1B4B]">
            Phản hồi đề &amp; Tin nhắn HS
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Theo dõi mức độ khó học sinh cảm nhận sau khi thi và trả lời tin nhắn 1-1 nhanh chóng.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('feedback')}
            className={`relative inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all ${
              subTab === 'feedback'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-xs'
                : 'bg-white border border-indigo-200 text-[#4338CA] hover:bg-indigo-50'
            }`}
          >
            <MessageSquareHeart className="w-4 h-4" />
            <span>Phản hồi đề ({feedbacks.length})</span>
            {unreadFeedbackCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none">
                {unreadFeedbackCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('chat')}
            className={`relative inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all ${
              subTab === 'chat'
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-xs'
                : 'bg-white border border-indigo-200 text-[#4338CA] hover:bg-indigo-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Hộp thư HS ({threads.length})</span>
            {unreadMessageCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none">
                {unreadMessageCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {subTab === 'feedback' ? (
        <div className="space-y-5">
          {/* Difficulty Stats per Exam */}
          {examStats.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {examStats.map((st) => {
                const avg = st.total > 0 ? st.ratingSum / st.total : 0;
                const active = selectedExamFilter === st.examId;
                return (
                  <button
                    key={st.examId}
                    type="button"
                    onClick={() =>
                      setSelectedExamFilter((prev) =>
                        prev === st.examId ? 'all' : st.examId
                      )
                    }
                    className={`text-left p-4 rounded-2xl border bg-white space-y-3 cursor-pointer transition-all ${
                      active
                        ? 'border-[#4F46E5] ring-2 ring-indigo-100 shadow-sm'
                        : 'border-indigo-100 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[#1E1B4B] truncate">
                          {st.examTitle}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {st.total} lượt đánh giá
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-extrabold text-[#B45309] shrink-0 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{avg.toFixed(1)}</span>
                      </div>
                    </div>

                    {/* Stacked difficulty bar */}
                    <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100">
                      {(['easy', 'medium', 'hard', 'very_hard'] as const).map((k) => {
                        const pct = st.total > 0 ? (st.counts[k] / st.total) * 100 : 0;
                        if (pct <= 0) return null;
                        const color =
                          k === 'easy'
                            ? 'bg-emerald-500'
                            : k === 'medium'
                              ? 'bg-sky-500'
                              : k === 'hard'
                                ? 'bg-amber-500'
                                : 'bg-rose-500';
                        return <div key={k} className={color} style={{ width: `${pct}%` }} />;
                      })}
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-[11px] font-bold text-[#475569] tabular-nums">
                      {DIFFICULTY_OPTIONS.map((d) => {
                        const pct = st.total > 0 ? Math.round((st.counts[d.id] / st.total) * 100) : 0;
                        return (
                          <div key={d.id} className="truncate">
                            {d.emoji} {pct}%
                          </div>
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </section>
          )}

          {/* Feedback List */}
          <section className="bg-white border border-indigo-100 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-[#1E1B4B]">
                  Cảm nhận học sinh
                </h2>
                {selectedExamFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedExamFilter('all')}
                    className="text-xs font-bold text-[#4F46E5] hover:underline cursor-pointer"
                  >
                    (Xem tất cả đề)
                  </button>
                )}
              </div>
              {unreadFeedbackCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllExamFeedbacksRead(feedbacks)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-xs font-bold text-[#4338CA] cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Đánh dấu đã đọc hết</span>
                </button>
              )}
            </div>

            {filteredFeedbacks.length === 0 ? (
              <div className="py-12 text-center space-y-1.5 text-slate-500">
                <MessageSquareHeart className="w-9 h-9 mx-auto text-indigo-200" />
                <div className="text-sm font-bold text-[#1E1B4B]">Chưa có đánh giá đề thi nào</div>
                <p className="text-xs">
                  Khi học sinh nộp bài và gửi cảm nhận, tỷ lệ độ khó và lời nhắn sẽ xuất hiện ngay tại đây.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredFeedbacks.map((fb) => {
                  const meta = diffMeta(fb.difficulty);
                  const fbDriveUrls = getFeedbackDriveUrls(fb);
                  return (
                    <div
                      key={fb.id}
                      onClick={() => {
                        if (!fb.readByTeacher) void markExamFeedbackRead(fb.id);
                      }}
                      className={`p-3.5 rounded-xl border space-y-2 transition-colors ${
                        fb.readByTeacher
                          ? 'bg-[#FAFBFD] border-indigo-100'
                          : 'bg-indigo-50/60 border-indigo-300 cursor-pointer'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {!fb.readByTeacher && (
                              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                            )}
                            <span className="text-sm font-extrabold text-[#1E1B4B]">
                              {fb.studentName}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              {fb.className || 'Tự do'}
                            </span>
                            <span className="text-xs font-bold text-[#4F46E5] tabular-nums">
                              {Number(fb.score || 0).toFixed(2)} đ
                            </span>
                          </div>
                          <div className="text-xs text-[#475569] truncate">
                            Đề: <strong>{fb.examTitle}</strong>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {fbDriveUrls.map((dUrl, dIdx) => (
                            <a
                              key={dUrl}
                              href={dUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                              title="Mở ảnh vở gốc lưu trên Google Drive để đối chiếu"
                            >
                              <span>
                                {fbDriveUrls.length > 1
                                  ? `🖼️ Xem ảnh gốc ${dIdx + 1}`
                                  : '🖼️ Xem ảnh vở gốc'}
                              </span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                          <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold">
                            {meta.emoji} {meta.label}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#B45309] tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {fb.rating}/5
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatShortVietnameseTime(fb.createdAt)}
                          </span>
                        </div>
                      </div>

                      {fb.message && (
                        <p className="text-xs sm:text-sm text-[#334155] bg-white rounded-xl border border-indigo-100/80 px-3 py-2 leading-relaxed">
                          “{fb.message}”
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* 1-1 Student Chat Inbox */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px]">
          <aside className="lg:col-span-4 bg-white border border-indigo-100 rounded-2xl p-3 space-y-2 max-h-[600px] overflow-y-auto">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#5B21B6] px-2 py-1">
              Danh sách hội thoại ({threads.length})
            </div>
            {threads.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Chưa có tin nhắn nào từ học sinh.
              </div>
            ) : (
              threads.map((t) => {
                const active = t.threadId === activeThread?.threadId;
                return (
                  <button
                    key={t.threadId}
                    type="button"
                    onClick={() => setSelectedThreadId(t.threadId)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                      active
                        ? 'bg-indigo-50 border-indigo-300'
                        : 'bg-white border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#1E1B4B] truncate">
                        {t.studentName}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {t.unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none">
                            {t.unreadCount}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400">
                          {formatShortVietnameseTime(t.lastMessage.createdAt)}
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px] font-semibold text-[#5B21B6]">
                      {t.className || 'Tự do'}
                      {t.studentCode ? ` · ${t.studentCode}` : ''}
                    </div>
                    {(t.lastMessage.questionIndex || t.lastMessage.askReason) && (
                      <div className="flex flex-wrap items-center gap-1">
                        {t.lastMessage.questionIndex && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-[#4338CA]">
                            Câu {t.lastMessage.questionIndex}
                          </span>
                        )}
                        {t.lastMessage.askReason && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800">
                            {t.lastMessage.askReason}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-xs text-slate-500 truncate">
                      {t.lastMessage.senderRole === 'teacher' ? 'Bạn: ' : ''}
                      {t.lastMessage.content}
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          <section className="lg:col-span-8 bg-white border border-indigo-100 rounded-2xl flex flex-col overflow-hidden h-[580px]">
            {!activeThread ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-1.5">
                <MessageSquare className="w-9 h-9 text-indigo-200" />
                <div className="text-sm font-bold text-[#1E1B4B]">Chọn một học sinh để trả lời</div>
              </div>
            ) : (
              <>
                <div className="px-4 py-3 bg-[#F5F7FF] border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-[#1E1B4B]">
                      {activeThread.studentName}
                    </div>
                    <div className="text-xs text-[#475569]">
                      Lớp {activeThread.className || 'Tự do'}
                      {activeThread.studentCode ? ` · Mã HS: ${activeThread.studentCode}` : ''}
                    </div>
                  </div>
                  {activeThreadDriveUrls.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeThreadDriveUrls.map((dUrl, dIdx) => (
                        <a
                          key={dUrl}
                          href={dUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                          title="Mở ảnh vở gốc của học sinh lưu trên Google Drive"
                        >
                          <span>
                            {activeThreadDriveUrls.length > 1
                              ? `🖼️ Ảnh vở gốc ${dIdx + 1}`
                              : '🖼️ Xem ảnh vở gốc'}
                          </span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
                  {activeThread.messages.map((m) => {
                    const isTeacher = m.senderRole === 'teacher';
                    const ctx = !isTeacher ? resolveMessageContext(m) : null;
                    const isExpanded = expandedContextIds.has(m.id);
                    const hasExpandableDetail = Boolean(
                      ctx && (ctx.promptText.length > 140 || ctx.questionImg || ctx.workImg)
                    );
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          isTeacher ? 'items-end' : 'items-start'
                        } gap-1.5`}
                      >
                        {/* Question Context Card shown directly above student's message bubble */}
                        {ctx && (
                          <div className="w-full max-w-[92%] rounded-2xl border border-indigo-200 bg-[#F5F7FF] p-3 space-y-2 shadow-2xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#4F46E5] text-white text-[10.5px] font-bold">
                                  {ctx.questionIndex ? `Câu ${ctx.questionIndex}` : 'Ngữ cảnh đề'}
                                  {ctx.examTitle ? ` · ${ctx.examTitle}` : ''}
                                </span>
                                {ctx.askReason && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-100 border border-amber-200 text-amber-900 text-[10.5px] font-bold">
                                    {ctx.askReason}
                                  </span>
                                )}
                              </div>
                              {ctx.submissionId && onOpenSubmission && (
                                <button
                                  type="button"
                                  onClick={() => onOpenSubmission(ctx.submissionId)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50 text-[11px] font-bold text-[#4338CA] cursor-pointer shrink-0 transition-colors"
                                >
                                  <FileText className="w-3 h-3" />
                                  <span>Mở bài nộp của HS</span>
                                </button>
                              )}
                            </div>

                            {ctx.promptText && (
                              <div className="rounded-xl bg-white border border-indigo-100 px-3 py-2 space-y-1.5">
                                <div
                                  className={`text-xs text-[#1E1B4B] leading-relaxed whitespace-pre-line ${
                                    isExpanded ? '' : 'line-clamp-2'
                                  }`}
                                >
                                  <MathText text={ctx.promptText} inline />
                                </div>
                                {isExpanded && ctx.questionImg && (
                                  <div className="pt-1">
                                    <img
                                      src={ctx.questionImg}
                                      alt={`Hình câu ${ctx.questionIndex || ''}`}
                                      onClick={() => setZoomImgUrl(ctx.questionImg)}
                                      className="max-h-48 rounded-lg border border-indigo-100 bg-white object-contain cursor-zoom-in"
                                    />
                                  </div>
                                )}
                                {hasExpandableDetail && (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpandContext(m.id)}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4F46E5] hover:underline cursor-pointer"
                                  >
                                    {isExpanded ? (
                                      <>
                                        <ChevronUp className="w-3.5 h-3.5" />
                                        <span>Thu gọn</span>
                                      </>
                                    ) : (
                                      <>
                                        <ChevronDown className="w-3.5 h-3.5" />
                                        <span>
                                          {ctx.questionImg
                                            ? 'Xem đầy đủ & ảnh đề'
                                            : 'Xem đầy đủ đề bài'}
                                        </span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            )}

                            {/* If no prompt text but question image exists, allow direct preview */}
                            {!ctx.promptText && ctx.questionImg && (
                              <button
                                type="button"
                                onClick={() => setZoomImgUrl(ctx.questionImg)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-indigo-200 text-[11px] font-bold text-[#4338CA] hover:bg-indigo-50 cursor-pointer"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                <span>Xem ảnh câu hỏi</span>
                              </button>
                            )}

                            {/* Student Answer vs. Correct Answer (teacher-only comparison) */}
                            {(ctx.studentAnswerText || ctx.correctAnswerText) && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11.5px]">
                                <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5">
                                  <span className="font-bold text-slate-500">HS chọn/làm: </span>
                                  <span className="font-semibold text-[#1E1B4B] break-words">
                                    {ctx.studentAnswerText ? (
                                      <MathText text={ctx.studentAnswerText} inline />
                                    ) : (
                                      '—'
                                    )}
                                  </span>
                                </div>
                                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5">
                                  <span className="font-bold text-emerald-700">Đáp án đúng: </span>
                                  <span className="font-semibold text-emerald-900 break-words">
                                    {ctx.correctAnswerText ? (
                                      <MathText text={ctx.correctAnswerText} inline />
                                    ) : (
                                      'Chưa có đáp án mẫu'
                                    )}
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Essay Work Photo */}
                            {ctx.workImg && (
                              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => setZoomImgUrl(ctx.workImg)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                                >
                                  <ImageIcon className="w-3.5 h-3.5" />
                                  <span>Xem ảnh bài làm tự luận</span>
                                </button>
                                {isRemoteHttpUrl(ctx.workImg) && (
                                  <a
                                    href={ctx.workImg}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4F46E5] hover:underline"
                                  >
                                    <span>Mở tab mới</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 space-y-1 shadow-2xs ${
                            isTeacher
                              ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white rounded-br-md'
                              : 'bg-white border border-indigo-100 text-[#1E1B4B] rounded-bl-md'
                          }`}
                        >
                          {isTeacher && (m.examTitle || m.questionIndex) && (
                            <div className="text-[10px] px-2 py-0.5 rounded-md inline-block font-semibold bg-white/15 text-indigo-50">
                              {m.questionIndex ? `Câu ${m.questionIndex}` : ''}
                              {m.questionIndex && m.examTitle ? ' · ' : ''}
                              {m.examTitle || ''}
                            </div>
                          )}
                          <div className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                            {m.content}
                          </div>
                          <div
                            className={`text-[10px] ${
                              isTeacher ? 'text-indigo-100 text-right' : 'text-slate-400'
                            }`}
                          >
                            {formatShortVietnameseTime(m.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatBottomRef} />
                </div>

                {replyError && (
                  <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs font-semibold text-rose-700">
                    {replyError}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendReply();
                  }}
                  className="p-3 border-t border-indigo-100 bg-white flex items-end gap-2"
                >
                  <textarea
                    rows={1}
                    maxLength={2000}
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendReply();
                      }
                    }}
                    placeholder={`Trả lời ${activeThread.studentName}...`}
                    className="flex-1 max-h-28 px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-[#FAFBFD] text-xs sm:text-sm text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5] focus:bg-white resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !replyDraft.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {sendingReply ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Gửi</span>
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}

      {zoomImgUrl && (
        <div
          onClick={() => setZoomImgUrl(null)}
          className="fixed inset-0 z-50 bg-[#1E1B4B]/80 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            type="button"
            onClick={() => setZoomImgUrl(null)}
            aria-label="Đóng ảnh"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/90 text-[#1E1B4B] hover:bg-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomImgUrl}
            alt="Ảnh phóng to"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-xl bg-white object-contain shadow-2xl cursor-default"
          />
        </div>
      )}
    </div>
  );
}
