import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  ClipboardList,
  Clock,
  ExternalLink,
  FileJson,
  FileText,
  Filter,
  Image as ImageIcon,
  Layers,
  List,
  Loader2,
  Lock,
  LogIn,
  Maximize2,
  Minimize2,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  CHAPTER3_TOC_LESSONS,
  DEFAULT_WORKBOOK_BOOK_ID,
  resolveChapter3LessonForPage,
  VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS,
} from '../data/vatLi12Chuong3WorkbookSample';
import {
  buildDriveBatchName,
  buildEssayDriveFileName,
  isRemoteHttpUrl,
  uploadEssayPhotoToDrive,
} from '../services/driveUploadService';
import { sendDirectMessage } from '../services/feedbackChatService';
import {
  getWorkbookAssignmentById,
  getWorkbookBookById,
  getWorkbookPdfPartById,
  listPublishedWorkbookAssignments,
  listPublishedWorkbookBooks,
  listPublishedWorkbookPdfParts,
  listStudentPdfSubmissions,
  loadStudentWorkbook,
  saveStudentWorkbookProgress,
} from '../services/workbookService';
import type {
  ClassRoster,
  StudentWorkbookDoc,
  WorkbookAnswerRecord,
  WorkbookAssignment,
  WorkbookAssignmentMode,
  WorkbookBook,
  WorkbookDeepLinkParams,
  WorkbookModeHistoryEntry,
  WorkbookPdfPart,
  WorkbookPdfSubmission,
  WorkbookQuestion,
} from '../types';
import { compressPhotoForDrive } from '../utils/imageUtils';
import {
  awardXPAndUpdateStreak,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  buildDefaultAssignmentPolicy,
  buildWorkbookAnswerRecord,
  computeModeScoresSummary,
  computeWorkbookSummary,
  gradeWorkbookQuestion,
  resolveAssignmentModeAndPolicy,
  type WorkbookResponseInput,
} from '../utils/workbookGrading';
import {
  computeQuestionXpAward,
  loadQuestionXpLedger,
  saveQuestionXpLedger,
} from '../utils/questionXp';
import {
  filterQuestionsForAssignment,
  getAssignmentScopedQuestions,
} from '../utils/workbookParser';
import {
  CANONICAL_CURRICULUM_TRACKS,
  findDiagnosticQuestionById,
  getDiagnosticQuestionsForTrack,
  getTrackIdForGrade,
} from '../data/curriculumTracks';
import {
  loadCurriculumTrack,
  loadStudentCompetencyState,
  persistStudentCompetencyState,
} from '../services/competencyService';
import type {
  CurriculumNode,
  CurriculumTrack,
  GradeKey,
  StudentCompetencyTrack,
} from '../types';
import {
  clearRemediationItem,
  createInitialCompetencyTrack,
  enqueueRemediationItems,
  evaluateWorkbookConductAndAlerts,
  getNodeLockStates,
  resolveXpProfile,
} from '../utils/competencyTrack';
import { parseInteractiveWorkbookPackageJson } from '../utils/interactiveWorkbookPackage';
import { resolveWorkbookQuestionImages } from '../utils/workbookImages';
import { CompetencyDualBadges } from './CompetencyDualBadges';
import { CompetencyTrackPanel } from './CompetencyTrackPanel';
import { DiagnosticGatePanel } from './DiagnosticGatePanel';
import { MathText } from './MathText';
import { StudentChatDrawerModal, type StudentChatContext } from './StudentChatDrawerModal';
import { StudentWorkbookPdfPartRunner } from './StudentWorkbookPdfPartRunner';
import {
  SaveToTetThemeButton,
  TetWorkbookLanternsOverlay,
  TetWorkbookLuckyEnvelopeBadge,
  TetWorkbookPageHeader,
  TetWorkbookSpine,
} from './TetWorkbookChrome';
import { formatWorkbookCorrectAnswer, WorkbookQuestionCard } from './WorkbookQuestionCard';
import { ZoomableMediaModal } from './ZoomableMediaModal';

interface StudentWorkbookViewProps {
  studentUid?: string | null;
  studentName: string;
  studentCode?: string;
  studentGrade?: GradeKey | null;
  classJoinCode?: string;
  studentKey: string;
  activeClassRoster?: ClassRoster | null;
  boundTeacherId?: string | null;
  deepLinkParams?: WorkbookDeepLinkParams | null;
  isGuestMode?: boolean;
  isTeacherPreview?: boolean;
  rewardState?: StudentRewardState;
  onWorkbookXpAwarded?: (nextState: StudentRewardState) => void;
  onSignInRequest?: () => Promise<void>;
  onClearDeepLink?: () => void;
}

const LOCAL_WORKBOOK_STORAGE_PREFIX = 'diem10_student_workbook_v1_';

