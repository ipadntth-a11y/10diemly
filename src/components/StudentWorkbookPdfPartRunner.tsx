import {
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildDriveBatchName,
  buildEssayDriveFileName,
  isRemoteHttpUrl,
  uploadEssayPhotoToDrive,
} from '../services/driveUploadService';
import {
  loadStudentPdfSubmission,
  saveStudentPdfSubmission,
} from '../services/workbookService';
import type {
  ClassRoster,
  WorkbookAnswerRecord,
  WorkbookPdfPart,
  WorkbookPdfSubmission,
  WorkbookPdfSubmissionStatus,
  WorkbookQuestion,
} from '../types';
import { compressPhotoForDrive } from '../utils/imageUtils';
import {
  buildWorkbookAnswerRecord,
  computeWorkbookSummary,
  gradeWorkbookQuestion,
  type WorkbookResponseInput,
} from '../utils/workbookGrading';
import { resolveEmbeddablePdfUrl } from '../utils/workbookParser';
import { WorkbookQuestionCard } from './WorkbookQuestionCard';

interface StudentWorkbookPdfPartRunnerProps {
  part: WorkbookPdfPart;
  linkedQuestions: WorkbookQuestion[];
  studentUid?: string | null;
  studentKey: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  activeClassRoster?: ClassRoster | null;
  isGuestMode?: boolean;
  isTeacherPreview?: boolean;
  onSubmissionSaved?: (sub: WorkbookPdfSubmission) => void;
  onBackToWorkbookBank: () => void;
}

const LOCAL_PDF_SUB_PREFIX = 'diem10_pdf_sub_v1_';

