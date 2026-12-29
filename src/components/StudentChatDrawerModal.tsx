import {
  Bot,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  askAiTutorChat,
  buildDirectThreadId,
  formatShortVietnameseTime,
  markMessagesReadByStudent,
  sendDirectMessage,
  subscribeThreadMessages,
  type AiTutorHistoryTurn,
} from '../services/feedbackChatService';
import type { DirectChatMessage } from '../types';
import { MathText } from './MathText';

export interface StudentChatContext {
  examId?: string;
  examTitle?: string;
  subject?: string;
  submissionId?: string;
  questionId?: string;
  questionIndex?: number;
  questionSnippet?: string;
  questionPrompt?: string;
  questionImageUrl?: string;
  studentAnswer?: string;
  correctAnswer?: string;
  workImageUrl?: string;
  questionContext?: string;
  wrongQuestionsSummary?: string;
}

interface StudentChatDrawerModalProps {
  mode: 'modal' | 'page';
  initialTab?: 'teacher' | 'ai';
  teacherId: string;
  teacherLabel?: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  studentCode?: string;
  className: string;
  classJoinCode?: string;
  context?: StudentChatContext;
  onClose?: () => void;
}

const TEACHER_ASK_REASONS = [
  'Chưa hiểu đề',
  'Chưa biết chọn công thức',
  'Tính sai đáp án',
  'Nhờ kiểm tra tự luận',
] as const;

const AI_QUICK_PROMPTS = [
  'Giải thích câu này từng bước thật dễ hiểu giúp em',
  'Vì sao đáp án em chọn chưa đúng?',
  'Nhắc lại công thức trọng tâm và cho 1 ví dụ tương tự',
];

