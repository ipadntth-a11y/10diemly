import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Layers,
  Loader2,
  Plus,
  Send,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_WORKBOOK_BOOK_ID } from '../data/vatLi12Chuong3WorkbookSample';
import {
  deleteWorkbookAssignment,
  saveWorkbookAssignment,
  subscribeTeacherWorkbookAssignments,
  subscribeTeacherWorkbookBooks,
  subscribeTeacherWorkbookPdfParts,
  subscribeTeacherWorkbookPdfProgress,
} from '../services/workbookService';
import type {
  ClassRoster,
  Classroom,
  WorkbookAssignment,
  WorkbookAssignmentMode,
  WorkbookBook,
  WorkbookPdfPart,
  WorkbookPdfProgressSummary,
} from '../types';
import { buildDefaultAssignmentPolicy } from '../utils/workbookGrading';
import {
  buildWorkbookDeepLink,
  filterQuestionsForAssignment,
} from '../utils/workbookParser';
import { buildTargetClassFields } from '../utils/workbookTargets';
import { MultiClassTargetSelector } from './MultiClassTargetSelector';
import { TeacherInteractiveWorkbookStudio } from './TeacherInteractiveWorkbookStudio';
import { TeacherWorkbookAssignedTab } from './TeacherWorkbookAssignedTab';
import { TeacherWorkbookPdfPartsPanel } from './TeacherWorkbookPdfPartsPanel';

interface TeacherWorkbookViewProps {
  teacherId: string;
  classes: Classroom[];
  rosters: ClassRoster[];
}

function isRemovedChapter3Workbook(book: WorkbookBook): boolean {
  const id = String(book.id || '');
  const title = String(book.title || '').toLowerCase();
  const chapter = String(book.chapter || '').toLowerCase();
  return (
    id === DEFAULT_WORKBOOK_BOOK_ID ||
    id.startsWith(`${DEFAULT_WORKBOOK_BOOK_ID}_`) ||
    title.includes('chương 3: từ trường') ||
    chapter.includes('chương 3: từ trường')
  );
}

type WorkbookTab = 'interactive' | 'assigned';