function loadLocalPdfSubmission(
  studentKey: string,
  partId: string
): WorkbookPdfSubmission | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_PDF_SUB_PREFIX}${studentKey}_${partId}`);
    return raw ? (JSON.parse(raw) as WorkbookPdfSubmission) : null;
  } catch {
    return null;
  }
}

function saveLocalPdfSubmission(
  studentKey: string,
  partId: string,
  sub: WorkbookPdfSubmission
): void {
  try {
    localStorage.setItem(`${LOCAL_PDF_SUB_PREFIX}${studentKey}_${partId}`, JSON.stringify(sub));
  } catch {
    // ignore storage quota errors
  }
}

export function StudentWorkbookPdfPartRunner({
  part,
  linkedQuestions,
  studentUid,
  studentKey,
  studentName,
  studentCode,
  classJoinCode,
  activeClassRoster,
  isGuestMode = false,
  isTeacherPreview = false,
  onSubmissionSaved,
  onBackToWorkbookBank,
}: StudentWorkbookPdfPartRunnerProps) {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [submission, setSubmission] = useState<WorkbookPdfSubmission | null>(null);
  const [textNote, setTextNote] = useState<string>('');
  const [workImageUrls, setWorkImageUrls] = useState<string[]>([]);
  const [answersMap, setAnswersMap] = useState<Record<string, WorkbookAnswerRecord>>({});
  const [draftInputs, setDraftInputs] = useState<Record<string, WorkbookResponseInput>>({});
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [savingStatus, setSavingStatus] = useState<WorkbookPdfSubmissionStatus | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const questionPhotoTargetRef = useRef<string | null>(null);

  const isLocked =
    part.attemptMode === 'once' && submission?.status === 'submitted';
  const canRevealCorrectness =
    part.mode === 'practice' || submission?.status === 'submitted';

  useEffect(() => {
    setCurrentPage(1);
    setNotice(null);
  }, [part.partId]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const localSub = loadLocalPdfSubmission(studentKey, part.partId);
      let resolved: WorkbookPdfSubmission | null = localSub;

      if (studentUid && !isGuestMode && !isTeacherPreview) {
        try {
          const cloudSub = await loadStudentPdfSubmission(studentUid, part.partId);
          if (cloudSub) {
            resolved = cloudSub;
            saveLocalPdfSubmission(studentKey, part.partId, cloudSub);
          }
        } catch (err) {
          console.warn('Could not load cloud PDF part submission:', err);
        }
      }

      if (!active) return;
      setSubmission(resolved);
      setTextNote(resolved?.textNote || '');
      setWorkImageUrls(resolved?.workImageUrls || []);
      const loadedAnswers = resolved?.answers || {};
      setAnswersMap(loadedAnswers);

      const drafts: Record<string, WorkbookResponseInput> = {};
      Object.entries(loadedAnswers).forEach(([qId, rec]) => {
        drafts[qId] = {
          selectedOption: rec.selectedOption,
          tfAnswers: rec.tfAnswers,
          textAnswer: rec.textAnswer,
          scratchpad: rec.scratchpad,
          imageUrl: rec.imageUrl,
        };
      });
      setDraftInputs(drafts);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [part.partId, studentUid, studentKey, isGuestMode, isTeacherPreview]);

  const embedUrl = useMemo(
    () => resolveEmbeddablePdfUrl(part.pdfUrl, currentPage),
    [part.pdfUrl, currentPage]
  );

  const updateDraft = useCallback(
    (questionId: string, patch: Partial<WorkbookResponseInput>) => {
      if (isLocked) return;
      setDraftInputs((prev) => ({
        ...prev,
        [questionId]: {
          ...(prev[questionId] || {}),
          ...patch,
        },
      }));
    },
    [isLocked]
  );

  const computeAnswersAndStats = useCallback(
    (overrideDrafts?: Record<string, WorkbookResponseInput>) => {
      const sourceDrafts = overrideDrafts || draftInputs;
      const nextAnswers: Record<string, WorkbookAnswerRecord> = { ...answersMap };

      linkedQuestions.forEach((q) => {
        const draft = sourceDrafts[q.id];
        if (!draft) return;
        const check = gradeWorkbookQuestion(q, draft);
        if (check.isAnswered) {
          nextAnswers[q.id] = buildWorkbookAnswerRecord(
            q,
            draft,
            part.assignId || part.partId,
            part.mode
          );
        }
      });

      const summary =
        linkedQuestions.length > 0
          ? computeWorkbookSummary(linkedQuestions, nextAnswers)
          : null;
      const accuracyPct =
        summary && summary.totalPossiblePoints > 0
          ? Math.round((summary.totalEarnedPoints / summary.totalPossiblePoints) * 1000) / 10
          : summary && summary.totalQuestions > 0
            ? Math.round((summary.totalCorrect / summary.totalQuestions) * 1000) / 10
            : undefined;

      return { nextAnswers, summary, accuracyPct };
    },
    [draftInputs, answersMap, linkedQuestions, part.assignId, part.partId, part.mode]
  );

  const handleSavePart = useCallback(
    async (nextStatus: WorkbookPdfSubmissionStatus) => {
      if (isLocked) {
        setNotice({
          type: 'error',
          text: 'Phần bài này đã nộp ở chế độ 1 lượt nên đã khóa chỉnh sửa.',
        });
        return;
      }

      const { nextAnswers, summary, accuracyPct } = computeAnswersAndStats();
      if (nextStatus === 'submitted') {
        const hasNote = textNote.trim().length > 0;
        const hasImages = workImageUrls.length > 0;
        const hasLinkedAnswers = (summary?.totalAnswered || 0) > 0;
        if (!hasNote && !hasImages && !hasLinkedAnswers) {
          setNotice({
            type: 'error',
            text: 'Em hãy tải ít nhất 1 ảnh bài làm, nhập ghi chú/đáp án, hoặc trả lời câu hỏi liên kết trước khi nộp phần này.',
          });
          return;
        }
      }

      setSavingStatus(nextStatus);
      setNotice(null);
      try {
        const submittedAtIso =
          nextStatus === 'submitted'
            ? submission?.submittedAtIso || new Date().toISOString()
            : submission?.submittedAtIso;

        const localPayload: WorkbookPdfSubmission = {
          partId: part.partId,
          teacherId: part.teacherId,
          studentId: studentUid || studentKey,
          studentName,
          ...(studentCode ? { studentCode } : {}),
          ...(classJoinCode || activeClassRoster?.joinCode
            ? { classJoinCode: classJoinCode || activeClassRoster?.joinCode }
            : {}),
          partTitle: part.title,
          mode: part.mode,
          attemptMode: part.attemptMode,
          status: nextStatus,
          ...(summary
            ? {
                score: summary.totalEarnedPoints,
                possiblePoints: summary.totalPossiblePoints,
                accuracyPct,
                correctCount: summary.totalCorrect,
                answeredCount: summary.totalAnswered,
                totalQuestions: summary.totalQuestions,
                answers: nextAnswers,
              }
            : {}),
          ...(textNote.trim() ? { textNote: textNote.trim() } : {}),
          ...(workImageUrls.length > 0 ? { workImageUrls } : {}),
          ...(typeof submission?.teacherScore === 'number'
            ? { teacherScore: submission.teacherScore }
            : {}),
          ...(submission?.teacherFeedback
            ? { teacherFeedback: submission.teacherFeedback }
            : {}),
          ...(submittedAtIso ? { submittedAtIso } : {}),
        };

        saveLocalPdfSubmission(studentKey, part.partId, localPayload);

        let savedResult = localPayload;
        if (studentUid && !isGuestMode && !isTeacherPreview) {
          savedResult = await saveStudentPdfSubmission({
            studentId: studentUid,
            part,
            studentName,
            studentCode,
            classJoinCode: classJoinCode || activeClassRoster?.joinCode,
            status: nextStatus,
            score: summary?.totalEarnedPoints,
            possiblePoints: summary?.totalPossiblePoints,
            accuracyPct,
            correctCount: summary?.totalCorrect,
            answeredCount: summary?.totalAnswered,
            totalQuestions: summary?.totalQuestions,
            answers: summary ? nextAnswers : undefined,
            textNote,
            workImageUrls,
            submittedAtIso,
          });
          saveLocalPdfSubmission(studentKey, part.partId, savedResult);
        }

        setAnswersMap(nextAnswers);
        setSubmission(savedResult);
        onSubmissionSaved?.(savedResult);

        setNotice({
          type: 'success',
          text:
            nextStatus === 'draft'
              ? `Đã lưu bản nháp riêng cho "${part.title}".`
              : part.attemptMode === 'once'
                ? `Đã nộp riêng phần "${part.title}" và khóa chỉnh sửa (1 lượt)!`
                : `Đã nộp riêng phần "${part.title}" thành công!`,
        });
      } catch (err) {
        setNotice({
          type: 'error',
          text: err instanceof Error ? err.message : 'Không thể lưu bài nộp của phần này.',
        });
      } finally {
        setSavingStatus(null);
      }
    },
    [
      isLocked,
      computeAnswersAndStats,
      textNote,
      workImageUrls,
      submission?.submittedAtIso,
      submission?.teacherScore,
      submission?.teacherFeedback,
      part,
      studentUid,
      studentKey,
      studentName,
      studentCode,
      classJoinCode,
      activeClassRoster?.joinCode,
      isGuestMode,
      isTeacherPreview,
      onSubmissionSaved,
    ]
  );

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const targetQuestionId = questionPhotoTargetRef.current;
    questionPhotoTargetRef.current = null;
    if (!file || isLocked) return;

    setUploadingPhoto(true);
    setNotice(null);
    try {
      const compressed = await compressPhotoForDrive(file);
      const uploaded = await uploadEssayPhotoToDrive({
        className: activeClassRoster?.className || classJoinCode || 'VoBaiTapPDF',
        batchName: buildDriveBatchName(part.partId, 'PDFPart'),
        fileName: buildEssayDriveFileName({
          className: activeClassRoster?.className || classJoinCode || 'Lop',
          studentCode: studentCode || 'HS',
          studentName,
          questionLabel: targetQuestionId || part.partId,
        }),
        mimeType: compressed.mimeType,
        base64: compressed.base64,
      });

      if (targetQuestionId) {
        updateDraft(targetQuestionId, { imageUrl: uploaded.fileUrl });
      } else {
        setWorkImageUrls((prev) => [...prev, uploaded.fileUrl].slice(0, 20));
      }

      setNotice({
        type: 'success',
        text: 'Đã tải ảnh bài làm lên Google Drive. Bấm "Lưu nháp" hoặc "Nộp riêng phần này" để ghi nhận.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải ảnh bài làm lên Google Drive.',
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const liveSummary = useMemo(() => {
    if (linkedQuestions.length === 0) return null;
    const { summary, accuracyPct } = computeAnswersAndStats();
    return summary ? { ...summary, accuracyPct } : null;
  }, [linkedQuestions.length, computeAnswersAndStats]);

  if (loading) {
    return (
      <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-12 flex items-center justify-center gap-3 text-sm font-bold text-[#5B4B3A]">
        <Loader2 className="w-5 h-5 animate-spin text-[#19325A]" />
        <span>Đang mở Phần PDF độc lập...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handlePhotoSelected(e)}
      />

      {/* Part Header Bar */}
      <div className="rounded-2xl bg-[#FFFDF7]/95 border border-[#C7D7F5] px-4 py-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide text-indigo-700">
            <button
              type="button"
              onClick={onBackToWorkbookBank}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 normal-case cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Về Vở bài tập 491 câu</span>
            </button>
            <span>·</span>
            <span>
              Lớp {part.grade} · {part.semester} · {part.chapter}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#162B4D] truncate">
            {part.title}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${
                part.mode === 'assessment'
                  ? 'bg-rose-50 border border-rose-200 text-rose-800'
                  : 'bg-blue-50 border border-blue-200 text-[#1D4ED8]'
              }`}
            >
              {part.mode === 'assessment' ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <BookOpen className="w-3.5 h-3.5" />
              )}
              <span>{part.mode === 'assessment' ? 'Kiểm tra chốt' : 'Luyện tập'}</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
              {part.attemptMode === 'once' ? (
                <>
                  <Lock className="w-3 h-3" />
                  <span>1 lượt nộp</span>
                </>
              ) : (
                <span>Làm lại nhiều lần</span>
              )}
            </span>

            {submission?.status === 'submitted' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Đã nộp phần này</span>
              </span>
            ) : submission?.status === 'draft' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800">
                <Clock className="w-3.5 h-3.5" />
                <span>Đang lưu bản nháp</span>
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600">
                Chưa nộp
              </span>
            )}

            {part.deadlineAtIso && (
              <span className="text-amber-800 tabular-nums">
                · Hạn: {new Date(part.deadlineAtIso).toLocaleString('vi-VN')}
              </span>
            )}
          </div>
          {part.note && <p className="text-xs text-[#5B4B3A] italic">{part.note}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isLocked && (
            <button
              type="button"
              disabled={savingStatus !== null}
              onClick={() => void handleSavePart('draft')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4C4A6] bg-white hover:bg-[#FAF3E4] text-[#4A2611] text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {savingStatus === 'draft' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Lưu nháp</span>
            </button>
          )}
          <button
            type="button"
            disabled={isLocked || savingStatus !== null}
            onClick={() => void handleSavePart('submitted')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-55 text-white text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer"
          >
            {savingStatus === 'submitted' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isLocked ? (
              <Lock className="w-4 h-4" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>
              {isLocked
                ? 'Đã nộp & Khóa (1/1 lượt)'
                : submission?.status === 'submitted'
                  ? 'Cập nhật bài nộp phần này'
                  : 'Nộp riêng phần này'}
            </span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-950'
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

      {/* Teacher Grade & Feedback Card (if graded) */}
      {(typeof submission?.teacherScore === 'number' || submission?.teacherFeedback) && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Kết quả giáo viên chấm cho phần này</span>
            </div>
            {submission.teacherFeedback && (
              <div className="text-sm text-emerald-950">{submission.teacherFeedback}</div>
            )}
          </div>
          {typeof submission.teacherScore === 'number' && (
            <div className="px-3.5 py-1.5 rounded-xl bg-white border border-emerald-300 text-base font-black text-emerald-900 tabular-nums">
              {submission.teacherScore} điểm
            </div>
          )}
        </div>
      )}

      {/* 2-Column Workspace: PDF Viewer + Independent Submission Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-4 items-start">
        {/* Left: Embedded PDF */}
        <div className="rounded-2xl bg-[#FFFDF7] border border-[#C7B89E] overflow-hidden shadow-md">
          <div className="px-4 py-2.5 bg-[#FAF3E4] border-b border-[#DFD2BA] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#162B4D]">
              <FileText className="w-4 h-4 text-indigo-700" />
              <span>
                Phiếu PDF phần này · Trang {currentPage}/{part.totalPages}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded-md bg-white border border-[#D4C4A6] disabled:opacity-40 text-[#4A2611] cursor-pointer"
                title="Trang trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={currentPage >= part.totalPages}
                onClick={() => setCurrentPage((p) => Math.min(part.totalPages, p + 1))}
                className="p-1 rounded-md bg-white border border-[#D4C4A6] disabled:opacity-40 text-[#4A2611] cursor-pointer"
                title="Trang sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <a
                href={part.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EEF2F9] hover:bg-[#DCE7F8] text-[#1D4ED8] text-xs font-bold"
              >
                <span>Mở tab mới</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <iframe
            key={`${embedUrl}-${currentPage}`}
            src={embedUrl}
            title={part.title}
            className="w-full h-[520px] sm:h-[620px] bg-white"
          />
        </div>

        {/* Right: Independent Submission Form (Work photos + Note + Optional linked 491 questions) */}
        <div className="space-y-4">
          {/* Score / Accuracy Card if linkedQuestionIds exist */}
          {liveSummary && (
            <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wide text-[#19325A]">
                <span>Chấm tự động câu hỏi liên kết ({linkedQuestions.length} câu)</span>
                <span className="tabular-nums text-emerald-800">
                  {liveSummary.totalAnswered}/{liveSummary.totalQuestions} đã chọn
                </span>
              </div>
              {canRevealCorrectness && (
                <div className="flex flex-wrap items-center gap-3 text-sm font-extrabold text-[#162B4D] tabular-nums">
                  <span>
                    Điểm phần này:{' '}
                    <strong className="text-indigo-800">
                      {liveSummary.totalEarnedPoints}/{liveSummary.totalPossiblePoints}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    Tỉ lệ đúng:{' '}
                    <strong className="text-emerald-700">
                      {liveSummary.accuracyPct ?? 0}%
                    </strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Upload Work Photos & Short Note */}
          <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-4 space-y-3.5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#162B4D]">
                  Nộp ảnh bài làm / Đáp án riêng phần này
                </h3>
                <p className="text-xs text-[#5B4B3A]">
                  Ảnh và kết quả được lưu riêng cho phần này, không gộp vào các phần khác.
                </p>
              </div>
              {!isLocked && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => {
                    questionPhotoTargetRef.current = null;
                    fileInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-55 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  <span>Tải ảnh bài làm</span>
                </button>
              )}
            </div>

            {workImageUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {workImageUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative rounded-xl border border-[#DFCFAF] bg-white p-1.5 space-y-1"
                  >
                    {isRemoteHttpUrl(url) ? (
                      <button
                        type="button"
                        onClick={() => setZoomImageUrl(url)}
                        className="w-full h-24 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center cursor-pointer"
                      >
                        <img
                          src={url}
                          alt={`Bài làm #${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : null}
                    <div className="flex items-center justify-between text-[11px] font-bold px-1">
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-700 hover:underline truncate"
                      >
                        <ImageIcon className="w-3 h-3 shrink-0" />
                        <span>Ảnh #{idx + 1}</span>
                      </a>
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={() =>
                            setWorkImageUrls((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Xóa ảnh"
                          className="text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#4A2611] mb-1">
                Đáp án gõ nhanh / Ghi chú gửi giáo viên (tùy chọn)
              </label>
              <textarea
                rows={4}
                disabled={isLocked}
                value={textNote}
                onChange={(e) => setTextNote(e.target.value)}
                placeholder="VD: Câu 1A, 2C, 3B... Hoặc ghi chú câu em còn vướng mắc."
                className="w-full px-3 py-2 rounded-xl border border-[#D6C7AC] bg-white disabled:bg-slate-50 text-sm text-[#162B4D]"
              />
            </div>
          </div>

          {/* Linked 491-Question Bank Interactive Cards (if teacher configured linkedQuestionIds) */}
          {linkedQuestions.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#19325A] px-1">
                Phiếu trả lời đối chiếu kho 491 câu ({linkedQuestions.length} câu)
              </div>
              {linkedQuestions.map((q, idx) => (
                <WorkbookQuestionCard
                  key={q.id}
                  question={q}
                  displayIndex={idx + 1}
                  totalScopedCount={linkedQuestions.length}
                  draft={draftInputs[q.id]}
                  savedRecord={answersMap[q.id]}
                  isLocked={isLocked}
                  isSubmittedLocked={isLocked}
                  canRevealCorrectness={canRevealCorrectness}
                  showComparisonFeedback={submission?.status === 'submitted'}
                  effectiveMode={part.mode}
                  requireWorkImageForTLN={false}
                  isSaving={false}
                  isUploadingPhoto={uploadingPhoto}
                  onJumpToPdfPage={(p) => setCurrentPage(Math.min(part.totalPages, Math.max(1, p)))}
                  onUpdateDraft={updateDraft}
                  onSaveSingle={() => void handleSavePart('draft')}
                  onTriggerPhotoUpload={(item) => {
                    if (isLocked) return;
                    questionPhotoTargetRef.current = item.id;
                    fileInputRef.current?.click();
                  }}
                  onZoomImage={(url) => setZoomImageUrl(url)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {zoomImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setZoomImageUrl(null)}
        >
          <img
            src={zoomImageUrl}
            alt="Ảnh bài làm phóng to"
            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
