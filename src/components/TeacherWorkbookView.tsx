import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  FileSpreadsheet,
  Filter,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildDefaultVatLi12Chuong3WorkbookBook,
  CHAPTER3_TOTAL_PAGES,
  countAnsweredWorkbookQuestions,
  DEFAULT_WORKBOOK_BOOK_ID,
  TEACHER_ANSWER_KEY_PDF_URL,
  VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS,
} from '../data/vatLi12Chuong3WorkbookSample';
import { isRemoteHttpUrl } from '../services/driveUploadService';
import {
  deleteWorkbookAssignment,
  ensureSampleWorkbookBookForTeacher,
  getStudentWorkbookForTeacher,
  saveWorkbookAssignment,
  saveWorkbookBook,
  subscribeTeacherWorkbookAssignments,
  subscribeTeacherWorkbookBooks,
  subscribeTeacherWorkbookPdfParts,
  subscribeTeacherWorkbookPdfProgress,
  subscribeTeacherWorkbookProgress,
  syncDefaultChapter3BookWithOfficialKeys,
  upgradeCanonicalChapter3Book,
} from '../services/workbookService';
import type {
  ClassRoster,
  Classroom,
  StudentWorkbookDoc,
  WorkbookAssignment,
  WorkbookAssignmentMode,
  WorkbookBook,
  WorkbookConductLevel,
  WorkbookGapAlertFlag,
  WorkbookPdfPart,
  WorkbookPdfProgressSummary,
  WorkbookProgressSummary,
  WorkbookQuestion,
  WorkbookQuestionType,
} from '../types';
import { evaluateWorkbookConductAndAlerts } from '../utils/competencyTrack';
import {
  buildDefaultAssignmentPolicy,
  computeModeScoresSummary,
  computeTopMissedQuestions,
  evaluateWorkbookGapAlert,
} from '../utils/workbookGrading';
import {
  buildWorkbookDeepLink,
  filterQuestionsForAssignment,
  parseWorkbookAnswerKeyPatches,
  parseWorkbookQuestionsFromCsv,
  parseWorkbookQuestionsFromJson,
  SAMPLE_WORKBOOK_CSV_TEMPLATE,
} from '../utils/workbookParser';
import {
  buildCanonicalWorkbookBookJson,
  buildMissingImagesCsv,
  downloadTextFile,
  isQuestionSuspectedMissingImage,
  resolveWorkbookQuestionImages,
  slugifyBookFileName,
} from '../utils/workbookImages';
import { MathText } from './MathText';
import { TeacherCompetencyPanel } from './TeacherCompetencyPanel';
import { TeacherInteractiveWorkbookStudio } from './TeacherInteractiveWorkbookStudio';
import { TeacherWorkbookBookJsonTab } from './TeacherWorkbookBookJsonTab';
import { TeacherWorkbookPdfPartsPanel } from './TeacherWorkbookPdfPartsPanel';
import { TeacherWorkbookPdfTrackingSection } from './TeacherWorkbookPdfTrackingSection';

interface TeacherWorkbookViewProps {
  teacherId: string;
  classes: Classroom[];
  rosters: ClassRoster[];
}

type TeacherWorkbookSubTab =
  | 'assign'
  | 'interactive_studio'
  | 'book_json'
  | 'tracking'
  | 'competency';
type StudentTrackingStatus = 'submitted' | 'in_progress' | 'not_started';

interface TrackingRow {
  key: string;
  studentUid?: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  status: StudentTrackingStatus;
  answeredCount: number;
  totalQuestions: number;
  earnedPoints: number;
  possiblePoints: number;
  needsReviewCount: number;
  practiceScorePct: number | null;
  assessmentScorePct: number | null;
  practiceAnsweredCount: number;
  assessmentAnsweredCount: number;
  gap: number | null;
  gapFlag: WorkbookGapAlertFlag;
  gapLabel: string;
  gapHint: string;
  unansweredQuestionIds: string[];
  wrongQuestionIds: string[];
  conductLevel: WorkbookConductLevel;
  conductReasons: string[];
  awayCount: number;
}