function loadLocalWorkbookFallback(studentKey: string, bookId: string): StudentWorkbookDoc | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_WORKBOOK_STORAGE_PREFIX}${studentKey}_${bookId}`);
    return raw ? (JSON.parse(raw) as StudentWorkbookDoc) : null;
  } catch {
    return null;
  }
}

function saveLocalWorkbookFallback(
  studentKey: string,
  bookId: string,
  docData: StudentWorkbookDoc
): void {
  try {
    localStorage.setItem(
      `${LOCAL_WORKBOOK_STORAGE_PREFIX}${studentKey}_${bookId}`,
      JSON.stringify(docData)
    );
  } catch {
    // ignore storage quota issues
  }
}

type WorkbookAttemptMode = 'unlimited' | 'once';

interface OnceSubmittedEntry {
  submitted: true;
  submittedAtIso: string;
  questionIds: string[];
}

interface LocalWorkbookMeta {
  attemptMode: WorkbookAttemptMode;
  onceSubmittedMap: Record<string, OnceSubmittedEntry>;
}

const QUESTIONS_PER_CLUSTER = 5;

function loadLocalWorkbookMeta(studentKey: string, bookId: string): LocalWorkbookMeta {
  try {
    const raw = localStorage.getItem(`${LOCAL_WORKBOOK_STORAGE_PREFIX}meta_${studentKey}_${bookId}`);
    if (!raw) return { attemptMode: 'unlimited', onceSubmittedMap: {} };
    const parsed = JSON.parse(raw) as Partial<LocalWorkbookMeta>;
    return {
      attemptMode: parsed.attemptMode === 'once' ? 'once' : 'unlimited',
      onceSubmittedMap:
        parsed.onceSubmittedMap && typeof parsed.onceSubmittedMap === 'object'
          ? parsed.onceSubmittedMap
          : {},
    };
  } catch {
    return { attemptMode: 'unlimited', onceSubmittedMap: {} };
  }
}

function saveLocalWorkbookMeta(
  studentKey: string,
  bookId: string,
  meta: LocalWorkbookMeta
): void {
  try {
    localStorage.setItem(
      `${LOCAL_WORKBOOK_STORAGE_PREFIX}meta_${studentKey}_${bookId}`,
      JSON.stringify(meta)
    );
  } catch {
    // ignore storage quota issues
  }
}

export function StudentWorkbookView({
  studentUid,
  studentName,
  studentCode,
  studentGrade = null,
  classJoinCode,
  studentKey,
  activeClassRoster,
  boundTeacherId,
  deepLinkParams,
  isGuestMode = false,
  isTeacherPreview = false,
  rewardState,
  onWorkbookXpAwarded,
  onSignInRequest,
  onClearDeepLink,
}: StudentWorkbookViewProps) {
  const { effectiveTheme } = useAppTheme();
  const isTet = effectiveTheme === 'tet';
  const [books, setBooks] = useState<WorkbookBook[]>([]);
  const [assignments, setAssignments] = useState<WorkbookAssignment[]>([]);
  const [pdfParts, setPdfParts] = useState<WorkbookPdfPart[]>([]);
  const [activePdfPartId, setActivePdfPartId] = useState<string | null>(
    deepLinkParams?.partId || null
  );
  const [pdfSubByPartId, setPdfSubByPartId] = useState<
    Record<string, WorkbookPdfSubmission>
  >({});
  const [activeBookId, setActiveBookId] = useState<string>(
    deepLinkParams?.book || ''
  );
  const [activeAssignment, setActiveAssignment] = useState<WorkbookAssignment | null>(null);
  const [scopeMode, setScopeMode] = useState<'assigned' | 'all'>(
    deepLinkParams?.assignId || deepLinkParams?.fromPage || deepLinkParams?.toPage
      ? 'assigned'
      : 'all'
  );
  const [lessonFilter, setLessonFilter] = useState<string>(deepLinkParams?.lesson || 'all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'TN' | 'DS' | 'TLN'>('all');

  const [answersByMode, setAnswersByMode] = useState<{
    practice: Record<string, WorkbookAnswerRecord>;
    assessment: Record<string, WorkbookAnswerRecord>;
  }>({ practice: {}, assessment: {} });
  const [draftInputsByMode, setDraftInputsByMode] = useState<{
    practice: Record<string, WorkbookResponseInput>;
    assessment: Record<string, WorkbookResponseInput>;
  }>({ practice: {}, assessment: {} });
  const [submittedAssignIds, setSubmittedAssignIds] = useState<string[]>([]);
  const [inProgressAssignIds, setInProgressAssignIds] = useState<string[]>([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  // Notebook UI controls matching the 2-page spiral desk design
  const [isTocDrawerOpen, setIsTocDrawerOpen] = useState(false);
  const [rightPaneMode, setRightPaneMode] = useState<'pdf' | 'spread'>('pdf');
  const [isWideMode, setIsWideMode] = useState(false);
  const [currentPdfPage, setCurrentPdfPage] = useState<number>(deepLinkParams?.fromPage || 4);
  const [pageInputDraft, setPageInputDraft] = useState<string>(
    String(deepLinkParams?.fromPage || 4)
  );
  const [showSolutionDetail, setShowSolutionDetail] = useState(false);

  // Multi-question pagination & single-attempt lock controls
  const [pageGroupingMode, setPageGroupingMode] = useState<'cluster5' | 'pdfPage'>('cluster5');
  const [clusterPageIndex, setClusterPageIndex] = useState<number>(0);
  const [attemptMode, setAttemptMode] = useState<WorkbookAttemptMode>('unlimited');
  const [onceSubmittedMap, setOnceSubmittedMap] = useState<Record<string, OnceSubmittedEntry>>({});
  const [onlyWrongFilter, setOnlyWrongFilter] = useState<boolean>(false);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [submittingAssignment, setSubmittingAssignment] = useState(false);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);
  const [awayCount, setAwayCount] = useState<number>(0);
  const [conductBannerDismissed, setConductBannerDismissed] = useState<boolean>(false);
  const [poorOverlayDismissed, setPoorOverlayDismissed] = useState<boolean>(false);
  const [workbookChatState, setWorkbookChatState] = useState<{
    open: boolean;
    context?: StudentChatContext;
  }>({ open: false });

  const questionCardRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const studentJsonInputRef = useRef<HTMLInputElement | null>(null);
  const photoTargetQuestionRef = useRef<WorkbookQuestion | null>(null);
  const autoSubmittedAssignRef = useRef<string | null>(null);

  useEffect(() => {
    if (deepLinkParams?.partId) {
      setActivePdfPartId(deepLinkParams.partId);
    } else {
      setActivePdfPartId(null);
    }
  }, [deepLinkParams?.partId]);

  // Sync deep-link parameters when arriving or changing URL
  useEffect(() => {
    if (!deepLinkParams) return;
    if (deepLinkParams.book) {
      setActiveBookId(deepLinkParams.book);
    }
    if (deepLinkParams.lesson) {
      setLessonFilter(deepLinkParams.lesson);
      const tocMatch = CHAPTER3_TOC_LESSONS.find(
        (t) =>
          t.lessonKey === deepLinkParams.lesson ||
          deepLinkParams.lesson?.startsWith(t.shortCode)
      );
      if (tocMatch) {
        setCurrentPdfPage(tocMatch.fromPage);
      }
    }
    if (deepLinkParams.fromPage) {
      setCurrentPdfPage(deepLinkParams.fromPage);
    }
    if (deepLinkParams.assignId || deepLinkParams.fromPage || deepLinkParams.toPage) {
      setScopeMode('assigned');
    }
  }, [deepLinkParams]);

  // Load books, target assignment, published assignments & Tier 2 PDF parts
  useEffect(() => {
    let active = true;
    async function bootstrapCatalog() {
      setLoadingInitial(true);
      try {
        const joinCodeForScope = classJoinCode || activeClassRoster?.joinCode;
        const classIdForScope = activeClassRoster?.classId;
        const [publishedBooks, publishedAssigns, publishedPdfParts, cloudPdfSubs] =
          await Promise.all([
            listPublishedWorkbookBooks(),
            listPublishedWorkbookAssignments(joinCodeForScope, classIdForScope),
            listPublishedWorkbookPdfParts(joinCodeForScope, classIdForScope).catch(
              () => [] as WorkbookPdfPart[]
            ),
            studentUid && !isGuestMode && !isTeacherPreview
              ? listStudentPdfSubmissions(studentUid).catch(
                  () => [] as WorkbookPdfSubmission[]
                )
              : Promise.resolve([] as WorkbookPdfSubmission[]),
          ]);

        const isRemovedCh3Book = (b: WorkbookBook) => {
          const id = b.id || '';
          const title = (b.title || '').toLowerCase();
          const chapter = (b.chapter || '').toLowerCase();
          return (
            id === DEFAULT_WORKBOOK_BOOK_ID ||
            id.startsWith(`${DEFAULT_WORKBOOK_BOOK_ID}_`) ||
            title.includes('chương 3: từ trường') ||
            chapter.includes('chương 3: từ trường') ||
            chapter.includes('chương 3 · từ trường')
          );
        };
        const mergedBooks = publishedBooks.filter((b) => !isRemovedCh3Book(b));

        const mergedPdfParts = [...publishedPdfParts];
        if (
          deepLinkParams?.partId &&
          !mergedPdfParts.some((p) => p.partId === deepLinkParams.partId)
        ) {
          const targetPart = await getWorkbookPdfPartById(deepLinkParams.partId).catch(
            () => null
          );
          if (targetPart) {
            mergedPdfParts.unshift(targetPart);
          }
        }

        const subMap: Record<string, WorkbookPdfSubmission> = {};
        mergedPdfParts.forEach((p) => {
          try {
            const rawLocal = localStorage.getItem(
              `diem10_pdf_sub_v1_${studentKey}_${p.partId}`
            );
            if (rawLocal) {
              subMap[p.partId] = JSON.parse(rawLocal) as WorkbookPdfSubmission;
            }
          } catch {
            // ignore local parse errors
          }
        });
        cloudPdfSubs.forEach((sub) => {
          subMap[sub.partId] = sub;
        });

        let targetAssign: WorkbookAssignment | null = null;
        if (deepLinkParams?.assignId) {
          targetAssign =
            publishedAssigns.find((a) => a.id === deepLinkParams.assignId) ||
            (await getWorkbookAssignmentById(deepLinkParams.assignId));
          if (targetAssign && !mergedBooks.some((b) => b.id === targetAssign!.bookId)) {
            const loadedTargetBook = await getWorkbookBookById(targetAssign.bookId);
            if (loadedTargetBook) mergedBooks.unshift(loadedTargetBook);
          }
        } else if (deepLinkParams?.book && !mergedBooks.some((b) => b.id === deepLinkParams.book)) {
          const loadedBook = await getWorkbookBookById(deepLinkParams.book);
          if (loadedBook) mergedBooks.unshift(loadedBook);
        }

        if (!active) return;
        setBooks(mergedBooks);
        setAssignments(publishedAssigns);
        setPdfParts(mergedPdfParts);
        setPdfSubByPartId(subMap);

        if (targetAssign) {
          setActiveAssignment(targetAssign);
          setActiveBookId(targetAssign.bookId);
          setScopeMode('assigned');
          if (targetAssign.fromPage) {
            setCurrentPdfPage(targetAssign.fromPage);
          }
        } else if (deepLinkParams?.book) {
          setActiveBookId(deepLinkParams.book);
        } else if (
          !deepLinkParams?.partId &&
          mergedBooks.length === 0 &&
          mergedPdfParts.length > 0
        ) {
          setActivePdfPartId((prev) => prev || mergedPdfParts[0].partId);
        }
      } catch (err) {
        console.warn('Workbook catalog load warning:', err);
      } finally {
        if (active) setLoadingInitial(false);
      }
    }
    void bootstrapCatalog();
    return () => {
      active = false;
    };
  }, [
    deepLinkParams,
    classJoinCode,
    activeClassRoster?.joinCode,
    activeClassRoster?.classId,
    studentUid,
    studentKey,
    isGuestMode,
    isTeacherPreview,
  ]);

  const activeBook = useMemo(
    () => books.find((b) => b.id === activeBookId) || books[0],
    [books, activeBookId]
  );

  const activePdfPart = useMemo(
    () => pdfParts.find((p) => p.partId === activePdfPartId) || null,
    [pdfParts, activePdfPartId]
  );

  const activePdfLinkedQuestions = useMemo(() => {
    if (!activePdfPart?.linkedQuestionIds?.length) return [];
    const byId = new Map<string, WorkbookQuestion>();
    VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.forEach((q) => byId.set(q.id, q));
    books.forEach((b) => b.questions.forEach((q) => byId.set(q.id, q)));
    return activePdfPart.linkedQuestionIds
      .map((id) => byId.get(id))
      .filter((q): q is WorkbookQuestion => Boolean(q));
  }, [activePdfPart, books]);

  const activePdfUrl = useMemo(() => {
    return activeBook?.pdfUrl || null;
  }, [activeBook]);

  const totalBookPages = useMemo(() => {
    if (activeBook?.totalPages && activeBook.totalPages > 0) return activeBook.totalPages;
    const maxQPage = Math.max(1, ...(activeBook?.questions.map((q) => q.page || 1) || [1]));
    return maxQPage;
  }, [activeBook]);

  useEffect(() => {
    setPageInputDraft(String(currentPdfPage));
  }, [currentPdfPage]);

  // Load personal workbook document for active book
  useEffect(() => {
    if (!activeBook?.id) return;
    let active = true;

    async function loadPersonalProgress() {
      const localDoc = loadLocalWorkbookFallback(studentKey, activeBook.id);
      let resolvedDoc: StudentWorkbookDoc | null = localDoc;

      if (studentUid && !isGuestMode) {
        try {
          const cloudDoc = await loadStudentWorkbook(studentUid, activeBook.id);
          if (cloudDoc) {
            resolvedDoc = cloudDoc;
            saveLocalWorkbookFallback(studentKey, activeBook.id, cloudDoc);
          }
        } catch (err) {
          console.warn('Could not load cloud workbook progress, keeping local copy:', err);
        }
      }

      if (!active) return;
      const practiceAnswers = resolvedDoc?.answersByMode?.practice || resolvedDoc?.answers || {};
      const assessmentAnswers = resolvedDoc?.answersByMode?.assessment || {};
      setAnswersByMode({
        practice: practiceAnswers,
        assessment: assessmentAnswers,
      });
      setSubmittedAssignIds(resolvedDoc?.submittedAssignIds || []);
      setInProgressAssignIds(resolvedDoc?.inProgressAssignIds || []);

      const toDrafts = (map: Record<string, WorkbookAnswerRecord>) => {
        const next: Record<string, WorkbookResponseInput> = {};
        Object.entries(map).forEach(([qId, rec]) => {
          next[qId] = {
            selectedOption: rec.selectedOption,
            tfAnswers: rec.tfAnswers,
            textAnswer: rec.textAnswer,
            scratchpad: rec.scratchpad,
            imageUrl: rec.imageUrl,
          };
        });
        return next;
      };
      setDraftInputsByMode({
        practice: toDrafts(practiceAnswers),
        assessment: toDrafts(assessmentAnswers),
      });
    }

    void loadPersonalProgress();
    return () => {
      active = false;
    };
  }, [activeBook?.id, studentUid, studentKey, isGuestMode]);

  // Load persisted attemptMode & single-attempt submitted locks per student + workbook
  useEffect(() => {
    if (!activeBook?.id) return;
    const meta = loadLocalWorkbookMeta(studentKey, activeBook.id);
    setAttemptMode(meta.attemptMode);
    setOnceSubmittedMap(meta.onceSubmittedMap);
  }, [activeBook?.id, studentKey]);

  const lessonsInBook = useMemo(() => {
    if (!activeBook) return [];
    return Array.from(new Set(activeBook.questions.map((q) => q.lesson)));
  }, [activeBook]);

  const scopedQuestions = useMemo(() => {
    if (!activeBook) return [];
    let list = activeBook.questions;

    if (scopeMode === 'assigned' && (activeAssignment || deepLinkParams)) {
      list = getAssignmentScopedQuestions(list, activeAssignment, deepLinkParams);
    }

    if (lessonFilter !== 'all') {
      list = filterQuestionsForAssignment(list, { lessons: [lessonFilter] });
    }
    if (typeFilter !== 'all') {
      list = filterQuestionsForAssignment(list, { questionTypes: [typeFilter] });
    }
    return list;
  }, [activeBook, scopeMode, activeAssignment, deepLinkParams, lessonFilter, typeFilter]);

  // Reset cluster page & wrong-only filter whenever primary filter changes
  useEffect(() => {
    setClusterPageIndex(0);
    setOnlyWrongFilter(false);
  }, [activeBookId, scopeMode, activeAssignment?.id, lessonFilter, typeFilter]);

  // Keep selected question valid & sync PDF page when selectedQuestionId changes
  useEffect(() => {
    if (scopedQuestions.length === 0) {
      setSelectedQuestionId('');
      return;
    }
    if (!scopedQuestions.some((q) => q.id === selectedQuestionId)) {
      setSelectedQuestionId(scopedQuestions[0].id);
      if (scopedQuestions[0].page) {
        setCurrentPdfPage(scopedQuestions[0].page);
      }
      if (deepLinkParams?.assignId || deepLinkParams?.fromPage) {
        window.setTimeout(() => {
          questionCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 120);
      }
    }
  }, [scopedQuestions, selectedQuestionId, deepLinkParams?.assignId, deepLinkParams?.fromPage]);

  const activeQuestionIndex = useMemo(
    () => scopedQuestions.findIndex((q) => q.id === selectedQuestionId),
    [scopedQuestions, selectedQuestionId]
  );
  const currentQuestion =
    activeQuestionIndex >= 0 ? scopedQuestions[activeQuestionIndex] : scopedQuestions[0] || null;

  const selectQuestionAndSyncPage = (q: WorkbookQuestion) => {
    setSelectedQuestionId(q.id);
    if (q.page > 0) {
      setCurrentPdfPage(Math.min(totalBookPages, Math.max(1, q.page)));
    }
    setShowSolutionDetail(false);
  };

  const { mode: effectiveMode, policy: effectivePolicy } = useMemo(() => {
    if (scopeMode === 'assigned' && activeAssignment) {
      return resolveAssignmentModeAndPolicy(activeAssignment);
    }
    return {
      mode: 'practice' as WorkbookAssignmentMode,
      policy: buildDefaultAssignmentPolicy('practice'),
    };
  }, [scopeMode, activeAssignment]);

  const effectiveAttemptMode: WorkbookAttemptMode =
    effectiveMode === 'assessment' ? 'once' : attemptMode;

  const answersMap = answersByMode[effectiveMode];
  const draftInputs = draftInputsByMode[effectiveMode];

  const isCurrentAssignmentSubmitted = Boolean(
    activeAssignment?.id && submittedAssignIds.includes(activeAssignment.id)
  );
  const isAssessmentLocked =
    effectiveMode === 'assessment' &&
    !effectivePolicy.allowRetry &&
    isCurrentAssignmentSubmitted &&
    scopeMode === 'assigned';

  // Build available clusters (5 questions per page) & PDF page index for scopedQuestions
  const totalClusters = useMemo(
    () => Math.max(1, Math.ceil(scopedQuestions.length / QUESTIONS_PER_CLUSTER)),
    [scopedQuestions.length]
  );

  const safeClusterIndex = Math.min(clusterPageIndex, Math.max(0, totalClusters - 1));

  const availablePdfPages = useMemo(() => {
    const counts = new Map<number, number>();
    scopedQuestions.forEach((q) => {
      const p = q.page || 1;
      counts.set(p, (counts.get(p) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([page, count]) => ({ page, count }));
  }, [scopedQuestions]);

  const activePageQuestions = useMemo(() => {
    if (scopedQuestions.length === 0) return [];
    if (pageGroupingMode === 'cluster5') {
      const start = safeClusterIndex * QUESTIONS_PER_CLUSTER;
      return scopedQuestions.slice(start, start + QUESTIONS_PER_CLUSTER);
    }
    return scopedQuestions.filter((q) => q.page === currentPdfPage);
  }, [scopedQuestions, pageGroupingMode, safeClusterIndex, currentPdfPage]);

  // Union of all question IDs locked via single-attempt submission
  const onceSubmittedQuestionIds = useMemo(() => {
    const set = new Set<string>();
    Object.values(onceSubmittedMap).forEach((entry) => {
      if (entry?.submitted && Array.isArray(entry.questionIds)) {
        entry.questionIds.forEach((id) => set.add(id));
      }
    });
    return set;
  }, [onceSubmittedMap]);

  const currentScopeKey = useMemo(
    () =>
      `scope:${scopeMode}:${activeAssignment?.id || 'all'}:${lessonFilter}:${typeFilter}`,
    [scopeMode, activeAssignment?.id, lessonFilter, typeFilter]
  );

  const currentPageScopeKey = useMemo(
    () =>
      `page:${currentScopeKey}:${pageGroupingMode === 'cluster5' ? `c${safeClusterIndex}` : `p${currentPdfPage}`}`,
    [currentScopeKey, pageGroupingMode, safeClusterIndex, currentPdfPage]
  );

  const isCurrentPageOnceSubmitted = useMemo(() => {
    if (isAssessmentLocked) return true;
    if (onceSubmittedMap[currentPageScopeKey]?.submitted) return true;
    if (onceSubmittedMap[currentScopeKey]?.submitted) return true;
    if (
      effectiveAttemptMode === 'once' &&
      activePageQuestions.length > 0 &&
      activePageQuestions.every((q) => onceSubmittedQuestionIds.has(q.id))
    ) {
      return true;
    }
    return false;
  }, [
    isAssessmentLocked,
    onceSubmittedMap,
    currentPageScopeKey,
    currentScopeKey,
    effectiveAttemptMode,
    activePageQuestions,
    onceSubmittedQuestionIds,
  ]);

  const isCurrentScopeOnceSubmitted = useMemo(() => {
    if (isAssessmentLocked) return true;
    if (effectiveAttemptMode === 'once' && onceSubmittedMap[currentScopeKey]?.submitted) {
      return true;
    }
    if (
      effectiveAttemptMode === 'once' &&
      scopedQuestions.length > 0 &&
      scopedQuestions.every((q) => onceSubmittedQuestionIds.has(q.id))
    ) {
      return true;
    }
    return false;
  }, [
    isAssessmentLocked,
    effectiveAttemptMode,
    onceSubmittedMap,
    currentScopeKey,
    scopedQuestions,
    onceSubmittedQuestionIds,
  ]);

  const isQuestionLocked = useCallback(
    (questionId: string) => {
      if (isAssessmentLocked) return true;
      if (effectiveAttemptMode === 'once' && onceSubmittedQuestionIds.has(questionId)) {
        return true;
      }
      return false;
    },
    [isAssessmentLocked, effectiveAttemptMode, onceSubmittedQuestionIds]
  );

  const canRevealCorrectness =
    effectiveMode === 'practice' || isCurrentAssignmentSubmitted || isCurrentPageOnceSubmitted;

  const overallSummary = useMemo(
    () => computeWorkbookSummary(activeBook?.questions || [], answersMap),
    [activeBook?.questions, answersMap]
  );
  const scopedSummary = useMemo(
    () => computeWorkbookSummary(scopedQuestions, answersMap),
    [scopedQuestions, answersMap]
  );
  const activePageSummary = useMemo(
    () => computeWorkbookSummary(activePageQuestions, answersMap),
    [activePageQuestions, answersMap]
  );

  const activePageWrongCount = useMemo(() => {
    return activePageQuestions.filter((q) => !answersMap[q.id]?.isCorrect).length;
  }, [activePageQuestions, answersMap]);

  const displayedPageQuestions = useMemo(() => {
    if (onlyWrongFilter && canRevealCorrectness && (isCurrentPageOnceSubmitted || activePageSummary.totalAnswered > 0)) {
      return activePageQuestions.filter((q) => !answersMap[q.id]?.isCorrect);
    }
    return activePageQuestions;
  }, [
    onlyWrongFilter,
    canRevealCorrectness,
    isCurrentPageOnceSubmitted,
    activePageSummary.totalAnswered,
    activePageQuestions,
    answersMap,
  ]);

  const effectiveRightPaneMode = rightPaneMode === 'pdf' && !activePdfUrl ? 'spread' : rightPaneMode;

  const leftPageQuestions = useMemo(() => {
    if (effectiveRightPaneMode === 'spread' && displayedPageQuestions.length > 1) {
      return displayedPageQuestions.slice(0, Math.ceil(displayedPageQuestions.length / 2));
    }
    return displayedPageQuestions;
  }, [effectiveRightPaneMode, displayedPageQuestions]);

  const rightPageQuestions = useMemo(() => {
    if (effectiveRightPaneMode === 'spread' && displayedPageQuestions.length > 1) {
      return displayedPageQuestions.slice(Math.ceil(displayedPageQuestions.length / 2));
    }
    return [];
  }, [effectiveRightPaneMode, displayedPageQuestions]);

  const handleChangeAttemptMode = useCallback(
    (nextMode: WorkbookAttemptMode) => {
      if (effectiveMode === 'assessment' || !activeBook?.id) return;
      setAttemptMode(nextMode);
      saveLocalWorkbookMeta(studentKey, activeBook.id, {
        attemptMode: nextMode,
        onceSubmittedMap,
      });
      if (nextMode === 'unlimited') {
        setOnlyWrongFilter(false);
      }
      setNotice({
        type: 'success',
        text:
          nextMode === 'once'
            ? 'Đã bật chế độ 1 lần nộp (khóa sau khi nộp): sau khi nộp sẽ khóa đáp án, tự động chấm và hiện đáp án + lý do ngắn trên từng câu.'
            : 'Đã chuyển sang chế độ luyện tập tự do (làm lại nhiều lần).',
      });
    },
    [effectiveMode, activeBook?.id, studentKey, onceSubmittedMap]
  );

  const completionPct = useMemo(() => {
    if (overallSummary.totalQuestions === 0) return 0;
    return Math.round((overallSummary.totalAnswered / overallSummary.totalQuestions) * 100);
  }, [overallSummary.totalAnswered, overallSummary.totalQuestions]);

  const resolvedTeacherId = useMemo(
    () =>
      activeAssignment?.teacherId ||
      (activeBook?.teacherId && activeBook.teacherId !== 'system_sample'
        ? activeBook.teacherId
        : undefined) ||
      boundTeacherId ||
      activeClassRoster?.teacherId ||
      undefined,
    [activeAssignment?.teacherId, activeBook?.teacherId, boundTeacherId, activeClassRoster?.teacherId]
  );

  const activeTocLesson = useMemo(
    () => resolveChapter3LessonForPage(currentQuestion?.page || currentPdfPage),
    [currentQuestion?.page, currentPdfPage]
  );

  // Competency Track & Mandatory Diagnostic Gate (strictly separated from XP)
  const effectiveTrackId = useMemo(
    () => getTrackIdForGrade(activeBook?.grade || studentGrade || '12'),
    [activeBook?.grade, studentGrade]
  );
  const [curriculumTrack, setCurriculumTrack] = useState<CurriculumTrack>(
    () => CANONICAL_CURRICULUM_TRACKS[effectiveTrackId]
  );
  const [competencyState, setCompetencyState] = useState<StudentCompetencyTrack>(() =>
    createInitialCompetencyTrack(CANONICAL_CURRICULUM_TRACKS[effectiveTrackId])
  );
  const [loadingCompetency, setLoadingCompetency] = useState(true);
  const [showRoadmapPanel, setShowRoadmapPanel] = useState(false);

  const effortXpProfile = useMemo(() => {
    const combinedEffortXp = Math.max(
      0,
      Math.round(
        Number(rewardState?.practiceXpTotal || 0) +
          Number(rewardState?.videoXpTotal || 0) +
          Number(rewardState?.quests?.claimedQuestXpTotal || 0)
      )
    );
    return resolveXpProfile(combinedEffortXp, Number(rewardState?.streak || 0));
  }, [
    rewardState?.practiceXpTotal,
    rewardState?.videoXpTotal,
    rewardState?.quests?.claimedQuestXpTotal,
    rewardState?.streak,
  ]);

  useEffect(() => {
    let active = true;
    async function loadCompetency() {
      setLoadingCompetency(true);
      try {
        const track = await loadCurriculumTrack(effectiveTrackId);
        const state = await loadStudentCompetencyState({
          studentUid: !isTeacherPreview && !isGuestMode ? studentUid : undefined,
          studentKey,
          track,
          xpProfile: effortXpProfile,
        });
        if (!active) return;
        setCurriculumTrack(track);
        setCompetencyState(state);
      } catch (err) {
        console.warn('Competency load warning:', err);
      } finally {
        if (active) setLoadingCompetency(false);
      }
    }
    void loadCompetency();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveTrackId, studentUid, studentKey, isGuestMode, isTeacherPreview]);

  const diagnosticQuestions = useMemo(
    () => getDiagnosticQuestionsForTrack(curriculumTrack.trackId),
    [curriculumTrack.trackId]
  );
  const isDiagnosticCompleted =
    isTeacherPreview || competencyState.diagnosticStatus === 'completed';

  const nodeLockStates = useMemo(
    () =>
      getNodeLockStates(
        curriculumTrack,
        competencyState,
        (qId) => findDiagnosticQuestionById(curriculumTrack.trackId, qId)?.nodeId || null
      ),
    [curriculumTrack, competencyState]
  );

  const getLockStateForLessonKey = useCallback(
    (lessonKey: string) => {
      if (isTeacherPreview) return null;
      const m = lessonKey.match(/Bài\s+(\d+)/i);
      if (!m) return null;
      const num = m[1];
      return (
        nodeLockStates.find((st) =>
          new RegExp(`\\bBài\\s+${num}\\b`, 'i').test(st.node.lessonRange)
        ) || null
      );
    },
    [isTeacherPreview, nodeLockStates]
  );

  const handlePersistCompetency = useCallback(
    async (nextState: StudentCompetencyTrack, noticeText?: string) => {
      setCompetencyState(nextState);
      const saved = await persistStudentCompetencyState({
        studentUid: !isTeacherPreview && !isGuestMode ? studentUid : undefined,
        studentKey,
        studentName,
        studentCode,
        classJoinCode: classJoinCode || activeClassRoster?.joinCode,
        teacherId: resolvedTeacherId,
        track: curriculumTrack,
        competencyTrack: nextState,
        xpProfile: effortXpProfile,
      });
      setCompetencyState(saved);
      if (noticeText) {
        setNotice({ type: 'success', text: noticeText });
      }
    },
    [
      isTeacherPreview,
      isGuestMode,
      studentUid,
      studentKey,
      studentName,
      studentCode,
      classJoinCode,
      activeClassRoster?.joinCode,
      resolvedTeacherId,
      curriculumTrack,
      effortXpProfile,
    ]
  );

  const handleJumpToRoadmapNode = useCallback(
    (node: CurriculumNode) => {
      const m = node.lessonRange.match(/Bài\s+(\d+)/i);
      if (m) {
        const toc = CHAPTER3_TOC_LESSONS.find((t) =>
          new RegExp(`\\bBài\\s+${m[1]}\\b`, 'i').test(t.lessonKey)
        );
        if (toc) {
          setLessonFilter(toc.lessonKey);
          setCurrentPdfPage(toc.fromPage);
          setRightPaneMode('pdf');
        }
      }
      setShowRoadmapPanel(false);
    },
    []
  );

  const currentQuestionLock = useMemo(
    () => (currentQuestion ? getLockStateForLessonKey(currentQuestion.lesson) : null),
    [currentQuestion, getLockStateForLessonKey]
  );

  const submittedAssessmentQuestionIds = useMemo(() => {
    const ids = new Set<string>();
    assignments.forEach((a) => {
      if (a.mode === 'assessment' && submittedAssignIds.includes(a.id)) {
        a.questionIds.forEach((qId) => ids.add(qId));
      }
    });
    if (activeAssignment?.mode === 'assessment' && submittedAssignIds.includes(activeAssignment.id)) {
      activeAssignment.questionIds.forEach((qId) => ids.add(qId));
    }
    return Array.from(ids);
  }, [assignments, activeAssignment, submittedAssignIds]);

  const persistProgress = useCallback(
    async (
      modeToSave: WorkbookAssignmentMode,
      nextModeAnswers: Record<string, WorkbookAnswerRecord>,
      nextSubmittedIds: string[],
      nextInProgressIds: string[],
      historyEvents?: WorkbookModeHistoryEntry[],
      extraSubmittedAssessQuestionIds?: string[],
      extraConductMeta?: {
        unansweredQuestionIds?: string[];
        wrongQuestionIds?: string[];
        conductLevel?: 'good' | 'slow_weak' | 'poor_conduct';
        conductReasons?: string[];
        awayCount?: number;
      }
    ) => {
      if (!activeBook || isTeacherPreview) return;
      const updatedAnswersByMode = {
        ...answersByMode,
        [modeToSave]: nextModeAnswers,
      };
      const combinedAnswers: Record<string, WorkbookAnswerRecord> = {
        ...updatedAnswersByMode.practice,
        ...updatedAnswersByMode.assessment,
      };
      const summary = computeWorkbookSummary(activeBook.questions, combinedAnswers);
      const assessQuestionIdSet = new Set([
        ...submittedAssessmentQuestionIds,
        ...(extraSubmittedAssessQuestionIds || []),
      ]);
      const modeScores = computeModeScoresSummary(
        activeBook.questions,
        updatedAnswersByMode,
        undefined,
        assessQuestionIdSet
      );
      const localPayload: StudentWorkbookDoc = {
        id: activeBook.id,
        studentId: studentUid || studentKey,
        ...(resolvedTeacherId ? { teacherId: resolvedTeacherId } : {}),
        bookId: activeBook.id,
        studentName,
        ...(studentCode ? { studentCode } : {}),
        ...(classJoinCode || activeClassRoster?.joinCode
          ? { classJoinCode: classJoinCode || activeClassRoster?.joinCode }
          : {}),
        answers: combinedAnswers,
        answersByMode: updatedAnswersByMode,
        practiceScorePct: modeScores.practiceScorePct,
        assessmentScorePct: modeScores.assessmentScorePct,
        practiceAnsweredCount: modeScores.practiceAnsweredCount,
        assessmentAnsweredCount: modeScores.assessmentAnsweredCount,
        submittedAssignIds: nextSubmittedIds,
        inProgressAssignIds: nextInProgressIds,
        totalAnswered: summary.totalAnswered,
        totalCorrect: summary.totalCorrect,
        totalEarnedPoints: summary.totalEarnedPoints,
        totalPossiblePoints: summary.totalPossiblePoints,
      };
      saveLocalWorkbookFallback(studentKey, activeBook.id, localPayload);

      if (studentUid && !isGuestMode) {
        await saveStudentWorkbookProgress({
          studentId: studentUid,
          teacherId: resolvedTeacherId,
          bookId: activeBook.id,
          assignmentId: activeAssignment?.assignmentId || activeAssignment?.id,
          bookQuestions: activeBook.questions,
          studentName,
          studentCode,
          classJoinCode: classJoinCode || activeClassRoster?.joinCode,
          mode: modeToSave,
          answers: nextModeAnswers,
          answersByMode: updatedAnswersByMode,
          historyEvents,
          submittedAssessmentQuestionIds: Array.from(assessQuestionIdSet),
          submittedAssignIds: nextSubmittedIds,
          inProgressAssignIds: nextInProgressIds,
          unansweredQuestionIds: extraConductMeta?.unansweredQuestionIds,
          wrongQuestionIds: extraConductMeta?.wrongQuestionIds,
          conductLevel: extraConductMeta?.conductLevel,
          conductReasons: extraConductMeta?.conductReasons,
          awayCount: extraConductMeta?.awayCount,
        });
      }
    },
    [
      activeBook,
      activeAssignment?.assignmentId,
      activeAssignment?.id,
      answersByMode,
      submittedAssessmentQuestionIds,
      studentUid,
      studentKey,
      resolvedTeacherId,
      studentName,
      studentCode,
      classJoinCode,
      activeClassRoster?.joinCode,
      isGuestMode,
      isTeacherPreview,
    ]
  );

  const updateDraft = (questionId: string, patch: Partial<WorkbookResponseInput>) => {
    if (isQuestionLocked(questionId)) return;
    setDraftInputsByMode((prev) => ({
      ...prev,
      [effectiveMode]: {
        ...prev[effectiveMode],
        [questionId]: {
          ...(prev[effectiveMode][questionId] || {}),
          ...patch,
        },
      },
    }));
  };

  const handleSaveSingleQuestion = async (question: WorkbookQuestion) => {
    if (isQuestionLocked(question.id)) {
      setNotice({
        type: 'error',
        text: 'Câu hỏi này đã được nộp ở chế độ 1 lượt nên đã khóa chỉnh sửa.',
      });
      return;
    }

    const draft = draftInputs[question.id] || {};
    const check = gradeWorkbookQuestion(question, draft);
    if (!check.isAnswered) {
      setNotice({
        type: 'error',
        text: 'Em hãy chọn đáp án hoặc nhập đáp số / đính kèm ảnh bài làm trước khi lưu.',
      });
      return;
    }

    if (
      effectiveMode === 'assessment' &&
      effectivePolicy.requireWorkImageForTLN &&
      question.type === 'TLN' &&
      !draft.imageUrl?.trim()
    ) {
      setNotice({
        type: 'error',
        text: 'Bài kiểm tra chốt yêu cầu chụp/tải ảnh bài làm cho câu TLN trước khi lưu.',
      });
      return;
    }

    setSavingQuestionId(question.id);
    setNotice(null);
    try {
      const record = buildWorkbookAnswerRecord(
        question,
        draft,
        activeAssignment?.id,
        effectiveMode
      );
      const nextModeAnswers = { ...answersMap, [question.id]: record };
      const assignId = activeAssignment?.id;
      const nextInProgress =
        assignId && !submittedAssignIds.includes(assignId)
          ? Array.from(new Set([...inProgressAssignIds, assignId]))
          : inProgressAssignIds;

      setAnswersByMode((prev) => ({ ...prev, [effectiveMode]: nextModeAnswers }));
      setInProgressAssignIds(nextInProgress);
      await persistProgress(
        effectiveMode,
        nextModeAnswers,
        submittedAssignIds,
        nextInProgress,
        [
          {
            questionId: record.questionId,
            ...(record.assignId ? { assignId: record.assignId } : {}),
            earnedPoints: record.earnedPoints,
            maxPoints: record.maxPoints,
            isCorrect: record.isCorrect,
            ...(record.isPartial ? { isPartial: true } : {}),
            ...(record.needsTeacherReview ? { needsTeacherReview: true } : {}),
            updatedAtIso: record.updatedAtIso,
          },
        ]
      );

      // XP calculation strictly decoupled from competency unlocks & remediationQueue state.
      let singleAwardedXp = 0;
      const isClearingRemediation = Boolean(
        record.isCorrect && (competencyState.remediationQueue || []).includes(question.id)
      );
      if (!isTeacherPreview) {
        const xpLedgerKey = `diem10_wb_q_xp_v1_${studentKey}_${activeBook.id}`;
        const xpLedger = loadQuestionXpLedger(xpLedgerKey);
        const prevXp = xpLedger[question.id] || { earnedXp: 0, attempts: 0 };
        const gradedCheck = gradeWorkbookQuestion(question, draft);
        const xpRes = computeQuestionXpAward({
          type: question.type,
          xpConfig: question.xpConfig,
          isCorrect: record.isCorrect,
          isPartial: record.isPartial,
          correctStatementsCount: gradedCheck.correctStatementsCount,
          totalStatementsCount: question.subQuestions?.length || 4,
          attemptNumber: prevXp.attempts + 1,
          alreadyEarnedXp: prevXp.earnedXp,
          isRemediationClear: isClearingRemediation,
        });
        record.xpEarned = xpRes.xpEarned;
        xpLedger[question.id] = {
          earnedXp: xpRes.cumulativeXp,
          attempts: prevXp.attempts + 1,
        };
        saveQuestionXpLedger(xpLedgerKey, xpLedger);

        if (xpRes.xpEarned > 0 && onWorkbookXpAwarded) {
          try {
            const outcome = awardXPAndUpdateStreak({
              studentKey,
              amount: xpRes.xpEarned,
              source: effectiveMode === 'assessment' ? 'exam' : 'practice',
              state: rewardState,
            });
            singleAwardedXp = outcome.xpAwarded;
            onWorkbookXpAwarded(outcome.state);
          } catch {
            // Non-blocking XP update
          }
        }
      }

      if (!isTeacherPreview) {
        if (isClearingRemediation) {
          const cleared = clearRemediationItem({
            track: curriculumTrack,
            competency: competencyState,
            questionId: question.id,
            xpProfile: effortXpProfile,
          });
          void handlePersistCompetency(cleared);
        } else if (!record.isCorrect && !record.needsTeacherReview) {
          const enqueued = enqueueRemediationItems({
            track: curriculumTrack,
            competency: competencyState,
            questionIds: [question.id],
            xpProfile: effortXpProfile,
          });
          void handlePersistCompetency(enqueued);
        }
      }

      if (effectivePolicy.showHints) {
        setShowSolutionDetail(true);
      }

      if (effectiveMode === 'assessment') {
        setNotice({
          type: 'success',
          text: `Đã ghi nhận bài làm câu ${question.id}${singleAwardedXp > 0 ? ` (+${singleAwardedXp} XP)` : ''}. Nhấn "Nộp bài kiểm tra chốt" khi hoàn tất tất cả các câu.`,
        });
      } else {
        setNotice({
          type: 'success',
          text: record.isCorrect
            ? `Đã chấm ${question.id}: ĐÚNG${singleAwardedXp > 0 ? ` (+${singleAwardedXp} XP)` : ' (đã nhận đủ XP câu này)'}!`
            : record.isPartial
              ? `Đã chấm ${question.id}: ĐÚNG MỘT PHẦN${singleAwardedXp > 0 ? ` (+${singleAwardedXp} XP theo số ý đúng)` : ''}. Kiểm tra kỹ từng ý để hoàn thiện nhé!`
              : record.needsTeacherReview
                ? `Đã lưu ${question.id} để giáo viên xem & đối chiếu.`
                : `Đã lưu ${question.id}: CHƯA ĐÚNG. Đã thêm vào nhiệm vụ ôn câu tương tự!`,
        });
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu câu trả lời. Vui lòng thử lại.',
      });
    } finally {
      setSavingQuestionId(null);
    }
  };

  const handleSubmitQuestions = useCallback(
    async (
      targetQuestions: WorkbookQuestion[],
      scopeKeyForOnce: string,
      options: { isFullScope: boolean; autoSubmittedFromTimer?: boolean }
    ) => {
      if (!activeBook || targetQuestions.length === 0) return;
      const autoSubmittedFromTimer = Boolean(options.autoSubmittedFromTimer);
      const isAlreadyLocked = options.isFullScope
        ? isCurrentScopeOnceSubmitted
        : isCurrentPageOnceSubmitted;
      if (isAssessmentLocked || (effectiveAttemptMode === 'once' && isAlreadyLocked)) {
        setNotice({
          type: 'error',
          text: 'Phần bài này đã được nộp trước đó và đang ở chế độ khóa 1 lượt nộp.',
        });
        return;
      }

      if (
        !autoSubmittedFromTimer &&
        effectiveMode === 'assessment' &&
        effectivePolicy.requireWorkImageForTLN
      ) {
        const missingTlnPhoto = targetQuestions.find((q) => {
          if (q.type !== 'TLN') return false;
          const draft = draftInputs[q.id];
          const answeredText = Boolean(draft?.textAnswer?.trim() || draft?.scratchpad?.trim());
          return answeredText && !draft?.imageUrl?.trim();
        });
        if (missingTlnPhoto) {
          setNotice({
            type: 'error',
            text: `Câu ${missingTlnPhoto.id} (TLN) bắt buộc tải ảnh bài làm lên Google Drive trước khi nộp bài kiểm tra.`,
          });
          selectQuestionAndSyncPage(missingTlnPhoto);
          return;
        }
      }

      setSubmittingAssignment(true);
      setNotice(null);
      try {
        const nextModeAnswers = { ...answersMap };
        const historyEvents: WorkbookModeHistoryEntry[] = [];
        let newlyGraded = 0;
        let batchComputedXp = 0;
        const batchXpLedgerKey = `diem10_wb_q_xp_v1_${studentKey}_${activeBook.id}`;
        const batchXpLedger = isTeacherPreview ? {} : loadQuestionXpLedger(batchXpLedgerKey);
        const remQueueSet = new Set(competencyState.remediationQueue || []);

        for (const q of targetQuestions) {
          const draft = draftInputs[q.id];
          if (!draft) continue;
          const check = gradeWorkbookQuestion(q, draft);
          if (check.isAnswered) {
            const rec = buildWorkbookAnswerRecord(
              q,
              draft,
              activeAssignment?.id,
              effectiveMode
            );
            const prevXp = batchXpLedger[q.id] || { earnedXp: 0, attempts: 0 };
            const xpRes = computeQuestionXpAward({
              type: q.type,
              xpConfig: q.xpConfig,
              isCorrect: rec.isCorrect,
              isPartial: rec.isPartial,
              correctStatementsCount: check.correctStatementsCount,
              totalStatementsCount: q.subQuestions?.length || 4,
              attemptNumber: prevXp.attempts + 1,
              alreadyEarnedXp: prevXp.earnedXp,
              isRemediationClear: rec.isCorrect && remQueueSet.has(q.id),
            });
            rec.xpEarned = xpRes.xpEarned;
            batchComputedXp += xpRes.xpEarned;
            batchXpLedger[q.id] = {
              earnedXp: xpRes.cumulativeXp,
              attempts: prevXp.attempts + 1,
            };

            nextModeAnswers[q.id] = rec;
            historyEvents.push({
              questionId: rec.questionId,
              ...(rec.assignId ? { assignId: rec.assignId } : {}),
              earnedPoints: rec.earnedPoints,
              maxPoints: rec.maxPoints,
              isCorrect: rec.isCorrect,
              ...(rec.isPartial ? { isPartial: true } : {}),
              ...(rec.needsTeacherReview ? { needsTeacherReview: true } : {}),
              updatedAtIso: rec.updatedAtIso,
            });
            newlyGraded += 1;
          }
        }

        const assignId = options.isFullScope ? activeAssignment?.id : undefined;
        const nextSubmitted = assignId
          ? Array.from(new Set([...submittedAssignIds, assignId]))
          : submittedAssignIds;
        const nextInProgress = assignId
          ? inProgressAssignIds.filter((id) => id !== assignId)
          : inProgressAssignIds;

        // Lock controls persistently when in single-attempt mode (attemptMode === 'once')
        if (effectiveAttemptMode === 'once') {
          const nextOnceMap: Record<string, OnceSubmittedEntry> = {
            ...onceSubmittedMap,
            [scopeKeyForOnce]: {
              submitted: true,
              submittedAtIso: new Date().toISOString(),
              questionIds: targetQuestions.map((q) => q.id),
            },
          };
          setOnceSubmittedMap(nextOnceMap);
          saveLocalWorkbookMeta(studentKey, activeBook.id, {
            attemptMode: effectiveMode === 'assessment' ? 'once' : attemptMode,
            onceSubmittedMap: nextOnceMap,
          });
        }

        const stats = computeWorkbookSummary(targetQuestions, nextModeAnswers);
        const unansweredQIds = targetQuestions
          .filter((q) => !nextModeAnswers[q.id])
          .map((q) => q.id);
        const wrongQIds = targetQuestions
          .filter((q) => {
            const r = nextModeAnswers[q.id];
            return Boolean(r && !r.isCorrect && !r.needsTeacherReview);
          })
          .map((q) => q.id);
        const conductEval = evaluateWorkbookConductAndAlerts({
          totalQuestions: targetQuestions.length,
          answeredCount: stats.totalAnswered,
          correctCount: stats.totalCorrect,
          unansweredCount: unansweredQIds.length,
          wrongCount: wrongQIds.length,
          status: 'submitted',
          dueAtIso: activeAssignment?.dueAt || activeAssignment?.deadlineAtIso,
          submittedAtIso: new Date().toISOString(),
          awayCount,
        });

        setAnswersByMode((prev) => ({ ...prev, [effectiveMode]: nextModeAnswers }));
        setSubmittedAssignIds(nextSubmitted);
        setInProgressAssignIds(nextInProgress);
        await persistProgress(
          effectiveMode,
          nextModeAnswers,
          nextSubmitted,
          nextInProgress,
          historyEvents.slice(-40),
          effectiveMode === 'assessment' && activeAssignment && options.isFullScope
            ? activeAssignment.questionIds
            : undefined,
          {
            unansweredQuestionIds: unansweredQIds,
            wrongQuestionIds: wrongQIds,
            conductLevel: conductEval.conductLevel,
            conductReasons: conductEval.conductReasons,
            awayCount,
          }
        );

        if (!isTeacherPreview && wrongQIds.length > 0) {
          const updatedRem = enqueueRemediationItems({
            track: curriculumTrack,
            competency: competencyState,
            questionIds: wrongQIds,
            xpProfile: effortXpProfile,
          });
          void handlePersistCompetency(updatedRem);
        }

        let awardedXp = 0;
        if (newlyGraded > 0 && !isTeacherPreview) {
          saveQuestionXpLedger(batchXpLedgerKey, batchXpLedger);
          if (batchComputedXp > 0 && onWorkbookXpAwarded) {
            try {
              const outcome = awardXPAndUpdateStreak({
                studentKey,
                amount: batchComputedXp,
                source: effectiveMode === 'assessment' ? 'exam' : 'practice',
                state: rewardState,
              });
              awardedXp = outcome.xpAwarded;
              onWorkbookXpAwarded(outcome.state);
            } catch {
              // Non-blocking XP update
            }
          }
        }

        const pct =
          stats.totalQuestions > 0
            ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100)
            : 0;
        const labelScope = options.isFullScope ? 'bài' : 'trang này';
        setNotice({
          type: 'success',
          text: autoSubmittedFromTimer
            ? `Hết thời gian! Đã tự động nộp bài (Đúng ${stats.totalCorrect}/${stats.totalQuestions} câu · ${pct}%${awardedXp > 0 ? ` · +${awardedXp} XP` : ''}).`
            : effectiveAttemptMode === 'once'
              ? `Đã nộp ${labelScope} & khóa chỉnh sửa (Đúng ${stats.totalCorrect}/${stats.totalQuestions} câu · ${pct}%${awardedXp > 0 ? ` · +${awardedXp} XP` : ''}).`
              : `Đã chấm ${labelScope} (Đúng ${stats.totalCorrect}/${stats.totalQuestions} câu · ${pct}%${awardedXp > 0 ? ` · +${awardedXp} XP` : ''}).`,
        });
      } catch (err) {
        setNotice({
          type: 'error',
          text: err instanceof Error ? err.message : 'Không thể nộp vở bài tập.',
        });
      } finally {
        setSubmittingAssignment(false);
      }
    },
    [
      activeBook,
      isCurrentScopeOnceSubmitted,
      isCurrentPageOnceSubmitted,
      isAssessmentLocked,
      effectiveAttemptMode,
      effectiveMode,
      effectivePolicy.requireWorkImageForTLN,
      draftInputs,
      answersMap,
      activeAssignment,
      submittedAssignIds,
      inProgressAssignIds,
      onceSubmittedMap,
      attemptMode,
      awayCount,
      studentKey,
      persistProgress,
      curriculumTrack,
      competencyState,
      effortXpProfile,
      handlePersistCompetency,
      onWorkbookXpAwarded,
      isTeacherPreview,
      rewardState,
    ]
  );

  const handleSubmitCurrentScope = useCallback(
    async (autoSubmittedFromTimer: boolean = false) => {
      await handleSubmitQuestions(scopedQuestions, currentScopeKey, {
        isFullScope: true,
        autoSubmittedFromTimer,
      });
    },
    [handleSubmitQuestions, scopedQuestions, currentScopeKey]
  );

  const handleSubmitCurrentPage = useCallback(async () => {
    await handleSubmitQuestions(activePageQuestions, currentPageScopeKey, {
      isFullScope: false,
    });
  }, [handleSubmitQuestions, activePageQuestions, currentPageScopeKey]);

  // Countdown timer for timed assessment assignments
  useEffect(() => {
    const durationMin = effectivePolicy.durationMinutes;
    const assignId = activeAssignment?.id;
    if (
      effectiveMode !== 'assessment' ||
      !durationMin ||
      durationMin <= 0 ||
      !assignId ||
      isCurrentAssignmentSubmitted ||
      isTeacherPreview
    ) {
      setRemainingSeconds(null);
      return;
    }

    const storageKey = `diem10_wb_timer_${studentKey}_${assignId}`;
    let deadlineMs = 0;
    try {
      const saved = Number(localStorage.getItem(storageKey));
      if (Number.isFinite(saved) && saved > Date.now() - 1000) {
        deadlineMs = saved;
      } else {
        deadlineMs = Date.now() + durationMin * 60 * 1000;
        localStorage.setItem(storageKey, String(deadlineMs));
      }
    } catch {
      deadlineMs = Date.now() + durationMin * 60 * 1000;
    }

    const tick = () => {
      const secs = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs <= 0 && autoSubmittedAssignRef.current !== assignId) {
        autoSubmittedAssignRef.current = assignId;
        void handleSubmitCurrentScope(true);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [
    effectiveMode,
    effectivePolicy.durationMinutes,
    activeAssignment?.id,
    isCurrentAssignmentSubmitted,
    isTeacherPreview,
    studentKey,
    handleSubmitCurrentScope,
  ]);

  const triggerPhotoUpload = (question: WorkbookQuestion) => {
    if (isQuestionLocked(question.id)) return;
    photoTargetQuestionRef.current = question;
    photoInputRef.current?.click();
  };

  const handlePhotoFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const question = photoTargetQuestionRef.current;
    if (!file || !question || isQuestionLocked(question.id)) return;

    setUploadingPhotoId(question.id);
    setNotice(null);
    try {
      const compressed = await compressPhotoForDrive(file);
      const uploaded = await uploadEssayPhotoToDrive({
        className: activeClassRoster?.className || classJoinCode || 'VoBaiTap',
        batchName: buildDriveBatchName(activeBook?.id || 'VBT', 'VoBaiTap'),
        fileName: buildEssayDriveFileName({
          className: activeClassRoster?.className || classJoinCode || 'Lop',
          studentCode: studentCode || 'HS',
          studentName,
          questionLabel: question.id,
        }),
        mimeType: compressed.mimeType,
        base64: compressed.base64,
      });

      const currentDraft = draftInputs[question.id] || {};
      const nextDraft: WorkbookResponseInput = {
        ...currentDraft,
        imageUrl: uploaded.fileUrl,
      };
      updateDraft(question.id, { imageUrl: uploaded.fileUrl });

      const rec = buildWorkbookAnswerRecord(
        question,
        nextDraft,
        activeAssignment?.id,
        effectiveMode
      );
      const nextModeAnswers = { ...answersMap, [question.id]: rec };
      setAnswersByMode((prev) => ({ ...prev, [effectiveMode]: nextModeAnswers }));
      await persistProgress(
        effectiveMode,
        nextModeAnswers,
        submittedAssignIds,
        inProgressAssignIds
      );

      setNotice({
        type: 'success',
        text: `Đã tải ảnh bài giải ${question.id} lên Google Drive và lưu vào vở của em.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải ảnh bài làm lên Google Drive.',
      });
    } finally {
      setUploadingPhotoId(null);
    }
  };

  const jumpToPdfPage = (page: number) => {
    const clamped = Math.max(1, Math.min(totalBookPages, Math.floor(page || 1)));
    setCurrentPdfPage(clamped);
    setRightPaneMode('pdf');
  };

  const handleSelectTocLesson = (lessonKey: string, fromPage: number) => {
    setLessonFilter(lessonKey);
    jumpToPdfPage(fromPage);
    setIsTocDrawerOpen(false);
  };

  // Track visibility transitions for workbook conduct monitoring (skipped in Teacher Preview or when locked)
  useEffect(() => {
    if (isTeacherPreview || isAssessmentLocked || activePdfPart) return;
    const handleVisibility = () => {
      if (document.hidden) {
        setAwayCount((prev) => prev + 1);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isTeacherPreview, isAssessmentLocked, activePdfPart]);

  const currentSavedRecord = currentQuestion ? answersMap[currentQuestion.id] : undefined;

  const workbookConductEval = useMemo(() => {
    const wrongCount = scopedQuestions.filter((q) => {
      const r = answersMap[q.id];
      return Boolean(r && !r.isCorrect && !r.needsTeacherReview);
    }).length;
    const unansweredCount = scopedQuestions.filter((q) => !answersMap[q.id]).length;
    return evaluateWorkbookConductAndAlerts({
      totalQuestions: scopedQuestions.length,
      answeredCount: scopedSummary.totalAnswered,
      correctCount: scopedSummary.totalCorrect,
      unansweredCount,
      wrongCount,
      status: isCurrentAssignmentSubmitted
        ? 'submitted'
        : scopedSummary.totalAnswered > 0
          ? 'in_progress'
          : 'not_started',
      dueAtIso: activeAssignment?.dueAt || activeAssignment?.deadlineAtIso,
      awayCount,
    });
  }, [
    scopedQuestions,
    answersMap,
    scopedSummary.totalAnswered,
    scopedSummary.totalCorrect,
    isCurrentAssignmentSubmitted,
    activeAssignment?.dueAt,
    activeAssignment?.deadlineAtIso,
    awayCount,
  ]);

  useEffect(() => {
    if (workbookConductEval.conductLevel !== 'poor_conduct') {
      setPoorOverlayDismissed(false);
    }
  }, [workbookConductEval.conductLevel]);

  // Send 1-time automatic alert to class teacher on poor_conduct (never in teacher preview or guest mode)
  useEffect(() => {
    if (
      loadingInitial ||
      isTeacherPreview ||
      isGuestMode ||
      Boolean(activePdfPart) ||
      !isDiagnosticCompleted ||
      workbookConductEval.conductLevel !== 'poor_conduct' ||
      !resolvedTeacherId
    ) {
      return;
    }
    const targetScopeId = activeAssignment?.id || activeBook?.id || 'default';
    const alertKey = `diem10_wb_alert_${studentKey}_${targetScopeId}`;
    try {
      if (localStorage.getItem(alertKey)) return;
      localStorage.setItem(alertKey, new Date().toISOString());
    } catch {
      return;
    }
    const reasonsText = workbookConductEval.conductReasons.join(' ');
    const targetTitle = activeAssignment?.title || activeBook?.title || 'Vở bài tập Vật lí';
    void sendDirectMessage({
      teacherId: resolvedTeacherId,
      studentId: studentUid || studentKey,
      studentUid: studentUid || undefined,
      studentName,
      studentCode,
      className: activeClassRoster?.className || classJoinCode || 'Vở bài tập',
      classJoinCode: classJoinCode || activeClassRoster?.joinCode,
      senderRole: 'student',
      senderName: studentName,
      examId: targetScopeId,
      examTitle: targetTitle,
      askReason: 'Cảnh báo ý thức làm bài',
      content: `[Cảnh báo ý thức tự động] Em ${studentName}${studentCode ? ` (${studentCode})` : ''} ở bài "${targetTitle}": ${reasonsText}`,
    }).catch((err) => {
      console.warn('Auto workbook poor_conduct teacher reminder warning:', err);
    });
  }, [
    loadingInitial,
    isTeacherPreview,
    isGuestMode,
    activePdfPart,
    isDiagnosticCompleted,
    workbookConductEval.conductLevel,
    workbookConductEval.conductReasons,
    resolvedTeacherId,
    activeAssignment?.id,
    activeAssignment?.title,
    activeBook?.id,
    activeBook?.title,
    studentKey,
    studentUid,
    studentName,
    studentCode,
    activeClassRoster?.className,
    activeClassRoster?.joinCode,
    classJoinCode,
  ]);

  return (
    <div
      className={`relative w-full max-w-full min-w-0 box-border min-h-[calc(100vh-4.5rem)] rounded-3xl overflow-x-clip p-2.5 sm:p-4 lg:p-5 space-y-4 ${
        isTet
          ? 'tet-workbook-desk border border-[#DFB963]'
          : 'border border-[#D4BD98]'
      }`}
      style={
        isTet
          ? undefined
          : {
              background: 'linear-gradient(180deg, #EFE2CD 0%, #E4CFAF 48%, #D9BF99 100%)',
            }
      }
    >
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handlePhotoFileSelected(e)}
      />

      {isTet && !isTeacherPreview && !activePdfPart && (
        <TetWorkbookLanternsOverlay leftPoem="Khai bút đầu xuân" rightPoem="Vạn sự như ý" />
      )}

      {/* Calm, non-flashing full-screen red overlay for poor_conduct */}
      {!isTeacherPreview &&
        !loadingInitial &&
        !activePdfPart &&
        isDiagnosticCompleted &&
        workbookConductEval.conductLevel === 'poor_conduct' &&
        !poorOverlayDismissed && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Cảnh báo ý thức làm bài"
            className="fixed inset-0 z-50 bg-rose-950/92 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="max-w-lg w-full rounded-3xl bg-[#FFF8F8] border-2 border-rose-400 shadow-2xl p-6 space-y-4 text-[#450A0A]">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-black uppercase tracking-wider text-rose-700">
                    Nhắc nhở từ hệ thống lớp học 10điểmly
                  </div>
                  <h3 className="text-lg font-black text-rose-950">
                    {workbookConductEval.warningTitle}
                  </h3>
                </div>
              </div>

              <ul className="space-y-1.5 text-sm font-semibold text-rose-900 bg-rose-50 border border-rose-200 rounded-2xl p-3.5">
                {workbookConductEval.conductReasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>

              <p className="text-xs font-medium text-rose-900/90">
                Thông báo nhắc nhở đã được ghi nhận gửi về giáo viên quản lí lớp. Em hãy tập trung hoàn thành đầy đủ các câu còn trống nhé!
              </p>

              <button
                type="button"
                onClick={() => setPoorOverlayDismissed(true)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-700 hover:bg-rose-800 text-white text-sm font-extrabold shadow-sm cursor-pointer transition-colors"
              >
                <span>Đã hiểu · Vào làm ngay</span>
              </button>
            </div>
          </div>
        )}

      {/* Subtle Warm Oak Study Desk Grain + Non-Interactive Edge Props (default theme only) */}
      {!isTet && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(130,90,46,0.06) 0px, rgba(130,90,46,0.06) 2px, transparent 2px, transparent 36px), repeating-linear-gradient(0deg, rgba(255,255,255,0.2) 0px, rgba(255,255,255,0.2) 1px, transparent 1px, transparent 8px)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-amber-200/40 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none select-none hidden 2xl:flex items-end gap-1.5 absolute bottom-5 left-5 px-3 py-1.5 rounded-lg bg-[#E7D4B4]/90 border border-[#C3A474]/70 shadow-sm -rotate-3"
          >
            {Array.from({ length: 10 }).map((_, idx) => (
              <span
                key={idx}
                className={`w-[1.5px] rounded-full bg-[#7C562C]/75 ${
                  idx % 2 === 0 ? 'h-3.5' : 'h-2'
                }`}
              />
            ))}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none select-none hidden 2xl:block absolute bottom-6 right-5 w-16 h-20 rounded-md bg-[#FFFDF6]/90 border border-[#D4C3A3] shadow-sm rotate-6 p-2 space-y-1.5"
          >
            <div className="h-[1px] bg-sky-200" />
            <div className="h-[1px] bg-sky-200" />
            <div className="h-[1px] bg-sky-200" />
            <div className="h-[1px] bg-sky-200" />
            <div className="h-[1px] bg-sky-200" />
          </div>
        </>
      )}

      {/* ============ FLOATING TOP HEADER BAR ============ */}
      <header
        className={`relative z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-7xl'}`}
      >
        <div
          className={`rounded-2xl px-3.5 sm:px-5 py-3 flex flex-col gap-2.5 overflow-x-clip ${
            isTet
              ? 'tet-workbook-header text-[#FFF9E8] border border-[#DFB04C]'
              : 'bg-[#FFFDF7]/95 backdrop-blur-sm border border-[#DFCFAF] shadow-[0_12px_28px_-14px_rgba(74,42,16,0.34)]'
          }`}
        >
          {/* Row 1: Left Identity + Right Student Sync Status */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                  isTet
                    ? 'bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-[#580608] border border-[#FEF08A]'
                    : 'bg-gradient-to-br from-[#19325A] to-[#2563EB] text-white'
                }`}
              >
                <BookOpen className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-extrabold uppercase tracking-[0.06em] min-w-0 ${
                    isTet ? 'text-[#FDE68A]' : 'text-[#9A5B13]'
                  }`}
                >
                  <span className="whitespace-nowrap shrink-0">
                    {isTet ? '10ĐIỂMLY · VỞ BÀI TẬP TẾT' : 'VỞ BÀI TẬP IN SỐ HÓA'}
                  </span>
                  <span aria-hidden="true" className="shrink-0">·</span>
                  <span className="whitespace-nowrap shrink-0">
                    LỚP {activePdfPart?.grade || activeBook?.grade || studentGrade || '12'}
                  </span>
                  <span aria-hidden="true" className="shrink-0">·</span>
                  <span className="min-w-0 truncate">
                    {activePdfPart?.chapter || activeBook?.chapter || 'VỞ BÀI TẬP TƯƠNG TÁC'}
                  </span>
                </div>
                <h1
                  className={`text-sm sm:text-base font-extrabold truncate leading-snug ${
                    isTet ? 'text-[#FFFDF5]' : 'text-[#162B4D]'
                  }`}
                >
                  {activePdfPart
                    ? activePdfPart.title
                    : lessonFilter !== 'all'
                      ? lessonFilter
                      : activeTocLesson?.lessonKey || activeBook?.title || 'Vở bài tập tương tác'}
                </h1>
              </div>
            </div>

            {/* Clean unboxed typographic status strip (Đúng/Sai + XP only, NO point scores) */}
            <div
              className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold shrink-0 max-w-full ${
                isTet ? 'text-[#FFF3D1]' : 'text-[#4A2611]'
              }`}
            >
              <span className="whitespace-nowrap">
                HS: <strong>{studentName}</strong>
                {studentCode ? ` (${studentCode})` : ''}
                {activeClassRoster?.className ? ` · ${activeClassRoster.className}` : ''}
              </span>
              <span className={isTet ? 'text-[#DFB04C]' : 'text-[#C7B390]'} aria-hidden="true">
                |
              </span>
              <span className={`font-bold whitespace-nowrap ${isTet ? 'text-[#FDE68A]' : 'text-[#1D4ED8]'}`}>
                {resolvedTeacherId ? 'Đồng bộ Giáo viên' : 'Vở cá nhân'}
              </span>
              <span className={isTet ? 'text-[#DFB04C]' : 'text-[#C7B390]'} aria-hidden="true">
                |
              </span>
              <span
                className={`font-extrabold tabular-nums whitespace-nowrap ${
                  isTet ? 'text-[#86EFAC]' : 'text-emerald-700'
                }`}
              >
                {completionPct}% hoàn thành · Đúng {overallSummary.totalCorrect}/
                {overallSummary.totalQuestions} câu
              </span>
              {isTet && (
                <TetWorkbookLuckyEnvelopeBadge xpText={`+${effortXpProfile.totalXp} XP`} />
              )}
            </div>
          </div>

          {/* Row 2: Quick Action Toolbar (wraps cleanly so no button is ever clipped) */}
          <div
            className={`flex flex-wrap items-center justify-start lg:justify-end gap-2 pt-2 border-t min-w-0 ${
              isTet ? 'border-[#F5C560]/25' : 'border-[#E7D8BE]'
            }`}
          >
            <div className="shrink-0 whitespace-nowrap">
              <SaveToTetThemeButton teacherId={resolvedTeacherId} compact />
            </div>

            <button
              type="button"
              onClick={() => setIsTocDrawerOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isTet
                  ? 'bg-[#FFF5D4] hover:bg-white border border-[#E5B856] text-[#6B120C]'
                  : 'bg-[#F5E7CE] hover:bg-[#ECD7B2] border border-[#D9BC8A] text-[#4A2611]'
              }`}
            >
              <List className={`w-3.5 h-3.5 shrink-0 ${isTet ? 'text-[#B91C1C]' : 'text-[#9A5B13]'}`} />
              <span>Mục lục bài tập</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setRightPaneMode((prev) => (prev === 'pdf' ? 'spread' : 'pdf'))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isTet
                  ? 'bg-[#FFF7DF]/15 hover:bg-[#FFF7DF]/25 border border-[#F5C560]/45 text-[#FFF9E8]'
                  : 'bg-white hover:bg-[#F7F1E3] border border-[#DDD0B8] text-[#162B4D]'
              }`}
            >
              <FileText className={`w-3.5 h-3.5 shrink-0 ${isTet ? 'text-[#FDE68A]' : 'text-[#2563EB]'}`} />
              <span>
                {rightPaneMode === 'pdf' ? 'Đổi trang đôi câu hỏi' : 'Xem phiếu PDF gốc'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsWideMode((prev) => !prev)}
              className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isTet
                  ? 'bg-[#FFF7DF]/15 hover:bg-[#FFF7DF]/25 border border-[#F5C560]/45 text-[#FFF9E8]'
                  : 'bg-white hover:bg-[#F7F1E3] border border-[#DDD0B8] text-[#162B4D]'
              }`}
            >
              {isWideMode ? (
                <Minimize2 className={`w-3.5 h-3.5 shrink-0 ${isTet ? 'text-[#FDE68A]' : 'text-[#6E563B]'}`} />
              ) : (
                <Maximize2 className={`w-3.5 h-3.5 shrink-0 ${isTet ? 'text-[#FDE68A]' : 'text-[#6E563B]'}`} />
              )}
              <span>{isWideMode ? 'Thu gọn' : 'Phóng to'}</span>
            </button>

            {!studentUid && onSignInRequest && (
              <button
                type="button"
                onClick={() => void onSignInRequest()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer shadow-2xs transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Lưu Google</span>
              </button>
            )}
          </div>
        </div>

        {/* Tier 2 PDF Parts Strip + Student JSON Package Opener (always accessible) */}
        <div className="mt-2.5 rounded-2xl bg-[#FFFDF7]/95 border border-[#DFCFAF] px-3.5 py-2.5 flex flex-wrap items-center gap-2 shadow-xs">
          <input
            ref={studentJsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              void file
                .text()
                .then((raw) => {
                  const parsed = parseInteractiveWorkbookPackageJson(raw);
                  const importedPart: WorkbookPdfPart = {
                    partId: parsed.partId,
                    grade: parsed.grade || studentGrade || '12',
                    semester: parsed.semester || 'HK2',
                    chapter: parsed.chapter || 'Vở bài tập tương tác',
                    title: parsed.title || file.name.replace(/\.json$/i, ''),
                    pdfUrl: parsed.pdfMeta.pdfUrl || '',
                    totalPages: Math.max(1, Number(parsed.pdfMeta.totalPages || 1)),
                    mode: parsed.mode,
                    attemptMode: parsed.attemptMode,
                    pins: parsed.pins,
                    answerKey: parsed.answerKey,
                    pdfMeta: parsed.pdfMeta,
                    ...(parsed.questionImagesMap ? { questionImagesMap: parsed.questionImagesMap } : {}),
                    ...(Array.isArray(parsed.extractedQuestions)
                      ? {
                          extractedQuestions: parsed.extractedQuestions.map((q) => {
                            const detail = parsed.explanations?.[q.id];
                            return detail && !q.explanationDetail
                              ? { ...q, explanationDetail: detail }
                              : q;
                          }),
                        }
                      : {}),
                    teacherId: resolvedTeacherId || 'local_json_package',
                    isPublished: true,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  };
                  setPdfParts((prev) => [
                    importedPart,
                    ...prev.filter((p) => p.partId !== importedPart.partId),
                  ]);
                  setActivePdfPartId(importedPart.partId);
                  setNotice({
                    type: 'success',
                    text: `Đã mở gói bài tập "${importedPart.title}" (${parsed.pins.length} câu ghim tương tác).`,
                  });
                })
                .catch((err) => {
                  setNotice({
                    type: 'error',
                    text:
                      err instanceof Error
                        ? err.message
                        : 'Không đọc được file gói bài tập (.json).',
                  });
                });
            }}
          />

          <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#5A2D0C] mr-1 whitespace-nowrap shrink-0">
            Luồng làm bài:
          </span>
          {books.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setActivePdfPartId(null);
                if (deepLinkParams?.partId) onClearDeepLink?.();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors ${
                !activePdfPart
                  ? 'bg-[#19325A] text-white border-[#19325A]'
                  : 'bg-white text-[#162B4D] border-[#D6C7AC] hover:bg-[#FAF3E4]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{activeBook?.title || 'Vở bài tập tùy chỉnh'}</span>
            </button>
          )}

          <span className="text-[11px] font-semibold text-[#334155] mr-1 hidden sm:inline">
            Chọn phiếu hoặc mở gói bài tập để bắt đầu làm:
          </span>
          {pdfParts.map((part) => {
            const sub = pdfSubByPartId[part.partId];
            const isSelected = activePdfPart?.partId === part.partId;
            const statusTag =
              sub?.status === 'submitted'
                ? 'Đã nộp'
                : sub?.status === 'draft'
                  ? 'Nháp'
                  : 'Chưa nộp';
            return (
              <button
                key={part.partId}
                type="button"
                onClick={() => setActivePdfPartId(part.partId)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 rounded-xl text-xs font-bold border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-indigo-700 text-white border-indigo-700'
                    : 'bg-white text-[#162B4D] border-[#C7D7F5] hover:bg-indigo-50'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[180px] truncate">{part.title}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : sub?.status === 'submitted'
                        ? 'bg-emerald-100 text-emerald-800'
                        : sub?.status === 'draft'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {statusTag}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => studentJsonInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 rounded-xl border border-emerald-600/35 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-extrabold cursor-pointer transition-colors ml-auto"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Mở gói bài tập (.json) cho HS</span>
          </button>
        </div>

        {/* Assignment Deep-Link Banner (only shown when scoped by teacher link / page filter) */}
        {!activePdfPart && (activeAssignment || deepLinkParams?.fromPage || deepLinkParams?.toPage) && (
          <div className="mt-2.5 rounded-2xl bg-[#FFFDF7]/95 border border-[#C7D7F5] px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5 shadow-xs">
            <div className="flex items-start gap-2.5 text-xs">
              {effectiveMode === 'assessment' ? (
                <ShieldCheck className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
              ) : (
                <ClipboardCheck className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2 font-extrabold text-[#162B4D]">
                  <span>{activeAssignment?.title || 'Phần bài tập được giao theo liên kết'}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                      effectiveMode === 'assessment'
                        ? 'bg-rose-50 border border-rose-200 text-rose-800'
                        : 'bg-blue-50 border border-blue-200 text-[#1D4ED8]'
                    }`}
                  >
                    {effectiveMode === 'assessment'
                      ? 'Kiểm tra chốt · 1 lượt nộp'
                      : 'Luyện tập · Làm lại nhiều lần'}
                  </span>
                  {remainingSeconds !== null && effectiveMode === 'assessment' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-black tabular-nums">
                      <Clock className="w-3 h-3" />
                      {String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:
                      {String(remainingSeconds % 60).padStart(2, '0')}
                    </span>
                  )}
                  {isCurrentAssignmentSubmitted && canRevealCorrectness && (
                    <span className="text-emerald-700">
                      · Đã nộp (Đúng {scopedSummary.totalCorrect}/{scopedSummary.totalQuestions} câu)
                    </span>
                  )}
                </div>
                <div className="text-[#5B4B3A] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                  {(activeAssignment?.fromPage || deepLinkParams?.fromPage) && (
                    <span className="tabular-nums font-bold">
                      Trang {activeAssignment?.fromPage || deepLinkParams?.fromPage} –{' '}
                      {activeAssignment?.toPage || deepLinkParams?.toPage || totalBookPages}
                    </span>
                  )}
                  {effectiveMode === 'assessment' && effectivePolicy.requireWorkImageForTLN && (
                    <span className="text-amber-800 font-bold">
                      · Bắt buộc ảnh bài làm câu TLN
                    </span>
                  )}
                  {(activeAssignment?.dueAt || activeAssignment?.deadlineAtIso) && (
                    <span className="inline-flex items-center gap-1 tabular-nums text-amber-800 font-semibold">
                      <Clock className="w-3 h-3" />
                      Hạn nộp:{' '}
                      {new Date(
                        (activeAssignment.dueAt || activeAssignment.deadlineAtIso) as string
                      ).toLocaleString('vi-VN')}
                    </span>
                  )}
                  {activeAssignment?.note && <span className="italic">{activeAssignment.note}</span>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex rounded-xl bg-[#EEF2F9] p-0.5 border border-[#D4E0F5]">
                <button
                  type="button"
                  onClick={() => setScopeMode('assigned')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    scopeMode === 'assigned'
                      ? 'bg-[#19325A] text-white'
                      : 'text-[#4A5568] hover:text-[#162B4D]'
                  }`}
                >
                  Phần được giao ({getAssignmentScopedQuestions(activeBook?.questions || [], activeAssignment, deepLinkParams).length})
                </button>
                <button
                  type="button"
                  onClick={() => setScopeMode('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    scopeMode === 'all'
                      ? 'bg-[#19325A] text-white'
                      : 'text-[#4A5568] hover:text-[#162B4D]'
                  }`}
                >
                  Toàn bộ vở ({activeBook?.questions.length || 0})
                </button>
              </div>
              {onClearDeepLink && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveAssignment(null);
                    setScopeMode('all');
                    onClearDeepLink();
                  }}
                  className="text-xs font-bold text-[#6E563B] hover:text-[#162B4D] underline cursor-pointer"
                >
                  Bỏ lọc
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Post-Login Class Assigned Workbook Tasks & Deadlines Card (shown when viewing workbook index/book) */}
      {!activePdfPart && !loadingInitial && (assignments.length > 0 || pdfParts.length > 0) && (
        <section
          aria-label="Bài tập được giao cho lớp và hạn nộp"
          className={`relative z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-7xl'} rounded-2xl p-3.5 sm:p-4 space-y-2.5 shadow-xs ${
            isTet
              ? 'bg-[#FFFDF6]/95 border border-[#DFB963]'
              : 'bg-[#FFFDF7]/95 border border-[#DFCFAF]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-[#8C1B14]">
              <ClipboardList className="w-4 h-4 text-[#B91C1C]" />
              <span>
                Nhiệm vụ được giao cho lớp {activeClassRoster?.className || classJoinCode || 'hiện tại'}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#6B5439]">
              Chấm Đúng/Sai · Giữ nguyên XP · Hoàn thành câu tương tự để mở khóa lộ trình
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {assignments.map((assign) => {
              const isSubmitted = submittedAssignIds.includes(assign.id);
              const isInProgress = !isSubmitted && inProgressAssignIds.includes(assign.id);
              const dueIso = assign.dueAt || assign.deadlineAtIso;
              const isOverdue =
                !isSubmitted && dueIso ? new Date(dueIso).getTime() < Date.now() : false;
              const isSelected = activeAssignment?.id === assign.id && scopeMode === 'assigned';
              return (
                <button
                  key={assign.id}
                  type="button"
                  onClick={() => {
                    setActivePdfPartId(null);
                    setActiveAssignment(assign);
                    setActiveBookId(assign.bookId);
                    setScopeMode('assigned');
                    if (assign.fromPage) jumpToPdfPage(assign.fromPage);
                  }}
                  className={`text-left rounded-xl border p-3 transition-all cursor-pointer space-y-1.5 ${
                    isSelected
                      ? 'bg-[#FFF5DE] border-[#D97706] ring-1 ring-[#D97706]'
                      : isOverdue
                        ? 'bg-rose-50/75 border-rose-300 hover:bg-rose-50'
                        : 'bg-white border-[#E5D3B3] hover:bg-[#FFFBF0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#162B4D] line-clamp-1">
                      {assign.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        isSubmitted
                          ? 'bg-emerald-100 text-emerald-800'
                          : isOverdue
                            ? 'bg-rose-100 text-rose-800'
                            : isInProgress
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isSubmitted
                        ? 'Đã nộp'
                        : isOverdue
                          ? 'Quá hạn'
                          : isInProgress
                            ? 'Đang làm'
                            : 'Chưa làm'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[#5B4B3A]">
                    <span>{assign.questionIds.length} câu</span>
                    <span>·</span>
                    <span>{assign.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}</span>
                    {dueIso && (
                      <>
                        <span>·</span>
                        <span className={isOverdue ? 'text-rose-700 font-bold' : 'text-amber-800'}>
                          Hạn: {new Date(dueIso).toLocaleString('vi-VN')}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}

            {pdfParts.map((part) => {
              const sub = pdfSubByPartId[part.partId];
              const isSubmitted = sub?.status === 'submitted';
              const dueIso = part.dueAt || part.deadlineAtIso;
              const isOverdue =
                !isSubmitted && dueIso ? new Date(dueIso).getTime() < Date.now() : false;
              const totalQ = sub?.totalQuestions || part.pins?.length || part.extractedQuestions?.length || 0;
              return (
                <button
                  key={part.partId}
                  type="button"
                  onClick={() => setActivePdfPartId(part.partId)}
                  className={`text-left rounded-xl border p-3 transition-all cursor-pointer space-y-1.5 ${
                    isOverdue
                      ? 'bg-rose-50/75 border-rose-300 hover:bg-rose-50'
                      : 'bg-white border-[#D6DDF5] hover:bg-indigo-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#162B4D] line-clamp-1">
                      {part.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        isSubmitted
                          ? 'bg-emerald-100 text-emerald-800'
                          : isOverdue
                            ? 'bg-rose-100 text-rose-800'
                            : sub?.status === 'draft'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isSubmitted
                        ? typeof sub?.correctCount === 'number' && totalQ > 0
                          ? `Đã nộp · Đúng ${sub.correctCount}/${totalQ}`
                          : 'Đã nộp'
                        : isOverdue
                          ? 'Quá hạn'
                          : sub?.status === 'draft'
                            ? 'Đang làm'
                            : 'Chưa làm'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[#5B4B3A]">
                    <span>{part.sourceFileType === 'docx' ? 'Phiếu DOCX' : 'Phiếu PDF'}</span>
                    {totalQ > 0 && (
                      <>
                        <span>·</span>
                        <span>{totalQ} câu</span>
                      </>
                    )}
                    {dueIso && (
                      <>
                        <span>·</span>
                        <span className={isOverdue ? 'text-rose-700 font-bold' : 'text-amber-800'}>
                          Hạn: {new Date(dueIso).toLocaleString('vi-VN')}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3-Tier Conduct Feedback Banners (Good / Slow-Weak) */}
      {!isTeacherPreview &&
        !loadingInitial &&
        !activePdfPart &&
        isDiagnosticCompleted &&
        !conductBannerDismissed &&
        workbookConductEval.conductLevel === 'good' && (
          <div
            className={`relative z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-7xl'} rounded-xl border border-emerald-300 bg-emerald-50/95 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-950 shadow-2xs`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>{workbookConductEval.praiseTitle}:</strong> {workbookConductEval.praiseMessage}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setConductBannerDismissed(true)}
              className="text-xs font-bold underline cursor-pointer shrink-0"
            >
              Ẩn
            </button>
          </div>
        )}

      {!isTeacherPreview &&
        !loadingInitial &&
        !activePdfPart &&
        isDiagnosticCompleted &&
        !conductBannerDismissed &&
        workbookConductEval.conductLevel === 'slow_weak' && (
          <div
            className={`relative z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-7xl'} rounded-xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-950 shadow-2xs`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>{workbookConductEval.warningTitle}:</strong> {workbookConductEval.warningMessage}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setConductBannerDismissed(true)}
              className="text-xs font-bold underline cursor-pointer shrink-0"
            >
              Đã rõ
            </button>
          </div>
        )}

      {/* Dual Axis Badges: XP (Effort) vs Competency Position (NEVER unlocks via XP) */}
      {!activePdfPart && (
      <div className={`relative z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-7xl'} space-y-3`}>
        <CompetencyDualBadges
          track={curriculumTrack}
          competency={competencyState}
          xpProfile={effortXpProfile}
          onOpenRoadmap={
            isDiagnosticCompleted ? () => setShowRoadmapPanel((prev) => !prev) : undefined
          }
        />

        {isDiagnosticCompleted && showRoadmapPanel && (
          <div className="rounded-3xl bg-[#FFFDF7] border-2 border-[#E2CFAF] p-4 sm:p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#7E22CE]">
                Lộ trình khóa/mở nấc theo năng lực
              </span>
              <button
                type="button"
                onClick={() => setShowRoadmapPanel(false)}
                className="text-xs font-bold text-[#6E563B] hover:text-[#162B4D] underline cursor-pointer"
              >
                Thu gọn lộ trình
              </button>
            </div>
            <CompetencyTrackPanel
              track={curriculumTrack}
              competency={competencyState}
              xpProfile={effortXpProfile}
              onUpdateCompetency={handlePersistCompetency}
              onSelectNodeForWorkbook={handleJumpToRoadmapNode}
            />
          </div>
        )}
      </div>
      )}

      {/* Notice Feedback */}
      {notice && (
        <div
          className={`relative z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-7xl'} px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 shadow-xs ${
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

      {/* ============ OPEN SPIRAL-BOUND 2-PAGE NOTEBOOK SPREAD ============ */}
      <main
        ref={questionCardRef}
        className={`relative z-10 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-7xl'}`}
      >
        {loadingInitial ? (
          <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-12 flex items-center justify-center gap-3 text-sm font-bold text-[#5B4B3A] shadow-lg">
            <Loader2 className="w-5 h-5 animate-spin text-[#19325A]" />
            <span>Đang mở vở bài tập in số hóa...</span>
          </div>
        ) : activePdfPart ? (
          <StudentWorkbookPdfPartRunner
            part={activePdfPart}
            linkedQuestions={activePdfLinkedQuestions}
            studentUid={studentUid}
            studentKey={studentKey}
            studentName={studentName}
            studentCode={studentCode}
            classJoinCode={classJoinCode}
            activeClassRoster={activeClassRoster}
            boundTeacherId={resolvedTeacherId}
            isGuestMode={isGuestMode}
            isTeacherPreview={isTeacherPreview}
            rewardState={rewardState}
            onWorkbookXpAwarded={onWorkbookXpAwarded}
            onWrongQuestionsEnqueued={(wrongCodes) => {
              if (isTeacherPreview || wrongCodes.length === 0) return;
              const updatedRem = enqueueRemediationItems({
                track: curriculumTrack,
                competency: competencyState,
                questionIds: wrongCodes,
                xpProfile: effortXpProfile,
              });
              void handlePersistCompetency(updatedRem);
            }}
            onSubmissionSaved={(saved) =>
              setPdfSubByPartId((prev) => ({ ...prev, [saved.partId]: saved }))
            }
            onPartLoadedFromJson={(loadedPart) => {
              setPdfParts((prev) => [
                loadedPart,
                ...prev.filter((p) => p.partId !== loadedPart.partId),
              ]);
              setActivePdfPartId(loadedPart.partId);
            }}
            onBackToWorkbookBank={() => {
              setActivePdfPartId(null);
              if (deepLinkParams?.partId) {
                onClearDeepLink?.();
              }
            }}
          />
        ) : books.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-6 sm:p-10 shadow-lg space-y-5 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FAF3E4] border border-[#E6C987] flex items-center justify-center text-[#9A5B13]">
              <BookOpen className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-xl mx-auto">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#162B4D]">
                Vở bài tập tương tác Vật lí
              </h2>
              <p className="text-xs sm:text-sm text-[#5B4B3A]">
                {pdfParts.length > 0
                  ? 'Chọn một phần bài tập bên dưới hoặc mở gói bài tập (.json) do giáo viên gửi để bắt đầu làm bài theo sổ lật 2 trang.'
                  : 'Hiện chưa có phần vở bài tập nào được giao. Bạn có thể mở trực tiếp gói bài tập (.json) từ giáo viên.'}
              </p>
            </div>
            {pdfParts.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {pdfParts.map((part) => (
                  <button
                    key={part.partId}
                    type="button"
                    onClick={() => setActivePdfPartId(part.partId)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#19325A] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{part.title}</span>
                  </button>
                ))}
              </div>
            )}
            <div>
              <button
                type="button"
                onClick={() => studentJsonInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-emerald-600/35 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
              >
                <FileJson className="w-4 h-4" />
                <span>Mở gói bài tập (.json) cho HS</span>
              </button>
            </div>
          </div>
        ) : loadingCompetency ? (
          <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-12 flex items-center justify-center gap-3 text-sm font-bold text-[#5B4B3A] shadow-lg">
            <Loader2 className="w-5 h-5 animate-spin text-[#19325A]" />
            <span>Đang kiểm tra lộ trình năng lực...</span>
          </div>
        ) : !isDiagnosticCompleted ? (
          <DiagnosticGatePanel
            track={curriculumTrack}
            questions={diagnosticQuestions}
            xpProfile={effortXpProfile}
            studentId={studentUid || studentCode || studentKey}
            onCompleteDiagnostic={async (nextCompetency, summary) => {
              await handlePersistCompetency(
                nextCompetency,
                `Đã chấm xong bài chẩn đoán đầu vào (${summary.overallScorePct}%) và xếp vị trí học phù hợp!`
              );
            }}
          />
        ) : (
          /* Crimson Tết or Deep Navy Hardcover Notebook Bezel */
          <div
            className={`relative w-full max-w-full min-w-0 box-border overflow-hidden rounded-[22px] p-2 sm:p-3 lg:p-3.5 ${
              isTet
                ? 'tet-workbook-bezel'
                : 'bg-[#19325A] shadow-[0_24px_56px_-18px_rgba(32,20,8,0.55)] border-2 border-[#C7A14A]/55'
            }`}
          >
            {/* Subtle bottom ribbon bookmark protruding from center spine */}
            <div
              aria-hidden="true"
              className={`pointer-events-none select-none hidden lg:block absolute -bottom-5 left-1/2 -translate-x-1/2 w-5 h-7 bg-gradient-to-b ${
                isTet ? 'from-[#F59E0B] to-[#B45309]' : 'from-[#B91C1C] to-[#7F1D1D]'
              } shadow-md z-0`}
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
            />

            <div
              className={`relative z-10 w-full max-w-full min-w-0 grid grid-cols-1 ${
                isTet
                  ? 'lg:grid-cols-[minmax(0,1fr)_32px_minmax(0,1fr)] border-[#E6C987] bg-[#FDF6E2]'
                  : 'lg:grid-cols-[minmax(0,1fr)_30px_minmax(0,1fr)] border-[#C7B390] bg-[#FAF3E4]'
              } items-stretch rounded-[14px] overflow-hidden border`}
            >
              {/* ================= LEFT NOTEBOOK PAGE: PHẦN LÀM BÀI TẬP ================= */}
              <section
                className={`flex flex-col justify-between p-4 sm:p-6 min-w-0 ${
                  isTet ? 'tet-workbook-page' : 'bg-[#FFFDF7]'
                }`}
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(180deg, transparent 0px, transparent 31px, rgba(168,142,102,0.14) 31px, rgba(168,142,102,0.14) 32px)',
                }}
              >
                <div className="space-y-3">
                  {isTet && (
                    <TetWorkbookPageHeader
                      leftText={`TÀI LIỆU VẬT LÍ ${activeBook?.grade || '12'} · ${
                        activeBook?.semester || 'HỌC KÌ 2'
                      }`}
                      rightText="NĂM HỌC 2026 - 2027"
                    />
                  )}
                  {/* Top Running Header + Compact Type Filter & Attempt Mode Switch */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D8CBB2]">
                    <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#6B5439]">
                      VỞ BÀI TẬP VẬT LÍ {activeBook?.grade || '12'} ·{' '}
                      {effectiveRightPaneMode === 'spread' ? 'TRANG TRÁI' : '5 CÂU / TRANG'}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Attempt Mode Toggle: unlimited vs once (locked) */}
                      <div className="inline-flex items-center rounded-md border border-[#D4C4A6] bg-[#FAF3E4] p-0.5 text-[10px] font-extrabold">
                        <button
                          type="button"
                          disabled={effectiveMode === 'assessment'}
                          onClick={() => handleChangeAttemptMode('unlimited')}
                          className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                            effectiveAttemptMode === 'unlimited'
                              ? 'bg-[#19325A] text-white'
                              : 'text-[#5B4B3A] hover:text-[#162B4D]'
                          }`}
                        >
                          Nhiều lần
                        </button>
                        <button
                          type="button"
                          disabled={effectiveMode === 'assessment'}
                          onClick={() => handleChangeAttemptMode('once')}
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            effectiveAttemptMode === 'once'
                              ? 'bg-rose-700 text-white'
                              : 'text-[#5B4B3A] hover:text-[#162B4D]'
                          }`}
                          title="Chế độ 1 lượt nộp: sau khi nộp sẽ khóa đáp án và hiện badge ĐÚNG/SAI + đáp án + lý do ngắn"
                        >
                          <Lock className="w-2.5 h-2.5" />
                          <span>1 lượt</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        {(['all', 'TN', 'DS', 'TLN'] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTypeFilter(t)}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold cursor-pointer transition-colors ${
                              typeFilter === t
                                ? 'bg-[#19325A] text-white'
                                : 'bg-[#F3E9D6] text-[#4A2611] hover:bg-[#E7D8BC]'
                            }`}
                          >
                            {t === 'all' ? 'Tất cả' : t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Lesson Selector + Grouping Mode (5 câu / cụm vs theo trang PDF) */}
                  <div className="space-y-2 bg-[#FAF3E4]/85 border border-[#E2D3B7] rounded-xl px-3 py-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <select
                        aria-label="Chọn bài học Chương 3"
                        value={lessonFilter}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLessonFilter(val);
                          const matchToc = CHAPTER3_TOC_LESSONS.find((t) => t.lessonKey === val);
                          if (matchToc) {
                            setCurrentPdfPage(matchToc.fromPage);
                            setPageInputDraft(String(matchToc.fromPage));
                          }
                        }}
                        className="flex-1 min-w-0 bg-transparent text-xs font-extrabold text-[#162B4D] focus:outline-none cursor-pointer"
                      >
                        <option value="all">
                          Tất cả các bài (Bài 14 – Bài 19 · {activeBook?.questions.length || 0} câu)
                        </option>
                        {lessonsInBook.map((lesson) => {
                          const lockInfo = getLockStateForLessonKey(lesson);
                          const isLocked = Boolean(lockInfo && !lockInfo.isAccessible);
                          return (
                            <option key={lesson} value={lesson} disabled={isLocked}>
                              {isLocked ? `🔒 ${lesson} (${lockInfo?.lockReason || 'Đang khóa'})` : lesson}
                            </option>
                          );
                        })}
                      </select>

                      <div className="inline-flex items-center rounded-lg border border-[#D4C4A6] bg-white p-0.5 text-[10px] font-extrabold shrink-0 w-fit">
                        <button
                          type="button"
                          onClick={() => setPageGroupingMode('cluster5')}
                          className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                            pageGroupingMode === 'cluster5'
                              ? 'bg-[#19325A] text-white'
                              : 'text-[#5B4B3A] hover:text-[#162B4D]'
                          }`}
                        >
                          Cụm 5 câu
                        </button>
                        <button
                          type="button"
                          onClick={() => setPageGroupingMode('pdfPage')}
                          className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                            pageGroupingMode === 'pdfPage'
                              ? 'bg-[#19325A] text-white'
                              : 'text-[#5B4B3A] hover:text-[#162B4D]'
                          }`}
                        >
                          Theo trang PDF
                        </button>
                      </div>
                    </div>

                    {/* Quick Jump Bar by Cluster (5 câu) OR by PDF Page */}
                    <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5">
                      {pageGroupingMode === 'cluster5' ? (
                        Array.from({ length: totalClusters }).map((_, cIdx) => {
                          const start = cIdx * QUESTIONS_PER_CLUSTER + 1;
                          const end = Math.min(
                            scopedQuestions.length,
                            (cIdx + 1) * QUESTIONS_PER_CLUSTER
                          );
                          const clusterQs = scopedQuestions.slice(start - 1, end);
                          const answeredCount = clusterQs.filter((q) => Boolean(answersMap[q.id])).length;
                          const clusterKey = `page:${currentScopeKey}:c${cIdx}`;
                          const isClusterLocked = Boolean(onceSubmittedMap[clusterKey]?.submitted);
                          const isCur = cIdx === safeClusterIndex;
                          return (
                            <button
                              key={cIdx}
                              type="button"
                              onClick={() => {
                                setClusterPageIndex(cIdx);
                                const firstQ = clusterQs[0];
                                if (firstQ) {
                                  setSelectedQuestionId(firstQ.id);
                                  if (firstQ.page) {
                                    setCurrentPdfPage(firstQ.page);
                                    setPageInputDraft(String(firstQ.page));
                                  }
                                }
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-extrabold tabular-nums shrink-0 cursor-pointer transition-all ${
                                isCur
                                  ? 'bg-[#19325A] border-[#19325A] text-white shadow-2xs'
                                  : isClusterLocked
                                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                    : answeredCount === clusterQs.length && clusterQs.length > 0
                                      ? 'bg-blue-50 border-blue-300 text-blue-900'
                                      : 'bg-white border-[#D6C7AC] text-[#4A2611] hover:bg-[#FFFBF2]'
                              }`}
                            >
                              {isClusterLocked && <Lock className="w-2.5 h-2.5" />}
                              <span>
                                C{start}–{end}
                              </span>
                            </button>
                          );
                        })
                      ) : (
                        availablePdfPages.slice(0, 40).map(({ page, count }) => {
                          const isCur = currentPdfPage === page;
                          const pKey = `page:${currentScopeKey}:p${page}`;
                          const isPageLocked = Boolean(onceSubmittedMap[pKey]?.submitted);
                          return (
                            <button
                              key={page}
                              type="button"
                              onClick={() => {
                                setCurrentPdfPage(page);
                                setPageInputDraft(String(page));
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-extrabold tabular-nums shrink-0 cursor-pointer transition-all ${
                                isCur
                                  ? 'bg-[#19325A] border-[#19325A] text-white shadow-2xs'
                                  : isPageLocked
                                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                    : 'bg-white border-[#D6C7AC] text-[#4A2611] hover:bg-[#FFFBF2]'
                              }`}
                            >
                              {isPageLocked && <Lock className="w-2.5 h-2.5" />}
                              <span>
                                Tr.{page} ({count})
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Submission Summary Bar + "Chỉ xem câu sai" Filter */}
                  {activePageQuestions.length > 0 &&
                    (isCurrentPageOnceSubmitted ||
                      (canRevealCorrectness && activePageSummary.totalAnswered > 0)) && (
                      <div className="rounded-xl border border-[#C7B89E] bg-gradient-to-r from-[#FAF4E5] to-[#FFFDF7] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-extrabold text-[#162B4D] tabular-nums">
                          {isCurrentPageOnceSubmitted && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-900 text-[10px] font-black uppercase">
                              <Lock className="w-2.5 h-2.5" />
                              Đã nộp · 1 lượt
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Đúng {activePageSummary.totalCorrect}/{activePageSummary.totalQuestions} câu
                          </span>
                          <span className="text-[#19325A]">
                            Độ chính xác:{' '}
                            {activePageSummary.totalQuestions > 0
                              ? Math.round(
                                  (activePageSummary.totalCorrect /
                                    activePageSummary.totalQuestions) *
                                    100
                                )
                              : 0}
                            %
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setOnlyWrongFilter((prev) => !prev)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-colors ${
                            onlyWrongFilter
                              ? 'bg-rose-600 border-rose-700 text-white'
                              : 'bg-white border-rose-300 text-rose-800 hover:bg-rose-50'
                          }`}
                        >
                          <Filter className="w-3 h-3" />
                          <span>
                            {onlyWrongFilter
                              ? `Đang lọc câu sai (${activePageWrongCount})`
                              : `Chỉ xem câu sai (${activePageWrongCount})`}
                          </span>
                        </button>
                      </div>
                    )}

                  {/* Question Cards List on Left Notebook Page */}
                  {activePageQuestions.length === 0 ? (
                    <div className="py-10 text-center space-y-2.5">
                      <FileText className="w-8 h-8 text-[#9A5B13]/60 mx-auto" />
                      <div className="text-sm font-bold text-[#162B4D]">
                        {pageGroupingMode === 'pdfPage'
                          ? `Trang PDF ${currentPdfPage} chưa có câu hỏi tương tác`
                          : 'Không có câu hỏi tương tác khớp bộ lọc'}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (pageGroupingMode === 'pdfPage' && availablePdfPages.length > 0) {
                            const nearest = availablePdfPages[0].page;
                            setCurrentPdfPage(nearest);
                            setPageInputDraft(String(nearest));
                          } else {
                            setLessonFilter('all');
                            setTypeFilter('all');
                            setScopeMode('all');
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#19325A] text-white text-xs font-bold cursor-pointer"
                      >
                        {pageGroupingMode === 'pdfPage' && availablePdfPages.length > 0
                          ? `Nhảy tới trang PDF ${availablePdfPages[0].page}`
                          : 'Xem toàn bộ vở bài tập'}
                      </button>
                    </div>
                  ) : displayedPageQuestions.length === 0 ? (
                    <div className="py-8 text-center rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                      <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                      <div className="text-sm font-extrabold text-emerald-950">
                        Tuyệt vời! Không có câu sai nào trên trang này.
                      </div>
                      <button
                        type="button"
                        onClick={() => setOnlyWrongFilter(false)}
                        className="px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Hiển thị lại tất cả câu
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {leftPageQuestions.map((q) => {
                        const globalIdx = scopedQuestions.findIndex((item) => item.id === q.id);
                        const lockInfo = getLockStateForLessonKey(q.lesson);
                        const isLessonLocked = Boolean(lockInfo && !lockInfo.isAccessible);
                        const qLocked = isQuestionLocked(q.id);
                        return (
                          <WorkbookQuestionCard
                            key={q.id}
                            question={q}
                            displayIndex={globalIdx >= 0 ? globalIdx + 1 : 1}
                            totalScopedCount={scopedQuestions.length}
                            draft={draftInputs[q.id]}
                            savedRecord={answersMap[q.id]}
                            isLocked={qLocked}
                            isSubmittedLocked={qLocked && !isLessonLocked}
                            canRevealCorrectness={canRevealCorrectness}
                            showComparisonFeedback={isCurrentPageOnceSubmitted}
                            hideScore
                            hideSingleGradeButton={
                              effectiveAttemptMode === 'once' || effectiveMode === 'assessment'
                            }
                            effectiveMode={effectiveMode}
                            requireWorkImageForTLN={effectivePolicy.requireWorkImageForTLN}
                            isSaving={savingQuestionId === q.id}
                            isUploadingPhoto={uploadingPhotoId === q.id}
                            lessonLockReason={isLessonLocked ? lockInfo?.lockReason || 'Đang khóa' : null}
                            onOpenRoadmap={() => setShowRoadmapPanel(true)}
                            onJumpToPdfPage={jumpToPdfPage}
                            onUpdateDraft={updateDraft}
                            onSaveSingle={(item) => void handleSaveSingleQuestion(item)}
                            onTriggerPhotoUpload={triggerPhotoUpload}
                            onZoomImage={(url) => setZoomImageUrl(url)}
                            onAskTeacher={(item) => {
                              const draft = draftInputs[item.id];
                              const rec = answersMap[item.id];
                              const studentAns =
                                item.type === 'TN'
                                  ? draft?.selectedOption || rec?.selectedOption || 'Chưa chọn'
                                  : item.type === 'DS'
                                    ? (draft?.tfAnswers || rec?.tfAnswers || [null, null, null, null])
                                        .map((v, idx) => `${['a', 'b', 'c', 'd'][idx]}) ${v === true ? 'Đ' : v === false ? 'S' : '?'}`)
                                        .join(' · ')
                                    : draft?.textAnswer || rec?.textAnswer || 'Chưa nhập đáp số';
                              const imgs = resolveWorkbookQuestionImages(item);
                              setWorkbookChatState({
                                open: true,
                                context: {
                                  examId: activeBook?.id || 'workbook',
                                  examTitle: activeBook?.title || 'Vở bài tập Vật lí 12',
                                  subject: 'Vật lí',
                                  questionId: item.id,
                                  questionIndex: globalIdx >= 0 ? globalIdx + 1 : 1,
                                  questionPrompt: item.prompt,
                                  questionImageUrl: imgs[0],
                                  studentAnswer: studentAns,
                                  correctAnswer: formatWorkbookCorrectAnswer(item),
                                  workImageUrl: draft?.imageUrl || rec?.imageUrl,
                                },
                              });
                            }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Left Page Footer: Cluster/Page Prev-Next + Submit Page CTA */}
                {scopedQuestions.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#D8CBB2] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={
                          pageGroupingMode === 'cluster5'
                            ? safeClusterIndex <= 0
                            : currentPdfPage <= 1
                        }
                        onClick={() => {
                          if (pageGroupingMode === 'cluster5') {
                            setClusterPageIndex((prev) => Math.max(0, prev - 1));
                          } else {
                            jumpToPdfPage(currentPdfPage - 1);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D6C7AC] bg-white hover:bg-[#F7EFE0] disabled:opacity-45 text-xs font-bold text-[#162B4D] cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>{pageGroupingMode === 'cluster5' ? 'Cụm trước' : 'Trang trước'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          pageGroupingMode === 'cluster5'
                            ? safeClusterIndex >= totalClusters - 1
                            : currentPdfPage >= totalBookPages
                        }
                        onClick={() => {
                          if (pageGroupingMode === 'cluster5') {
                            setClusterPageIndex((prev) => Math.min(totalClusters - 1, prev + 1));
                          } else {
                            jumpToPdfPage(currentPdfPage + 1);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D6C7AC] bg-white hover:bg-[#F7EFE0] disabled:opacity-45 text-xs font-bold text-[#162B4D] cursor-pointer"
                      >
                        <span>{pageGroupingMode === 'cluster5' ? 'Cụm tiếp' : 'Trang sau'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={
                        isCurrentPageOnceSubmitted ||
                        submittingAssignment ||
                        activePageQuestions.length === 0
                      }
                      onClick={() => void handleSubmitCurrentPage()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#19325A] hover:bg-[#1E40AF] disabled:opacity-55 text-white text-xs font-extrabold shadow-xs cursor-pointer transition-colors"
                    >
                      {submittingAssignment ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isCurrentPageOnceSubmitted ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isCurrentPageOnceSubmitted
                          ? 'Đã nộp trang này'
                          : `Nộp trang này (${activePageQuestions.length} câu)`}
                      </span>
                    </button>
                  </div>
                )}
              </section>

              {/* ================= CENTER SPIRAL WIRE SPINE ================= */}
              {isTet ? (
                <div className="hidden lg:flex items-stretch bg-[#650909]">
                  <TetWorkbookSpine />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex flex-col items-center justify-between py-4 bg-gradient-to-r from-[#DCD0B8] via-[#BFA987] to-[#DCD0B8] border-x border-[#B5A07D]/60 select-none"
                >
                  {Array.from({ length: 18 }).map((_, idx) => (
                    <div key={idx} className="relative w-full flex items-center justify-center h-5">
                      <span className="w-1.5 h-2 rounded-full bg-[#4A3621]/55 -ml-0.5" />
                      <span className="w-7 h-2 rounded-full border border-[#64748B] bg-gradient-to-b from-[#F8FAFC] via-[#94A3B8] to-[#CBD5E1] shadow-2xs mx-[-3px]" />
                      <span className="w-1.5 h-2 rounded-full bg-[#4A3621]/55 -mr-0.5" />
                    </div>
                  ))}
                </div>
              )}

              {/* ================= RIGHT NOTEBOOK PAGE: PHIẾU GỐC PDF + ĐỒNG BỘ ================= */}
              <section
                className={`flex flex-col justify-between p-4 sm:p-6 min-w-0 border-t lg:border-t-0 border-[#D8CBB2] ${
                  isTet ? 'tet-workbook-page' : 'bg-[#FFFDF7]'
                }`}
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(180deg, transparent 0px, transparent 31px, rgba(168,142,102,0.12) 31px, rgba(168,142,102,0.12) 32px)',
                }}
              >
                <div className="space-y-3.5">
                  {isTet && (
                    <TetWorkbookPageHeader
                      leftText={`PHIẾU GỐC & ĐÁP ÁN · TRANG ${currentPdfPage}/${totalBookPages}`}
                      rightText="TẾT SUM VẦY · 10ĐIỂMLY"
                    />
                  )}
                  {/* Right Running Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D8CBB2]">
                    <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#6B5439]">
                      {effectiveRightPaneMode === 'pdf'
                        ? `PHIẾU BÀI TẬP GỐC PDF · TRANG ${currentPdfPage}/${totalBookPages}`
                        : 'TIẾP TỤC BÀI TẬP'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {effectiveRightPaneMode === 'pdf' && activePdfUrl && (
                        <>
                          <button
                            type="button"
                            disabled={currentPdfPage <= 1}
                            onClick={() => jumpToPdfPage(currentPdfPage - 1)}
                            className="p-1 rounded-md bg-[#F3E9D6] hover:bg-[#E7D8BC] disabled:opacity-40 text-[#4A2611] cursor-pointer"
                            title="Trang PDF trước"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={currentPdfPage >= totalBookPages}
                            onClick={() => jumpToPdfPage(currentPdfPage + 1)}
                            className="p-1 rounded-md bg-[#F3E9D6] hover:bg-[#E7D8BC] disabled:opacity-40 text-[#4A2611] cursor-pointer"
                            title="Trang PDF tiếp theo"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={`${activePdfUrl}#page=${currentPdfPage}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EEF2F9] hover:bg-[#DCE7F8] text-[#1D4ED8] text-[11px] font-bold"
                          >
                            <span>Mở PDF</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Main Right Viewport: Embedded Printed 145-page Booklet OR Next Question Spread */}
                  {effectiveRightPaneMode === 'pdf' && activePdfUrl ? (
                    <div className="rounded-xl border border-[#C7B89E] bg-white overflow-hidden shadow-xs">
                      <div className="px-3 py-1.5 bg-[#FAF3E4] border-b border-[#DFD2BA] flex items-center justify-between text-[11px] font-bold text-[#5B4B3A]">
                        <span className="truncate">{activeTocLesson.lessonKey}</span>
                        <span className="tabular-nums shrink-0 text-[#19325A]">
                          Tr. {currentPdfPage} / {totalBookPages}
                        </span>
                      </div>
                      <iframe
                        key={`${activePdfUrl}-p-${currentPdfPage}`}
                        src={`${activePdfUrl}#page=${currentPdfPage}&toolbar=0&navpanes=0&view=FitH`}
                        title={`Phiếu bài tập gốc Vật lí 12 Chương 3 trang ${currentPdfPage}`}
                        className="w-full h-[360px] sm:h-[420px] bg-white"
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {rightPageQuestions.map((q) => {
                        const globalIdx = scopedQuestions.findIndex((item) => item.id === q.id);
                        const lockInfo = getLockStateForLessonKey(q.lesson);
                        const isLessonLocked = Boolean(lockInfo && !lockInfo.isAccessible);
                        const qLocked = isQuestionLocked(q.id);
                        return (
                          <WorkbookQuestionCard
                            key={q.id}
                            question={q}
                            displayIndex={globalIdx >= 0 ? globalIdx + 1 : 1}
                            totalScopedCount={scopedQuestions.length}
                            draft={draftInputs[q.id]}
                            savedRecord={answersMap[q.id]}
                            isLocked={qLocked}
                            isSubmittedLocked={qLocked && !isLessonLocked}
                            canRevealCorrectness={canRevealCorrectness}
                            showComparisonFeedback={isCurrentPageOnceSubmitted}
                            hideScore
                            hideSingleGradeButton={
                              effectiveAttemptMode === 'once' || effectiveMode === 'assessment'
                            }
                            effectiveMode={effectiveMode}
                            requireWorkImageForTLN={effectivePolicy.requireWorkImageForTLN}
                            isSaving={savingQuestionId === q.id}
                            isUploadingPhoto={uploadingPhotoId === q.id}
                            lessonLockReason={isLessonLocked ? lockInfo?.lockReason || 'Đang khóa' : null}
                            onOpenRoadmap={() => setShowRoadmapPanel(true)}
                            onJumpToPdfPage={jumpToPdfPage}
                            onUpdateDraft={updateDraft}
                            onSaveSingle={(item) => void handleSaveSingleQuestion(item)}
                            onTriggerPhotoUpload={triggerPhotoUpload}
                            onZoomImage={(url) => setZoomImageUrl(url)}
                            onAskTeacher={(item) => {
                              const draft = draftInputs[item.id];
                              const rec = answersMap[item.id];
                              const studentAns =
                                item.type === 'TN'
                                  ? draft?.selectedOption || rec?.selectedOption || 'Chưa chọn'
                                  : item.type === 'DS'
                                    ? (draft?.tfAnswers || rec?.tfAnswers || [null, null, null, null])
                                        .map((v, idx) => `${['a', 'b', 'c', 'd'][idx]}) ${v === true ? 'Đ' : v === false ? 'S' : '?'}`)
                                        .join(' · ')
                                    : draft?.textAnswer || rec?.textAnswer || 'Chưa nhập đáp số';
                              const imgs = resolveWorkbookQuestionImages(item);
                              setWorkbookChatState({
                                open: true,
                                context: {
                                  examId: activeBook?.id || 'workbook',
                                  examTitle: activeBook?.title || 'Vở bài tập Vật lí 12',
                                  subject: 'Vật lí',
                                  questionId: item.id,
                                  questionIndex: globalIdx >= 0 ? globalIdx + 1 : 1,
                                  questionPrompt: item.prompt,
                                  questionImageUrl: imgs[0],
                                  studentAnswer: studentAns,
                                  correctAnswer: formatWorkbookCorrectAnswer(item),
                                  workImageUrl: draft?.imageUrl || rec?.imageUrl,
                                },
                              });
                            }}
                          />
                        );
                      })}

                      {/* Compact Chapter 3 Lesson Index inside Right Spread */}
                      {rightPageQuestions.length <= 2 && (
                        <div className="rounded-xl border border-[#D9CAAE] bg-white/85 p-3 space-y-2">
                          <div className="text-[11px] font-black uppercase tracking-wide text-[#19325A]">
                            Mục lục nhanh Chương 3 (145 trang PDF)
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {CHAPTER3_TOC_LESSONS.map((toc) => (
                              <button
                                key={toc.shortCode}
                                type="button"
                                onClick={() => handleSelectTocLesson(toc.lessonKey, toc.fromPage)}
                                className={`text-left px-2.5 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                                  lessonFilter === toc.lessonKey
                                    ? 'bg-[#EEF2FF] border-[#2563EB] text-[#1E3A8A]'
                                    : 'bg-[#FAF6EC] border-[#E3D6BF] text-[#4A2611] hover:bg-white'
                                }`}
                              >
                                <div className="flex items-center justify-between font-extrabold">
                                  <span>{toc.shortCode}</span>
                                  <span className="tabular-nums text-[10px] text-[#8B5A2B]">
                                    Tr. {toc.fromPage}–{toc.toPage}
                                  </span>
                                </div>
                                <div className="text-[10px] opacity-85 truncate">{toc.title}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* ============ PAPERCLIP-PINNED GRADING & TEACHER SYNC NOTE CARD ============ */}
                <div className="relative mt-4 rounded-xl border border-[#C7B89E] bg-[#FAF4E5] p-3.5 sm:p-4 shadow-[0_8px_20px_-10px_rgba(74,42,16,0.28)]">
                  {/* Metallic Steel Paperclip SVG at Top-Right */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 36 52"
                    className="pointer-events-none select-none w-7 h-10 absolute -top-4 right-4 text-[#64748B] drop-shadow-xs"
                  >
                    <path
                      d="M 12 40 V 14 A 6 6 0 0 1 24 14 V 38 A 9 9 0 0 1 6 38 V 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </svg>

                  <div className="space-y-2 pr-6">
                    <div className="text-[11px] font-black uppercase tracking-[0.06em] text-[#19325A] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>KẾT QUẢ ĐÚNG/SAI &amp; ĐỒNG BỘ GIÁO VIÊN</span>
                    </div>

                    <div className="text-xs font-bold text-[#162B4D] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Đã làm {scopedSummary.totalAnswered}/{scopedSummary.totalQuestions} câu
                      </span>
                      {canRevealCorrectness && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-800">
                            Đúng {scopedSummary.totalCorrect}/{scopedSummary.totalQuestions} câu
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-[#9A5B13]">
                        {effectiveMode === 'practice'
                          ? 'Giữ +10 XP/câu đúng · Không trừ XP'
                          : 'Kiểm tra chốt · Giữ XP · 1 lượt nộp'}
                      </span>
                    </div>

                    {currentSavedRecord && (
                      <div
                        className={`rounded-lg px-3 py-2 border text-xs ${
                          !canRevealCorrectness
                            ? 'bg-blue-50 border-blue-200 text-blue-950'
                            : currentSavedRecord.isCorrect
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                              : currentSavedRecord.isPartial
                                ? 'bg-amber-50 border-amber-200 text-amber-950'
                                : 'bg-rose-50 border-rose-200 text-rose-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-extrabold">
                          <span className="inline-flex items-center gap-1.5">
                            {!canRevealCorrectness ? (
                              <Lock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            ) : currentSavedRecord.isCorrect ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            ) : currentSavedRecord.isPartial ? (
                              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-rose-700" />
                            )}
                            <span>
                              Câu {currentQuestion?.id}:{' '}
                              {!canRevealCorrectness
                                ? 'Đã ghi nhận bài làm (chấm sau khi nộp)'
                                : currentSavedRecord.isCorrect
                                  ? 'Chính xác'
                                  : currentSavedRecord.isPartial
                                    ? 'Đúng một phần'
                                    : currentSavedRecord.needsTeacherReview
                                      ? 'Chờ giáo viên đối chiếu'
                                      : 'Cần xem lại'}
                            </span>
                          </span>
                          {canRevealCorrectness && (
                            <span className="tabular-nums font-extrabold">
                              {currentSavedRecord.isCorrect
                                ? 'Đạt'
                                : currentSavedRecord.isPartial
                                  ? '1 phần'
                                  : currentSavedRecord.needsTeacherReview
                                    ? 'Chờ GV'
                                    : 'Ôn lại'}
                            </span>
                          )}
                        </div>

                        {currentQuestion?.explanation &&
                          (effectivePolicy.showHints || isCurrentAssignmentSubmitted) && (
                            <div className="mt-1.5">
                              <button
                                type="button"
                                onClick={() => setShowSolutionDetail((v) => !v)}
                                className="inline-flex items-center gap-1 font-bold underline cursor-pointer text-[#19325A]"
                              >
                                <span>
                                  {showSolutionDetail
                                    ? 'Ẩn lời giải chi tiết'
                                    : 'Xem lời giải chi tiết'}
                                </span>
                                {showSolutionDetail ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {showSolutionDetail && (
                                <div className="mt-1.5 leading-relaxed opacity-95">
                                  <MathText text={currentQuestion.explanation} />
                                </div>
                              )}
                            </div>
                          )}
                      </div>
                    )}

                    <div className="text-[11px] font-medium text-[#5B4B3A] flex items-center justify-between gap-2">
                      <span>
                        {studentUid && !isGuestMode
                          ? resolvedTeacherId
                            ? 'Bài làm & kết quả tự động đồng bộ về Giáo viên phụ trách.'
                            : 'Tiến độ đã lưu an toàn vào tài khoản Google của em.'
                          : 'Chế độ tự luyện · Đăng nhập Google để lưu đồng bộ nhiều thiết bị.'}
                      </span>
                      <span className="tabular-nums font-bold text-[#6B5439] shrink-0">
                        Trang {currentPdfPage}
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* ============ BOTTOM FLOATING NAVIGATION BAR (COMPACT ON MOBILE: PAGE NAV + SUBMIT) ============ */}
      {isDiagnosticCompleted && !activePdfPart && (
      <footer
        className={`sticky bottom-2 sm:static z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-4xl'} pt-1`}
      >
        <div className="rounded-2xl sm:rounded-full bg-[#FFFDF7]/95 backdrop-blur-sm border border-[#DFCFAF] shadow-[0_14px_34px_-12px_rgba(74,42,16,0.42)] px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={currentPdfPage <= 1}
              onClick={() => jumpToPdfPage(currentPdfPage - 1)}
              aria-label="Trang trước"
              className="inline-flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 px-2.5 sm:px-3 py-1.5 rounded-full border border-[#DFCFAF] bg-[#FAF3E4] hover:bg-[#EFE1C6] disabled:opacity-45 text-xs font-extrabold text-[#4A2611] cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Trang trước</span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                jumpToPdfPage(Number(pageInputDraft));
              }}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full bg-white border border-[#DFCFAF] text-xs font-extrabold text-[#162B4D] tabular-nums"
            >
              <span className="hidden sm:inline">Trang</span>
              <input
                type="number"
                min={1}
                max={totalBookPages}
                value={pageInputDraft}
                onChange={(e) => setPageInputDraft(e.target.value)}
                onBlur={() => jumpToPdfPage(Number(pageInputDraft))}
                aria-label="Số trang PDF"
                className="w-10 sm:w-12 text-center bg-[#FAF3E4] rounded px-1 py-0.5 text-xs font-black text-[#19325A] focus:outline-none"
              />
              <span>/ {totalBookPages}</span>
            </form>

            <button
              type="button"
              disabled={currentPdfPage >= totalBookPages}
              onClick={() => jumpToPdfPage(currentPdfPage + 1)}
              aria-label="Trang tiếp theo"
              className="inline-flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 px-2.5 sm:px-3 py-1.5 rounded-full border border-[#DFCFAF] bg-[#FAF3E4] hover:bg-[#EFE1C6] disabled:opacity-45 text-xs font-extrabold text-[#4A2611] cursor-pointer whitespace-nowrap"
            >
              <span className="hidden sm:inline">Trang tiếp theo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={
                isCurrentPageOnceSubmitted ||
                submittingAssignment ||
                activePageQuestions.length === 0
              }
              onClick={() => void handleSubmitCurrentPage()}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full border border-[#19325A]/30 bg-[#EEF2F9] hover:bg-[#DCE7F8] disabled:opacity-50 text-[#19325A] text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors"
            >
              {isCurrentPageOnceSubmitted ? (
                <Lock className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{isCurrentPageOnceSubmitted ? 'Đã nộp trang' : 'Nộp trang này'}</span>
            </button>

            <button
              type="button"
              disabled={
                isCurrentScopeOnceSubmitted ||
                submittingAssignment ||
                scopedQuestions.length === 0
              }
              onClick={() => void handleSubmitCurrentScope(false)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 sm:px-5 py-2 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#E67E22] to-[#D97706] hover:brightness-105 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer whitespace-nowrap transition-all"
            >
              {submittingAssignment ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isCurrentScopeOnceSubmitted ? (
                <Lock className="w-4 h-4" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span className="sm:hidden">
                {isCurrentScopeOnceSubmitted ? 'Đã nộp' : 'Nộp bài'}
              </span>
              <span className="hidden sm:inline">
                {isCurrentScopeOnceSubmitted
                  ? 'Đã nộp bài (1/1 lượt)'
                  : activeAssignment
                    ? effectiveMode === 'assessment'
                      ? 'Nộp bài kiểm tra chốt'
                      : 'Nộp bài luyện tập'
                    : 'Nộp bài & Kiểm tra Đúng/Sai'}
              </span>
            </button>
          </div>
        </div>
      </footer>
      )}

      {/* ============ SLIDE-OVER MỤC LỤC BÀI TẬP & BẢN ĐỒ CÂU HỎI DRAWER ============ */}
      {isTocDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex justify-end"
          onClick={() => setIsTocDrawerOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mục lục vở bài tập và bản đồ câu hỏi"
            className="w-full max-w-md h-full bg-[#FFFDF7] border-l border-[#DFCFAF] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#EFE3CE] bg-[#FAF2E1] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-black text-[#19325A]">
                <Layers className="w-4 h-4 text-[#B45309]" />
                <span>Mục lục Chương 3 &amp; Bản đồ câu hỏi</span>
              </div>
              <button
                type="button"
                onClick={() => setIsTocDrawerOpen(false)}
                aria-label="Đóng mục lục"
                className="p-1.5 rounded-lg text-[#5B4B3A] hover:bg-[#EFE1C6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Book / Teacher Assignment Switchers */}
              {(books.length > 1 || assignments.length > 0) && (
                <div className="space-y-3 p-3 rounded-xl bg-[#FAF3E4] border border-[#E2D3B7]">
                  {books.length > 1 && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold uppercase text-[#6E563B]">
                        Quyển / Chương
                      </label>
                      <select
                        value={activeBookId}
                        onChange={(e) => {
                          setActiveBookId(e.target.value);
                          setActiveAssignment(null);
                          setLessonFilter('all');
                        }}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#D6C7AC] bg-white text-xs font-bold text-[#162B4D]"
                      >
                        {books.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {assignments.length > 0 && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold uppercase text-[#6E563B]">
                        Bài cô/thầy đã giao
                      </label>
                      <select
                        value={activeAssignment?.id || ''}
                        onChange={(e) => {
                          const id = e.target.value;
                          setActivePdfPartId(null);
                          if (!id) {
                            setActiveAssignment(null);
                            setScopeMode('all');
                            return;
                          }
                          const found = assignments.find((a) => a.id === id) || null;
                          setActiveAssignment(found);
                          if (found) {
                            setActiveBookId(found.bookId);
                            setScopeMode('assigned');
                            if (found.fromPage) jumpToPdfPage(found.fromPage);
                          }
                        }}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#D6C7AC] bg-white text-xs font-bold text-[#162B4D]"
                      >
                        <option value="">-- Xem tự do toàn bộ vở --</option>
                        {assignments.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.title} ({a.questionIds.length} câu)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Tier 2 Independent PDF Parts in Drawer */}
              {pdfParts.length > 0 && (
                <div className="space-y-2 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200">
                  <div className="text-xs font-black uppercase tracking-wide text-indigo-900">
                    Tầng 2 · Phần PDF độc lập ({pdfParts.length})
                  </div>
                  <div className="space-y-1.5">
                    {pdfParts.map((part) => {
                      const sub = pdfSubByPartId[part.partId];
                      return (
                        <button
                          key={part.partId}
                          type="button"
                          onClick={() => {
                            setActivePdfPartId(part.partId);
                            setIsTocDrawerOpen(false);
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                            activePdfPart?.partId === part.partId
                              ? 'bg-indigo-700 text-white border-indigo-700'
                              : 'bg-white text-[#162B4D] border-indigo-200 hover:bg-indigo-50'
                          }`}
                        >
                          <span className="truncate">{part.title}</span>
                          <span className="text-[10px] font-extrabold shrink-0">
                            {sub?.status === 'submitted'
                              ? 'Đã nộp'
                              : sub?.status === 'draft'
                                ? 'Nháp'
                                : 'Chưa nộp'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Official 145-page Booklet TOC */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wide text-[#19325A]">
                    Mục lục phiếu bài tập gốc (145 trang)
                  </span>
                  {lessonFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => {
                        setLessonFilter('all');
                        setIsTocDrawerOpen(false);
                      }}
                      className="text-[11px] font-bold text-[#2563EB] underline cursor-pointer"
                    >
                      Hiện tất cả bài
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {CHAPTER3_TOC_LESSONS.map((toc) => {
                    const isSelected = lessonFilter === toc.lessonKey;
                    const lockInfo = getLockStateForLessonKey(toc.lessonKey);
                    const isLocked = Boolean(lockInfo && !lockInfo.isAccessible);
                    return (
                      <div
                        key={toc.shortCode}
                        className={`rounded-xl border p-3 space-y-2 transition-colors ${
                          isLocked
                            ? 'bg-[#F3EFE6]/90 border-[#D8CCB8] opacity-80'
                            : isSelected
                              ? 'bg-[#EEF2FF] border-[#2563EB]'
                              : 'bg-white border-[#E2D3B7]'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() => handleSelectTocLesson(toc.lessonKey, toc.fromPage)}
                          className={`w-full text-left ${isLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <div className="flex items-center justify-between text-xs font-black text-[#19325A]">
                            <span className="inline-flex items-center gap-1.5">
                              {isLocked && <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                              {toc.lessonKey}
                            </span>
                            <span className="tabular-nums text-[#B45309] shrink-0 ml-2">
                              Tr. {toc.fromPage}–{toc.toPage}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#5B4B3A] mt-0.5">
                            {isLocked ? lockInfo?.lockReason : toc.summary}
                          </div>
                        </button>

                        {!isLocked && (
                          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#EFE6D5]">
                            {toc.sections.map((sec) => (
                              <button
                                key={sec.label}
                                type="button"
                                onClick={() => handleSelectTocLesson(toc.lessonKey, sec.fromPage)}
                                className="px-2 py-1 rounded-md bg-[#FAF3E4] hover:bg-[#EFE1C6] text-[10px] font-bold text-[#4A2611] cursor-pointer"
                                title={sec.codeRange}
                              >
                                {sec.label} ({sec.pageRange})
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Color-Coded Interactive Question Map */}
              <div className="space-y-2.5 pt-2 border-t border-[#E6DAC2]">
                <div className="flex items-center justify-between text-xs font-black text-[#19325A]">
                  <span>Câu hỏi tương tác ({scopedQuestions.length})</span>
                  <span className="tabular-nums">
                    {scopedSummary.totalAnswered}/{scopedSummary.totalQuestions} đã làm
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#5B4B3A]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> Đúng
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" /> Đúng 1 phần
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" /> Sai
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 border border-slate-300 inline-block" />{' '}
                    Chưa làm
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {scopedQuestions.map((q) => {
                    const rec = answersMap[q.id];
                    const isCurrent = currentQuestion?.id === q.id;
                    let colorCls =
                      'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/70';
                    if (rec) {
                      if (!canRevealCorrectness) {
                        colorCls = 'bg-blue-50 border-blue-300 text-blue-900';
                      } else if (rec.isCorrect) {
                        colorCls = 'bg-emerald-50 border-emerald-300 text-emerald-900';
                      } else if (rec.isPartial || rec.needsTeacherReview) {
                        colorCls = 'bg-amber-50 border-amber-300 text-amber-900';
                      } else {
                        colorCls = 'bg-rose-50 border-rose-300 text-rose-900';
                      }
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          selectQuestionAndSyncPage(q);
                          setIsTocDrawerOpen(false);
                        }}
                        className={`px-2 py-2 rounded-xl border text-left transition-all cursor-pointer ${colorCls} ${
                          isCurrent ? 'ring-2 ring-[#2563EB] ring-offset-1' : ''
                        }`}
                      >
                        <div className="text-[11px] font-extrabold truncate tabular-nums">
                          {q.id}
                        </div>
                        <div className="text-[10px] opacity-80 tabular-nums">
                          Tr.{q.page} · {q.type}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {zoomImageUrl && (
        <ZoomableMediaModal
          src={zoomImageUrl}
          title="Phóng to hình ảnh bài tập"
          onClose={() => setZoomImageUrl(null)}
        />
      )}

      {workbookChatState.open && (
        <StudentChatDrawerModal
          mode="modal"
          initialTab="teacher"
          teacherId={resolvedTeacherId || 'system_teacher'}
          studentId={studentUid || studentCode || studentKey}
          studentUid={studentUid || undefined}
          studentName={studentName}
          studentCode={studentCode}
          className={activeClassRoster?.className || classJoinCode || 'Tự luyện'}
          classJoinCode={classJoinCode}
          context={workbookChatState.context}
          onClose={() => setWorkbookChatState({ open: false })}
        />
      )}
    </div>
  );
}