export function TeacherWorkbookView({
  teacherId,
  classes,
  rosters,
}: TeacherWorkbookViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<WorkbookTab>('interactive');
  const [books, setBooks] = useState<WorkbookBook[]>([]);
  const [assignments, setAssignments] = useState<WorkbookAssignment[]>([]);
  const [pdfParts, setPdfParts] = useState<WorkbookPdfPart[]>([]);
  const [pdfProgressRows, setPdfProgressRows] = useState<WorkbookPdfProgressSummary[]>([]);
  const [selectedStudioPartId, setSelectedStudioPartId] = useState<string | null>(null);
  const [assignedTrackingPartId, setAssignedTrackingPartId] = useState<string | null>(null);
  const [openBlankStudio, setOpenBlankStudio] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Custom book assignment builder state (only for non-Ch3 books)
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [assignTitle, setAssignTitle] = useState('');
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [fromPageInput, setFromPageInput] = useState<string>('');
  const [toPageInput, setToPageInput] = useState<string>('');
  const [deadlineLocal, setDeadlineLocal] = useState('');
  const [assignMode, setAssignMode] = useState<WorkbookAssignmentMode>('practice');
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!teacherId) return;
    let active = true;
    setLoading(true);

    const unsubBooks = subscribeTeacherWorkbookBooks(teacherId, (rows) => {
      if (!active) return;
      const filtered = rows.filter((b) => !isRemovedChapter3Workbook(b));
      setBooks(filtered);
      setSelectedBookId((prev) =>
        prev && filtered.some((b) => b.id === prev) ? prev : filtered[0]?.id || ''
      );
      setLoading(false);
    });

    const unsubParts = subscribeTeacherWorkbookPdfParts(teacherId, (rows) => {
      if (!active) return;
      setPdfParts(rows);
      setLoading(false);
    });

    const unsubAssigns = subscribeTeacherWorkbookAssignments(teacherId, (rows) => {
      if (!active) return;
      setAssignments(rows);
    });

    const unsubProgress = subscribeTeacherWorkbookPdfProgress(teacherId, (rows) => {
      if (!active) return;
      setPdfProgressRows(rows);
    });

    return () => {
      active = false;
      unsubBooks();
      unsubParts();
      unsubAssigns();
      unsubProgress();
    };
  }, [teacherId]);

  const activeBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) || books[0],
    [books, selectedBookId]
  );

  const activeStudioPart = useMemo(
    () => (selectedStudioPartId ? pdfParts.find((p) => p.partId === selectedStudioPartId) || null : null),
    [pdfParts, selectedStudioPartId]
  );

  const matchedPreviewQuestions = useMemo(() => {
    if (!activeBook) return [];
    const fromPage = Number(fromPageInput);
    const toPage = Number(toPageInput);
    return filterQuestionsForAssignment(activeBook.questions, {
      fromPage: Number.isFinite(fromPage) && fromPage > 0 ? fromPage : undefined,
      toPage: Number.isFinite(toPage) && toPage > 0 ? toPage : undefined,
    });
  }, [activeBook, fromPageInput, toPageInput]);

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
      const targetFields = buildTargetClassFields(selectedClassIds, classes);
      const fromPage = Number(fromPageInput);
      const toPage = Number(toPageInput);
      const assignId = `assign_${Date.now().toString(36)}`;
      const fallbackTitle =
        assignTitle.trim() ||
        `${activeBook.chapter}${
          fromPage > 0 || toPage > 0
            ? ` · Trang ${fromPage > 0 ? fromPage : 1}–${toPage > 0 ? toPage : 'cuối'}`
            : ''
        }${
          targetFields.targetClassNames && targetFields.targetClassNames.length > 0
            ? ` · ${targetFields.targetClassNames.join(', ')}`
            : ''
        }`;

      const policy = buildDefaultAssignmentPolicy(assignMode, {
        durationMinutes: assignMode === 'assessment' ? 45 : undefined,
        requireWorkImageForTLN: assignMode === 'assessment',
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
        ...targetFields,
        ...(Number.isFinite(fromPage) && fromPage > 0 ? { fromPage: Math.floor(fromPage) } : {}),
        ...(Number.isFinite(toPage) && toPage > 0 ? { toPage: Math.floor(toPage) } : {}),
        questionIds: matchedPreviewQuestions.map((q) => q.id),
        ...(dueIso ? { dueAt: dueIso, deadlineAtIso: dueIso } : {}),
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
      setSelectedClassIds([]);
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

  const inStudioMode =
    activeSubTab === 'interactive' && (Boolean(selectedStudioPartId) || openBlankStudio);
  const totalAssignedCount = pdfParts.length + assignments.length;

  return (
    <div className="space-y-5 w-full max-w-full min-w-0">
      {/* Header */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-[#2563EB]">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Vở Bài Tập Tương Tác &amp; Giao Bài</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B]">
            {activeSubTab === 'assigned'
              ? 'Bài tập đã giao & Theo dõi kết quả'
              : 'Vở bài tập điện tử (PDF / DOCX)'}
          </h1>
          <p className="text-sm text-slate-600">
            {activeSubTab === 'assigned'
              ? 'Theo dõi tổng lượt làm, tiến độ từng lớp, tỉ lệ đúng Lần 1 so với Lần gần nhất và chi tiết từng lần nộp.'
              : 'Tạo phần vở tương tác độc lập từ PDF hoặc Word, ghim ô trả lời và giao cho nhiều lớp hoặc cả khối.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => {
                setActiveSubTab('interactive');
                setAssignedTrackingPartId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeSubTab === 'interactive'
                  ? 'bg-[#2563EB] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Tạo bài PDF/DOCX ({pdfParts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSubTab('assigned');
                setSelectedStudioPartId(null);
                setOpenBlankStudio(false);
                setAssignedTrackingPartId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeSubTab === 'assigned'
                  ? 'bg-[#2563EB] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Bài tập đã giao ({totalAssignedCount})</span>
            </button>
          </div>

          {activeSubTab === 'interactive' && !inStudioMode && (
            <button
              type="button"
              onClick={() => {
                setSelectedStudioPartId(null);
                setOpenBlankStudio(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Mở sổ tạo đề mới</span>
            </button>
          )}
        </div>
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
          <span>Đang tải danh sách Vở bài tập tương tác...</span>
        </div>
      ) : activeSubTab === 'interactive' ? (
        inStudioMode ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setSelectedStudioPartId(null);
                setOpenBlankStudio(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại danh sách phần Vở tương tác</span>
            </button>
            <TeacherInteractiveWorkbookStudio
              teacherId={teacherId}
              classes={classes}
              pdfParts={pdfParts}
              initialPart={activeStudioPart}
              onPartSaved={(savedId) => {
                setOpenBlankStudio(false);
                setSelectedStudioPartId(savedId);
                setNotice({
                  type: 'success',
                  text: 'Đã lưu phần Vở bài tập tương tác thành công!',
                });
              }}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <TeacherWorkbookPdfPartsPanel
              teacherId={teacherId}
              activeBook={activeBook}
              matchedPreviewQuestions={matchedPreviewQuestions}
              classes={classes}
              pdfParts={pdfParts}
              copiedLinkId={copiedLinkId}
              onCopyLink={handleCopyLink}
              onSelectPartForTracking={(id) => {
                setAssignedTrackingPartId(id);
                setActiveSubTab('assigned');
                setSelectedStudioPartId(null);
                setOpenBlankStudio(false);
              }}
              onOpenPartInStudio={(id) => {
                setSelectedStudioPartId(id);
                setOpenBlankStudio(false);
              }}
              onNotice={setNotice}
            />

            {/* Custom book assignment form if non-Ch3 books exist */}
            {books.length > 0 && (
              <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <h2 className="text-base font-extrabold text-[#1E1B4B] flex items-center gap-2">
                    <Plus className="w-5 h-5 text-[#2563EB]" />
                    <span>Giao bài theo sách đã tải lên</span>
                  </h2>
                  <span className="text-xs font-bold text-slate-500 tabular-nums">
                    {activeBook?.questionCount || 0} câu
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Chọn quyển Vở bài tập
                      </label>
                      <select
                        value={selectedBookId}
                        onChange={(e) => setSelectedBookId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900"
                      >
                        {books.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.title} ({b.questionCount} câu)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Chế độ làm bài
                        </label>
                        <select
                          value={assignMode}
                          onChange={(e) => setAssignMode(e.target.value as WorkbookAssignmentMode)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900"
                        >
                          <option value="practice">Luyện tập</option>
                          <option value="assessment">Kiểm tra</option>
                        </select>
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
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Tên tiêu đề bài giao
                      </label>
                      <input
                        type="text"
                        value={assignTitle}
                        onChange={(e) => setAssignTitle(e.target.value)}
                        placeholder="VD: Phiếu bài tập tuần 1 (Trang 1–4)"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm font-medium text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Từ trang số
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={fromPageInput}
                          onChange={(e) => setFromPageInput(e.target.value)}
                          placeholder="VD: 1"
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
                          placeholder="VD: 4"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-sm tabular-nums text-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    <MultiClassTargetSelector
                      classes={classes}
                      selectedClassIds={selectedClassIds}
                      onChangeClassIds={setSelectedClassIds}
                      label="Giao cho lớp (chọn nhiều lớp hoặc cả khối)"
                    />

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-3">
                      <div className="font-bold text-slate-800">
                        Phạm vi chọn: {matchedPreviewQuestions.length} câu hỏi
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
                        <span>Tạo link &amp; Giao bài</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        <TeacherWorkbookAssignedTab
          pdfParts={pdfParts}
          pdfProgressRows={pdfProgressRows}
          assignments={assignments}
          classes={classes}
          rosters={rosters}
          initialTrackingPartId={assignedTrackingPartId}
          copiedLinkId={copiedLinkId}
          deletingAssignId={deletingId}
          onCopyLink={handleCopyLink}
          onDeleteAssignment={(id) => void handleDeleteAssignment(id)}
          onOpenPartInStudio={(id) => {
            setSelectedStudioPartId(id);
            setOpenBlankStudio(false);
            setActiveSubTab('interactive');
          }}
          onGoCreateNew={() => {
            setActiveSubTab('interactive');
            setSelectedStudioPartId(null);
            setOpenBlankStudio(true);
          }}
          onNotice={setNotice}
        />
      )}
    </div>
  );
}
