import {
  BookOpen,
  Check,
  Copy,
  Edit3,
  Eye,
  ExternalLink,
  FileText,
  FileUp,
  Layers,
  Link2,
  Loader2,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useRef, useState } from 'react';
import {
  CHAPTER3_PDF_URL,
  CHAPTER3_TOTAL_PAGES,
} from '../data/vatLi12Chuong3WorkbookSample';
import { isRemoteHttpUrl } from '../services/driveUploadService';
import {
  deleteWorkbookPdfPart,
  saveWorkbookPdfPart,
} from '../services/workbookService';
import type {
  Classroom,
  WorkbookAssignmentMode,
  WorkbookBook,
  WorkbookInteractivePin,
  WorkbookPdfPart,
  WorkbookPdfPartAttemptMode,
  WorkbookQuestion,
} from '../types';
import { parseDocxWorkbookFile } from '../utils/docxWorkbookParser';
import { buildWorkbookPdfPartDeepLink } from '../utils/workbookParser';
import { StudentWorkbookPdfPartRunner } from './StudentWorkbookPdfPartRunner';

interface TeacherWorkbookPdfPartsPanelProps {
  teacherId: string;
  activeBook: WorkbookBook | undefined;
  matchedPreviewQuestions: WorkbookQuestion[];
  classes: Classroom[];
  pdfParts: WorkbookPdfPart[];
  copiedLinkId: string | null;
  onCopyLink: (url: string, key: string) => void;
  onSelectPartForTracking: (partId: string) => void;
  onOpenPartInStudio?: (partId: string) => void;
  onNotice: (notice: { type: 'success' | 'error'; text: string }) => void;
}

