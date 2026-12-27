import {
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
  Clock,
  ExternalLink,
  FileText,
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
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildDefaultVatLi12Chuong3WorkbookBook,
  CHAPTER3_PDF_URL,
  CHAPTER3_TOC_LESSONS,
  CHAPTER3_TOTAL_PAGES,
  DEFAULT_WORKBOOK_BOOK_ID,
  resolveChapter3LessonForPage,
} from '../data/vatLi12Chuong3WorkbookSample';
import {
  buildDriveBatchName,
  buildEssayDriveFileName,
  isRemoteHttpUrl,
  uploadEssayPhotoToDrive,
} from '../services/driveUploadService';
import {
  getWorkbookAssignmentById,
  getWorkbookBookById,
  listPublishedWorkbookAssignments,
  listPublishedWorkbookBooks,
  loadStudentWorkbook,
  saveStudentWorkbookProgress,
  upgradeCanonicalChapter3Book,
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
  parseOptionLetterSet,
  resolveAssignmentModeAndPolicy,
  type WorkbookResponseInput,
} from '../utils/workbookGrading';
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
  createInitialCompetencyTrack,
  getNodeLockStates,
  resolveXpProfile,
} from '../utils/competencyTrack';
import { CompetencyDualBadges } from './CompetencyDualBadges';
import { CompetencyTrackPanel } from './CompetencyTrackPanel';
import { DiagnosticGatePanel } from './DiagnosticGatePanel';
import { MathText } from './MathText';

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
  const [books, setBooks] = useState<WorkbookBook[]>(() => [
    buildDefaultVatLi12Chuong3WorkbookBook('system_sample'),
  ]);
  const [assignments, setAssignments] = useState<WorkbookAssignment[]>([]);
  const [activeBookId, setActiveBookId] = useState<string>(
    deepLinkParams?.book || DEFAULT_WORKBOOK_BOOK_ID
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

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [submittingAssignment, setSubmittingAssignment] = useState(false);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);

  const questionCardRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const photoTargetQuestionRef = useRef<WorkbookQuestion | null>(null);
  const autoSubmittedAssignRef = useRef<string | null>(null);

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

  // Load books, target assignment & published assignments
  useEffect(() => {
    let active = true;
    async function bootstrapCatalog() {
      setLoadingInitial(true);
      try {
        const [publishedBooks, publishedAssigns] = await Promise.all([
          listPublishedWorkbookBooks(),
          listPublishedWorkbookAssignments(classJoinCode || activeClassRoster?.joinCode),
        ]);

        const isCanonicalCh3 = (id?: string) =>
          Boolean(id && (id === DEFAULT_WORKBOOK_BOOK_ID || id.startsWith(`${DEFAULT_WORKBOOK_BOOK_ID}_`)));
        const fallbackSample = buildDefaultVatLi12Chuong3WorkbookBook('system_sample');
        const mergedBooks = publishedBooks.map((rawBook) => {
          const b = upgradeCanonicalChapter3Book(rawBook);
          return isCanonicalCh3(b.id)
            ? {
                ...b,
                pdfUrl: b.pdfUrl || CHAPTER3_PDF_URL,
                totalPages: Math.max(b.totalPages || 0, CHAPTER3_TOTAL_PAGES),
              }
            : b;
        });
        if (!mergedBooks.some((b) => isCanonicalCh3(b.id))) {
          mergedBooks.unshift(fallbackSample);
        }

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

        if (targetAssign) {
          setActiveAssignment(targetAssign);
          setActiveBookId(targetAssign.bookId);
          setScopeMode('assigned');
          if (targetAssign.fromPage) {
            setCurrentPdfPage(targetAssign.fromPage);
          }
        } else if (deepLinkParams?.book) {
          setActiveBookId(deepLinkParams.book);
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
  }, [deepLinkParams, classJoinCode, activeClassRoster?.joinCode]);

  const activeBook = useMemo(
    () => books.find((b) => b.id === activeBookId) || books[0],
    [books, activeBookId]
  );

  const activePdfUrl = useMemo(() => {
    if (activeBook?.pdfUrl) return activeBook.pdfUrl;
    if (
      activeBook?.id === DEFAULT_WORKBOOK_BOOK_ID ||
      activeBook?.id?.startsWith(`${DEFAULT_WORKBOOK_BOOK_ID}_`)
    ) {
      return CHAPTER3_PDF_URL;
    }
    return null;
  }, [activeBook]);

  const totalBookPages = useMemo(() => {
    if (activeBook?.totalPages && activeBook.totalPages > 0) return activeBook.totalPages;
    if (
      activeBook?.id === DEFAULT_WORKBOOK_BOOK_ID ||
      activeBook?.id?.startsWith(`${DEFAULT_WORKBOOK_BOOK_ID}_`)
    ) {
      return CHAPTER3_TOTAL_PAGES;
    }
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

  const nextQuestionPreview =
    activeQuestionIndex >= 0 && activeQuestionIndex + 1 < scopedQuestions.length
      ? scopedQuestions[activeQuestionIndex + 1]
      : null;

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
  const canRevealCorrectness = effectiveMode === 'practice' || isCurrentAssignmentSubmitted;

  const overallSummary = useMemo(
    () => computeWorkbookSummary(activeBook?.questions || [], answersMap),
    [activeBook?.questions, answersMap]
  );
  const scopedSummary = useMemo(
    () => computeWorkbookSummary(scopedQuestions, answersMap),
    [scopedQuestions, answersMap]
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
      extraSubmittedAssessQuestionIds?: string[]
    ) => {
      if (!activeBook) return;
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

      if (studentUid && !isGuestMode && !isTeacherPreview) {
        await saveStudentWorkbookProgress({
          studentId: studentUid,
          teacherId: resolvedTeacherId,
          bookId: activeBook.id,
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
        });
      }
    },
    [
      activeBook,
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
    if (isAssessmentLocked) return;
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
    if (isAssessmentLocked) {
      setNotice({
        type: 'error',
        text: 'Bài kiểm tra chốt đã nộp (1 lượt). Em không thể chỉnh sửa sau khi nộp.',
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

      // Gentle XP/streak only in practice mode (never spoil or over-reward mid-assessment)
      if (effectiveMode === 'practice' && record.isCorrect && onWorkbookXpAwarded && !isTeacherPreview) {
        try {
          const outcome = awardXPAndUpdateStreak({
            studentKey,
            amount: 10,
            source: 'practice',
            state: rewardState,
          });
          onWorkbookXpAwarded(outcome.state);
        } catch {
          // Non-blocking XP update
        }
      }

      if (effectivePolicy.showHints) {
        setShowSolutionDetail(true);
      }

      if (effectiveMode === 'assessment') {
        setNotice({
          type: 'success',
          text: `Đã ghi nhận bài làm câu ${question.id}. Nhấn "Nộp bài kiểm tra chốt" khi hoàn tất tất cả các câu.`,
        });
      } else {
        setNotice({
          type: 'success',
          text: record.isCorrect
            ? `Đã chấm ${question.id}: Chính xác (+${record.earnedPoints}/${record.maxPoints} điểm · +10 XP)!`
            : record.isPartial
              ? `Đã chấm ${question.id}: Đạt ${record.earnedPoints}/${record.maxPoints} điểm (Đúng một phần).`
              : record.needsTeacherReview
                ? `Đã lưu ${question.id} để giáo viên xem & đối chiếu.`
                : `Đã lưu ${question.id}: Chưa chính xác (0/${record.maxPoints} điểm). Xem gợi ý ở góc dưới trang phải nhé!`,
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

  const handleSubmitCurrentScope = useCallback(
    async (autoSubmittedFromTimer: boolean = false) => {
      if (!activeBook || scopedQuestions.length === 0) return;
      if (isAssessmentLocked) {
        setNotice({
          type: 'error',
          text: 'Bài kiểm tra này đã được nộp trước đó và chỉ cho phép làm 1 lượt.',
        });
        return;
      }

      if (
        !autoSubmittedFromTimer &&
        effectiveMode === 'assessment' &&
        effectivePolicy.requireWorkImageForTLN
      ) {
        const missingTlnPhoto = scopedQuestions.find((q) => {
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

        for (const q of scopedQuestions) {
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

        const assignId = activeAssignment?.id;
        const nextSubmitted = assignId
          ? Array.from(new Set([...submittedAssignIds, assignId]))
          : submittedAssignIds;
        const nextInProgress = assignId
          ? inProgressAssignIds.filter((id) => id !== assignId)
          : inProgressAssignIds;

        setAnswersByMode((prev) => ({ ...prev, [effectiveMode]: nextModeAnswers }));
        setSubmittedAssignIds(nextSubmitted);
        setInProgressAssignIds(nextInProgress);
        await persistProgress(
          effectiveMode,
          nextModeAnswers,
          nextSubmitted,
          nextInProgress,
          historyEvents.slice(-40),
          effectiveMode === 'assessment' && activeAssignment
            ? activeAssignment.questionIds
            : undefined
        );

        const scopeStats = computeWorkbookSummary(scopedQuestions, nextModeAnswers);
        if (newlyGraded > 0 && onWorkbookXpAwarded && !isTeacherPreview) {
          try {
            const xpAmount =
              effectiveMode === 'assessment'
                ? Math.max(20, Math.min(80, scopeStats.totalCorrect * 10))
                : Math.max(15, Math.min(60, scopeStats.totalCorrect * 8));
            const outcome = awardXPAndUpdateStreak({
              studentKey,
              amount: xpAmount,
              source: effectiveMode === 'assessment' ? 'exam' : 'practice',
              state: rewardState,
            });
            onWorkbookXpAwarded(outcome.state);
          } catch {
            // Non-blocking XP update
          }
        }

        setNotice({
          type: 'success',
          text: autoSubmittedFromTimer
            ? `Hết thời gian làm bài! Hệ thống đã tự động nộp bài kiểm tra (${scopeStats.totalAnswered}/${scopeStats.totalQuestions} câu · ${scopeStats.totalEarnedPoints}/${scopeStats.totalPossiblePoints} điểm).`
            : effectiveMode === 'assessment'
              ? `Đã nộp bài kiểm tra chốt (${scopeStats.totalAnswered}/${scopeStats.totalQuestions} câu · ${scopeStats.totalEarnedPoints}/${scopeStats.totalPossiblePoints} điểm).`
              : `Đã lưu kết quả luyện tập (${scopeStats.totalAnswered}/${scopeStats.totalQuestions} câu · ${scopeStats.totalEarnedPoints}/${scopeStats.totalPossiblePoints} điểm).`,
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
      scopedQuestions,
      isAssessmentLocked,
      effectiveMode,
      effectivePolicy.requireWorkImageForTLN,
      draftInputs,
      answersMap,
      activeAssignment,
      submittedAssignIds,
      inProgressAssignIds,
      persistProgress,
      onWorkbookXpAwarded,
      isTeacherPreview,
      studentKey,
      rewardState,
    ]
  );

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
    if (isAssessmentLocked) return;
    photoTargetQuestionRef.current = question;
    photoInputRef.current?.click();
  };

  const handlePhotoFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const question = photoTargetQuestionRef.current;
    if (!file || !question || isAssessmentLocked) return;

    setUploadingPhotoId(question.id);
    setNotice(null);
    try {
      const compressed = await compressPhotoForDrive(file);
      const uploaded = await uploadEssayPhotoToDrive({
        className: activeClassRoster?.className || classJoinCode || 'VoBaiTap',
        batchName: buildDriveBatchName(activeBook?.id || 'VL12_C3', 'VoBaiTap'),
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

  const currentSavedRecord = currentQuestion ? answersMap[currentQuestion.id] : undefined;

  return (
    <div
      className="relative min-h-[calc(100vh-4.5rem)] rounded-3xl overflow-x-clip p-3 sm:p-5 lg:p-6 space-y-4 border border-[#D4BD98]"
      style={{
        background: 'linear-gradient(180deg, #EFE2CD 0%, #E4CFAF 48%, #D9BF99 100%)',
      }}
    >
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handlePhotoFileSelected(e)}
      />

      {/* Subtle Warm Oak Study Desk Grain + Non-Interactive Edge Props */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(130,90,46,0.06) 0px, rgba(130,90,46,0.06) 2px, transparent 2px, transparent 36px), repeating-linear-gradient(0deg, rgba(255,255,255,0.2) 0px, rgba(255,255,255,0.2) 1px, transparent 1px, transparent 8px)',
        }}
      />
      {/* Top-left warm desk lamp halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-amber-200/40 blur-3xl"
      />
      {/* Subtle non-interactive wooden ruler / pencil-desk edge accent on extra-wide viewports */}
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
      {/* Subtle decorative corner notepad & paperclips on extra-wide right edge */}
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

      {/* ============ FLOATING TOP HEADER BAR (MATCHING REFERENCE MOCKUP) ============ */}
      <header
        className={`relative z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-7xl'}`}
      >
        <div className="rounded-2xl bg-[#FFFDF7]/95 backdrop-blur-sm border border-[#DFCFAF] shadow-[0_12px_28px_-14px_rgba(74,42,16,0.34)] px-3.5 sm:px-5 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Left Identity Strip */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#19325A] to-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9A5B13]">
                <span>VỞ BÀI TẬP IN SỐ HÓA</span>
                <span aria-hidden="true">·</span>
                <span>LỚP {activeBook?.grade || '12'}</span>
                <span aria-hidden="true">·</span>
                <span>{activeBook?.chapter || 'CHƯƠNG 3 · TỪ TRƯỜNG'}</span>
              </div>
              <h1 className="text-sm sm:text-base font-extrabold text-[#162B4D] truncate leading-snug">
                {lessonFilter !== 'all'
                  ? lessonFilter
                  : activeTocLesson?.lessonKey || activeBook?.title}
              </h1>
            </div>
          </div>

          {/* Right Student Sync Status + Quick Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
            {/* Clean unboxed typographic status strip (zero pill clutter) */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#4A2611] px-1">
              <span>
                HS: <strong>{studentName}</strong>
                {studentCode ? ` (${studentCode})` : ''}
                {activeClassRoster?.className ? ` · ${activeClassRoster.className}` : ''}
              </span>
              <span className="text-[#C7B390]" aria-hidden="true">
                |
              </span>
              <span className="text-[#1D4ED8] font-bold">
                {resolvedTeacherId ? 'Đồng bộ Giáo viên' : 'Vở cá nhân'}
              </span>
              <span className="text-[#C7B390]" aria-hidden="true">
                |
              </span>
              <span className="font-extrabold text-emerald-700 tabular-nums">
                {completionPct}% hoàn thành ({overallSummary.totalEarnedPoints}/
                {overallSummary.totalPossiblePoints} đ)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsTocDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5E7CE] hover:bg-[#ECD7B2] border border-[#D9BC8A] text-[#4A2611] text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors"
              >
                <List className="w-3.5 h-3.5 text-[#9A5B13]" />
                <span>Mục lục bài tập</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setRightPaneMode((prev) => (prev === 'pdf' ? 'spread' : 'pdf'))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#F7F1E3] border border-[#DDD0B8] text-[#162B4D] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>
                  {rightPaneMode === 'pdf' ? 'Đổi trang đôi câu hỏi' : 'Xem phiếu PDF gốc'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsWideMode((prev) => !prev)}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#F7F1E3] border border-[#DDD0B8] text-[#162B4D] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
              >
                {isWideMode ? (
                  <Minimize2 className="w-3.5 h-3.5 text-[#6E563B]" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 text-[#6E563B]" />
                )}
                <span>{isWideMode ? 'Thu gọn' : 'Phóng to'}</span>
              </button>

              {!studentUid && onSignInRequest && (
                <button
                  type="button"
                  onClick={() => void onSignInRequest()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold whitespace-nowrap cursor-pointer shadow-2xs transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Lưu Google</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Assignment Deep-Link Banner (only shown when scoped by teacher link / page filter) */}
        {(activeAssignment || deepLinkParams?.fromPage || deepLinkParams?.toPage) && (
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
                      · Đã nộp ({scopedSummary.totalEarnedPoints}/{scopedSummary.totalPossiblePoints} đ)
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
                  {activeAssignment?.deadlineAtIso && (
                    <span className="inline-flex items-center gap-1 tabular-nums text-amber-800 font-semibold">
                      <Clock className="w-3 h-3" />
                      Hạn: {new Date(activeAssignment.deadlineAtIso).toLocaleString('vi-VN')}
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

      {/* Dual Axis Badges: XP (Effort) vs Competency Position (NEVER unlocks via XP) */}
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
        {loadingInitial || loadingCompetency ? (
          <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-12 flex items-center justify-center gap-3 text-sm font-bold text-[#5B4B3A] shadow-lg">
            <Loader2 className="w-5 h-5 animate-spin text-[#19325A]" />
            <span>Đang mở vở bài tập in số hóa...</span>
          </div>
        ) : !isDiagnosticCompleted ? (
          <DiagnosticGatePanel
            track={curriculumTrack}
            questions={diagnosticQuestions}
            xpProfile={effortXpProfile}
            onCompleteDiagnostic={async (nextCompetency, summary) => {
              await handlePersistCompetency(
                nextCompetency,
                `Đã chấm xong bài chẩn đoán đầu vào (${summary.overallScorePct}%) và xếp vị trí học phù hợp!`
              );
            }}
          />
        ) : (
          /* Deep Navy Hardcover Notebook Bezel */
          <div className="relative rounded-[22px] bg-[#19325A] p-2 sm:p-3 lg:p-3.5 shadow-[0_24px_56px_-18px_rgba(32,20,8,0.55)] border-2 border-[#C7A14A]/55">
            {/* Subtle bottom crimson ribbon bookmark protruding from center spine */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none hidden lg:block absolute -bottom-5 left-1/2 -translate-x-1/2 w-5 h-7 bg-gradient-to-b from-[#B91C1C] to-[#7F1D1D] shadow-md z-0"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_30px_minmax(0,1fr)] items-stretch rounded-[14px] overflow-hidden border border-[#C7B390] bg-[#FAF3E4]">
              {/* ================= LEFT NOTEBOOK PAGE: PHẦN LÀM BÀI TẬP ================= */}
              <section
                className="flex flex-col justify-between p-4 sm:p-6 min-w-0 bg-[#FFFDF7]"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(180deg, transparent 0px, transparent 31px, rgba(168,142,102,0.14) 31px, rgba(168,142,102,0.14) 32px)',
                }}
              >
                <div className="space-y-4">
                  {/* Top Running Header + Compact Lesson/Type Filter */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D8CBB2]">
                    <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#6B5439]">
                      VỞ BÀI TẬP VẬT LÍ 12 · BÀI TẬP THỰC HÀNH
                    </span>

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

                  {/* Lesson Selector + Question Quick Chips */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#FAF3E4]/85 border border-[#E2D3B7] rounded-xl px-3 py-2">
                    <select
                      aria-label="Chọn bài học Chương 3"
                      value={lessonFilter}
                      onChange={(e) => {
                        const val = e.target.value;
                        setLessonFilter(val);
                        const matchToc = CHAPTER3_TOC_LESSONS.find((t) => t.lessonKey === val);
                        if (matchToc) jumpToPdfPage(matchToc.fromPage);
                      }}
                      className="flex-1 min-w-0 bg-transparent text-xs font-extrabold text-[#162B4D] focus:outline-none cursor-pointer"
                    >
                      <option value="all">
                        Tất cả các bài (Bài 14 – Bài 19 · {activeBook?.questions.length || 0} câu tương tác)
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

                    {/* Quick numbered question dots for current filter */}
                    <div className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5">
                      {scopedQuestions.slice(0, 14).map((q, idx) => {
                        const rec = answersMap[q.id];
                        const isCur = currentQuestion?.id === q.id;
                        let chipCls = 'bg-white border-[#D6C7AC] text-[#4A2611]';
                        if (rec) {
                          if (!canRevealCorrectness) {
                            chipCls = 'bg-[#1D4ED8] border-[#1D4ED8] text-white';
                          } else if (rec.isCorrect) {
                            chipCls = 'bg-emerald-600 border-emerald-600 text-white';
                          } else if (rec.isPartial) {
                            chipCls = 'bg-amber-500 border-amber-500 text-white';
                          } else if (rec.needsTeacherReview) {
                            chipCls = 'bg-amber-100 border-amber-400 text-amber-900';
                          } else {
                            chipCls = 'bg-rose-600 border-rose-600 text-white';
                          }
                        }
                        const qLock = getLockStateForLessonKey(q.lesson);
                        const isQLocked = Boolean(qLock && !qLock.isAccessible);
                        return (
                          <button
                            key={q.id}
                            type="button"
                            disabled={isQLocked}
                            onClick={() => selectQuestionAndSyncPage(q)}
                            title={
                              isQLocked
                                ? `${q.id} — Đang khóa: ${qLock?.lockReason || ''}`
                                : `${q.id} (Trang ${q.page})`
                            }
                            className={`w-6 h-6 rounded-md border text-[11px] font-extrabold tabular-nums shrink-0 transition-all ${
                              isQLocked
                                ? 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed'
                                : `cursor-pointer ${chipCls}`
                            } ${isCur ? 'ring-2 ring-[#2563EB] ring-offset-1 scale-105' : ''}`}
                          >
                            {isQLocked ? '🔒' : idx + 1}
                          </button>
                        );
                      })}
                      {scopedQuestions.length > 14 && (
                        <button
                          type="button"
                          onClick={() => setIsTocDrawerOpen(true)}
                          className="px-2 h-6 rounded-md bg-[#F3E9D6] border border-[#D6C7AC] text-[10px] font-extrabold text-[#4A2611] shrink-0 cursor-pointer"
                        >
                          +{scopedQuestions.length - 14}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* PDF-Authentic Section Banner */}
                  <div className="text-center py-1.5 border-b-2 border-[#19325A]/20">
                    <div className="text-base sm:text-lg font-black tracking-tight text-[#19325A]">
                      PHẦN LÀM BÀI TẬP
                    </div>
                    <div className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#8B5A2B]">
                      {currentQuestion
                        ? `${currentQuestion.type === 'TN' ? 'PHẦN I · TRẮC NGHIỆM' : currentQuestion.type === 'DS' ? 'PHẦN II · ĐÚNG / SAI' : 'PHẦN III · TRẢ LỜI NGẮN'} · ${currentQuestion.topic}`
                        : 'CHỌN BÀI TẬP TỪ MỤC LỤC'}
                    </div>
                  </div>

                  {!currentQuestion ? (
                    <div className="py-10 text-center space-y-2.5">
                      <FileText className="w-8 h-8 text-[#9A5B13]/60 mx-auto" />
                      <div className="text-sm font-bold text-[#162B4D]">
                        Không có câu hỏi tương tác khớp bộ lọc
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLessonFilter('all');
                          setTypeFilter('all');
                          setScopeMode('all');
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#19325A] text-white text-xs font-bold cursor-pointer"
                      >
                        Xem toàn bộ vở bài tập
                      </button>
                    </div>
                  ) : currentQuestionLock && !currentQuestionLock.isAccessible ? (
                    <div className="py-10 px-4 text-center rounded-2xl bg-[#F3EFE6]/90 border-2 border-dashed border-[#D8CCB8] space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-white border border-[#D8CCB8] flex items-center justify-center mx-auto text-slate-600 shadow-2xs">
                        <Lock className="w-6 h-6" />
                      </div>
                      <div className="text-sm font-black text-[#162B4D]">
                        Nội dung đang khóa tuần tự ({currentQuestion.lesson})
                      </div>
                      <p className="text-xs font-semibold text-[#5B4B3A] max-w-md mx-auto">
                        {currentQuestionLock.lockReason}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowRoadmapPanel(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7E22CE] to-[#DB2777] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                      >
                        <span>Mở lộ trình để vá lỗ hổng / chốt nấc</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* PDF-Faithful Yellow Question Code Tag & Points Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-md bg-[#FEF08A] border border-[#CA8A04] text-[#422006] text-xs font-black tracking-wide tabular-nums shadow-2xs">
                            {currentQuestion.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => jumpToPdfPage(currentQuestion.page)}
                            className="text-xs font-bold text-[#1D4ED8] hover:underline tabular-nums cursor-pointer"
                            title="Đồng bộ tới đúng trang PDF gốc"
                          >
                            Trang {currentQuestion.page} PDF →
                          </button>
                        </div>

                        <span className="text-xs font-extrabold text-[#5B4B3A] tabular-nums">
                          Câu {activeQuestionIndex + 1}/{scopedQuestions.length} ·{' '}
                          {currentQuestion.points} điểm
                        </span>
                      </div>

                      {/* Question Prompt */}
                      <div className="text-[15px] sm:text-base font-semibold text-[#162B4D] leading-relaxed bg-white/75 rounded-xl px-3.5 py-3 border border-[#E6DAC2]">
                        <MathText text={currentQuestion.prompt} />
                      </div>

                      {currentQuestion.imageUrl && (
                        <div className="rounded-xl border border-[#DFD2BA] bg-white p-2.5 w-fit">
                          <img
                            src={currentQuestion.imageUrl}
                            alt={`Hình minh họa ${currentQuestion.id}`}
                            className="max-h-56 rounded-lg object-contain cursor-zoom-in"
                            onClick={() => setZoomImageUrl(currentQuestion.imageUrl || null)}
                          />
                        </div>
                      )}

                      {/* ===== TYPE: TN (4 Choices + Authentic [ ] A B C D Strip) ===== */}
                      {currentQuestion.type === 'TN' && (
                        <div className="space-y-2.5">
                          <div className="space-y-2">
                            {(currentQuestion.options || []).map((opt, idx) => {
                              const letter =
                                ['A', 'B', 'C', 'D'][idx] ||
                                opt.trim()[0]?.toUpperCase() ||
                                'A';
                              const draftOption =
                                draftInputs[currentQuestion.id]?.selectedOption || '';
                              const isSelected = draftOption === letter;
                              const correctKeySet = parseOptionLetterSet(
                                typeof currentQuestion.answerKey === 'string'
                                  ? currentQuestion.answerKey
                                  : ''
                              );

                              let optionCls =
                                'border-[#D7C9AF] bg-white/90 hover:border-[#1D4ED8] text-[#162B4D]';
                              if (canRevealCorrectness && currentSavedRecord && isSelected) {
                                optionCls = currentSavedRecord.isCorrect
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                                  : 'border-rose-500 bg-rose-50 text-rose-950';
                              } else if (
                                canRevealCorrectness &&
                                currentSavedRecord &&
                                correctKeySet !== 'PENDING' &&
                                correctKeySet.includes(letter)
                              ) {
                                optionCls =
                                  'border-emerald-500 bg-emerald-50/70 text-emerald-950';
                              } else if (isSelected) {
                                optionCls =
                                  'border-[#1D4ED8] bg-blue-50/85 text-[#1E3A8A] ring-1 ring-[#1D4ED8]';
                              }

                              return (
                                <button
                                  key={letter}
                                  type="button"
                                  disabled={isAssessmentLocked}
                                  onClick={() =>
                                    updateDraft(currentQuestion.id, { selectedOption: letter })
                                  }
                                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-all flex items-start gap-2.5 ${optionCls} ${
                                    isAssessmentLocked ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
                                  }`}
                                >
                                  <span
                                    className={`w-6 h-6 rounded-md text-xs font-black flex items-center justify-center shrink-0 mt-0.5 border ${
                                      isSelected
                                        ? 'bg-[#19325A] border-[#19325A] text-white'
                                        : 'bg-[#FAF3E4] border-[#D6C7AC] text-[#4A2611]'
                                    }`}
                                  >
                                    {letter}
                                  </span>
                                  <span className="flex-1 leading-relaxed">
                                    <MathText text={opt.replace(/^[A-D]\.\s*/i, '')} />
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {/* Printed Worksheet Answer Box Strip: [ ] A  [ ] B  [ ] C  [ ] D */}
                          <div className="rounded-lg bg-[#FAF3E4] border border-[#D9CAAE] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#19325A]">
                            <span>Tô đáp án phiếu:</span>
                            <div className="flex items-center gap-3">
                              {['A', 'B', 'C', 'D'].map((letter) => {
                                const isSelected =
                                  (draftInputs[currentQuestion.id]?.selectedOption || '') ===
                                  letter;
                                return (
                                  <button
                                    key={letter}
                                    type="button"
                                    onClick={() =>
                                      updateDraft(currentQuestion.id, { selectedOption: letter })
                                    }
                                    className="inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <span
                                      className={`w-4 h-4 rounded-xs border flex items-center justify-center text-[10px] ${
                                        isSelected
                                          ? 'bg-[#19325A] border-[#19325A] text-white'
                                          : 'bg-white border-[#8C7454]'
                                      }`}
                                    >
                                      {isSelected ? '✓' : ''}
                                    </span>
                                    <span>{letter}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ===== TYPE: DS (Printed 4-Column Interactive Table) ===== */}
                      {currentQuestion.type === 'DS' && (
                        <div className="space-y-2.5">
                          <div className="text-[11px] font-bold text-[#6E563B]">
                            Thang điểm GDPT 2018: 1 ý = 0.1 · 2 ý = 0.25 · 3 ý = 0.5 · 4 ý = 1.0 điểm
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-[#C7B89E] bg-white">
                            <table className="w-full text-left border-collapse text-xs sm:text-sm">
                              <thead>
                                <tr className="bg-[#EFE3CC] text-[#19325A] border-b border-[#C7B89E]">
                                  <th className="px-2.5 py-2 font-black text-center w-10">Ý</th>
                                  <th className="px-3 py-2 font-black">Nội dung mệnh đề</th>
                                  <th className="px-2.5 py-2 font-black text-center w-14">Đúng</th>
                                  <th className="px-2.5 py-2 font-black text-center w-14">Sai</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#E7DCC7]">
                                {(currentQuestion.subQuestions || []).map((sub, idx) => {
                                  const tfArr = draftInputs[currentQuestion.id]?.tfAnswers || [
                                    null,
                                    null,
                                    null,
                                    null,
                                  ];
                                  const val = tfArr[idx];
                                  const expectedArr = Array.isArray(currentQuestion.answerKey)
                                    ? currentQuestion.answerKey
                                    : [];
                                  const expectedVal = expectedArr[idx];

                                  const setSubChoice = (choice: boolean) => {
                                    const next = [...tfArr];
                                    while (next.length < 4) next.push(null);
                                    next[idx] = choice;
                                    updateDraft(currentQuestion.id, { tfAnswers: next });
                                  };

                                  return (
                                    <tr key={sub.id} className="hover:bg-[#FFFBF2]">
                                      <td className="px-2.5 py-2.5 text-center font-black text-[#19325A] align-top">
                                        {sub.id})
                                      </td>
                                      <td className="px-3 py-2.5 text-[#162B4D] leading-relaxed align-top">
                                        <MathText text={sub.text} />
                                      </td>
                                      <td className="px-2 py-2.5 text-center align-middle">
                                        <button
                                          type="button"
                                          disabled={isAssessmentLocked}
                                          aria-label={`Ý ${sub.id} Đúng`}
                                          onClick={() => setSubChoice(true)}
                                          className={`w-7 h-7 rounded-md border inline-flex items-center justify-center font-black text-xs transition-colors ${
                                            isAssessmentLocked ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
                                          } ${
                                            val === true
                                              ? canRevealCorrectness && currentSavedRecord && expectedVal === false
                                                ? 'bg-rose-100 border-rose-500 text-rose-800'
                                                : 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                              : 'bg-[#FAF6EC] border-[#BFA988] text-transparent hover:border-[#1D4ED8]'
                                          }`}
                                        >
                                          ✓
                                        </button>
                                      </td>
                                      <td className="px-2 py-2.5 text-center align-middle">
                                        <button
                                          type="button"
                                          disabled={isAssessmentLocked}
                                          aria-label={`Ý ${sub.id} Sai`}
                                          onClick={() => setSubChoice(false)}
                                          className={`w-7 h-7 rounded-md border inline-flex items-center justify-center font-black text-xs transition-colors ${
                                            isAssessmentLocked ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
                                          } ${
                                            val === false
                                              ? canRevealCorrectness && currentSavedRecord && expectedVal === true
                                                ? 'bg-rose-100 border-rose-500 text-rose-800'
                                                : 'bg-rose-600 border-rose-600 text-white'
                                              : 'bg-[#FAF6EC] border-[#BFA988] text-transparent hover:border-rose-500'
                                          }`}
                                        >
                                          ✕
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* ===== TYPE: TLN (Ruled Scratchpad + ĐÁP SỐ Box + Drive Upload) ===== */}
                      {currentQuestion.type === 'TLN' && (
                        <div className="space-y-3">
                          <div className="rounded-xl border border-[#C7B89E] bg-[#FFFDF9] p-3.5 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-black uppercase tracking-wider text-[#19325A]">
                                ✎ BÀI LÀM (Tóm tắt công thức &amp; biến đổi)
                              </span>
                              <button
                                type="button"
                                disabled={isAssessmentLocked || uploadingPhotoId === currentQuestion.id}
                                onClick={() => triggerPhotoUpload(currentQuestion)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#1D4ED8]/35 bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] text-[11px] font-bold cursor-pointer disabled:opacity-60"
                              >
                                {uploadingPhotoId === currentQuestion.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Camera className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {uploadingPhotoId === currentQuestion.id
                                    ? 'Đang tải...'
                                    : effectiveMode === 'assessment' && effectivePolicy.requireWorkImageForTLN
                                      ? 'Chụp / Tải ảnh (Bắt buộc)'
                                      : 'Chụp / Tải ảnh'}
                                </span>
                              </button>
                            </div>
                            <textarea
                              rows={3}
                              disabled={isAssessmentLocked}
                              value={draftInputs[currentQuestion.id]?.scratchpad || ''}
                              onChange={(e) =>
                                updateDraft(currentQuestion.id, { scratchpad: e.target.value })
                              }
                              placeholder="Viết tóm tắt công thức (vd: F = B·I·l·sin α)..."
                              className="w-full px-3 py-2 rounded-lg border border-[#E2D6BE] bg-[#FFFDF6] disabled:bg-slate-100 text-xs sm:text-sm text-[#162B4D] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 leading-6"
                            />

                            {/* ĐÁP SỐ Box */}
                            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-2">
                              <span className="text-xs font-black uppercase tracking-wide text-[#9A3412] shrink-0">
                                ĐÁP SỐ:
                              </span>
                              <div className="flex items-center gap-2 flex-1">
                                <input
                                  type="text"
                                  disabled={isAssessmentLocked}
                                  value={draftInputs[currentQuestion.id]?.textAnswer || ''}
                                  onChange={(e) =>
                                    updateDraft(currentQuestion.id, { textAnswer: e.target.value })
                                  }
                                  placeholder="Nhập số (vd: 0,08 hoặc 8)"
                                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border-2 border-[#19325A]/45 bg-white disabled:bg-slate-100 text-sm sm:text-base font-extrabold text-[#162B4D] tabular-nums focus:outline-none focus:border-[#2563EB]"
                                />
                                {currentQuestion.unit && (
                                  <span className="px-3 py-2 rounded-lg bg-[#F5E7CE] border border-[#D9BC8A] text-xs sm:text-sm font-black text-[#4A2611]">
                                    {currentQuestion.unit}
                                  </span>
                                )}
                              </div>
                            </div>
                            {typeof currentQuestion.answerKey === 'string' &&
                              currentQuestion.answerKey.includes('|') && (
                                <div className="text-[11px] font-semibold text-[#1E3A8A] bg-blue-50/70 border border-blue-200 rounded-lg px-2.5 py-1.5">
                                  Câu nhiều ý: ngăn cách từng đáp số bằng dấu <code className="font-black">|</code> (ví dụ: <code className="font-bold">0,18 | 0 | 0,13</code>).
                                </div>
                              )}
                            {currentQuestion.tolerance !== undefined && (
                              <div className="text-[11px] font-semibold text-[#6E563B]">
                                Hệ thống tự chấm với sai số cho phép ±{currentQuestion.tolerance}
                              </div>
                            )}

                            {draftInputs[currentQuestion.id]?.imageUrl && (
                              <div className="pt-1 flex items-center gap-2 text-xs font-bold text-emerald-800">
                                <ImageIcon className="w-3.5 h-3.5 text-emerald-700" />
                                <span>Đã lưu ảnh bài giải trên Drive</span>
                                {isRemoteHttpUrl(draftInputs[currentQuestion.id]?.imageUrl) && (
                                  <a
                                    href={draftInputs[currentQuestion.id]?.imageUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 underline text-[#2563EB]"
                                  >
                                    <span>Mở ảnh</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Left Page Footer: Page Number + Question Prev/Next + Save CTA */}
                {currentQuestion && (
                  <div className="mt-5 pt-3 border-t border-[#D8CBB2] flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={activeQuestionIndex <= 0}
                        onClick={() => {
                          if (activeQuestionIndex > 0) {
                            selectQuestionAndSyncPage(scopedQuestions[activeQuestionIndex - 1]);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D6C7AC] bg-white hover:bg-[#F7EFE0] disabled:opacity-45 text-xs font-bold text-[#162B4D] cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Câu trước</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          activeQuestionIndex < 0 ||
                          activeQuestionIndex >= scopedQuestions.length - 1
                        }
                        onClick={() => {
                          if (activeQuestionIndex < scopedQuestions.length - 1) {
                            selectQuestionAndSyncPage(scopedQuestions[activeQuestionIndex + 1]);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D6C7AC] bg-white hover:bg-[#F7EFE0] disabled:opacity-45 text-xs font-bold text-[#162B4D] cursor-pointer"
                      >
                        <span>Câu tiếp</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isAssessmentLocked || savingQuestionId === currentQuestion.id}
                      onClick={() => void handleSaveSingleQuestion(currentQuestion)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#19325A] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer transition-colors"
                    >
                      {savingQuestionId === currentQuestion.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isAssessmentLocked ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>
                        {isAssessmentLocked
                          ? 'Đã khóa sau nộp'
                          : effectiveMode === 'assessment'
                            ? 'Lưu câu này'
                            : 'Chấm & Lưu câu này'}
                      </span>
                    </button>
                  </div>
                )}
              </section>

              {/* ================= CENTER SPIRAL WIRE SPINE ================= */}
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

              {/* ================= RIGHT NOTEBOOK PAGE: PHIẾU GỐC PDF + CHẤM ĐIỂM ================= */}
              <section
                className="flex flex-col justify-between p-4 sm:p-6 min-w-0 bg-[#FFFDF7] border-t lg:border-t-0 border-[#D8CBB2]"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(180deg, transparent 0px, transparent 31px, rgba(168,142,102,0.12) 31px, rgba(168,142,102,0.12) 32px)',
                }}
              >
                <div className="space-y-3.5">
                  {/* Right Running Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D8CBB2]">
                    <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#6B5439]">
                      {rightPaneMode === 'pdf'
                        ? `PHIẾU BÀI TẬP GỐC PDF · TRANG ${currentPdfPage}/${totalBookPages}`
                        : 'XEM TRƯỚC CÂU KẾ TIẾP & MỤC LỤC BÀI'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {rightPaneMode === 'pdf' && activePdfUrl && (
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
                  {rightPaneMode === 'pdf' && activePdfUrl ? (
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
                      {nextQuestionPreview ? (
                        <div className="rounded-xl border border-[#D4C5AA] bg-white/90 p-4 space-y-2.5 shadow-2xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#FEF08A] border border-[#CA8A04] text-[#422006] text-[11px] font-black tabular-nums">
                              CÂU KẾ TIẾP · {nextQuestionPreview.id}
                            </span>
                            <span className="text-[11px] font-bold text-[#6E563B] tabular-nums">
                              Trang {nextQuestionPreview.page} · {nextQuestionPreview.points} đ
                            </span>
                          </div>
                          <div className="text-xs sm:text-sm font-semibold text-[#162B4D] leading-relaxed line-clamp-4">
                            <MathText text={nextQuestionPreview.prompt} />
                          </div>
                          <button
                            type="button"
                            onClick={() => selectQuestionAndSyncPage(nextQuestionPreview)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#19325A] text-white text-xs font-bold cursor-pointer"
                          >
                            <span>Chuyển sang làm câu này</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : null}

                      {/* Compact Chapter 3 Lesson Index inside Right Spread */}
                      <div className="rounded-xl border border-[#D9CAAE] bg-white/85 p-3.5 space-y-2">
                        <div className="text-xs font-black uppercase tracking-wide text-[#19325A]">
                          Mục lục nhanh Chương 3 (145 trang PDF)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {CHAPTER3_TOC_LESSONS.map((toc) => (
                            <button
                              key={toc.shortCode}
                              type="button"
                              onClick={() => handleSelectTocLesson(toc.lessonKey, toc.fromPage)}
                              className={`text-left px-2.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                                lessonFilter === toc.lessonKey
                                  ? 'bg-[#EEF2FF] border-[#2563EB] text-[#1E3A8A]'
                                  : 'bg-[#FAF6EC] border-[#E3D6BF] text-[#4A2611] hover:bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between font-extrabold">
                                <span>{toc.shortCode}</span>
                                <span className="tabular-nums text-[11px] text-[#8B5A2B]">
                                  Tr. {toc.fromPage}–{toc.toPage}
                                </span>
                              </div>
                              <div className="text-[11px] opacity-85 truncate">{toc.title}</div>
                            </button>
                          ))}
                        </div>
                      </div>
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
                      <span>KẾT QUẢ CHẤM ĐIỂM &amp; ĐỒNG BỘ GIÁO VIÊN</span>
                    </div>

                    <div className="text-xs font-bold text-[#162B4D] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Đã làm {scopedSummary.totalAnswered}/{scopedSummary.totalQuestions} câu
                      </span>
                      {canRevealCorrectness && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            Đạt {scopedSummary.totalEarnedPoints}/{scopedSummary.totalPossiblePoints} điểm
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-[#9A5B13]">
                        {effectiveMode === 'practice'
                          ? '+10 XP/câu đúng · Không trừ điểm sai'
                          : 'Kiểm tra chốt · 1 lượt nộp'}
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
                            <span className="tabular-nums">
                              {currentSavedRecord.earnedPoints}/{currentSavedRecord.maxPoints} đ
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
                            ? 'Bài làm & điểm tự động đồng bộ về Giáo viên phụ trách.'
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

      {/* ============ BOTTOM FLOATING NAVIGATION BAR (MATCHING REFERENCE MOCKUP) ============ */}
      {isDiagnosticCompleted && (
      <footer
        className={`relative z-20 mx-auto ${isWideMode ? 'max-w-[1440px]' : 'max-w-4xl'} pt-1`}
      >
        <div className="rounded-2xl sm:rounded-full bg-[#FFFDF7]/95 backdrop-blur-sm border border-[#DFCFAF] shadow-[0_14px_34px_-12px_rgba(74,42,16,0.42)] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={currentPdfPage <= 1}
              onClick={() => jumpToPdfPage(currentPdfPage - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DFCFAF] bg-[#FAF3E4] hover:bg-[#EFE1C6] disabled:opacity-45 text-xs font-extrabold text-[#4A2611] cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Trang trước</span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                jumpToPdfPage(Number(pageInputDraft));
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#DFCFAF] text-xs font-extrabold text-[#162B4D] tabular-nums"
            >
              <span>Trang</span>
              <input
                type="number"
                min={1}
                max={totalBookPages}
                value={pageInputDraft}
                onChange={(e) => setPageInputDraft(e.target.value)}
                onBlur={() => jumpToPdfPage(Number(pageInputDraft))}
                aria-label="Số trang PDF"
                className="w-12 text-center bg-[#FAF3E4] rounded px-1 py-0.5 text-xs font-black text-[#19325A] focus:outline-none"
              />
              <span>/ {totalBookPages}</span>
            </form>

            <button
              type="button"
              disabled={currentPdfPage >= totalBookPages}
              onClick={() => jumpToPdfPage(currentPdfPage + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DFCFAF] bg-[#FAF3E4] hover:bg-[#EFE1C6] disabled:opacity-45 text-xs font-extrabold text-[#4A2611] cursor-pointer whitespace-nowrap"
            >
              <span>Trang tiếp theo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={isAssessmentLocked || submittingAssignment || scopedQuestions.length === 0}
            onClick={() => void handleSubmitCurrentScope(false)}
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#E67E22] to-[#D97706] hover:brightness-105 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer whitespace-nowrap transition-all"
          >
            {submittingAssignment ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isAssessmentLocked ? (
              <Lock className="w-4 h-4" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>
              {isAssessmentLocked
                ? 'Đã nộp bài kiểm tra (1/1 lượt)'
                : activeAssignment
                  ? effectiveMode === 'assessment'
                    ? 'Nộp bài kiểm tra chốt'
                    : 'Lưu & Chấm bài luyện tập'
                  : 'Nộp vở bài tập & Chấm điểm ngay'}
            </span>
          </button>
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
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setZoomImageUrl(null)}
        >
          <img
            src={zoomImageUrl}
            alt="Ảnh phóng to"
            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
