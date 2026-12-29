import {
  BookOpen,
  Calendar,
  Check,
  ClipboardList,
  Copy,
  ExternalLink,
  Layers,
  Link2,
  Loader2,
  Plus,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildDefaultVatLi12Chuong3WorkbookBook,
  countAnsweredWorkbookQuestions,
} from '../data/vatLi12Chuong3WorkbookSample';
import {
  deleteWorkbookAssignment,
  ensureSampleWorkbookBookForTeacher,
  saveWorkbookAssignment,
  subscribeTeacherWorkbookAssignments,
  subscribeTeacherWorkbookBooks,
} from '../services/workbookService';
import type {
  ClassRoster,
  Classroom,
  WorkbookAssignment,
  WorkbookAssignmentMode,
  WorkbookBook,
  WorkbookQuestionType,
} from '../types';
import { buildDefaultAssignmentPolicy } from '../utils/workbookGrading';
import {
  buildWorkbookDeepLink,
  filterQuestionsForAssignment,
} from '../utils/workbookParser';
import { MathText } from './MathText';

interface TeacherWorkbookViewProps {
  teacherId: string;
  classes: Classroom[];
  rosters: ClassRoster[];
}

export function TeacherWorkbookView({
  teacherId,
  classes,
}: TeacherWorkbookViewProps) {
  const [books, setBooks] = useState<WorkbookBook[]>([]);
  const [assignments, setAssignments] = useState<WorkbookAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Assignment Builder state
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [assignTitle, setAssignTitle] = useState('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [fromPageInput, setFromPageInput] = useState<string>('');
  const [toPageInput, setToPageInput] = useState<string>('');
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<WorkbookQuestionType[]>([]);
  const [fromCodeInput, setFromCodeInput] = useState('');
  const [toCodeInput, setToCodeInput] = useState('');
  const [deadlineLocal, setDeadlineLocal] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignMode, setAssignMode] = useState<WorkbookAssignmentMode>('practice');
  const [durationMinutesInput, setDurationMinutesInput] = useState<string>('45');
  const [requireWorkImageForTLN, setRequireWorkImageForTLN] = useState<boolean>(true);
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!teacherId) return;
    let active = true;
    setLoading(true);

    ensureSampleWorkbookBookForTeacher(teacherId).catch((err) => {
      console.warn('Sample workbook ensure warning:', err);
    });

    const unsubBooks = subscribeTeacherWorkbookBooks(teacherId, (rows) => {
      if (!active) return;
      const list =
        rows.length > 0 ? rows : [buildDefaultVatLi12Chuong3WorkbookBook(teacherId)];
      setBooks(list);
      setSelectedBookId((prev) => (prev && list.some((b) => b.id === prev) ? prev : list[0].id));
      setLoading(false);
    });

    const unsubAssigns = subscribeTeacherWorkbookAssignments(teacherId, (rows) => {
      if (!active) return;
      setAssignments(rows);
    });

    return () => {
      active = false;
      unsubBooks();
      unsubAssigns();
    };
  }, [teacherId]);

  const activeBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) || books[0],
    [books, selectedBookId]
  );

  const activeBookAnsweredStats = useMemo(
    () => countAnsweredWorkbookQuestions(activeBook?.questions || []),
    [activeBook]
  );

  const lessonsInActiveBook = useMemo(
    () => Array.from(new Set((activeBook?.questions || []).map((q) => q.lesson))),
    [activeBook]
  );

  const matchedPreviewQuestions = useMemo(() => {
    if (!activeBook) return [];
    const fromPage = Number(fromPageInput);
    const toPage = Number(toPageInput);
    return filterQuestionsForAssignment(activeBook.questions, {
      fromPage: Number.isFinite(fromPage) && fromPage > 0 ? fromPage : undefined,
      toPage: Number.isFinite(toPage) && toPage > 0 ? toPage : undefined,
      lessons: selectedLessons.length > 0 ? selectedLessons : undefined,
      questionTypes: selectedTypes.length > 0 ? selectedTypes : undefined,
      fromCode: fromCodeInput.trim() || undefined,
      toCode: toCodeInput.trim() || undefined,
    });
  }, [
    activeBook,
    fromPageInput,
    toPageInput,
    selectedLessons,
    selectedTypes,
    fromCodeInput,
    toCodeInput,
  ]);

  const toggleLesson = (lesson: string) => {
    setSelectedLessons((prev) =>
      prev.includes(lesson) ? prev.filter((x) => x !== lesson) : [...prev, lesson]
    );
  };

  const toggleType = (type: WorkbookQuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((x) => x !== type) : [...prev, type]
    );
  };

  const handleCopyLink = (url: string, key: string) => {
    void navigator.clipboard?.writeText(url);
    setCopiedLinkId(key);
    window.setTimeout(() => setCopiedLinkId(null), 2200);
  };

  const handleCreateAssignment = async () => {
    if (!activeBook || matchedPreviewQuestions.length === 0) {
      setNotice({
        type: 'error',
        text: 'Vui lòng chọn phạm vi có ít nhất 1 câu hỏi trước khi tạo link giao bài.',
      });
      return;
    }

    setSavingAssignment(true);
    setNotice(null);
    try {
      const targetClass = classes.find((c) => c.id === selectedClassId);
      const fromPage = Number(fromPageInput);
      const toPage = Number(toPageInput);
      const assignId = `assign_${Date.now().toString(36)}`;
      const fallbackTitle =
        assignTitle.trim() ||
        `${activeBook.chapter}${
          fromPage > 0 || toPage > 0
            ? ` · Trang ${fromPage > 0 ? fromPage : 1}–${toPage > 0 ? toPage : 'cuối'}`
            : ''
        }${targetClass ? ` · ${targetClass.name}` : ''}`;

      const parsedDuration = Number(durationMinutesInput);
      const policy = buildDefaultAssignmentPolicy(assignMode, {
        durationMinutes:
          assignMode === 'assessment' && Number.isFinite(parsedDuration) && parsedDuration > 0
            ? Math.min(300, Math.floor(parsedDuration))
            : undefined,
        requireWorkImageForTLN: assignMode === 'assessment' ? requireWorkImageForTLN : false,
      });

      const dueIso = deadlineLocal ? new Date(deadlineLocal).toISOString() : undefined;
      const assignment: WorkbookAssignment = {
        id: assignId,
        assignmentId: assignId,
        teacherId,
        bookId: activeBook.id,
        title: fallbackTitle,
        grade: activeBook.grade,
        chapter: activeBook.chapter,
        mode: assignMode,
        policy,
        ...(targetClass
          ? {
              classId: targetClass.id,
              className: targetClass.name,
              classJoinCode: targetClass.joinCode,
            }
          : {}),
        ...(Number.isFinite(fromPage) && fromPage > 0 ? { fromPage: Math.floor(fromPage) } : {}),
        ...(Number.isFinite(toPage) && toPage > 0 ? { toPage: Math.floor(toPage) } : {}),
        ...(selectedLessons.length > 0 ? { lessons: selectedLessons } : {}),
        ...(selectedTypes.length > 0 ? { questionTypes: selectedTypes } : {}),
        ...(fromCodeInput.trim() ? { fromCode: fromCodeInput.trim() } : {}),
        ...(toCodeInput.trim() ? { toCode: toCodeInput.trim() } : {}),
        questionIds: matchedPreviewQuestions.map((q) => q.id),
        ...(dueIso ? { dueAt: dueIso, deadlineAtIso: dueIso } : {}),
        ...(assignNote.trim() ? { note: assignNote.trim() } : {}),
        isPublished: true,
      };

      await saveWorkbookAssignment(assignment);
      const deepLink = buildWorkbookDeepLink({
        book: activeBook.id,
        fromPage: assignment.fromPage,
        toPage: assignment.toPage,
        assignId: assignment.id,
      });

      handleCopyLink(deepLink, assignId);
      setNotice({
        type: 'success',
        text: `Đã tạo bài giao "${assignment.title}" (${assignment.questionIds.length} câu) và sao chép link!`,
      });
      setAssignTitle('');
      setAssignNote('');
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu bài giao Vở bài tập.',
      });
    } finally {
      setSavingAssignment(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    setDeletingId(id);
    setNotice(null);
    try {
      await deleteWorkbookAssignment(id);
      setNotice({ type: 'success', text: 'Đã xoá bài giao thành công.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xoá bài giao.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)] space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-[#2563EB]">
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Giao Vở Bài Tập &amp; Tạo Link Cho Học Sinh</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B]">
          Trung tâm Giao bài Vở bài tập điện tử
        </h1>
        <p className="text-sm text-slate-600">
          Chọn sách, phạm vi trang/bài, chế độ Luyện tập hoặc Kiểm tra và phát link cho học sinh lớp làm bài trực tuyến.
        </p>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-bold underline cursor-pointer shrink-0"
          >
            Đóng
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 flex items-center justify-center gap-3 text-sm font-semibold text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
          <span>Đang tải danh sách bài giao...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          {/* Assignment Creation Form */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h2 className="text-base font-extrabold text-[#1E1B4B] flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#2563EB]" />
                <span>Tạo bài giao mới theo phạm vi</span>
              </h2>
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                {activeBook?.questionCount || 0} câu trong kho
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Chọn quyển Vở bài tập
                </label>
                <select
                  value={selectedBookId}
                  onChange={(e) => {
                    setSelectedBookId(e.target.value);
                    setSelectedLessons([]);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.questionCount} câu)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Giao cho lớp (tùy chọn)
                  </label>
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900"
                  >
                    <option value="">Tất cả học sinh / Tự do</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        Lớp {cls.name} ({cls.joinCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Chế độ làm bài
                  </label>
                  <select
                    value={assignMode}
                    onChange={(e) => setAssignMode(e.target.value as WorkbookAssignmentMode)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900"
                  >
                    <option value="practice">Luyện tập (Cho xem đáp án &amp; giải thích)</option>
                    <option value="assessment">Kiểm tra (Chặn đáp án cho tới khi nộp)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tên tiêu đề bài giao
                </label>
                <input
                  type="text"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="VD: Bài tập Từ trường (Trang 4–10)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm font-medium text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Từ trang số
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={fromPageInput}
                    onChange={(e) => setFromPageInput(e.target.value)}
                    placeholder="VD: 4"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-sm tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Đến trang số
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={toPageInput}
                    onChange={(e) => setToPageInput(e.target.value)}
                    placeholder="VD: 10"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-sm tabular-nums text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Hạn nộp bài (tuỳ chọn)
                </label>
                <input
                  type="datetime-local"
                  value={deadlineLocal}
                  onChange={(e) => setDeadlineLocal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-800">
                    Phạm vi chọn: {matchedPreviewQuestions.length} câu hỏi
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Sẵn sàng phát link cho học sinh vào làm và đồng bộ kết quả.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingAssignment || matchedPreviewQuestions.length === 0}
                  onClick={() => void handleCreateAssignment()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-bold text-xs shadow-xs cursor-pointer whitespace-nowrap"
                >
                  {savingAssignment ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Send className="w-4 h-4 shrink-0" />
                  )}
                  <span>Tạo link &amp; Giao bài ngay</span>
                </button>
              </div>
            </div>
          </div>

          {/* Active Assignments List */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-extrabold text-[#1E1B4B] flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#2563EB]" />
                <span>Danh sách bài đã giao ({assignments.length})</span>
              </h2>
            </div>

            {assignments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Chưa có bài giao nào được tạo. Hãy tạo bài giao ở cột bên trái.
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {assignments.map((ass) => {
                  const deepLink = buildWorkbookDeepLink({
                    book: ass.bookId,
                    fromPage: ass.fromPage,
                    toPage: ass.toPage,
                    assignId: ass.id,
                  });
                  const isCopied = copiedLinkId === ass.id;
                  const isDeleting = deletingId === ass.id;
                  return (
                    <div
                      key={ass.id}
                      className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50 hover:bg-white transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-extrabold text-sm text-[#1E1B4B]">
                            {ass.title}
                          </div>
                          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2 mt-1">
                            <span className="font-semibold text-[#2563EB]">
                              {ass.questionIds.length} câu hỏi
                            </span>
                            <span>·</span>
                            <span>{ass.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}</span>
                            {ass.className && (
                              <>
                                <span>·</span>
                                <span className="font-semibold text-emerald-800">
                                  Lớp {ass.className}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleDeleteAssignment(ass.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Xoá bài giao này"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-xs">
                        <span className="font-mono text-[11px] text-slate-500 truncate max-w-[240px]">
                          {deepLink}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleCopyLink(deepLink, ass.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-semibold hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap shadow-2xs"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Đã chép link</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Sao chép link HS</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
