import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileJson,
  FileText,
  FileUp,
  Image as ImageIcon,
  Loader2,
  Lock,
  MessageSquare,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  buildDriveBatchName,
  buildEssayDriveFileName,
  isRemoteHttpUrl,
  uploadEssayPhotoToDrive,
} from '../services/driveUploadService';
import { sendDirectMessage } from '../services/feedbackChatService';
import {
  loadStudentPdfSubmission,
  saveStudentPdfSubmission,
} from '../services/workbookService';
import type {
  ClassRoster,
  WorkbookAnswerRecord,
  WorkbookInteractivePin,
  WorkbookPdfPart,
  WorkbookPdfSubmission,
  WorkbookPdfSubmissionStatus,
  WorkbookQuestion,
} from '../types';
import { evaluateWorkbookConductAndAlerts } from '../utils/competencyTrack';
import { compressPhotoForDrive } from '../utils/imageUtils';
import {
  gradeInteractivePin,
  parseInteractiveWorkbookPackageJson,
} from '../utils/interactiveWorkbookPackage';
import {
  awardXPAndUpdateStreak,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  fileToDataUrl,
  loadPdfFromSource,
  type LoadedPdfHandle,
} from '../utils/pdfPageRenderer';
import { resolveNormalizedAttempts } from '../utils/workbookTargets';
import {
  buildWorkbookAnswerRecord,
  computeWorkbookSummary,
  gradeWorkbookQuestion,
  type WorkbookResponseInput,
} from '../utils/workbookGrading';
import {
  computeQuestionXpAward,
  loadQuestionXpLedger,
  pinTypeToQuestionType,
  saveQuestionXpLedger,
  type QuestionXpLedger,
} from '../utils/questionXp';
import { resolveEmbeddablePdfUrl } from '../utils/workbookParser';
import { InteractivePdfPageCanvas } from './InteractivePdfPageCanvas';
import { MathText } from './MathText';
import { StudentChatDrawerModal, type StudentChatContext } from './StudentChatDrawerModal';
import {
  SaveToTetThemeButton,
  TetWorkbookLanternsOverlay,
  TetWorkbookLuckyEnvelopeBadge,
  TetWorkbookPageHeader,
  TetWorkbookSpine,
} from './TetWorkbookChrome';
import { WorkbookQuestionCard } from './WorkbookQuestionCard';
import { ZoomableMediaModal } from './ZoomableMediaModal';