export function TeacherWorkbookView({
  teacherId,
  classes,
  rosters,
}: TeacherWorkbookViewProps) {
  const [subTab, setSubTab] = useState<TeacherWorkbookSubTab>('assign');
  const [trackingTier, setTrackingTier] = useState<'bank_491' | 'pdf_parts'>('bank_491');
  const [selectedPdfPartIdForTracking, setSelectedPdfPartIdForTracking] = useState<string>('');
  const [selectedStudioPartId, setSelectedStudioPartId] = useState<string | null>(null);
  const [onlyMissingImagePreview, setOnlyMissingImagePreview] = useState(false);
  const [books, setBooks] = useState<WorkbookBook[]>([]);
  const [assignments, setAssignments] = useState<WorkbookAssignment[]>([]);
  const [progressRows, setProgressRows] = useState<WorkbookProgressSummary[]>([]);
  const [pdfParts, setPdfParts] = useState<WorkbookPdfPart[]>([]);
  const [pdfProgressRows, setPdfProgressRows] = useState<WorkbookPdfProgressSummary[]>([]);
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
  const [createdDeepLink, setCreatedDeepLink] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  // Import JSON / CSV modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importMode, setImportMode] = useState<'csv' | 'json'>('csv');
  const [importText, setImportText] = useState('');
  const [importTargetBookTitle, setImportTargetBookTitle] = useState(
    'Vở bài tập Vật lí 12 HK2 · Chương 3 (Bổ sung)'
  );
  const [importMergeIntoSelected, setImportMergeIntoSelected] = useState(true);
  const [importAsKeyPatchOnly, setImportAsKeyPatchOnly] = useState(false);
  const [syncingDefaultBank, setSyncingDefaultBank] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const importFileRef = useRef<HTMLInputElement | null>(null);

  // Tracking dashboard state
  const [selectedAssignId, setSelectedAssignId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentTrackingStatus>('all');
  const [gapFilter, setGapFilter] = useState<'all' | WorkbookGapAlertFlag>('all');
  const [conductFilter, setConductFilter] = useState<'all' | WorkbookConductLevel>('all');
  const [searchStudent, setSearchStudent] = useState('');
  const [viewingStudentModal, setViewingStudentModal] = useState<{
    studentName: string;
    studentCode?: string;
    loading: boolean;
    error?: string;
    workbookDoc: StudentWorkbookDoc | null;
    assignment: WorkbookAssignment;
  } | null>(null);

  // Bootstrap sample workbook & live Firestore listeners
  useEffect(() => {
    if (!teacherId) return;
    let active = true;
    setLoading(true);

    ensureSampleWorkbookBookForTeacher(teacherId).catch((err) => {
      console.warn('Sample workbook ensure warning:', err);
    });

    const unsubBooks = subscribeTeacherWorkbookBooks(teacherId, (rows) => {
      if (!active) return;
      const normalizedRows = rows.map(upgradeCanonicalChapter3Book);
      const list =
        normalizedRows.length > 0
          ? normalizedRows
          : [buildDefaultVatLi12Chuong3WorkbookBook(teacherId)];
      setBooks(list);
      setSelectedBookId((prev) => (prev && list.some((b) => b.id === prev) ? prev : list[0].id));
      setLoading(false);
    });

    const unsubAssigns = subscribeTeacherWorkbookAssignments(teacherId, (rows) => {
      if (!active) return;
      setAssignments(rows);
      setSelectedAssignId((prev) => (prev && rows.some((a) => a.id === prev) ? prev : rows[0]?.id || ''));
    });

    const unsubProgress = subscribeTeacherWorkbookProgress(teacherId, (rows) => {
      if (!active) return;
      setProgressRows(rows);
    });

    const unsubPdfParts = subscribeTeacherWorkbookPdfParts(teacherId, (rows) => {
      if (!active) return;
      setPdfParts(rows);
    });

    const unsubPdfProgress = subscribeTeacherWorkbookPdfProgress(teacherId, (rows) => {
      if (!active) return;
      setPdfProgressRows(rows);
    });

    return () => {
      active = false;
      unsubBooks();
      unsubAssigns();
      unsubProgress();
      unsubPdfParts();
      unsubPdfProgress();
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

  const previewMissingImageQuestions = useMemo(
    () => matchedPreviewQuestions.filter(isQuestionSuspectedMissingImage),
    [matchedPreviewQuestions]
  );

  const displayedPreviewQuestions = useMemo(
    () => (onlyMissingImagePreview ? previewMissingImageQuestions : matchedPreviewQuestions),
    [onlyMissingImagePreview, previewMissingImageQuestions, matchedPreviewQuestions]
  );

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

      setCreatedDeepLink(deepLink);
      setSelectedAssignId(assignId);
      handleCopyLink(deepLink, assignId);
      setNotice({
        type: 'success',
        text: `Đã tạo bài giao "${assignment.title}" (${assignment.questionIds.length} câu) và sao chép link vào bộ nhớ tạm!`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu bài giao Vở bài tập.',
      });
    } finally {
      setSavingAssignment(false);
    }
  };

  const handleImportFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setImportText(text);
    if (file.name.toLowerCase().endsWith('.json')) {
      setImportMode('json');
    } else {
      setImportMode('csv');
    }
  };

  const handleSyncOfficialChapter3Bank = async () => {
    setSyncingDefaultBank(true);
    setNotice(null);
    try {
      const synced = await syncDefaultChapter3BookWithOfficialKeys(teacherId);
      setSelectedBookId(synced.id);
      const stats = countAnsweredWorkbookQuestions(synced.questions || []);
      setNotice({
        type: 'success',
        text: `Đã đồng bộ bộ chuẩn ${synced.questionCount} câu (${CHAPTER3_TOTAL_PAGES} trang PDF) · Có đáp án chấm tự động: ${stats.withValidKey}/${stats.total} câu.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể đồng bộ bộ 491 câu & đáp án chính thức.',
      });
    } finally {
      setSyncingDefaultBank(false);
    }
  };

  const handleExecuteImport = async () => {
    if (!importText.trim()) {
      setNotice({ type: 'error', text: 'Vui lòng tải file hoặc dán nội dung JSON / CSV.' });
      return;
    }
    setImporting(true);
    setImportWarnings([]);
    setNotice(null);
    try {
      if (importAsKeyPatchOnly && activeBook) {
        const { patches, warnings } = parseWorkbookAnswerKeyPatches(importText, importMode);
        const patchMap = new Map(patches.map((p) => [p.id, p]));
        let updatedCount = 0;
        const patchedQuestions = activeBook.questions.map((q) => {
          const patch = patchMap.get(q.id);
          if (!patch) return q;
          updatedCount += 1;
          return {
            ...q,
            answerKey: patch.answerKey,
            ...(patch.tolerance !== undefined ? { tolerance: patch.tolerance } : {}),
            ...(patch.unit !== undefined ? { unit: patch.unit } : {}),
            ...(patch.explanation !== undefined ? { explanation: patch.explanation } : {}),
            ...(patch.points !== undefined ? { points: patch.points } : {}),
          };
        });
        const unmatchedWarnings = patches
          .filter((p) => !activeBook.questions.some((q) => q.id === p.id))
          .slice(0, 10)
          .map((p) => `Không tìm thấy mã câu "${p.id}" trong quyển đang chọn.`);
        setImportWarnings([...warnings, ...unmatchedWarnings]);

        await saveWorkbookBook({
          ...activeBook,
          teacherId,
          questions: patchedQuestions,
          questionCount: patchedQuestions.length,
          isPublished: true,
        });
        const stats = countAnsweredWorkbookQuestions(patchedQuestions);
        setNotice({
          type: 'success',
          text: `Đã cập nhật đáp án cho ${updatedCount}/${patches.length} câu trong "${activeBook.title}" (Đã có đáp án: ${stats.withValidKey}/${stats.total}).`,
        });
        setShowImportModal(false);
        setImportText('');
        return;
      }

      const parsed =
        importMode === 'json'
          ? parseWorkbookQuestionsFromJson(importText)
          : parseWorkbookQuestionsFromCsv(importText);

      setImportWarnings(parsed.warnings);

      if (importMergeIntoSelected && activeBook) {
        const mergedMap = new Map<string, WorkbookQuestion>();
        activeBook.questions.forEach((q) => mergedMap.set(q.id, q));
        parsed.questions.forEach((q) => mergedMap.set(q.id, q));
        const mergedQuestions = Array.from(mergedMap.values());
        await saveWorkbookBook({
          ...activeBook,
          teacherId,
          questions: mergedQuestions,
          questionCount: mergedQuestions.length,
          isPublished: true,
        });
        setNotice({
          type: 'success',
          text: `Đã nạp ${parsed.questions.length} câu hỏi vào quyển "${activeBook.title}" (tổng ${mergedQuestions.length} câu).`,
        });
      } else {
        const newBookId = `WB_${Date.now().toString(36)}`;
        const first = parsed.questions[0];
        await saveWorkbookBook({
          id: newBookId,
          teacherId,
          title: importTargetBookTitle.trim() || `Vở bài tập Vật lí ${first.grade}`,
          grade: first.grade || '12',
          semester: first.semester || 'HK2',
          chapter: first.chapter || 'Chương mới',
          questions: parsed.questions,
          questionCount: parsed.questions.length,
          isPublished: true,
        });
        setSelectedBookId(newBookId);
        setNotice({
          type: 'success',
          text: `Đã tạo quyển vở mới với ${parsed.questions.length} câu hỏi.`,
        });
      }
      setShowImportModal(false);
      setImportText('');
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể phân tích dữ liệu JSON/CSV.',
      });
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadCsvTemplate = () => {
    const blob = new Blob(['\uFEFF' + SAMPLE_WORKBOOK_CSV_TEMPLATE], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau_vo_bai_tap_10diemly.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const trackedAssignment = useMemo(
    () => assignments.find((a) => a.id === selectedAssignId) || assignments[0] || null,
    [assignments, selectedAssignId]
  );

  const trackedBook = useMemo(() => {
    if (!trackedAssignment) return activeBook;
    return (
      books.find((b) => b.id === trackedAssignment.bookId) ||
      buildDefaultVatLi12Chuong3WorkbookBook(teacherId)
    );
  }, [trackedAssignment, books, activeBook, teacherId]);

  const assignmentQuestions = useMemo(() => {
    if (!trackedAssignment || !trackedBook) return [];
    const idSet = new Set(trackedAssignment.questionIds);
    return trackedBook.questions.filter((q) => idSet.has(q.id));
  }, [trackedAssignment, trackedBook]);

  const trackingRows = useMemo<TrackingRow[]>(() => {
    if (!trackedAssignment) return [];
    const targetIds = new Set(trackedAssignment.questionIds);
    const relevantProgress = progressRows.filter((p) => p.bookId === trackedAssignment.bookId);

    const rosterForClass = trackedAssignment.classJoinCode
      ? rosters.find(
          (r) =>
            r.joinCode.trim().toUpperCase() ===
            trackedAssignment.classJoinCode!.trim().toUpperCase()
        )
      : trackedAssignment.classId
        ? rosters.find((r) => r.classId === trackedAssignment.classId)
        : undefined;

    const totalPossible = assignmentQuestions.reduce(
      (sum, q) => sum + (Number(q.points) || (q.type === 'DS' ? 1 : 0.25)),
      0
    );

    const rowsMap = new Map<string, TrackingRow>();

    const dueIso = trackedAssignment.dueAt || trackedAssignment.deadlineAtIso;

    // Seed from roster entries so students who haven't opened link appear as "Chưa làm"
    if (rosterForClass) {
      rosterForClass.studentEntries.forEach((entry) => {
        const key = entry.linkedUid || `code_${entry.studentCode || entry.id}`;
        const evalRes = evaluateWorkbookConductAndAlerts({
          totalQuestions: trackedAssignment.questionIds.length,
          answeredCount: 0,
          correctCount: 0,
          status: 'not_started',
          dueAtIso: dueIso,
        });
        rowsMap.set(key, {
          key,
          studentUid: entry.linkedUid,
          studentName: entry.fullName,
          studentCode: entry.studentCode,
          classJoinCode: rosterForClass.joinCode,
          status: 'not_started',
          answeredCount: 0,
          totalQuestions: trackedAssignment.questionIds.length,
          earnedPoints: 0,
          possiblePoints: Math.round(totalPossible * 100) / 100,
          needsReviewCount: 0,
          practiceScorePct: null,
          assessmentScorePct: null,
          practiceAnsweredCount: 0,
          assessmentAnsweredCount: 0,
          gap: null,
          gapFlag: 'insufficient_data',
          gapLabel: 'Chưa đủ dữ liệu đối chiếu',
          gapHint: 'Học sinh chưa có đủ tối thiểu 5 câu ở cả 2 chế độ.',
          unansweredQuestionIds: [],
          wrongQuestionIds: [],
          conductLevel: evalRes.conductLevel,
          conductReasons: evalRes.conductReasons,
          awayCount: 0,
        });
      });
    }

    const activeAssignMode: WorkbookAssignmentMode =
      trackedAssignment.mode === 'assessment' ? 'assessment' : 'practice';
    const bookQuestions = trackedBook?.questions || [];

    // Overlay real student workbook progress
    relevantProgress.forEach((prog) => {
      const modeOutcomes =
        activeAssignMode === 'assessment'
          ? prog.questionOutcomesByMode?.assessment || prog.questionOutcomes || {}
          : prog.questionOutcomesByMode?.practice || prog.questionOutcomes || {};
      const answeredInScope = Object.entries(modeOutcomes).filter(([qId]) =>
        targetIds.has(qId)
      );
      const isSubmitted = prog.submittedAssignIds?.includes(trackedAssignment.id);
      const isInProgress =
        !isSubmitted &&
        (prog.inProgressAssignIds?.includes(trackedAssignment.id) || answeredInScope.length > 0);

      // If assignment targets a specific class, include students of that class OR students who touched this assignId
      if (
        trackedAssignment.classJoinCode &&
        prog.classJoinCode &&
        prog.classJoinCode.trim().toUpperCase() !==
          trackedAssignment.classJoinCode.trim().toUpperCase() &&
        !isSubmitted &&
        !isInProgress
      ) {
        return;
      }

      const status: StudentTrackingStatus = isSubmitted
        ? 'submitted'
        : isInProgress
          ? 'in_progress'
          : 'not_started';

      const earnedInScope = answeredInScope.reduce(
        (acc, [, outcome]) => acc + (Number(outcome.earnedPoints) || 0),
        0
      );
      const reviewCount = answeredInScope.filter(([, outcome]) => outcome.needsTeacherReview).length;
      const unansweredIds =
        status === 'not_started'
          ? []
          : trackedAssignment.questionIds.filter((qId) => !modeOutcomes[qId]);
      const wrongIds = answeredInScope
        .filter(([, outcome]) => !outcome.isCorrect && !outcome.needsTeacherReview)
        .map(([qId]) => qId);
      const correctInScope = answeredInScope.filter(([, outcome]) => outcome.isCorrect).length;

      // Compute 2-column Practice vs Assessment percentages + Gap Alert
      const computedModeScores = computeModeScoresSummary(
        bookQuestions,
        prog.questionOutcomesByMode,
        prog.questionOutcomes
      );
      const practiceAnsweredCount =
        typeof prog.practiceAnsweredCount === 'number'
          ? prog.practiceAnsweredCount
          : computedModeScores.practiceAnsweredCount;
      const assessmentAnsweredCount =
        typeof prog.assessmentAnsweredCount === 'number'
          ? prog.assessmentAnsweredCount
          : computedModeScores.assessmentAnsweredCount;
      const practiceScorePct =
        practiceAnsweredCount > 0
          ? typeof prog.practiceScorePct === 'number'
            ? Math.round(prog.practiceScorePct)
            : computedModeScores.practiceScorePct
          : null;
      const assessmentScorePct =
        assessmentAnsweredCount > 0
          ? typeof prog.assessmentScorePct === 'number'
            ? Math.round(prog.assessmentScorePct)
            : computedModeScores.assessmentScorePct
          : null;

      const gapEval = evaluateWorkbookGapAlert({
        practiceScorePct,
        assessmentScorePct,
        practiceAnsweredCount,
        assessmentAnsweredCount,
      });

      const conductEval = evaluateWorkbookConductAndAlerts({
        totalQuestions: trackedAssignment.questionIds.length,
        answeredCount: answeredInScope.length,
        correctCount: correctInScope,
        unansweredCount: unansweredIds.length,
        wrongCount: wrongIds.length,
        status,
        dueAtIso: dueIso,
        awayCount: prog.awayCount || 0,
      });

      // Match existing roster row by UID or studentCode
      let matchKey = prog.studentUid;
      if (!rowsMap.has(matchKey) && prog.studentCode) {
        const codeKey = `code_${prog.studentCode}`;
        if (rowsMap.has(codeKey)) matchKey = codeKey;
      }

      rowsMap.set(matchKey, {
        key: matchKey,
        studentUid: prog.studentUid,
        studentName: prog.studentName,
        studentCode: prog.studentCode,
        classJoinCode: prog.classJoinCode,
        status,
        answeredCount: answeredInScope.length,
        totalQuestions: trackedAssignment.questionIds.length,
        earnedPoints: Math.round(earnedInScope * 100) / 100,
        possiblePoints: Math.round(totalPossible * 100) / 100,
        needsReviewCount: reviewCount,
        practiceScorePct,
        assessmentScorePct,
        practiceAnsweredCount,
        assessmentAnsweredCount,
        gap: gapEval.gap,
        gapFlag: gapEval.flag,
        gapLabel: gapEval.label,
        gapHint: gapEval.hint,
        unansweredQuestionIds: unansweredIds,
        wrongQuestionIds: wrongIds,
        conductLevel: prog.conductLevel || conductEval.conductLevel,
        conductReasons:
          prog.conductReasons && prog.conductReasons.length > 0
            ? prog.conductReasons
            : conductEval.conductReasons,
        awayCount: prog.awayCount || 0,
      });
    });

    const rank: Record<StudentTrackingStatus, number> = {
      submitted: 0,
      in_progress: 1,
      not_started: 2,
    };

    return Array.from(rowsMap.values()).sort(
      (a, b) => rank[a.status] - rank[b.status] || a.studentName.localeCompare(b.studentName, 'vi')
    );
  }, [trackedAssignment, trackedBook, progressRows, rosters, assignmentQuestions]);

  const filteredTrackingRows = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    return trackingRows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (gapFilter !== 'all' && r.gapFlag !== gapFilter) return false;
      if (conductFilter !== 'all' && r.conductLevel !== conductFilter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        (r.studentCode || '').toLowerCase().includes(q)
      );
    });
  }, [trackingRows, statusFilter, gapFilter, conductFilter, searchStudent]);

  const topMissedStats = useMemo(() => {
    if (!trackedAssignment || !trackedBook) return [];
    const activeAssignMode: WorkbookAssignmentMode =
      trackedAssignment.mode === 'assessment' ? 'assessment' : 'practice';
    const relevantProgress = progressRows
      .filter((p) => p.bookId === trackedAssignment.bookId)
      .map((p) => ({
        ...p,
        questionOutcomes:
          activeAssignMode === 'assessment'
            ? p.questionOutcomesByMode?.assessment || p.questionOutcomes
            : p.questionOutcomesByMode?.practice || p.questionOutcomes,
      }));
    return computeTopMissedQuestions(
      trackedAssignment,
      trackedBook.questions,
      relevantProgress
    );
  }, [trackedAssignment, trackedBook, progressRows]);

  const blankCountsByQuestion = useMemo(() => {
    const countsMap = new Map<string, number>();
    trackingRows.forEach((r) => {
      if (r.status === 'not_started') return;
      r.unansweredQuestionIds.forEach((qId) => {
        countsMap.set(qId, (countsMap.get(qId) || 0) + 1);
      });
    });
    return countsMap;
  }, [trackingRows]);

  const statusCounts = useMemo(() => {
    let submitted = 0;
    let inProgress = 0;
    let notStarted = 0;
    let highGap = 0;
    let lowBoth = 0;
    let consistentHigh = 0;
    let goodConduct = 0;
    let slowWeak = 0;
    let poorConduct = 0;
    trackingRows.forEach((r) => {
      if (r.status === 'submitted') submitted += 1;
      else if (r.status === 'in_progress') inProgress += 1;
      else notStarted += 1;
      if (r.gapFlag === 'high_gap') highGap += 1;
      else if (r.gapFlag === 'low_both') lowBoth += 1;
      else if (r.gapFlag === 'consistent_high') consistentHigh += 1;
      if (r.conductLevel === 'good') goodConduct += 1;
      else if (r.conductLevel === 'slow_weak') slowWeak += 1;
      else poorConduct += 1;
    });
    return {
      submitted,
      inProgress,
      notStarted,
      total: trackingRows.length,
      highGap,
      lowBoth,
      consistentHigh,
      goodConduct,
      slowWeak,
      poorConduct,
    };
  }, [trackingRows]);

  const poorConductStudents = useMemo(
    () => trackingRows.filter((r) => r.conductLevel === 'poor_conduct'),
    [trackingRows]
  );

  const handleExportDepartmentReportCsv = () => {
    if (!trackedAssignment) return;
    const escapeCsv = (val: unknown) => {
      const str = String(val ?? '');
      if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'STT',
      'Ho va ten',
      'Ma HS',
      'Lop',
      'Bai giao',
      'Che do bai giao',
      'Trang thai',
      'So cau da lam',
      'Tong cau',
      'Diem bai giao',
      'Diem toi da',
      'Diem Luyen tap (%)',
      'So cau Luyen tap',
      'Diem Kiem tra (%)',
      'So cau Kiem tra',
      'Chenh lech (LT - KT)',
      'Canh bao chenh lech',
      'Goi y can thiep',
    ];

    const modeLabel =
      trackedAssignment.mode === 'assessment' ? 'Kiểm tra chốt' : 'Luyện tập';

    const lines = [headers.map(escapeCsv).join(',')];
    filteredTrackingRows.forEach((r, idx) => {
      const statusText =
        r.status === 'submitted'
          ? 'Đã nộp'
          : r.status === 'in_progress'
            ? 'Đang làm dở'
            : 'Chưa làm';
      lines.push(
        [
          idx + 1,
          r.studentName,
          r.studentCode || '',
          r.classJoinCode || trackedAssignment.className || '',
          trackedAssignment.title,
          modeLabel,
          statusText,
          r.answeredCount,
          r.totalQuestions,
          r.earnedPoints,
          r.possiblePoints,
          r.practiceScorePct !== null ? `${r.practiceScorePct}%` : '',
          r.practiceAnsweredCount,
          r.assessmentScorePct !== null ? `${r.assessmentScorePct}%` : '',
          r.assessmentAnsweredCount,
          r.gap !== null ? `${r.gap >= 0 ? '+' : ''}${r.gap}%` : '',
          r.gapLabel,
          r.gapHint,
        ]
          .map(escapeCsv)
          .join(',')
      );
    });

    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao_cao_to_chuyen_mon_${trackedAssignment.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenStudentWorkbook = async (row: TrackingRow) => {
    if (!trackedAssignment || !row.studentUid) {
      setNotice({
        type: 'error',
        text: 'Học sinh này chưa đăng nhập tài khoản Google để mở vở cá nhân.',
      });
      return;
    }

    setViewingStudentModal({
      studentName: row.studentName,
      studentCode: row.studentCode,
      loading: true,
      workbookDoc: null,
      assignment: trackedAssignment,
    });

    try {
      const docData = await getStudentWorkbookForTeacher(
        row.studentUid,
        trackedAssignment.bookId
      );
      setViewingStudentModal({
        studentName: row.studentName,
        studentCode: row.studentCode,
        loading: false,
        workbookDoc: docData,
        assignment: trackedAssignment,
      });
    } catch (err) {
      setViewingStudentModal({
        studentName: row.studentName,
        studentCode: row.studentCode,
        loading: false,
        error:
          err instanceof Error
            ? err.message
            : 'Không thể tải vở cá nhân của học sinh này.',
        workbookDoc: null,
        assignment: trackedAssignment,
      });
    }
  };

  const handleQuickExportActiveBookJson = () => {
    if (!activeBook) {
      setNotice({ type: 'error', text: 'Chưa chọn quyển Vở bài tập để xuất JSON.' });
      return;
    }
    const payload = buildCanonicalWorkbookBookJson(activeBook);
    const filename = `${slugifyBookFileName(activeBook.title, activeBook.id)}.json`;
    downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    setNotice({
      type: 'success',
      text: `Đã xuất 1 file JSON chuẩn (${payload.questionCount} câu): ${filename}`,
    });
  };

  const handleExportPreviewMissingImages = () => {
    if (previewMissingImageQuestions.length === 0) return;
    const csv = buildMissingImagesCsv(previewMissingImageQuestions);
    const filename = `cau-nghi-thieu-hinh-${slugifyBookFileName(activeBook?.title || 'vo-bai-tap', activeBook?.id || 'book')}.csv`;
    downloadTextFile(filename, csv, 'text/csv;charset=utf-8');
    setNotice({
      type: 'success',
      text: `Đã xuất danh sách ${previewMissingImageQuestions.length} câu nghi thiếu hình kèm số trang (${filename}).`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.18)] flex flex-col gap-4">
        <div className="min-w-0 space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-[#2563EB]">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Vở bài tập điện tử &amp; Giao bài theo Link</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] leading-snug">
            Quản lý Vở bài tập, Tạo Link Giao bài &amp; Theo dõi Kết quả
          </h1>
          <p className="text-sm text-slate-600">
            Chọn nhanh phạm vi trang/bài, phát link 1 chạm{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">/vo-bai-tap</code> và theo dõi từng học sinh.
          </p>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pt-3 border-t border-slate-100 min-w-0">
          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <a
              href={TEACHER_ANSWER_KEY_PDF_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Bảng đáp án GV (PDF)</span>
            </a>

            <button
              type="button"
              disabled={syncingDefaultBank}
              onClick={() => void handleSyncOfficialChapter3Bank()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 text-emerald-900 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-4 h-4 text-emerald-700 shrink-0 ${syncingDefaultBank ? 'animate-spin' : ''}`} />
              <span>Đồng bộ {VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.length} câu &amp; Đáp án</span>
            </button>

            <button
              type="button"
              onClick={handleQuickExportActiveBookJson}
              disabled={!activeBook}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-60 text-indigo-900 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              <FileJson className="w-4 h-4 text-indigo-700 shrink-0" />
              <span>Xuất 1 file JSON chuẩn</span>
            </button>

            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              <Upload className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span>Import JSON / CSV</span>
            </button>
          </div>

          {/* Sub-tab switcher */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200 max-w-full min-w-0">
            <button
              type="button"
              onClick={() => setSubTab('assign')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                subTab === 'assign'
                  ? 'bg-[#2563EB] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Giao bài &amp; Tạo Link
            </button>
            <button
              type="button"
              onClick={() => setSubTab('interactive_studio')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                subTab === 'interactive_studio'
                  ? 'bg-[#19325A] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vở tương tác (Ghim PDF)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('book_json')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                subTab === 'book_json'
                  ? 'bg-[#1E1B4B] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kho câu hỏi &amp; 1 file JSON ({activeBook?.questionCount || 0})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('tracking')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                subTab === 'tracking'
                  ? 'bg-[#2563EB] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Theo dõi &amp; Chữa bài ({assignments.length + pdfParts.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('competency')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                subTab === 'competency'
                  ? 'bg-[#9333EA] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Năng lực &amp; Cảnh báo
            </button>
          </div>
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
          <span>Đang tải kho Vở bài tập điện tử...</span>
        </div>
      ) : subTab === 'assign' ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-5 items-start">
          {/* Left Column (Tier 1 Default: 491-Question Bank + AI Auto-Grading + Missing Image Diagnostics) */}
          <div className="space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#2563EB]">
                  Tầng 1 (Mặc định · Dữ liệu chuẩn cho AI &amp; Chấm nhanh)
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#1E1B4B] flex items-center gap-2 mt-0.5">
                  <Link2 className="w-5 h-5 text-[#2563EB]" />
                  <span>Cấu hình phạm vi giao bài nhanh (Kho 491 câu)</span>
                </h2>
              </div>
              <span className="text-xs font-bold text-slate-600 tabular-nums text-right">
                {activeBook?.questionCount || 0} câu · Đã có đáp án:{' '}
                <span className={activeBookAnsweredStats.pendingCount > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                  {activeBookAnsweredStats.withValidKey}/{activeBookAnsweredStats.total}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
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

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tên nhiệm vụ giao bài
                </label>
                <input
                  type="text"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="VD: Bài tập Từ trường (Trang 4–10)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Giao cho lớp (tùy chọn)
                </label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900"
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
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Từ trang (fromPage)
                </label>
                <input
                  type="number"
                  min={1}
                  value={fromPageInput}
                  onChange={(e) => setFromPageInput(e.target.value)}
                  placeholder="VD: 4"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Đến trang (toPage)
                </label>
                <input
                  type="number"
                  min={1}
                  value={toPageInput}
                  onChange={(e) => setToPageInput(e.target.value)}
                  placeholder="VD: 10"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Từ mã câu (tùy chọn)
                </label>
                <input
                  type="text"
                  value={fromCodeInput}
                  onChange={(e) => setFromCodeInput(e.target.value)}
                  placeholder="VD: B14-TN-001"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Đến mã câu (tùy chọn)
                </label>
                <input
                  type="text"
                  value={toCodeInput}
                  onChange={(e) => setToCodeInput(e.target.value)}
                  placeholder="VD: B16-TLN-001"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            {/* Lessons Checkboxes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Lọc theo Bài học (để trống = chọn tất cả)</span>
                </span>
                {selectedLessons.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedLessons([])}
                    className="text-[#2563EB] underline cursor-pointer"
                  >
                    Bỏ chọn
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {lessonsInActiveBook.map((lesson) => {
                  const active = selectedLessons.includes(lesson);
                  return (
                    <button
                      key={lesson}
                      type="button"
                      onClick={() => toggleLesson(lesson)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {lesson}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Types */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Dạng câu hỏi
                </label>
                <div className="flex items-center gap-2">
                  {(['TN', 'DS', 'TLN'] as const).map((t) => {
                    const active = selectedTypes.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleType(t)}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1E1B4B] border-[#1E1B4B] text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Hạn nộp (tùy chọn)
                </label>
                <input
                  type="datetime-local"
                  value={deadlineLocal}
                  onChange={(e) => setDeadlineLocal(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Dặn dò học sinh (tùy chọn)
              </label>
              <input
                type="text"
                value={assignNote}
                onChange={(e) => setAssignNote(e.target.value)}
                placeholder="VD: Các em chụp ảnh lời giải câu TLN gửi kèm trước 21h tối nay."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            {/* Assignment Mode Selector: Practice vs Assessment */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#1E1B4B]">
                Chế độ giao bài &amp; Quy tắc chấm điểm
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAssignMode('practice')}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    assignMode === 'practice'
                      ? 'bg-blue-50 border-[#2563EB] ring-1 ring-[#2563EB]'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#1E1B4B]">
                    <BookOpen className="w-4 h-4 text-[#2563EB]" />
                    <span>Luyện tập (Practice)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Làm lại nhiều lần · Hiện gợi ý chi tiết · Cộng XP nhẹ, không ghi đè điểm kiểm tra.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setAssignMode('assessment')}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    assignMode === 'assessment'
                      ? 'bg-rose-50 border-rose-500 ring-1 ring-rose-500'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#1E1B4B]">
                    <ShieldCheck className="w-4 h-4 text-rose-600" />
                    <span>Kiểm tra chốt (Assessment)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Nộp tối đa 1 lượt · Ẩn gợi ý khi đang làm · Ghi nhận vào cột Điểm Kiểm tra (%).
                  </p>
                </button>
              </div>

              {assignMode === 'assessment' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Thời lượng làm bài (phút)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={durationMinutesInput}
                      onChange={(e) => setDurationMinutesInput(e.target.value)}
                      placeholder="VD: 45"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requireWorkImageForTLN}
                        onChange={(e) => setRequireWorkImageForTLN(e.target.checked)}
                        className="rounded"
                      />
                      <span>Bắt buộc ảnh bài làm cho câu TLN</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-bold text-slate-700 tabular-nums">
                Phạm vi đã chọn:{' '}
                <span className="text-[#2563EB]">{matchedPreviewQuestions.length} câu hỏi</span>
              </div>
              <button
                type="button"
                disabled={savingAssignment || matchedPreviewQuestions.length === 0}
                onClick={() => void handleCreateAssignment()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-sm font-bold shadow-xs cursor-pointer transition-colors"
              >
                {savingAssignment ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Lưu &amp; Tạo Link Giao bài</span>
              </button>
            </div>

            {createdDeepLink && (
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 space-y-2">
                <div className="text-xs font-extrabold text-[#1E3A8A]">
                  Link giao bài đã sẵn sàng để gửi qua Zalo / Classroom:
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={createdDeepLink}
                    className="flex-1 px-3 py-2 rounded-lg border border-blue-200 bg-white text-xs font-mono text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyLink(createdDeepLink, 'latest')}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    {copiedLinkId === 'latest' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedLinkId === 'latest' ? 'Đã sao chép' : 'Sao chép Link'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Live Matched Question Preview & Existing 491-Bank Links */}
          <div className="space-y-5">
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-3 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h3 className="text-sm font-extrabold text-[#1E1B4B]">
                  Xem trước câu hỏi khớp bộ lọc ({displayedPreviewQuestions.length}/{matchedPreviewQuestions.length})
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOnlyMissingImagePreview((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                      onlyMissingImagePreview
                        ? 'bg-amber-500 border-amber-500 text-white'
                        : previewMissingImageQuestions.length > 0
                          ? 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>Câu nghi thiếu hình ({previewMissingImageQuestions.length})</span>
                  </button>
                  {previewMissingImageQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportPreviewMissingImages}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      <Download className="w-3 h-3 shrink-0" />
                      <span>Xuất DS</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {displayedPreviewQuestions.length === 0 ? (
                  <div className="py-8 text-center text-xs font-semibold text-slate-500">
                    {onlyMissingImagePreview
                      ? 'Không phát hiện câu nào nghi thiếu hình trong phạm vi lọc này.'
                      : 'Không có câu hỏi nào nằm trong bộ lọc này.'}
                  </div>
                ) : (
                  displayedPreviewQuestions.map((q) => {
                    const keyLabel = Array.isArray(q.answerKey)
                      ? q.answerKey.map((b) => (b ? 'Đ' : 'S')).join('-')
                      : String(q.answerKey || '').trim() || 'PENDING';
                    const isPendingKey = keyLabel.toUpperCase() === 'PENDING';
                    const missingImage = isQuestionSuspectedMissingImage(q);
                    const hasImage = resolveWorkbookQuestionImages(q).length > 0;
                    return (
                      <div
                        key={q.id}
                        className={`rounded-xl border p-3 space-y-1.5 ${
                          missingImage
                            ? 'border-amber-200 bg-amber-50/40'
                            : 'border-slate-200 bg-[#FFFDF9]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span className="text-[#2563EB] tabular-nums">{q.id}</span>
                          <span className="text-slate-500 tabular-nums">
                            {q.type} · Tr.{q.page} · {q.points}đ
                          </span>
                        </div>
                        <div className="text-xs text-slate-800 line-clamp-2">
                          <MathText text={q.prompt} />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold max-w-full truncate ${
                              isPendingKey
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            ĐA: {keyLabel}
                          </span>
                          {missingImage ? (
                            <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              Thiếu hình · Tr.{q.page}
                            </span>
                          ) : hasImage ? (
                            <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                              <ImageIcon className="w-3 h-3 shrink-0" />
                              Có ảnh
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-3 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
              <h3 className="text-sm font-extrabold text-[#1E1B4B]">
                Link bài tập đã tạo ({assignments.length})
              </h3>
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                {assignments.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Chưa có link bài tập nào. Hãy nhấn &ldquo;Lưu &amp; Tạo Link Giao bài&rdquo; ở bên trái.
                  </p>
                ) : (
                  assignments.map((a) => {
                    const link = buildWorkbookDeepLink({
                      book: a.bookId,
                      fromPage: a.fromPage,
                      toPage: a.toPage,
                      assignId: a.id,
                    });
                    return (
                      <div
                        key={a.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs sm:text-sm font-bold text-[#1E1B4B] truncate">
                              {a.title}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                                a.mode === 'assessment'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                              }`}
                            >
                              {a.mode === 'assessment' ? 'Kiểm tra chốt' : 'Luyện tập'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {a.questionIds.length} câu
                            {a.className ? ` · Lớp ${a.className}` : ''}
                            {a.fromPage ? ` · Tr.${a.fromPage}–${a.toPage || 'cuối'}` : ''}
                            {a.mode === 'assessment' && a.policy?.durationMinutes
                              ? ` · ${a.policy.durationMinutes} phút`
                              : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyLink(link, a.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#2563EB] text-xs font-bold cursor-pointer"
                          >
                            {copiedLinkId === a.id ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedLinkId === a.id ? 'Đã chép' : 'Link'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAssignId(a.id);
                              setSubTab('tracking');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            Theo dõi
                          </button>
                          <button
                            type="button"
                            aria-label="Xóa bài giao"
                            onClick={() => void deleteWorkbookAssignment(a.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
          </div>

          {/* Right Column (Tier 2 Independent: Tải PDF từng phần & Nộp riêng từng phần) */}
          <TeacherWorkbookPdfPartsPanel
            teacherId={teacherId}
            activeBook={activeBook}
            matchedPreviewQuestions={matchedPreviewQuestions}
            classes={classes}
            pdfParts={pdfParts}
            copiedLinkId={copiedLinkId}
            onCopyLink={handleCopyLink}
            onSelectPartForTracking={(partId) => {
              setSelectedPdfPartIdForTracking(partId);
              setTrackingTier('pdf_parts');
              setSubTab('tracking');
            }}
            onOpenPartInStudio={(partId) => {
              setSelectedStudioPartId(partId);
              setSubTab('interactive_studio');
            }}
            onNotice={setNotice}
          />
        </div>
      ) : subTab === 'interactive_studio' ? (
        <TeacherInteractiveWorkbookStudio
          teacherId={teacherId}
          classes={classes}
          pdfParts={pdfParts}
          initialPart={pdfParts.find((p) => p.partId === selectedStudioPartId) || null}
          onPartSaved={(savedId) => setSelectedStudioPartId(savedId)}
        />
      ) : subTab === 'book_json' ? (
        <TeacherWorkbookBookJsonTab
          teacherId={teacherId}
          activeBook={activeBook}
          onNotice={setNotice}
        />
      ) : subTab === 'competency' ? (
        <TeacherCompetencyPanel teacherId={teacherId} onNotice={setNotice} />
      ) : (
        /* Tracking & Classroom Remediation Tab */
        <div className="space-y-5">
          {/* 2-Tier Tracking Switcher */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.12)] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-bold text-slate-600">
              Chọn luồng theo dõi kết quả:
            </div>
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setTrackingTier('bank_491')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  trackingTier === 'bank_491'
                    ? 'bg-[#2563EB] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tầng 1 · Kho 491 câu theo assignId ({assignments.length})
              </button>
              <button
                type="button"
                onClick={() => setTrackingTier('pdf_parts')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  trackingTier === 'pdf_parts'
                    ? 'bg-indigo-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tầng 2 · PDF từng phần theo partId ({pdfParts.length})
              </button>
            </div>
          </div>

          {trackingTier === 'pdf_parts' ? (
            <TeacherWorkbookPdfTrackingSection
              pdfParts={pdfParts}
              pdfProgressRows={pdfProgressRows}
              rosters={rosters}
              initialPartId={selectedPdfPartIdForTracking}
              copiedLinkId={copiedLinkId}
              onCopyLink={handleCopyLink}
              onNotice={setNotice}
            />
          ) : assignments.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
              <ClipboardCheck className="w-9 h-9 text-slate-400 mx-auto" />
              <div className="text-base font-bold text-slate-800">
                Chưa có bài giao Vở bài tập nào để theo dõi
              </div>
              <button
                type="button"
                onClick={() => setSubTab('assign')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo bài giao đầu tiên</span>
              </button>
            </div>
          ) : (
            <>
              {/* Assignment Picker & Summary Stats */}
              <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Chọn bài giao theo assignId
                    </label>
                    <select
                      value={trackedAssignment?.id || ''}
                      onChange={(e) => setSelectedAssignId(e.target.value)}
                      className="w-full md:max-w-lg px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-[#1E1B4B]"
                    >
                      {assignments.map((a) => (
                        <option key={a.id} value={a.id}>
                          [{a.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}] {a.title} (
                          {a.questionIds.length} câu
                          {a.className ? ` · Lớp ${a.className}` : ''})
                        </option>
                      ))}
                    </select>
                  </div>

                  {trackedAssignment && (
                    <div className="flex flex-wrap items-center gap-2 self-start md:self-end">
                      <button
                        type="button"
                        onClick={handleExportDepartmentReportCsv}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Xuất CSV / Báo cáo tổ chuyên môn</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyLink(
                            buildWorkbookDeepLink({
                              book: trackedAssignment.bookId,
                              fromPage: trackedAssignment.fromPage,
                              toPage: trackedAssignment.toPage,
                              assignId: trackedAssignment.id,
                            }),
                            `track_${trackedAssignment.id}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-[#2563EB] text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
                      >
                        {copiedLinkId === `track_${trackedAssignment.id}` ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                        <span>
                          {copiedLinkId === `track_${trackedAssignment.id}`
                            ? 'Đã sao chép link'
                            : 'Sao chép Link bài giao'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Clean 4-column status metrics + Gap Alert summary */}
                <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100 tabular-nums">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
                    <div className="text-xs font-semibold text-slate-500">Tổng học sinh</div>
                    <div className="text-xl font-extrabold text-slate-900 mt-0.5">
                      {statusCounts.total}
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5">
                    <div className="text-xs font-semibold text-emerald-800">Đã nộp</div>
                    <div className="text-xl font-extrabold text-emerald-900 mt-0.5">
                      {statusCounts.submitted}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5">
                    <div className="text-xs font-semibold text-amber-800">Đang làm dở</div>
                    <div className="text-xl font-extrabold text-amber-900 mt-0.5">
                      {statusCounts.inProgress}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <div className="text-xs font-semibold text-slate-600">Chưa làm</div>
                    <div className="text-xl font-extrabold text-slate-800 mt-0.5">
                      {statusCounts.notStarted}
                    </div>
                  </div>
                  <div className="rounded-xl bg-rose-50/80 border border-rose-200 p-3.5">
                    <div className="text-xs font-semibold text-rose-800">Cần đối chiếu</div>
                    <div className="text-xl font-extrabold text-rose-900 mt-0.5">
                      {statusCounts.highGap}
                    </div>
                  </div>
                  <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-3.5">
                    <div className="text-xs font-semibold text-blue-800">Vững chắc</div>
                    <div className="text-xl font-extrabold text-blue-900 mt-0.5">
                      {statusCounts.consistentHigh}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,0.75fr)] gap-5 items-start">
                {/* Student Table */}
                <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
                  <div className="space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: 'all', label: `Tất cả (${statusCounts.total})` },
                            { id: 'submitted', label: `Đã nộp (${statusCounts.submitted})` },
                            { id: 'in_progress', label: `Đang làm dở (${statusCounts.inProgress})` },
                            { id: 'not_started', label: `Chưa làm (${statusCounts.notStarted})` },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatusFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                              statusFilter === tab.id
                                ? 'bg-[#1E1B4B] text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchStudent}
                          onChange={(e) => setSearchStudent(e.target.value)}
                          placeholder="Tìm tên hoặc mã HS..."
                          className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm w-full sm:w-52"
                        />
                      </div>
                    </div>

                  {poorConductStudents.length > 0 && (
                    <div className="rounded-xl border-2 border-red-300 bg-red-50 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-red-900 uppercase tracking-wide">
                        <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                        <span>
                          Cảnh báo ý thức kém ({poorConductStudents.length} HS cần giáo viên nhắc nhở)
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {poorConductStudents.map((st) => (
                          <div
                            key={`p-t1-${st.key}`}
                            className="rounded-lg bg-white border border-red-200 px-2.5 py-1.5 text-xs text-red-950"
                          >
                            <strong>{st.studentName}</strong>
                            {st.conductReasons[0] ? (
                              <span className="text-red-700"> · {st.conductReasons[0]}</span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Gap Alert & Conduct Quick Filter Bar */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-bold text-slate-500 mr-1">
                      Ý thức &amp; Năng lực:
                    </span>
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'good', label: `Tốt (${statusCounts.goodConduct})` },
                        { id: 'slow_weak', label: `Chậm / Yếu (${statusCounts.slowWeak})` },
                        { id: 'poor_conduct', label: `Ý thức kém (${statusCounts.poorConduct})` },
                      ] as const
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setConductFilter(c.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          conductFilter === c.id
                            ? 'bg-rose-700 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                    <span className="text-slate-300 mx-1">|</span>
                    {(
                      [
                        { id: 'all', label: 'Mọi mức chênh' },
                        { id: 'high_gap', label: `Cần đối chiếu (${statusCounts.highGap})` },
                        { id: 'low_both', label: `Hổng nền (${statusCounts.lowBoth})` },
                        { id: 'consistent_high', label: `Vững (${statusCounts.consistentHigh})` },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGapFilter(g.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          gapFilter === g.id
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                          <th className="py-2.5 pr-3">Học sinh</th>
                          <th className="py-2.5 px-2.5">Trạng thái &amp; Ý thức</th>
                          <th className="py-2.5 px-2.5">Câu bỏ trống &amp; Câu sai</th>
                          <th className="py-2.5 px-2.5 whitespace-nowrap">Luyện tập / Kiểm tra</th>
                          <th className="py-2.5 px-2.5">Cảnh báo chênh lệch</th>
                          <th className="py-2.5 pl-2.5 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredTrackingRows.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                              Chưa có dữ liệu học sinh phù hợp bộ lọc.
                            </td>
                          </tr>
                        ) : (
                          filteredTrackingRows.map((row) => (
                            <tr key={row.key} className="hover:bg-slate-50/80 align-top">
                              <td className="py-3 pr-3">
                                <div className="font-bold text-slate-900">{row.studentName}</div>
                                <div className="text-xs text-slate-500 tabular-nums">
                                  {row.studentCode || 'Google HS'}
                                  {row.needsReviewCount > 0 && (
                                    <span className="ml-2 text-amber-700 font-semibold">
                                      · {row.needsReviewCount} ảnh TLN
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-2.5 whitespace-nowrap space-y-1">
                                <div>
                                  {row.status === 'submitted' ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-bold">
                                      Đã nộp
                                    </span>
                                  ) : row.status === 'in_progress' ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-xs font-bold">
                                      Đang làm dở
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-bold">
                                      Chưa làm
                                    </span>
                                  )}
                                </div>
                                <div>
                                  {row.conductLevel === 'good' ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-extrabold">
                                      <Award className="w-3 h-3" /> Tốt
                                    </span>
                                  ) : row.conductLevel === 'slow_weak' ? (
                                    <span
                                      title={row.conductReasons.join(' ')}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-950 text-[10px] font-extrabold"
                                    >
                                      <AlertTriangle className="w-3 h-3" /> Chậm · Yếu
                                    </span>
                                  ) : (
                                    <span
                                      title={row.conductReasons.join(' ')}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-extrabold"
                                    >
                                      <AlertTriangle className="w-3 h-3" /> Ý thức kém
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-2.5 min-w-[205px] space-y-1">
                                {row.status === 'not_started' ? (
                                  <span className="text-[11px] text-rose-700 font-semibold">
                                    Chưa bắt đầu làm bài
                                  </span>
                                ) : (
                                  <>
                                    <div className="text-[11px]">
                                      <span className="font-bold text-slate-600">Ko làm: </span>
                                      {row.unansweredQuestionIds.length === 0 ? (
                                        <span className="text-emerald-700 font-bold">Đủ hết</span>
                                      ) : (
                                        <span className="text-amber-900 font-bold">
                                          {row.unansweredQuestionIds.slice(0, 5).join(', ')}
                                          {row.unansweredQuestionIds.length > 5
                                            ? ` (+${row.unansweredQuestionIds.length - 5})`
                                            : ''}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px]">
                                      <span className="font-bold text-slate-600">Làm sai: </span>
                                      {row.wrongQuestionIds.length === 0 ? (
                                        <span className="text-emerald-700 font-bold">0 câu</span>
                                      ) : (
                                        <span className="text-rose-700 font-bold">
                                          {row.wrongQuestionIds.slice(0, 5).join(', ')}
                                          {row.wrongQuestionIds.length > 5
                                            ? ` (+${row.wrongQuestionIds.length - 5})`
                                            : ''}
                                        </span>
                                      )}
                                    </div>
                                  </>
                                )}
                              </td>
                              <td className="py-3 px-2.5 tabular-nums whitespace-nowrap text-xs">
                                <div className="font-bold text-[#1D4ED8]">
                                  LT: {row.practiceScorePct !== null ? `${row.practiceScorePct}%` : '—'}
                                </div>
                                <div className="font-bold text-[#1E1B4B] mt-0.5">
                                  KT: {row.assessmentScorePct !== null ? `${row.assessmentScorePct}%` : '—'}
                                </div>
                                <div className="text-[10px] text-slate-500 mt-0.5">
                                  {row.answeredCount}/{row.totalQuestions} câu
                                </div>
                              </td>
                              <td className="py-3 px-2.5 min-w-[180px]">
                                {row.gapFlag === 'high_gap' ? (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-extrabold tabular-nums">
                                      <AlertTriangle className="w-3 h-3 shrink-0" />
                                      <span>Cần đối chiếu (+{row.gap}%)</span>
                                    </span>
                                  </div>
                                ) : row.gapFlag === 'low_both' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-extrabold">
                                    <AlertCircle className="w-3 h-3 shrink-0" />
                                    <span>Hổng kiến thức nền</span>
                                  </span>
                                ) : row.gapFlag === 'consistent_high' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold tabular-nums">
                                    <Award className="w-3 h-3 shrink-0" />
                                    <span>Vững chắc</span>
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400">
                                    {row.gapFlag === 'none' ? 'Bình thường' : 'Chờ đủ 5 câu/chế độ'}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 pl-2.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={!row.studentUid}
                                  onClick={() => void handleOpenStudentWorkbook(row)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-40 text-[#2563EB] text-xs font-bold whitespace-nowrap cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Mở vở HS</span>
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Top Most Missed & Unanswered Codes Panel */}
                <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.14)]">
                  <div className="space-y-0.5 pb-2 border-b border-slate-100">
                    <h3 className="text-sm font-extrabold text-[#1E1B4B] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span>Top mã câu bỏ trống &amp; sai nhiều để sửa trên lớp</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Sắp xếp theo số lượt làm sai &amp; bỏ trống thực tế của học sinh.
                    </p>
                  </div>

                  {topMissedStats.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Chưa ghi nhận câu làm sai nào trong bài giao này.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {topMissedStats.slice(0, 8).map((item, idx) => {
                        const blankCount = blankCountsByQuestion.get(item.questionId) || 0;
                        return (
                          <div
                            key={item.questionId}
                            className="rounded-xl border border-slate-200 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs font-extrabold text-[#1E1B4B] tabular-nums">
                                #{idx + 1} · {item.questionId}
                              </div>
                              <div className="text-xs font-bold text-rose-700 tabular-nums">
                                {item.wrongCount} sai ({item.wrongRatePct}%) · {blankCount} bỏ trống
                              </div>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-rose-500 rounded-full"
                                style={{ width: `${Math.min(100, item.wrongRatePct)}%` }}
                              />
                            </div>
                            <div className="text-[11px] text-slate-600">
                              {item.lesson} · Trang {item.page} · {item.topic}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Import JSON / CSV Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#2563EB]" />
                <h3 className="text-lg font-extrabold text-[#1E1B4B]">
                  Nạp câu hỏi Vở bài tập từ JSON / CSV
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setImportMode('csv')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    importMode === 'csv' ? 'bg-white text-[#1E1B4B] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Định dạng CSV
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('json')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    importMode === 'json' ? 'bg-white text-[#1E1B4B] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Định dạng JSON
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải file CSV mẫu</span>
                </button>
                <input
                  ref={importFileRef}
                  type="file"
                  accept=".csv,.json,.txt"
                  className="hidden"
                  onChange={(e) => void handleImportFileSelected(e)}
                />
                <button
                  type="button"
                  onClick={() => importFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#2563EB] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Chọn file từ máy</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={importAsKeyPatchOnly}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setImportAsKeyPatchOnly(checked);
                    if (checked) setImportMergeIntoSelected(true);
                  }}
                />
                <span>
                  Chỉ cập nhật đáp án theo mã câu (id, answerKey, tolerance, unit, explanation)
                </span>
              </label>

              {!importAsKeyPatchOnly && (
                <>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={importMergeIntoSelected}
                      onChange={(e) => setImportMergeIntoSelected(e.target.checked)}
                    />
                    <span>
                      Gộp / cập nhật vào quyển đang chọn ({activeBook?.title || DEFAULT_WORKBOOK_BOOK_ID})
                    </span>
                  </label>

                  {!importMergeIntoSelected && (
                    <input
                      type="text"
                      value={importTargetBookTitle}
                      onChange={(e) => setImportTargetBookTitle(e.target.value)}
                      placeholder="Tên quyển vở bài tập mới..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  )}
                </>
              )}
            </div>

            <textarea
              rows={9}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={
                importMode === 'csv'
                  ? 'Dán nội dung CSV (có dòng header id,grade,semester,chapter,lesson,type,page,topic,prompt,options,subQuestions,answerKey,tolerance,unit,points,explanation)...'
                  : 'Dán mảng JSON [{ "id": "B14-TN-001", ... }] hoặc { "questions": [...] }...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs text-slate-800"
            />

            {importWarnings.length > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1">
                {importWarnings.map((w, i) => (
                  <div key={i}>• {w}</div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleExecuteImport()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>Nạp vào kho Vở bài tập</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Personal Workbook Viewer Modal */}
      {viewingStudentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E6DFD1] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#ECE4D5]">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-[#2563EB]">
                  Vở cá nhân học sinh · {viewingStudentModal.assignment.title}
                </div>
                <h3 className="text-lg font-extrabold text-[#1E1B4B] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#2563EB]" />
                  <span>{viewingStudentModal.studentName}</span>
                  {viewingStudentModal.studentCode && (
                    <span className="text-sm font-semibold text-slate-500 tabular-nums">
                      ({viewingStudentModal.studentCode})
                    </span>
                  )}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingStudentModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewingStudentModal.loading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm font-semibold text-slate-600">
                <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
                <span>Đang mở vở bài tập cá nhân của học sinh...</span>
              </div>
            ) : viewingStudentModal.error ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-900">
                {viewingStudentModal.error}
              </div>
            ) : !viewingStudentModal.workbookDoc ? (
              <div className="py-8 text-center text-sm text-slate-600">
                Học sinh chưa có bản ghi vở bài tập nào cho quyển này.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E6DFD1] bg-white px-4 py-2.5 text-xs font-bold text-slate-700 tabular-nums">
                  <span>
                    Điểm Luyện tập:{' '}
                    <strong className="text-[#1D4ED8]">
                      {typeof viewingStudentModal.workbookDoc.practiceScorePct === 'number'
                        ? `${viewingStudentModal.workbookDoc.practiceScorePct}%`
                        : '—'}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Điểm Kiểm tra:{' '}
                    <strong className="text-[#1E1B4B]">
                      {typeof viewingStudentModal.workbookDoc.assessmentScorePct === 'number'
                        ? `${viewingStudentModal.workbookDoc.assessmentScorePct}%`
                        : '—'}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Chế độ đang xem:{' '}
                    <strong className="text-slate-900">
                      {viewingStudentModal.assignment.mode === 'assessment'
                        ? 'Kiểm tra chốt'
                        : 'Luyện tập'}
                    </strong>
                  </span>
                </div>
                {assignmentQuestions.map((q) => {
                  const targetMode: WorkbookAssignmentMode =
                    viewingStudentModal.assignment.mode === 'assessment'
                      ? 'assessment'
                      : 'practice';
                  const ans =
                    viewingStudentModal.workbookDoc?.answersByMode?.[targetMode]?.[q.id] ||
                    viewingStudentModal.workbookDoc?.answers?.[q.id];
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-[#DDD4C4] bg-white p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="text-[#2563EB] tabular-nums">
                          {q.id} · {q.type} · Trang {q.page}
                        </span>
                        {ans ? (
                          <span
                            className={`tabular-nums font-extrabold ${
                              ans.isCorrect
                                ? 'text-emerald-700'
                                : ans.isPartial
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {ans.earnedPoints}/{ans.maxPoints} điểm
                          </span>
                        ) : (
                          <span className="text-slate-400">Chưa làm</span>
                        )}
                      </div>

                      <div className="text-sm text-slate-900">
                        <MathText text={q.prompt} />
                      </div>

                      {ans && (
                        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-xs space-y-1.5">
                          <div>
                            <span className="font-bold text-slate-700">Bài làm HS: </span>
                            {q.type === 'TN' && <span>Chọn {ans.selectedOption || '—'}</span>}
                            {q.type === 'DS' && (
                              <span>
                                {(ans.tfAnswers || [])
                                  .map(
                                    (v, i) =>
                                      `${['a', 'b', 'c', 'd'][i]}) ${v === true ? 'Đúng' : v === false ? 'Sai' : '—'}`
                                  )
                                  .join(' · ')}
                              </span>
                            )}
                            {q.type === 'TLN' && (
                              <span>
                                Đáp số: <strong>{ans.textAnswer || '—'}</strong>{' '}
                                {q.unit || ''}
                              </span>
                            )}
                          </div>

                          {ans.scratchpad && (
                            <div className="text-slate-600 whitespace-pre-wrap">
                              <span className="font-bold">Nháp / Lời giải: </span>
                              {ans.scratchpad}
                            </div>
                          )}

                          {ans.imageUrl && isRemoteHttpUrl(ans.imageUrl) && (
                            <div className="pt-1">
                              <a
                                href={ans.imageUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold hover:bg-emerald-100"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                <span>Xem ảnh bài giải trên Google Drive</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                        </div>
                      )}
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
