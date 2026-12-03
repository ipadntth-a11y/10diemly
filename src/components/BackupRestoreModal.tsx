import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileJson,
  GraduationCap,
  Loader2,
  MessageSquare,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  importTeacherBackupJson,
  type BackupSummary,
  type ImportBackupResult,
  type TeacherBackupFile,
} from '../services/backupService';
import { extractFriendlyFirestoreError } from '../services/firestoreService';

interface BackupRestoreModalProps {
  teacherId: string;
  fileName: string;
  payload: TeacherBackupFile;
  summary: BackupSummary;
  exporting: boolean;
  onExportNow: () => void;
  onChooseAnotherFile: () => void;
  onClose: () => void;
}

export function BackupRestoreModal({
  teacherId,
  fileName,
  payload,
  summary,
  exporting,
  onExportNow,
  onChooseAnotherFile,
  onClose,
}: BackupRestoreModalProps) {
  const [includeClasses, setIncludeClasses] = useState(summary.classCount > 0);
  const [includeExams, setIncludeExams] = useState(summary.examCount > 0);
  const [includeSubmissions, setIncludeSubmissions] = useState(summary.submissionCount > 0);
  const [includeReferences, setIncludeReferences] = useState(summary.referenceCount > 0);
  const [includeMessages, setIncludeMessages] = useState(summary.messageCount > 0);

  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ImportBackupResult | null>(null);

  const nothingSelected =
    !includeClasses &&
    !includeExams &&
    !includeSubmissions &&
    !includeReferences &&
    !includeMessages;

  const formattedDate = summary.exportedAt
    ? (() => {
        const d = new Date(summary.exportedAt);
        return Number.isNaN(d.getTime()) ? summary.exportedAt : d.toLocaleString('vi-VN');
      })()
    : '';

  const handleStartRestore = async () => {
    if (nothingSelected || importing) return;
    setImporting(true);
    setErrorMsg(null);
    setProgressText('Đang chuẩn bị khôi phục dữ liệu...');
    try {
      const res = await importTeacherBackupJson(teacherId, payload, {
        includeClasses,
        includeExams,
        includeSubmissions,
        includeReferences,
        includeMessages,
        onProgress: setProgressText,
      });
      setResult(res);
    } catch (err) {
      setErrorMsg(extractFriendlyFirestoreError(err));
    } finally {
      setImporting(false);
      setProgressText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white border border-[#FDE68A] rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] border-b border-[#FDE68A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#FCD34D] text-[#B45309] flex items-center justify-center shrink-0">
              <FileJson className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg font-semibold text-[#1E1B4B] truncate">
                Khôi phục dữ liệu từ file JSON
              </h2>
              <p className="text-xs text-[#78350F] truncate" title={fileName}>
                {fileName}
                {formattedDate ? ` · Xuất lúc ${formattedDate}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#78350F] hover:bg-white/70 disabled:opacity-40 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {summary.sourceTeacherEmail && (
            <div className="text-xs text-[#4A615A] bg-[#F8FAF9] border border-[#DAE5E0] rounded-xl px-3.5 py-2.5">
              Bản sao lưu được xuất từ tài khoản:{' '}
              <span className="font-semibold text-[#0D221D]">{summary.sourceTeacherEmail}</span>
            </div>
          )}

          {result ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0F6D4F] shrink-0 mt-0.5" />
                <div className="text-sm text-[#0D221D] space-y-1">
                  <div className="font-semibold text-[#0F4C3F]">
                    Khôi phục hoàn tất!
                  </div>
                  <p className="text-xs text-[#3A524A] leading-relaxed">
                    Đã đồng bộ{' '}
                    <strong>{result.classesCount}</strong> lớp học,{' '}
                    <strong>{result.studentsCount}</strong> học sinh,{' '}
                    <strong>{result.examsCount}</strong> đề kiểm tra
                    {result.submissionsCount > 0 ? `, ${result.submissionsCount} bài đã nộp` : ''}
                    {result.referencesCount > 0 ? `, ${result.referencesCount} học liệu chuẩn AI` : ''}
                    {result.messagesCount > 0 ? `, ${result.messagesCount} tin nhắn` : ''}
                    . Toàn bộ danh sách và liên kết lớp đã tự động cập nhật trên giao diện.
                  </p>
                </div>
              </div>

              {result.warnings.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#FDF8EB] border border-[#EAD8A6] space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8A630D]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Lưu ý ({result.warnings.length} mục cần chú ý)</span>
                  </div>
                  <ul className="list-disc pl-5 text-xs text-[#78350F] space-y-0.5 max-h-32 overflow-y-auto">
                    {result.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#597169]">
                  Chọn dữ liệu muốn khôi phục
                </div>

                <label
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                    summary.classCount === 0
                      ? 'opacity-50 bg-slate-50 border-slate-200'
                      : includeClasses
                        ? 'bg-[#EFF7F3] border-[#0F4C3F]/40 cursor-pointer'
                        : 'bg-white border-[#DAE5E0] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      disabled={summary.classCount === 0 || importing}
                      checked={includeClasses}
                      onChange={(e) => setIncludeClasses(e.target.checked)}
                      className="w-4 h-4 accent-[#0F4C3F]"
                    />
                    <GraduationCap className="w-4 h-4 text-[#0F4C3F] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0D221D]">
                        Lớp học &amp; Danh sách học sinh
                      </div>
                      <div className="text-xs text-[#597169]">
                        Bao gồm mã lớp, mã học sinh và thông tin phụ huynh
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#0F4C3F] tabular-nums shrink-0">
                    {summary.classCount} lớp · {summary.studentCount} HS
                  </span>
                </label>

                <label
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                    summary.examCount === 0
                      ? 'opacity-50 bg-slate-50 border-slate-200'
                      : includeExams
                        ? 'bg-[#FDF8EB] border-[#D97706]/50 cursor-pointer'
                        : 'bg-white border-[#DAE5E0] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      disabled={summary.examCount === 0 || importing}
                      checked={includeExams}
                      onChange={(e) => setIncludeExams(e.target.checked)}
                      className="w-4 h-4 accent-[#B45309]"
                    />
                    <BookOpen className="w-4 h-4 text-[#B45309] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0D221D]">
                        Đề kiểm tra &amp; Kho câu hỏi
                      </div>
                      <div className="text-xs text-[#597169]">
                        Giữ nguyên đáp án, lời giải, thang điểm và phân lớp giao đề
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#92400E] tabular-nums shrink-0">
                    {summary.examCount} đề
                  </span>
                </label>

                <label
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                    summary.submissionCount === 0
                      ? 'opacity-50 bg-slate-50 border-slate-200'
                      : includeSubmissions
                        ? 'bg-[#EFF7F3]/70 border-[#0F4C3F]/30 cursor-pointer'
                        : 'bg-white border-[#DAE5E0] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      disabled={summary.submissionCount === 0 || importing}
                      checked={includeSubmissions}
                      onChange={(e) => setIncludeSubmissions(e.target.checked)}
                      className="w-4 h-4 accent-[#0F4C3F]"
                    />
                    <ClipboardCheck className="w-4 h-4 text-[#0F6D4F] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0D221D]">
                        Bài đã nộp &amp; Bảng điểm
                      </div>
                      <div className="text-xs text-[#597169]">
                        Khôi phục điểm chi tiết, nhận xét GV và nhật ký học sinh
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#0F4C3F] tabular-nums shrink-0">
                    {summary.submissionCount} bài
                  </span>
                </label>

                {summary.referenceCount > 0 && (
                  <label
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                      includeReferences
                        ? 'bg-[#F8FAF9] border-[#0F4C3F]/30'
                        : 'bg-white border-[#DAE5E0]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        disabled={importing}
                        checked={includeReferences}
                        onChange={(e) => setIncludeReferences(e.target.checked)}
                        className="w-4 h-4 accent-[#0F4C3F]"
                      />
                      <BookMarked className="w-4 h-4 text-[#0F4C3F] shrink-0" />
                      <span className="text-sm font-medium text-[#0D221D]">
                        Kho tài liệu chuẩn AI
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#4A615A] tabular-nums shrink-0">
                      {summary.referenceCount} tài liệu
                    </span>
                  </label>
                )}

                {summary.messageCount > 0 && (
                  <label
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                      includeMessages
                        ? 'bg-[#F8FAF9] border-[#0F4C3F]/30'
                        : 'bg-white border-[#DAE5E0]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        disabled={importing}
                        checked={includeMessages}
                        onChange={(e) => setIncludeMessages(e.target.checked)}
                        className="w-4 h-4 accent-[#0F4C3F]"
                      />
                      <MessageSquare className="w-4 h-4 text-[#8A630D] shrink-0" />
                      <span className="text-sm font-medium text-[#0D221D]">
                        Tin nhắn phụ huynh đã lưu
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#4A615A] tabular-nums shrink-0">
                      {summary.messageCount} tin
                    </span>
                  </label>
                )}
              </div>

              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#78350F] leading-relaxed">
                Gợi ý: Bạn có thể bấm <strong>Sao lưu trước</strong> để tải bản dự phòng hiện tại về máy trước khi ghi đè hoặc gộp dữ liệu mới.
              </div>
            </>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {errorMsg}
            </div>
          )}

          {importing && progressText && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] text-xs font-medium text-[#0F4C3F]">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{progressText}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F8FAF9] border-t border-[#DAE5E0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {!result && (
              <>
                <button
                  type="button"
                  disabled={importing || exporting}
                  onClick={onExportNow}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DAE5E0] bg-white hover:bg-[#FDF8EB] text-xs font-semibold text-[#0D221D] disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#B45309]" />
                  <span>{exporting ? 'Đang xuất...' : 'Sao lưu trước'}</span>
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={onChooseAnotherFile}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DAE5E0] bg-white hover:bg-slate-50 text-xs font-medium text-[#4A615A] disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Chọn file khác</span>
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {result ? (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-sm font-semibold cursor-pointer"
              >
                Hoàn tất
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={importing}
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4A615A] hover:text-[#0D221D] disabled:opacity-40 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  disabled={importing || nothingSelected}
                  onClick={() => void handleStartRestore()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {importing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{importing ? 'Đang khôi phục...' : 'Khôi phục dữ liệu ngay'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
