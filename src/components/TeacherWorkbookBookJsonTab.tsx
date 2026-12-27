import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileJson,
  Filter,
  Image as ImageIcon,
  Loader2,
  Search,
  Upload,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useMemo, useRef, useState } from 'react';
import { saveWorkbookBook } from '../services/workbookService';
import type { WorkbookBook, WorkbookQuestion, WorkbookQuestionType } from '../types';
import {
  buildCanonicalWorkbookBookJson,
  buildMissingImagesCsv,
  buildMissingImagesTextList,
  downloadTextFile,
  isQuestionSuspectedMissingImage,
  resolveWorkbookQuestionImages,
  slugifyBookFileName,
} from '../utils/workbookImages';
import {
  parseWorkbookQuestionsFromCsv,
  parseWorkbookQuestionsFromJson,
} from '../utils/workbookParser';
import { MathText } from './MathText';

interface TeacherWorkbookBookJsonTabProps {
  teacherId: string;
  activeBook: WorkbookBook | undefined;
  onNotice: (notice: { type: 'success' | 'error'; text: string }) => void;
}

export function TeacherWorkbookBookJsonTab({
  teacherId,
  activeBook,
  onNotice,
}: TeacherWorkbookBookJsonTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [lessonFilter, setLessonFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | WorkbookQuestionType>('all');
  const [onlyMissingImage, setOnlyMissingImage] = useState(false);
  const [copiedMissingList, setCopiedMissingList] = useState(false);

  // Re-import 1 JSON/CSV file state (replace or merge scoped strictly to activeBook)
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importStrategy, setImportStrategy] = useState<'merge' | 'replace'>('merge');
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const questions = activeBook?.questions || [];

  const lessons = useMemo(
    () => Array.from(new Set(questions.map((q) => q.lesson))),
    [questions]
  );

  const stats = useMemo(() => {
    let tn = 0;
    let ds = 0;
    let tln = 0;
    let withKey = 0;
    let withImage = 0;
    let missingImage = 0;

    questions.forEach((q) => {
      if (q.type === 'TN') tn += 1;
      else if (q.type === 'DS') ds += 1;
      else tln += 1;

      const keyStr = Array.isArray(q.answerKey)
        ? q.answerKey.length > 0
          ? 'OK'
          : ''
        : String(q.answerKey || '').trim();
      if (keyStr && keyStr.toUpperCase() !== 'PENDING') {
        withKey += 1;
      }

      if (resolveWorkbookQuestionImages(q).length > 0) {
        withImage += 1;
      } else if (isQuestionSuspectedMissingImage(q)) {
        missingImage += 1;
      }
    });

    return { total: questions.length, tn, ds, tln, withKey, withImage, missingImage };
  }, [questions]);

  const missingImageQuestions = useMemo(
    () => questions.filter((q) => isQuestionSuspectedMissingImage(q)),
    [questions]
  );

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      if (lessonFilter !== 'all' && q.lesson !== lessonFilter) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (onlyMissingImage && !isQuestionSuspectedMissingImage(q)) return false;
      if (!qLower) return true;
      return (
        q.id.toLowerCase().includes(qLower) ||
        q.prompt.toLowerCase().includes(qLower) ||
        q.topic.toLowerCase().includes(qLower) ||
        String(q.page).includes(qLower)
      );
    });
  }, [questions, lessonFilter, typeFilter, onlyMissingImage, searchQuery]);

  if (!activeBook) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm font-semibold text-slate-600">
        Chưa chọn quyển vở bài tập nào.
      </div>
    );
  }

  const handleExportCanonicalJson = () => {
    const payload = buildCanonicalWorkbookBookJson(activeBook);
    const filename = `${slugifyBookFileName(activeBook.title, activeBook.id)}_Chuan.json`;
    downloadTextFile(
      filename,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    onNotice({
      type: 'success',
      text: `Đã xuất 1 file JSON chuẩn (${activeBook.questions.length} câu hỏi + đáp án): ${filename}`,
    });
  };

  const handleExportMissingCsv = () => {
    const source = onlyMissingImage ? filteredQuestions : missingImageQuestions;
    if (source.length === 0) {
      onNotice({ type: 'success', text: 'Không có câu nghi thiếu hình nào để xuất.' });
      return;
    }
    const csv = buildMissingImagesCsv(source);
    const filename = `${slugifyBookFileName(activeBook.title, activeBook.id)}_ThieuHinh.csv`;
    downloadTextFile(filename, csv, 'text/csv;charset=utf-8');
    onNotice({
      type: 'success',
      text: `Đã xuất danh sách ${source.length} câu nghi thiếu hình (kèm mã câu & số trang PDF).`,
    });
  };

  const handleCopyMissingList = async () => {
    if (missingImageQuestions.length === 0) return;
    try {
      await navigator.clipboard.writeText(buildMissingImagesTextList(missingImageQuestions));
      setCopiedMissingList(true);
      onNotice({
        type: 'success',
        text: `Đã sao chép ${missingImageQuestions.length} mã câu + số trang nghi thiếu hình.`,
      });
      window.setTimeout(() => setCopiedMissingList(false), 1800);
    } catch {
      onNotice({ type: 'error', text: 'Trình duyệt chặn sao chép clipboard. Hãy dùng nút Xuất CSV.' });
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setImportText(text);
    setImportFormat(file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json');
    setShowImportPanel(true);
  };

  const handleApplyImport = async () => {
    if (!importText.trim()) {
      onNotice({ type: 'error', text: 'Vui lòng chọn file hoặc dán nội dung JSON / CSV.' });
      return;
    }
    setImporting(true);
    setImportWarnings([]);
    try {
      const parsed =
        importFormat === 'json'
          ? parseWorkbookQuestionsFromJson(importText)
          : parseWorkbookQuestionsFromCsv(importText);

      setImportWarnings(parsed.warnings);

      let nextQuestions: WorkbookQuestion[];
      if (importStrategy === 'replace') {
        nextQuestions = parsed.questions;
      } else {
        const map = new Map<string, WorkbookQuestion>();
        activeBook.questions.forEach((q) => map.set(q.id, q));
        parsed.questions.forEach((q) => map.set(q.id, q));
        nextQuestions = Array.from(map.values());
      }

      await saveWorkbookBook({
        ...activeBook,
        teacherId,
        questions: nextQuestions,
        questionCount: nextQuestions.length,
        isPublished: true,
      });

      onNotice({
        type: 'success',
        text:
          importStrategy === 'replace'
            ? `Đã thay thế toàn bộ quyển "${activeBook.title}" bằng ${nextQuestions.length} câu từ file ${importFormat.toUpperCase()} (không ảnh hưởng các khối/chương khác).`
            : `Đã gộp ${parsed.questions.length} câu vào quyển "${activeBook.title}" (tổng ${nextQuestions.length} câu, không ảnh hưởng các khối/chương khác).`,
      });
      setImportText('');
      setShowImportPanel(false);
    } catch (err) {
      onNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể nạp file JSON/CSV.',
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.csv,application/json,text/csv"
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />

      {/* Unified Single-Book Overview & Action Toolbar */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
              Dữ liệu hợp nhất 1 file JSON duy nhất · Khối {activeBook.grade} · {activeBook.semester}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#1E1B4B]">
              {activeBook.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-600 tabular-nums">
              <span>Tổng: <strong>{stats.total}</strong> câu</span>
              <span>TN: <strong>{stats.tn}</strong></span>
              <span>DS: <strong>{stats.ds}</strong></span>
              <span>TLN: <strong>{stats.tln}</strong></span>
              <span className="text-emerald-700">Có đáp án: <strong>{stats.withKey}/{stats.total}</strong></span>
              <span className="text-blue-700">Có ảnh: <strong>{stats.withImage}</strong></span>
              <span className={stats.missingImage > 0 ? 'text-amber-700 font-extrabold' : 'text-slate-500'}>
                Nghi thiếu hình: <strong>{stats.missingImage}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCanonicalJson}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer shadow-xs transition-colors"
            >
              <FileJson className="w-4 h-4 shrink-0" />
              <span>Xuất 1 file JSON chuẩn</span>
            </button>

            <button
              type="button"
              onClick={() => setShowImportPanel((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              <Upload className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span>Nạp lại 1 file JSON / CSV</span>
            </button>
          </div>
        </div>

        {/* Inline Re-import Panel (Scoped Strictly to activeBook) */}
        {showImportPanel && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/55 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-[#1E3A8A]">
                Nạp lại dữ liệu cho đúng quyển: &ldquo;{activeBook.title}&rdquo; (không ảnh hưởng các khối/chương khác)
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-blue-300 text-[#1D4ED8] text-xs font-bold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Chọn file .json / .csv</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-800">
              <div className="inline-flex items-center gap-2">
                <span>Định dạng:</span>
                <select
                  value={importFormat}
                  onChange={(e) => setImportFormat(e.target.value as 'json' | 'csv')}
                  className="px-2 py-1 rounded border border-slate-300 bg-white text-xs font-bold"
                >
                  <option value="json">JSON chuẩn</option>
                  <option value="csv">CSV</option>
                </select>
              </div>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="bookJsonImportStrategy"
                  checked={importStrategy === 'merge'}
                  onChange={() => setImportStrategy('merge')}
                />
                <span>Gộp theo mã câu (cập nhật ảnh/đáp án)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="bookJsonImportStrategy"
                  checked={importStrategy === 'replace'}
                  onChange={() => setImportStrategy('replace')}
                />
                <span>Thay thế toàn bộ quyển này</span>
              </label>
            </div>

            <textarea
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='Dán nội dung file JSON ({ "questions": [...] } hoặc [...]) hoặc CSV có cột id, lesson, type, page, topic, prompt, answerKey, imageUrl...'
              className="w-full px-3 py-2 rounded-lg border border-blue-200 bg-white font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
            />

            {importWarnings.length > 0 && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900 space-y-0.5 max-h-24 overflow-y-auto">
                {importWarnings.slice(0, 8).map((w, idx) => (
                  <div key={idx}>• {w}</div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportPanel(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={importing || !importText.trim()}
                onClick={() => void handleApplyImport()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {importStrategy === 'replace'
                    ? 'Áp dụng thay thế quyển này'
                    : 'Áp dụng gộp vào quyển này'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Filter & Missing-Image Audit Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã câu, nội dung, trang..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
              />
            </div>

            <select
              value={lessonFilter}
              onChange={(e) => setLessonFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700"
            >
              <option value="all">Tất cả bài ({lessons.length})</option>
              {lessons.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-xs font-bold">
              {(['all', 'TN', 'DS', 'TLN'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2 py-1 rounded-md cursor-pointer ${
                    typeFilter === t
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'all' ? 'Tất cả' : t}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyMissingImage((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                onlyMissingImage
                  ? 'bg-amber-600 border-amber-700 text-white'
                  : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Câu nghi thiếu hình ({stats.missingImage})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={missingImageQuestions.length === 0}
              onClick={() => void handleCopyMissingList()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 text-xs font-bold text-slate-700 cursor-pointer"
            >
              {copiedMissingList ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedMissingList ? 'Đã chép mã câu' : 'Chép DS thiếu hình'}</span>
            </button>

            <button
              type="button"
              disabled={missingImageQuestions.length === 0}
              onClick={handleExportMissingCsv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-45 text-xs font-bold text-amber-900 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất CSV thiếu hình</span>
            </button>
          </div>
        </div>
      </div>

      {/* Compact Question Bank Table */}
      <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-600 tabular-nums">
          <span>Đang hiển thị {filteredQuestions.length} / {questions.length} câu hỏi</span>
          <span className="text-[11px] font-medium text-slate-500">
            Trường JSON chuẩn: id, lesson, type, page, topic, prompt, options/subQuestions, answerKey, imageUrl
          </span>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 font-extrabold whitespace-nowrap">Mã câu</th>
                <th className="px-2 py-2 font-extrabold whitespace-nowrap">Loại</th>
                <th className="px-2 py-2 font-extrabold whitespace-nowrap text-center">Trang</th>
                <th className="px-3 py-2 font-extrabold min-w-[260px]">Nội dung</th>
                <th className="px-2.5 py-2 font-extrabold whitespace-nowrap">Hình ảnh</th>
                <th className="px-3 py-2 font-extrabold whitespace-nowrap">Đáp án</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredQuestions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 font-semibold">
                    Không có câu hỏi nào khớp bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredQuestions.slice(0, 200).map((q) => {
                  const imgs = resolveWorkbookQuestionImages(q);
                  const isMissing = isQuestionSuspectedMissingImage(q);
                  const keyLabel = Array.isArray(q.answerKey)
                    ? q.answerKey.map((b) => (b ? 'Đ' : 'S')).join('-')
                    : String(q.answerKey || '').trim() || 'PENDING';
                  return (
                    <tr
                      key={q.id}
                      className={isMissing ? 'bg-amber-50/35 hover:bg-amber-50/70' : 'hover:bg-slate-50/70'}
                    >
                      <td className="px-3 py-2 font-black text-[#2563EB] tabular-nums whitespace-nowrap align-top">
                        {q.id}
                        <div className="text-[10px] font-semibold text-slate-500 max-w-[140px] truncate">
                          {q.lesson}
                        </div>
                      </td>
                      <td className="px-2 py-2 font-bold text-slate-700 whitespace-nowrap align-top">
                        {q.type}
                      </td>
                      <td className="px-2 py-2 font-bold text-slate-700 tabular-nums text-center whitespace-nowrap align-top">
                        Tr.{q.page}
                      </td>
                      <td className="px-3 py-2 text-slate-800 align-top">
                        <div className="line-clamp-2">
                          <MathText text={q.prompt} />
                        </div>
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap align-top">
                        {imgs.length > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]">
                            <ImageIcon className="w-3 h-3" />
                            {imgs.length} ảnh
                          </span>
                        ) : isMissing ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[11px]">
                            <AlertTriangle className="w-3 h-3" />
                            Thiếu hình
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-800 tabular-nums align-top max-w-[140px] truncate">
                        {keyLabel}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {filteredQuestions.length > 200 && (
          <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] font-semibold text-slate-600">
            Hiển thị 200 câu đầu để tối ưu tốc độ. Hãy lọc theo bài / tìm mã câu hoặc nhấn &ldquo;Xuất 1 file JSON chuẩn&rdquo; để xem toàn bộ {filteredQuestions.length} câu.
          </div>
        )}
      </div>
    </div>
  );
}