export function TeacherWorkbookPdfPartsPanel({
  teacherId,
  activeBook,
  matchedPreviewQuestions,
  classes,
  pdfParts,
  copiedLinkId,
  onCopyLink,
  onSelectPartForTracking,
  onOpenPartInStudio,
  onNotice,
}: TeacherWorkbookPdfPartsPanelProps) {
  const [editingPartId, setEditingPartId] = useState<string | null>(null);
  const [grade, setGrade] = useState<string>(activeBook?.grade || '12');
  const [semester, setSemester] = useState<string>(activeBook?.semester || 'HK2');
  const [chapter, setChapter] = useState<string>(
    activeBook?.chapter || 'Chương 3 · Từ trường'
  );
  const [title, setTitle] = useState<string>('');
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [totalPagesInput, setTotalPagesInput] = useState<string>('12');
  const [mode, setMode] = useState<WorkbookAssignmentMode>('practice');
  const [attemptMode, setAttemptMode] = useState<WorkbookPdfPartAttemptMode>('unlimited');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [deadlineLocal, setDeadlineLocal] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [linkedIdsText, setLinkedIdsText] = useState<string>('');
  const [sourceFileType, setSourceFileType] = useState<'pdf' | 'docx'>('pdf');
  const [docxExtractedQuestions, setDocxExtractedQuestions] = useState<WorkbookQuestion[]>([]);
  const [docxQuestionImagesMap, setDocxQuestionImagesMap] = useState<Record<string, string>>({});
  const [docxPins, setDocxPins] = useState<WorkbookInteractivePin[]>([]);
  const [docxAnswerKey, setDocxAnswerKey] = useState<Record<string, string | boolean[]>>({});
  const [parsingDocx, setParsingDocx] = useState(false);
  const [previewPart, setPreviewPart] = useState<WorkbookPdfPart | null>(null);
  const [saving, setSaving] = useState(false);
  const [latestPartLink, setLatestPartLink] = useState<string | null>(null);
  const docxInputRef = useRef<HTMLInputElement | null>(null);

  const resetForm = () => {
    setEditingPartId(null);
    setGrade(activeBook?.grade || '12');
    setSemester(activeBook?.semester || 'HK2');
    setChapter(activeBook?.chapter || 'Chương 3 · Từ trường');
    setTitle('');
    setSourceFileType('pdf');
    setPdfUrl('');
    setTotalPagesInput('12');
    setMode('practice');
    setAttemptMode('unlimited');
    setSelectedClassId('');
    setDeadlineLocal('');
    setNote('');
    setLinkedIdsText('');
    setDocxExtractedQuestions([]);
    setDocxQuestionImagesMap({});
    setDocxPins([]);
    setDocxAnswerKey({});
  };

  const handleLoadPartForEdit = (part: WorkbookPdfPart) => {
    setEditingPartId(part.partId);
    setGrade(part.grade || '12');
    setSemester(part.semester || 'HK2');
    setChapter(part.chapter || 'Chương 3 · Từ trường');
    setTitle(part.title);
    setSourceFileType(part.sourceFileType === 'docx' ? 'docx' : 'pdf');
    setPdfUrl(part.pdfUrl);
    setTotalPagesInput(String(part.totalPages || 1));
    setMode(part.mode === 'assessment' ? 'assessment' : 'practice');
    setAttemptMode(part.attemptMode === 'once' ? 'once' : 'unlimited');
    setSelectedClassId(part.classId || '');
    const rawDue = part.dueAt || part.deadlineAtIso;
    setDeadlineLocal(rawDue ? new Date(rawDue).toISOString().slice(0, 16) : '');
    setNote(part.note || '');
    setLinkedIdsText((part.linkedQuestionIds || []).join(', '));
    setDocxExtractedQuestions(part.extractedQuestions || []);
    setDocxQuestionImagesMap(part.questionImagesMap || {});
    setDocxPins(part.pins || []);
    setDocxAnswerKey(part.answerKey || {});
    setLatestPartLink(buildWorkbookPdfPartDeepLink({ partId: part.partId, assignId: part.assignId }));
  };

  const handleUploadDocx = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setParsingDocx(true);
    try {
      const parsed = await parseDocxWorkbookFile(file, {
        grade: grade.trim() || '12',
        semester: semester.trim() || 'HK2',
        chapter: chapter.trim() || 'Tài liệu DOCX',
      });
      setSourceFileType('docx');
      setPdfUrl('docx://extracted');
      setTotalPagesInput(String(parsed.totalPages));
      setDocxExtractedQuestions(parsed.questions);
      setDocxQuestionImagesMap(parsed.questionImagesMap);
      setDocxPins(parsed.pins);
      setDocxAnswerKey(parsed.answerKey);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.docx$/i, ''));
      }
      onNotice({
        type: parsed.questions.length > 0 ? 'success' : 'error',
        text:
          parsed.questions.length > 0
            ? `Đã tách DOCX "${parsed.fileName}": ${parsed.questions.length} câu hỏi và ${parsed.extractedImages.length} ảnh map theo mã câu.`
            : parsed.warnings[0] || 'Không tách được câu hỏi từ DOCX.',
      });
    } catch (err) {
      onNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đọc file DOCX.',
      });
    } finally {
      setParsingDocx(false);
    }
  };

  const handleFillLinkedIdsFromFilter = () => {
    if (matchedPreviewQuestions.length === 0) {
      onNotice({
        type: 'error',
        text: 'Bộ lọc kho 491 câu hiện chưa có câu nào để gắn kèm.',
      });
      return;
    }
    setLinkedIdsText(matchedPreviewQuestions.map((q) => q.id).join(', '));
    onNotice({
      type: 'success',
      text: `Đã gắn ${matchedPreviewQuestions.length} mã câu từ bộ lọc kho 491 câu vào phần PDF này.`,
    });
  };

  const parseLinkedIds = (raw: string): string[] => {
    return Array.from(
      new Set(
        raw
          .split(/[\s,;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 500);
  };

  const buildDraftPreviewPart = (): WorkbookPdfPart => {
    const targetClass = classes.find((c) => c.id === selectedClassId);
    const totalPages = Math.max(1, Math.min(1000, Math.floor(Number(totalPagesInput) || 1)));
    const dueIso = deadlineLocal ? new Date(deadlineLocal).toISOString() : undefined;
    const linkedQuestionIds = parseLinkedIds(linkedIdsText);
    return {
      partId: editingPartId || `preview_part_${Date.now().toString(36)}`,
      assignId: `preview_assign_${Date.now().toString(36)}`,
      teacherId: 'preview_teacher',
      ...(activeBook?.id ? { bookId: activeBook.id } : {}),
      grade: grade.trim() || '12',
      semester: semester.trim() || 'HK2',
      chapter: chapter.trim() || 'Chương 3 · Từ trường',
      title: title.trim() || 'Bản xem thử Phần Vở Bài Tập',
      sourceFileType,
      pdfUrl: pdfUrl.trim() || 'docx://extracted',
      totalPages,
      mode,
      attemptMode,
      ...(docxPins.length > 0 ? { pins: docxPins } : {}),
      ...(Object.keys(docxAnswerKey).length > 0 ? { answerKey: docxAnswerKey } : {}),
      ...(Object.keys(docxQuestionImagesMap).length > 0
        ? { questionImagesMap: docxQuestionImagesMap }
        : {}),
      ...(docxExtractedQuestions.length > 0
        ? { extractedQuestions: docxExtractedQuestions }
        : {}),
      ...(linkedQuestionIds.length > 0 ? { linkedQuestionIds } : {}),
      ...(targetClass
        ? {
            classId: targetClass.id,
            className: targetClass.name,
            classJoinCode: targetClass.joinCode,
          }
        : {}),
      ...(dueIso ? { dueAt: dueIso, deadlineAtIso: dueIso } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
      isPublished: true,
    };
  };

  const handleSavePart = async () => {
    const cleanTitle = title.trim();
    const cleanPdfUrl = pdfUrl.trim() || (sourceFileType === 'docx' ? 'docx://extracted' : '');
    if (!cleanTitle) {
      onNotice({ type: 'error', text: 'Vui lòng nhập tiêu đề Phần bài tập (VD: Phần 1 · Bài 14).' });
      return;
    }
    if (
      !cleanPdfUrl ||
      (cleanPdfUrl !== 'docx://extracted' &&
        !isRemoteHttpUrl(cleanPdfUrl) &&
        !cleanPdfUrl.startsWith('/'))
    ) {
      onNotice({
        type: 'error',
        text: 'Vui lòng nạp DOCX hoặc nhập URL file PDF hợp lệ (link Google Drive, https://... hoặc /assets/...).',
      });
      return;
    }

    setSaving(true);
    try {
      const partId =
        editingPartId || `part_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const nextAssignId = `assign_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const targetClass = classes.find((c) => c.id === selectedClassId);
      const totalPages = Math.max(1, Math.min(1000, Math.floor(Number(totalPagesInput) || 1)));
      const linkedQuestionIds = parseLinkedIds(linkedIdsText);
      const dueIso = deadlineLocal ? new Date(deadlineLocal).toISOString() : undefined;

      const partPayload: WorkbookPdfPart = {
        partId,
        assignId: nextAssignId,
        teacherId,
        ...(activeBook?.id ? { bookId: activeBook.id } : {}),
        grade: grade.trim() || '12',
        semester: semester.trim() || 'HK2',
        chapter: chapter.trim() || 'Chương 3 · Từ trường',
        title: cleanTitle,
        sourceFileType,
        pdfUrl: cleanPdfUrl,
        totalPages,
        mode,
        attemptMode,
        ...(docxPins.length > 0 ? { pins: docxPins } : {}),
        ...(Object.keys(docxAnswerKey).length > 0 ? { answerKey: docxAnswerKey } : {}),
        ...(Object.keys(docxQuestionImagesMap).length > 0
          ? { questionImagesMap: docxQuestionImagesMap }
          : {}),
        ...(docxExtractedQuestions.length > 0
          ? { extractedQuestions: docxExtractedQuestions.slice(0, 120) }
          : {}),
        ...(linkedQuestionIds.length > 0 ? { linkedQuestionIds } : {}),
        ...(targetClass
          ? {
              classId: targetClass.id,
              className: targetClass.name,
              classJoinCode: targetClass.joinCode,
            }
          : {}),
        ...(dueIso ? { dueAt: dueIso, deadlineAtIso: dueIso } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        isPublished: true,
      };

      const savedId = await saveWorkbookPdfPart(partPayload);
      const link = buildWorkbookPdfPartDeepLink({ partId: savedId, assignId: nextAssignId });
      setLatestPartLink(link);
      onCopyLink(link, `part_${savedId}`);
      onNotice({
        type: 'success',
        text: editingPartId
          ? `Đã cập nhật Phần "${cleanTitle}" (${nextAssignId}) và sao chép link riêng!`
          : `Đã tạo Phần "${cleanTitle}" (${nextAssignId}) và sao chép link riêng!`,
      });
      resetForm();
      setLatestPartLink(link);
    } catch (err) {
      onNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu Phần Vở Bài Tập.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (part: WorkbookPdfPart) => {
    try {
      await saveWorkbookPdfPart({
        ...part,
        isPublished: !part.isPublished,
      });
      onNotice({
        type: 'success',
        text: !part.isPublished
          ? `Đã mở lại Phần PDF "${part.title}".`
          : `Đã tạm đóng Phần PDF "${part.title}".`,
      });
    } catch (err) {
      onNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể cập nhật trạng thái Phần PDF.',
      });
    }
  };

  const handleDeletePart = async (part: WorkbookPdfPart) => {
    try {
      await deleteWorkbookPdfPart(part.partId);
      if (editingPartId === part.partId) {
        resetForm();
      }
      onNotice({
        type: 'success',
        text: `Đã xóa Phần PDF "${part.title}".`,
      });
    } catch (err) {
      onNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xóa Phần PDF.',
      });
    }
  };

  const linkedIdsCount = parseLinkedIds(linkedIdsText).length;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white border border-indigo-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(30,27,75,0.2)]">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-indigo-700">
              <Layers className="w-3.5 h-3.5" />
              <span>Tầng 2 · Luồng PDF độc lập theo từng phần</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#1E1B4B] mt-0.5">
              Tải PDF từng phần (Tạo luồng &amp; nộp riêng)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Mỗi phần có link riêng <code className="bg-slate-100 px-1 py-0.5 rounded">/vo-bai-tap/pdf/&#123;partId&#125;</code> và nộp tách biệt từng phần tại <code className="bg-slate-100 px-1 py-0.5 rounded">pdfSubmissions</code>.
            </p>
          </div>
          {editingPartId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo phần mới</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Khối lớp</label>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900"
            >
              <option value="10">Khối 10</option>
              <option value="11">Khối 11</option>
              <option value="12">Khối 12</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Học kì</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900"
            >
              <option value="HK1">Học kì 1 (HK1)</option>
              <option value="HK2">Học kì 2 (HK2)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Số trang PDF</label>
            <input
              type="number"
              min={1}
              max={1000}
              value={totalPagesInput}
              onChange={(e) => setTotalPagesInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Chương / Chủ đề</label>
            <input
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="VD: Chương 3 · Từ trường"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tiêu đề Phần PDF
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Phần 1 · Bài 14 Từ trường (Tr. 4–16)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900"
            />
          </div>
        </div>

        <input
          ref={docxInputRef}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => void handleUploadDocx(e)}
        />

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-bold text-slate-700">
              Nguồn đề: URL PDF (Google Drive / HTTPS) hoặc Nạp file DOCX (tự tách câu &amp; ảnh)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={parsingDocx}
                onClick={() => docxInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-extrabold cursor-pointer disabled:opacity-60"
              >
                {parsingDocx ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <FileUp className="w-3 h-3" />
                )}
                <span>Nạp file DOCX (.docx)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceFileType('pdf');
                  setPdfUrl(CHAPTER3_PDF_URL);
                  setTotalPagesInput(String(CHAPTER3_TOTAL_PAGES));
                }}
                className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
              >
                Dùng PDF Chương 3 (145 tr.)
              </button>
            </div>
          </div>
          <input
            type="text"
            value={pdfUrl}
            onChange={(e) => {
              if (!e.target.value.startsWith('docx://')) setSourceFileType('pdf');
              setPdfUrl(e.target.value);
            }}
            placeholder="https://drive.google.com/file/d/.../view hoặc bấm Nạp file DOCX ở trên"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 font-mono"
          />
          {sourceFileType === 'docx' && docxExtractedQuestions.length > 0 && (
            <div className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
              Đã tách {docxExtractedQuestions.length} câu hỏi &amp; {Object.keys(docxQuestionImagesMap).length} ảnh map theo mã câu từ DOCX.
            </div>
          )}
        </div>

        {/* Mode & Attempt Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase text-slate-600">Chế độ làm bài</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('practice')}
                className={`px-2.5 py-2 rounded-lg border text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 ${
                  mode === 'practice'
                    ? 'bg-blue-50 border-[#2563EB] text-[#1D4ED8]'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Luyện tập</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('assessment');
                  setAttemptMode('once');
                }}
                className={`px-2.5 py-2 rounded-lg border text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 ${
                  mode === 'assessment'
                    ? 'bg-rose-50 border-rose-500 text-rose-800'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Kiểm tra</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase text-slate-600">Số lượt nộp phần này</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAttemptMode('unlimited')}
                className={`px-2.5 py-2 rounded-lg border text-xs font-bold cursor-pointer ${
                  attemptMode === 'unlimited'
                    ? 'bg-[#1E1B4B] border-[#1E1B4B] text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                Nhiều lần
              </button>
              <button
                type="button"
                onClick={() => setAttemptMode('once')}
                className={`px-2.5 py-2 rounded-lg border text-xs font-bold cursor-pointer flex items-center justify-center gap-1 ${
                  attemptMode === 'once'
                    ? 'bg-rose-700 border-rose-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <Lock className="w-3 h-3" />
                <span>1 lượt khóa</span>
              </button>
            </div>
          </div>
        </div>

        {/* Optional Class & Deadline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Giao cho lớp (tùy chọn)
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900"
            >
              <option value="">Tất cả học sinh có link</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.joinCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Hạn nộp (tùy chọn)
            </label>
            <input
              type="datetime-local"
              value={deadlineLocal}
              onChange={(e) => setDeadlineLocal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        {/* Optional linkedQuestionIds from 491-question bank */}
        <div className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-amber-700" />
              <span>
                Đối chiếu kho 491 câu (tùy chọn{linkedIdsCount > 0 ? ` · ${linkedIdsCount} mã` : ''})
              </span>
            </label>
            <button
              type="button"
              onClick={handleFillLinkedIdsFromFilter}
              className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-bold cursor-pointer"
            >
              Lấy {matchedPreviewQuestions.length} câu từ bộ lọc kho 491
            </button>
          </div>
          <textarea
            rows={2}
            value={linkedIdsText}
            onChange={(e) => setLinkedIdsText(e.target.value)}
            placeholder="Để trống nếu chỉ thu bài PDF + ảnh làm bài, hoặc nhập mã câu VD: B14-TN-001, B14-TN-002..."
            className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white text-xs font-mono text-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Hướng dẫn / Ghi chú cho học sinh (tùy chọn)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Làm vào vở phần PDF này và chụp ảnh bài giải nộp riêng."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setPreviewPart(buildDraftPreviewPart())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-extrabold cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Xem thử góc nhìn HS</span>
          </button>
          {editingPartId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy sửa
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSavePart()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-55 text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{editingPartId ? 'Cập nhật & Giao lại' : 'Lưu Phần & Tạo Link riêng'}</span>
          </button>
        </div>

        {latestPartLink && (
          <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 space-y-1.5">
            <div className="text-xs font-extrabold text-indigo-950">
              Link riêng cho Phần PDF (học sinh mở &amp; nộp độc lập):
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="text"
                readOnly
                value={latestPartLink}
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-mono text-slate-800"
              />
              <button
                type="button"
                onClick={() => onCopyLink(latestPartLink, 'latest_pdf_part')}
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                {copiedLinkId === 'latest_pdf_part' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedLinkId === 'latest_pdf_part' ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Created PDF Parts List */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-3 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <h3 className="text-sm font-extrabold text-[#1E1B4B] flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-700" />
            <span>Các Phần PDF độc lập đã tạo ({pdfParts.length})</span>
          </h3>
        </div>

        <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
          {pdfParts.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              Chưa có Phần PDF độc lập nào. Hãy tạo phần đầu tiên ở biểu mẫu phía trên.
            </p>
          ) : (
            pdfParts.map((part) => {
              const partLink = buildWorkbookPdfPartDeepLink({
                partId: part.partId,
                assignId: part.assignId,
              });
              const copyKey = `pdf_${part.partId}`;
              return (
                <div
                  key={part.partId}
                  className="rounded-xl border border-slate-200 p-3 space-y-2 hover:border-indigo-200 transition-colors"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-bold text-[#1E1B4B]">
                          {part.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                            part.mode === 'assessment'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                          }`}
                        >
                          {part.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                            part.attemptMode === 'once'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {part.attemptMode === 'once' ? '1 lượt nộp' : 'Nhiều lần'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Lớp {part.grade} · {part.semester} · {part.chapter} · {part.totalPages} trang
                        {part.className ? ` · ${part.className}` : ''}
                        {part.linkedQuestionIds && part.linkedQuestionIds.length > 0
                          ? ` · Đối chiếu ${part.linkedQuestionIds.length} câu kho 491`
                          : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleTogglePublish(part)}
                      className={`px-2 py-1 rounded-md text-[10px] font-extrabold cursor-pointer ${
                        part.isPublished
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {part.isPublished ? 'Đang mở' : 'Đang khóa'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    <a
                      href={part.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-indigo-700"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Mở file PDF</span>
                    </a>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onCopyLink(partLink, copyKey)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-bold cursor-pointer"
                      >
                        {copiedLinkId === copyKey ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedLinkId === copyKey ? 'Đã chép' : 'Link riêng'}</span>
                      </button>

                      {onOpenPartInStudio && (
                        <button
                          type="button"
                          onClick={() => onOpenPartInStudio(part.partId)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold cursor-pointer"
                        >
                          Ghim ô &amp; Xuất .json
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setPreviewPart(part)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Xem thử HS</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectPartForTracking(part.partId)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        Theo dõi
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLoadPartForEdit(part)}
                        aria-label="Chỉnh sửa Phần PDF"
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDeletePart(part)}
                        aria-label="Xóa Phần PDF"
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Read-only Student Preview Modal (Zero DB Writes) */}
      {previewPart && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs overflow-y-auto p-2 sm:p-5"
          onClick={() => setPreviewPart(null)}
        >
          <div
            className="max-w-6xl mx-auto rounded-2xl bg-[#FFFDF7] border-2 border-[#E2BA64] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#7B110D] text-[#FFFDF5] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                <Eye className="w-4 h-4 text-[#FDE68A]" />
                <span>Chế độ Xem thử góc nhìn Học sinh (Chỉ xem · Không ghi DB)</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPart(null)}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer"
              >
                Đóng xem thử
              </button>
            </div>
            <div className="p-3 sm:p-5">
              <StudentWorkbookPdfPartRunner
                part={previewPart}
                linkedQuestions={previewPart.extractedQuestions || []}
                studentKey={`preview_${teacherId}`}
                studentName="Học sinh xem thử"
                isTeacherPreview={true}
                onBackToWorkbookBank={() => setPreviewPart(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