interface StudentWorkbookPdfPartRunnerProps {
  part: WorkbookPdfPart;
  linkedQuestions: WorkbookQuestion[];
  studentUid?: string | null;
  studentKey: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  activeClassRoster?: ClassRoster | null;
  boundTeacherId?: string | null;
  isGuestMode?: boolean;
  isTeacherPreview?: boolean;
  isPreviewEditable?: boolean;
  onUpdateDraftQuestion?: (globalIndex: number, patch: Partial<WorkbookQuestion>) => void;
  rewardState?: StudentRewardState;
  onWorkbookXpAwarded?: (nextState: StudentRewardState) => void;
  onWrongQuestionsEnqueued?: (questionCodes: string[]) => void;
  onSubmissionSaved?: (sub: WorkbookPdfSubmission) => void;
  onPartLoadedFromJson?: (part: WorkbookPdfPart) => void;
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
  boundTeacherId,
  isGuestMode = false,
  isTeacherPreview = false,
  isPreviewEditable = false,
  onUpdateDraftQuestion,
  rewardState,
  onWorkbookXpAwarded,
  onWrongQuestionsEnqueued,
  onSubmissionSaved,
  onPartLoadedFromJson,
  onBackToWorkbookBank,
}: StudentWorkbookPdfPartRunnerProps) {
  const { effectiveTheme } = useAppTheme();
  const isTet = effectiveTheme === 'tet';

  const [spreadIndex, setSpreadIndex] = useState<number>(0);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submission, setSubmission] = useState<WorkbookPdfSubmission | null>(null);
  const [textNote, setTextNote] = useState<string>('');
  const [workImageUrls, setWorkImageUrls] = useState<string[]>([]);
  const [answersMap, setAnswersMap] = useState<Record<string, WorkbookAnswerRecord>>({});
  const [draftInputs, setDraftInputs] = useState<Record<string, WorkbookResponseInput>>({});
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [uploadingPinId, setUploadingPinId] = useState<string | null>(null);
  const [savingStatus, setSavingStatus] = useState<WorkbookPdfSubmissionStatus | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [zoomMedia, setZoomMedia] = useState<{ src: string; title: string } | null>(null);
  const [awayCount, setAwayCount] = useState<number>(0);
  const [conductBannerDismissed, setConductBannerDismissed] = useState<boolean>(false);
  const [poorOverlayDismissed, setPoorOverlayDismissed] = useState<boolean>(false);

  const [pdfHandle, setPdfHandle] = useState<LoadedPdfHandle | null>(null);
  const [loadingPdf, setLoadingPdf] = useState<boolean>(false);
  const [overridePdfDataUrl, setOverridePdfDataUrl] = useState<string>('');
  const [detectedTotalPages, setDetectedTotalPages] = useState<number>(part.totalPages || 1);

  const [chatState, setChatState] = useState<{
    open: boolean;
    context?: StudentChatContext;
  }>({ open: false });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const localPdfInputRef = useRef<HTMLInputElement | null>(null);
  const questionPhotoTargetRef = useRef<string | null>(null);
  const pinPhotoTargetRef = useRef<WorkbookInteractivePin | null>(null);

  const pins = useMemo(() => part.pins || [], [part.pins]);
  const hasInteractivePins = pins.length > 0;
  const hasExtractedDocx = Boolean(part.extractedQuestions && part.extractedQuestions.length > 0);
  const hasRealPdfUrl = Boolean(
    (part.pdfUrl || part.pdfMeta?.pdfUrl || '').trim() &&
      !String(part.pdfUrl || '').startsWith('docx://')
  );
  const hasAnyPdfSource = Boolean(pdfHandle || hasRealPdfUrl);
  const useBalancedCardSpread = !hasAnyPdfSource && !hasInteractivePins;
  const balancedQuestions = useMemo(() => {
    if (linkedQuestions.length > 0) return linkedQuestions;
    if (useBalancedCardSpread && part.extractedQuestions && part.extractedQuestions.length > 0) {
      return part.extractedQuestions;
    }
    return [];
  }, [linkedQuestions, useBalancedCardSpread, part.extractedQuestions]);

  const QUESTIONS_PER_PAGE = 2;
  const totalPages = useMemo(() => {
    if (useBalancedCardSpread && balancedQuestions.length > 0) {
      return Math.max(1, Math.ceil(balancedQuestions.length / QUESTIONS_PER_PAGE));
    }
    return Math.max(1, detectedTotalPages || part.totalPages || 1);
  }, [useBalancedCardSpread, balancedQuestions.length, detectedTotalPages, part.totalPages]);
  const totalSpreads = Math.max(1, Math.ceil(totalPages / 2));
  const safeSpreadIndex = Math.max(0, Math.min(totalSpreads - 1, spreadIndex));
  const leftPage = safeSpreadIndex * 2 + 1;
  const rightPage = safeSpreadIndex * 2 + 2;

  const leftBalancedQuestions = useMemo(() => {
    if (!useBalancedCardSpread || balancedQuestions.length === 0) return [];
    const start = (leftPage - 1) * QUESTIONS_PER_PAGE;
    return balancedQuestions.slice(start, start + QUESTIONS_PER_PAGE);
  }, [useBalancedCardSpread, balancedQuestions, leftPage]);

  const rightBalancedQuestions = useMemo(() => {
    if (!useBalancedCardSpread || balancedQuestions.length === 0 || rightPage > totalPages) {
      return [];
    }
    const start = (rightPage - 1) * QUESTIONS_PER_PAGE;
    return balancedQuestions.slice(start, start + QUESTIONS_PER_PAGE);
  }, [useBalancedCardSpread, balancedQuestions, rightPage, totalPages]);

  const setPairStartPage = useCallback(
    (target: number | ((prev: number) => number)) => {
      const currentLeft = safeSpreadIndex * 2 + 1;
      const resolvedPage = typeof target === 'function' ? target(currentLeft) : target;
      const nextSpread = Math.max(
        0,
        Math.min(totalSpreads - 1, Math.floor((Math.max(1, resolvedPage) - 1) / 2))
      );
      setFlipDirection(nextSpread >= safeSpreadIndex ? 'next' : 'prev');
      setSpreadIndex(nextSpread);
    },
    [safeSpreadIndex, totalSpreads]
  );
  const hideSingleGradeButton = part.attemptMode === 'once' || part.mode === 'assessment';

  const isLocked =
    !isPreviewEditable &&
    !isTeacherPreview &&
    part.attemptMode === 'once' &&
    submission?.status === 'submitted';
  const canRevealCorrectness =
    part.mode === 'practice' || submission?.status === 'submitted';

  useEffect(() => {
    setSpreadIndex(0);
    setFlipDirection(null);
    setNotice(null);
    setOverridePdfDataUrl('');
    setDetectedTotalPages(part.totalPages || 1);
    setConductBannerDismissed(false);
    setPoorOverlayDismissed(false);
  }, [part.partId, part.totalPages]);

  // Load PDF handle (dataUrl from .json / override OR part.pdfUrl via pdfjs-dist)
  useEffect(() => {
    let active = true;
    let handleToCleanup: LoadedPdfHandle | null = null;
    async function openPdf() {
      const dataUrlSource = overridePdfDataUrl || part.pdfMeta?.pdfDataUrl || '';
      const urlSource = (part.pdfUrl || part.pdfMeta?.pdfUrl || '').trim();
      if (!dataUrlSource && !urlSource) {
        setPdfHandle(null);
        return;
      }
      setLoadingPdf(true);
      try {
        const handle = await loadPdfFromSource(
          dataUrlSource ? { dataUrl: dataUrlSource } : { url: urlSource }
        );
        if (!active) {
          await handle.destroy();
          return;
        }
        handleToCleanup = handle;
        setPdfHandle(handle);
        setDetectedTotalPages(handle.numPages);
      } catch {
        if (!active) return;
        setPdfHandle(null);
      } finally {
        if (active) setLoadingPdf(false);
      }
    }
    void openPdf();
    return () => {
      active = false;
      if (handleToCleanup) {
        void handleToCleanup.destroy();
      }
    };
  }, [part.partId, part.pdfUrl, part.pdfMeta?.pdfDataUrl, part.pdfMeta?.pdfUrl, overridePdfDataUrl]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const currentPartRev = Number(part.revision || 0);
      let localSub =
        isTeacherPreview || isPreviewEditable
          ? null
          : loadLocalPdfSubmission(studentKey, part.partId);
      if (localSub && currentPartRev > 0 && Number(localSub.partRevision || 0) < currentPartRev) {
        try {
          localStorage.removeItem(`${LOCAL_PDF_SUB_PREFIX}${studentKey}_${part.partId}`);
        } catch {
          // ignore
        }
        localSub = null;
      }
      let resolved: WorkbookPdfSubmission | null = localSub;

      if (
        studentUid &&
        !isGuestMode &&
        !isTeacherPreview &&
        !isPreviewEditable &&
        part.teacherId &&
        part.teacherId !== 'local_json'
      ) {
        try {
          const cloudSub = await loadStudentPdfSubmission(studentUid, part.partId);
          if (cloudSub) {
            resolved = cloudSub;
            saveLocalPdfSubmission(studentKey, part.partId, {
              ...cloudSub,
              ...(currentPartRev > 0 ? { partRevision: currentPartRev } : {}),
            });
          }
        } catch (err) {
          console.warn('Could not load cloud PDF part submission:', err);
        }
      }

      if (!active) return;
      setSubmission(resolved);
      setAwayCount(resolved?.awayCount || 0);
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
  }, [
    part.partId,
    part.revision,
    part.teacherId,
    studentUid,
    studentKey,
    isGuestMode,
    isTeacherPreview,
    isPreviewEditable,
  ]);

  // Track visibility transitions for conduct monitoring (strictly skipped in Teacher Preview or after locked)
  useEffect(() => {
    if (isTeacherPreview || isLocked) return;
    const handleVisibility = () => {
      if (document.hidden) {
        setAwayCount((prev) => prev + 1);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isTeacherPreview, isLocked]);

  const embedUrl = useMemo(
    () => resolveEmbeddablePdfUrl(part.pdfUrl || part.pdfMeta?.pdfUrl || '', leftPage),
    [part.pdfUrl, part.pdfMeta?.pdfUrl, leftPage]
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

  const handleStudentUpdatePin = useCallback(
    (pin: WorkbookInteractivePin, patch: Partial<WorkbookAnswerRecord>) => {
      if (isLocked) return;
      setAnswersMap((prev) => {
        const existing = prev[pin.pinId] || prev[pin.questionCode];
        const merged: WorkbookAnswerRecord = {
          ...(existing || {}),
          ...patch,
          questionId: pin.pinId,
          type:
            pin.type === 'circle_abcd' ? 'TN' : pin.type === 'box_tf' ? 'DS' : 'TLN',
          mode: part.mode,
          isCorrect: false,
          earnedPoints: 0,
          maxPoints: pin.points ?? (pin.type === 'circle_abcd' ? 0.25 : 1),
          updatedAtIso: new Date().toISOString(),
        };
        const g = gradeInteractivePin(pin, merged, part.answerKey);
        merged.isCorrect = g.isCorrect;
        merged.isPartial = g.isPartial;
        merged.needsTeacherReview = g.needsTeacherReview;
        merged.earnedPoints = g.earnedPoints;
        merged.maxPoints = g.possiblePoints;
        return {
          ...prev,
          [pin.pinId]: merged,
        };
      });
    },
    [isLocked, part.mode, part.answerKey]
  );

  const computeAnswersAndStats = useCallback(
    (overrideDrafts?: Record<string, WorkbookResponseInput>) => {
      const sourceDrafts = overrideDrafts || draftInputs;
      const nextAnswers: Record<string, WorkbookAnswerRecord> = { ...answersMap };

      const gradedCardList = (
        linkedQuestions.length > 0
          ? linkedQuestions
          : useBalancedCardSpread && part.extractedQuestions
            ? part.extractedQuestions
            : []
      ).filter((q) => !q.isNoteBlock);

      gradedCardList.forEach((q) => {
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

      let earned = 0;
      let possible = 0;
      let correctCount = 0;
      let answeredCount = 0;
      let totalQuestions = 0;
      const unansweredQuestionIds: string[] = [];
      const wrongQuestionIds: string[] = [];

      const questionXpInputs: Array<{
        ledgerKey: string;
        recordKey: string;
        type: 'TN' | 'DS' | 'TLN';
        xpConfig?: WorkbookQuestion['xpConfig'];
        isCorrect: boolean;
        isPartial: boolean;
        correctStatementsCount?: number;
        totalStatementsCount?: number;
      }> = [];

      if (pins.length > 0) {
        pins.forEach((pin) => {
          const rec = nextAnswers[pin.pinId] || nextAnswers[pin.questionCode];
          const g = gradeInteractivePin(pin, rec, part.answerKey);
          totalQuestions += 1;
          possible += g.possiblePoints;
          if (g.isAnswered) {
            const qType = pinTypeToQuestionType(pin.type);
            answeredCount += 1;
            earned += g.earnedPoints;
            if (g.isCorrect) {
              correctCount += 1;
            } else if (!g.needsTeacherReview) {
              wrongQuestionIds.push(pin.questionCode);
            }
            nextAnswers[pin.pinId] = {
              ...(rec || {}),
              questionId: pin.pinId,
              type: qType,
              mode: part.mode,
              isCorrect: g.isCorrect,
              isPartial: g.isPartial,
              needsTeacherReview: g.needsTeacherReview,
              earnedPoints: g.earnedPoints,
              maxPoints: g.possiblePoints,
              updatedAtIso: new Date().toISOString(),
            };
            questionXpInputs.push({
              ledgerKey: pin.questionCode || pin.pinId,
              recordKey: pin.pinId,
              type: qType,
              xpConfig: pin.xpConfig,
              isCorrect: g.isCorrect,
              isPartial: g.isPartial,
              correctStatementsCount: g.correctStatementsCount,
              totalStatementsCount: 4,
            });
          } else {
            unansweredQuestionIds.push(pin.questionCode);
          }
        });
      }

      if (gradedCardList.length > 0) {
        const summary = computeWorkbookSummary(gradedCardList, nextAnswers);
        totalQuestions += summary.totalQuestions;
        possible += summary.totalPossiblePoints;
        earned += summary.totalEarnedPoints;
        correctCount += summary.totalCorrect;
        answeredCount += summary.totalAnswered;
        gradedCardList.forEach((q) => {
          const rec = nextAnswers[q.id];
          if (!rec) {
            unansweredQuestionIds.push(q.id);
          } else {
            if (!rec.isCorrect && !rec.needsTeacherReview) {
              wrongQuestionIds.push(q.id);
            }
            if (pins.length === 0) {
              const draft = sourceDrafts[q.id];
              const g = draft ? gradeWorkbookQuestion(q, draft) : null;
              questionXpInputs.push({
                ledgerKey: q.originId || q.id,
                recordKey: q.id,
                type: q.type,
                xpConfig: q.xpConfig,
                isCorrect: rec.isCorrect,
                isPartial: Boolean(rec.isPartial),
                correctStatementsCount: g?.correctStatementsCount,
                totalStatementsCount: q.subQuestions?.length || 4,
              });
            }
          }
        });
      }

      const roundedEarned = Math.round(earned * 100) / 100;
      const roundedPossible = Math.round(possible * 100) / 100;
      const accuracyPct =
        totalQuestions > 0
          ? Math.round((correctCount / totalQuestions) * 1000) / 10
          : roundedPossible > 0
            ? Math.round((roundedEarned / roundedPossible) * 1000) / 10
            : undefined;

      return {
        nextAnswers,
        hasStructured: totalQuestions > 0,
        unansweredQuestionIds: Array.from(new Set(unansweredQuestionIds)),
        wrongQuestionIds: Array.from(new Set(wrongQuestionIds)),
        questionXpInputs,
        summary: {
          totalEarnedPoints: roundedEarned,
          totalPossiblePoints: roundedPossible,
          totalCorrect: correctCount,
          totalAnswered: answeredCount,
          totalQuestions,
        },
        accuracyPct,
      };
    },
    [
      draftInputs,
      answersMap,
      linkedQuestions,
      useBalancedCardSpread,
      part.extractedQuestions,
      pins,
      part.assignId,
      part.partId,
      part.mode,
      part.answerKey,
    ]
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

      const {
        nextAnswers,
        hasStructured,
        summary,
        accuracyPct,
        unansweredQuestionIds,
        wrongQuestionIds,
        questionXpInputs,
      } = computeAnswersAndStats();

      if (nextStatus === 'submitted') {
        const hasNote = textNote.trim().length > 0;
        const hasImages = workImageUrls.length > 0;
        const hasPinOrLinked = summary.totalAnswered > 0;
        if (!hasNote && !hasImages && !hasPinOrLinked) {
          setNotice({
            type: 'error',
            text: 'Em hãy chọn đáp án trên phiếu, tải ảnh bài làm, hoặc nhập ghi chú trước khi nộp phần này.',
          });
          return;
        }
      }

      const nowIso = new Date().toISOString();
      const submittedAtIso =
        nextStatus === 'submitted' ? nowIso : submission?.submittedAtIso;

      const priorAttempts = resolveNormalizedAttempts(submission);
      const nextAttempts =
        nextStatus === 'submitted'
          ? (() => {
              const nextNum =
                priorAttempts.length > 0
                  ? priorAttempts[priorAttempts.length - 1].attemptNumber + 1
                  : 1;
              const rec = {
                attemptNumber: nextNum,
                correctCount: hasStructured ? summary.totalCorrect : 0,
                totalQuestions: hasStructured ? summary.totalQuestions : 0,
                accuracyRate: hasStructured
                  ? Math.max(0, Math.min(100, Math.round((accuracyPct ?? 0) * 10) / 10))
                  : 0,
                submittedAtIso: nowIso,
                ...(awayCount > 0 ? { awayCount } : {}),
                status: 'submitted' as const,
              };
              return priorAttempts.length >= 30
                ? [priorAttempts[0], ...priorAttempts.slice(-28), rec]
                : [...priorAttempts, rec];
            })()
          : priorAttempts;
      const firstAttemptAccuracyPct =
        nextAttempts.length > 0 ? nextAttempts[0].accuracyRate : undefined;
      const latestAttemptAccuracyPct =
        nextAttempts.length > 0
          ? nextAttempts[nextAttempts.length - 1].accuracyRate
          : undefined;

      const conductEval = evaluateWorkbookConductAndAlerts({
        totalQuestions: summary.totalQuestions,
        answeredCount: summary.totalAnswered,
        correctCount: summary.totalCorrect,
        unansweredCount: unansweredQuestionIds.length,
        wrongCount: wrongQuestionIds.length,
        status: nextStatus,
        dueAtIso: part.dueAt || part.deadlineAtIso,
        submittedAtIso,
        awayCount,
      });

      // Compute per-question XP strictly decoupled from earnedPoints, accuracyPct, and remediation logic.
      const xpLedgerKey = `diem10_pdf_q_xp_v1_${studentKey}_${part.partId}`;
      const existingLedger: QuestionXpLedger = isTeacherPreview
        ? {}
        : loadQuestionXpLedger(xpLedgerKey);
      const nextLedger: QuestionXpLedger = { ...existingLedger };
      let computedTotalXp = 0;

      if (nextStatus === 'submitted') {
        questionXpInputs.forEach((item) => {
          const prev = existingLedger[item.ledgerKey] || { earnedXp: 0, attempts: 0 };
          const xpRes = computeQuestionXpAward({
            type: item.type,
            xpConfig: item.xpConfig,
            isCorrect: item.isCorrect,
            isPartial: item.isPartial,
            correctStatementsCount: item.correctStatementsCount,
            totalStatementsCount: item.totalStatementsCount,
            attemptNumber: prev.attempts + 1,
            alreadyEarnedXp: prev.earnedXp,
          });
          computedTotalXp += xpRes.xpEarned;
          nextLedger[item.ledgerKey] = {
            earnedXp: xpRes.cumulativeXp,
            attempts: prev.attempts + 1,
          };
          if (nextAnswers[item.recordKey]) {
            nextAnswers[item.recordKey] = {
              ...nextAnswers[item.recordKey],
              xpEarned: xpRes.xpEarned,
            };
          }
        });
      }

      // Strict read-only Teacher Preview: simulate UI only, ZERO DB or localStorage writes
      if (isTeacherPreview) {
        setAnswersMap(nextAnswers);
        setSubmission({
          partId: part.partId,
          teacherId: part.teacherId,
          studentId: 'teacher_preview',
          studentName: 'Xem thử (GV)',
          partTitle: part.title,
          mode: part.mode,
          attemptMode: part.attemptMode,
          status: nextStatus,
          ...(hasStructured
            ? {
                accuracyPct,
                correctCount: summary.totalCorrect,
                answeredCount: summary.totalAnswered,
                totalQuestions: summary.totalQuestions,
                unansweredQuestionIds,
                wrongQuestionIds,
                answers: nextAnswers,
              }
            : {}),
          conductLevel: conductEval.conductLevel,
          conductReasons: conductEval.conductReasons,
          awayCount,
          ...(submittedAtIso ? { submittedAtIso } : {}),
          ...(nextAttempts.length > 0 ? { attempts: nextAttempts } : {}),
          attemptCount: nextAttempts.length,
          ...(typeof firstAttemptAccuracyPct === 'number' ? { firstAttemptAccuracyPct } : {}),
          ...(typeof latestAttemptAccuracyPct === 'number' ? { latestAttemptAccuracyPct } : {}),
        });
        setNotice({
          type: 'success',
          text:
            nextStatus === 'draft'
              ? `[Xem thử GV] Đã thử lưu nháp "${part.title}" (không ghi dữ liệu).`
              : `[Xem thử GV] Đã thử nộp "${part.title}" (Đúng ${summary.totalCorrect}/${summary.totalQuestions} câu${computedTotalXp > 0 ? ` · +${computedTotalXp} XP dự kiến` : ''} · không ghi dữ liệu).`,
        });
        return;
      }

      setSavingStatus(nextStatus);
      setNotice(null);
      try {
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
          ...(hasStructured
            ? {
                score: summary.totalEarnedPoints,
                possiblePoints: summary.totalPossiblePoints,
                accuracyPct,
                correctCount: summary.totalCorrect,
                answeredCount: summary.totalAnswered,
                totalQuestions: summary.totalQuestions,
                unansweredQuestionIds,
                wrongQuestionIds,
                answers: nextAnswers,
              }
            : {}),
          conductLevel: conductEval.conductLevel,
          conductReasons: conductEval.conductReasons,
          awayCount,
          ...(textNote.trim() ? { textNote: textNote.trim() } : {}),
          ...(workImageUrls.length > 0 ? { workImageUrls } : {}),
          ...(typeof submission?.teacherScore === 'number'
            ? { teacherScore: submission.teacherScore }
            : {}),
          ...(submission?.teacherFeedback
            ? { teacherFeedback: submission.teacherFeedback }
            : {}),
          ...(submittedAtIso ? { submittedAtIso } : {}),
          ...(nextAttempts.length > 0 ? { attempts: nextAttempts } : {}),
          attemptCount: nextAttempts.length,
          ...(part.revision ? { partRevision: part.revision } : {}),
          ...(typeof firstAttemptAccuracyPct === 'number' ? { firstAttemptAccuracyPct } : {}),
          ...(typeof latestAttemptAccuracyPct === 'number' ? { latestAttemptAccuracyPct } : {}),
        };

        saveLocalPdfSubmission(studentKey, part.partId, localPayload);

        let savedResult = localPayload;
        if (
          studentUid &&
          !isGuestMode &&
          part.teacherId &&
          part.teacherId !== 'local_json'
        ) {
          savedResult = await saveStudentPdfSubmission({
            studentId: studentUid,
            part,
            studentName,
            studentCode,
            classJoinCode: classJoinCode || activeClassRoster?.joinCode,
            status: nextStatus,
            score: hasStructured ? summary.totalEarnedPoints : undefined,
            possiblePoints: hasStructured ? summary.totalPossiblePoints : undefined,
            accuracyPct,
            correctCount: hasStructured ? summary.totalCorrect : undefined,
            answeredCount: hasStructured ? summary.totalAnswered : undefined,
            totalQuestions: hasStructured ? summary.totalQuestions : undefined,
            unansweredQuestionIds: hasStructured ? unansweredQuestionIds : undefined,
            wrongQuestionIds: hasStructured ? wrongQuestionIds : undefined,
            conductLevel: conductEval.conductLevel,
            conductReasons: conductEval.conductReasons,
            awayCount,
            answers: hasStructured ? nextAnswers : undefined,
            textNote,
            workImageUrls,
            submittedAtIso,
          });
          saveLocalPdfSubmission(studentKey, part.partId, {
            ...savedResult,
            ...(part.revision ? { partRevision: part.revision } : {}),
          });
        }

        setAnswersMap(nextAnswers);
        setSubmission(savedResult);
        onSubmissionSaved?.(savedResult);

        let awardedXp = 0;
        if (nextStatus === 'submitted') {
          saveQuestionXpLedger(xpLedgerKey, nextLedger);
          if (computedTotalXp > 0 && onWorkbookXpAwarded) {
            try {
              const outcome = awardXPAndUpdateStreak({
                studentKey,
                amount: computedTotalXp,
                source: part.mode === 'assessment' ? 'exam' : 'practice',
                state: rewardState,
              });
              awardedXp = outcome.xpAwarded;
              onWorkbookXpAwarded(outcome.state);
            } catch {
              // non-blocking XP
            }
          }
        }

        if (nextStatus === 'submitted' && wrongQuestionIds.length > 0) {
          onWrongQuestionsEnqueued?.(wrongQuestionIds);
        }

        setNotice({
          type: 'success',
          text:
            nextStatus === 'draft'
              ? `Đã lưu bản nháp riêng cho "${part.title}".`
              : part.attemptMode === 'once'
                ? `Đã nộp riêng phần "${part.title}" (Đúng ${summary.totalCorrect}/${summary.totalQuestions} câu · ${accuracyPct ?? 0}%${awardedXp > 0 ? ` · +${awardedXp} XP` : ''}) và khóa chỉnh sửa!`
                : `Đã nộp riêng phần "${part.title}" (Đúng ${summary.totalCorrect}/${summary.totalQuestions} câu${awardedXp > 0 ? ` · +${awardedXp} XP` : ''}) thành công!`,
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
      submission,
      part,
      awayCount,
      isTeacherPreview,
      studentUid,
      studentKey,
      studentName,
      studentCode,
      classJoinCode,
      activeClassRoster?.joinCode,
      isGuestMode,
      onSubmissionSaved,
      onWorkbookXpAwarded,
      onWrongQuestionsEnqueued,
      rewardState,
    ]
  );

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const targetQuestionId = questionPhotoTargetRef.current;
    const targetPin = pinPhotoTargetRef.current;
    questionPhotoTargetRef.current = null;
    pinPhotoTargetRef.current = null;
    if (!file || isLocked) return;

    setUploadingPhoto(true);
    if (targetPin) setUploadingPinId(targetPin.pinId);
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
          questionLabel: targetPin?.questionCode || targetQuestionId || part.partId,
        }),
        mimeType: compressed.mimeType,
        base64: compressed.base64,
      });

      if (targetPin) {
        handleStudentUpdatePin(targetPin, { imageUrl: uploaded.fileUrl });
      } else if (targetQuestionId) {
        updateDraft(targetQuestionId, { imageUrl: uploaded.fileUrl });
      } else {
        setWorkImageUrls((prev) => [...prev, uploaded.fileUrl].slice(0, 20));
      }

      setNotice({
        type: 'success',
        text: 'Đã tải ảnh bài làm lên Google Drive. Bấm "Lưu nháp" hoặc "Nộp bài" để ghi nhận.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể tải ảnh bài làm lên Google Drive.',
      });
    } finally {
      setUploadingPhoto(false);
      setUploadingPinId(null);
    }
  };

  const handleOpenStudentJsonPackage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const pkg = parseInteractiveWorkbookPackageJson(text);
      const nextPart: WorkbookPdfPart = {
        partId: pkg.partId,
        teacherId: boundTeacherId || 'local_json',
        grade: pkg.grade || '12',
        semester: pkg.semester || 'HK2',
        chapter: pkg.chapter || 'Chương 3 · Từ trường',
        title: pkg.title,
        pdfUrl: pkg.pdfMeta.pdfUrl || '',
        totalPages: pkg.pdfMeta.totalPages,
        mode: pkg.mode,
        attemptMode: pkg.attemptMode,
        pins: pkg.pins,
        answerKey: pkg.answerKey,
        pdfMeta: pkg.pdfMeta,
        isPublished: true,
      };
      onPartLoadedFromJson?.(nextPart);
      setNotice({
        type: 'success',
        text: `Đã mở gói bài tập "${pkg.title}" (${pkg.pins.length} câu ghim · ${pkg.pdfMeta.totalPages} trang).`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'File .json gói bài tập không hợp lệ.',
      });
    }
  };

  const handleOpenLocalPdfForJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setOverridePdfDataUrl(dataUrl);
      setNotice({
        type: 'success',
        text: `Đã nạp file PDF đề "${file.name}" vào gói bài tập.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không đọc được file PDF.',
      });
    }
  };

  const handleAskTeacherPin = (pin: WorkbookInteractivePin) => {
    const rec = answersMap[pin.pinId] || answersMap[pin.questionCode];
    const g = gradeInteractivePin(pin, rec, part.answerKey);
    const workImg = rec?.imageUrl || workImageUrls[0];

    setChatState({
      open: true,
      context: {
        examId: part.partId,
        examTitle: part.title,
        subject: 'Vật lí',
        questionId: pin.questionCode,
        questionSnippet: `${pin.questionCode} · Trang ${pin.page}`,
        questionPrompt: `Câu ${pin.questionCode} (Trang ${pin.page}) trong ${part.title}`,
        studentAnswer: g.formattedStudent,
        correctAnswer: g.formattedCorrect,
        ...(workImg ? { workImageUrl: workImg } : {}),
      },
    });
  };

  const handleAskTeacherLinkedQuestion = (q: WorkbookQuestion) => {
    const draft = draftInputs[q.id];
    const rec = answersMap[q.id];
    const stuAns =
      q.type === 'TN'
        ? draft?.selectedOption || rec?.selectedOption || 'Chưa chọn'
        : q.type === 'DS'
          ? (draft?.tfAnswers || rec?.tfAnswers || [])
              .map((v, idx) => `${['a', 'b', 'c', 'd'][idx]}) ${v === true ? 'Đ' : v === false ? 'S' : '?'}`)
              .join(' · ') || 'Chưa chọn'
          : draft?.textAnswer || rec?.textAnswer || 'Chưa nhập';
    const corAns = Array.isArray(q.answerKey)
      ? q.answerKey.map((v, i) => `${['a', 'b', 'c', 'd'][i]}) ${v ? 'Đ' : 'S'}`).join(' · ')
      : String(q.answerKey || '');
    const workImg = draft?.imageUrl || rec?.imageUrl || workImageUrls[0];

    setChatState({
      open: true,
      context: {
        examId: part.partId,
        examTitle: part.title,
        subject: 'Vật lí',
        questionId: q.id,
        questionSnippet: `${q.id} · Tr.${q.page}`,
        questionPrompt: q.prompt.slice(0, 1800),
        ...(q.imageUrl ? { questionImageUrl: q.imageUrl } : {}),
        studentAnswer: stuAns,
        ...(corAns ? { correctAnswer: corAns } : {}),
        ...(workImg ? { workImageUrl: workImg } : {}),
      },
    });
  };

  const liveEvalStats = useMemo(() => computeAnswersAndStats(), [computeAnswersAndStats]);

  const liveSummary = useMemo(() => {
    const { hasStructured, summary, accuracyPct } = liveEvalStats;
    return hasStructured ? { ...summary, accuracyPct } : null;
  }, [liveEvalStats]);

  const conductEvaluation = useMemo(
    () =>
      evaluateWorkbookConductAndAlerts({
        totalQuestions: liveEvalStats.summary.totalQuestions,
        answeredCount: liveEvalStats.summary.totalAnswered,
        correctCount: liveEvalStats.summary.totalCorrect,
        unansweredCount: liveEvalStats.unansweredQuestionIds.length,
        wrongCount: liveEvalStats.wrongQuestionIds.length,
        status: submission?.status || 'in_progress',
        dueAtIso: part.dueAt || part.deadlineAtIso,
        submittedAtIso: submission?.submittedAtIso,
        awayCount,
      }),
    [
      liveEvalStats,
      submission?.status,
      submission?.submittedAtIso,
      part.dueAt,
      part.deadlineAtIso,
      awayCount,
    ]
  );

  useEffect(() => {
    if (conductEvaluation.conductLevel !== 'poor_conduct') {
      setPoorOverlayDismissed(false);
    }
  }, [conductEvaluation.conductLevel]);

  const canGoPrev = safeSpreadIndex > 0;
  const canGoNext = safeSpreadIndex < totalSpreads - 1;
  const handleFlipSpread = useCallback(
    (delta: -1 | 1) => {
      const next = Math.max(0, Math.min(totalSpreads - 1, safeSpreadIndex + delta));
      if (next === safeSpreadIndex) return;
      setFlipDirection(delta > 0 ? 'next' : 'prev');
      setSpreadIndex(next);
    },
    [safeSpreadIndex, totalSpreads]
  );
  const resolvedChatTeacherId =
    (part.teacherId && part.teacherId !== 'local_json' ? part.teacherId : '') ||
    boundTeacherId ||
    activeClassRoster?.teacherId ||
    '';

  // Auto-send 1-time reminder to class teacher on poor_conduct (never in teacher preview or guest mode)
  useEffect(() => {
    if (
      loading ||
      isTeacherPreview ||
      isGuestMode ||
      conductEvaluation.conductLevel !== 'poor_conduct' ||
      !resolvedChatTeacherId
    ) {
      return;
    }
    const alertKey = `diem10_pdf_alert_${studentKey}_${part.partId}`;
    try {
      if (localStorage.getItem(alertKey)) return;
      localStorage.setItem(alertKey, new Date().toISOString());
    } catch {
      return;
    }
    const reasonsText = conductEvaluation.conductReasons.join(' ');
    void sendDirectMessage({
      teacherId: resolvedChatTeacherId,
      studentId: studentUid || studentKey,
      studentUid: studentUid || undefined,
      studentName,
      studentCode,
      className: activeClassRoster?.className || classJoinCode || 'Vở bài tập',
      classJoinCode: classJoinCode || activeClassRoster?.joinCode,
      senderRole: 'student',
      senderName: studentName,
      examId: part.partId,
      examTitle: part.title,
      askReason: 'Cảnh báo ý thức làm bài',
      content: `[Cảnh báo ý thức tự động] Em ${studentName}${studentCode ? ` (${studentCode})` : ''} ở phần "${part.title}": ${reasonsText}`,
    }).catch((err) => {
      console.warn('Auto poor_conduct teacher reminder warning:', err);
    });
  }, [
    loading,
    isTeacherPreview,
    isGuestMode,
    conductEvaluation.conductLevel,
    conductEvaluation.conductReasons,
    resolvedChatTeacherId,
    studentKey,
    studentUid,
    studentName,
    studentCode,
    activeClassRoster?.className,
    activeClassRoster?.joinCode,
    classJoinCode,
    part.partId,
    part.title,
  ]);

  if (loading) {
    return (
      <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] p-12 flex items-center justify-center gap-3 text-sm font-bold text-[#5B4B3A]">
        <Loader2 className="w-5 h-5 animate-spin text-[#19325A]" />
        <span>Đang mở Phần Vở bài tập độc lập...</span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full max-w-full min-w-0 box-border overflow-x-clip space-y-4 pb-20 sm:pb-4 ${
        isTet ? 'tet-workbook-desk rounded-3xl p-2 sm:p-3.5' : ''
      }`}
    >
      {isTet && !isTeacherPreview && (
        <TetWorkbookLanternsOverlay
          leftPoem="Khai bút đầu xuân"
          rightPoem="Học vui đón Tết"
        />
      )}

      {/* Calm, non-flashing full-screen red overlay for poor_conduct */}
      {!isTeacherPreview &&
        conductEvaluation.conductLevel === 'poor_conduct' &&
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
                    {conductEvaluation.warningTitle}
                  </h3>
                </div>
              </div>

              <ul className="space-y-1.5 text-sm font-semibold text-rose-900 bg-rose-50 border border-rose-200 rounded-2xl p-3.5">
                {conductEvaluation.conductReasons.map((reason, idx) => (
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

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handlePhotoSelected(e)}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => void handleOpenStudentJsonPackage(e)}
      />
      <input
        ref={localPdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => void handleOpenLocalPdfForJson(e)}
      />

      {isTeacherPreview && (
        <div className="rounded-xl bg-amber-100 border border-amber-300 px-3.5 py-2 text-xs font-extrabold text-amber-950 flex items-center justify-between gap-2">
          <span>
            Chế độ Xem thử góc nhìn Học sinh (Chỉ đọc · Mọi thao tác làm thử không ghi vào cơ sở dữ liệu).
          </span>
        </div>
      )}

      {/* Part Header Bar (Tết or Default, clean flex-wrap gap-2 min-w-0, no right overflow) */}
      <div
        className={`rounded-2xl px-4 py-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 overflow-x-clip ${
          isTet
            ? 'tet-workbook-header text-[#FFF9E8]'
            : 'bg-[#FFFDF7]/95 border border-[#C7D7F5]'
        }`}
      >
        <div className="space-y-1 min-w-0 flex-1">
          <div
            className={`flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide min-w-0 ${
              isTet ? 'text-[#FDE68A]' : 'text-indigo-700'
            }`}
          >
            <button
              type="button"
              onClick={onBackToWorkbookBank}
              className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg normal-case cursor-pointer whitespace-nowrap shrink-0 ${
                isTet
                  ? 'bg-[#FFF7DF]/15 hover:bg-[#FFF7DF]/25 text-[#FFF9E8] border border-[#F5C560]/40'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Về Vở 491 câu</span>
            </button>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="truncate min-w-0">
              Lớp {part.grade} · {part.semester} · {part.chapter}
            </span>
          </div>
          <h2
            className={`text-base sm:text-lg font-extrabold leading-snug break-words ${
              isTet ? 'text-[#FFFDF5]' : 'text-[#162B4D]'
            }`}
          >
            {part.title}
          </h2>
          <div
            className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold ${
              isTet ? 'text-[#FDECB8]' : 'text-[#5B4B3A]'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              {part.mode === 'assessment' ? (
                <ShieldCheck className={`w-3.5 h-3.5 ${isTet ? 'text-[#FCA5A5]' : 'text-rose-700'}`} />
              ) : (
                <BookOpen className={`w-3.5 h-3.5 ${isTet ? 'text-[#FCD34D]' : 'text-[#1D4ED8]'}`} />
              )}
              <span>{part.mode === 'assessment' ? 'Kiểm tra' : 'Luyện tập'}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              {part.attemptMode === 'once' && <Lock className="w-3 h-3" />}
              <span>{part.attemptMode === 'once' ? '1 lượt nộp khóa' : 'Làm nhiều lần'}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                submission?.status === 'submitted'
                  ? isTet
                    ? 'text-emerald-300 font-extrabold'
                    : 'text-emerald-700 font-extrabold'
                  : submission?.status === 'draft'
                    ? isTet
                      ? 'text-amber-200 font-extrabold'
                      : 'text-amber-700 font-extrabold'
                    : ''
              }
            >
              {submission?.status === 'submitted'
                ? 'Đã nộp phần này'
                : submission?.status === 'draft'
                  ? 'Đang lưu nháp'
                  : 'Chưa nộp'}
            </span>
            {(part.dueAt || part.deadlineAtIso) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Hạn: {new Date(part.dueAt || part.deadlineAtIso || '').toLocaleString('vi-VN')}
                </span>
              </>
            )}
          </div>
          {part.note && (
            <p className={`text-xs italic ${isTet ? 'text-[#FEF3C7]/90' : 'text-[#5B4B3A]'}`}>
              {part.note}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 min-w-0">
          {!isTeacherPreview && <SaveToTetThemeButton compact />}

          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
              isTet
                ? 'border-[#EBB852]/55 bg-[#FFF8E2]/95 hover:bg-white text-[#6B120C]'
                : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900'
            }`}
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Mở gói (.json)</span>
          </button>

          {!pdfHandle && !hasExtractedDocx && (
            <button
              type="button"
              onClick={() => localPdfInputRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>Chọn PDF đề</span>
            </button>
          )}

          {!isLocked && (
            <button
              type="button"
              disabled={savingStatus !== null}
              onClick={() => void handleSavePart('draft')}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4C4A6] bg-white hover:bg-[#FAF3E4] text-[#4A2611] text-xs font-extrabold cursor-pointer disabled:opacity-50"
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
            className={`hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer disabled:opacity-55 ${
              isTet
                ? 'bg-gradient-to-r from-[#FDE68A] to-[#F59E0B] text-[#5C0D09] border border-[#FFFBEB]'
                : 'bg-indigo-700 hover:bg-indigo-800 text-white'
            }`}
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
                ? 'Đã nộp & Khóa (1/1)'
                : submission?.status === 'submitted'
                  ? 'Cập nhật bài nộp'
                  : 'Nộp riêng phần này'}
            </span>
          </button>
        </div>
      </div>

      {/* 3-Tier Conduct Feedback Banner (Tốt praise OR Chậm/yếu reminder) */}
      {!isTeacherPreview &&
        !conductBannerDismissed &&
        conductEvaluation.conductLevel === 'good' && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50/95 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-950 shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>{conductEvaluation.praiseTitle}:</strong> {conductEvaluation.praiseMessage}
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
        !conductBannerDismissed &&
        conductEvaluation.conductLevel === 'slow_weak' && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-950 shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>{conductEvaluation.warningTitle}:</strong> {conductEvaluation.warningMessage}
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

      {/* Teacher Qualitative Feedback Card (NO numeric score displayed to student) */}
      {(typeof submission?.teacherScore === 'number' || submission?.teacherFeedback) && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Nhận xét của giáo viên cho phần này</span>
            </div>
            <div className="text-sm text-emerald-950">
              {submission.teacherFeedback || 'Giáo viên đã kiểm tra và xác nhận phần bài nộp này.'}
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl bg-white border border-emerald-300 text-xs font-black text-emerald-900">
            GV đã đối chiếu
          </span>
        </div>
      )}

      {/* Live Đúng/Sai & XP Summary Bar (NO numeric point scores) */}
      {liveSummary && (
        <div className="rounded-2xl bg-[#FFFDF7] border border-[#DFCFAF] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#19325A]">
            <span>
              Tiến độ phần này: {liveSummary.totalAnswered}/{liveSummary.totalQuestions} câu
            </span>
            {isTet && <TetWorkbookLuckyEnvelopeBadge xpText="+10 XP/câu" />}
          </div>
          {canRevealCorrectness && (
            <div className="flex flex-wrap items-center gap-3 text-sm font-extrabold text-[#162B4D] tabular-nums">
              <span>
                Đúng/Sai:{' '}
                <strong className="text-emerald-700">
                  Đúng {liveSummary.totalCorrect}/{liveSummary.totalQuestions} câu ({liveSummary.accuracyPct ?? 0}%)
                </strong>
              </span>
            </div>
          )}
        </div>
      )}

      {/* ============ 2-PAGE SPIRAL NOTEBOOK SPREAD (spreadIndex: odd left / even right) ============ */}
      <div
        className={`book-spread-stage relative w-full max-w-full min-w-0 box-border overflow-hidden p-2 sm:p-3 lg:p-3.5 ${
          isTet
            ? 'tet-workbook-bezel rounded-[22px]'
            : 'rounded-[22px] bg-[#19325A] shadow-[0_24px_56px_-18px_rgba(32,20,8,0.55)] border-2 border-[#C7A14A]/55'
        }`}
      >
        <div
          key={`pdf-spread-${safeSpreadIndex}`}
          className={`w-full max-w-full min-w-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_30px_minmax(0,1fr)] items-stretch rounded-[14px] overflow-hidden border ${
            flipDirection === 'next'
              ? 'book-flip-next'
              : flipDirection === 'prev'
                ? 'book-flip-prev'
                : ''
          } ${
            isTet ? 'border-[#E6C987] bg-[#FDF6E2]' : 'border-[#C7B390] bg-[#FAF3E4]'
          }`}
        >
          {/* LEFT NOTEBOOK PAGE (ALWAYS ODD: 1, 3, 5...) */}
          <section
            className={`flex flex-col justify-start min-w-0 ${
              isTet ? 'tet-workbook-page' : 'bg-[#FFFDF7]'
            }`}
          >
            {isTet ? (
              <TetWorkbookPageHeader
                leftText={`Vật Lí ${part.grade} · ${part.semester}`}
                rightText={`Trang ${leftPage}/${totalPages}`}
              />
            ) : (
              <div className="px-4 py-2 border-b border-[#D8CBB2] bg-[#FAF3E4]/65 flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold text-[#6B5439]">
                <span className="truncate uppercase">Vật Lí {part.grade} · {part.semester}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="tabular-nums">Trang {leftPage}/{totalPages}</span>
                  {(part.pdfUrl || part.pdfMeta?.pdfUrl) && !String(part.pdfUrl).startsWith('docx://') && (
                    <a
                      href={part.pdfUrl || part.pdfMeta?.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EEF2F9] hover:bg-[#DCE7F8] text-[#1D4ED8] text-[10px] font-bold"
                    >
                      <span>Mở PDF</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="p-3 sm:p-4 space-y-3 flex-1">
              {loadingPdf && (
                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Đang dựng PDF...
                </div>
              )}

              {useBalancedCardSpread && leftPage === 1 && part.knowledgeSummary?.trim() && (
                <div className="rounded-xl border border-amber-300 bg-gradient-to-r from-amber-50 to-[#FFFDF7] px-3.5 py-2.5 text-xs font-bold text-[#4A2611] leading-relaxed whitespace-pre-line">
                  <MathText text={part.knowledgeSummary} />
                </div>
              )}

              {useBalancedCardSpread && leftBalancedQuestions.length > 0 ? (
                <div className="space-y-3">
                  {leftBalancedQuestions.map((q, idx) =>
                    q.isNoteBlock ? (
                      <div
                        key={q.id}
                        className="rounded-xl border border-dashed border-amber-400 bg-amber-50/75 px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-[#4A2611] leading-relaxed whitespace-pre-line"
                      >
                        <div className="text-[10px] font-black uppercase tracking-wide text-amber-800 mb-1">
                          Ghi chú / Dẫn đề
                        </div>
                        <MathText text={q.prompt} />
                      </div>
                    ) : (
                      <WorkbookQuestionCard
                        key={q.originId || `${q.id}_${idx}`}
                        question={q}
                        questionImagesMap={part.questionImagesMap}
                        displayIndex={(leftPage - 1) * QUESTIONS_PER_PAGE + idx + 1}
                        totalScopedCount={balancedQuestions.length}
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
                        onJumpToPdfPage={(p) => setPairStartPage(p)}
                        onUpdateDraft={updateDraft}
                        onSaveSingle={() => void handleSavePart('draft')}
                        onTriggerPhotoUpload={(item) => {
                          if (isLocked) return;
                          questionPhotoTargetRef.current = item.id;
                          pinPhotoTargetRef.current = null;
                          fileInputRef.current?.click();
                        }}
                        onZoomImage={(url) => setZoomMedia({ src: url, title: `Hình minh họa ${q.id}` })}
                        onAskTeacher={handleAskTeacherLinkedQuestion}
                        hideScore
                        hideSingleGradeButton={hideSingleGradeButton}
                      />
                    )
                  )}
                </div>
              ) : pdfHandle || hasInteractivePins || hasExtractedDocx ? (
                <InteractivePdfPageCanvas
                  pageNumber={leftPage}
                  totalPages={totalPages}
                  pdfHandle={pdfHandle}
                  fallbackPdfUrl={embedUrl}
                  pins={pins}
                  role={isPreviewEditable && onUpdateDraftQuestion ? 'teacher' : 'student'}
                  showInlineQuestionEditor={Boolean(isPreviewEditable && onUpdateDraftQuestion)}
                  onUpdateExtractedQuestion={isPreviewEditable ? onUpdateDraftQuestion : undefined}
                  studentAnswers={answersMap}
                  partAnswerKey={part.answerKey}
                  isLocked={isLocked}
                  showComparison={canRevealCorrectness && (submission?.status === 'submitted' || part.mode === 'practice')}
                  uploadingPinId={uploadingPinId}
                  extractedQuestions={part.extractedQuestions}
                  questionImagesMap={part.questionImagesMap}
                  knowledgeSummary={part.knowledgeSummary}
                  isTetTheme={isTet}
                  hidePageLabel
                  onStudentUpdatePin={handleStudentUpdatePin}
                  onTriggerWorkPhoto={(pin) => {
                    pinPhotoTargetRef.current = pin;
                    fileInputRef.current?.click();
                  }}
                  onAskTeacher={handleAskTeacherPin}
                  onZoomPageImage={(src, lbl) => setZoomMedia({ src, title: lbl })}
                />
              ) : (
                <div className="rounded-xl border border-[#C7B89E] bg-white overflow-hidden shadow-xs">
                  <iframe
                    key={`${embedUrl}-${leftPage}`}
                    src={embedUrl}
                    title={part.title}
                    className="w-full h-[460px] sm:h-[580px] bg-white"
                  />
                </div>
              )}
            </div>
          </section>

          {/* CENTER SPIRAL WIRE SPINE (hidden on mobile < 1024px) */}
          {isTet ? (
            <TetWorkbookSpine />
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

          {/* RIGHT NOTEBOOK PAGE (ALWAYS EVEN: 2, 4, 6...) */}
          <section
            className={`flex flex-col justify-start min-w-0 border-t lg:border-t-0 border-[#D8CBB2] ${
              isTet ? 'tet-workbook-page' : 'bg-[#FFFDF7]'
            }`}
          >
            {isTet ? (
              <TetWorkbookPageHeader
                leftText={part.chapter || 'Vở bài tập Vật lí'}
                rightText={
                  rightPage <= totalPages ? `Trang ${rightPage}/${totalPages}` : 'Bài làm & Nộp bài'
                }
              />
            ) : (
              <div className="px-4 py-2 border-b border-[#D8CBB2] bg-[#FAF3E4]/65 flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#6B5439]">
                <span className="truncate uppercase">{part.chapter || 'Vở bài tập Vật lí'}</span>
                <span className="tabular-nums shrink-0">
                  {rightPage <= totalPages ? `Trang ${rightPage}/${totalPages}` : 'Bài làm & Nộp bài'}
                </span>
              </div>
            )}

            <div className="p-3 sm:p-4 space-y-3 flex-1">
              {useBalancedCardSpread ? (
                rightBalancedQuestions.length > 0 ? (
                  <div className="space-y-3">
                    {rightBalancedQuestions.map((q, idx) =>
                      q.isNoteBlock ? (
                        <div
                          key={q.id}
                          className="rounded-xl border border-dashed border-amber-400 bg-amber-50/75 px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-[#4A2611] leading-relaxed whitespace-pre-line"
                        >
                          <div className="text-[10px] font-black uppercase tracking-wide text-amber-800 mb-1">
                            Ghi chú / Dẫn đề
                          </div>
                          <MathText text={q.prompt} />
                        </div>
                      ) : (
                        <WorkbookQuestionCard
                          key={q.originId || `${q.id}_${idx}`}
                          question={q}
                          questionImagesMap={part.questionImagesMap}
                          displayIndex={(rightPage - 1) * QUESTIONS_PER_PAGE + idx + 1}
                          totalScopedCount={balancedQuestions.length}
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
                          onJumpToPdfPage={(p) => setPairStartPage(p)}
                          onUpdateDraft={updateDraft}
                          onSaveSingle={() => void handleSavePart('draft')}
                          onTriggerPhotoUpload={(item) => {
                            if (isLocked) return;
                            questionPhotoTargetRef.current = item.id;
                            pinPhotoTargetRef.current = null;
                            fileInputRef.current?.click();
                          }}
                          onZoomImage={(url) => setZoomMedia({ src: url, title: `Hình minh họa ${q.id}` })}
                          onAskTeacher={handleAskTeacherLinkedQuestion}
                          hideScore
                          hideSingleGradeButton={hideSingleGradeButton}
                        />
                      )
                    )}
                  </div>
                ) : null
              ) : (hasInteractivePins || hasExtractedDocx) && rightPage <= totalPages ? (
                <InteractivePdfPageCanvas
                  pageNumber={rightPage}
                  totalPages={totalPages}
                  pdfHandle={pdfHandle}
                  fallbackPdfUrl={embedUrl}
                  pins={pins}
                  role={isPreviewEditable && onUpdateDraftQuestion ? 'teacher' : 'student'}
                  showInlineQuestionEditor={Boolean(isPreviewEditable && onUpdateDraftQuestion)}
                  onUpdateExtractedQuestion={isPreviewEditable ? onUpdateDraftQuestion : undefined}
                  studentAnswers={answersMap}
                  partAnswerKey={part.answerKey}
                  isLocked={isLocked}
                  showComparison={canRevealCorrectness && (submission?.status === 'submitted' || part.mode === 'practice')}
                  uploadingPinId={uploadingPinId}
                  extractedQuestions={part.extractedQuestions}
                  questionImagesMap={part.questionImagesMap}
                  knowledgeSummary={part.knowledgeSummary}
                  isTetTheme={isTet}
                  hidePageLabel
                  onStudentUpdatePin={handleStudentUpdatePin}
                  onTriggerWorkPhoto={(pin) => {
                    pinPhotoTargetRef.current = pin;
                    fileInputRef.current?.click();
                  }}
                  onAskTeacher={handleAskTeacherPin}
                  onZoomPageImage={(src, lbl) => setZoomMedia({ src, title: lbl })}
                />
              ) : null}

            {/* Essay Photo Upload & Quick Answer Box (always available for standalone PDF work) */}
            <div className="rounded-2xl bg-white border border-[#DFCFAF] p-4 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#162B4D]">
                    Ảnh bài làm tự luận &amp; Ghi chú riêng phần này
                  </h3>
                  <p className="text-xs text-[#5B4B3A]">
                    Lưu tách biệt cho phần &ldquo;{part.title}&rdquo;.
                  </p>
                </div>
                {!isLocked && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => {
                      questionPhotoTargetRef.current = null;
                      pinPhotoTargetRef.current = null;
                      fileInputRef.current?.click();
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-55 text-white text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    {uploadingPhoto && !uploadingPinId ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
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
                      className="relative rounded-xl border border-[#DFCFAF] bg-[#FFFDF7] p-1.5 space-y-1.5"
                    >
                      {isRemoteHttpUrl(url) && (
                        <button
                          type="button"
                          onClick={() => setZoomMedia({ src: url, title: `Ảnh bài làm #${idx + 1}` })}
                          className="w-full h-24 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <img
                            src={url}
                            alt={`Bài làm #${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )}
                      <div className="flex items-center justify-between text-[11px] font-bold px-1">
                        <button
                          type="button"
                          onClick={() => setZoomMedia({ src: url, title: `Ảnh bài làm #${idx + 1}` })}
                          className="inline-flex items-center gap-1 text-indigo-700 hover:underline truncate cursor-pointer"
                        >
                          <ZoomIn className="w-3 h-3 shrink-0" />
                          <span>Phóng to #{idx + 1}</span>
                        </button>
                        {!isLocked && (
                          <button
                            type="button"
                            onClick={() =>
                              setWorkImageUrls((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Xóa ảnh"
                            className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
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
                  rows={3}
                  disabled={isLocked}
                  value={textNote}
                  onChange={(e) => setTextNote(e.target.value)}
                  placeholder="VD: Câu 1A, 2C, 3B... Hoặc ghi chú câu em cần hỏi."
                  className="w-full px-3 py-2 rounded-xl border border-[#D6C7AC] bg-white disabled:bg-slate-50 text-sm text-[#162B4D]"
                />
              </div>
            </div>

            {/* Optional Linked 491-Question Bank Cards (only when NOT already split across spread) */}
            {!useBalancedCardSpread && linkedQuestions.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wide text-[#19325A]">
                  Câu hỏi đối chiếu kho 491 câu ({linkedQuestions.length} câu)
                </div>
                {linkedQuestions.map((q, idx) => (
                  <WorkbookQuestionCard
                    key={q.originId || `${q.id}_${idx}`}
                    question={q}
                    questionImagesMap={part.questionImagesMap}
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
                    onJumpToPdfPage={(p) =>
                      setPairStartPage(
                        Math.min(totalPages, Math.max(1, p % 2 === 0 ? p - 1 : p))
                      )
                    }
                    onUpdateDraft={updateDraft}
                    onSaveSingle={() => void handleSavePart('draft')}
                    onTriggerPhotoUpload={(item) => {
                      if (isLocked) return;
                      questionPhotoTargetRef.current = item.id;
                      pinPhotoTargetRef.current = null;
                      fileInputRef.current?.click();
                    }}
                    onZoomImage={(url) => setZoomMedia({ src: url, title: `Hình minh họa ${q.id}` })}
                    onAskTeacher={handleAskTeacherLinkedQuestion}
                    hideScore
                    hideSingleGradeButton={hideSingleGradeButton}
                  />
                ))}
              </div>
            )}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Sticky Navigation + Submit Bar (Lật trước / Lật sau + Nộp bài) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 sm:static bg-[#FFFDF7]/95 backdrop-blur-md sm:bg-transparent border-t border-[#DFCFAF] sm:border-0 px-3 py-2 sm:p-0">
        <div className="max-w-5xl mx-auto sm:rounded-full sm:bg-[#FFFDF7]/95 sm:border sm:border-[#DFCFAF] sm:shadow-md sm:px-4 sm:py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={() => handleFlipSpread(-1)}
              aria-label="Lật trước"
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1 px-3 sm:px-4 py-1.5 rounded-full border border-[#DFCFAF] bg-[#FAF3E4] hover:bg-[#EFE1C6] disabled:opacity-45 text-xs font-extrabold text-[#4A2611] cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Lật trước</span>
            </button>

            <span className="px-2 sm:px-3 py-1 text-xs font-black text-[#19325A] tabular-nums whitespace-nowrap">
              Tr. {leftPage}
              {rightPage <= totalPages ? `–${rightPage}` : ''}/{totalPages}
            </span>

            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => handleFlipSpread(1)}
              aria-label="Lật sau"
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1 px-3 sm:px-4 py-1.5 rounded-full border border-[#DFCFAF] bg-[#FAF3E4] hover:bg-[#EFE1C6] disabled:opacity-45 text-xs font-extrabold text-[#4A2611] cursor-pointer transition-colors"
            >
              <span>Lật sau</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {pins.length > 0 && (
              <button
                type="button"
                onClick={() => handleAskTeacherPin(pins[0])}
                className="hidden sm:inline-flex min-h-[38px] items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Hỏi GV</span>
              </button>
            )}
            <button
              type="button"
              disabled={isLocked || savingStatus !== null}
              onClick={() => void handleSavePart('submitted')}
              className={`min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full disabled:opacity-55 text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer whitespace-nowrap ${
                isTet
                  ? 'bg-gradient-to-r from-[#C8251C] to-[#9A1812] text-[#FFFDF5] border border-[#EAB851]'
                  : 'bg-indigo-700 hover:bg-indigo-800 text-white'
              }`}
            >
              {savingStatus === 'submitted' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isLocked ? (
                <Lock className="w-4 h-4" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{isLocked ? 'Đã nộp (1/1)' : 'Nộp bài'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pinch-to-Zoom Modal */}
      <ZoomableMediaModal
        src={zoomMedia?.src || null}
        title={zoomMedia?.title}
        onClose={() => setZoomMedia(null)}
      />

      {/* Ask Teacher / AI Tutor Drawer */}
      {chatState.open && (
        <StudentChatDrawerModal
          mode="modal"
          initialTab="teacher"
          teacherId={resolvedChatTeacherId}
          studentId={studentUid || studentKey}
          studentUid={studentUid || undefined}
          studentName={studentName}
          studentCode={studentCode}
          className={activeClassRoster?.className || 'Vở bài tập'}
          classJoinCode={classJoinCode || activeClassRoster?.joinCode}
          context={chatState.context}
          onClose={() => setChatState({ open: false })}
        />
      )}
    </div>
  );
}