export function StudentChatDrawerModal({
  mode,
  initialTab = 'teacher',
  teacherId,
  teacherLabel = 'Cô/Thầy giáo',
  studentId,
  studentUid,
  studentName,
  studentCode,
  className,
  classJoinCode,
  context,
  onClose,
}: StudentChatDrawerModalProps) {
  const [activeTab, setActiveTab] = useState<'teacher' | 'ai'>(initialTab);

  // Teacher 1-1 chat state
  const [messages, setMessages] = useState<DirectChatMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(true);
  const [teacherDraft, setTeacherDraft] = useState('');
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [sendingTeacher, setSendingTeacher] = useState(false);
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [attachContext, setAttachContext] = useState(Boolean(context?.examTitle || context?.questionIndex));

  // Gemini AI Tutor chat state
  const [aiTurns, setAiTurns] = useState<AiTutorHistoryTurn[]>([]);
  const [aiDraft, setAiDraft] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const threadId = teacherId ? buildDirectThreadId(teacherId, studentId) : '';

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setAttachContext(Boolean(context?.examTitle || context?.questionIndex));
    setSelectedReason('');
  }, [context?.examId, context?.examTitle, context?.questionId, context?.questionIndex]);

  useEffect(() => {
    if (!threadId) {
      setMessages([]);
      setLoadingMsgs(false);
      return;
    }
    setLoadingMsgs(true);
    const unsub = subscribeThreadMessages(
      threadId,
      (rows) => {
        setMessages(rows);
        setLoadingMsgs(false);
      },
      (err) => {
        setLoadingMsgs(false);
        setTeacherError(`Không tải được hộp thư: ${err.message}`);
      }
    );
    return () => unsub();
  }, [threadId]);

  useEffect(() => {
    if (activeTab === 'teacher' && messages.some((m) => m.senderRole === 'teacher' && !m.readByStudent)) {
      void markMessagesReadByStudent(messages);
    }
  }, [activeTab, messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, aiTurns.length, aiLoading, activeTab]);

  const handleSendTeacher = async (customText?: string, explicitReason?: string) => {
    const note = (customText ?? teacherDraft).trim();
    const reason = (explicitReason ?? selectedReason).trim();
    const content = reason && note ? `${reason}: ${note}` : reason || note;
    if (!content || sendingTeacher) return;
    if (!teacherId) {
      setTeacherError('Em cần vào lớp học hoặc mở 1 đề thi để xác định cô/thầy phụ trách trước khi nhắn.');
      return;
    }
    setTeacherError(null);
    setSendingTeacher(true);
    try {
      await sendDirectMessage({
        teacherId,
        studentId,
        studentUid,
        studentName,
        studentCode,
        className,
        classJoinCode,
        senderRole: 'student',
        senderName: studentName,
        content,
        ...(reason ? { askReason: reason } : {}),
        ...(attachContext && context?.examId ? { examId: context.examId } : {}),
        ...(attachContext && context?.examTitle ? { examTitle: context.examTitle } : {}),
        ...(attachContext && context?.submissionId ? { submissionId: context.submissionId } : {}),
        ...(attachContext && context?.questionId ? { questionId: context.questionId } : {}),
        ...(attachContext && context?.questionIndex ? { questionIndex: context.questionIndex } : {}),
        ...(attachContext && context?.questionSnippet ? { questionSnippet: context.questionSnippet } : {}),
        ...(attachContext && context?.questionPrompt ? { questionPrompt: context.questionPrompt } : {}),
        ...(attachContext && context?.questionImageUrl ? { questionImageUrl: context.questionImageUrl } : {}),
        ...(attachContext && context?.studentAnswer ? { studentAnswer: context.studentAnswer } : {}),
        ...(attachContext && context?.correctAnswer ? { correctAnswer: context.correctAnswer } : {}),
        ...(attachContext && context?.workImageUrl ? { workImageUrl: context.workImageUrl } : {}),
      });
      if (!customText) setTeacherDraft('');
      setSelectedReason('');
      setAttachContext(false);
    } catch (err) {
      setTeacherError(err instanceof Error ? err.message : 'Không gửi được tin nhắn lúc này.');
    } finally {
      setSendingTeacher(false);
    }
  };

  const handleSendAi = async (customText?: string) => {
    const prompt = (customText ?? aiDraft).trim();
    if (!prompt || aiLoading) return;
    setAiError(null);
    const nextHistory: AiTutorHistoryTurn[] = [...aiTurns, { role: 'user', text: prompt }];
    setAiTurns(nextHistory);
    if (!customText) setAiDraft('');
    setAiLoading(true);
    try {
      const reply = await askAiTutorChat({
        userMessage: prompt,
        examTitle: context?.examTitle,
        subject: context?.subject || 'Vật lí',
        questionContext: context?.questionContext,
        wrongQuestionsSummary: context?.wrongQuestionsSummary,
        history: aiTurns,
      });
      setAiTurns((prev) => [...prev, { role: 'assistant', text: reply }]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Không kết nối được Trợ lý AI.');
    } finally {
      setAiLoading(false);
    }
  };

  const unreadFromTeacher = messages.filter((m) => m.senderRole === 'teacher' && !m.readByStudent).length;

  const shellContent = (
    <div
      className={`flex flex-col bg-white overflow-hidden ${
        mode === 'modal'
          ? 'w-full max-w-xl h-[86vh] sm:h-[640px] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-indigo-200'
          : 'w-full min-h-[560px] h-[calc(100vh-190px)] rounded-3xl border border-indigo-100 shadow-[0_8px_28px_rgba(79,70,229,0.06)]'
      }`}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#FFF7ED] border-b border-indigo-100 px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="text-sm sm:text-base font-extrabold text-[#1E1B4B] truncate">
            {activeTab === 'teacher' ? `Trao đổi với ${teacherLabel}` : 'Trợ lý AI 10điểmly'}
          </div>
          <div className="text-[11px] text-[#475569] truncate">
            {context?.questionIndex
              ? `Đang hỏi về Câu ${context.questionIndex}${context.examTitle ? ` · ${context.examTitle}` : ''}`
              : context?.examTitle
                ? `Ngữ cảnh: ${context.examTitle}`
                : 'Giải đáp nhanh bài tập & trao đổi trực tiếp cùng cô/thầy'}
          </div>
        </div>
        {mode === 'modal' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-2 rounded-xl bg-white/80 hover:bg-white border border-indigo-100 text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mode Switch Tabs */}
      <div className="px-4 py-2.5 bg-white border-b border-indigo-50 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('teacher')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer relative ${
            activeTab === 'teacher'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-xs'
              : 'bg-[#F5F7FF] text-[#4338CA] hover:bg-indigo-100/80'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Nhắn cô/thầy</span>
          {unreadFromTeacher > 0 && activeTab !== 'teacher' && (
            <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 right-2" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ai')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTab === 'ai'
              ? 'bg-gradient-to-r from-[#FF8A00] to-[#EA580C] text-white shadow-xs'
              : 'bg-amber-50 text-[#B45309] hover:bg-amber-100/80'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Hỏi Trợ lý AI</span>
        </button>
      </div>

      {/* Optional attached context pill (never displays correctAnswer to student) */}
      {(context?.questionSnippet || context?.questionPrompt || context?.examTitle) && (
        <div className="px-4 py-2 bg-[#FAFBFD] border-b border-indigo-50 flex items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="truncate text-[#4338CA] font-bold">
              {context?.questionIndex ? `Câu ${context.questionIndex}` : ''}
              {context?.questionIndex && context?.examTitle ? ' · ' : ''}
              {context?.examTitle || context?.questionSnippet}
            </div>
            {activeTab === 'teacher' && (context?.questionSnippet || context?.studentAnswer) && (
              <div className="truncate text-[10.5px] text-slate-500">
                {context?.studentAnswer ? `Bài em làm: ${context.studentAnswer}` : context?.questionSnippet}
              </div>
            )}
          </div>
          {activeTab === 'teacher' && (
            <label className="inline-flex items-center gap-1.5 shrink-0 text-[#475569] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={attachContext}
                onChange={(e) => setAttachContext(e.target.checked)}
                className="accent-[#4F46E5]"
              />
              <span>Gửi kèm câu hỏi</span>
            </label>
          )}
        </div>
      )}

      {/* Body Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-[#F8FAFC]">
        {activeTab === 'teacher' ? (
          loadingMsgs ? (
            <div className="h-full flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />
              <span>Đang tải tin nhắn...</span>
            </div>
          ) : !teacherId ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
              <MessageSquare className="w-8 h-8 text-indigo-300" />
              <div className="text-sm font-bold text-[#1E1B4B]">Chưa xác định được lớp học</div>
              <p className="text-xs text-slate-500 max-w-xs">
                Em hãy nhập mã lớp trong Phòng thi hoặc mở kết quả 1 đề thi để gửi tin nhắn trực tiếp cho cô/thầy nhé.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="space-y-3 pt-4">
              <div className="space-y-1.5 pt-4 text-center">
                <div className="text-sm font-bold text-[#1E1B4B]">
                  Gửi câu hỏi cho {teacherLabel}
                </div>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  {context?.questionIndex
                    ? `Chọn nhanh lý do em đang kẹt ở Câu ${context.questionIndex} phía dưới, có thể thêm ghi chú ngắn rồi bấm Gửi.`
                    : 'Chọn nhanh lý do phía dưới hoặc nhập câu hỏi gửi cô/thầy nhé.'}
                </p>
              </div>
            </div>
          ) : (
            messages.map((m) => {
              const isStudent = m.senderRole === 'student';
              return (
                <div key={m.id} className={`flex ${isStudent ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 space-y-1 shadow-2xs ${
                      isStudent
                        ? 'bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white rounded-br-md'
                        : 'bg-white border border-indigo-100 text-[#1E1B4B] rounded-bl-md'
                    }`}
                  >
                    {!isStudent && (
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#5B21B6]">
                        {m.senderName || teacherLabel}
                      </div>
                    )}
                    {(m.examTitle || m.questionIndex || m.askReason) && (
                      <div className="flex flex-wrap items-center gap-1">
                        {(m.examTitle || m.questionIndex) && (
                          <div
                            className={`text-[10px] px-2 py-0.5 rounded-md inline-block font-semibold ${
                              isStudent ? 'bg-white/15 text-indigo-50' : 'bg-indigo-50 text-[#4338CA]'
                            }`}
                          >
                            {m.questionIndex ? `Câu ${m.questionIndex}` : ''}
                            {m.questionIndex && m.examTitle ? ' · ' : ''}
                            {m.examTitle || ''}
                          </div>
                        )}
                        {m.askReason && (
                          <div
                            className={`text-[10px] px-2 py-0.5 rounded-md inline-block font-semibold ${
                              isStudent ? 'bg-amber-300/25 text-amber-50' : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {m.askReason}
                          </div>
                        )}
                      </div>
                    )}
                    <div className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                      {m.content}
                    </div>
                    <div
                      className={`text-[10px] ${
                        isStudent ? 'text-indigo-100 text-right' : 'text-slate-400'
                      }`}
                    >
                      {formatShortVietnameseTime(m.createdAt)}
                    </div>
                  </div>
                </div>
              );
            })
          )
        ) : (
          /* AI Tutor tab */
          aiTurns.length === 0 ? (
            <div className="space-y-3 pt-4">
              <div className="text-center space-y-1">
                <div className="w-10 h-10 mx-auto rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 border border-amber-200 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-[#EA580C]" />
                </div>
                <div className="text-sm font-bold text-[#1E1B4B]">
                  Hỏi Trợ lý AI giải thích ngay
                </div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {context?.questionIndex
                    ? `Mình đã nắm đề bài Câu ${context.questionIndex}. Em muốn giải thích bước nào?`
                    : 'Chọn gợi ý bên dưới hoặc gõ câu hỏi để AI giải thích chi tiết bằng tiếng Việt và công thức LaTeX.'}
                </p>
              </div>
              <div className="space-y-2">
                {AI_QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleSendAi(q)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white border border-amber-200 hover:border-amber-400 text-xs font-semibold text-[#78350F] cursor-pointer"
                  >
                    ✨ {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            aiTurns.map((turn, idx) => {
              const isUser = turn.role === 'user';
              return (
                <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 shadow-2xs ${
                      isUser
                        ? 'bg-gradient-to-r from-[#FF8A00] to-[#EA580C] text-white rounded-br-md text-xs sm:text-sm'
                        : 'bg-white border border-amber-200 text-[#1E1B4B] rounded-bl-md text-xs sm:text-sm'
                    }`}
                  >
                    {!isUser && (
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#EA580C] mb-1 inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>Trợ lý AI</span>
                      </div>
                    )}
                    {isUser ? (
                      <div className="whitespace-pre-wrap leading-relaxed">{turn.text}</div>
                    ) : (
                      <MathText text={turn.text} className="whitespace-pre-wrap leading-relaxed" />
                    )}
                  </div>
                </div>
              );
            })
          )
        )}

        {activeTab === 'ai' && aiLoading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-md bg-white border border-amber-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#9A3412]">
              <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
              <span>Trợ lý AI đang soạn lời giải dễ hiểu...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Errors */}
      {activeTab === 'teacher' && teacherError && (
        <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs font-semibold text-rose-700 shrink-0">
          {teacherError}
        </div>
      )}
      {activeTab === 'ai' && aiError && (
        <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs font-semibold text-rose-700 shrink-0">
          {aiError}
        </div>
      )}

      {/* Quick reason chips when teacher tab is active */}
      {activeTab === 'teacher' && teacherId && (
        <div className="px-3 pt-2.5 pb-1 bg-white border-t border-indigo-100 space-y-1 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] font-bold text-slate-500 mr-0.5">
              Lý do kẹt:
            </span>
            {TEACHER_ASK_REASONS.map((reason) => {
              const active = selectedReason === reason;
              return (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setSelectedReason((prev) => (prev === reason ? '' : reason))}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                      : 'bg-[#F8FAFF] border-indigo-200 text-[#4338CA] hover:bg-indigo-100/70'
                  }`}
                >
                  {reason}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Input Footer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (activeTab === 'teacher') {
            void handleSendTeacher();
          } else {
            void handleSendAi();
          }
        }}
        className={`px-3 pb-3 pt-2 bg-white flex items-end gap-2 shrink-0 ${
          activeTab === 'teacher' && teacherId ? '' : 'border-t border-indigo-100 pt-3'
        }`}
      >
        <textarea
          rows={1}
          maxLength={2000}
          value={activeTab === 'teacher' ? teacherDraft : aiDraft}
          onChange={(e) =>
            activeTab === 'teacher' ? setTeacherDraft(e.target.value) : setAiDraft(e.target.value)
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (activeTab === 'teacher') {
                void handleSendTeacher();
              } else {
                void handleSendAi();
              }
            }
          }}
          placeholder={
            activeTab === 'teacher'
              ? selectedReason
                ? `Ghi chú ngắn thêm cho "${selectedReason}" (không bắt buộc)...`
                : 'Ghi chú ngắn cho cô/thầy (không bắt buộc nếu đã chọn chip)...'
              : 'Hỏi AI về câu này hoặc kiến thức liên quan...'
          }
          className="flex-1 max-h-28 px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-[#FAFBFD] text-xs sm:text-sm text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5] focus:bg-white resize-none"
        />
        <button
          type="submit"
          disabled={
            activeTab === 'teacher'
              ? sendingTeacher || (!teacherDraft.trim() && !selectedReason.trim()) || !teacherId
              : aiLoading || !aiDraft.trim()
          }
          className={`inline-flex items-center justify-center p-2.5 rounded-xl text-white cursor-pointer disabled:opacity-50 shrink-0 ${
            activeTab === 'teacher'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5]'
              : 'bg-gradient-to-r from-[#FF8A00] to-[#EA580C]'
          }`}
          aria-label="Gửi"
        >
          {(activeTab === 'teacher' ? sendingTeacher : aiLoading) ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </div>
  );

  if (mode === 'page') {
    return shellContent;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {shellContent}
    </div>
  );
}
