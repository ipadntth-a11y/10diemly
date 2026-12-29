import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart2,
  BookOpen,
  BookOpenCheck,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Eye,
  EyeOff,
  Film,
  Flag,
  Flame,
  FlaskConical,
  Gamepad2,
  Gift,
  HelpCircle,
  Home,
  KeyRound,
  Layers,
  LayoutGrid,
  Lightbulb,
  Loader2,
  Lock,
  LogOut,
  Maximize2,
  MessageSquare,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  Christmas3DGiftBox,
  Christmas3DNavIcon,
  ChristmasPineGarlandCorner,
  ChristmasSantaHatOverlay,
} from './Christmas3DIcons';
import { TetBlossomBloomOverlay } from './TetBlossomBloomOverlay';
import { TetNameFrameBanner } from './TetNameFrameAssets';
import { StudentAvatarBuilderModal, type AvatarConfig } from './StudentAvatarBuilderModal';
import { StudentAvatarSvg } from './StudentAvatarSvg';
import { ExamFeedbackCard } from './ExamFeedbackCard';
import {
  StudentChatDrawerModal,
  type StudentChatContext,
} from './StudentChatDrawerModal';
import {
  buildDirectThreadId,
  buildStudentStableKey,
  subscribeThreadMessages,
} from '../services/feedbackChatService';
import { sanitizeAvatarConfig, toFirestoreAvatarPayload } from '../utils/studentAvatar';
import { PracticeEssaySmartPanel } from './PracticeEssaySmartPanel';
import { signOut, type User } from 'firebase/auth';
import { auth } from '../firebase';
import { PHYSICS_12_QUESTIONS } from '../data/seedData';
import {
  bindGoogleStudentToClass,
  extractFriendlyFirestoreError,
  getUserProfile,
  listOpenClassRosters,
  listPublishedExams,
  lookupClassRosterByJoinCode,
  lookupClassRosterForStudent,
  lookupStudentByCode,
  normalizeJoinCode,
  normalizeStudentCode,
  resolveGoogleStudentClassMatch,
  saveFirstTimeStudentPinInRoster,
  saveStudentAvatarConfigToProfile,
  saveStudentGamificationToProfile,
  submitStudentExam,
  syncStudentActivityToRoster,
  updateSubmissionGrading,
} from '../services/firestoreService';
import {
  buildDriveBatchName,
  buildEssayDriveFileName,
  isRemoteHttpUrl,
  uploadEssayPhotoToDrive,
} from '../services/driveUploadService';
import {
  generateRemedialPracticeWithAi,
  generateSolveHintWithAi,
  generateStudentReviewWithAi,
  gradeEssayWithAi,
  type SolveHintOutput,
} from '../services/geminiService';
import {
  fetchActiveReferenceMaterialsForTeacher,
  selectRelevantReferenceContext,
} from '../services/referenceBankService';
import {
  attachAiReviewToLocalJournalEntry,
  buildStudentJournalEntry,
  listSubmissionsForSignedInStudent,
  loadLocalJournalEntriesForStudent,
  loadLocalSubmissionsForStudent,
  loadStudentLearningHistory,
  loadStudentSubmissionsHistory,
  resolveStudentKey,
  upsertLocalJournalEntry,
  upsertLocalStudentSubmission,
} from '../services/studentJournalService';
import type {
  ClassRoster,
  ClassRosterEntry,
  Classroom,
  Exam,
  ExamQuestion,
  ReferenceMaterial,
  StudentAnswer,
  StudentJournalEntry,
  Submission,
  WorkbookDeepLinkParams,
} from '../types';
import { getSubmissionScore10 } from '../utils/classStats';
import {
  doStudentNamesMatch,
  findMatchingEntryInRoster,
  isStrictFullNameMatch,
  normalizeFullNameKey,
  normalizeStudentNameTokenKey,
} from '../utils/googleStudentMatch';
import {
  getEssayPairInfo,
  getVisibleQuestionGroup,
  resolveEssayImageForAnswer,
  stripGradedEssayImages,
} from '../utils/essayPair';
import {
  analyzeTopicAndCognitiveBreakdown,
  buildStudyRecommendations,
  buildSupportiveFeedbackBanner,
  COGNITIVE_LEVEL_LABELS,
  diagnoseQuestionMistake,
  getQuestionGradingStatus,
  gradeExamFromDraft,
  isStudentAnswerProvided,
  summarizeExamResultStats,
} from '../utils/examScoring';
import { formatDurationMMSS, formatScore } from '../utils/formatters';
import { buildGuestLocalStudentUid, type GuestProfile } from '../utils/guestMode';
import { compressExamPhoto, compressPhotoForDrive } from '../utils/imageUtils';
import {
  containsLatexFormula,
  MathText,
} from './MathText';
import {
  RemedialPracticePanel,
  type RemedialPracticeData,
} from './RemedialPracticePanel';
import { RetryWrongQuestionsPanel } from './RetryWrongQuestionsPanel';
import { PhysicsLabView } from './PhysicsLabView';
import { PhysicsLifeView } from './PhysicsLifeView';
import { ClassLeaderboardView } from './ClassLeaderboardView';
import { StudentExploreHome } from './StudentExploreHome';
import { StudentGuideAndPrivacyView } from './StudentGuideAndPrivacyView';
import {
  PRACTICE_GAME_MODE_CARDS,
  StudentPracticeView,
} from './StudentPracticeView';
import {
  PracticeGameModeRunner,
  type PracticeGameFinishSummary,
  type PracticeGameModeId,
} from './PracticeGameModeRunner';
import {
  ensureEssayGameVariants,
  type EssayGameVariant,
} from '../utils/practiceEssaySmart';
import { StudentProgressView } from './StudentProgressView';
import { StudentSubmissionLookupView } from './StudentSubmissionLookupView';
import { StudentWorkbookView } from './StudentWorkbookView';
import { TheoryReviewView } from './TheoryReviewView';
import { WrongQuestionNotebookView } from './WrongQuestionNotebookView';
import {
  computeTopicStatsFromSubmissions,
  extractWrongQuestionsFromSubmissions,
} from '../utils/physicsTopics';
import {
  isValidFourDigitPin,
  normalizeFourDigitPin,
} from '../utils/studentPin';
import {
  formatGradeLabel,
  GRADE_LEVEL_OPTIONS,
  inferClassGrade,
  inferExamGrade,
  inferRosterGrade,
  isExamAssignedToClass,
  isExamRestrictedToClasses,
  normalizeGradeKey,
  resolveAssignedClassLabels,
  type GradeKey,
} from '../utils/examAssignment';
import {
  computeDailyStreakSummary,
  DAILY_STREAK_UPDATED_EVENT,
  getVietnamDateStr,
  loadActiveStreakDates,
  resolveActiveStreakDisplay,
} from '../utils/dailyStreak';
import {
  computeStudentWeeklyKpi,
  getCurrentWeekWindow,
  normalizeAttendanceBonusScore,
  normalizeClassWeeklyTarget,
  syncAndReadWeeklyBonusXp,
  toLocalIsoDateStr,
} from '../utils/weeklyKpi';
import {
  prepareExamSessionForStudent,
  remapAnswersToCanonicalIndices,
} from '../utils/examDelivery';
import {
  getExamAvailabilityStatus,
  PRACTICE_MODE_BANNER_TEXT,
  PRACTICE_XP_DAILY_CAP,
  PRACTICE_XP_PER_ATTEMPT_CAP,
} from '../utils/examMode';
import { countClaimableQuests } from '../utils/systemQuests';
import { SystemQuestsView } from './SystemQuestsView';
import { MysteryBoxModal } from './MysteryBoxModal';
import {
  calculateEntryXp,
  computeCertificateBadges,
  computeGradeKnowledgeProgress,
  computeStudentProgression,
  CONQUERED_QUESTIONS_UPDATED_EVENT,
  getPriorBestScoreForExam,
  getRankForXp,
  LAB_UPDATED_EVENT,
  loadCompletedWorksheetIds,
  loadConqueredQuestionKeys,
  loadMasteredFormIds,
  loadSolvedLabIds,
  recalculateStudentTrueXp,
  recordConqueredQuestions,
  saveCompletedWorksheetIds,
  THEORY_UPDATED_EVENT,
} from '../utils/studentGamification';
import {
  applyTeacherXpRebaselineToClientState,
  awardPracticeXP,
  awardXPAndUpdateStreak,
  claimSystemQuestReward,
  consumeDoubleXpCardForSubmission,
  equipStudentNameFrame,
  evaluateRewardMilestones,
  getNameFrameMeta,
  loadStudentRewardState,
  mergeCloudRewardState,
  MYSTERY_REWARDS_UPDATED_EVENT,
  openPendingMysteryBox,
  pinStudentDisplayShowcase,
  recordQuestAction,
  saveStudentAvatarPreference,
  saveStudentRewardState,
  toggleDoubleXpArmed,
  type AwardPracticeXpResult,
  type PendingMysteryBox,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  loadStudentPrivacySettings,
  maskStudentCode,
  maskStudentDisplayName,
  PRIVACY_UPDATED_EVENT,
  type StudentPrivacySettings,
} from '../utils/studentPrivacy';

import type { PhysicsGradeId } from '../data/physicsTheoryCurriculum';

interface StudentExamViewProps {
  user: User | null;
  initialExamCode?: string;
  initialStudentCode?: string;
  initialClassCode?: string;
  initialStudentPage?:
    | 'home'
    | 'quests'
    | 'practice'
    | 'workbook'
    | 'exam'
    | 'wrong_bank'
    | 'theory'
    | 'lab'
    | 'progress'
    | 'leaderboard'
    | 'guide';
  initialTheoryGrade?: PhysicsGradeId;
  initialWorkbookDeepLink?: WorkbookDeepLinkParams | null;
  onClearWorkbookDeepLink?: () => void;
  teacherExams?: Exam[];
  teacherClasses?: Classroom[];
  teacherReferenceMaterials?: ReferenceMaterial[];
  isTeacherPreview?: boolean;
  isGuestMode?: boolean;
  guestProfile?: GuestProfile | null;
  onActiveTeacherIdChange?: (teacherId: string | null) => void;
  onExit: () => void;
  onSignInRequest: () => Promise<void>;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const TF_LETTERS = ['a', 'b', 'c', 'd'];

function buildFallbackSampleExam(): Exam {
  return {
    id: 'sample_vl12',
    teacherId: 'sample_teacher',
    title: 'Đề ôn số 1 — Vật lí 12 (HK1)',
    subject: 'Vật lí',
    examCode: 'VL12HK1',
    durationMinutes: 50,
    isPublished: true,
    questionCount: PHYSICS_12_QUESTIONS.length,
    questions: PHYSICS_12_QUESTIONS,
  };
}

const PENDING_SUBMISSION_STORAGE_KEY = 'diem10_pending_submission_v1';

interface PendingSubmissionBackup {
  submissionId: string;
  exam: Exam;
  studentUid: string;
  studentCode?: string;
  classJoinCode?: string;
  studentName: string;
  className: string;
  durationSeconds: number;
  violationCount: number;
  canonicalAnswers: StudentAnswer[];
  displayAnswers: StudentAnswer[];
  aiImageSnapshot: Record<string, { base64: string; mimeType: string }>;
  storageImageSnapshot: Record<string, string | string[]>;
  textAnswerSnapshot: Record<string, string>;
  reason?: string;
  needsPostSubmitPinBanner?: boolean;
  errorMessage: string;
  savedAtIso: string;
}

function loadPendingSubmissionFromLocalStorage(): PendingSubmissionBackup | null {
  try {
    const raw = window.localStorage.getItem(PENDING_SUBMISSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingSubmissionBackup;
    if (!parsed || !parsed.submissionId || !parsed.exam?.id || !Array.isArray(parsed.canonicalAnswers)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function savePendingSubmissionToLocalStorage(backup: PendingSubmissionBackup): void {
  try {
    window.localStorage.setItem(PENDING_SUBMISSION_STORAGE_KEY, JSON.stringify(backup));
  } catch {
    // If localStorage quota is tight because of base64 photos, store a compact text-preserved backup
    try {
      const compactBackup: PendingSubmissionBackup = {
        ...backup,
        aiImageSnapshot: {},
        storageImageSnapshot: {},
        canonicalAnswers: backup.canonicalAnswers.map((a) => ({
          ...a,
          imageDataUrl: undefined,
        })),
        displayAnswers: backup.displayAnswers.map((a) => ({
          ...a,
          imageDataUrl: undefined,
        })),
      };
      window.localStorage.setItem(PENDING_SUBMISSION_STORAGE_KEY, JSON.stringify(compactBackup));
    } catch {
      // Ignore secondary storage errors
    }
  }
}

function clearPendingSubmissionFromLocalStorage(): void {
  try {
    window.localStorage.removeItem(PENDING_SUBMISSION_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

const MATH_PHYSICS_QUICK_SYMBOLS: Array<{
  label: string;
  token: string;
  cursorBackOffset?: number;
  title: string;
}> = [
  { label: '√()', token: '\\sqrt{}', cursorBackOffset: 1, title: 'Chèn căn thức \\sqrt{}' },
  { label: 'x²', token: '^2', title: 'Chèn số mũ bình phương (^2)' },
  { label: 'a/b', token: '\\frac{}{}', cursorBackOffset: 3, title: 'Chèn phân số \\frac{}{}' },
  { label: 'π', token: '\\pi', title: 'Chèn hằng số Pi (\\pi)' },
  { label: 'ω', token: '\\omega', title: 'Chèn tần số góc Omega (\\omega)' },
  { label: 'φ', token: '\\varphi', title: 'Chèn pha ban đầu Phi (\\varphi)' },
  { label: 'Δ', token: '\\Delta', title: 'Chèn độ biến thiên Delta (\\Delta)' },
  { label: 'Ω', token: '\\Omega', title: 'Chèn đơn vị điện trở Ohm (\\Omega)' },
  { label: '±', token: '±', title: 'Dấu cộng trừ (±)' },
  { label: '×', token: '\\times', title: 'Dấu nhân (×)' },
  { label: '·', token: '·', title: 'Dấu nhân chấm (·)' },
  { label: '³', token: '^3', title: 'Số mũ bậc 3 (^3)' },
  { label: '≈', token: '≈', title: 'Xấp xỉ (≈)' },
  { label: '→', token: '\\to', title: 'Mũi tên suy ra (→)' },
  { label: '$...$', token: '$...$', cursorBackOffset: 1, title: 'Chèn khung công thức LaTeX $...$' },
];

export function StudentExamView({
  user,
  initialExamCode,
  initialStudentCode,
  initialClassCode,
  initialStudentPage = 'home',
  initialTheoryGrade = '12',
  initialWorkbookDeepLink = null,
  onClearWorkbookDeepLink,
  teacherExams = [],
  teacherClasses = [],
  teacherReferenceMaterials,
  isTeacherPreview = false,
  isGuestMode = false,
  guestProfile = null,
  onActiveTeacherIdChange,
  onExit,
  onSignInRequest,
}: StudentExamViewProps) {
  const {
    settings: themeSettings,
    effectiveTheme,
    themeMeta,
    examCountdown,
    localParticlesMuted,
    setLocalParticlesMuted,
    setParticlesPausedForExam,
    triggerTetBloom,
  } = useAppTheme();
  const [availableExams, setAvailableExams] = useState<Exam[]>([]);
  const [loadingExams, setLoadingExams] = useState(false);

  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [examModeChoice, setExamModeChoice] = useState<'exam' | 'practice'>('exam');
  const [practiceGameMode, setPracticeGameMode] = useState<PracticeGameModeId>('classic');
  const [preparingSetupGame, setPreparingSetupGame] = useState(false);
  const [setupGameError, setSetupGameError] = useState<string | null>(null);
  const [activeSetupGame, setActiveSetupGame] = useState<{
    exam: Exam;
    mode: Exclude<PracticeGameModeId, 'classic'>;
    essayVariants: Record<string, EssayGameVariant>;
    convertWarning?: string;
  } | null>(null);
  const [examCodeInput, setExamCodeInput] = useState(initialExamCode || '');
  const [entryMode, setEntryMode] = useState<'class' | 'code' | 'manual'>(() => {
    if (initialClassCode) return 'class';
    if (initialStudentCode && !user) return 'code';
    return 'class';
  });
  const [classCodeInput, setClassCodeInput] = useState(initialClassCode || '');
  const [lookingUpClass, setLookingUpClass] = useState(false);
  const [loadedRoster, setLoadedRoster] = useState<ClassRoster | null>(null);
  const [classLookupError, setClassLookupError] = useState<string | null>(null);
  const [rosterSearch, setRosterSearch] = useState('');
  const [selectedRosterEntry, setSelectedRosterEntry] = useState<ClassRosterEntry | null>(null);

  const [studentCodeInput, setStudentCodeInput] = useState(initialStudentCode || '');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [verifiedStudent, setVerifiedStudent] = useState<{
    studentCode: string;
    studentName: string;
    classId?: string;
    className: string;
    teacherId: string;
  } | null>(null);
  const [studentCodeError, setStudentCodeError] = useState<string | null>(null);
  const [studentName, setStudentName] = useState(
    isGuestMode
      ? guestProfile?.name?.trim() || 'Học viên tự do'
      : isTeacherPreview
        ? 'Nguyễn Hoàng Minh (Thử nghiệm)'
        : user?.displayName || ''
  );
  const [className, setClassName] = useState(
    isGuestMode ? guestProfile?.classOrSchool || 'Tự do' : ''
  );

  // Google account automatic class matching & permanent binding state
  const [googleBindState, setGoogleBindState] = useState<
    'idle' | 'checking' | 'matched' | 'needs_binding'
  >('idle');
  const [googleMatchSource, setGoogleMatchSource] = useState<
    'users' | 'classRosters' | null
  >(null);
  const [openRosters, setOpenRosters] = useState<ClassRoster[]>([]);
  const [bindRoster, setBindRoster] = useState<ClassRoster | null>(null);
  const [bindJoinCodeInput, setBindJoinCodeInput] = useState(initialClassCode || '');
  const [bindSelectedEntry, setBindSelectedEntry] = useState<ClassRosterEntry | null>(null);
  const [bindCustomName, setBindCustomName] = useState('');
  const [bindRosterSearch, setBindRosterSearch] = useState('');
  const [bindLookupLoading, setBindLookupLoading] = useState(false);
  const [savingBinding, setSavingBinding] = useState(false);
  const [bindError, setBindError] = useState<string | null>(null);
  const [setupGradeFilter, setSetupGradeFilter] = useState<GradeKey | 'all'>('all');
  const [bindGradeFilter, setBindGradeFilter] = useState<GradeKey | 'all'>('all');
  const [examCodeLookupError, setExamCodeLookupError] = useState<string | null>(null);
  const matchedUidRef = useRef<string | null>(null);

  // Exam-taking state
  const [phase, setPhase] = useState<'setup' | 'taking' | 'result'>('setup');
  const [examFontSize, setExamFontSize] = useState<'sm' | 'md' | 'lg'>(() => {
    try {
      const saved = window.localStorage.getItem('diem10_exam_font_size_v1');
      if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
    } catch {
      // ignore storage read error
    }
    return 'md';
  });
  const handleChangeExamFontSize = useCallback((nextSize: 'sm' | 'md' | 'lg') => {
    setExamFontSize(nextSize);
    try {
      window.localStorage.setItem('diem10_exam_font_size_v1', nextSize);
    } catch {
      // ignore storage write error
    }
  }, []);
  const examTypography = useMemo(() => {
    if (examFontSize === 'sm') {
      return {
        prompt: 'text-[15px] sm:text-base md:text-[17px] leading-relaxed',
        option: 'text-[14px] sm:text-sm md:text-base leading-relaxed',
        tfStatement: 'text-[14px] sm:text-sm md:text-base leading-relaxed',
        input: 'text-[15px] sm:text-sm md:text-base',
        hint: 'text-xs md:text-sm leading-relaxed',
        letterBadge: 'w-6 h-6 text-xs',
      };
    }
    if (examFontSize === 'lg') {
      return {
        prompt: 'text-[18px] sm:text-xl md:text-2xl leading-relaxed',
        option: 'text-[17px] sm:text-lg md:text-xl leading-relaxed',
        tfStatement: 'text-[17px] sm:text-lg md:text-xl leading-relaxed',
        input: 'text-[17px] sm:text-lg md:text-xl',
        hint: 'text-[15px] sm:text-base leading-relaxed',
        letterBadge: 'w-8 h-8 text-base',
      };
    }
    return {
      prompt: 'text-[16px] sm:text-lg md:text-xl leading-relaxed',
      option: 'text-[15px] sm:text-base md:text-lg leading-relaxed',
      tfStatement: 'text-[15px] sm:text-base md:text-lg leading-relaxed',
      input: 'text-[16px] sm:text-base md:text-lg',
      hint: 'text-sm md:text-base leading-relaxed',
      letterBadge: 'w-7 h-7 text-sm',
    };
  }, [examFontSize]);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(50 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [violationCount, setViolationCount] = useState(0);
  const [violationBanner, setViolationBanner] = useState(false);
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());

  const [mcqSelections, setMcqSelections] = useState<Record<string, number>>({});
  const [tfSelections, setTfSelections] = useState<Record<string, (boolean | null)[]>>({});
  const [shortBoxes, setShortBoxes] = useState<
    Record<string, [string, string, string, string]>
  >({});
  const [shortAnswers, setShortAnswers] = useState<Record<string, string>>({});
  const [shortAnswerImages, setShortAnswerImages] = useState<Record<string, string[]>>({});
  const [essayAiImages, setEssayAiImages] = useState<
    Record<string, { base64: string; mimeType: string }>
  >({});
  const [essayDriveImages, setEssayDriveImages] = useState<
    Record<string, Array<{ base64: string; mimeType: string; questionLabel: string }>>
  >({});
  const [essayPhotoStats, setEssayPhotoStats] = useState<
    Record<string, { kb: number; width: number; height: number }>
  >({});
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [questionSeconds, setQuestionSeconds] = useState<Record<string, number>>({});
  const [zoomImgUrl, setZoomImgUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submittingNote, setSubmittingNote] = useState<string | null>(null);
  const [pendingSubmissionBackup, setPendingSubmissionBackup] =
    useState<PendingSubmissionBackup | null>(() => loadPendingSubmissionFromLocalStorage());
  const [submissionErrorMsg, setSubmissionErrorMsg] = useState<string | null>(null);
  const [showSubmissionErrorModal, setShowSubmissionErrorModal] = useState(false);
  const [retryingPendingSubmit, setRetryingPendingSubmit] = useState(false);
  const [instantSaveNotice, setInstantSaveNotice] = useState<string | null>(null);
  const [backgroundEssayGrading, setBackgroundEssayGrading] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<Submission | null>(null);
  const [forcedReason, setForcedReason] = useState<string | null>(null);
  const [resultTab, setResultTab] = useState<
    'retry_wrong' | 'wrong_review' | 'ai_practice' | 'all'
  >('all');
  const [studentReview, setStudentReview] = useState<{
    overallComment: string;
    strengths: string;
    weaknesses: string;
    pacingNote: string;
    studyPlan: string;
  } | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [practiceData, setPracticeData] = useState<RemedialPracticeData | null>(null);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [essayAutoError, setEssayAutoError] = useState<string | null>(null);
  const [retryingEssayAi, setRetryingEssayAi] = useState(false);

  // Practice mode AI smart hints & live mastery tracking
  const [practiceHints, setPracticeHints] = useState<Record<string, SolveHintOutput>>({});
  const [expandedHintIds, setExpandedHintIds] = useState<Set<string>>(new Set());
  const [hintLoadingId, setHintLoadingId] = useState<string | null>(null);
  const [hintErrors, setHintErrors] = useState<Record<string, string>>({});
  const [conqueredRetryIds, setConqueredRetryIds] = useState<string[]>([]);
  const [practiceAwardOutcome, setPracticeAwardOutcome] =
    useState<AwardPracticeXpResult | null>(null);

  // First-time 4-digit PIN setup for non-Google students
  const [showFirstTimePinModal, setShowFirstTimePinModal] = useState(false);
  const [firstTimePinInput, setFirstTimePinInput] = useState('');
  const [showFirstTimePinValue, setShowFirstTimePinValue] = useState(false);
  const [firstTimePinError, setFirstTimePinError] = useState<string | null>(null);
  const [postSubmitPinBanner, setPostSubmitPinBanner] = useState(false);
  const [postSubmitPinSavedMsg, setPostSubmitPinSavedMsg] = useState<string | null>(null);

  // Student learning overview, theory review & journal state
  const [studentPage, setStudentPage] = useState<
    | 'home'
    | 'quests'
    | 'practice'
    | 'workbook'
    | 'exam'
    | 'review_submissions'
    | 'wrong_bank'
    | 'theory'
    | 'lab'
    | 'physics_life'
    | 'progress'
    | 'leaderboard'
    | 'inbox'
    | 'guide'
  >(initialWorkbookDeepLink ? 'workbook' : initialStudentPage);
  const [activeWorkbookDeepLink, setActiveWorkbookDeepLink] =
    useState<WorkbookDeepLinkParams | null>(initialWorkbookDeepLink);

  useEffect(() => {
    if (initialWorkbookDeepLink) {
      setActiveWorkbookDeepLink(initialWorkbookDeepLink);
      setStudentPage('workbook');
    }
  }, [initialWorkbookDeepLink]);

  const handleOpenWorkbookDeepLink = (params?: WorkbookDeepLinkParams) => {
    setActiveWorkbookDeepLink(params || { book: 'VL12_C3' });
    setStudentPage('workbook');
  };
  const [chatDrawerState, setChatDrawerState] = useState<{
    open: boolean;
    initialTab: 'teacher' | 'ai';
    context?: StudentChatContext;
  }>({ open: false, initialTab: 'teacher' });
  const [unreadTeacherReplies, setUnreadTeacherReplies] = useState(0);
  const [theoryGradeIntent, setTheoryGradeIntent] = useState<PhysicsGradeId>(initialTheoryGrade);
  const [labTabIntent, setLabTabIntent] = useState<'sim' | 'virtual' | 'practice'>('sim');
  const [journalEntries, setJournalEntries] = useState<StudentJournalEntry[]>([]);
  const [studentSubmissions, setStudentSubmissions] = useState<Submission[]>([]);
  const [notebookTopicFilter, setNotebookTopicFilter] = useState<string>('all');
  const [journalLoading, setJournalLoading] = useState(false);
  const [masteredTheoryIds, setMasteredTheoryIds] = useState<Set<string>>(() =>
    loadMasteredFormIds()
  );
  const [solvedLabIds, setSolvedLabIds] = useState<Set<string>>(() => loadSolvedLabIds());
  const [completedWorksheetIds, setCompletedWorksheetIds] = useState<Set<string>>(() =>
    loadCompletedWorksheetIds()
  );
  const [conqueredQuestionKeys, setConqueredQuestionKeys] = useState<Set<string>>(() =>
    loadConqueredQuestionKeys()
  );
  const [streakRefreshTick, setStreakRefreshTick] = useState(0);
  const [privacySettings, setPrivacySettings] = useState<StudentPrivacySettings>(() =>
    loadStudentPrivacySettings()
  );
  const [rewardState, setRewardState] = useState<StudentRewardState>(() =>
    loadStudentRewardState('guest')
  );
  const [activeMysteryBox, setActiveMysteryBox] = useState<PendingMysteryBox | null>(null);
  const [journalHasHydratedOnce, setJournalHasHydratedOnce] = useState(false);
  const [isAvatarBuilderOpen, setIsAvatarBuilderOpen] = useState(false);

  useEffect(() => {
    const resolvedTid =
      loadedRoster?.teacherId ||
      verifiedStudent?.teacherId ||
      selectedExam?.teacherId ||
      null;
    onActiveTeacherIdChange?.(resolvedTid);
  }, [
    loadedRoster?.teacherId,
    verifiedStudent?.teacherId,
    selectedExam?.teacherId,
    onActiveTeacherIdChange,
  ]);

  useEffect(() => {
    setParticlesPausedForExam(phase === 'taking');
    return () => setParticlesPausedForExam(false);
  }, [phase, setParticlesPausedForExam]);

  useEffect(() => {
    const syncAll = () => {
      setMasteredTheoryIds(loadMasteredFormIds());
      setSolvedLabIds(loadSolvedLabIds());
      setCompletedWorksheetIds(loadCompletedWorksheetIds());
      setConqueredQuestionKeys(loadConqueredQuestionKeys());
      setStreakRefreshTick((t) => t + 1);
      setPrivacySettings(loadStudentPrivacySettings());
    };
    window.addEventListener(THEORY_UPDATED_EVENT, syncAll);
    window.addEventListener(LAB_UPDATED_EVENT, syncAll);
    window.addEventListener(CONQUERED_QUESTIONS_UPDATED_EVENT, syncAll);
    window.addEventListener(DAILY_STREAK_UPDATED_EVENT, syncAll);
    window.addEventListener(PRIVACY_UPDATED_EVENT, syncAll);
    window.addEventListener('storage', syncAll);
    return () => {
      window.removeEventListener(THEORY_UPDATED_EVENT, syncAll);
      window.removeEventListener(LAB_UPDATED_EVENT, syncAll);
      window.removeEventListener(CONQUERED_QUESTIONS_UPDATED_EVENT, syncAll);
      window.removeEventListener(DAILY_STREAK_UPDATED_EVENT, syncAll);
      window.removeEventListener(PRIVACY_UPDATED_EVENT, syncAll);
      window.removeEventListener('storage', syncAll);
    };
  }, []);

  const assignedClassesForExam = useMemo(() => {
    if (!selectedExam) return [];
    const ids = Array.isArray(selectedExam.assignedClassIds) ? selectedExam.assignedClassIds : [];
    const names = Array.isArray(selectedExam.assignedClassNames) ? selectedExam.assignedClassNames : [];
    return teacherClasses.filter(
      (c) => ids.includes(c.id) || names.some((n) => n.trim().toLowerCase() === c.name.trim().toLowerCase())
    );
  }, [selectedExam, teacherClasses]);

  const selectableClassRosters = useMemo(() => {
    const byCode = new Map<string, ClassRoster>();
    openRosters.forEach((r) => {
      const code = normalizeJoinCode(r.joinCode);
      if (code) byCode.set(code, r);
    });
    teacherClasses.forEach((cls) => {
      const code = normalizeJoinCode(cls.joinCode);
      if (!code || byCode.has(code)) return;
      byCode.set(code, {
        id: code,
        teacherId: cls.teacherId,
        classId: cls.id,
        className: cls.name,
        subject: cls.subject || 'Vật lí',
        joinCode: cls.joinCode,
        studentEntries: [],
      });
    });
    return Array.from(byCode.values()).sort((a, b) =>
      a.className.localeCompare(b.className, 'vi', { numeric: true })
    );
  }, [openRosters, teacherClasses]);

  useEffect(() => {
    let active = true;
    listOpenClassRosters()
      .then((rosters) => {
        if (!active || rosters.length === 0) return;
        setOpenRosters((prev) => {
          const merged = new Map<string, ClassRoster>();
          prev.forEach((r) => merged.set(normalizeJoinCode(r.joinCode), r));
          rosters.forEach((r) => merged.set(normalizeJoinCode(r.joinCode), r));
          return Array.from(merged.values());
        });
      })
      .catch(() => {
        // Ignore network errors while preloading class dropdown
      });
    return () => {
      active = false;
    };
  }, []);

  const studentInitials = useMemo(() => {
    const raw = (studentName.trim() || user?.displayName || 'HS').replace(/\([^)]*\)/g, '').trim();
    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'HS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }, [studentName, user?.displayName]);

  // Fullscreen & anti-cheat state
  const MAX_ALLOWED_EXITS = 3;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showViolationModal, setShowViolationModal] = useState(false);
  const [needsPhotoReturnFullscreen, setNeedsPhotoReturnFullscreen] = useState(false);

  const shortInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const essayTextareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const activeExamOptionMapsRef = useRef<Record<string, number[]>>({});

  const insertMathSymbol = (
    questionId: string,
    token: string,
    cursorBackOffset = 0,
    targetKind: 'short' | 'essay' = 'essay'
  ) => {
    const el =
      targetKind === 'short'
        ? shortInputRefs.current[questionId]
        : essayTextareaRefs.current[questionId];
    const current = shortAnswers[questionId] || '';
    const inserted = token === '$...$' ? '$$' : token;

    if (!el) {
      setShortAnswers((prev) => ({
        ...prev,
        [questionId]: `${current}${inserted}`,
      }));
      return;
    }

    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const nextValue = `${current.slice(0, start)}${inserted}${current.slice(end)}`;
    setShortAnswers((prev) => ({
      ...prev,
      [questionId]: nextValue,
    }));
    const nextCursor = Math.max(start, start + inserted.length - cursorBackOffset);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  };
  const canonicalExamRef = useRef<Exam | null>(null);
  const currentQRef = useRef<string>('');
  const visibleQIdsRef = useRef<string[]>([]);
  const violationCountRef = useRef(0);
  const photoExemptRef = useRef(false);
  const photoExemptTimerRef = useRef<number | null>(null);
  const lastViolationAtRef = useRef(0);
  const isSubmittingRef = useRef(false);
  const phaseRef = useRef(phase);
  const isPracticeModeRef = useRef(isPracticeMode);
  const handleSubmitRef = useRef<
    (overrideViolations?: number, reason?: string, firstTimePinOverride?: string) => Promise<void>
  >(async () => {});

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    isPracticeModeRef.current = isPracticeMode;
  }, [isPracticeMode]);

  useEffect(() => {
    if (selectedExam && selectedExam.questions[currentIdx]) {
      currentQRef.current = selectedExam.questions[currentIdx].id;
      const group = getVisibleQuestionGroup(selectedExam.questions, currentIdx);
      visibleQIdsRef.current = group.map((item) => item.q.id);
    } else {
      visibleQIdsRef.current = [];
    }
  }, [selectedExam, currentIdx]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingExams(true);
      try {
        const pub = await listPublishedExams();
        if (!active) return;
        const mergedMap = new Map<string, Exam>();
        teacherExams.forEach((e) => mergedMap.set(e.id, e));
        pub.forEach((e) => mergedMap.set(e.id, e));
        const list = Array.from(mergedMap.values());
        setAvailableExams(list.length > 0 ? list : [buildFallbackSampleExam()]);
      } catch {
        if (!active) return;
        setAvailableExams(
          teacherExams.length > 0 ? teacherExams : [buildFallbackSampleExam()]
        );
      } finally {
        if (active) setLoadingExams(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user, teacherExams]);

  useEffect(() => {
    if (!selectedExam && availableExams.length > 0 && initialExamCode) {
      const match = availableExams.find(
        (e) => e.examCode.toLowerCase() === initialExamCode.toLowerCase()
      );
      if (match) {
        setSelectedExam(match);
        const inferredGrade = inferExamGrade(match, teacherClasses);
        if (inferredGrade) {
          setSetupGradeFilter(inferredGrade);
        }
      }
    }
  }, [availableExams, initialExamCode, selectedExam, teacherClasses]);

  const resolvedGuestStudentUid = useMemo(() => {
    if (isGuestMode) return buildGuestLocalStudentUid(guestProfile);
    if (verifiedStudent) return `code_${verifiedStudent.studentCode}`;
    if (loadedRoster && selectedRosterEntry) {
      const cleanId = selectedRosterEntry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
      return `cls_${loadedRoster.joinCode}_${cleanId}`;
    }
    return undefined;
  }, [isGuestMode, guestProfile, verifiedStudent, loadedRoster, selectedRosterEntry]);

  const resolvedStudentCode = useMemo(
    () => verifiedStudent?.studentCode || selectedRosterEntry?.studentCode || undefined,
    [verifiedStudent, selectedRosterEntry]
  );

  const examsByIdMap = useMemo(() => {
    const map = new Map<string, Exam>();
    availableExams.forEach((e) => map.set(e.id, e));
    return map;
  }, [availableExams]);

  const wrongNotebookItems = useMemo(
    () => extractWrongQuestionsFromSubmissions(studentSubmissions, examsByIdMap),
    [studentSubmissions, examsByIdMap]
  );

  const studentJournalKey = useMemo(() => {
    if (isGuestMode) {
      return buildGuestLocalStudentUid(guestProfile);
    }
    return resolveStudentKey({
      studentCode: resolvedStudentCode,
      studentUid: resolvedGuestStudentUid || user?.uid,
      studentName: studentName.trim(),
      className: className.trim(),
    });
  }, [isGuestMode, guestProfile, resolvedStudentCode, resolvedGuestStudentUid, user?.uid, studentName, className]);

  const matchedRosterEntry = useMemo(() => {
    if (!loadedRoster) return null;
    return findMatchingEntryInRoster(loadedRoster, {
      email: user?.email,
      uid: user?.uid,
      studentCode: resolvedStudentCode,
      studentName: studentName.trim(),
    });
  }, [loadedRoster, user?.email, user?.uid, resolvedStudentCode, studentName]);

  const activeClassObj = useMemo(() => {
    if (!loadedRoster) return null;
    return (
      teacherClasses.find(
        (c) =>
          c.id === loadedRoster.classId ||
          normalizeJoinCode(c.joinCode) === normalizeJoinCode(loadedRoster.joinCode)
      ) || null
    );
  }, [loadedRoster, teacherClasses]);

  const activeWeeklyTarget = useMemo(
    () => normalizeClassWeeklyTarget(activeClassObj?.weeklyXpTarget ?? loadedRoster?.weeklyXpTarget),
    [activeClassObj?.weeklyXpTarget, loadedRoster?.weeklyXpTarget]
  );

  const activeAttendanceBonusScore = useMemo(
    () =>
      normalizeAttendanceBonusScore(
        activeClassObj?.attendanceBonusScore ?? loadedRoster?.attendanceBonusScore
      ),
    [activeClassObj?.attendanceBonusScore, loadedRoster?.attendanceBonusScore]
  );

  const dailyStreak = useMemo(
    () => {
      void streakRefreshTick;
      const msList = journalEntries
        .map((e) => Date.parse(e.submittedAtIso))
        .filter((ms) => Number.isFinite(ms));
      const addMapTs = (map?: Record<string, number>) => {
        if (!map) return;
        Object.values(map).forEach((ms) => {
          if (typeof ms === 'number' && Number.isFinite(ms) && ms > 0) {
            msList.push(ms);
          }
        });
      };
      addMapTs(rewardState.theoryAwardedAtById);
      addMapTs(rewardState.chapterAwardedAtById);
      addMapTs(rewardState.labAwardedAtById);
      addMapTs(rewardState.solvedLabAwardedAtById);
      addMapTs(rewardState.videoAwardedAtById);
      const extraIsoDates: string[] = [];
      if (rewardState.lastActiveDate) {
        extraIsoDates.push(rewardState.lastActiveDate);
      }
      if (rewardState.practiceXpDate) {
        extraIsoDates.push(rewardState.practiceXpDate);
      }
      const summary = computeDailyStreakSummary(msList, {
        includeLocalStorage: false,
        extraIsoDates,
      });
      const authoritativeStreak = resolveActiveStreakDisplay(
        rewardState.streak,
        rewardState.lastActiveDate
      );
      const todayVn = getVietnamDateStr();
      return {
        ...summary,
        streakCount: Math.max(summary.streakCount, authoritativeStreak),
        todayCompleted:
          summary.todayCompleted || rewardState.lastActiveDate === todayVn,
      };
    },
    [
      journalEntries,
      streakRefreshTick,
      rewardState.theoryAwardedAtById,
      rewardState.chapterAwardedAtById,
      rewardState.labAwardedAtById,
      rewardState.solvedLabAwardedAtById,
      rewardState.videoAwardedAtById,
      rewardState.practiceXpDate,
      rewardState.streak,
      rewardState.lastActiveDate,
    ]
  );

  const awardedTheoryIdSet = useMemo(
    () => new Set(rewardState.awardedTheoryIds || []),
    [rewardState.awardedTheoryIds]
  );

  const awardedChapterIdSet = useMemo(
    () => new Set(rewardState.awardedChapterIds || []),
    [rewardState.awardedChapterIds]
  );

  const awardedLabIdSet = useMemo(
    () => new Set(rewardState.awardedLabIds || []),
    [rewardState.awardedLabIds]
  );

  const resolvedStudentGrade = useMemo<'10' | '11' | '12'>(() => {
    if (loadedRoster) {
      const g = inferRosterGrade(loadedRoster, teacherClasses);
      if (g) return g;
    }
    if (verifiedStudent) {
      const matched = teacherClasses.find(
        (c) =>
          (verifiedStudent.classId && c.id === verifiedStudent.classId) ||
          c.name.trim().toLowerCase() === verifiedStudent.className.trim().toLowerCase()
      );
      const g =
        (matched ? inferClassGrade(matched) : null) ||
        normalizeGradeKey(verifiedStudent.className);
      if (g) return g;
    }
    const fromClass = normalizeGradeKey(className);
    if (fromClass) return fromClass;
    if (selectedExam) {
      const g = inferExamGrade(selectedExam, teacherClasses);
      if (g) return g;
    }
    const urlExamParam =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('exam') || ''
        : '';
    const examCodeHint = initialExamCode || urlExamParam;
    if (examCodeHint) {
      const matchedExam = availableExams.find(
        (e) => e.examCode.toLowerCase() === examCodeHint.toLowerCase()
      );
      const g =
        (matchedExam ? inferExamGrade(matchedExam, teacherClasses) : null) ||
        normalizeGradeKey(examCodeHint);
      if (g) return g;
    }
    for (const entry of journalEntries) {
      const g = normalizeGradeKey(entry.className) || normalizeGradeKey(entry.examTitle);
      if (g) return g;
    }
    return '12';
  }, [
    loadedRoster,
    teacherClasses,
    verifiedStudent,
    className,
    selectedExam,
    initialExamCode,
    availableExams,
    journalEntries,
  ]);

  // Authoritative canonical Firestore-only IDs (if teacher re-baselined roster with a newer epoch, trust roster exclusively)
  const rosterEpochIsNewer =
    Number(matchedRosterEntry?.xpResetEpoch || 0) > Number(rewardState.xpResetEpoch || 0);

  const canonicalTheoryIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.awardedTheoryIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.awardedTheoryIds || []),
              ...(rewardState.awardedTheoryIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.awardedTheoryIds, rewardState.awardedTheoryIds]
  );

  const canonicalChapterIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.awardedChapterIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.awardedChapterIds || []),
              ...(rewardState.awardedChapterIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.awardedChapterIds, rewardState.awardedChapterIds]
  );

  const canonicalLabIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.awardedLabIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.awardedLabIds || []),
              ...(rewardState.awardedLabIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.awardedLabIds, rewardState.awardedLabIds]
  );

  const canonicalDoubleXpIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.doubleXpSubmissionIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.doubleXpSubmissionIds || []),
              ...(rewardState.doubleXpSubmissionIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.doubleXpSubmissionIds, rewardState.doubleXpSubmissionIds]
  );

  const doubleXpSubmissionIdSet = useMemo(
    () => new Set(canonicalDoubleXpIds),
    [canonicalDoubleXpIds]
  );

  const canonicalSolvedLabIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.solvedLabIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.solvedLabIds || []),
              ...(rewardState.solvedLabIds || []),
              ...Array.from(solvedLabIds),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.solvedLabIds, rewardState.solvedLabIds, solvedLabIds]
  );

  const canonicalVideoIds = useMemo(
    () =>
      rosterEpochIsNewer
        ? matchedRosterEntry?.awardedVideoIds || []
        : Array.from(
            new Set([
              ...(matchedRosterEntry?.awardedVideoIds || []),
              ...(rewardState.awardedVideoIds || []),
            ])
          ),
    [rosterEpochIsNewer, matchedRosterEntry?.awardedVideoIds, rewardState.awardedVideoIds]
  );

  const canonicalExtraXp = useMemo(() => {
    const weekKey = getCurrentWeekWindow().weekKey;
    const rosterPracticeTotal = Math.max(0, Math.round(Number(matchedRosterEntry?.practiceXpTotal || 0)));
    const statePracticeTotal = Math.max(0, Math.round(Number(rewardState.practiceXpTotal || 0)));
    const rosterPracticeWeek =
      matchedRosterEntry?.practiceXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(matchedRosterEntry?.practiceXpThisWeek || 0)))
        : 0;
    const statePracticeWeek =
      rewardState.practiceXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(rewardState.practiceXpThisWeek || 0)))
        : 0;

    const rosterQuestTotal = Math.max(0, Math.round(Number(matchedRosterEntry?.claimedQuestXpTotal || 0)));
    const stateQuestTotal = Math.max(
      0,
      Math.round(Number(rewardState.quests?.claimedQuestXpTotal || 0))
    );
    const rosterQuestWeek =
      matchedRosterEntry?.claimedQuestWeekKey === weekKey
        ? Math.max(0, Math.round(Number(matchedRosterEntry?.claimedQuestXpThisWeek || 0)))
        : 0;
    const stateQuestWeek =
      rewardState.quests?.claimedQuestXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(rewardState.quests?.claimedQuestXpThisWeek || 0)))
        : 0;

    const rosterVideoTotal = Math.max(0, Math.round(Number(matchedRosterEntry?.videoXpTotal || 0)));
    const stateVideoTotal = Math.max(0, Math.round(Number(rewardState.videoXpTotal || 0)));
    const rosterVideoWeek =
      matchedRosterEntry?.videoXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(matchedRosterEntry?.videoXpThisWeek || 0)))
        : 0;
    const stateVideoWeek =
      rewardState.videoXpWeekKey === weekKey
        ? Math.max(0, Math.round(Number(rewardState.videoXpThisWeek || 0)))
        : 0;

    const practiceXpTotal = rosterEpochIsNewer
      ? rosterPracticeTotal
      : Math.max(rosterPracticeTotal, statePracticeTotal);
    const practiceXpThisWeek = rosterEpochIsNewer
      ? rosterPracticeWeek
      : Math.max(rosterPracticeWeek, statePracticeWeek);
    const claimedQuestXpTotal = rosterEpochIsNewer
      ? rosterQuestTotal
      : Math.max(rosterQuestTotal, stateQuestTotal);
    const claimedQuestXpThisWeek = rosterEpochIsNewer
      ? rosterQuestWeek
      : Math.max(rosterQuestWeek, stateQuestWeek);
    const videoXpTotal = rosterEpochIsNewer
      ? rosterVideoTotal
      : Math.max(rosterVideoTotal, stateVideoTotal);
    const videoXpThisWeek = rosterEpochIsNewer
      ? rosterVideoWeek
      : Math.max(rosterVideoWeek, stateVideoWeek);

    return {
      weekKey,
      practiceXpTotal,
      practiceXpWeekKey: practiceXpThisWeek > 0 ? weekKey : null,
      practiceXpThisWeek,
      claimedQuestXpTotal,
      claimedQuestWeekKey: claimedQuestXpThisWeek > 0 ? weekKey : null,
      claimedQuestXpThisWeek,
      videoXpTotal,
      videoXpWeekKey: videoXpThisWeek > 0 ? weekKey : null,
      videoXpThisWeek,
    };
  }, [
    rosterEpochIsNewer,
    matchedRosterEntry,
    rewardState.practiceXpTotal,
    rewardState.practiceXpWeekKey,
    rewardState.practiceXpThisWeek,
    rewardState.quests?.claimedQuestXpTotal,
    rewardState.quests?.claimedQuestXpWeekKey,
    rewardState.quests?.claimedQuestXpThisWeek,
    rewardState.videoXpTotal,
    rewardState.videoXpWeekKey,
    rewardState.videoXpThisWeek,
  ]);

  const canonicalMetrics = useMemo(() => {
    const curWeek = getCurrentWeekWindow();
    return recalculateStudentTrueXp({
      entries: journalEntries,
      submissions: studentSubmissions,
      awardedTheoryIds: canonicalTheoryIds,
      awardedChapterIds: canonicalChapterIds,
      awardedLabIds: canonicalLabIds,
      solvedLabIds: canonicalSolvedLabIds,
      awardedVideoIds: canonicalVideoIds,
      doubleXpSubmissionIds: canonicalDoubleXpIds,
      theoryAwardedAtById: rewardState.theoryAwardedAtById,
      chapterAwardedAtById: rewardState.chapterAwardedAtById,
      labAwardedAtById: rewardState.labAwardedAtById,
      solvedLabAwardedAtById: rewardState.solvedLabAwardedAtById,
      videoAwardedAtById: rewardState.videoAwardedAtById,
      practiceXpTotal: canonicalExtraXp.practiceXpTotal,
      practiceXpWeekKey: canonicalExtraXp.practiceXpWeekKey,
      practiceXpThisWeek: canonicalExtraXp.practiceXpThisWeek,
      practiceXpDate: rewardState.practiceXpDate ?? null,
      practiceXpToday: rewardState.practiceXpToday ?? 0,
      claimedQuestXpTotal: canonicalExtraXp.claimedQuestXpTotal,
      claimedQuestWeekKey: canonicalExtraXp.claimedQuestWeekKey,
      claimedQuestXpThisWeek: canonicalExtraXp.claimedQuestXpThisWeek,
      videoXpTotal: canonicalExtraXp.videoXpTotal,
      videoXpWeekKey: canonicalExtraXp.videoXpWeekKey,
      videoXpThisWeek: canonicalExtraXp.videoXpThisWeek,
      grade: resolvedStudentGrade,
      weeklyTarget: activeWeeklyTarget,
      currentWeekKey: curWeek.weekKey,
      currentWeekStartMs: curWeek.startMs,
      currentWeekEndMs: curWeek.endMs,
    });
  }, [
    journalEntries,
    studentSubmissions,
    canonicalTheoryIds,
    canonicalChapterIds,
    canonicalLabIds,
    canonicalSolvedLabIds,
    canonicalVideoIds,
    canonicalDoubleXpIds,
    rewardState.theoryAwardedAtById,
    rewardState.chapterAwardedAtById,
    rewardState.labAwardedAtById,
    rewardState.solvedLabAwardedAtById,
    rewardState.videoAwardedAtById,
    rewardState.practiceXpDate,
    rewardState.practiceXpToday,
    canonicalExtraXp,
    resolvedStudentGrade,
    activeWeeklyTarget,
  ]);

  const baseStudentProgression = useMemo(
    () =>
      computeStudentProgression(
        journalEntries,
        new Set(canonicalMetrics.cleanTheoryIds),
        new Set(canonicalMetrics.cleanSolvedLabIds),
        conqueredQuestionKeys,
        canonicalMetrics.streak,
        studentSubmissions,
        doubleXpSubmissionIdSet,
        new Set(canonicalMetrics.cleanLabIds),
        resolvedStudentGrade,
        new Set(canonicalMetrics.cleanTheoryIds),
        new Set(canonicalMetrics.cleanChapterIds),
        new Set(canonicalMetrics.cleanLabIds)
      ),
    [
      journalEntries,
      canonicalMetrics,
      conqueredQuestionKeys,
      studentSubmissions,
      doubleXpSubmissionIdSet,
      resolvedStudentGrade,
    ]
  );

  const bonusXpTracker = useMemo(
    () => ({
      weekKey: getCurrentWeekWindow().weekKey,
      weeklyBonusXp: canonicalMetrics.weeklyBonusXp,
      totalBonusXp: canonicalMetrics.totalBonusXp,
    }),
    [canonicalMetrics.weeklyBonusXp, canonicalMetrics.totalBonusXp]
  );

  const weeklyKpiSummary = useMemo(
    () => {
      const baseKpi = computeStudentWeeklyKpi({
        entries: journalEntries,
        progression: baseStudentProgression,
        weeklyTarget: activeWeeklyTarget,
        attendanceBonusScore: activeAttendanceBonusScore,
        weeklyBonusXp: canonicalMetrics.weeklyBonusXp,
        maxTotalXp: canonicalMetrics.totalXp,
        extraActiveDates: canonicalMetrics.activeDates,
        rawStreakCount: canonicalMetrics.rawStreak,
        todayCompleted: dailyStreak.todayCompleted,
      });
      const authoritativeStreak = resolveActiveStreakDisplay(
        rewardState.streak,
        rewardState.lastActiveDate
      );
      const mergedStreak = Math.max(canonicalMetrics.streak, authoritativeStreak);
      return {
        ...baseKpi,
        weeklyXp: canonicalMetrics.weeklyXp,
        effectiveStreakCount: mergedStreak,
        rawStreakCount: Math.max(canonicalMetrics.rawStreak, authoritativeStreak),
        prevWeekXp: canonicalMetrics.prevWeekXp,
        needsMakeup: canonicalMetrics.needsMakeup,
        prevWeekMissed: canonicalMetrics.prevWeekMissed,
      };
    },
    [
      journalEntries,
      baseStudentProgression,
      activeWeeklyTarget,
      activeAttendanceBonusScore,
      canonicalMetrics,
      dailyStreak.todayCompleted,
      rewardState.streak,
      rewardState.lastActiveDate,
    ]
  );

  const studentProgression = useMemo(() => {
    const rankInfo = getRankForXp(canonicalMetrics.totalXp, resolvedStudentGrade);
    return {
      ...baseStudentProgression,
      ...rankInfo,
      totalXp: canonicalMetrics.totalXp,
      examXp: canonicalMetrics.xpLamBai,
      theoryXp: canonicalMetrics.xpLiThuyet,
      labXp: canonicalMetrics.xpThucHanh,
    };
  }, [baseStudentProgression, canonicalMetrics, resolvedStudentGrade]);

  const effectiveCurrentStreak = useMemo(
    () =>
      Math.max(
        resolveActiveStreakDisplay(rewardState.streak, rewardState.lastActiveDate),
        dailyStreak.streakCount
      ),
    [rewardState.streak, rewardState.lastActiveDate, dailyStreak.streakCount]
  );

  const claimableQuestsCount = useMemo(
    () =>
      countClaimableQuests({
        questState: rewardState.quests,
        currentStreak: effectiveCurrentStreak,
        todayCompleted: dailyStreak.todayCompleted,
      }),
    [rewardState.quests, effectiveCurrentStreak, dailyStreak.todayCompleted]
  );

  const refreshStudentJournal = useCallback(async () => {
    if (isGuestMode) {
      const guestUid = buildGuestLocalStudentUid(guestProfile);
      const localIdentity = {
        studentUid: guestUid,
        studentName: (guestProfile?.name?.trim() || studentName.trim() || 'Học viên tự do').trim(),
        className: (guestProfile?.classOrSchool || className || 'Tự do').trim(),
      };
      setJournalEntries(loadLocalJournalEntriesForStudent(localIdentity));
      setStudentSubmissions(loadLocalSubmissionsForStudent(localIdentity));
      setJournalLoading(false);
      setJournalHasHydratedOnce(true);
      return;
    }

    const hasIdentity = Boolean(
      user?.uid ||
        resolvedStudentCode ||
        resolvedGuestStudentUid ||
        studentName.trim() ||
        selectedExam
    );
    if (!hasIdentity) {
      setJournalEntries([]);
      setStudentSubmissions([]);
      setJournalHasHydratedOnce(true);
      return;
    }
    setJournalLoading(true);
    try {
      const teacherIds = Array.from(
        new Set([
          ...(loadedRoster?.teacherId ? [loadedRoster.teacherId] : []),
          ...(verifiedStudent?.teacherId ? [verifiedStudent.teacherId] : []),
          ...(selectedExam?.teacherId ? [selectedExam.teacherId] : []),
          ...availableExams.map((e) => e.teacherId),
        ])
      );
      const remoteSubs = user?.uid
        ? await listSubmissionsForSignedInStudent(user.uid)
        : undefined;
      const [list, subsList] = await Promise.all([
        loadStudentLearningHistory({
          user,
          teacherIds,
          examsById: examsByIdMap,
          studentCode: resolvedStudentCode,
          studentUid: resolvedGuestStudentUid,
          studentName: studentName.trim(),
          className: className.trim(),
          prefetchedRemoteSubmissions: remoteSubs,
        }),
        loadStudentSubmissionsHistory({
          user,
          studentCode: resolvedStudentCode,
          studentUid: resolvedGuestStudentUid,
          studentName: studentName.trim(),
          className: className.trim(),
          prefetchedRemoteSubmissions: remoteSubs,
        }),
      ]);
      setJournalEntries(list);
      setStudentSubmissions(subsList);
    } finally {
      setJournalLoading(false);
      setJournalHasHydratedOnce(true);
    }
  }, [
    isGuestMode,
    guestProfile,
    user,
    resolvedStudentCode,
    resolvedGuestStudentUid,
    studentName,
    className,
    isTeacherPreview,
    loadedRoster,
    verifiedStudent,
    selectedExam,
    availableExams,
    examsByIdMap,
  ]);

  useEffect(() => {
    if (phase === 'taking') return;
    void refreshStudentJournal();
  }, [
    phase,
    studentPage,
    user?.uid,
    resolvedStudentCode,
    resolvedGuestStudentUid,
    refreshStudentJournal,
  ]);

  const persistAndSyncRewards = useCallback(
    (nextState: StudentRewardState) => {
      setRewardState(nextState);
      if (user?.uid && !isTeacherPreview && !isGuestMode) {
        void saveStudentGamificationToProfile(user.uid, JSON.stringify(nextState));
      }
    },
    [user?.uid, isTeacherPreview, isGuestMode]
  );

  useEffect(() => {
    setRewardState(loadStudentRewardState(studentJournalKey));
    const syncRewards = () => {
      setRewardState(loadStudentRewardState(studentJournalKey));
    };
    window.addEventListener(MYSTERY_REWARDS_UPDATED_EVENT, syncRewards);
    window.addEventListener('storage', syncRewards);
    return () => {
      window.removeEventListener(MYSTERY_REWARDS_UPDATED_EVENT, syncRewards);
      window.removeEventListener('storage', syncRewards);
    };
  }, [studentJournalKey]);

  useEffect(() => {
    if (!user?.uid || isTeacherPreview || isGuestMode) return;
    let active = true;
    getUserProfile(user.uid)
      .then((profile) => {
        if (!active || !profile) return;
        let next = profile.gamificationJson
          ? mergeCloudRewardState(studentJournalKey, profile.gamificationJson)
          : loadStudentRewardState(studentJournalKey);
        const rosterResetEpoch = Number(matchedRosterEntry?.xpResetEpoch || 0);
        const stateResetEpoch = Number(next.xpResetEpoch || 0);
        if (
          rosterResetEpoch <= stateResetEpoch &&
          Array.isArray(profile.awardedLabIds) &&
          profile.awardedLabIds.length > 0
        ) {
          const mergedLabs = Array.from(
            new Set([...(next.awardedLabIds || []), ...profile.awardedLabIds])
          );
          if (mergedLabs.length !== (next.awardedLabIds || []).length) {
            next = saveStudentRewardState(studentJournalKey, {
              ...next,
              awardedLabIds: mergedLabs,
            });
            const nextCompleted = loadCompletedWorksheetIds();
            mergedLabs.forEach((id) => nextCompleted.add(id));
            saveCompletedWorksheetIds(nextCompleted);
            setCompletedWorksheetIds(nextCompleted);
          }
        }
        const cloudAvatar = sanitizeAvatarConfig(profile.avatarConfig);
        if (cloudAvatar && !next.avatarConfig) {
          next = saveStudentRewardState(studentJournalKey, {
            ...next,
            avatarConfig: cloudAvatar,
            equippedFrameId: next.equippedFrameId ?? cloudAvatar.frameId ?? null,
          });
        }
        setRewardState(next);
      })
      .catch(() => {
        // Ignore cloud reward read failure cleanly
      });
    return () => {
      active = false;
    };
  }, [user?.uid, isTeacherPreview, studentJournalKey, matchedRosterEntry?.xpResetEpoch]);

  // Apply Teacher XP re-baseline if roster xpResetEpoch is newer than client's local epoch
  useEffect(() => {
    if (isTeacherPreview || !matchedRosterEntry?.xpResetEpoch) return;
    const rosterEpoch = Number(matchedRosterEntry.xpResetEpoch || 0);
    const localEpoch = Number(rewardState.xpResetEpoch || 0);
    if (rosterEpoch <= localEpoch) return;

    const aligned = applyTeacherXpRebaselineToClientState({
      studentKey: studentJournalKey,
      xpResetEpoch: rosterEpoch,
      awardedTheoryIds: matchedRosterEntry.awardedTheoryIds || [],
      awardedChapterIds: matchedRosterEntry.awardedChapterIds || [],
      awardedLabIds: matchedRosterEntry.awardedLabIds || [],
      solvedLabIds: matchedRosterEntry.solvedLabIds || [],
      weeklyKey: matchedRosterEntry.weeklyKey || getCurrentWeekWindow().weekKey,
      weeklyBonusXp: Number(matchedRosterEntry.weeklyBonusXp || 0),
      totalBonusXp: Number(matchedRosterEntry.totalBonusXp || 0),
      recalculatedLevel: Number(matchedRosterEntry.levelSnapshot || 1),
    });
    setRewardState(aligned);
    setMasteredTheoryIds(loadMasteredFormIds());
    setCompletedWorksheetIds(loadCompletedWorksheetIds());
    setSolvedLabIds(loadSolvedLabIds());
    if (user?.uid) {
      void saveStudentGamificationToProfile(user.uid, JSON.stringify(aligned));
    }
  }, [
    isTeacherPreview,
    matchedRosterEntry,
    rewardState.xpResetEpoch,
    studentJournalKey,
    user?.uid,
  ]);

  useEffect(() => {
    if (phase === 'taking' || journalLoading || !journalHasHydratedOnce) return;
    const { state: nextState, newBoxesAdded } = evaluateRewardMilestones({
      studentKey: studentJournalKey,
      currentLevel: studentProgression.currentRank.level,
      streakCount: weeklyKpiSummary.effectiveStreakCount,
    });
    setRewardState(nextState);
    if (newBoxesAdded > 0) {
      triggerTetBloom();
      if (user?.uid && !isTeacherPreview) {
        void saveStudentGamificationToProfile(user.uid, JSON.stringify(nextState));
      }
      if (!activeMysteryBox && nextState.pendingBoxes.length > 0) {
        setActiveMysteryBox(nextState.pendingBoxes[0]);
      }
    }
  }, [
    phase,
    journalLoading,
    journalHasHydratedOnce,
    studentJournalKey,
    studentProgression.currentRank.level,
    weeklyKpiSummary.effectiveStreakCount,
    user?.uid,
    isTeacherPreview,
    activeMysteryBox,
    triggerTetBloom,
  ]);


  const studentTopicStats = useMemo(
    () => computeTopicStatsFromSubmissions(studentSubmissions, examsByIdMap).topics,
    [studentSubmissions, examsByIdMap]
  );

  const studentGradeKnowledge = useMemo(
    () =>
      computeGradeKnowledgeProgress({
        grade: resolvedStudentGrade,
        progression: studentProgression,
        entries: journalEntries,
        topicStats: studentTopicStats,
        masteredIds: masteredTheoryIds,
      }),
    [
      resolvedStudentGrade,
      studentProgression,
      journalEntries,
      studentTopicStats,
      masteredTheoryIds,
    ]
  );

  const studentCertificateBadges = useMemo(
    () =>
      computeCertificateBadges({
        progression: studentProgression,
        entries: journalEntries,
        submissions: studentSubmissions,
        streakCount: weeklyKpiSummary.effectiveStreakCount,
      }),
    [
      studentProgression,
      journalEntries,
      studentSubmissions,
      weeklyKpiSummary.effectiveStreakCount,
    ]
  );

  const pinnedShowcaseMeta = useMemo(() => {
    const pinnedTitle = rewardState.pinnedTitleId
      ? studentGradeKnowledge.titles.find(
          (t) => t.id === rewardState.pinnedTitleId && t.tier !== 'locked'
        ) ?? null
      : null;
    const pinnedBadge = rewardState.pinnedCertBadgeId
      ? studentCertificateBadges.find(
          (b) => b.id === rewardState.pinnedCertBadgeId && b.tier !== 'locked'
        ) ?? null
      : null;

    return {
      pinnedTitleLabel: pinnedTitle ? pinnedTitle.displayTitle : null,
      pinnedTitleTier:
        pinnedTitle && pinnedTitle.tier !== 'locked' ? pinnedTitle.tier : null,
      pinnedCertBadgeLabel: pinnedBadge ? pinnedBadge.title : null,
      pinnedCertBadgeTier:
        pinnedBadge && pinnedBadge.tier !== 'locked' ? pinnedBadge.tier : null,
      pinnedCertBadgeEmoji: pinnedBadge ? pinnedBadge.emoji : null,
    };
  }, [
    rewardState.pinnedTitleId,
    rewardState.pinnedCertBadgeId,
    studentGradeKnowledge,
    studentCertificateBadges,
  ]);

  const totalUnlockedAchievementsCount = useMemo(
    () =>
      studentProgression.badges.filter((b) => b.unlocked).length +
      studentCertificateBadges.filter((b) => b.tier !== 'locked').length +
      studentGradeKnowledge.titles.filter((t) => t.tier !== 'locked').length,
    [studentProgression.badges, studentCertificateBadges, studentGradeKnowledge.titles]
  );

  const prevStudentPageRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevStudentPageRef.current === null) {
      prevStudentPageRef.current = studentPage;
      return;
    }
    if (prevStudentPageRef.current !== studentPage) {
      prevStudentPageRef.current = studentPage;
      if (phase !== 'taking' && effectiveTheme === 'tet') {
        triggerTetBloom();
      }
    }
  }, [studentPage, phase, effectiveTheme, triggerTetBloom]);

  const milestoneBloomRef = useRef<{
    studentKey: string;
    hydrated: boolean;
    level: number;
    unlockedCount: number;
  }>({
    studentKey: '',
    hydrated: false,
    level: 1,
    unlockedCount: 0,
  });

  useEffect(() => {
    if (journalLoading || !journalHasHydratedOnce) return;
    const currentLevel = studentProgression.currentRank.level;
    const currentUnlocked = totalUnlockedAchievementsCount;
    const prev = milestoneBloomRef.current;

    if (!prev.hydrated || prev.studentKey !== studentJournalKey) {
      milestoneBloomRef.current = {
        studentKey: studentJournalKey,
        hydrated: true,
        level: currentLevel,
        unlockedCount: currentUnlocked,
      };
      return;
    }

    if (currentLevel > prev.level || currentUnlocked > prev.unlockedCount) {
      triggerTetBloom();
    }

    milestoneBloomRef.current = {
      studentKey: studentJournalKey,
      hydrated: true,
      level: currentLevel,
      unlockedCount: currentUnlocked,
    };
  }, [
    journalLoading,
    journalHasHydratedOnce,
    studentJournalKey,
    studentProgression.currentRank.level,
    totalUnlockedAchievementsCount,
    triggerTetBloom,
  ]);

  // Record today's login activity & sync canonical Firestore-derived XP + Streak snapshot to classRoster
  useEffect(() => {
    if (isTeacherPreview || isGuestMode) return;
    const cleanName = studentName.trim();
    if (!cleanName || !journalHasHydratedOnce) return;
    if (!loadedRoster || loadedRoster.teacherId === 'sample_teacher') return;
    if (rosterEpochIsNewer) return;

    const timer = window.setTimeout(() => {
      const unlockedBadgeIds = studentProgression.badges
        .filter((b) => b.unlocked)
        .map((b) => b.id);
      const voucherSummaries = rewardState.vouchers.slice(0, 10).map((v) => ({
        code: v.code,
        title: v.title,
      }));

      const authoritativeStreak = resolveActiveStreakDisplay(
        rewardState.streak,
        rewardState.lastActiveDate
      );
      const mergedStreakSnapshot = Math.max(canonicalMetrics.streak, authoritativeStreak);
      const mergedActiveDates = rewardState.lastActiveDate
        ? Array.from(new Set([...canonicalMetrics.activeDates, rewardState.lastActiveDate]))
            .sort()
            .slice(-60)
        : canonicalMetrics.activeDates;

      void syncStudentActivityToRoster({
        joinCode: loadedRoster.joinCode,
        entryId: matchedRosterEntry?.id,
        studentCode: resolvedStudentCode || matchedRosterEntry?.studentCode,
        studentName: matchedRosterEntry?.fullName || cleanName,
        activeDates: mergedActiveDates,
        weeklyKey: bonusXpTracker.weekKey,
        weeklyBonusXp: canonicalMetrics.weeklyBonusXp,
        totalBonusXp: canonicalMetrics.totalBonusXp,
        totalXpSnapshot: canonicalMetrics.totalXp,
        weeklyXpSnapshot: canonicalMetrics.weeklyXp,
        levelSnapshot: canonicalMetrics.level,
        streakSnapshot: mergedStreakSnapshot,
        lastActiveDate: rewardState.lastActiveDate || null,
        equippedFrameId: rewardState.equippedFrameId || null,
        avatarConfig: rewardState.avatarConfig || null,
        unlockedFrameIds: rewardState.unlockedFrameIds,
        unlockedBadgeIds,
        doubleXpCards: rewardState.doubleXpCards,
        voucherSummaries,
        pinnedTitleLabel: pinnedShowcaseMeta.pinnedTitleLabel,
        pinnedTitleTier: pinnedShowcaseMeta.pinnedTitleTier,
        pinnedCertBadgeLabel: pinnedShowcaseMeta.pinnedCertBadgeLabel,
        pinnedCertBadgeTier: pinnedShowcaseMeta.pinnedCertBadgeTier,
        pinnedCertBadgeEmoji: pinnedShowcaseMeta.pinnedCertBadgeEmoji,
        awardedTheoryIds: canonicalMetrics.cleanTheoryIds,
        awardedChapterIds: canonicalMetrics.cleanChapterIds,
        awardedLabIds: canonicalMetrics.cleanLabIds,
        solvedLabIds: canonicalMetrics.cleanSolvedLabIds,
        practiceXpTotal: canonicalExtraXp.practiceXpTotal,
        practiceXpWeekKey: canonicalExtraXp.practiceXpWeekKey,
        practiceXpThisWeek: canonicalExtraXp.practiceXpThisWeek,
        claimedQuestXpTotal: canonicalExtraXp.claimedQuestXpTotal,
        claimedQuestWeekKey: canonicalExtraXp.claimedQuestWeekKey,
        claimedQuestXpThisWeek: canonicalExtraXp.claimedQuestXpThisWeek,
        videoXpTotal: canonicalExtraXp.videoXpTotal,
        videoXpWeekKey: canonicalExtraXp.videoXpWeekKey,
        videoXpThisWeek: canonicalExtraXp.videoXpThisWeek,
        awardedVideoIds: canonicalVideoIds,
        doubleXpSubmissionIds: canonicalDoubleXpIds,
        clientXpResetEpoch: rewardState.xpResetEpoch || 0,
      });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    isTeacherPreview,
    isGuestMode,
    studentName,
    journalHasHydratedOnce,
    loadedRoster,
    rosterEpochIsNewer,
    matchedRosterEntry,
    resolvedStudentCode,
    canonicalMetrics,
    canonicalExtraXp,
    canonicalVideoIds,
    canonicalDoubleXpIds,
    bonusXpTracker.weekKey,
    studentProgression.badges,
    rewardState.equippedFrameId,
    rewardState.avatarConfig,
    rewardState.unlockedFrameIds,
    rewardState.doubleXpCards,
    rewardState.vouchers,
    rewardState.xpResetEpoch,
    rewardState.streak,
    rewardState.lastActiveDate,
    pinnedShowcaseMeta,
  ]);

  const handleOpenMysteryBox = useCallback(
    (boxId: string) => {
      const outcome = openPendingMysteryBox(studentJournalKey, boxId);
      if (outcome) {
        persistAndSyncRewards(outcome.state);
        triggerTetBloom();
      }
      return outcome;
    },
    [studentJournalKey, persistAndSyncRewards, triggerTetBloom]
  );

  const handleToggleDoubleXpArmed = useCallback(
    (armed: boolean) => {
      const next = toggleDoubleXpArmed(studentJournalKey, armed);
      persistAndSyncRewards(next);
    },
    [studentJournalKey, persistAndSyncRewards]
  );

  const handleEquipFrame = useCallback(
    (frameId: string | null) => {
      const next = equipStudentNameFrame(studentJournalKey, frameId);
      persistAndSyncRewards(next);
    },
    [studentJournalKey, persistAndSyncRewards]
  );

  const handlePinShowcase = useCallback(
    (patch: { pinnedTitleId?: string | null; pinnedCertBadgeId?: string | null }) => {
      const next = pinStudentDisplayShowcase(studentJournalKey, patch);
      persistAndSyncRewards(next);
    },
    [studentJournalKey, persistAndSyncRewards]
  );

  const handleSaveAvatarConfig = useCallback(
    async (config: AvatarConfig) => {
      const cleanPayload = toFirestoreAvatarPayload(config);
      const next = saveStudentAvatarPreference(studentJournalKey, config);
      setRewardState(next);

      if (user?.uid && !isTeacherPreview && !isGuestMode) {
        await saveStudentAvatarConfigToProfile(
          user.uid,
          cleanPayload,
          JSON.stringify(next)
        );
      }

      if (loadedRoster && loadedRoster.teacherId !== 'sample_teacher' && !isTeacherPreview && !isGuestMode) {
        const cleanName = studentName.trim();
        void syncStudentActivityToRoster({
          joinCode: loadedRoster.joinCode,
          entryId: matchedRosterEntry?.id,
          studentCode: resolvedStudentCode || matchedRosterEntry?.studentCode,
          studentName: matchedRosterEntry?.fullName || cleanName,
          activeDates: canonicalMetrics.activeDates,
          weeklyKey: bonusXpTracker.weekKey,
          weeklyBonusXp: canonicalMetrics.weeklyBonusXp,
          totalBonusXp: canonicalMetrics.totalBonusXp,
          totalXpSnapshot: canonicalMetrics.totalXp,
          weeklyXpSnapshot: canonicalMetrics.weeklyXp,
          levelSnapshot: canonicalMetrics.level,
          streakSnapshot: Math.max(
            canonicalMetrics.streak,
            resolveActiveStreakDisplay(next.streak, next.lastActiveDate)
          ),
          lastActiveDate: next.lastActiveDate || null,
          equippedFrameId: next.equippedFrameId || null,
          avatarConfig: cleanPayload,
          unlockedFrameIds: next.unlockedFrameIds,
          doubleXpCards: next.doubleXpCards,
          practiceXpTotal: canonicalExtraXp.practiceXpTotal,
          practiceXpWeekKey: canonicalExtraXp.practiceXpWeekKey,
          practiceXpThisWeek: canonicalExtraXp.practiceXpThisWeek,
          claimedQuestXpTotal: canonicalExtraXp.claimedQuestXpTotal,
          claimedQuestWeekKey: canonicalExtraXp.claimedQuestWeekKey,
          claimedQuestXpThisWeek: canonicalExtraXp.claimedQuestXpThisWeek,
          videoXpTotal: canonicalExtraXp.videoXpTotal,
          videoXpWeekKey: canonicalExtraXp.videoXpWeekKey,
          videoXpThisWeek: canonicalExtraXp.videoXpThisWeek,
          awardedVideoIds: canonicalVideoIds,
          doubleXpSubmissionIds: canonicalDoubleXpIds,
          clientXpResetEpoch: next.xpResetEpoch || 0,
        });
      }
    },
    [
      studentJournalKey,
      user?.uid,
      isTeacherPreview,
      isGuestMode,
      loadedRoster,
      matchedRosterEntry,
      resolvedStudentCode,
      studentName,
      bonusXpTracker.weekKey,
      canonicalMetrics,
      canonicalExtraXp,
      canonicalVideoIds,
      canonicalDoubleXpIds,
    ]
  );

  const equippedNameFrame = useMemo(
    () => getNameFrameMeta(rewardState.equippedFrameId),
    [rewardState.equippedFrameId]
  );

  const verifyStudentCode = async (rawCode?: string) => {
    const code = normalizeStudentCode(rawCode ?? studentCodeInput);
    if (!code) {
      setVerifiedStudent(null);
      setStudentCodeError(
        'Vui lòng nhập Mã học sinh tương ứng để làm bài không cần đăng nhập.'
      );
      return null;
    }

    setVerifyingCode(true);
    setStudentCodeError(null);
    try {
      const candidateTeachers = [
        ...(selectedExam ? [selectedExam.teacherId] : []),
        ...availableExams.map((e) => e.teacherId),
      ];
      const hit = await lookupStudentByCode(code, candidateTeachers);
      if (!hit) {
        setVerifiedStudent(null);
        setStudentName('');
        setClassName('');
        setStudentCodeError(
          `Không tìm thấy Mã học sinh "${code}" trong danh sách lớp. Vui lòng kiểm tra lại (ví dụ: HS1201) hoặc đăng nhập Google.`
        );
        return null;
      }

      setVerifiedStudent(hit);
      setStudentCodeInput(hit.studentCode);
      setStudentName(hit.studentName);
      setClassName(hit.className);
      setStudentCodeError(null);

      // Hydrate matching ClassRoster + ClassRosterEntry so PIN status is known
      const rosterMatch = await lookupClassRosterForStudent({
        classId: hit.classId,
        teacherId: hit.teacherId,
        studentCode: hit.studentCode,
        studentName: hit.studentName,
      });
      if (rosterMatch) {
        setLoadedRoster(rosterMatch.roster);
        if (rosterMatch.entry) {
          setSelectedRosterEntry(rosterMatch.entry);
        }
      }

      // Auto-select matching exam assigned to this student's class & grade
      if (hit.teacherId !== 'sample_teacher') {
        const hitGrade =
          (rosterMatch ? inferRosterGrade(rosterMatch.roster, teacherClasses) : null) ||
          normalizeGradeKey(hit.className);
        const classMatchExam = availableExams.find((e) => {
          if (e.teacherId !== hit.teacherId) return false;
          if (!isExamAssignedToClass(e, { classId: hit.classId, className: hit.className }, { strict: true })) {
            return false;
          }
          const exGrade = inferExamGrade(e, teacherClasses);
          return !hitGrade || !exGrade || exGrade === hitGrade;
        });
        setSelectedExam(classMatchExam || null);
      }
      return hit;
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleSelectRosterStudent = (
    entry: ClassRosterEntry,
    rosterOverride?: ClassRoster
  ) => {
    const activeRoster = rosterOverride || loadedRoster;
    if (!activeRoster) return;
    setSelectedRosterEntry(entry);
    setStudentName(entry.fullName);
    setClassName(activeRoster.className);
    setClassLookupError(null);

    if (entry.studentCode) {
      setStudentCodeInput(entry.studentCode);
      setVerifiedStudent({
        studentCode: entry.studentCode,
        studentName: entry.fullName,
        classId: activeRoster.classId,
        className: activeRoster.className,
        teacherId: activeRoster.teacherId,
      });
    } else {
      setVerifiedStudent(null);
    }
  };

  const lookupClassByCode = async (rawCode?: string) => {
    const code = normalizeJoinCode(rawCode ?? classCodeInput);
    if (code.length < 3) {
      setLoadedRoster(null);
      setSelectedRosterEntry(null);
      setClassLookupError('Vui lòng nhập Mã lớp hợp lệ (tối thiểu 3 ký tự, VD: LY12A1).');
      return null;
    }

    setLookingUpClass(true);
    setClassLookupError(null);
    try {
      const hit = await lookupClassRosterByJoinCode(code);
      if (!hit) {
        setLoadedRoster(null);
        setSelectedRosterEntry(null);
        setClassLookupError(
          `Không tìm thấy lớp học có mã "${code}". Vui lòng kiểm tra lại Mã lớp từ thầy cô (hoặc thử mã mẫu: LY12A1).`
        );
        return null;
      }

      setLoadedRoster(hit);
      setClassCodeInput(hit.joinCode);
      setClassName(hit.className);
      setRosterSearch('');
      setClassLookupError(null);

      // Auto-select canonical matching student (preferring G... code when names/emails match)
      const matchedEntry =
        findMatchingEntryInRoster(hit, {
          uid: user?.uid,
          email: user?.email,
          studentCode: studentCodeInput,
          studentName: user?.displayName,
        }) || null;

      if (matchedEntry) {
        handleSelectRosterStudent(matchedEntry, hit);
      } else {
        setSelectedRosterEntry(null);
        if (!user) {
          setStudentName('');
          setVerifiedStudent(null);
        }
      }

      if (hit.teacherId !== 'sample_teacher') {
        const hitGrade = inferRosterGrade(hit, teacherClasses);
        const classMatchExam = availableExams.find((e) => {
          if (e.teacherId !== hit.teacherId) return false;
          if (!isExamAssignedToClass(e, { classId: hit.classId, className: hit.className }, { strict: true })) {
            return false;
          }
          const exGrade = inferExamGrade(e, teacherClasses);
          return !hitGrade || !exGrade || exGrade === hitGrade;
        });
        setSelectedExam(classMatchExam || null);
      }
      setExamCodeLookupError(null);

      return hit;
    } finally {
      setLookingUpClass(false);
    }
  };

  const applyMatchedGoogleStudent = useCallback(
    (
      roster: ClassRoster,
      entry: ClassRosterEntry | null,
      fallbackName: string,
      source: 'users' | 'classRosters'
    ) => {
      const resolvedName = entry?.fullName || fallbackName || user?.displayName || '';
      setLoadedRoster(roster);
      setClassCodeInput(roster.joinCode);
      setSelectedRosterEntry(entry);
      setStudentName(resolvedName);
      setClassName(roster.className);
      setEntryMode('class');
      setClassLookupError(null);
      setBindError(null);

      if (entry?.studentCode) {
        setStudentCodeInput(entry.studentCode);
        setVerifiedStudent({
          studentCode: entry.studentCode,
          studentName: resolvedName,
          classId: roster.classId,
          className: roster.className,
          teacherId: roster.teacherId,
        });
      } else {
        setVerifiedStudent(null);
      }

      if (roster.teacherId !== 'sample_teacher') {
        const rosterGrade = inferRosterGrade(roster, teacherClasses);
        const classMatchExam = availableExams.find((e) => {
          if (e.teacherId !== roster.teacherId) return false;
          if (!isExamAssignedToClass(e, { classId: roster.classId, className: roster.className }, { strict: true })) {
            return false;
          }
          const exGrade = inferExamGrade(e, teacherClasses);
          return !rosterGrade || !exGrade || exGrade === rosterGrade;
        });
        setSelectedExam(classMatchExam || null);
      }
      setExamCodeLookupError(null);

      setGoogleMatchSource(source);
      setGoogleBindState('matched');
    },
    [availableExams, teacherClasses, user?.displayName]
  );

  const selectBindRoster = useCallback(
    (roster: ClassRoster, hintName = '') => {
      setBindRoster(roster);
      setBindJoinCodeInput(roster.joinCode);
      setBindRosterSearch('');
      setBindError(null);

      const entries = roster.studentEntries || [];
      if (entries.length === 0) {
        setBindSelectedEntry(null);
        setBindCustomName((prev) => (prev.trim() ? prev : user?.displayName || ''));
        return;
      }

      // Only pre-select automatically if linked by uid/email OR strict 100% full name match (not already bound to another uid)
      const identityHit = findMatchingEntryInRoster(roster, {
        uid: user?.uid,
        email: user?.email,
      });
      const strictNameHit = !identityHit
        ? findMatchingEntryInRoster(roster, {
            studentName: hintName || user?.displayName,
            strictNameOnly: true,
          })
        : null;
      const candidate = identityHit || strictNameHit;
      const boundToOtherUid = Boolean(
        candidate?.linkedUid && user?.uid && candidate.linkedUid !== user.uid
      );

      if (candidate && !boundToOtherUid) {
        setBindSelectedEntry(candidate);
        setBindCustomName(candidate.fullName);
      } else {
        setBindSelectedEntry(null);
      }
    },
    [user?.displayName, user?.email, user?.uid]
  );

  const handleFindBindRosterByCode = useCallback(
    async (rawCode?: string) => {
      const code = normalizeJoinCode(rawCode ?? bindJoinCodeInput);
      if (code.length < 3) {
        setBindError('Vui lòng nhập Mã lớp hợp lệ (tối thiểu 3 ký tự, VD: LY12A1).');
        return null;
      }
      setBindLookupLoading(true);
      setBindError(null);
      try {
        const hit = await lookupClassRosterByJoinCode(code);
        if (!hit) {
          setBindError(`Không tìm thấy lớp học có mã "${code}". Vui lòng kiểm tra lại Mã lớp từ thầy cô.`);
          return null;
        }
        setOpenRosters((prev) => {
          const exists = prev.some((r) => normalizeJoinCode(r.joinCode) === normalizeJoinCode(hit.joinCode));
          return exists ? prev.map((r) => (normalizeJoinCode(r.joinCode) === normalizeJoinCode(hit.joinCode) ? hit : r)) : [hit, ...prev];
        });
        selectBindRoster(hit, user?.displayName || '');
        return hit;
      } finally {
        setBindLookupLoading(false);
      }
    },
    [bindJoinCodeInput, selectBindRoster, user?.displayName]
  );

  const handleSaveGoogleBinding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isTeacherPreview || savingBinding) return;

    let targetRoster = bindRoster;
    if (!targetRoster && bindJoinCodeInput.trim().length >= 3) {
      targetRoster = await handleFindBindRosterByCode(bindJoinCodeInput);
    }
    if (!targetRoster) {
      setBindError('Vui lòng chọn lớp từ danh sách hoặc nhập đúng Mã lớp.');
      return;
    }

    const hasRosterStudents = (targetRoster.studentEntries || []).length > 0;
    const chosenEntry = hasRosterStudents ? bindSelectedEntry : null;
    const typedName = bindCustomName.trim();

    if (hasRosterStudents && !chosenEntry) {
      setBindError(
        'Vui lòng bấm chọn đúng Họ và tên của bạn trong danh sách lớp để liên kết với mã học sinh (G...).'
      );
      return;
    }
    if (
      chosenEntry &&
      chosenEntry.linkedUid &&
      chosenEntry.linkedUid !== user.uid
    ) {
      setBindError(
        `Hồ sơ "${chosenEntry.fullName}" đã được liên kết với một tài khoản Google khác. Vui lòng chọn đúng tên của bạn hoặc báo thầy/cô hỗ trợ.`
      );
      return;
    }
    if (!hasRosterStudents && !typedName) {
      setBindError('Vui lòng nhập đầy đủ Họ và tên của bạn.');
      return;
    }

    setSavingBinding(true);
    setBindError(null);
    try {
      const saved = await bindGoogleStudentToClass({
        user,
        roster: targetRoster,
        selectedEntry: chosenEntry,
        customFullName: typedName,
      });
      setOpenRosters((prev) => {
        const normCode = normalizeJoinCode(saved.roster.joinCode);
        const exists = prev.some((r) => normalizeJoinCode(r.joinCode) === normCode);
        return exists
          ? prev.map((r) => (normalizeJoinCode(r.joinCode) === normCode ? saved.roster : r))
          : [saved.roster, ...prev];
      });
      applyMatchedGoogleStudent(saved.roster, saved.entry, saved.entry.fullName, 'users');
    } catch (err) {
      setBindError(extractFriendlyFirestoreError(err));
    } finally {
      setSavingBinding(false);
    }
  };

  useEffect(() => {
    if (!user || isTeacherPreview) {
      matchedUidRef.current = null;
      setGoogleBindState('idle');
      setGoogleMatchSource(null);
      return;
    }
    if (matchedUidRef.current === user.uid) return;

    let active = true;
    matchedUidRef.current = user.uid;
    setGoogleBindState('checking');
    setBindError(null);

    resolveGoogleStudentClassMatch(user)
      .then((res) => {
        if (!active) return;
        setOpenRosters(res.openRosters);
        if (res.matched && res.roster) {
          applyMatchedGoogleStudent(
            res.roster,
            res.entry,
            res.studentName,
            res.source || 'classRosters'
          );
          return;
        }

        setGoogleMatchSource(null);
        setBindCustomName(res.studentName || user.displayName || '');
        const initCode = normalizeJoinCode(initialClassCode);
        const preselected =
          res.roster ||
          (initCode
            ? res.openRosters.find((r) => normalizeJoinCode(r.joinCode) === initCode) || null
            : null) ||
          (res.openRosters.length === 1 ? res.openRosters[0] : null);

        if (preselected) {
          selectBindRoster(preselected, user.displayName || '');
        } else if (initCode.length >= 3) {
          setBindJoinCodeInput(initCode);
          void lookupClassRosterByJoinCode(initCode).then((found) => {
            if (!active) return;
            if (found) {
              selectBindRoster(found, user.displayName || '');
            } else {
              setBindRoster(null);
              setBindSelectedEntry(null);
            }
          });
        } else {
          setBindRoster(null);
          setBindSelectedEntry(null);
        }
        setGoogleBindState('needs_binding');
      })
      .catch((err) => {
        if (!active) return;
        setBindError(extractFriendlyFirestoreError(err));
        setBindCustomName(user.displayName || '');
        setGoogleBindState('needs_binding');
      });

    return () => {
      active = false;
    };
  }, [
    user,
    isTeacherPreview,
    initialClassCode,
    applyMatchedGoogleStudent,
    selectBindRoster,
  ]);

  useEffect(() => {
    if ((!user || isTeacherPreview) && initialClassCode && availableExams.length > 0 && !loadedRoster) {
      void lookupClassByCode(initialClassCode);
    } else if (!user && initialStudentCode && availableExams.length > 0 && !verifiedStudent) {
      void verifyStudentCode(initialStudentCode);
    }
  }, [user, isTeacherPreview, initialClassCode, initialStudentCode, availableExams]);

  const activeStudentClass =
    entryMode === 'class' && loadedRoster
      ? {
          teacherId: loadedRoster.teacherId,
          classId: loadedRoster.classId,
          className: loadedRoster.className,
        }
      : entryMode === 'code' && verifiedStudent
        ? {
            teacherId: verifiedStudent.teacherId,
            classId: verifiedStudent.classId,
            className: verifiedStudent.className,
          }
        : entryMode === 'manual' && className.trim()
          ? (() => {
              const matched = selectableClassRosters.find(
                (r) => r.className.trim().toLowerCase() === className.trim().toLowerCase()
              );
              return {
                teacherId: matched?.teacherId,
                classId: matched?.classId,
                className: matched?.className || className.trim(),
              };
            })()
          : null;

  const isRealTeacherClass =
    Boolean(activeStudentClass?.teacherId) &&
    activeStudentClass?.teacherId !== 'sample_teacher';

  const activeStudentGrade = useMemo<GradeKey | null>(() => {
    if (loadedRoster) {
      return inferRosterGrade(loadedRoster, teacherClasses);
    }
    if (verifiedStudent) {
      const matched = teacherClasses.find(
        (c) =>
          (verifiedStudent.classId && c.id === verifiedStudent.classId) ||
          c.name.trim().toLowerCase() === verifiedStudent.className.trim().toLowerCase()
      );
      if (matched) {
        return inferClassGrade(matched) || normalizeGradeKey(verifiedStudent.className);
      }
      return normalizeGradeKey(verifiedStudent.className);
    }
    if (activeStudentClass?.className) {
      return normalizeGradeKey(activeStudentClass.className);
    }
    return null;
  }, [loadedRoster, verifiedStudent, teacherClasses, activeStudentClass]);

  useEffect(() => {
    if (activeStudentGrade) {
      setSetupGradeFilter(activeStudentGrade);
    }
  }, [activeStudentGrade]);

  const rosterCountsByGrade = useMemo(() => {
    const counts: Record<GradeKey, number> = { '10': 0, '11': 0, '12': 0 };
    selectableClassRosters.forEach((r) => {
      const g = inferRosterGrade(r, teacherClasses);
      if (g) counts[g] += 1;
    });
    return counts;
  }, [selectableClassRosters, teacherClasses]);

  const filteredSetupRosters = useMemo(() => {
    if (setupGradeFilter === 'all') return selectableClassRosters;
    return selectableClassRosters.filter(
      (r) => inferRosterGrade(r, teacherClasses) === setupGradeFilter
    );
  }, [selectableClassRosters, setupGradeFilter, teacherClasses]);

  const filteredBindRosters = useMemo(() => {
    if (bindGradeFilter === 'all') return openRosters;
    return openRosters.filter(
      (r) => inferRosterGrade(r, teacherClasses) === bindGradeFilter
    );
  }, [openRosters, bindGradeFilter, teacherClasses]);

  const displayedExams = useMemo(() => {
    if (!activeStudentClass) return [];
    const targetGrade = activeStudentGrade || (setupGradeFilter !== 'all' ? setupGradeFilter : null);
    return availableExams.filter((ex) => {
      if (isRealTeacherClass) {
        if (ex.teacherId !== activeStudentClass.teacherId) return false;
        const assigned = isExamAssignedToClass(
          ex,
          {
            classId: activeStudentClass.classId,
            className: activeStudentClass.className,
          },
          { strict: true }
        );
        if (!assigned) return false;
      } else {
        // Sample/manual class without real teacherId: allow sample teacher exams or explicitly assigned exams only
        if (ex.teacherId !== 'sample_teacher') {
          const assigned = isExamAssignedToClass(
            ex,
            {
              classId: activeStudentClass.classId,
              className: activeStudentClass.className,
            },
            { strict: true }
          );
          if (!assigned) return false;
        } else if (isExamRestrictedToClasses(ex)) {
          const assigned = isExamAssignedToClass(
            ex,
            {
              classId: activeStudentClass.classId,
              className: activeStudentClass.className,
            },
            { strict: false }
          );
          if (!assigned) return false;
        }
      }

      if (targetGrade) {
        const exGrade = inferExamGrade(ex, teacherClasses);
        if (exGrade && exGrade !== targetGrade) return false;
      }
      return true;
    });
  }, [
    activeStudentClass,
    activeStudentGrade,
    setupGradeFilter,
    availableExams,
    isRealTeacherClass,
    teacherClasses,
  ]);

  const examGradeMismatch = Boolean(
    selectedExam &&
      activeStudentGrade &&
      (() => {
        const exGrade = inferExamGrade(selectedExam, teacherClasses);
        return Boolean(exGrade && exGrade !== activeStudentGrade);
      })()
  );

  const examRestrictedMismatch = Boolean(
    selectedExam &&
      activeStudentClass &&
      (examGradeMismatch ||
        (isRealTeacherClass &&
          (selectedExam.teacherId !== activeStudentClass.teacherId ||
            !isExamAssignedToClass(
              selectedExam,
              {
                classId: activeStudentClass.classId,
                className: activeStudentClass.className,
              },
              { strict: true }
            ))) ||
        (selectedExam.teacherId !== 'sample_teacher' &&
          !isRealTeacherClass &&
          !isExamAssignedToClass(
            selectedExam,
            {
              classId: activeStudentClass.classId,
              className: activeStudentClass.className,
            },
            { strict: true }
          )) ||
        (isExamRestrictedToClasses(selectedExam) &&
          !isExamAssignedToClass(selectedExam, {
            classId: activeStudentClass.classId,
            className: activeStudentClass.className,
          })))
  );

  const officialAttemptsByExamId = useMemo(() => {
    const map = new Map<string, number>();
    journalEntries.forEach((entry) => {
      if (!entry.examId) return;
      if (entry.submissionId && entry.submissionId.startsWith('practice_')) return;
      map.set(entry.examId, (map.get(entry.examId) || 0) + 1);
    });
    return map;
  }, [journalEntries]);

  const selectedExamAvailability = useMemo(() => {
    if (!selectedExam) return null;
    const sourceExam =
      canonicalExamRef.current && canonicalExamRef.current.id === selectedExam.id
        ? canonicalExamRef.current
        : selectedExam;
    return getExamAvailabilityStatus(sourceExam, {
      officialAttemptsUsed: officialAttemptsByExamId.get(sourceExam.id) || 0,
      isWrongClass: examRestrictedMismatch,
    });
  }, [selectedExam, officialAttemptsByExamId, examRestrictedMismatch]);

  useEffect(() => {
    if (phase !== 'setup') return;
    if (
      initialExamCode &&
      selectedExam &&
      selectedExam.examCode.toLowerCase() === initialExamCode.toLowerCase() &&
      !activeStudentClass
    ) {
      return;
    }
    if (!activeStudentClass) {
      if (selectedExam && !initialExamCode) {
        setSelectedExam(null);
      }
      return;
    }
    const stillValid = selectedExam && displayedExams.some((e) => e.id === selectedExam.id);
    if (!stillValid) {
      setSelectedExam(displayedExams[0] || null);
    }
  }, [
    phase,
    activeStudentClass,
    displayedExams,
    selectedExam,
    initialExamCode,
  ]);

  const enterFullscreen = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      setIsFullscreen(Boolean(document.fullscreenElement));
      setNeedsPhotoReturnFullscreen(false);
    } catch {
      // Browser/iframe may restrict fullscreen without direct gesture
    }
  };

  const exitFullscreenSafe = async () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore exit errors
    }
  };

  const beginPhotoCaptureExemption = () => {
    photoExemptRef.current = true;
    if (photoExemptTimerRef.current) {
      window.clearTimeout(photoExemptTimerRef.current);
    }
    // Safety fallback if OS file picker is left open for long
    photoExemptTimerRef.current = window.setTimeout(() => {
      photoExemptRef.current = false;
    }, 60000);
  };

  const endPhotoCaptureExemption = () => {
    window.setTimeout(() => {
      photoExemptRef.current = false;
      if (photoExemptTimerRef.current) {
        window.clearTimeout(photoExemptTimerRef.current);
        photoExemptTimerRef.current = null;
      }
      if (!document.fullscreenElement && phaseRef.current === 'taking') {
        setNeedsPhotoReturnFullscreen(true);
      }
    }, 1200);
  };

  const recordViolation = () => {
    if (phaseRef.current !== 'taking' || isSubmittingRef.current) return;
    if (isPracticeModeRef.current) return;
    if (photoExemptRef.current) return;

    const now = Date.now();
    if (now - lastViolationAtRef.current < 1500) return;
    lastViolationAtRef.current = now;

    const nextCount = violationCountRef.current + 1;
    violationCountRef.current = nextCount;
    setViolationCount(nextCount);
    setViolationBanner(true);

    if (nextCount > MAX_ALLOWED_EXITS) {
      setShowViolationModal(false);
      handleSubmitRef.current(
        nextCount,
        `Bài thi đã bị ép buộc nộp tự động do bạn đã thoát khỏi chế độ toàn màn hình / cửa sổ làm bài ${nextCount} lần (vượt quá giới hạn tối đa ${MAX_ALLOWED_EXITS} lần).`
      );
    } else {
      setShowViolationModal(true);
    }
  };

  // Countdown + per-question timer
  useEffect(() => {
    if (phase !== 'taking') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRemainingSeconds((prev) => Math.max(0, prev - 1));
      const activeIds =
        visibleQIdsRef.current.length > 0
          ? visibleQIdsRef.current
          : currentQRef.current
            ? [currentQRef.current]
            : [];
      if (activeIds.length > 0) {
        setQuestionSeconds((prev) => {
          const next = { ...prev };
          activeIds.forEach((id) => {
            next[id] = (next[id] || 0) + 1;
          });
          return next;
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Dedicated auto-submit effect on timeout: runs cleanly after latest render/answer state commits
  useEffect(() => {
    if (
      phase === 'taking' &&
      remainingSeconds <= 0 &&
      !isSubmittingRef.current &&
      !pendingSubmissionBackup &&
      !submissionErrorMsg
    ) {
      void handleSubmitRef.current(
        violationCountRef.current,
        'Hết thời gian làm bài, hệ thống đã tự động thu bài.'
      );
    }
  }, [phase, remainingSeconds, pendingSubmissionBackup, submissionErrorMsg]);

  // Fullscreen + anti-tab-switch + window-blur monitoring (disabled in Mastery Practice Mode)
  useEffect(() => {
    if (phase !== 'taking' || isPracticeMode) return;

    const onVisibility = () => {
      if (document.hidden) {
        recordViolation();
      }
    };

    const onFullscreenChange = () => {
      const activeFs = Boolean(document.fullscreenElement);
      setIsFullscreen(activeFs);
      if (!activeFs && !isSubmittingRef.current) {
        if (photoExemptRef.current) {
          setNeedsPhotoReturnFullscreen(true);
        } else {
          recordViolation();
        }
      }
    };

    const onWindowBlur = () => {
      if (photoExemptRef.current) return;
      // Only record blur when not already handled recently
      recordViolation();
    };

    const onWindowFocus = () => {
      if (photoExemptRef.current) {
        endPhotoCaptureExemption();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('focus', onWindowFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('focus', onWindowFocus);
    };
  }, [phase, isPracticeMode]);

  const resetAndStartExam = async (
    targetExam: Exam,
    opts?: { practiceMode?: boolean; enterFs?: boolean }
  ) => {
    const sourceExam =
      canonicalExamRef.current && canonicalExamRef.current.id === targetExam.id
        ? canonicalExamRef.current
        : targetExam;
    canonicalExamRef.current = sourceExam;
    const willPractice =
      opts?.practiceMode !== undefined ? opts.practiceMode : isPracticeMode;
    const prepared = prepareExamSessionForStudent(sourceExam, {
      includeAllQuestions: willPractice,
    });
    activeExamOptionMapsRef.current = prepared.optionMaps;
    setSelectedExam(prepared.deliveredExam);
    if (opts?.practiceMode !== undefined) {
      setIsPracticeMode(opts.practiceMode);
      setExamModeChoice(opts.practiceMode ? 'practice' : 'exam');
    }
    setPracticeAwardOutcome(null);
    setRemainingSeconds(Math.max(1, prepared.deliveredExam.durationMinutes || 45) * 60);
    setElapsedSeconds(0);
    setViolationCount(0);
    violationCountRef.current = 0;
    lastViolationAtRef.current = 0;
    photoExemptRef.current = false;
    isSubmittingRef.current = false;
    setSubmittedResult(null);
    setForcedReason(null);
    setShowViolationModal(false);
    setNeedsPhotoReturnFullscreen(false);
    setViolationBanner(false);
    setMobilePaletteOpen(false);
    setCurrentIdx(0);
    setMcqSelections({});
    setTfSelections({});
    setShortBoxes({});
    setShortAnswers({});
    setShortAnswerImages({});
    setEssayAiImages({});
    setEssayDriveImages({});
    setEssayPhotoStats({});
    setCompressingPhoto(false);
    setSubmissionErrorMsg(null);
    setShowSubmissionErrorModal(false);
    setPendingSubmissionBackup(null);
    clearPendingSubmissionFromLocalStorage();
    setInstantSaveNotice(null);
    setBackgroundEssayGrading(false);
    setQuestionSeconds({});
    setFlaggedIds(new Set());
    setStudentReview(null);
    setReviewError(null);
    setReviewLoading(false);
    setEssayAutoError(null);
    setRetryingEssayAi(false);
    setPracticeData(null);
    setPracticeError(null);
    setPracticeLoading(false);
    setPracticeHints({});
    setExpandedHintIds(new Set());
    setHintLoadingId(null);
    setHintErrors({});
    setConqueredRetryIds([]);
    setResultTab('all');
    setStudentPage('exam');
    setPhase('taking');
    if (opts?.enterFs) {
      await enterFullscreen();
    }
  };

  const handleRequestPracticeHint = async (question: ExamQuestion) => {
    if (!selectedExam) return;
    if (isGuestMode) {
      setHintErrors((prev) => ({
        ...prev,
        [question.id]:
          'Chế độ Khách đã tắt gợi ý AI để tiết kiệm tài nguyên. Em hãy hoàn thành câu hỏi để xem đáp án và giải thích có sẵn nhé!',
      }));
      setExpandedHintIds((prev) => {
        const next = new Set(prev);
        next.add(question.id);
        return next;
      });
      return;
    }
    if (practiceHints[question.id]) {
      setExpandedHintIds((prev) => {
        const next = new Set(prev);
        if (next.has(question.id)) next.delete(question.id);
        else next.add(question.id);
        return next;
      });
      return;
    }

    setHintLoadingId(question.id);
    setHintErrors((prev) => {
      const next = { ...prev };
      delete next[question.id];
      return next;
    });
    setExpandedHintIds((prev) => {
      const next = new Set(prev);
      next.add(question.id);
      return next;
    });

    try {
      const hint = await generateSolveHintWithAi({
        subject: selectedExam.subject,
        topic: question.topic || selectedExam.topic || selectedExam.title,
        questionType: question.type,
        prompt: question.prompt,
        ...(question.type === 'mcq' && question.options
          ? { options: question.options }
          : {}),
        ...(question.type === 'true_false' && question.statements
          ? { statements: question.statements.map((st) => st.text) }
          : {}),
      });
      setPracticeHints((prev) => ({
        ...prev,
        [question.id]: hint,
      }));
    } catch (err) {
      setHintErrors((prev) => ({
        ...prev,
        [question.id]:
          err instanceof Error ? err.message : 'Chưa tải được gợi ý hướng giải lúc này.',
      }));
    } finally {
      setHintLoadingId(null);
    }
  };

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;

    const chosenPractice = examModeChoice === 'practice';

    if (!chosenPractice) {
      if (entryMode === 'class' && !(isTeacherPreview && !classCodeInput.trim() && studentName.trim())) {
        let activeRoster = loadedRoster;
        if (!activeRoster || normalizeJoinCode(classCodeInput) !== activeRoster.joinCode) {
          if (!classCodeInput.trim()) {
            setClassLookupError('Vui lòng chọn lớp học của bạn từ danh sách thả xuống.');
            return;
          }
          activeRoster = await lookupClassByCode(classCodeInput);
          if (!activeRoster) return;
          if (!user) {
            setClassLookupError('Đã tải danh sách lớp. Vui lòng bấm chọn tên của bạn ở dưới rồi bắt đầu.');
            return;
          }
        }
        if (!selectedRosterEntry && !user) {
          setClassLookupError('Vui lòng bấm chọn đúng họ và tên của bạn trong danh sách lớp.');
          return;
        }
        if (!studentName.trim()) {
          setClassLookupError('Vui lòng chọn tên của bạn trong danh sách lớp.');
          return;
        }
      } else if (entryMode === 'code' && !user) {
        const normalizedInput = normalizeStudentCode(studentCodeInput);
        let activeVerified = verifiedStudent;
        if (!activeVerified || activeVerified.studentCode !== normalizedInput) {
          activeVerified = await verifyStudentCode(studentCodeInput);
        }
        if (!activeVerified) return;
      } else {
        if (!studentName.trim()) {
          setClassLookupError('Vui lòng nhập đầy đủ họ và tên học sinh.');
          return;
        }
        if (!className.trim() && selectableClassRosters.length > 0 && !isTeacherPreview) {
          setClassLookupError('Vui lòng chọn lớp học của bạn từ danh sách thả xuống.');
          return;
        }

        const manualRoster =
          (loadedRoster &&
          (!className.trim() ||
            normalizeFullNameKey(loadedRoster.className) === normalizeFullNameKey(className))
            ? loadedRoster
            : null) ||
          selectableClassRosters.find(
            (r) => normalizeFullNameKey(r.className) === normalizeFullNameKey(className)
          ) ||
          null;
        if (manualRoster) {
          const manualEntryMatch = findMatchingEntryInRoster(manualRoster, {
            uid: user?.uid,
            email: user?.email,
            studentCode: studentCodeInput,
            studentName,
          });
          setLoadedRoster(manualRoster);
          setClassCodeInput(manualRoster.joinCode);
          setClassName(manualRoster.className);
          if (manualEntryMatch) {
            setSelectedRosterEntry(manualEntryMatch);
            setStudentName(manualEntryMatch.fullName);
            if (manualEntryMatch.studentCode) {
              setStudentCodeInput(manualEntryMatch.studentCode);
              setVerifiedStudent({
                studentCode: manualEntryMatch.studentCode,
                studentName: manualEntryMatch.fullName,
                classId: manualRoster.classId,
                className: manualRoster.className,
                teacherId: manualRoster.teacherId,
              });
            }
            if (user && !isTeacherPreview) {
              void bindGoogleStudentToClass({
                user,
                roster: manualRoster,
                selectedEntry: manualEntryMatch,
                customFullName: manualEntryMatch.fullName,
              }).catch(() => {});
            }
          }
        }
      }

      const availStatus = getExamAvailabilityStatus(selectedExam, {
        officialAttemptsUsed: officialAttemptsByExamId.get(selectedExam.id) || 0,
        isWrongClass: examRestrictedMismatch,
      });
      if (!availStatus.canTakeExam && !isTeacherPreview) {
        setClassLookupError(availStatus.message);
        return;
      }
    } else if (!studentName.trim()) {
      setStudentName(user?.displayName || 'Học sinh tự luyện');
    }

    if (chosenPractice && practiceGameMode !== 'classic') {
      setSetupGameError(null);
      const fullPracticeExam =
        canonicalExamRef.current && canonicalExamRef.current.id === selectedExam.id
          ? canonicalExamRef.current
          : selectedExam;
      const essayQuestions = fullPracticeExam.questions.filter((q) => q.type === 'essay');
      if (essayQuestions.length === 0) {
        setActiveSetupGame({
          exam: fullPracticeExam,
          mode: practiceGameMode,
          essayVariants: {},
        });
        return;
      }

      setPreparingSetupGame(true);
      try {
        const converted = await ensureEssayGameVariants({
          examId: fullPracticeExam.id,
          subject: fullPracticeExam.subject || 'Vật lí',
          essayQuestions,
          isGuestMode,
        });
        const autoCount = fullPracticeExam.questions.length - essayQuestions.length;
        const convertedCount = Object.keys(converted.variantsByQuestionId).length;
        if (autoCount + convertedCount === 0) {
          setSetupGameError(
            converted.errorMessage ||
              'Chưa thể chuyển đổi câu tự luận để chơi nhanh lúc này. Em có thể chọn Cổ điển để làm ngay nhé!'
          );
          return;
        }
        setActiveSetupGame({
          exam: fullPracticeExam,
          mode: practiceGameMode,
          essayVariants: converted.variantsByQuestionId,
          convertWarning:
            converted.failedCount > 0
              ? isGuestMode
                ? `Chế độ Khách bỏ qua ${converted.failedCount} câu tự luận chưa có sẵn bản chơi nhanh để tiết kiệm tài nguyên AI. Em có thể chọn Cổ điển để xem lời giải mẫu!`
                : `Có ${converted.failedCount} câu tự luận tạm chưa chuyển đổi được nên được bỏ qua trong lượt chơi này.`
              : undefined,
        });
      } finally {
        setPreparingSetupGame(false);
      }
      return;
    }

    setActiveSetupGame(null);
    await resetAndStartExam(selectedExam, {
      practiceMode: chosenPractice,
      enterFs: !chosenPractice,
    });
  };

  const fetchStudentReview = async (
    exam: Exam,
    answers: StudentAnswer[],
    totalScore: number,
    maxScore: number,
    durationSeconds: number,
    submissionIdForCache?: string
  ) => {
    setReviewLoading(true);
    setReviewError(null);
    try {
      const questionResults = exam.questions.map((q, idx) => {
        const a = answers[idx];
        return {
          index: q.index,
          type: q.type,
          promptSnippet: q.prompt.slice(0, 140),
          score: a?.score ?? 0,
          maxScore: q.maxScore,
          isCorrect: Boolean(a?.isCorrect),
          timeSpentSeconds: a?.timeSpentSeconds ?? 0,
          ...(a?.aiFeedback ? { aiBaremFeedback: a.aiFeedback.slice(0, 260) } : {}),
        };
      });

      const data = await generateStudentReviewWithAi({
        studentName: studentName.trim() || 'em',
        subject: exam.subject,
        examTitle: exam.title,
        totalScore,
        maxScore,
        durationSeconds,
        questionResults,
      });
      const nextReview = {
        overallComment: String(data.overallComment || ''),
        strengths: String(data.strengths || ''),
        weaknesses: String(data.weaknesses || ''),
        pacingNote: String(data.pacingNote || ''),
        studyPlan: String(data.studyPlan || ''),
      };
      setStudentReview(nextReview);
      if (submissionIdForCache) {
        attachAiReviewToLocalJournalEntry(
          submissionIdForCache,
          {
            studentCode: resolvedStudentCode,
            studentUid: user ? user.uid : resolvedGuestStudentUid,
            studentName: studentName.trim(),
            className: className.trim(),
          },
          nextReview
        );
        void refreshStudentJournal();
      }
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : 'Lỗi kết nối khi phân tích nhận xét.'
      );
    } finally {
      setReviewLoading(false);
    }
  };

  const buildWrongQuestionsPayload = (exam: Exam, answers: StudentAnswer[]) => {
    const items: Array<{
      index: number;
      type: string;
      prompt: string;
      studentAnswer: string;
      correctAnswer: string;
      explanation: string;
    }> = [];
    exam.questions.forEach((q, idx) => {
      if (items.length >= 8) return;
      const ans = answers[idx];
      if (!ans) return;
      const isEssayWrong =
        q.type === 'essay' &&
        ans.score < q.maxScore &&
        (Boolean(ans.aiFeedback) || !isStudentAnswerProvided(q, ans, answers, exam.questions));
      const isAutoWrong = q.type !== 'essay' && ans.score < q.maxScore;
      if (!isEssayWrong && !isAutoWrong) return;

      let studentAnswer = '(bỏ trống)';
      let correctAnswer = '';

      if (q.type === 'mcq' && q.options) {
        const picked = ans.selectedOption;
        studentAnswer =
          picked !== null && picked !== undefined
            ? `${OPTION_LETTERS[picked]}. ${q.options[picked] || ''}`
            : '(chưa chọn)';
        correctAnswer =
          q.correctOption !== undefined
            ? `${OPTION_LETTERS[q.correctOption]}. ${q.options[q.correctOption] || ''}`
            : '';
      } else if (q.type === 'true_false' && q.statements) {
        const picks = ans.statementAnswers || [null, null, null, null];
        studentAnswer = q.statements
          .map(
            (st, sIdx) =>
              `${TF_LETTERS[sIdx]}) ${st.text} -> HS chọn: ${
                picks[sIdx] === true ? 'Đúng' : picks[sIdx] === false ? 'Sai' : 'Chưa chọn'
              }`
          )
          .join(' | ');
        correctAnswer = q.statements
          .map((st, sIdx) => `${TF_LETTERS[sIdx]}) ${st.isTrue ? 'Đúng' : 'Sai'}`)
          .join(' | ');
      } else if (q.type === 'short_answer') {
        studentAnswer = ans.textAnswer?.trim() || '(bỏ trống)';
        correctAnswer = q.correctAnswer || '';
      } else if (q.type === 'essay') {
        studentAnswer =
          ans.recognizedText?.trim() || ans.textAnswer?.trim() || '(bài làm ảnh/tự luận)';
        correctAnswer = q.correctAnswer || q.explanation || '';
      }

      items.push({
        index: q.index,
        type: q.type,
        prompt: q.prompt.slice(0, 600),
        studentAnswer: studentAnswer.slice(0, 400),
        correctAnswer: correctAnswer.slice(0, 400),
        explanation: (q.explanation || ans.aiFeedback || '').slice(0, 500),
      });
    });
    return items;
  };

  const fetchRemedialPractice = async (exam: Exam, answers: StudentAnswer[]) => {
    const wrongQuestions = buildWrongQuestionsPayload(exam, answers);
    if (wrongQuestions.length === 0) return;

    setPracticeLoading(true);
    setPracticeError(null);
    try {
      const activeMaterials =
        isTeacherPreview && teacherReferenceMaterials
          ? teacherReferenceMaterials.filter((m) => m.isActiveForAi)
          : await fetchActiveReferenceMaterialsForTeacher(exam.teacherId);

      const referenceContext = selectRelevantReferenceContext({
        materials: activeMaterials,
        subject: exam.subject,
        examTitle: exam.title,
        queryTexts: wrongQuestions.map((w) => `${w.prompt} ${w.explanation}`),
        maxItems: 8,
      });

      const data = await generateRemedialPracticeWithAi({
        subject: exam.subject,
        examTitle: exam.title,
        wrongQuestions,
        referenceContext,
      });
      setPracticeData({
        focusSummary: String(data.focusSummary || ''),
        practiceQuestions: Array.isArray(data.practiceQuestions)
          ? (data.practiceQuestions as RemedialPracticeData['practiceQuestions'])
          : [],
        ...(data.referenceSources ? { referenceSources: data.referenceSources } : {}),
      });
    } catch (err) {
      setPracticeError(
        err instanceof Error ? err.message : 'Lỗi kết nối khi tạo bài ôn tập AI.'
      );
    } finally {
      setPracticeLoading(false);
    }
  };

  const runBackgroundEssayGrading = async (params: {
    exam: Exam;
    baseResult: Submission;
    initialAnswers: StudentAnswer[];
    aiImageSnapshot: Record<string, { base64: string; mimeType: string }>;
    storageImageSnapshot: Record<string, string | string[]>;
    textAnswerSnapshot: Record<string, string>;
  }) => {
    const {
      exam,
      baseResult,
      initialAnswers,
      aiImageSnapshot,
      storageImageSnapshot,
      textAnswerSnapshot,
    } = params;

    if (isGuestMode) {
      return;
    }

    const essayTargets = exam.questions.filter((q) => {
      if (q.type !== 'essay') return false;
      const pairInfo = getEssayPairInfo(exam.questions, q.id);
      const hasText = (textAnswerSnapshot[q.id] || '').trim().length > 0;
      const hasPhoto = Boolean(
        storageImageSnapshot[q.id] ||
          aiImageSnapshot[q.id] ||
          storageImageSnapshot[pairInfo.primaryQuestionId] ||
          aiImageSnapshot[pairInfo.primaryQuestionId]
      );
      return hasText || hasPhoto;
    });

    if (essayTargets.length === 0) {
      const hasWrong = exam.questions.some((q, idx) => {
        const a = initialAnswers[idx];
        if (!a) return true;
        const st = getQuestionGradingStatus(q, a, initialAnswers, exam.questions);
        return st === 'wrong' || st === 'partial' || st === 'unanswered';
      });
      await fetchStudentReview(
        exam,
        initialAnswers,
        baseResult.totalScore,
        baseResult.maxScore,
        baseResult.durationSeconds,
        baseResult.id
      );
      if (hasWrong) {
        await fetchRemedialPractice(exam, initialAnswers);
      }
      return;
    }

    setBackgroundEssayGrading(true);
    let latestAnswers = initialAnswers;
    let latestResult = baseResult;

    try {
      const itemsPayload = essayTargets.map((q) => {
        const pairInfo = getEssayPairInfo(exam.questions, q.id);
        const aiImg = aiImageSnapshot[q.id] || aiImageSnapshot[pairInfo.primaryQuestionId];
        const storageImg =
          storageImageSnapshot[q.id] || storageImageSnapshot[pairInfo.primaryQuestionId];
        const storageList = Array.isArray(storageImg)
          ? storageImg
          : storageImg
            ? [storageImg]
            : [];
        return {
          questionId: q.id,
          questionIndex: q.index,
          isSharedMultiQuestionImage: Boolean(
            (aiImg || storageList.length > 0) && pairInfo.isPair
          ),
          prompt: q.prompt,
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
          studentAnswer: textAnswerSnapshot[q.id] || '',
          imageBase64: storageList.length <= 1 ? aiImg?.base64 : undefined,
          imageMimeType: storageList.length <= 1 ? aiImg?.mimeType : undefined,
          imageDataUrl: !aiImg && storageList.length === 1 ? storageList[0] : undefined,
          imageUrls:
            storageList.length > 1 || (!aiImg && storageList.length > 0)
              ? storageList
              : undefined,
          maxScore: q.maxScore,
        };
      });

      const aiData = await gradeEssayWithAi({
        studentName: baseResult.studentName || 'Học sinh',
        examTitle: exam.title,
        items: itemsPayload,
      });

      const resultMap = new Map((aiData.results || []).map((r) => [r.questionId, r]));
      const mergedAnswers = initialAnswers.map((ans) => {
        const hit = resultMap.get(ans.questionId);
        if (!hit) return ans;
        const clamped = Math.min(Math.max(Number(hit.proposedScore || 0), 0), ans.maxScore);
        return {
          ...ans,
          score: Number(clamped.toFixed(2)),
          isCorrect: clamped >= ans.maxScore,
          recognizedText: hit.recognizedText || '',
          aiFeedback: hit.feedback || '',
          aiBreakdown: Array.isArray(hit.breakdown) ? hit.breakdown : [],
        };
      });

      const { answers: strippedAnswers, strippedQuestionIds } = stripGradedEssayImages(
        mergedAnswers,
        exam.questions
      );
      latestAnswers = strippedAnswers;

      if (strippedQuestionIds.length > 0) {
        const clearedSet = new Set(strippedQuestionIds);
        setShortAnswerImages((prev) => {
          const next = { ...prev };
          clearedSet.forEach((id) => delete next[id]);
          return next;
        });
        setEssayAiImages((prev) => {
          const next = { ...prev };
          clearedSet.forEach((id) => delete next[id]);
          return next;
        });
        setEssayPhotoStats((prev) => {
          const next = { ...prev };
          clearedSet.forEach((id) => delete next[id]);
          return next;
        });
      }

      const nextTotal = Number(
        latestAnswers.reduce((s, a) => s + Number(a.score || 0), 0).toFixed(2)
      );
      const stillPending = latestAnswers.some(
        (a) =>
          a.type === 'essay' &&
          ((a.textAnswer ?? '').trim().length > 0 ||
            Boolean(a.imageDataUrl) ||
            Boolean(a.imageUrls && a.imageUrls.length > 0)) &&
          !a.aiFeedback
      );

      latestResult = {
        ...baseResult,
        totalScore: nextTotal,
        status: stillPending ? 'pending_essay' : 'graded',
        answers: latestAnswers,
      };
      setSubmittedResult(latestResult);

      const isPracticeResult =
        isPracticeModeRef.current || latestResult.id.startsWith('practice_');
      if (
        !isPracticeResult &&
        user?.uid &&
        user.uid === latestResult.teacherId &&
        !latestResult.id.startsWith('local_')
      ) {
        const canonicalAnswersForCloud = remapAnswersToCanonicalIndices(
          latestAnswers,
          activeExamOptionMapsRef.current
        );
        await updateSubmissionGrading(latestResult.id, {
          totalScore: nextTotal,
          teacherComment: latestResult.teacherComment || '',
          aiAnalysis: latestResult.aiAnalysis || '',
          status: latestResult.status,
          answers: canonicalAnswersForCloud,
          parentPhone: latestResult.parentPhone || '',
          submissionImageUrls: latestResult.submissionImageUrls,
        });
      }

      if (!privacySettings.sharedDeviceMode && !isPracticeResult) {
        upsertLocalJournalEntry(buildStudentJournalEntry(latestResult, exam));
        upsertLocalStudentSubmission(latestResult);
        void refreshStudentJournal();
      }

      if (aiData.failedQuestionIds && aiData.failedQuestionIds.length > 0) {
        setEssayAutoError(
          'Một số câu tự luận đang giữ trạng thái "Chờ AI chấm" do mạng tạm bận. Giáo viên có thể chấm hàng loạt hoặc bạn bấm "AI tự chấm tự luận ngay".'
        );
      } else {
        setEssayAutoError(null);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Kết nối AI đang bận. Bài làm của bạn đã được lưu an toàn với trạng thái "Chờ AI chấm".';
      setEssayAutoError(msg);
    } finally {
      setBackgroundEssayGrading(false);
    }

    const hasWrongAfterBg = exam.questions.some((q, idx) => {
      const a = latestAnswers[idx];
      if (!a) return true;
      const st = getQuestionGradingStatus(q, a, latestAnswers, exam.questions);
      return st === 'wrong' || st === 'partial' || st === 'unanswered';
    });

    await fetchStudentReview(
      exam,
      latestAnswers,
      latestResult.totalScore,
      latestResult.maxScore,
      latestResult.durationSeconds,
      latestResult.id
    );
    if (hasWrongAfterBg) {
      await fetchRemedialPractice(exam, latestAnswers);
    }
  };

  const finalizeSuccessfulSubmission = async (params: {
    examSnapshot: Exam;
    finalResult: Submission;
    displayAnswers: StudentAnswer[];
    aiImageSnapshot: Record<string, { base64: string; mimeType: string }>;
    storageImageSnapshot: Record<string, string | string[]>;
    textAnswerSnapshot: Record<string, string>;
    reason?: string;
    needsPostSubmitPinBanner: boolean;
  }) => {
    const {
      examSnapshot,
      finalResult,
      displayAnswers,
      aiImageSnapshot,
      storageImageSnapshot,
      textAnswerSnapshot,
      reason,
      needsPostSubmitPinBanner,
    } = params;

    setSelectedExam(examSnapshot);
    setSubmittedResult(finalResult);
    setPendingSubmissionBackup(null);
    setSubmissionErrorMsg(null);
    setShowSubmissionErrorModal(false);
    clearPendingSubmissionFromLocalStorage();

    const isPracticeRun =
      isPracticeModeRef.current || finalResult.id.startsWith('practice_');
    if (isPracticeRun) {
      if (!privacySettings.sharedDeviceMode) {
        const correctCount = displayAnswers.filter(
          (a) => a.isCorrect || (a.maxScore > 0 && a.score >= a.maxScore - 0.001)
        ).length;
        const score10 =
          finalResult.maxScore > 0
            ? (finalResult.totalScore / finalResult.maxScore) * 10
            : 0;
        const practiceRes = awardPracticeXP({
          studentKey: studentJournalKey,
          correctCount,
          totalQuestions: examSnapshot.questions.length,
          score10,
          durationSeconds: finalResult.durationSeconds,
          source: 'practice_exam',
          state: loadStudentRewardState(studentJournalKey),
        });
        setPracticeAwardOutcome(practiceRes);
        persistAndSyncRewards(practiceRes.state);
        const conqueredKeys = displayAnswers
          .filter((a) => a.isCorrect || (a.maxScore > 0 && a.score >= a.maxScore - 0.001))
          .map((a) => `q_${examSnapshot.id}_${a.questionId}`);
        if (conqueredKeys.length > 0) {
          recordConqueredQuestions(conqueredKeys);
        }
      } else {
        setPracticeAwardOutcome(null);
      }
    } else if (!privacySettings.sharedDeviceMode) {
      setPracticeAwardOutcome(null);
      let appliedMultiplier: number | undefined;
      const baseEntry = buildStudentJournalEntry(finalResult, examSnapshot);
      const priorBest = getPriorBestScoreForExam(
        journalEntries,
        examSnapshot.id,
        finalResult.id
      );
      const candidateXp = calculateEntryXp(baseEntry, {
        submission: finalResult,
        priorBestScore10: priorBest,
      });
      let latestRewardState = loadStudentRewardState(studentJournalKey);
      if (latestRewardState.doubleXpArmed && latestRewardState.doubleXpCards > 0 && candidateXp.xp > 0) {
        appliedMultiplier = 2;
        latestRewardState = consumeDoubleXpCardForSubmission(
          studentJournalKey,
          finalResult.id
        );
      }
      const finalEntry = buildStudentJournalEntry(
        finalResult,
        examSnapshot,
        undefined,
        appliedMultiplier
      );
      const finalXpInfo = calculateEntryXp(finalEntry, {
        submission: finalResult,
        priorBestScore10: priorBest,
      });
      upsertLocalJournalEntry(finalEntry);
      upsertLocalStudentSubmission(finalResult);
      const conqueredKeys = displayAnswers
        .filter((a) => a.isCorrect || (a.maxScore > 0 && a.score >= a.maxScore - 0.001))
        .map((a) => `q_${examSnapshot.id}_${a.questionId}`);
      if (conqueredKeys.length > 0) {
        recordConqueredQuestions(conqueredKeys);
      }
      const hasHandwrittenSubmission =
        Boolean(
          Array.isArray(finalResult.submissionImageUrls) &&
            finalResult.submissionImageUrls.length > 0
        ) ||
        displayAnswers.some((ans) => {
          if (ans.type !== 'essay') return false;
          const resolved = resolveEssayImageForAnswer(
            ans,
            displayAnswers,
            examSnapshot.questions
          );
          return (
            Boolean(resolved.imageDataUrl) ||
            Boolean(ans.imageUrls && ans.imageUrls.length > 0) ||
            (ans.textAnswer ?? '').trim().length > 0
          );
        });

      let stateWithQuests = recordQuestAction({
        studentKey: studentJournalKey,
        actionKey: 'complete_quiz_or_practice',
        delta: 1,
        state: latestRewardState,
      });
      if (hasHandwrittenSubmission) {
        stateWithQuests = recordQuestAction({
          studentKey: studentJournalKey,
          actionKey: 'submit_handwritten_homework',
          delta: 1,
          state: stateWithQuests,
        });
      }

      if (finalXpInfo.xp > 0) {
        const awarded = awardXPAndUpdateStreak({
          studentKey: studentJournalKey,
          amount: finalXpInfo.xp,
          source: 'exam_submit',
          state: stateWithQuests,
        });
        persistAndSyncRewards(awarded.state);
      } else {
        persistAndSyncRewards(stateWithQuests);
      }
      void refreshStudentJournal();
    }

    if (reason) setForcedReason(reason);
    setShowViolationModal(false);
    setNeedsPhotoReturnFullscreen(false);
    await exitFullscreenSafe();

    const hasPendingEssayWork = displayAnswers.some((ans) => {
      if (ans.type !== 'essay') return false;
      const resolved = resolveEssayImageForAnswer(
        ans,
        displayAnswers,
        examSnapshot.questions
      );
      return (ans.textAnswer ?? '').trim().length > 0 || Boolean(resolved.imageDataUrl);
    });

    const hasWrongOrPartial = examSnapshot.questions.some((q, idx) => {
      const a = displayAnswers[idx];
      if (!a) return true;
      const status = getQuestionGradingStatus(q, a, displayAnswers, examSnapshot.questions);
      return status === 'wrong' || status === 'partial' || status === 'unanswered';
    });

    setEssayAutoError(null);
    setPostSubmitPinSavedMsg(null);
    setPostSubmitPinBanner(needsPostSubmitPinBanner);
    setInstantSaveNotice(
      isPracticeModeRef.current
        ? 'Đã hoàn thành lượt luyện tập! Xem chi tiết giải thích từng câu sai và luyện lại để chinh phục mục tiêu > 80%.'
        : hasPendingEssayWork
          ? 'Nộp bài thành công! Phần trắc nghiệm đã chấm ngay và bài tự luận đã lưu an toàn lên hệ thống với trạng thái «Chờ AI chấm».'
          : 'Nộp bài thành công! Kết quả bài làm của bạn đã được lưu vào hệ thống.'
    );
    setConqueredRetryIds([]);
    setStudentReview(null);
    setReviewError(null);
    setPracticeData(null);
    setPracticeError(null);
    setResultTab(hasWrongOrPartial ? 'wrong_review' : 'all');
    setStudentPage('exam');
    setPhase('result');

    // Stage 2: Non-blocking background AI essay grading & review after Firestore confirmation
    void runBackgroundEssayGrading({
      exam: examSnapshot,
      baseResult: finalResult,
      initialAnswers: displayAnswers,
      aiImageSnapshot,
      storageImageSnapshot,
      textAnswerSnapshot,
    });
  };

  const handleSubmitExam = async (
    overrideViolations?: number,
    reason?: string,
    firstTimePinOverride?: string
  ) => {
    if (!selectedExam || isSubmittingRef.current) return;

    // Resolve roster & entry for non-Google PIN protection
    let activePinRoster = loadedRoster;
    let activePinEntry = selectedRosterEntry;
    if (!user && !isTeacherPreview && !isPracticeMode && verifiedStudent && (!activePinRoster || !activePinEntry)) {
      try {
        const resolved = await lookupClassRosterForStudent({
          joinCode: activePinRoster?.joinCode,
          classId: verifiedStudent.classId,
          teacherId: verifiedStudent.teacherId,
          studentCode: verifiedStudent.studentCode,
          studentName: verifiedStudent.studentName,
        });
        if (resolved) {
          activePinRoster = resolved.roster;
          activePinEntry = resolved.entry;
          setLoadedRoster(resolved.roster);
          if (resolved.entry) setSelectedRosterEntry(resolved.entry);
        }
      } catch {
        // Proceed cleanly so network issue during PIN lookup surfaces cleanly at submission save
      }
    }

    const needsFirstTimePinSetup =
      !user &&
      !isTeacherPreview &&
      !isPracticeMode &&
      selectedExam.id !== 'sample_vl12' &&
      Boolean(activePinRoster && activePinEntry) &&
      activePinRoster!.teacherId !== 'sample_teacher' &&
      !activePinEntry!.pinHash;

    // For manual click (no forced reason/violation), prompt student to set their first 4-digit PIN
    if (
      needsFirstTimePinSetup &&
      overrideViolations === undefined &&
      !reason &&
      !firstTimePinOverride
    ) {
      setFirstTimePinError(null);
      setFirstTimePinInput('');
      setShowFirstTimePinModal(true);
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);
    setSubmissionErrorMsg(null);
    setSubmittingNote('Đang lưu bài làm lên Firebase...');
    const finalViolations = overrideViolations ?? violationCountRef.current;

    const examSnapshot = selectedExam;
    const aiImgSnapshot = { ...essayAiImages };
    const storageImgSnapshot = { ...shortAnswerImages };
    const textSnapshot = { ...shortAnswers };

    const gradedAnswers: StudentAnswer[] = gradeExamFromDraft(examSnapshot.questions, {
      mcqSelections,
      tfSelections,
      shortBoxes,
      shortAnswers: textSnapshot,
      shortAnswerImages: storageImgSnapshot,
      questionSeconds,
    });

    const canonicalAnswersForCloud = remapAnswersToCanonicalIndices(
      gradedAnswers,
      activeExamOptionMapsRef.current
    );

    const canPersistByCode =
      !user &&
      Boolean(verifiedStudent) &&
      examSnapshot.id !== 'sample_vl12' &&
      verifiedStudent!.teacherId === examSnapshot.teacherId;

    const canPersistByClass =
      !user &&
      Boolean(activePinRoster && activePinEntry) &&
      examSnapshot.id !== 'sample_vl12' &&
      activePinRoster!.teacherId === examSnapshot.teacherId;

    const cleanRosterStuId = activePinEntry
      ? activePinEntry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)
      : 'stu';
    const resolvedGuestUid = verifiedStudent
      ? `code_${verifiedStudent.studentCode}`
      : activePinRoster
        ? `cls_${activePinRoster.joinCode}_${cleanRosterStuId}`
        : resolvedGuestStudentUid || 'guest';
    const submissionUid = user ? user.uid : resolvedGuestUid;
    const resolvedClassJoinCode = activePinRoster?.joinCode || loadedRoster?.joinCode;
    const resolvedSubmitStudentCode =
      verifiedStudent?.studentCode || selectedRosterEntry?.studentCode || undefined;

    const submissionId =
      pendingSubmissionBackup && pendingSubmissionBackup.exam.id === examSnapshot.id
        ? pendingSubmissionBackup.submissionId
        : `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    const needsPostSubmitPinBanner = Boolean(
      needsFirstTimePinSetup && !firstTimePinOverride && !activePinEntry?.pinHash
    );

    try {
      // If a first-time PIN was entered, persist pinHash into classRosters before/with submission
      if (
        firstTimePinOverride &&
        isValidFourDigitPin(firstTimePinOverride) &&
        activePinRoster &&
        activePinEntry &&
        activePinRoster.teacherId !== 'sample_teacher' &&
        !activePinEntry.pinHash
      ) {
        try {
          const pinSaveRes = await saveFirstTimeStudentPinInRoster({
            joinCode: activePinRoster.joinCode,
            entryId: activePinEntry.id,
            studentCode: activePinEntry.studentCode,
            studentName: activePinEntry.fullName,
            pin: firstTimePinOverride,
          });
          if (pinSaveRes.roster) {
            setLoadedRoster(pinSaveRes.roster);
            activePinRoster = pinSaveRes.roster;
          }
          if (pinSaveRes.entry) {
            setSelectedRosterEntry(pinSaveRes.entry);
            activePinEntry = pinSaveRes.entry;
          }
        } catch (pinErr) {
          console.warn('Could not save student first-time PIN:', pinErr);
        }
      }

      const requiresCloudSave =
        !isGuestMode &&
        !isPracticeMode &&
        examSnapshot.id !== 'sample_vl12' &&
        examSnapshot.teacherId !== 'sample_teacher';

      let finalResult: Submission;
      if (requiresCloudSave) {
        if (!user && !canPersistByCode && !canPersistByClass) {
          throw new Error(
            'Không thể lưu bài lên hệ thống do lớp học hoặc học sinh chưa khớp với giáo viên ra đề. Vui lòng kiểm tra lại lớp đã chọn hoặc đăng nhập Google.'
          );
        }

        // Permanently archive original handwritten essay photos (<= 1200px, JPEG 0.75) to teacher's Google Drive
        const uploadedSubmissionImageUrls: string[] = [];
        const driveUrlsByQuestionId: Record<string, string[]> = {};
        const driveEntries = Object.entries(essayDriveImages).filter(
          ([, list]) => Array.isArray(list) && list.length > 0
        );
        if (driveEntries.length > 0) {
          setSubmittingNote('Đang lưu ảnh bài làm gốc lên Google Drive...');
          const batchName = buildDriveBatchName(
            examSnapshot.examCode || examSnapshot.title,
            'BAITAP'
          );
          for (const [qId, items] of driveEntries) {
            const perQuestionUrls: string[] = [];
            for (let pIdx = 0; pIdx < items.length; pIdx++) {
              const item = items[pIdx];
              try {
                const fileName = buildEssayDriveFileName({
                  className: className.trim() || 'Lop',
                  studentCode: resolvedSubmitStudentCode || 'HS',
                  studentName: studentName.trim() || 'HocSinh',
                  questionLabel: item.questionLabel || 'Cau1',
                  photoIndex: pIdx + 1,
                });
                const uploaded = await uploadEssayPhotoToDrive({
                  className: className.trim() || 'Lop',
                  batchName,
                  fileName,
                  mimeType: item.mimeType,
                  base64: item.base64,
                });
                if (uploaded.fileUrl) {
                  uploadedSubmissionImageUrls.push(uploaded.fileUrl);
                  perQuestionUrls.push(uploaded.fileUrl);
                }
              } catch (driveErr) {
                console.warn('[StudentExam] Drive photo upload failed:', qId, pIdx, driveErr);
              }
            }
            if (perQuestionUrls.length > 0) {
              driveUrlsByQuestionId[qId] = perQuestionUrls;
            }
          }
          setSubmittingNote('Đang nộp bài làm lên hệ thống...');
        }

        const attachDriveUrls = (list: StudentAnswer[]): StudentAnswer[] => {
          if (Object.keys(driveUrlsByQuestionId).length === 0) return list;
          return list.map((ans) => {
            const urls = driveUrlsByQuestionId[ans.questionId];
            if (!urls || urls.length === 0) return ans;
            const existingRemote = Array.isArray(ans.imageUrls)
              ? ans.imageUrls.filter((u) => isRemoteHttpUrl(u))
              : [];
            const merged = Array.from(new Set([...urls, ...existingRemote]));
            return {
              ...ans,
              imageUrls: merged,
            };
          });
        };

        const canonicalAnswersWithDrive = attachDriveUrls(canonicalAnswersForCloud);
        const gradedAnswersWithDrive = attachDriveUrls(gradedAnswers);

        const saved = await submitStudentExam({
          submissionId,
          exam: examSnapshot,
          studentUid: submissionUid,
          studentCode: resolvedSubmitStudentCode,
          classJoinCode: resolvedClassJoinCode,
          studentName: studentName.trim(),
          className: className.trim(),
          durationSeconds: elapsedSeconds,
          violationCount: finalViolations,
          answers: canonicalAnswersWithDrive,
          submissionImageUrls: uploadedSubmissionImageUrls,
        });

        finalResult =
          Object.keys(activeExamOptionMapsRef.current).length > 0
            ? { ...saved, answers: gradedAnswersWithDrive }
            : saved;
      } else {
        const hasPendingEssayWork = gradedAnswers.some((ans) => {
          if (ans.type !== 'essay') return false;
          const resolved = resolveEssayImageForAnswer(
            ans,
            gradedAnswers,
            examSnapshot.questions
          );
          return (ans.textAnswer ?? '').trim().length > 0 || Boolean(resolved.imageDataUrl);
        });
        const total = Number(
          gradedAnswers.reduce((sum, a) => sum + a.score, 0).toFixed(2)
        );
        const max = Number(
          examSnapshot.questions.reduce((sum, q) => sum + q.maxScore, 0).toFixed(2)
        );
        finalResult = {
          id: isPracticeMode
            ? `practice_${Date.now().toString(36)}`
            : `local_${Date.now().toString(36)}`,
          examId: examSnapshot.id,
          examTitle: examSnapshot.title,
          teacherId: examSnapshot.teacherId,
          studentUid: submissionUid,
          ...(resolvedSubmitStudentCode ? { studentCode: resolvedSubmitStudentCode } : {}),
          studentName: studentName.trim() || 'Học sinh tự luyện',
          className: className.trim(),
          durationSeconds: elapsedSeconds,
          violationCount: finalViolations,
          status: hasPendingEssayWork ? 'pending_essay' : 'graded',
          totalScore: total,
          maxScore: max,
          teacherComment: '',
          aiAnalysis: '',
          parentPhone: '',
          answers: gradedAnswers,
        };
      }

      await finalizeSuccessfulSubmission({
        examSnapshot,
        finalResult,
        displayAnswers: gradedAnswers,
        aiImageSnapshot: aiImgSnapshot,
        storageImageSnapshot: storageImgSnapshot,
        textAnswerSnapshot: textSnapshot,
        reason,
        needsPostSubmitPinBanner,
      });
    } catch (submitErr) {
      const friendlyMsg = extractFriendlyFirestoreError(submitErr);
      const backup: PendingSubmissionBackup = {
        submissionId,
        exam: examSnapshot,
        studentUid: submissionUid,
        ...(resolvedSubmitStudentCode ? { studentCode: resolvedSubmitStudentCode } : {}),
        ...(resolvedClassJoinCode ? { classJoinCode: resolvedClassJoinCode } : {}),
        studentName: studentName.trim(),
        className: className.trim(),
        durationSeconds: elapsedSeconds,
        violationCount: finalViolations,
        canonicalAnswers: canonicalAnswersForCloud,
        displayAnswers: gradedAnswers,
        aiImageSnapshot: aiImgSnapshot,
        storageImageSnapshot: storageImgSnapshot,
        textAnswerSnapshot: textSnapshot,
        ...(reason ? { reason } : {}),
        needsPostSubmitPinBanner,
        errorMessage: friendlyMsg,
        savedAtIso: new Date().toISOString(),
      };
      savePendingSubmissionToLocalStorage(backup);
      setPendingSubmissionBackup(backup);
      setSubmissionErrorMsg(friendlyMsg);
      setShowSubmissionErrorModal(true);
    } finally {
      setSubmitting(false);
      setSubmittingNote(null);
      isSubmittingRef.current = false;
    }
  };

  const handleRetryPendingSubmission = useCallback(
    async (backupOverride?: PendingSubmissionBackup) => {
      const target = backupOverride || pendingSubmissionBackup;
      if (!target || isSubmittingRef.current) return;

      isSubmittingRef.current = true;
      setRetryingPendingSubmit(true);
      try {
        const saved = await submitStudentExam({
          submissionId: target.submissionId,
          exam: target.exam,
          studentUid: target.studentUid,
          studentCode: target.studentCode,
          classJoinCode: target.classJoinCode,
          studentName: target.studentName,
          className: target.className,
          durationSeconds: target.durationSeconds,
          violationCount: target.violationCount,
          answers: target.canonicalAnswers,
        });

        const sessionDisplayResult: Submission =
          target.displayAnswers.length > 0
            ? { ...saved, answers: target.displayAnswers }
            : saved;

        await finalizeSuccessfulSubmission({
          examSnapshot: target.exam,
          finalResult: sessionDisplayResult,
          displayAnswers: target.displayAnswers,
          aiImageSnapshot: target.aiImageSnapshot,
          storageImageSnapshot: target.storageImageSnapshot,
          textAnswerSnapshot: target.textAnswerSnapshot,
          reason: target.reason,
          needsPostSubmitPinBanner: Boolean(target.needsPostSubmitPinBanner),
        });
      } catch (retryErr) {
        const friendlyMsg = extractFriendlyFirestoreError(retryErr);
        const updatedBackup: PendingSubmissionBackup = {
          ...target,
          errorMessage: friendlyMsg,
          savedAtIso: new Date().toISOString(),
        };
        savePendingSubmissionToLocalStorage(updatedBackup);
        setPendingSubmissionBackup(updatedBackup);
        setSubmissionErrorMsg(friendlyMsg);
        setShowSubmissionErrorModal(true);
      } finally {
        setRetryingPendingSubmit(false);
        isSubmittingRef.current = false;
      }
    },
    [pendingSubmissionBackup]
  );

  // Automatic retry when browser regains internet connectivity or periodically for transient errors
  useEffect(() => {
    if (!pendingSubmissionBackup) return;

    const handleOnline = () => {
      void handleRetryPendingSubmission(pendingSubmissionBackup);
    };
    window.addEventListener('online', handleOnline);

    const isSizeBlocked = /1\s*mb|dung lượng/i.test(pendingSubmissionBackup.errorMessage);
    const intervalId = isSizeBlocked
      ? undefined
      : window.setInterval(() => {
          if (
            typeof navigator !== 'undefined' &&
            navigator.onLine !== false &&
            !isSubmittingRef.current
          ) {
            void handleRetryPendingSubmission(pendingSubmissionBackup);
          }
        }, 12000);

    return () => {
      window.removeEventListener('online', handleOnline);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [pendingSubmissionBackup, handleRetryPendingSubmission]);

  const handleRetryAutoGradeEssays = async () => {
    if (isGuestMode || !selectedExam || !submittedResult || retryingEssayAi) return;
    const ungradedEssays = selectedExam.questions.filter((q, idx) => {
      if (q.type !== 'essay') return false;
      const ans = submittedResult.answers[idx];
      return !ans?.aiFeedback;
    });
    if (ungradedEssays.length === 0) return;

    setRetryingEssayAi(true);
    setEssayAutoError(null);
    try {
      const itemsPayload = ungradedEssays.map((q) => {
        const ans = submittedResult.answers.find((a) => a.questionId === q.id);
        const pairInfo = getEssayPairInfo(selectedExam.questions, q.id);
        const aiImg =
          essayAiImages[q.id] || essayAiImages[pairInfo.primaryQuestionId];
        const resolvedImg = ans
          ? resolveEssayImageForAnswer(
              ans,
              submittedResult.answers,
              selectedExam.questions
            )
          : { imageDataUrl: undefined, imageUrls: [] };
        const pairImg = shortAnswerImages[pairInfo.primaryQuestionId];
        const fallbackList =
          resolvedImg.imageUrls && resolvedImg.imageUrls.length > 0
            ? resolvedImg.imageUrls
            : Array.isArray(pairImg)
              ? pairImg
              : pairImg
                ? [pairImg]
                : [];
        const fallbackStorageUrl = resolvedImg.imageDataUrl || fallbackList[0];
        return {
          questionId: q.id,
          questionIndex: q.index,
          isSharedMultiQuestionImage: Boolean(
            (aiImg || fallbackStorageUrl || fallbackList.length > 0) && pairInfo.isPair
          ),
          prompt: q.prompt,
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
          studentAnswer: ans?.textAnswer || '',
          imageBase64: fallbackList.length <= 1 ? aiImg?.base64 : undefined,
          imageMimeType: fallbackList.length <= 1 ? aiImg?.mimeType : undefined,
          imageDataUrl: !aiImg && fallbackList.length <= 1 ? fallbackStorageUrl : undefined,
          imageUrls:
            fallbackList.length > 1 || (!aiImg && fallbackList.length > 0)
              ? fallbackList
              : undefined,
          maxScore: q.maxScore,
        };
      });

      const aiData = await gradeEssayWithAi({
        studentName: submittedResult.studentName || 'Học sinh',
        examTitle: selectedExam.title,
        items: itemsPayload,
      });

      const resultMap = new Map(
        (aiData.results || []).map((r) => [r.questionId, r])
      );
      const mergedAnswers = submittedResult.answers.map((ans) => {
        const hit = resultMap.get(ans.questionId);
        if (!hit) return ans;
        const clamped = Math.min(Math.max(Number(hit.proposedScore || 0), 0), ans.maxScore);
        return {
          ...ans,
          score: Number(clamped.toFixed(2)),
          isCorrect: clamped >= ans.maxScore,
          recognizedText: hit.recognizedText || '',
          aiFeedback: hit.feedback || '',
          aiBreakdown: Array.isArray(hit.breakdown) ? hit.breakdown : [],
        };
      });
      const { answers: nextAnswers, strippedQuestionIds } = stripGradedEssayImages(
        mergedAnswers,
        selectedExam.questions
      );
      if (strippedQuestionIds.length > 0) {
        const clearedSet = new Set(strippedQuestionIds);
        setShortAnswerImages((prev) => {
          const next = { ...prev };
          clearedSet.forEach((id) => delete next[id]);
          return next;
        });
        setEssayAiImages((prev) => {
          const next = { ...prev };
          clearedSet.forEach((id) => delete next[id]);
          return next;
        });
        setEssayPhotoStats((prev) => {
          const next = { ...prev };
          clearedSet.forEach((id) => delete next[id]);
          return next;
        });
      }
      const nextTotal = Number(
        nextAnswers.reduce((s, a) => s + Number(a.score || 0), 0).toFixed(2)
      );
      const stillPending = nextAnswers.some(
        (a) =>
          a.type === 'essay' &&
          ((a.textAnswer ?? '').trim().length > 0 ||
            Boolean(a.imageDataUrl) ||
            Boolean(a.imageUrls && a.imageUrls.length > 0)) &&
          !a.aiFeedback
      );
      const nextResult: Submission = {
        ...submittedResult,
        totalScore: nextTotal,
        status: stillPending ? 'pending_essay' : 'graded',
        answers: nextAnswers,
      };
      setSubmittedResult(nextResult);

      const isPracticeResult =
        isPracticeModeRef.current || nextResult.id.startsWith('practice_');
      if (
        !isPracticeResult &&
        user?.uid &&
        user.uid === nextResult.teacherId &&
        !nextResult.id.startsWith('local_')
      ) {
        const canonicalAnswersForCloud = remapAnswersToCanonicalIndices(
          nextAnswers,
          activeExamOptionMapsRef.current
        );
        await updateSubmissionGrading(nextResult.id, {
          totalScore: nextTotal,
          teacherComment: nextResult.teacherComment || '',
          aiAnalysis: nextResult.aiAnalysis || '',
          status: nextResult.status,
          answers: canonicalAnswersForCloud,
          parentPhone: nextResult.parentPhone || '',
          submissionImageUrls: nextResult.submissionImageUrls,
        });
      }

      if (!privacySettings.sharedDeviceMode && !isPracticeResult) {
        upsertLocalJournalEntry(buildStudentJournalEntry(nextResult, selectedExam));
        upsertLocalStudentSubmission(nextResult);
        void refreshStudentJournal();
      }
      await fetchStudentReview(
        selectedExam,
        nextAnswers,
        nextTotal,
        nextResult.maxScore,
        nextResult.durationSeconds,
        nextResult.id
      );
    } catch (err) {
      setEssayAutoError(
        err instanceof Error ? err.message : 'Vẫn chưa thể kết nối AI chấm tự luận.'
      );
    } finally {
      setRetryingEssayAi(false);
    }
  };

  handleSubmitRef.current = handleSubmitExam;

  const allStudentNavItems: Array<{
    id:
      | 'home'
      | 'quests'
      | 'practice'
      | 'workbook'
      | 'wrong_bank'
      | 'theory'
      | 'lab'
      | 'physics_life'
      | 'exam'
      | 'review_submissions'
      | 'progress'
      | 'leaderboard'
      | 'inbox'
      | 'guide';
    label: string;
    icon: typeof Home;
  }> = [
    { id: 'home', label: 'Khám phá', icon: Home },
    { id: 'quests', label: 'Nhiệm vụ', icon: Gift },
    { id: 'practice', label: 'Luyện tập', icon: BookOpen },
    { id: 'workbook', label: 'Vở bài tập điện tử', icon: BookOpenCheck },
    { id: 'wrong_bank', label: 'Sổ tay câu sai', icon: Flag },
    { id: 'theory', label: 'Ôn luyện lí thuyết', icon: Lightbulb },
    { id: 'lab', label: 'Thí nghiệm & Mô phỏng', icon: FlaskConical },
    { id: 'physics_life', label: 'Vật lí & Đời sống', icon: Film },
    { id: 'exam', label: 'Phòng thi', icon: BookOpen },
    { id: 'review_submissions', label: 'Xem lại bài đã nộp', icon: Lock },
    { id: 'progress', label: 'Tiến độ & Danh hiệu', icon: Crown },
    { id: 'leaderboard', label: 'Bảng thi đua lớp', icon: Trophy },
    { id: 'inbox', label: 'Hộp thư cô/thầy', icon: MessageSquare },
    { id: 'guide', label: 'Hướng dẫn & Bảo mật', icon: HelpCircle },
  ];
  const studentNavItems = isGuestMode
    ? allStudentNavItems.filter(
        (item) =>
          item.id !== 'exam' &&
          item.id !== 'review_submissions' &&
          item.id !== 'leaderboard' &&
          item.id !== 'inbox'
      )
    : allStudentNavItems;

  const activeChatTeacherId =
    selectedExam?.teacherId || loadedRoster?.teacherId || activeClassObj?.teacherId || '';
  const activeChatStudentId = useMemo(
    () =>
      buildStudentStableKey({
        studentUid: user?.uid || null,
        studentCode: resolvedStudentCode || null,
        classJoinCode: loadedRoster?.joinCode || activeClassObj?.joinCode || null,
        studentName: studentName.trim() || user?.displayName || 'Học sinh',
      }),
    [user?.uid, user?.displayName, resolvedStudentCode, loadedRoster?.joinCode, activeClassObj?.joinCode, studentName]
  );

  useEffect(() => {
    if (isGuestMode || !activeChatTeacherId || !activeChatStudentId) {
      setUnreadTeacherReplies(0);
      return;
    }
    const threadId = buildDirectThreadId(activeChatTeacherId, activeChatStudentId);
    const unsub = subscribeThreadMessages(threadId, (rows) => {
      const count = rows.filter((m) => m.senderRole === 'teacher' && !m.readByStudent).length;
      setUnreadTeacherReplies(count);
    });
    return () => unsub();
  }, [isGuestMode, activeChatTeacherId, activeChatStudentId]);

  const maskedStudentName = maskStudentDisplayName(
    studentName.trim() || user?.displayName || 'Học sinh Vật lí',
    privacySettings.maskIdentityOnScreen
  );
  const maskedStudentCode = resolvedStudentCode
    ? maskStudentCode(resolvedStudentCode, privacySettings.maskIdentityOnScreen)
    : undefined;

  const activeNavMeta =
    studentNavItems.find((n) => n.id === studentPage) || studentNavItems[0];

  return (
    <div
      className={`min-h-screen w-full max-w-full overflow-x-hidden lg:overflow-x-clip theme-app-bg text-[#1E1B4B] flex flex-col md:flex-row transition-colors duration-200 ${
        phase === 'taking' ? 'exam-taking-root' : ''
      }`}
    >
      {/* Vibrant Labeled Sidebar Matching 10diemly Outer Cover (Desktop, outside timed exam) */}
      {phase !== 'taking' && (
        <aside
          aria-label="Thanh điều hướng Học sinh"
          className={`relative overflow-x-clip hidden md:flex flex-col justify-between w-[276px] border-r shrink-0 sticky top-0 h-screen z-30 shadow-[4px_0_24px_rgba(15,23,42,0.08)] overflow-y-auto ${
            effectiveTheme === 'tet'
              ? 'tet-student-sidebar-surface pb-4 pt-0 px-0'
              : 'theme-student-sidebar backdrop-blur-md py-5 px-3.5'
          }`}
        >
          {effectiveTheme === 'christmas' && (
            <>
              <ChristmasPineGarlandCorner
                side="left"
                className="absolute -top-1 -left-2 w-24 h-14 z-10"
              />
              <ChristmasPineGarlandCorner
                side="right"
                className="absolute -top-1 -right-2 w-24 h-14 z-10"
              />
            </>
          )}
          {effectiveTheme === 'tet' && (
            <>
              <img
                src="/assets/aistudio/tet_student/sidebar_cloud_right.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute top-[21%] right-0 w-24 h-auto opacity-65 z-0"
              />
              <img
                src="/assets/aistudio/tet_student/sidebar_waves_bottom.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute bottom-[155px] right-0 w-24 h-auto opacity-60 z-0"
              />
            </>
          )}
          <div className={`relative z-10 ${effectiveTheme === 'tet' ? 'space-y-3' : 'space-y-6'}`}>
            {/* Brand Logo */}
            {effectiveTheme === 'tet' ? (
              <button
                type="button"
                onClick={() => setStudentPage('home')}
                aria-label="10điểmly — Xuân Đinh Mùi 2027"
                className="flex flex-col items-center w-full text-center cursor-pointer group pb-1"
              >
                <div className="relative w-full overflow-hidden">
                  <img
                    src="/assets/aistudio/tet_student/sidebar_top_tet.png"
                    alt="10điểmly Xuân Đinh Mùi 2027"
                    className="w-full h-auto object-cover block group-hover:scale-[1.02] transition-transform"
                  />
                </div>
                <div className="text-[12px] font-bold text-[#FFE8B3] -mt-1 tracking-wide drop-shadow-[0_1px_2px_rgba(50,0,0,0.45)]">
                  {isGuestMode ? 'Luyện tập tự do (Khách)' : 'Không gian học tập'}
                </div>
                {isGuestMode && (
                  <div className="mt-1.5 mx-3 px-2.5 py-1 rounded-lg bg-[#FFF3D1]/15 border border-[#F2C96B]/40 text-[10px] font-bold text-[#FFF0C8] leading-snug">
                    Tiến độ lưu trên thiết bị này · Không ghi lớp
                  </div>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStudentPage('home')}
                aria-label="10diemly — Không gian học tập"
                className="flex flex-col items-start w-full px-1 py-0.5 text-left cursor-pointer group"
              >
                <span className="relative inline-block">
                  {effectiveTheme === 'christmas' && (
                    <ChristmasSantaHatOverlay className="absolute -top-2.5 -left-1.5 w-7 h-6 -rotate-12 z-10" />
                  )}
                  <img
                    src="/assets/aistudio/image_fe8d2b1f.png"
                    alt="10diemly"
                    className="h-11 w-auto object-contain rounded-xl group-hover:scale-[1.02] transition-transform"
                  />
                </span>
                <div
                  className="text-[11px] font-bold mt-1 px-1 truncate"
                  style={{ color: 'var(--student-accent-primary)' }}
                >
                  {isGuestMode ? 'Chế độ Luyện tập tự do (Khách)' : 'Không gian học tập'}
                </div>
                {isGuestMode && (
                  <div className="mt-1.5 mx-1 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-[10px] font-bold text-teal-800 leading-snug">
                    Tiến độ lưu trên thiết bị này · Không ghi lớp
                  </div>
                )}
              </button>
            )}

            {/* Labeled Primary Navigation */}
            <nav className={`flex flex-col gap-1 ${effectiveTheme === 'tet' ? 'px-3' : 'gap-1.5'}`}>
              {studentNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = studentPage === item.id;
                const useChristmasActiveFrame = isActive && effectiveTheme === 'christmas';
                const useTetActiveFrame = isActive && effectiveTheme === 'tet';
                const isTet = effectiveTheme === 'tet';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStudentPage(item.id)}
                    className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      useChristmasActiveFrame || useTetActiveFrame
                        ? 'overflow-visible bg-transparent text-[#FFFDF5] min-h-[42px]'
                        : isActive
                          ? 'theme-student-nav-active'
                          : isTet
                            ? 'text-[#FFEEC8] hover:text-white hover:bg-[#FFE396]/14'
                            : 'text-[#312E81] theme-student-nav-idle hover:text-[#1E1B4B]'
                    }`}
                  >
                    {useChristmasActiveFrame && (
                      <img
                        src="/assets/aistudio/frames/nav_active_pill.png"
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_4px_10px_rgba(185,28,28,0.28)]"
                      />
                    )}
                    {useTetActiveFrame && (
                      <img
                        src="/assets/aistudio/tet/nav_tab_frame.png"
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_4px_12px_rgba(40,0,0,0.45)]"
                      />
                    )}
                    <span
                      className={`relative z-10 flex items-center gap-2.5 w-full ${
                        useTetActiveFrame ? 'px-3.5' : 'pr-1.5'
                      }`}
                    >
                      {effectiveTheme === 'christmas' ? (
                        <Christmas3DNavIcon
                          iconId={item.id}
                          active={isActive}
                          className="w-4 h-4 shrink-0"
                        />
                      ) : (
                        <Icon
                          className="w-4 h-4 shrink-0"
                          style={{
                            color: isActive
                              ? 'var(--student-nav-active-icon)'
                              : isTet
                                ? '#F6CF75'
                                : 'var(--student-nav-icon)',
                          }}
                          strokeWidth={2.2}
                        />
                      )}
                      <span
                        className={`truncate flex-1 text-left ${
                          useChristmasActiveFrame || useTetActiveFrame
                            ? 'drop-shadow-[0_1px_2px_rgba(70,0,0,0.55)]'
                            : ''
                        }`}
                      >
                        {item.label}
                      </span>
                      {item.id === 'wrong_bank' && wrongNotebookItems.length > 0 && (
                        <span
                          className={`text-[11px] font-extrabold tabular-nums shrink-0 ${
                            isTet
                              ? 'px-2 py-0.5 rounded-full bg-[#F8DF9D] text-[#6E1610] shadow-2xs leading-tight'
                              : isActive
                                ? 'text-amber-200'
                                : 'text-[#B91C1C]'
                          }`}
                        >
                          {wrongNotebookItems.length}
                        </span>
                      )}
                      {item.id === 'quests' && claimableQuestsCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#EA580C] text-white text-[10px] font-extrabold leading-none shrink-0 tabular-nums">
                          {claimableQuestsCount}
                        </span>
                      )}
                      {item.id === 'inbox' && unreadTeacherReplies > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none shrink-0">
                          {unreadTeacherReplies > 99 ? '99+' : unreadTeacherReplies}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Study Companion Card & Return Button */}
          <div
            className={`space-y-2.5 pt-3 border-t ${
              effectiveTheme === 'tet'
                ? 'px-3 border-[#E8B84E]/35'
                : 'pt-4 border-indigo-100'
            }`}
          >
            {rewardState.pendingBoxes.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveMysteryBox(rewardState.pendingBoxes[0])}
                className={`relative w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-extrabold cursor-pointer overflow-hidden transition-transform hover:scale-[1.01] ${
                  effectiveTheme === 'tet'
                    ? 'min-h-[44px] rounded-xl text-[#FFFDF2] uppercase tracking-wide'
                    : effectiveTheme === 'christmas'
                      ? 'rounded-xl text-white shadow-xs bg-gradient-to-r from-[#DC2626] to-[#15803D]'
                      : 'rounded-xl text-white shadow-xs bg-gradient-to-r from-[#FF8A00] to-[#FF5500]'
                }`}
              >
                {effectiveTheme === 'tet' && (
                  <img
                    src="/assets/aistudio/tet/nav_tab_frame.png"
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_4px_12px_rgba(40,0,0,0.45)]"
                  />
                )}
                {effectiveTheme === 'christmas' ? (
                  <Christmas3DGiftBox className="w-5 h-5 shrink-0" />
                ) : effectiveTheme === 'tet' ? (
                  <span className="relative z-10 text-sm leading-none shrink-0">🧧</span>
                ) : (
                  <Gift className="w-4 h-4 shrink-0" />
                )}
                <span className="relative z-10 truncate">
                  {effectiveTheme === 'tet'
                    ? `Hái lộc đầu xuân (${rewardState.pendingBoxes.length})`
                    : `Mở ${themeMeta.giftBoxName} (${rewardState.pendingBoxes.length})`}
                </span>
              </button>
            )}

            {effectiveTheme === 'christmas' ? (
              <div className="relative overflow-visible pt-2">
                <img
                  src="/assets/aistudio/frames/card_corner_left.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -top-2 -left-2 w-24 h-auto z-20"
                />
                <img
                  src="/assets/aistudio/frames/card_corner_right.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -top-2 -right-2 w-24 h-auto z-20"
                />
                <button
                  type="button"
                  onClick={() => setStudentPage('progress')}
                  className={`relative w-full text-left rounded-2xl px-3 pt-4 pb-3 bg-gradient-to-br from-[#FFFDF9] via-[#FFF9F0] to-[#FEF3E2] border-2 border-amber-400/80 shadow-[0_10px_24px_-10px_rgba(180,83,9,0.28)] hover:border-amber-500 transition-all cursor-pointer ${
                    equippedNameFrame ? 'ring-1 ring-amber-300/60' : ''
                  }`}
                >
                  {/* Top Row: Custom Christmas Avatar Wreath + Level Pill Frame & Name / Rank Pill */}
                  <div className="flex items-start gap-2.5 pt-1">
                    <div
                      role="button"
                      tabIndex={0}
                      title="Bấm để tự tạo Avatar cá nhân ✨"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsAvatarBuilderOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsAvatarBuilderOpen(true);
                        }
                      }}
                      className={`relative w-[70px] h-[72px] shrink-0 cursor-pointer hover:scale-105 transition-transform rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${equippedNameFrame ? equippedNameFrame.avatarRingClass : ''}`}
                    >
                      {rewardState.avatarConfig ? (
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden shadow-inner pointer-events-none select-none z-0 bg-[#FFF7ED]"
                          style={{ top: '52.5%', left: '50.2%', width: '58%', height: '57%' }}
                        >
                          <StudentAvatarSvg config={rewardState.avatarConfig} className="w-full h-full" />
                        </div>
                      ) : null}
                      <img
                        src="/assets/aistudio/frames/profile_avatar_frame.png"
                        alt=""
                        aria-hidden="true"
                        className="relative z-10 w-full h-full object-contain pointer-events-none select-none"
                      />
                      {!rewardState.avatarConfig && (
                        <span
                          className="absolute z-20 -translate-x-1/2 -translate-y-1/2 text-lg font-extrabold text-white drop-shadow-[0_1px_2px_rgba(124,45,18,0.45)] pointer-events-none select-none"
                          style={{ top: '52.5%', left: '50.2%' }}
                        >
                          {studentInitials}
                        </span>
                      )}
                      <span
                        className="absolute z-20 -translate-x-1/2 -translate-y-1/2 text-[8.5px] font-extrabold tracking-tight text-[#5C3A06] uppercase whitespace-nowrap leading-none pointer-events-none select-none"
                        style={{ top: '88.5%', left: '49%' }}
                      >
                        Cấp {studentProgression.currentRank.level}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 pt-0.5 space-y-1">
                      <div className="text-[13px] font-extrabold text-[#1E1B4B] truncate leading-tight">
                        {maskedStudentName}
                      </div>
                      <div className="text-[11px] font-bold text-[#B91C1C] tabular-nums truncate">
                        Cấp {studentProgression.currentRank.level} ·{' '}
                        {studentProgression.totalXp.toLocaleString('vi-VN')} XP ⭐
                      </div>

                      {/* Bronze Level/Rank Frame */}
                      <div className="relative w-full min-h-[34px] h-[36px]">
                        <img
                          src="/assets/aistudio/frames/profile_title_pill.png"
                          alt=""
                          aria-hidden="true"
                          className="w-full h-full object-fill pointer-events-none select-none"
                        />
                        <span className="absolute inset-0 pl-[23%] pr-[8%] py-0.5 flex items-center justify-center text-[9.5px] leading-[1.08] font-extrabold text-[#451A03] whitespace-normal text-center break-words">
                          {studentProgression.currentRank.title}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Streak Pill Frame + KPI Status */}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="relative w-[132px] h-[46px] shrink-0">
                      <img
                        src="/assets/aistudio/frames/profile_streak_pill.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-fill pointer-events-none select-none"
                      />
                      <span className="absolute top-[11%] left-[53%] right-[18%] flex items-center justify-center text-[6.5px] font-extrabold tracking-wider text-amber-100 uppercase leading-none select-none">
                        STREAK
                      </span>
                      <span className="absolute top-[38%] bottom-[13%] left-[8%] right-[14%] flex items-center justify-center text-[10px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(127,29,29,0.5)] whitespace-nowrap tabular-nums">
                        Chuỗi {weeklyKpiSummary.effectiveStreakCount} ngày 🔥
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 text-right text-[10px] font-extrabold tabular-nums">
                      {weeklyKpiSummary.needsMakeup ? (
                        <span className="text-[#DC2626]">Cần làm bài bù</span>
                      ) : weeklyKpiSummary.attendanceAchieved ? (
                        <span className="text-emerald-700">
                          Đạt KPI (+{weeklyKpiSummary.convertedAttendanceScore}đ)
                        </span>
                      ) : (
                        <span className="text-amber-800">
                          Mục tiêu {weeklyKpiSummary.weeklyTarget} XP
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Divider with Snowflake & Candy-Cane XP Progress Bar */}
                  <div className="relative mt-2.5 pt-2.5 border-t border-amber-200/80 space-y-1.5">
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 bg-[#FFFDF9] text-amber-400">
                      <Snowflake className="w-3 h-3" />
                    </span>
                    <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold tabular-nums">
                      <span
                        className={
                          weeklyKpiSummary.attendanceAchieved
                            ? 'text-emerald-700'
                            : weeklyKpiSummary.needsMakeup
                              ? 'text-[#DC2626]'
                              : 'text-slate-700'
                        }
                      >
                        Tuần: {weeklyKpiSummary.weeklyXp}/{weeklyKpiSummary.weeklyTarget} XP
                      </span>
                      {studentProgression.nextRank ? (
                        <span className="text-amber-800 truncate">
                          Còn {studentProgression.xpNeededForNext.toLocaleString('vi-VN')} XP lên Cấp{' '}
                          {studentProgression.nextRank.level} 🚀
                        </span>
                      ) : (
                        <span className="text-amber-800 font-extrabold">Đỉnh cao</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 h-2.5 rounded-full bg-[#FFFDF9] border border-amber-300/80 overflow-hidden p-[1px]">
                        <div
                          className="h-full rounded-full theme-student-xp-bar transition-all duration-500"
                          style={{
                            width: `${Math.max(6, Math.min(100, weeklyKpiSummary.progressPct))}%`,
                          }}
                        />
                      </div>
                      <Gift className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    </div>
                  </div>
                </button>
              </div>
            ) : effectiveTheme === 'tet' ? (
              equippedNameFrame ? (
                <button
                  type="button"
                  onClick={() => setStudentPage('progress')}
                  className="w-full text-left py-1 transition-transform hover:scale-[1.015] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl"
                >
                  <TetNameFrameBanner
                    frame={equippedNameFrame}
                    name={maskedStudentName}
                    subtext={`Cấp ${studentProgression.currentRank.level} · ${studentProgression.totalXp.toLocaleString('vi-VN')} XP`}
                    rankTitle={studentProgression.currentRank.title}
                    showStar
                    avatarConfig={rewardState.avatarConfig}
                    initialsFallback={studentInitials}
                    level={studentProgression.currentRank.level}
                    onAvatarClick={() => setIsAvatarBuilderOpen(true)}
                    avatarTooltip="Bấm để tự tạo Avatar Tết ✨"
                    size="sidebar"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStudentPage('progress')}
                  className="w-full text-left pt-1 pb-1.5 px-1 transition-transform hover:scale-[1.01] cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      role="button"
                      tabIndex={0}
                      title="Bấm để tự tạo Avatar Tết ✨"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsAvatarBuilderOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsAvatarBuilderOpen(true);
                        }
                      }}
                      className="relative w-[70px] h-[70px] shrink-0 cursor-pointer hover:scale-105 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      <div
                        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden bg-gradient-to-br from-[#F59E0B] to-[#C2410C] flex items-center justify-center text-white font-extrabold text-sm shadow-inner z-0"
                        style={{ top: '52.5%', left: '55%', width: '56%', height: '56%' }}
                      >
                        {rewardState.avatarConfig ? (
                          <StudentAvatarSvg config={rewardState.avatarConfig} className="w-full h-full" />
                        ) : (
                          studentInitials
                        )}
                      </div>
                      <img
                        src="/assets/aistudio/tet_student/avatar_wreath_tet.png"
                        alt=""
                        aria-hidden="true"
                        className="relative z-10 w-full h-full object-contain pointer-events-none select-none"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[12.5px] font-extrabold text-[#FFFDF5] truncate leading-tight">
                        {maskedStudentName}
                      </div>
                      <div className="text-[10.5px] font-bold text-[#FDE68A] truncate tabular-nums">
                        Cấp {studentProgression.currentRank.level} ·{' '}
                        {studentProgression.totalXp.toLocaleString('vi-VN')} XP ★
                      </div>
                      <div className="inline-block max-w-full px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFF5D2] to-[#F5D689] border border-[#D9A842] text-[9.5px] font-extrabold text-[#5E2A0B] truncate whitespace-nowrap leading-tight">
                        {studentProgression.currentRank.title}
                      </div>
                    </div>
                  </div>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => setStudentPage('progress')}
                className={`w-full text-left rounded-2xl p-3 transition-colors cursor-pointer ${
                  equippedNameFrame
                    ? equippedNameFrame.containerClass
                    : 'bg-gradient-to-br from-[#FEF9E7] via-[#FEF3C7]/90 to-[#FFEDD5]/85 border border-amber-200/90 hover:border-amber-400'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    role="button"
                    tabIndex={0}
                    title="Bấm để tự tạo Avatar cá nhân ✨"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsAvatarBuilderOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsAvatarBuilderOpen(true);
                      }
                    }}
                    className={`relative w-10 h-10 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white font-extrabold text-xs flex items-center justify-center shadow-xs shrink-0 overflow-hidden cursor-pointer hover:scale-105 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      equippedNameFrame ? equippedNameFrame.avatarRingClass : ''
                    }`}
                  >
                    {rewardState.avatarConfig ? (
                      <StudentAvatarSvg config={rewardState.avatarConfig} className="w-full h-full" />
                    ) : (
                      studentInitials
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#4B2C0A] truncate">
                      {maskedStudentName}
                    </div>
                    <div className="text-[11px] font-semibold text-[#B45309] truncate tabular-nums">
                      Cấp {studentProgression.currentRank.level} ·{' '}
                      {studentProgression.totalXp.toLocaleString('vi-VN')} XP
                    </div>
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-amber-200/80 flex items-center justify-between gap-2 text-[10.5px] font-bold text-[#92400E] tabular-nums">
                  <span className="whitespace-normal text-left leading-tight">
                    {studentProgression.currentRank.title}
                  </span>
                  <span className="shrink-0 whitespace-nowrap">
                    Chuỗi {weeklyKpiSummary.effectiveStreakCount} ngày
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-bold tabular-nums">
                  <span
                    className={
                      weeklyKpiSummary.attendanceAchieved
                        ? 'text-emerald-700'
                        : weeklyKpiSummary.needsMakeup
                          ? 'text-[#DC2626]'
                          : 'text-slate-600'
                    }
                  >
                    Tuần: {weeklyKpiSummary.weeklyXp}/{weeklyKpiSummary.weeklyTarget} XP
                  </span>
                  {weeklyKpiSummary.needsMakeup ? (
                    <span className="text-[#DC2626] font-extrabold">Cần làm bài bù</span>
                  ) : weeklyKpiSummary.attendanceAchieved ? (
                    <span className="text-emerald-700">+{weeklyKpiSummary.convertedAttendanceScore}đ</span>
                  ) : null}
                </div>
                {studentProgression.nextRank && (
                  <div className="mt-0.5 text-[10px] font-semibold text-slate-600 tabular-nums">
                    Còn {studentProgression.xpNeededForNext.toLocaleString('vi-VN')} XP lên Cấp{' '}
                    {studentProgression.nextRank.level}
                  </div>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={async () => {
                await exitFullscreenSafe();
                onExit();
              }}
              className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                effectiveTheme === 'tet'
                  ? 'border-[#F2C96B]/45 bg-[#FFF3D1]/12 text-[#FFF3D1] hover:bg-[#FFF3D1]/22'
                  : 'border-amber-300/90 bg-white text-[#92400E] hover:bg-amber-50'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>
                {isTeacherPreview ? 'Quay lại Giáo viên' : 'Về cổng đăng nhập'}
              </span>
            </button>
          </div>
        </aside>
      )}

      <div className="flex-1 min-w-0 max-w-full flex flex-col relative">
        <TetBlossomBloomOverlay enabled={phase !== 'taking'} hasLeftSidebar={phase !== 'taking'} />
        {/* Top Bar: Full Exam Timer Header (when taking) OR Bright Header Bar (when browsing) */}
        {phase === 'taking' ? (
          <header className="bg-gradient-to-r from-[#312E81] via-[#3730A3] to-[#4338CA] text-white border-b border-indigo-400/30 px-2.5 sm:px-4 md:px-6 min-h-14 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3 sticky top-0 z-30 shadow-xs w-full max-w-full">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 max-w-full">
              <button
                type="button"
                onClick={async () => {
                  await exitFullscreenSafe();
                  onExit();
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-200 hover:text-white cursor-pointer transition-colors min-w-0"
              >
                <ArrowLeft className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="truncate">
                  {isTeacherPreview ? 'Quay lại Giáo viên' : 'Về cổng đăng nhập'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 min-w-0 max-w-full">
              <div
                role="group"
                aria-label="Chỉnh cỡ chữ làm bài"
                className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-lg bg-[#1E1B4B]/55 border border-white/25 text-xs"
              >
                <span className="text-indigo-100 font-semibold hidden sm:inline mr-0.5">
                  Cỡ chữ:
                </span>
                {(
                  [
                    { id: 'sm', label: 'Nhỏ', short: 'A-' },
                    { id: 'md', label: 'Vừa', short: 'A' },
                    { id: 'lg', label: 'Lớn', short: 'A+' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChangeExamFontSize(opt.id)}
                    title={`Cỡ chữ ${opt.label} (${opt.short})`}
                    className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                      examFontSize === opt.id
                        ? 'bg-amber-400 text-[#1E1B4B] shadow-2xs'
                        : 'text-white/90 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {isPracticeMode ? (
                <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-lg bg-emerald-500/25 border border-emerald-300/60 text-emerald-50 text-[10px] sm:text-[11px] font-extrabold tracking-wide whitespace-nowrap">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="md:hidden">LUYỆN TẬP · KHÔNG TÍNH ĐIỂM</span>
                  <span className="hidden md:inline">{PRACTICE_MODE_BANNER_TEXT}</span>
                </span>
              ) : (
                <>
                  {!isFullscreen && (
                    <button
                      type="button"
                      onClick={enterFullscreen}
                      className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg bg-white/15 border border-amber-300/40 text-amber-100 text-[11px] sm:text-xs font-semibold hover:bg-white/25 whitespace-nowrap cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="sm:hidden">Toàn màn hình</span>
                      <span className="hidden sm:inline">Bật toàn màn hình</span>
                    </button>
                  )}
                  <span
                    className={`text-[11px] sm:text-xs font-semibold tabular-nums whitespace-nowrap ${
                      violationCount > 0 ? 'text-amber-300' : 'text-indigo-100'
                    }`}
                  >
                    Thoát: {violationCount}/{MAX_ALLOWED_EXITS}
                  </span>
                </>
              )}
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg bg-[#1E1B4B]/70 border border-amber-300/45 font-mono text-xs sm:text-sm font-semibold text-amber-200 tabular-nums shrink-0">
                <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{formatDurationMMSS(remainingSeconds)}</span>
              </div>
            </div>
          </header>
        ) : (
          <>
            {/* Mobile header */}
            <header
              className={`md:hidden border-b px-3.5 py-2.5 flex items-center justify-between gap-2 sticky top-0 z-30 shadow-2xs ${
                effectiveTheme === 'tet'
                  ? 'tet-student-sidebar-surface'
                  : 'theme-student-sidebar backdrop-blur-md'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={async () => {
                    await exitFullscreenSafe();
                    onExit();
                  }}
                  aria-label={isTeacherPreview ? 'Quay lại Giáo viên' : 'Về đăng nhập'}
                  className={`p-1.5 rounded-lg border cursor-pointer shrink-0 ${
                    effectiveTheme === 'tet'
                      ? 'border-[#F2C96B]/45 bg-[#FFF3D1]/15 text-[#FFE8B3]'
                      : 'border-amber-200 bg-amber-50 text-[#92400E]'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="relative inline-block shrink-0">
                  {effectiveTheme === 'christmas' && (
                    <ChristmasSantaHatOverlay className="absolute -top-2 -left-1.5 w-6 h-5 -rotate-12 z-10" />
                  )}
                  <img
                    src={
                      effectiveTheme === 'tet'
                        ? '/assets/aistudio/tet_student/logo_tet_compact.png'
                        : '/assets/aistudio/image_fe8d2b1f.png'
                    }
                    alt="10diemly"
                    className="h-8 w-auto object-contain rounded-lg block"
                  />
                </span>
                {isGuestMode && (
                  <span className="px-2 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-[10px] font-extrabold text-teal-800 whitespace-nowrap shrink-0">
                    Khách
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto">
                {studentNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = studentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStudentPage(item.id)}
                      aria-label={item.label}
                      className={`relative p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
                        active
                          ? 'theme-student-nav-active shadow-2xs'
                          : effectiveTheme === 'tet'
                            ? 'text-[#FFEEC8]'
                            : 'text-[#B45309] theme-student-nav-idle'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.id === 'quests' && claimableQuestsCount > 0 && (
                        <span className="w-2 h-2 rounded-full bg-[#EA580C] absolute top-1 right-1" />
                      )}
                      {item.id === 'inbox' && unreadTeacherReplies > 0 && (
                        <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1 right-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </header>

            {effectiveTheme === 'exam' && (
              <div className="md:hidden mx-4 mt-3 px-3.5 py-2 rounded-xl bg-teal-700 text-white text-xs font-extrabold flex items-center justify-between gap-2 shadow-xs tabular-nums">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">{examCountdown.label}</span>
                </span>
                <span className="shrink-0 text-amber-200">{examCountdown.statusText}</span>
              </div>
            )}

            {/* Desktop Top Breadcrumb & Context Strip */}
            <div
              className={`relative hidden md:flex items-center justify-between gap-4 px-8 pt-4 pb-2 max-w-6xl w-full mx-auto ${
                effectiveTheme === 'tet' ? 'border-b border-[#EED7A1]/70 mb-1' : ''
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6E563B]">
                <button
                  type="button"
                  onClick={() => setStudentPage('home')}
                  className="hover:opacity-80 cursor-pointer font-bold"
                  style={{ color: 'var(--student-accent-primary)' }}
                >
                  {activeStudentGrade
                    ? `Vật lí ${activeStudentGrade}`
                    : setupGradeFilter !== 'all'
                      ? `Vật lí ${setupGradeFilter}`
                      : 'Vật lí THPT'}
                </button>
                <span aria-hidden="true">/</span>
                <span
                  className={`font-extrabold ${
                    effectiveTheme === 'tet' ? 'text-[#5A120E]' : 'text-[#4B2C0A]'
                  }`}
                >
                  {activeNavMeta.label}
                </span>
                {effectiveTheme === 'tet' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9A3412] ml-1">
                    <span aria-hidden="true">🌸</span>
                    <span>Xuân Đinh Mùi 2027</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {isGuestMode && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-[11px] font-extrabold text-teal-800 whitespace-nowrap">
                    <span>Chế độ Luyện tập tự do (Khách)</span>
                    <span className="text-teal-600 font-semibold">· Lưu trên thiết bị</span>
                  </div>
                )}
                {effectiveTheme === 'exam' && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-700 text-white text-xs font-extrabold shadow-2xs tabular-nums whitespace-nowrap">
                    <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>
                      {examCountdown.label}: {examCountdown.statusText}
                    </span>
                  </div>
                )}
                {themeSettings.particlesEnabled &&
                  (effectiveTheme === 'christmas' || effectiveTheme === 'tet') && (
                    <button
                      type="button"
                      onClick={() => setLocalParticlesMuted(!localParticlesMuted)}
                      title={
                        effectiveTheme === 'tet'
                          ? localParticlesMuted
                            ? 'Bật hiệu ứng hoa nở bay theo con trỏ chuột'
                            : 'Tắt hiệu ứng hoa nở chủ đề Tết'
                          : localParticlesMuted
                            ? 'Bật hiệu ứng tuyết rơi nhẹ theo mùa'
                            : 'Tạm tắt hiệu ứng tuyết rơi để nhẹ máy'
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF7] border border-[#E5C886] text-[11px] font-bold text-[#6B4218] hover:bg-[#FFF5DC] cursor-pointer whitespace-nowrap shadow-2xs"
                    >
                      {effectiveTheme === 'tet' ? (
                        <span className="text-xs leading-none">🌸</span>
                      ) : (
                        <Snowflake className="w-3.5 h-3.5 text-sky-600" />
                      )}
                      <span>
                        {effectiveTheme === 'tet'
                          ? localParticlesMuted
                            ? 'Hoa nở: Tắt'
                            : 'Hoa nở: Bật'
                          : localParticlesMuted
                            ? 'Bật hiệu ứng'
                            : 'Tắt hiệu ứng'}
                      </span>
                    </button>
                  )}
                {rewardState.pendingBoxes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveMysteryBox(rewardState.pendingBoxes[0])}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-white text-xs font-extrabold hover:brightness-105 cursor-pointer whitespace-nowrap shadow-xs ${
                      effectiveTheme === 'christmas'
                        ? 'bg-gradient-to-r from-[#DC2626] to-[#15803D]'
                        : effectiveTheme === 'tet'
                          ? 'bg-gradient-to-r from-[#DC2F1F] to-[#A91610] border border-[#E8B84E]'
                          : 'bg-gradient-to-r from-[#F59E0B] to-[#EA580C]'
                    }`}
                  >
                    {effectiveTheme === 'christmas' ? (
                      <Christmas3DGiftBox className="w-4 h-4 shrink-0" />
                    ) : effectiveTheme === 'tet' ? (
                      <span className="text-sm leading-none">🧧</span>
                    ) : (
                      <Gift className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {effectiveTheme === 'tet'
                        ? `Nhận Lì Xì Tết (${rewardState.pendingBoxes.length})`
                        : `Mở ${themeMeta.giftBoxShortName} (${rewardState.pendingBoxes.length})`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStudentPage('progress')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold cursor-pointer whitespace-nowrap tabular-nums ${
                    effectiveTheme === 'tet'
                      ? 'bg-[#FFF3D1] border-[#E4C27D] text-[#7A3F0A] hover:bg-[#FEE9B2]'
                      : 'bg-amber-50 border-amber-200 text-[#B45309] hover:bg-amber-100/80'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>
                    {studentProgression.totalXp.toLocaleString('vi-VN')} XP · Cấp{' '}
                    {studentProgression.currentRank.level}
                    {studentProgression.nextRank
                      ? ` · còn ${studentProgression.xpNeededForNext.toLocaleString('vi-VN')} XP`
                      : ''}
                  </span>
                </button>
                {isTeacherPreview && (
                  <button
                    type="button"
                    onClick={async () => {
                      await exitFullscreenSafe();
                      onExit();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold cursor-pointer whitespace-nowrap shadow-2xs ${
                      effectiveTheme === 'tet'
                        ? 'bg-[#FFFDF6] border-[#E4C27D] text-[#6E1610] hover:bg-[#FFF3D8]'
                        : 'bg-white border-amber-300 text-[#92400E] hover:bg-amber-50'
                    }`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại giao diện Giáo viên</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}

      <main
        className={
          phase === 'taking'
            ? 'flex-1 w-full max-w-full lg:max-w-[96vw] mx-auto px-2.5 sm:px-4 md:px-6 py-3 sm:py-5 pb-24 lg:pb-6 overflow-x-hidden lg:overflow-x-clip'
            : 'flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8'
        }
      >
        {phase !== 'taking' && user && !isTeacherPreview && googleBindState === 'checking' && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-white border border-indigo-200 flex items-center gap-2.5 text-xs font-semibold text-[#4338CA] shadow-2xs">
            <Loader2 className="w-4 h-4 animate-spin text-[#6D28D9] shrink-0" />
            <span>
              Đang đối chiếu email{' '}
              <strong className="text-[#1E1B4B]">{user.email || user.displayName}</strong> với danh sách lớp học...
            </span>
          </div>
        )}

        {phase !== 'taking' && user && !isTeacherPreview && googleBindState === 'needs_binding' && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xác nhận họ tên trong danh sách lớp"
            className="fixed inset-0 z-50 bg-[#1E1B4B]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <div className="bg-white border border-indigo-200 rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl my-auto">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-indigo-100">
                <div>
                  <div className="text-[11px] font-bold tracking-[0.08em] text-[#6D28D9] uppercase">
                    Bắt buộc xác nhận danh sách lớp
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#1E1B4B] mt-0.5">
                    Chọn đúng Lớp &amp; Họ tên của bạn
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Tài khoản Google <strong className="text-[#1E1B4B]">{user.displayName || user.email}</strong>{' '}
                    {user.email ? `(${user.email}) ` : ''}
                    chưa liên kết cố định vào mã học sinh nào. Hãy chọn đúng tên của bạn trong sổ điểm lớp để gắn vĩnh viễn tài khoản Google này (chỉ làm 1 lần duy nhất).
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-start">
                  {loadedRoster && googleMatchSource && (
                    <button
                      type="button"
                      onClick={() => setGoogleBindState('matched')}
                      className="text-xs font-semibold text-[#4F46E5] hover:text-[#312E81] underline cursor-pointer"
                    >
                      Giữ lớp {loadedRoster.className}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void signOut(auth)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 bg-white hover:bg-[#F5F7FF] text-xs font-semibold text-[#475569] cursor-pointer"
                    title="Đăng xuất để chọn tài khoản Google khác"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Đổi tài khoản</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveGoogleBinding} className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-[#1E1B4B] mr-1">Lọc theo khối:</span>
                  <button
                    type="button"
                    onClick={() => setBindGradeFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      bindGradeFilter === 'all'
                        ? 'bg-[#4F46E5] text-white'
                        : 'bg-[#F5F7FF] text-[#475569] hover:bg-indigo-100'
                    }`}
                  >
                    Tất cả ({openRosters.length})
                  </button>
                  {GRADE_LEVEL_OPTIONS.map((opt) => {
                    const count = openRosters.filter(
                      (r) => inferRosterGrade(r, teacherClasses) === opt.key
                    ).length;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setBindGradeFilter(opt.key);
                          if (bindRoster && inferRosterGrade(bindRoster, teacherClasses) !== opt.key) {
                            setBindRoster(null);
                            setBindSelectedEntry(null);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          bindGradeFilter === opt.key
                            ? 'bg-[#4F46E5] text-white'
                            : 'bg-[#F5F7FF] text-[#475569] hover:bg-indigo-100'
                        }`}
                      >
                        {opt.label} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="google-bind-class-select"
                      className="block text-xs font-bold text-[#1E1B4B] mb-1.5"
                    >
                      1. Chọn lớp của bạn
                    </label>
                    <select
                      id="google-bind-class-select"
                      value={bindRoster ? normalizeJoinCode(bindRoster.joinCode) : ''}
                      onChange={(e) => {
                        const code = normalizeJoinCode(e.target.value);
                        const hit = openRosters.find((r) => normalizeJoinCode(r.joinCode) === code);
                        if (hit) {
                          selectBindRoster(hit, user.displayName || '');
                        } else {
                          setBindRoster(null);
                          setBindSelectedEntry(null);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                    >
                      <option value="">-- Chọn lớp trong danh sách ({filteredBindRosters.length} lớp) --</option>
                      {filteredBindRosters.map((r) => {
                        const rGrade = inferRosterGrade(r, teacherClasses);
                        return (
                          <option key={r.joinCode} value={normalizeJoinCode(r.joinCode)}>
                            {rGrade ? `${formatGradeLabel(rGrade)} · ` : ''}Lớp {r.className} · {r.subject} (Mã: {r.joinCode})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="google-bind-join-code"
                      className="block text-xs font-bold text-[#1E1B4B] mb-1.5"
                    >
                      Hoặc nhập Mã lớp
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="google-bind-join-code"
                        type="text"
                        value={bindJoinCodeInput}
                        onChange={(e) => {
                          setBindJoinCodeInput(e.target.value.toUpperCase());
                          if (bindError) setBindError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleFindBindRosterByCode(bindJoinCodeInput);
                          }
                        }}
                        placeholder="VD: LY12A1..."
                        className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-sm font-mono uppercase text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                      />
                      <button
                        type="button"
                        disabled={bindLookupLoading}
                        onClick={() => void handleFindBindRosterByCode(bindJoinCodeInput)}
                        className="px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-indigo-50 whitespace-nowrap disabled:opacity-60 cursor-pointer"
                      >
                        {bindLookupLoading ? 'Đang tìm...' : 'Tìm lớp'}
                      </button>
                    </div>
                  </div>
                </div>

                {bindRoster && (() => {
                  const hasStrictMatch = Boolean(
                    user.displayName &&
                      bindRoster.studentEntries.some((s) =>
                        isStrictFullNameMatch(s.fullName, user.displayName)
                      )
                  );
                  const googleTokenKey = normalizeStudentNameTokenKey(user.displayName);
                  const sortedEntries = [...bindRoster.studentEntries].sort((a, b) => {
                    const aStrict = isStrictFullNameMatch(a.fullName, user.displayName);
                    const bStrict = isStrictFullNameMatch(b.fullName, user.displayName);
                    if (aStrict !== bStrict) return aStrict ? -1 : 1;
                    const aToken =
                      Boolean(googleTokenKey) &&
                      normalizeStudentNameTokenKey(a.fullName) === googleTokenKey;
                    const bToken =
                      Boolean(googleTokenKey) &&
                      normalizeStudentNameTokenKey(b.fullName) === googleTokenKey;
                    if (aToken !== bToken) return aToken ? -1 : 1;
                    return a.fullName.localeCompare(b.fullName, 'vi');
                  });

                  return (
                    <div className="p-4 rounded-xl bg-[#F5F7FF] border border-indigo-100 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-[#047857] flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Lớp {bindRoster.className} · {bindRoster.subject} ({bindRoster.studentEntries.length} học sinh)
                          </span>
                        </div>
                      </div>

                      {bindRoster.studentEntries.length > 0 ? (
                        <div className="space-y-2.5">
                          {!hasStrictMatch && (
                            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                              <span>
                                Tên Google <strong>&ldquo;{user.displayName || user.email}&rdquo;</strong> chưa khớp hoàn toàn với danh sách Lớp {bindRoster.className}. Bạn bắt buộc phải chọn đúng Họ và tên của mình bên dưới để liên kết vào đúng mã học sinh (G...).
                              </span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-bold text-[#1E1B4B]">
                              2. Chọn đúng Họ và tên của bạn trong sổ điểm *
                            </label>
                            <div className="relative w-full sm:w-56">
                              <Search className="w-3.5 h-3.5 text-[#6366F1] absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={bindRosterSearch}
                                onChange={(e) => setBindRosterSearch(e.target.value)}
                                placeholder="Tìm nhanh tên hoặc mã G..."
                                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                            {sortedEntries
                              .filter((s) => {
                                const q = bindRosterSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  s.fullName.toLowerCase().includes(q) ||
                                  (s.studentCode || '').toLowerCase().includes(q)
                                );
                              })
                              .map((stu, idx) => {
                                const isPicked = bindSelectedEntry?.id === stu.id;
                                const isBoundToOther = Boolean(
                                  stu.linkedUid && stu.linkedUid !== user.uid
                                );
                                const isTokenSuggestion =
                                  !isBoundToOther &&
                                  Boolean(user.displayName) &&
                                  doStudentNamesMatch(stu.fullName, user.displayName);

                                return (
                                  <button
                                    key={stu.id}
                                    type="button"
                                    disabled={isBoundToOther}
                                    onClick={() => {
                                      setBindSelectedEntry(stu);
                                      setBindCustomName(stu.fullName);
                                      setBindError(null);
                                    }}
                                    title={
                                      isBoundToOther
                                        ? 'Hồ sơ này đã liên kết với một Gmail khác. Liên hệ giáo viên nếu cần mở lại.'
                                        : undefined
                                    }
                                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors ${
                                      isBoundToOther
                                        ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                                        : isPicked
                                          ? 'bg-[#EDE9FE] border-[#6D28D9] ring-1 ring-[#6D28D9]/35 cursor-pointer'
                                          : isTokenSuggestion
                                            ? 'bg-amber-50/70 border-amber-300 hover:border-[#6D28D9] cursor-pointer'
                                            : 'bg-white border-indigo-100 hover:border-indigo-300 cursor-pointer'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold text-[#1E1B4B] truncate flex items-center gap-1.5">
                                        <span className="truncate">
                                          {idx + 1}. {stu.fullName}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-[#5B21B6] truncate mt-0.5">
                                        {stu.studentCode ? `Mã HS: ${stu.studentCode}` : 'Chưa có mã HS'}
                                        {isTokenSuggestion ? ' · Gợi ý khớp tên' : ''}
                                        {isBoundToOther
                                          ? ' · Đã liên kết tài khoản khác'
                                          : stu.email
                                            ? ' · Đã gắn email'
                                            : ''}
                                      </div>
                                    </div>
                                    {isPicked && (
                                      <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label
                            htmlFor="google-bind-custom-name"
                            className="block text-xs font-bold text-[#1E1B4B] mb-1.5"
                          >
                            2. Lớp chưa nhập sổ điểm — Nhập Họ và tên của bạn *
                          </label>
                          <input
                            id="google-bind-custom-name"
                            type="text"
                            value={bindCustomName}
                            onChange={(e) => {
                              setBindCustomName(e.target.value);
                              if (bindError) setBindError(null);
                            }}
                            placeholder="Ví dụ: Nguyễn Văn An"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}

                {bindError && (
                  <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                    {bindError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-indigo-100">
                  <div className="text-[11px] text-[#597169]">
                    Nếu chưa thấy tên mình trong danh sách lớp, hãy báo thầy/cô bổ sung vào sổ lớp.
                  </div>
                  <button
                    type="submit"
                    disabled={
                      savingBinding ||
                      !bindRoster ||
                      (bindRoster.studentEntries.length > 0 && !bindSelectedEntry)
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] hover:opacity-95 text-white text-xs sm:text-sm font-bold disabled:opacity-55 cursor-pointer shadow-xs"
                  >
                    {savingBinding && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{savingBinding ? 'Đang lưu liên kết...' : 'Xác nhận liên kết & Vào lớp'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {phase !== 'taking' && studentPage === 'home' ? (
          <StudentExploreHome
            studentName={studentName}
            studentUid={!isTeacherPreview && !isGuestMode ? user?.uid : undefined}
            studentKey={studentJournalKey}
            isGuestMode={isGuestMode}
            availableExams={availableExams}
            journalEntries={journalEntries}
            progression={studentProgression}
            streak={dailyStreak}
            weeklyKpi={weeklyKpiSummary}
            activeClassRoster={loadedRoster}
            selectableClassRosters={selectableClassRosters}
            teacherClasses={teacherClasses}
            privacyMaskIdentity={privacySettings.maskIdentityOnScreen}
            rewardState={rewardState}
            onOpenPendingBox={(box) => setActiveMysteryBox(box)}
            onOpenRewardBag={() => setStudentPage('progress')}
            onSelectClassJoinCode={(code) => {
              setEntryMode('class');
              void lookupClassByCode(code);
            }}
            onSelectExamToStart={(exam, practiceMode) => {
              if (isGuestMode) {
                void resetAndStartExam(exam, { practiceMode: true, enterFs: false });
                return;
              }
              setSelectedExam(exam);
              setExamModeChoice(practiceMode ? 'practice' : 'exam');
              setStudentPage('exam');
              setPhase('setup');
            }}
            onGoToExamRoom={() => {
              if (isGuestMode) {
                setExamModeChoice('practice');
                setStudentPage('practice');
                return;
              }
              setExamModeChoice('exam');
              setStudentPage('exam');
              setPhase('setup');
            }}
            onGoToPracticeRoom={() => {
              setExamModeChoice('practice');
              setStudentPage('practice');
            }}
            onGoToTheory={(grade) => {
              if (grade) setTheoryGradeIntent(grade);
              setStudentPage('theory');
            }}
            onGoToLab={(tab) => {
              setLabTabIntent(tab);
              setStudentPage('lab');
            }}
            onGoToWorkbook={handleOpenWorkbookDeepLink}
            onGoToProgress={() => setStudentPage('progress')}
          />
        ) : phase !== 'taking' && studentPage === 'quests' ? (
          <SystemQuestsView
            studentName={maskedStudentName}
            rewardState={rewardState}
            currentStreak={effectiveCurrentStreak}
            todayCompleted={dailyStreak.todayCompleted}
            onClaimQuest={(questId) => {
              const res = claimSystemQuestReward({
                studentKey: studentJournalKey,
                questId,
                currentStreak: effectiveCurrentStreak,
                todayCompleted: dailyStreak.todayCompleted,
                state: loadStudentRewardState(studentJournalKey),
              });
              if (res.success) {
                persistAndSyncRewards(res.state);
              }
            }}
            onNavigateTarget={(target) => {
              if (target === 'lab') {
                setLabTabIntent('virtual');
                setStudentPage('lab');
              } else if (target === 'exam') {
                if (isGuestMode) {
                  setExamModeChoice('practice');
                  setStudentPage('practice');
                } else {
                  setExamModeChoice('exam');
                  setStudentPage('exam');
                  setPhase('setup');
                }
              } else if (target === 'theory') {
                setStudentPage('theory');
              } else {
                setExamModeChoice('practice');
                setStudentPage('practice');
              }
            }}
          />
        ) : phase !== 'taking' && studentPage === 'practice' ? (
          <StudentPracticeView
            availableExams={availableExams}
            journalEntries={journalEntries}
            activeClassRoster={isGuestMode ? null : loadedRoster}
            selectableClassRosters={isGuestMode ? [] : selectableClassRosters}
            teacherClasses={teacherClasses}
            studentName={studentName.trim() || user?.displayName || 'Học sinh'}
            avatarConfig={rewardState.avatarConfig || null}
            equippedFrameId={rewardState.equippedFrameId ?? null}
            isGuestMode={isGuestMode}
            onFinishPracticeGame={({ exam, answers, durationSeconds }): PracticeGameFinishSummary => {
              const totalScore = Number(
                answers.reduce((sum, a) => sum + a.score, 0).toFixed(2)
              );
              const maxScore = Number(
                exam.questions.reduce((sum, q) => sum + q.maxScore, 0).toFixed(2)
              );
              const score10 =
                maxScore > 0 ? Number(((totalScore / maxScore) * 10).toFixed(2)) : 0;
              const wrongCount = answers.filter((a) => !a.isCorrect).length;
              const submissionUid =
                user?.uid || resolvedGuestStudentUid || studentJournalKey || 'guest_practice';
              const finalResult: Submission = {
                id: `local_game_${Date.now().toString(36)}`,
                examId: exam.id,
                examTitle: exam.title,
                teacherId: exam.teacherId,
                studentUid: submissionUid,
                ...(resolvedStudentCode ? { studentCode: resolvedStudentCode } : {}),
                studentName: studentName.trim() || user?.displayName || 'Học sinh tự luyện',
                className: className.trim(),
                durationSeconds,
                violationCount: 0,
                status: 'graded',
                totalScore,
                maxScore,
                teacherComment: '',
                aiAnalysis: '',
                parentPhone: '',
                submittedAt: new Date().toISOString(),
                answers,
              };

              const correctCount = answers.filter(
                (a) => a.isCorrect || (a.maxScore > 0 && a.score >= a.maxScore - 0.001)
              ).length;
              let awardedPracticeXp = 0;

              if (!privacySettings.sharedDeviceMode) {
                const conqueredKeys = answers
                  .filter(
                    (a) => a.isCorrect || (a.maxScore > 0 && a.score >= a.maxScore - 0.001)
                  )
                  .map((a) => `q_${exam.id}_${a.questionId}`);
                if (conqueredKeys.length > 0) {
                  recordConqueredQuestions(conqueredKeys);
                }
                const practiceRes = awardPracticeXP({
                  studentKey: studentJournalKey,
                  correctCount,
                  totalQuestions: exam.questions.length,
                  score10,
                  durationSeconds: finalResult.durationSeconds,
                  source: 'practice_explore',
                  state: loadStudentRewardState(studentJournalKey),
                });
                awardedPracticeXp = practiceRes.xpAwarded;
                persistAndSyncRewards(practiceRes.state);
              }

              return {
                savedXp: awardedPracticeXp,
                isDoubleXp: false,
                isRedoReduced: false,
                score10,
                totalScore,
                maxScore,
                wrongCount,
              };
            }}
            onSelectClassJoinCode={(code) => {
              setEntryMode('class');
              void lookupClassByCode(code);
            }}
            onSelectExamToStart={(exam, isPractice) => {
              void resetAndStartExam(exam, { practiceMode: isPractice, enterFs: false });
            }}
            onGoToExamRoom={() => {
              if (isGuestMode) {
                setExamModeChoice('practice');
                setStudentPage('practice');
                return;
              }
              setIsPracticeMode(false);
              setStudentPage('exam');
              setPhase('setup');
            }}
            onOpenChapter3Workbook={(lesson) =>
              handleOpenWorkbookDeepLink({ book: 'VL12_C3', lesson })
            }
          />
        ) : phase !== 'taking' && studentPage === 'workbook' ? (
          <StudentWorkbookView
            studentUid={!isTeacherPreview && !isGuestMode ? user?.uid : undefined}
            studentName={studentName.trim() || user?.displayName || 'Học sinh Vật lí'}
            studentCode={resolvedStudentCode}
            studentGrade={resolvedStudentGrade}
            classJoinCode={loadedRoster?.joinCode || activeClassObj?.joinCode}
            studentKey={studentJournalKey}
            activeClassRoster={loadedRoster}
            boundTeacherId={
              loadedRoster?.teacherId || activeClassObj?.teacherId || verifiedStudent?.teacherId
            }
            deepLinkParams={activeWorkbookDeepLink}
            isGuestMode={isGuestMode}
            isTeacherPreview={isTeacherPreview}
            rewardState={rewardState}
            onWorkbookXpAwarded={persistAndSyncRewards}
            onSignInRequest={onSignInRequest}
            onClearDeepLink={() => {
              setActiveWorkbookDeepLink(null);
              onClearWorkbookDeepLink?.();
            }}
          />
        ) : phase !== 'taking' && studentPage === 'wrong_bank' ? (
          <WrongQuestionNotebookView
            studentName={maskedStudentName}
            studentKey={studentJournalKey}
            submissions={studentSubmissions}
            examsById={examsByIdMap}
            loading={journalLoading}
            initialTopicFilter={notebookTopicFilter}
            onRefresh={() => void refreshStudentJournal()}
            onGoToExamRoom={() => {
              if (isGuestMode) {
                setStudentPage('practice');
                return;
              }
              setStudentPage('exam');
              setPhase('setup');
            }}
            onGoToProgress={() => setStudentPage('progress')}
          />
        ) : phase !== 'taking' && studentPage === 'theory' ? (
          <TheoryReviewView
            referenceMaterials={teacherReferenceMaterials}
            roleLabel="student"
            entries={journalEntries}
            initialGrade={theoryGradeIntent}
            onOpenProgress={() => setStudentPage('progress')}
            studentKey={studentJournalKey}
            awardedTheoryIds={rewardState.awardedTheoryIds}
            awardedChapterIds={rewardState.awardedChapterIds}
            onTheoryQuizCompleted={persistAndSyncRewards}
            onOpenChapter3Workbook={(lesson) =>
              handleOpenWorkbookDeepLink({ book: 'VL12_C3', lesson })
            }
          />
        ) : phase !== 'taking' && studentPage === 'lab' ? (
          <PhysicsLabView
            roleLabel="student"
            teacherId={isGuestMode ? undefined : loadedRoster?.teacherId}
            userId={!isTeacherPreview && !isGuestMode ? user?.uid : undefined}
            studentKey={studentJournalKey}
            awardedLabIds={rewardState.awardedLabIds}
            studentClassName={className.trim()}
            activeClassRoster={loadedRoster}
            teacherClasses={teacherClasses}
            entries={journalEntries}
            initialLabTab={labTabIntent}
            onOpenProgress={() => setStudentPage('progress')}
            onLabChallengeCompleted={(nextState) => persistAndSyncRewards(nextState)}
          />
        ) : phase !== 'taking' && studentPage === 'physics_life' ? (
          <PhysicsLifeView
            roleLabel="student"
            teacherId={isGuestMode ? undefined : loadedRoster?.teacherId}
            userId={!isTeacherPreview && !isGuestMode ? user?.uid : undefined}
            studentKey={studentJournalKey}
            studentGrade={resolvedStudentGrade}
            awardedVideoIds={rewardState.awardedVideoIds || []}
            onOpenProgress={() => setStudentPage('progress')}
            onVideoCompleted={(nextState) => persistAndSyncRewards(nextState)}
          />
        ) : phase !== 'taking' && studentPage === 'progress' ? (
          <StudentProgressView
            studentUid={!isTeacherPreview && !isGuestMode ? user?.uid : undefined}
            boundTeacherId={
              loadedRoster?.teacherId || activeClassObj?.teacherId || verifiedStudent?.teacherId
            }
            classJoinCode={loadedRoster?.joinCode || activeClassObj?.joinCode}
            studentName={maskedStudentName}
            className={className.trim()}
            gradeHint={resolvedStudentGrade}
            studentCode={maskedStudentCode}
            rosterEntryId={matchedRosterEntry?.id}
            rawStudentName={studentName.trim()}
            rawStudentCode={resolvedStudentCode}
            studentKey={studentJournalKey}
            entries={journalEntries}
            submissions={studentSubmissions}
            examsById={examsByIdMap}
            availableExams={availableExams}
            activeClassRoster={loadedRoster}
            weeklyTarget={activeWeeklyTarget}
            attendanceBonusScore={activeAttendanceBonusScore}
            wrongQuestionsCount={wrongNotebookItems.length}
            loading={journalLoading}
            privacyMasked={privacySettings.maskIdentityOnScreen}
            rewardState={rewardState}
            onOpenPendingBox={(box) => setActiveMysteryBox(box)}
            onToggleDoubleXpArmed={handleToggleDoubleXpArmed}
            onEquipFrame={handleEquipFrame}
            onPinShowcase={handlePinShowcase}
            onSaveAvatarConfig={handleSaveAvatarConfig}
            onOpenChapter3Workbook={(lesson) =>
              handleOpenWorkbookDeepLink({ book: 'VL12_C3', lesson })
            }
            onRefresh={() => void refreshStudentJournal()}
            onGoToExamRoom={() => {
              if (isGuestMode) {
                setStudentPage('practice');
                return;
              }
              setStudentPage('exam');
              setPhase('setup');
            }}
            onGoToTheory={() => {
              setStudentPage('theory');
              setPhase('setup');
            }}
            onGoToLab={() => {
              setLabTabIntent('sim');
              setStudentPage('lab');
              setPhase('setup');
            }}
            onOpenWrongNotebook={(topic) => {
              setNotebookTopicFilter(topic || 'all');
              setStudentPage('wrong_bank');
            }}
            onOpenGuidePrivacy={() => setStudentPage('guide')}
            onRetakeExam={(examId, examCode) => {
              const found =
                availableExams.find((e) => e.id === examId) ||
                (examCode
                  ? availableExams.find(
                      (e) => e.examCode.toLowerCase() === examCode.toLowerCase()
                    )
                  : undefined);
              if (isGuestMode) {
                if (found) {
                  void resetAndStartExam(found, { practiceMode: true, enterFs: false });
                  return;
                }
                setStudentPage('practice');
                return;
              }
              if (found) {
                setSelectedExam(found);
              }
              setStudentPage('exam');
              setPhase('setup');
            }}
          />
        ) : phase !== 'taking' && studentPage === 'leaderboard' ? (
          <ClassLeaderboardView
            activeClassRoster={loadedRoster}
            currentStudentName={studentName.trim() || user?.displayName || ''}
            currentStudentCode={resolvedStudentCode}
            currentEntryId={matchedRosterEntry?.id}
            currentTotalXp={studentProgression.totalXp}
            currentWeeklyXp={weeklyKpiSummary.weeklyXp}
            currentLevel={studentProgression.currentRank.level}
            currentStreak={weeklyKpiSummary.effectiveStreakCount}
            currentEquippedFrameId={rewardState.equippedFrameId}
            currentAvatarConfig={rewardState.avatarConfig || null}
            currentPinnedTitleLabel={pinnedShowcaseMeta.pinnedTitleLabel}
            currentPinnedTitleTier={pinnedShowcaseMeta.pinnedTitleTier}
            currentPinnedCertBadgeLabel={pinnedShowcaseMeta.pinnedCertBadgeLabel}
            currentPinnedCertBadgeTier={pinnedShowcaseMeta.pinnedCertBadgeTier}
            currentPinnedCertBadgeEmoji={pinnedShowcaseMeta.pinnedCertBadgeEmoji}
            privacyMasked={privacySettings.maskIdentityOnScreen}
            loading={journalLoading}
            onRefresh={() => {
              if (loadedRoster?.joinCode) {
                void lookupClassByCode(loadedRoster.joinCode);
              }
              void refreshStudentJournal();
            }}
            onGoToExamRoom={() => {
              setStudentPage('exam');
              setPhase('setup');
            }}
          />
        ) : phase !== 'taking' && studentPage === 'inbox' ? (
          <StudentChatDrawerModal
            mode="page"
            initialTab="teacher"
            teacherId={activeChatTeacherId}
            studentId={activeChatStudentId}
            studentUid={user?.uid}
            studentName={studentName.trim() || user?.displayName || 'Học sinh'}
            studentCode={resolvedStudentCode}
            className={className || loadedRoster?.className || 'Tự do'}
            classJoinCode={loadedRoster?.joinCode || activeClassObj?.joinCode}
          />
        ) : phase !== 'taking' && studentPage === 'guide' ? (
          <StudentGuideAndPrivacyView
            studentName={studentName}
            className={className}
            studentCode={resolvedStudentCode}
            journalEntries={journalEntries}
            privacySettings={privacySettings}
            onUpdatePrivacySettings={setPrivacySettings}
            onAfterLocalWipe={() => {
              setJournalEntries([]);
              setStudentSubmissions([]);
              setMasteredTheoryIds(new Set());
              setSolvedLabIds(new Set());
              setVerifiedStudent(null);
              setSelectedRosterEntry(null);
              if (!user && !isTeacherPreview) {
                setStudentName('');
                setClassName('');
                setStudentCodeInput('');
              }
            }}
            onGoToExamRoom={() => {
              if (isGuestMode) {
                setStudentPage('practice');
                return;
              }
              setStudentPage('exam');
              setPhase('setup');
            }}
            onGoToProgress={() => setStudentPage('progress')}
          />
        ) : phase !== 'taking' && studentPage === 'review_submissions' ? (
          <StudentSubmissionLookupView
            examsById={examsByIdMap}
            initialRoster={loadedRoster}
            initialEntry={selectedRosterEntry}
            onBackToExamSetup={() => {
              setStudentPage('exam');
              setPhase('setup');
            }}
          />
        ) : phase === 'setup' && activeSetupGame ? (
          <PracticeGameModeRunner
            exam={activeSetupGame.exam}
            mode={activeSetupGame.mode}
            essayVariants={activeSetupGame.essayVariants}
            convertWarning={activeSetupGame.convertWarning}
            studentName={studentName.trim() || user?.displayName || 'Học sinh'}
            avatarConfig={rewardState.avatarConfig || null}
            equippedFrameId={rewardState.equippedFrameId ?? null}
            onFinishSave={({ exam, answers, durationSeconds }): PracticeGameFinishSummary => {
              const totalScore = Number(
                answers.reduce((sum, a) => sum + a.score, 0).toFixed(2)
              );
              const maxScore = Number(
                exam.questions.reduce((sum, q) => sum + q.maxScore, 0).toFixed(2)
              );
              const score10 =
                maxScore > 0 ? Number(((totalScore / maxScore) * 10).toFixed(2)) : 0;
              const wrongCount = answers.filter((a) => !a.isCorrect).length;
              const submissionUid =
                user?.uid || resolvedGuestStudentUid || studentJournalKey || 'guest_practice';
              const finalResult: Submission = {
                id: `local_game_${Date.now().toString(36)}`,
                examId: exam.id,
                examTitle: exam.title,
                teacherId: exam.teacherId,
                studentUid: submissionUid,
                ...(resolvedStudentCode ? { studentCode: resolvedStudentCode } : {}),
                studentName: studentName.trim() || user?.displayName || 'Học sinh tự luyện',
                className: className.trim(),
                durationSeconds,
                violationCount: 0,
                status: 'graded',
                totalScore,
                maxScore,
                teacherComment: '',
                aiAnalysis: '',
                parentPhone: '',
                submittedAt: new Date().toISOString(),
                answers,
              };

              const correctCount = answers.filter(
                (a) => a.isCorrect || (a.maxScore > 0 && a.score >= a.maxScore - 0.001)
              ).length;
              let awardedPracticeXp = 0;

              if (!privacySettings.sharedDeviceMode) {
                const conqueredKeys = answers
                  .filter(
                    (a) => a.isCorrect || (a.maxScore > 0 && a.score >= a.maxScore - 0.001)
                  )
                  .map((a) => `q_${exam.id}_${a.questionId}`);
                if (conqueredKeys.length > 0) {
                  recordConqueredQuestions(conqueredKeys);
                }
                const practiceRes = awardPracticeXP({
                  studentKey: studentJournalKey,
                  correctCount,
                  totalQuestions: exam.questions.length,
                  score10,
                  durationSeconds: finalResult.durationSeconds,
                  source: 'practice_game',
                  state: loadStudentRewardState(studentJournalKey),
                });
                awardedPracticeXp = practiceRes.xpAwarded;
                persistAndSyncRewards(practiceRes.state);
              }

              return {
                savedXp: awardedPracticeXp,
                isDoubleXp: false,
                isRedoReduced: false,
                score10,
                totalScore,
                maxScore,
                wrongCount,
              };
            }}
            onSwitchMode={() => {
              setActiveSetupGame(null);
              setExamModeChoice('practice');
            }}
            onExit={() => {
              setActiveSetupGame(null);
            }}
          />
        ) : (
          <>
            {/* PHASE 1: SETUP */}
            {phase === 'setup' && (
              <div className="max-w-2xl mx-auto space-y-4">
                {pendingSubmissionBackup && (
                  <div className="rounded-2xl border-2 border-[#FCA5A5] bg-[#FEF2F2] p-4 sm:p-5 space-y-3 shadow-xs">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="text-sm font-extrabold text-[#991B1B]">
                          Có bài làm đang chờ gửi lại lên hệ thống
                        </div>
                        <p className="text-xs text-[#7F1D1D] leading-relaxed">
                          Bài thi <strong>{pendingSubmissionBackup.exam.title}</strong> ({pendingSubmissionBackup.studentName} · Lớp {pendingSubmissionBackup.className}) đã được lưu tạm an toàn trên thiết bị của bạn vì lần gửi trước gặp sự cố:{' '}
                          <strong>{pendingSubmissionBackup.errorMessage}</strong>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={retryingPendingSubmit}
                        onClick={() => void handleRetryPendingSubmission()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {retryingPendingSubmit ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {retryingPendingSubmit ? 'Đang gửi lại bài làm...' : 'Gửi lại bài làm'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={retryingPendingSubmit}
                        onClick={() => {
                          setPendingSubmissionBackup(null);
                          setSubmissionErrorMsg(null);
                          clearPendingSubmissionFromLocalStorage();
                        }}
                        className="px-3 py-2 rounded-xl border border-[#FECACA] bg-white text-xs font-semibold text-[#7F1D1D] hover:bg-rose-50 cursor-pointer"
                      >
                        Xoá bản lưu tạm
                      </button>
                    </div>
                  </div>
                )}

                <div className="bg-white border border-indigo-100 rounded-2xl p-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                  <div className="inline-flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStudentPage('exam')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold whitespace-nowrap cursor-pointer shadow-2xs"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Vào lớp làm bài kiểm tra</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentPage('review_submissions')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-[#4338CA] text-xs font-bold hover:bg-indigo-100 whitespace-nowrap cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#6D28D9]" />
                      <span>Xem lại kết quả &amp; nhận xét AI</span>
                    </button>
                  </div>
                  <span className="text-[11px] font-medium text-[#475569] px-2">
                    Tra cứu bằng Tên + Mã PIN 4 số
                  </span>
                </div>

                {journalEntries.length > 0 && (
                  <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-[#D8F3FF]/75 via-[#E8EAFF]/85 to-[#FEF3C7]/75 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold text-[#312E81] flex items-center gap-1.5">
                        <BarChart2 className="w-4 h-4 text-[#F59E0B]" />
                        <span>
                          Hồ sơ học tập của {privacySettings.maskIdentityOnScreen ? maskedStudentName : studentName.trim() || 'bạn'}: đã ghi nhận{' '}
                          {journalEntries.length} lần làm bài
                        </span>
                      </div>
                      <p className="text-[#475569] tabular-nums">
                        Điểm TB:{' '}
                        <strong className="text-[#1E1B4B]">
                          {(
                            journalEntries.reduce((s, e) => s + e.score10, 0) /
                            journalEntries.length
                          ).toFixed(2)}
                          /10
                        </strong>{' '}
                        · Gần nhất: {journalEntries[0].examTitle} (
                        {journalEntries[0].score10.toFixed(2)}/10)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStudentPage('progress')}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold hover:opacity-95 whitespace-nowrap cursor-pointer shrink-0 shadow-2xs"
                    >
                      Xem tiến độ &amp; nhật ký
                    </button>
                  </div>
                )}
              <div className="bg-white border border-indigo-100 rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_8px_28px_rgba(79,70,229,0.06)]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-indigo-100">
              <div>
                <div className="text-xs font-bold tracking-[0.08em] text-[#6D28D9] uppercase">
                  Phòng thi trực tuyến
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] mt-1">
                  Vào lớp &amp; chọn tên làm bài
                </h1>
                <p className="text-sm text-[#475569] mt-1">
                  Nhập mã lớp do thầy cô cung cấp, bấm chọn đúng tên của bạn rồi chọn đề để bắt đầu.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start">
                <button
                  type="button"
                  onClick={() => setStudentPage('review_submissions')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-white text-[#4338CA] text-xs font-bold hover:bg-indigo-50 whitespace-nowrap cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-[#6D28D9]" />
                  <span>Xem lại bài đã nộp</span>
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={onSignInRequest}
                    className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-[#4338CA] text-xs font-bold hover:bg-indigo-50 whitespace-nowrap cursor-pointer"
                  >
                    Đăng nhập Google
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleStartExam} className="space-y-5">
              {user && !isTeacherPreview && googleBindState === 'matched' && loadedRoster ? (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#EEF2FF]/70 border border-indigo-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#047857] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                      <span>
                        {googleMatchSource === 'classRosters'
                          ? 'Đã tự động khớp email Google với sổ điểm lớp'
                          : 'Đã xác nhận lớp & họ tên theo tài khoản Google'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenRosters((prev) =>
                          prev.some((r) => normalizeJoinCode(r.joinCode) === normalizeJoinCode(loadedRoster.joinCode))
                            ? prev
                            : [loadedRoster, ...prev]
                        );
                        setBindRoster(loadedRoster);
                        setBindJoinCodeInput(loadedRoster.joinCode);
                        setBindSelectedEntry(selectedRosterEntry);
                        setBindCustomName(studentName || user.displayName || '');
                        setBindError(null);
                        setGoogleBindState('needs_binding');
                      }}
                      className="text-xs font-semibold text-[#4F46E5] hover:text-[#312E81] underline cursor-pointer"
                    >
                      Đổi lớp / liên kết
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white rounded-xl border border-indigo-100 p-3.5">
                    <div>
                      <div className="text-[#475569]">Họ và tên trong sổ điểm</div>
                      <div className="text-sm font-extrabold text-[#1E1B4B] mt-0.5">
                        {studentName}
                      </div>
                      <div className="text-[11px] text-[#5B21B6] mt-0.5">
                        {resolvedStudentCode ? `Mã HS: ${resolvedStudentCode} · ` : ''}
                        {user.email || user.displayName}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#475569]">Lớp học</div>
                      <div className="text-sm font-extrabold text-[#1E1B4B] mt-0.5">
                        Lớp {loadedRoster.className}
                      </div>
                      <div className="text-[11px] text-[#475569] mt-0.5">
                        {loadedRoster.subject} · Mã lớp: <span className="font-mono font-semibold text-[#4338CA]">{loadedRoster.joinCode}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
              {/* Entry Mode Switcher */}
              <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#EEF2FF] gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEntryMode('class');
                    setStudentCodeError(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    entryMode === 'class'
                      ? 'bg-white text-[#5B21B6] shadow-sm'
                      : 'text-[#475569] hover:text-[#1E1B4B]'
                  }`}
                >
                  1. Vào lớp chọn tên
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={() => {
                      setEntryMode('code');
                      setClassLookupError(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      entryMode === 'code'
                        ? 'bg-white text-[#5B21B6] shadow-sm'
                        : 'text-[#475569] hover:text-[#1E1B4B]'
                    }`}
                  >
                    2. Nhập Mã học sinh
                  </button>
                )}
                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      setEntryMode('manual');
                      setClassLookupError(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      entryMode === 'manual'
                        ? 'bg-white text-[#5B21B6] shadow-sm'
                        : 'text-[#475569] hover:text-[#1E1B4B]'
                    }`}
                  >
                    2. Tự điền họ tên
                  </button>
                )}
              </div>

              {/* MODE 1: JOIN CLASS & PICK STUDENT NAME */}
              {entryMode === 'class' && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#F5F7FF] border border-indigo-100 space-y-4">
                  <div className="space-y-3">
                    <div>
                      <div className="block text-xs font-bold text-[#1E1B4B] mb-2">
                        Bước 1: Chọn Khối lớp &amp; Lớp học của bạn *
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                        <button
                          type="button"
                          onClick={() => setSetupGradeFilter('all')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            setupGradeFilter === 'all'
                              ? 'bg-[#4F46E5] text-white shadow-2xs'
                              : 'bg-white border border-indigo-200 text-[#475569] hover:border-indigo-400'
                          }`}
                        >
                          Tất cả khối ({selectableClassRosters.length})
                        </button>
                        {GRADE_LEVEL_OPTIONS.map((opt) => {
                          const active = setupGradeFilter === opt.key;
                          const count = rosterCountsByGrade[opt.key];
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                setSetupGradeFilter(opt.key);
                                if (
                                  loadedRoster &&
                                  inferRosterGrade(loadedRoster, teacherClasses) !== opt.key
                                ) {
                                  setLoadedRoster(null);
                                  setSelectedRosterEntry(null);
                                  setClassCodeInput('');
                                  setExamCodeLookupError(null);
                                  if (!user) {
                                    setStudentName('');
                                    setClassName('');
                                    setVerifiedStudent(null);
                                  }
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#4F46E5] text-white shadow-2xs'
                                  : 'bg-white border border-indigo-200 text-[#4338CA] hover:border-indigo-400'
                              }`}
                            >
                              {opt.label} ({count} lớp)
                            </button>
                          );
                        })}
                      </div>

                      <div className="relative">
                        <Users className="w-4 h-4 text-[#6366F1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          id="setup-class-select"
                          value={loadedRoster ? normalizeJoinCode(loadedRoster.joinCode) : ''}
                          disabled={lookingUpClass}
                          onChange={(e) => {
                            const code = normalizeJoinCode(e.target.value);
                            if (!code) {
                              setLoadedRoster(null);
                              setSelectedRosterEntry(null);
                              setClassCodeInput('');
                              setExamCodeLookupError(null);
                              if (!user) {
                                setStudentName('');
                                setClassName('');
                                setVerifiedStudent(null);
                              }
                              return;
                            }
                            setClassCodeInput(code);
                            void lookupClassByCode(code);
                          }}
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm font-semibold text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                        >
                          <option value="">
                            -- Chọn đúng lớp {setupGradeFilter !== 'all' ? `Khối ${setupGradeFilter}` : ''} ({filteredSetupRosters.length} lớp) --
                          </option>
                          {filteredSetupRosters.map((r) => {
                            const rGrade = inferRosterGrade(r, teacherClasses);
                            return (
                              <option key={r.joinCode} value={normalizeJoinCode(r.joinCode)}>
                                {rGrade ? `${formatGradeLabel(rGrade)} · ` : ''}Lớp {r.className} · {r.subject} (Mã lớp: {r.joinCode})
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="setup-class-code"
                        className="block text-[11px] font-semibold text-[#475569] mb-1"
                      >
                        Hoặc nhập nhanh Mã lớp (nếu lớp chưa hiển thị)
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="setup-class-code"
                          type="text"
                          value={classCodeInput}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setClassCodeInput(nextVal);
                            if (classLookupError) setClassLookupError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void lookupClassByCode(classCodeInput);
                            }
                          }}
                          placeholder="Ví dụ: 12A1_XXXX hoặc LY12A1..."
                          className="flex-1 px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs sm:text-sm font-mono uppercase text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                        />
                        <button
                          type="button"
                          disabled={lookingUpClass}
                          onClick={() => void lookupClassByCode(classCodeInput)}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-bold hover:opacity-95 whitespace-nowrap disabled:opacity-60 cursor-pointer shadow-2xs"
                        >
                          {lookingUpClass ? 'Đang mở lớp...' : 'Vào lớp'}
                        </button>
                      </div>
                    </div>

                    {/* Quick class shortcuts for assigned classes or teacher preview */}
                    {assignedClassesForExam.length > 0 ? (
                      <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#4338CA] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#6366F1]" />
                          <span>Lớp đã được giao cho đề này (bấm để chọn nhanh):</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {assignedClassesForExam.map((cls) => (
                            <button
                              key={cls.id}
                              type="button"
                              onClick={() => void lookupClassByCode(cls.joinCode)}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                                loadedRoster?.joinCode === cls.joinCode
                                  ? 'bg-[#7C3AED] text-white border-[#7C3AED] shadow-sm'
                                  : 'bg-white text-[#4338CA] border-indigo-200 hover:bg-indigo-100'
                              }`}
                            >
                              Lớp {cls.name} ({cls.joinCode})
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : isTeacherPreview && teacherClasses.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-[#475569] font-medium">Lớp của thầy cô:</span>
                        {teacherClasses.slice(0, 6).map((cls) => (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => void lookupClassByCode(cls.joinCode)}
                            className={`px-2 py-0.5 rounded-md border text-xs font-semibold cursor-pointer ${
                              loadedRoster?.joinCode === cls.joinCode
                                ? 'border-[#5B21B6] bg-[#EDE9FE] text-[#5B21B6]'
                                : 'border-indigo-200 bg-white text-[#4338CA] hover:border-[#4F46E5]'
                            }`}
                          >
                            {cls.name} ({cls.joinCode})
                          </button>
                        ))}
                      </div>
                    ) : !loadedRoster ? (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#475569]">
                        <span>Chưa có mã lớp? Thử lớp mẫu:</span>
                        {(['LY12A1', 'LY12A2', 'LY12A5'] as const).map((sampleCode) => (
                          <button
                            key={sampleCode}
                            type="button"
                            onClick={() => void lookupClassByCode(sampleCode)}
                            className="px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50 font-mono text-[#B45309] hover:bg-amber-100 cursor-pointer"
                          >
                            {sampleCode}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {classLookupError && (
                    <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                      {classLookupError}
                    </div>
                  )}

                  {loadedRoster && (
                    <div className="space-y-3 pt-2 border-t border-indigo-100">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-[#047857] font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Đã vào Lớp {loadedRoster.className} · {loadedRoster.subject} (
                            {loadedRoster.studentEntries.length} học sinh)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setLoadedRoster(null);
                            setSelectedRosterEntry(null);
                            setClassCodeInput('');
                            if (!user) {
                              setStudentName('');
                              setClassName('');
                              setVerifiedStudent(null);
                            }
                          }}
                          className="text-[11px] font-semibold text-[#4F46E5] hover:text-[#312E81] underline cursor-pointer"
                        >
                          Đổi lớp khác
                        </button>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <label className="text-xs font-bold text-[#1E1B4B]">
                            Bước 2: Chọn tên của bạn trong lớp *
                          </label>
                          <div className="relative w-full sm:w-56">
                            <Search className="w-3.5 h-3.5 text-[#6366F1] absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={rosterSearch}
                              onChange={(e) => setRosterSearch(e.target.value)}
                              placeholder="Tìm nhanh tên bạn..."
                              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                            />
                          </div>
                        </div>

                        {loadedRoster.studentEntries.length === 0 ? (
                          <div className="p-4 rounded-xl bg-white border border-indigo-100 text-xs text-[#475569] text-center">
                            Lớp {loadedRoster.className} hiện chưa có tên học sinh nào trong danh sách. Hãy nhờ thầy cô thêm danh sách học sinh hoặc đăng nhập Google để làm bài.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                            {loadedRoster.studentEntries
                              .filter((s) => {
                                const q = rosterSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  s.fullName.toLowerCase().includes(q) ||
                                  (s.studentCode || '').toLowerCase().includes(q)
                                );
                              })
                              .map((stu, sIdx) => {
                                const isPicked = selectedRosterEntry?.id === stu.id;
                                return (
                                  <button
                                    key={stu.id}
                                    type="button"
                                    onClick={() => handleSelectRosterStudent(stu)}
                                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                                      isPicked
                                        ? 'bg-[#EDE9FE] border-[#6D28D9] ring-1 ring-[#6D28D9]/35'
                                        : 'bg-white border-indigo-100 hover:border-indigo-300'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold text-[#1E1B4B] truncate">
                                        {sIdx + 1}. {stu.fullName}
                                      </div>
                                      {stu.studentCode && (
                                        <div className="text-[11px] font-mono text-[#5B21B6]">
                                          Mã HS: {stu.studentCode}
                                        </div>
                                      )}
                                    </div>
                                    {isPicked && (
                                      <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                          </div>
                        )}
                      </div>

                      {selectedRosterEntry && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            Bạn đã chọn: <strong>{selectedRosterEntry.fullName}</strong> · Lớp{' '}
                            <strong>{loadedRoster.className}</strong>
                            {selectedRosterEntry.studentCode
                              ? ` (Mã HS: ${selectedRosterEntry.studentCode})`
                              : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* MODE 2 (Guest fallback): STUDENT CODE */}
              {entryMode === 'code' && !user && (
                <div className="p-4 rounded-xl bg-[#F5F7FF] border border-indigo-100 space-y-3">
                  <div>
                    <label
                      htmlFor="setup-student-code"
                      className="block text-xs font-bold text-[#1E1B4B] mb-1.5"
                    >
                      Mã học sinh *
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="w-4 h-4 text-[#6366F1] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="setup-student-code"
                          type="text"
                          required
                          value={studentCodeInput}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setStudentCodeInput(nextVal);
                            if (
                              verifiedStudent &&
                              normalizeStudentCode(nextVal) !== verifiedStudent.studentCode
                            ) {
                              setVerifiedStudent(null);
                              setStudentName('');
                              setClassName('');
                            }
                            if (studentCodeError) setStudentCodeError(null);
                          }}
                          placeholder="Ví dụ: HS1201..."
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-indigo-200 bg-white text-sm font-mono uppercase text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={verifyingCode}
                        onClick={() => verifyStudentCode(studentCodeInput)}
                        className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-[#4F46E5] text-xs font-bold hover:bg-[#EEF2FF] whitespace-nowrap disabled:opacity-60 cursor-pointer"
                      >
                        {verifyingCode ? 'Đang kiểm tra...' : 'Kiểm tra mã'}
                      </button>
                    </div>

                    {verifiedStudent && (
                      <div className="mt-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Đã xác thực mã <strong>{verifiedStudent.studentCode}</strong>:{' '}
                          <strong>{verifiedStudent.studentName}</strong> · Lớp{' '}
                          <strong>{verifiedStudent.className}</strong>
                        </span>
                      </div>
                    )}

                    {studentCodeError && (
                      <div className="mt-2 p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                        {studentCodeError}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* MODE 3 (Signed-in user manual fallback with standardized class dropdown) */}
              {entryMode === 'manual' && user && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                        Họ và tên học sinh *
                      </label>
                      <input
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => {
                          setStudentName(e.target.value);
                          if (classLookupError) setClassLookupError(null);
                        }}
                        placeholder="Nguyễn Văn An"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="manual-class-select"
                        className="block text-xs font-semibold text-[#475569] mb-1.5"
                      >
                        Chọn lớp *
                      </label>
                      <select
                        id="manual-class-select"
                        required={!isTeacherPreview && selectableClassRosters.length > 0}
                        value={className}
                        onChange={(e) => {
                          const chosen = e.target.value;
                          setClassName(chosen);
                          if (classLookupError) setClassLookupError(null);
                          const hit = selectableClassRosters.find(
                            (r) =>
                              normalizeFullNameKey(r.className) === normalizeFullNameKey(chosen)
                          );
                          if (hit) {
                            setLoadedRoster(hit);
                            setClassCodeInput(hit.joinCode);
                            const matched = findMatchingEntryInRoster(hit, {
                              uid: user?.uid,
                              email: user?.email,
                              studentCode: studentCodeInput,
                              studentName,
                            });
                            if (matched) {
                              setSelectedRosterEntry(matched);
                              if (matched.studentCode) {
                                setStudentCodeInput(matched.studentCode);
                              }
                            }
                          }
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                      >
                        <option value="">-- Chọn lớp học --</option>
                        {selectableClassRosters.map((r) => {
                          const rGrade = inferRosterGrade(r, teacherClasses);
                          return (
                            <option key={r.joinCode} value={r.className}>
                              {rGrade ? `${formatGradeLabel(rGrade)} · ` : ''}Lớp {r.className}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                  {(() => {
                    const manualRoster =
                      (loadedRoster &&
                      (!className.trim() ||
                        normalizeFullNameKey(loadedRoster.className) ===
                          normalizeFullNameKey(className))
                        ? loadedRoster
                        : null) ||
                      selectableClassRosters.find(
                        (r) =>
                          normalizeFullNameKey(r.className) === normalizeFullNameKey(className)
                      ) ||
                      null;
                    const matched =
                      manualRoster && studentName.trim().length > 0
                        ? findMatchingEntryInRoster(manualRoster, { studentName })
                        : null;
                    if (!matched || !manualRoster) return null;
                    return (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Đã khớp hồ sơ trong danh sách Lớp {manualRoster.className}:{' '}
                          <strong>{matched.fullName}</strong>
                          {matched.studentCode ? ` · Mã HS: ${matched.studentCode}` : ''}. Điểm sẽ được gộp vào hồ sơ có sẵn này.
                        </span>
                      </div>
                    );
                  })()}
                  {classLookupError && (
                    <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                      {classLookupError}
                    </div>
                  )}
                </div>
              )}
                </>
              )}

              {/* Step 3: Select Assigned Exam for Grade & Class */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#1E1B4B]">
                      Bước 3: Chọn đề kiểm tra được giao *
                    </div>
                    <p className="text-[11px] text-[#475569] mt-0.5">
                      {activeStudentClass
                        ? `Chỉ hiển thị các đề đã được giao cho Lớp ${activeStudentClass.className} (${formatGradeLabel(activeStudentGrade)}).`
                        : 'Chọn Khối và Lớp của bạn ở trên để xem danh sách đề được giao.'}
                    </p>
                  </div>

                  {activeStudentClass && (
                    <div className="w-full sm:w-52">
                      <label htmlFor="setup-exam-code" className="sr-only">
                        Tìm mã đề được giao
                      </label>
                      <input
                        id="setup-exam-code"
                        type="text"
                        value={examCodeInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setExamCodeInput(val);
                          const clean = val.trim().toLowerCase();
                          if (!clean) {
                            setExamCodeLookupError(null);
                            return;
                          }
                          const assignedHit = displayedExams.find(
                            (ex) => ex.examCode.toLowerCase() === clean
                          );
                          if (assignedHit) {
                            setSelectedExam(assignedHit);
                            setExamCodeLookupError(null);
                            return;
                          }
                          const anyHit = availableExams.find(
                            (ex) => ex.examCode.toLowerCase() === clean
                          );
                          if (anyHit) {
                            const hitGrade = inferExamGrade(anyHit, teacherClasses);
                            setExamCodeLookupError(
                              `Mã đề ${anyHit.examCode} (${formatGradeLabel(hitGrade)}) không được giao cho Lớp ${activeStudentClass.className}.`
                            );
                          } else {
                            setExamCodeLookupError(null);
                          }
                        }}
                        placeholder="Lọc nhanh mã đề..."
                        className="w-full px-3 py-1.5 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs font-mono uppercase text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]"
                      />
                    </div>
                  )}
                </div>

                {examCodeLookupError && (
                  <div className="px-3.5 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] font-medium">
                    {examCodeLookupError}
                  </div>
                )}

                {loadingExams ? (
                  <div className="text-xs text-[#475569] py-2">Đang tải danh sách đề...</div>
                ) : !activeStudentClass ? (
                  <div className="px-4 py-3.5 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-xs text-[#4338CA] font-medium">
                    Vui lòng chọn <strong>Khối lớp</strong> và <strong>Lớp học</strong> của bạn ở Bước 1 trước — hệ thống chỉ hiển thị những đề được giao đúng cho lớp và khối của bạn để tránh làm nhầm đề.
                  </div>
                ) : displayedExams.length === 0 ? (
                  <div className="px-4 py-3.5 rounded-xl border border-amber-200 bg-amber-50 text-xs text-[#B45309]">
                    Lớp <strong>{activeStudentClass.className}</strong> ({formatGradeLabel(activeStudentGrade)}) hiện chưa được giao đề kiểm tra nào. Vui lòng kiểm tra lại đúng Khối/Lớp hoặc hỏi giáo viên phụ trách lớp.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {displayedExams.map((ex) => {
                      const isSelected = selectedExam?.id === ex.id;
                      const exGrade = inferExamGrade(ex, teacherClasses);
                      const doneCount = officialAttemptsByExamId.get(ex.id) || 0;
                      const exAvail = getExamAvailabilityStatus(ex, {
                        officialAttemptsUsed: doneCount,
                      });
                      const totalBankCount = Math.max(
                        Array.isArray(ex.questions) ? ex.questions.length : 0,
                        ex.questionCount || 0
                      );
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => {
                            setSelectedExam(ex);
                            setExamCodeLookupError(null);
                            if (!exAvail.canTakeExam && !isTeacherPreview) {
                              setExamModeChoice('practice');
                            }
                          }}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                            isSelected
                              ? 'bg-[#EEF2FF] border-[#4F46E5] ring-2 ring-[#4F46E5]/20 shadow-2xs'
                              : 'bg-white border-indigo-100 hover:border-indigo-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-sm font-extrabold text-[#1E1B4B] leading-snug">
                              {ex.title}
                            </div>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${
                                exAvail.canTakeExam
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-amber-50 border-amber-300 text-amber-800'
                              }`}
                            >
                              {exAvail.badgeLabel}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#475569] font-semibold flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span className="text-[#4338CA]">
                              {exGrade ? formatGradeLabel(exGrade) : formatGradeLabel(activeStudentGrade)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {totalBankCount > ex.questionCount
                                ? `${ex.questionCount}/${totalBankCount} câu`
                                : `${ex.questionCount} câu`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{ex.durationMinutes} phút</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#6D28D9]">{ex.examCode}</span>
                            {doneCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#047857]">
                                  {exAvail.maxAttempts
                                    ? `Đã thi ${doneCount}/${exAvail.maxAttempts} lượt`
                                    : `Đã thi ${doneCount} lượt`}
                                </span>
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Step 4: Choose Exam Mode vs Mastery Practice Mode */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#1E1B4B]">
                  Chọn chế độ làm bài
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setExamModeChoice('exam');
                      setSetupGameError(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                      examModeChoice === 'exam'
                        ? 'bg-[#EEF2FF] border-[#4F46E5] ring-2 ring-[#4F46E5]/25'
                        : 'bg-white border-indigo-100 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#1E1B4B]">
                        Chế độ Kiểm tra
                      </span>
                      <span className="text-[11px] font-bold text-[#4338CA]">Chính thức</span>
                    </div>
                    <p className="text-[11px] text-[#475569] leading-relaxed">
                      Bật toàn màn hình, giới hạn thoát tối đa {MAX_ALLOWED_EXITS} lần và lưu điểm lên sổ lớp của giáo viên.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setExamModeChoice('practice');
                      setSetupGameError(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                      examModeChoice === 'practice'
                        ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/25'
                        : 'bg-white border-indigo-100 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#1E1B4B]">
                        Chế độ Luyện tập
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700">
                        Chinh phục &gt; 80%
                      </span>
                    </div>
                    <p className="text-[11px] text-[#475569] leading-relaxed">
                      Làm lại không giới hạn, chọn 4 chế độ Game hóa vui nhộn (Combo Tốc độ, 3 Tim, Đường đua, Cổ điển) và ôn câu sai vượt 80%.
                    </p>
                  </button>
                </div>

                {/* Practice-only Game Mode Picker (strictly hidden in official Exam mode) */}
                {examModeChoice === 'practice' && (
                  <div className="mt-3 rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-indigo-50/60 p-3.5 sm:p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#FF8A00] to-[#FF5500] text-white flex items-center justify-center shadow-xs shrink-0">
                          <Gamepad2 className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-[#1E1B4B]">
                            Chọn hình thức chơi Luyện tập
                          </div>
                          <div className="text-[11px] text-[#475569]">
                            Áp dụng riêng cho Luyện tập — không ảnh hưởng quy chế Phòng thi chính thức
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                      {PRACTICE_GAME_MODE_CARDS.map((card) => {
                        const isSelected = practiceGameMode === card.id;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => {
                              setPracticeGameMode(card.id);
                              setSetupGameError(null);
                            }}
                            className={`text-left rounded-2xl border-2 p-3.5 bg-gradient-to-br transition-all cursor-pointer space-y-2 ${card.cardClass} ${
                              isSelected
                                ? `${card.activeRingClass} shadow-md scale-[1.01]`
                                : 'opacity-90 hover:opacity-100 hover:shadow-xs'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${card.iconBg}`}
                                >
                                  {card.emoji}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-sm font-extrabold text-[#1E1B4B] leading-tight">
                                    {card.title}
                                  </div>
                                  <div className="text-[11px] font-bold text-slate-600">
                                    {card.badge}
                                  </div>
                                </div>
                              </div>
                              {isSelected && (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                              )}
                            </div>
                            <p className="text-xs text-[#334155] leading-snug">
                              {card.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {selectedExam &&
                      practiceGameMode !== 'classic' &&
                      selectedExam.questions.some((q) => q.type === 'essay') && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 leading-snug">
                          {isGuestMode ? (
                            <>
                              Đề này có{' '}
                              <strong>
                                {selectedExam.questions.filter((q) => q.type === 'essay').length}{' '}
                                câu tự luận
                              </strong>
                              . Chế độ Khách sẽ tự động dùng các câu tự luận đã có sẵn biến thể chơi nhanh (bỏ qua câu chưa có); chọn <strong>Cổ điển</strong> để xem đầy đủ lời giải mẫu.
                            </>
                          ) : (
                            <>
                              Đề này có{' '}
                              <strong>
                                {selectedExam.questions.filter((q) => q.type === 'essay').length}{' '}
                                câu tự luận
                              </strong>
                              . Hệ thống sẽ tự chuyển nhanh sang dạng Trắc nghiệm / Điền số / Sắp xếp bước giải (lưu cache để không tốn lặp lại) ngay khi em bấm Bắt đầu.
                            </>
                          )}
                        </div>
                      )}

                    {setupGameError && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                        {setupGameError}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {selectedExam && (
                <div
                  className={`p-4 rounded-xl border text-xs text-[#475569] space-y-1.5 ${
                    examModeChoice === 'practice'
                      ? 'bg-emerald-50/75 border-emerald-200'
                      : 'bg-amber-50/80 border-amber-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-[#1E1B4B]">{selectedExam.title}</div>
                    <span className="font-mono font-bold text-[#B45309]">
                      Mã đề: {selectedExam.examCode}
                    </span>
                  </div>
                  <div className="text-[#B45309] font-semibold flex flex-wrap items-center gap-2">
                    <span>
                      {formatGradeLabel(inferExamGrade(selectedExam, teacherClasses))} · {selectedExam.subject} · {selectedExam.questionCount} câu ·{' '}
                      {selectedExam.durationMinutes} phút
                    </span>
                    {isExamRestrictedToClasses(selectedExam) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#4F46E5]">
                          Giao cho: Lớp{' '}
                          {resolveAssignedClassLabels(selectedExam, teacherClasses).join(', ')}
                        </span>
                      </>
                    )}
                  </div>
                  {selectedExamAvailability && !selectedExamAvailability.canTakeExam && examModeChoice === 'exam' && (
                    <div
                      className={`p-3 rounded-xl border text-xs space-y-2 ${
                        isTeacherPreview
                          ? 'bg-white border-amber-300 text-[#B45309]'
                          : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] font-medium'
                      }`}
                    >
                      <div>
                        {isTeacherPreview
                          ? `Lưu ý (chế độ xem thử Giáo viên): ${selectedExamAvailability.message}`
                          : selectedExamAvailability.message}
                      </div>
                      {selectedExamAvailability.canPractice && (
                        <button
                          type="button"
                          onClick={() => {
                            setExamModeChoice('practice');
                            setSetupGameError(null);
                            void resetAndStartExam(selectedExam, {
                              practiceMode: true,
                              enterFs: false,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                          <span>Luyện tập đề này (đầy đủ câu hỏi)</span>
                        </button>
                      )}
                    </div>
                  )}
                  <div
                    className={`pt-1.5 border-t leading-relaxed ${
                      examModeChoice === 'practice'
                        ? 'border-emerald-200 text-emerald-950'
                        : 'border-amber-200/80 text-[#334155]'
                    }`}
                  >
                    {examModeChoice === 'practice' ? (
                      practiceGameMode === 'classic' ? (
                        <>
                          <strong>{PRACTICE_MODE_BANNER_TEXT}:</strong> Không ghi vào sổ điểm chính thức, mở{' '}
                          <strong>toàn bộ câu hỏi của đề</strong>, cho phép bật{' '}
                          <strong>«Gợi ý hướng giải»</strong> &amp; xem lời giải sau khi nộp. Chỉ cộng XP luyện tập có giới hạn (tối đa {PRACTICE_XP_PER_ATTEMPT_CAP} XP/lượt, {PRACTICE_XP_DAILY_CAP} XP/ngày) và vẫn giữ chuỗi Streak hằng ngày.
                        </>
                      ) : practiceGameMode === 'speed_combo' ? (
                        <>
                          <strong>Combo Tốc độ (Luyện tập không tính điểm KT):</strong> Có thanh năng lượng đếm ngược từng câu, nhân chuỗi Combo <strong>×2, ×3, ×5</strong> và cộng XP luyện tập có giới hạn (vẫn giữ Streak hằng ngày).
                        </>
                      ) : practiceGameMode === 'survival_3_hearts' ? (
                        <>
                          <strong>Thử thách 3 Tim (Luyện tập không tính điểm KT):</strong> Bắt đầu với <strong>3 trái tim</strong> và <strong>1 lượt 50/50</strong>. Cộng XP luyện tập có giới hạn và giữ Streak hằng ngày.
                        </>
                      ) : (
                        <>
                          <strong>Đường đua Vật lí (Luyện tập không tính điểm KT):</strong> Mỗi lần trả lời đúng, Avatar/Robot phóng tiến 1 chặng. Cộng XP luyện tập có giới hạn và giữ Streak hằng ngày.
                        </>
                      )
                    ) : (
                      <>
                        <strong>Quy chế phòng thi:</strong> Hệ thống sẽ bật{' '}
                        <strong>toàn màn hình</strong> khi bắt đầu. Thoát toàn màn hình hoặc
                        chuyển cửa sổ sẽ bị ghi nhận (chỉ miễn khi{' '}
                        <strong>chụp ảnh câu tự luận</strong>). Cho phép thoát tối đa{' '}
                        <strong>{MAX_ALLOWED_EXITS} lần</strong> — quá {MAX_ALLOWED_EXITS}{' '}
                        lần sẽ <strong>ép buộc nộp bài</strong>.
                      </>
                    )}
                  </div>
                </div>
              )}

              {examModeChoice === 'exam' && rewardState.doubleXpCards > 0 && (
                <div className="rounded-xl border border-amber-200 bg-[#FFFBEB] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Zap className="w-4 h-4 text-[#FF5500] fill-[#FF8A00] shrink-0" />
                    <div>
                      <div className="font-extrabold text-[#1E1B4B]">
                        Thẻ nhân đôi XP bài kế tiếp (còn {rewardState.doubleXpCards} thẻ)
                      </div>
                      <div className="text-[11px] text-[#475569]">
                        Tự động nhân đôi XP nếu bài Kiểm tra chính thức đạt từ 5,0 điểm trở lên (không áp dụng cho chế độ Luyện tập).
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleDoubleXpArmed(!rewardState.doubleXpArmed)}
                    className={`px-3 py-1.5 rounded-lg font-extrabold cursor-pointer transition-colors ${
                      rewardState.doubleXpArmed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white border border-amber-300 text-[#B45309]'
                    }`}
                  >
                    {rewardState.doubleXpArmed ? 'Đang bật ×2 XP' : 'Bật thẻ ×2 XP'}
                  </button>
                </div>
              )}

              {(() => {
                const activeGameCard =
                  examModeChoice === 'practice'
                    ? PRACTICE_GAME_MODE_CARDS.find((c) => c.id === practiceGameMode) ||
                      PRACTICE_GAME_MODE_CARDS[0]
                    : null;
                const examBlocked =
                  examModeChoice === 'exam' &&
                  Boolean(selectedExamAvailability && !selectedExamAvailability.canTakeExam) &&
                  !isTeacherPreview;
                return (
                  <div className="space-y-2.5">
                    <button
                      type="submit"
                      disabled={!selectedExam || preparingSetupGame || examBlocked}
                      className={`w-full py-3.5 px-4 rounded-xl text-white text-sm font-extrabold transition-all disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2 ${
                        activeGameCard
                          ? `bg-gradient-to-r ${activeGameCard.btnClass} hover:brightness-105 shadow-[0_6px_18px_rgba(79,70,229,0.22)]`
                          : 'bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:from-[#FF7A00] hover:to-[#EA4800] shadow-[0_6px_18px_rgba(255,107,0,0.28)]'
                      }`}
                    >
                      {preparingSetupGame && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>
                        {preparingSetupGame
                          ? 'Đang chuẩn bị chế độ chơi...'
                          : activeGameCard
                            ? activeGameCard.id === 'classic'
                              ? 'Luyện tập đề này (Cổ điển · Toàn bộ câu hỏi)'
                              : `${activeGameCard.emoji} ${activeGameCard.startButtonLabel}`
                            : examBlocked
                              ? `Không thể vào Kiểm tra (${selectedExamAvailability?.badgeLabel || 'Đã khóa'})`
                              : 'Bắt đầu làm bài (Bật toàn màn hình)'}
                      </span>
                    </button>
                    {examBlocked && selectedExam && selectedExamAvailability?.canPractice && (
                      <button
                        type="button"
                        onClick={() => {
                          setExamModeChoice('practice');
                          setSetupGameError(null);
                          void resetAndStartExam(selectedExam, {
                            practiceMode: true,
                            enterFs: false,
                          });
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold transition-all cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm"
                      >
                        <Sparkles className="w-4 h-4 text-amber-200" />
                        <span>Luyện tập đề này</span>
                      </button>
                    )}
                  </div>
                );
              })()}
            </form>
          </div>
          </div>
        )}

        {/* PHASE 2: TAKING EXAM */}
        {phase === 'taking' && selectedExam && (
          <div className="space-y-4 sm:space-y-5 w-full max-w-full">
            {isPracticeMode && (
              <div
                role="status"
                className="p-3 sm:px-4 rounded-xl bg-emerald-50 border-2 border-emerald-400 flex flex-wrap items-center justify-between gap-2 text-emerald-950 shadow-2xs"
              >
                <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm tracking-wide">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{PRACTICE_MODE_BANNER_TEXT}</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-800">
                  Mở đầy đủ {selectedExam.questions.length} câu · Gợi ý &amp; lời giải sau khi nộp · Cộng XP luyện tập có giới hạn (giữ Streak)
                </span>
              </div>
            )}
            {violationBanner && (
              <div className="p-3 sm:p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-[#92400E] max-w-full">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <span className="break-words [overflow-wrap:anywhere]">
                    Hệ thống đã ghi nhận bạn thoát toàn màn hình / rời cửa sổ làm bài (
                    <strong className="tabular-nums">
                      {violationCount}/{MAX_ALLOWED_EXITS} lần
                    </strong>
                    ). Thoát quá {MAX_ALLOWED_EXITS} lần sẽ bị ép buộc nộp bài.
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {!isFullscreen && (
                    <button
                      type="button"
                      onClick={enterFullscreen}
                      className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white font-semibold cursor-pointer"
                    >
                      Bật toàn màn hình
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViolationBanner(false)}
                    className="font-semibold underline cursor-pointer"
                  >
                    Đã hiểu
                  </button>
                </div>
              </div>
            )}

            {needsPhotoReturnFullscreen && !isFullscreen && !showViolationModal && (
              <div className="p-3 sm:p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900 max-w-full">
                <div className="flex items-center gap-2 min-w-0">
                  <Camera className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="break-words [overflow-wrap:anywhere]">
                    Đã hoàn tất bước chụp ảnh câu tự luận (được miễn ghi nhận vi phạm).
                    Vui lòng bật lại toàn màn hình để tiếp tục làm bài.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={enterFullscreen}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-semibold hover:opacity-95 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-amber-200" />
                  <span>Bật lại toàn màn hình</span>
                </button>
              </div>
            )}

            {submissionErrorMsg && (
              <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FEF2F2] border-2 border-[#FCA5A5] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#7F1D1D] shadow-xs max-w-full">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-extrabold text-[#991B1B]">
                      Chưa thể hoàn tất nộp bài lên hệ thống Firebase
                    </div>
                    <p className="leading-relaxed break-words [overflow-wrap:anywhere]">
                      <strong>Nguyên nhân:</strong> {submissionErrorMsg}
                    </p>
                    <p className="text-[11px] text-[#991B1B] font-medium">
                      Toàn bộ đáp án của bạn vẫn được giữ nguyên và đã sao lưu tạm vào bộ nhớ trình duyệt để tự động thử gửi lại.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={retryingPendingSubmit || submitting}
                  onClick={() => void handleRetryPendingSubmission()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer disabled:opacity-60 shrink-0 shadow-xs"
                >
                  {retryingPendingSubmit ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  <span>
                    {retryingPendingSubmit ? 'Đang gửi lại...' : 'Gửi lại bài làm'}
                  </span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_270px] xl:grid-cols-[minmax(0,1fr)_300px] gap-4 lg:gap-5 items-start w-full max-w-full">
              {/* Active Question Card */}
              <div className="bg-white border border-indigo-100 rounded-2xl p-3.5 sm:p-5 lg:p-7 space-y-5 sm:space-y-6 min-w-0 w-full max-w-full shadow-[0_8px_24px_rgba(79,70,229,0.06)]">
                {(() => {
                  const visibleGroup = getVisibleQuestionGroup(
                    selectedExam.questions,
                    currentIdx
                  );
                  if (visibleGroup.length === 0) return null;
                  const firstEntry = visibleGroup[0];
                  const lastEntry = visibleGroup[visibleGroup.length - 1];
                  const q = firstEntry.q;

                  if (q.type === 'essay') {
                    const pairPrimaryId = firstEntry.q.id;
                    const sharedPhotoList =
                      visibleGroup
                        .map((v) => shortAnswerImages[v.q.id])
                        .find((list) => list && list.length > 0) ||
                      shortAnswerImages[pairPrimaryId] ||
                      [];
                    const isMultiEssayScreen = visibleGroup.length > 1;

                    return (
                      <>
                        {isMultiEssayScreen && (
                          <div className="p-3 rounded-xl bg-[#EEF2FF] border border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1E1B4B] max-w-full">
                            <span className="font-bold text-[#4F46E5]">
                              Phần Tự luận · Hiển thị {visibleGroup.length} câu liền lúc (Câu{' '}
                              {visibleGroup.map((v) => v.q.index).join(' & Câu ')})
                            </span>
                            <span className="text-[#475569] break-words [overflow-wrap:anywhere]">
                              Làm cả 2 câu ra giấy rồi chụp / tải lên{' '}
                              <strong className="text-[#4F46E5]">1 ảnh chung</strong> ở bên dưới.
                            </span>
                          </div>
                        )}

                        <div className={isMultiEssayScreen ? 'space-y-4 sm:space-y-5' : 'space-y-5 sm:space-y-6'}>
                          {visibleGroup.map(({ q: itemQ }) => {
                            const itemFlagged = flaggedIds.has(itemQ.id);
                            return (
                              <div
                                key={itemQ.id}
                                className={
                                  isMultiEssayScreen
                                    ? 'p-3 sm:p-5 rounded-2xl border border-indigo-100 bg-[#FAFBFD] space-y-4 min-w-0 max-w-full'
                                    : 'space-y-4 sm:space-y-5 min-w-0 max-w-full'
                                }
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-indigo-100">
                                  <div className="text-sm font-semibold text-[#475569]">
                                    <span className="font-bold text-[#4F46E5]">
                                      Câu {itemQ.index}/{selectedExam.questions.length}
                                    </span>{' '}
                                    · Tự luận ·{' '}
                                    <span className="tabular-nums text-[#B45309] font-bold">
                                      {itemQ.maxScore} điểm
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    {isPracticeMode && (
                                      <button
                                        type="button"
                                        disabled={hintLoadingId === itemQ.id}
                                        onClick={() => void handleRequestPracticeHint(itemQ)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EEF2FF] border border-indigo-200 text-xs font-bold text-[#4338CA] hover:bg-[#E0E7FF] cursor-pointer disabled:opacity-60"
                                      >
                                        {hintLoadingId === itemQ.id ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F46E5]" />
                                        ) : (
                                          <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B]" />
                                        )}
                                        <span>
                                          {hintLoadingId === itemQ.id
                                            ? 'Đang tạo gợi ý...'
                                            : practiceHints[itemQ.id]
                                              ? expandedHintIds.has(itemQ.id)
                                                ? 'Ẩn gợi ý'
                                                : 'Xem gợi ý hướng giải'
                                              : 'Gợi ý hướng giải'}
                                        </span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setFlaggedIds((prev) => {
                                          const next = new Set(prev);
                                          if (next.has(itemQ.id)) next.delete(itemQ.id);
                                          else next.add(itemQ.id);
                                          return next;
                                        });
                                      }}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                        itemFlagged
                                          ? 'bg-amber-50 border border-amber-200 text-[#B45309]'
                                          : 'text-[#475569] hover:bg-[#F5F7FF]'
                                      }`}
                                    >
                                      <Flag className="w-3.5 h-3.5" />
                                      <span>{itemFlagged ? 'Đã đánh dấu' : 'Xem lại sau'}</span>
                                    </button>
                                  </div>
                                </div>

                                <MathText
                                  text={itemQ.prompt}
                                  className={`exam-question-media ${examTypography.prompt} text-[#1E1B4B] break-words [overflow-wrap:anywhere] whitespace-pre-line max-w-full min-w-0`}
                                />

                                {isPracticeMode &&
                                  expandedHintIds.has(itemQ.id) &&
                                  (hintErrors[itemQ.id] || practiceHints[itemQ.id]) && (
                                    <div className={`p-3 sm:p-3.5 rounded-xl bg-sky-50/90 border border-sky-200 ${examTypography.hint} text-[#0F172A] space-y-2 break-words [overflow-wrap:anywhere] max-w-full`}>
                                      {hintErrors[itemQ.id] ? (
                                        <div className="text-[#B91C1C] font-semibold">
                                          {hintErrors[itemQ.id]}
                                        </div>
                                      ) : (
                                        <>
                                          <div className="flex items-center justify-between gap-2 text-[#0369A1] font-extrabold uppercase tracking-wider text-[11px]">
                                            <span className="inline-flex items-center gap-1.5">
                                              <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                                              Gợi ý hướng giải (không tiết lộ đáp án)
                                            </span>
                                          </div>
                                          {practiceHints[itemQ.id].keyFormula && (
                                            <div>
                                              <span className="font-bold text-[#1E1B4B]">
                                                Công thức / Định luật:{' '}
                                              </span>
                                              <MathText text={practiceHints[itemQ.id].keyFormula} inline />
                                            </div>
                                          )}
                                          {practiceHints[itemQ.id].firstStep && (
                                            <div>
                                              <span className="font-bold text-[#1E1B4B]">
                                                Bước biến đổi đầu tiên:{' '}
                                              </span>
                                              <MathText text={practiceHints[itemQ.id].firstStep} inline />
                                            </div>
                                          )}
                                          {practiceHints[itemQ.id].watchOut && (
                                            <div className="text-[#9A3412]">
                                              <span className="font-bold">Lưu ý: </span>
                                              <MathText text={practiceHints[itemQ.id].watchOut} inline />
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  )}

                                {itemQ.imageUrls && itemQ.imageUrls.length > 0 && (
                                  <div className="exam-question-media flex flex-wrap gap-3 max-w-full">
                                    {itemQ.imageUrls.map((imgUrl, imgIdx) => (
                                      <button
                                        key={imgIdx}
                                        type="button"
                                        onClick={() => setZoomImgUrl(imgUrl)}
                                        className="group relative max-w-full rounded-xl border border-indigo-200 bg-[#F5F7FF] p-2 hover:border-[#4F46E5] transition-colors cursor-zoom-in"
                                      >
                                        <img
                                          src={imgUrl}
                                          alt={`Hình minh hoạ câu ${itemQ.index}`}
                                          className="max-h-64 max-w-full h-auto object-contain mx-auto rounded-lg bg-white block"
                                        />
                                        <span className="block text-[11px] text-[#475569] mt-1 group-hover:text-[#4F46E5]">
                                          Bấm để phóng to hình
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                )}

                                <div className="space-y-2">
                                  <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold text-[#475569]">
                                      {isMultiEssayScreen
                                        ? `Đáp số / lời giải câu ${itemQ.index} (gõ trực tiếp, không bắt buộc chụp ảnh)`
                                        : 'Đáp số / lời giải tự luận (gõ trực tiếp, không bắt buộc chụp ảnh nếu chỉ điền kết quả)'}
                                    </label>
                                    <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-[#F5F7FF] border border-indigo-100">
                                      <span className="text-[11px] font-semibold text-[#5B21B6] mr-1">
                                        Chèn nhanh:
                                      </span>
                                      {MATH_PHYSICS_QUICK_SYMBOLS.map((sym) => (
                                        <button
                                          key={sym.label}
                                          type="button"
                                          onMouseDown={(e) => e.preventDefault()}
                                          onClick={() =>
                                            insertMathSymbol(
                                              itemQ.id,
                                              sym.token,
                                              sym.cursorBackOffset || 0,
                                              'essay'
                                            )
                                          }
                                          title={sym.title}
                                          className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-white text-xs font-bold text-[#4338CA] hover:bg-[#EDE9FE] hover:border-[#6D28D9] cursor-pointer transition-colors"
                                        >
                                          {sym.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <textarea
                                    ref={(el) => {
                                      essayTextareaRefs.current[itemQ.id] = el;
                                    }}
                                    rows={isMultiEssayScreen ? 3 : 4}
                                    value={shortAnswers[itemQ.id] || ''}
                                    onChange={(e) =>
                                      setShortAnswers((prev) => ({
                                        ...prev,
                                        [itemQ.id]: e.target.value,
                                      }))
                                    }
                                    placeholder={
                                      isMultiEssayScreen
                                        ? `Nhập đáp số, công thức hoặc lời giải câu ${itemQ.index} (ví dụ: F = m.a = 10 N). Không cần chụp ảnh nếu đã gõ đủ ý...`
                                        : 'Nhập trực tiếp đáp số, công thức hoặc lời giải ngắn gọn (ví dụ: v = 20 m/s, hỗ trợ $công thức$). Không bắt buộc chụp ảnh nếu bạn đã gõ đủ câu trả lời...'
                                    }
                                    className={`w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white ${examTypography.input} text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5]`}
                                  />
                                  {containsLatexFormula(shortAnswers[itemQ.id]) && (
                                    <div className={`mt-2 p-2.5 rounded-lg bg-white border border-indigo-100 ${examTypography.hint} text-[#1E1B4B]`}>
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#5B21B6] mb-1">
                                        Xem trước công thức đã nhập
                                      </div>
                                      <MathText
                                        text={shortAnswers[itemQ.id]}
                                        className="whitespace-pre-line leading-relaxed"
                                      />
                                    </div>
                                  )}
                                  {isPracticeMode && (
                                    <PracticeEssaySmartPanel
                                      question={itemQ}
                                      subject={selectedExam.subject || 'Vật lí'}
                                      studentText={shortAnswers[itemQ.id] || ''}
                                      studentImages={
                                        shortAnswerImages[itemQ.id] || sharedPhotoList
                                      }
                                      isGuestMode={isGuestMode}
                                      onQuickNumericChange={(val) =>
                                        setShortAnswers((prev) => ({
                                          ...prev,
                                          [itemQ.id]: val,
                                        }))
                                      }
                                    />
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Optional handwritten photo upload (1-2 images per question/group) — hidden in Guest mode to protect Google Drive */}
                        {isGuestMode ? (
                          <div className="p-3.5 rounded-2xl border border-teal-200 bg-teal-50/60 text-xs text-teal-900">
                            <strong>Chế độ Khách:</strong> Đã ẩn tính năng chụp ảnh nộp bài lên Google Drive và chấm tự luận bằng AI để bảo vệ dung lượng. Em có thể nhập đáp số nhanh hoặc mở lời giải mẫu có sẵn để tự đối chiếu.
                          </div>
                        ) : (
                        <div className="p-4 rounded-2xl border-2 border-dashed border-indigo-200 bg-[#F5F7FF] space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <span className="text-xs font-bold text-[#1E1B4B] block">
                                {isMultiEssayScreen
                                  ? `Chụp / tải ảnh bài làm (1-2 ảnh) cho Câu ${visibleGroup
                                      .map((v) => v.q.index)
                                      .join(' & Câu ')}`
                                  : 'Chụp / tải ảnh bài giải viết tay (tùy chọn — có thể gửi 1-2 ảnh)'}
                              </span>
                              <span className="text-[11px] text-[#4F46E5] font-semibold block">
                                {`Đã tải lên ${sharedPhotoList.length}/2 ảnh. Ảnh gốc màu (≤ 1200px) được lưu vĩnh viễn trên Google Drive để giáo viên đối chiếu; bản nén trắng đen dùng cho AI chấm điểm.`}
                              </span>
                            </div>
                            {sharedPhotoList.length < 2 && (
                              <label
                                onClick={beginPhotoCaptureExemption}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-[#4F46E5] hover:bg-[#EDE9FE] cursor-pointer shrink-0 shadow-2xs"
                              >
                                <Camera className="w-3.5 h-3.5 text-[#F59E0B]" />
                                <span>
                                  {compressingPhoto ? 'Đang nén trắng đen...' : 'Thêm ảnh bài làm'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  capture="environment"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!file) {
                                      endPhotoCaptureExemption();
                                      return;
                                    }
                                    if (sharedPhotoList.length >= 2) {
                                      alert('Bạn chỉ có thể gửi tối đa 2 ảnh cho mỗi câu tự luận.');
                                      endPhotoCaptureExemption();
                                      return;
                                    }
                                    setCompressingPhoto(true);
                                    try {
                                      const compressed = await compressExamPhoto(file);
                                      setShortAnswerImages((prev) => {
                                        const next = { ...prev };
                                        visibleGroup.forEach((v) => {
                                          if (v.q.id !== pairPrimaryId) {
                                            delete next[v.q.id];
                                          }
                                        });
                                        const existing = next[pairPrimaryId] || [];
                                        next[pairPrimaryId] = [...existing, compressed.storageDataUrl].slice(0, 2);
                                        return next;
                                      });
                                      setEssayAiImages((prev) => {
                                        const next = { ...prev };
                                        next[pairPrimaryId] = {
                                          base64: compressed.aiBase64,
                                          mimeType: compressed.aiMimeType,
                                        };
                                        return next;
                                      });
                                      try {
                                        const driveCompressed = await compressPhotoForDrive(file);
                                        const qLabel =
                                          visibleGroup.length > 1
                                            ? `Cau${visibleGroup.map((v) => v.q.index).join('_')}`
                                            : `Cau${visibleGroup[0]?.q.index ?? 1}`;
                                        setEssayDriveImages((prev) => {
                                          const next = { ...prev };
                                          visibleGroup.forEach((v) => {
                                            if (v.q.id !== pairPrimaryId) {
                                              delete next[v.q.id];
                                            }
                                          });
                                          const existing = next[pairPrimaryId] || [];
                                          next[pairPrimaryId] = [
                                            ...existing,
                                            {
                                              base64: driveCompressed.base64,
                                              mimeType: driveCompressed.mimeType,
                                              questionLabel: qLabel,
                                            },
                                          ].slice(0, 2);
                                          return next;
                                        });
                                      } catch (driveErr) {
                                        console.warn('[StudentExam] Could not compress photo for Drive:', driveErr);
                                      }
                                    } finally {
                                      setCompressingPhoto(false);
                                      endPhotoCaptureExemption();
                                    }
                                  }}
                                  className="hidden"
                                />
                              </label>
                            )}
                          </div>

                          {sharedPhotoList.length > 0 && (
                            <div className="flex flex-wrap items-start gap-3 pt-1">
                              {sharedPhotoList.map((imgUrl, imgIdx) => (
                                <div key={imgIdx} className="relative group">
                                  <img
                                    src={imgUrl}
                                    alt={`Ảnh bài làm ${imgIdx + 1}`}
                                    onClick={() => setZoomImgUrl(imgUrl)}
                                    className="max-h-40 rounded-lg border border-indigo-200 bg-white object-contain cursor-zoom-in shadow-2xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShortAnswerImages((prev) => {
                                        const next = { ...prev };
                                        const list = [...(next[pairPrimaryId] || [])];
                                        list.splice(imgIdx, 1);
                                        if (list.length === 0) {
                                          delete next[pairPrimaryId];
                                        } else {
                                          next[pairPrimaryId] = list;
                                        }
                                        return next;
                                      });
                                      setEssayDriveImages((prev) => {
                                        const next = { ...prev };
                                        const list = [...(next[pairPrimaryId] || [])];
                                        list.splice(imgIdx, 1);
                                        if (list.length === 0) {
                                          delete next[pairPrimaryId];
                                        } else {
                                          next[pairPrimaryId] = list;
                                        }
                                        return next;
                                      });
                                    }}
                                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-bold shadow-md hover:bg-rose-750 cursor-pointer"
                                    title="Xóa ảnh này"
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        )}

                        <div className="flex items-center justify-between pt-4 border-t border-indigo-100">
                          <button
                            type="button"
                            disabled={firstEntry.idx === 0}
                            onClick={() =>
                              setCurrentIdx(Math.max(0, firstEntry.idx - 1))
                            }
                            className="px-4 py-2 rounded-xl border border-indigo-200 text-sm font-semibold text-[#4338CA] hover:bg-[#F5F7FF] disabled:opacity-40 cursor-pointer"
                          >
                            Câu trước
                          </button>
                          <button
                            type="button"
                            disabled={
                              lastEntry.idx === selectedExam.questions.length - 1
                            }
                            onClick={() =>
                              setCurrentIdx(
                                Math.min(
                                  selectedExam.questions.length - 1,
                                  lastEntry.idx + 1
                                )
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-sm font-bold hover:opacity-95 disabled:opacity-40 cursor-pointer shadow-2xs"
                          >
                            Câu tiếp theo
                          </button>
                        </div>
                      </>
                    );
                  }

                  const typeLabel =
                    q.type === 'mcq'
                      ? 'Trắc nghiệm'
                      : q.type === 'true_false'
                        ? 'Đúng / Sai'
                        : 'Trả lời ngắn';
                  const isFlagged = flaggedIds.has(q.id);

                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-indigo-100">
                        <div className="text-sm font-semibold text-[#475569]">
                          <span className="font-bold text-[#4F46E5]">
                            Câu {q.index}/{selectedExam.questions.length}
                          </span>{' '}
                          · {typeLabel} ·{' '}
                          <span className="tabular-nums text-[#B45309] font-bold">
                            {q.maxScore} điểm
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {isPracticeMode && (
                            <button
                              type="button"
                              disabled={hintLoadingId === q.id}
                              onClick={() => void handleRequestPracticeHint(q)}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EEF2FF] border border-indigo-200 text-xs font-bold text-[#4338CA] hover:bg-[#E0E7FF] cursor-pointer disabled:opacity-60"
                            >
                              {hintLoadingId === q.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F46E5]" />
                              ) : (
                                <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B]" />
                              )}
                              <span>
                                {hintLoadingId === q.id
                                  ? 'Đang tạo gợi ý...'
                                  : practiceHints[q.id]
                                    ? expandedHintIds.has(q.id)
                                      ? 'Ẩn gợi ý'
                                      : 'Xem gợi ý hướng giải'
                                    : 'Gợi ý hướng giải'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setFlaggedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(q.id)) next.delete(q.id);
                                else next.add(q.id);
                                return next;
                              });
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                              isFlagged
                                ? 'bg-amber-50 border border-amber-200 text-[#B45309]'
                                : 'text-[#475569] hover:bg-[#F5F7FF]'
                            }`}
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span>{isFlagged ? 'Đã đánh dấu' : 'Xem lại sau'}</span>
                          </button>
                        </div>
                      </div>

                      <MathText
                        text={q.prompt}
                        className={`exam-question-media ${examTypography.prompt} text-[#1E1B4B] break-words [overflow-wrap:anywhere] whitespace-pre-line max-w-full min-w-0`}
                      />

                      {isPracticeMode &&
                        expandedHintIds.has(q.id) &&
                        (hintErrors[q.id] || practiceHints[q.id]) && (
                          <div className={`p-3 sm:p-3.5 rounded-xl bg-sky-50/90 border border-sky-200 ${examTypography.hint} text-[#0F172A] space-y-2 break-words [overflow-wrap:anywhere] max-w-full`}>
                            {hintErrors[q.id] ? (
                              <div className="text-[#B91C1C] font-semibold">
                                {hintErrors[q.id]}
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center justify-between gap-2 text-[#0369A1] font-extrabold uppercase tracking-wider text-[11px]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                                    Gợi ý hướng giải (không tiết lộ đáp án)
                                  </span>
                                </div>
                                {practiceHints[q.id].keyFormula && (
                                  <div>
                                    <span className="font-bold text-[#1E1B4B]">
                                      Công thức / Định luật:{' '}
                                    </span>
                                    <MathText text={practiceHints[q.id].keyFormula} inline />
                                  </div>
                                )}
                                {practiceHints[q.id].firstStep && (
                                  <div>
                                    <span className="font-bold text-[#1E1B4B]">
                                      Bước biến đổi đầu tiên:{' '}
                                    </span>
                                    <MathText text={practiceHints[q.id].firstStep} inline />
                                  </div>
                                )}
                                {practiceHints[q.id].conceptReminder && (
                                  <div className="text-[#334155]">
                                    <span className="font-bold text-[#1E1B4B]">
                                      Tư duy cốt lõi:{' '}
                                    </span>
                                    <MathText text={practiceHints[q.id].conceptReminder} inline />
                                  </div>
                                )}
                                {practiceHints[q.id].watchOut && (
                                  <div className="text-[#9A3412]">
                                    <span className="font-bold">Lưu ý: </span>
                                    <MathText text={practiceHints[q.id].watchOut} inline />
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        )}

                      {q.imageUrls && q.imageUrls.length > 0 && (
                        <div className="exam-question-media flex flex-wrap gap-3 max-w-full">
                          {q.imageUrls.map((imgUrl, imgIdx) => (
                            <button
                              key={imgIdx}
                              type="button"
                              onClick={() => setZoomImgUrl(imgUrl)}
                              className="group relative max-w-full rounded-xl border border-indigo-200 bg-[#F5F7FF] p-2 hover:border-[#4F46E5] transition-colors cursor-zoom-in"
                            >
                              <img
                                src={imgUrl}
                                alt={`Hình minh hoạ câu ${q.index}`}
                                className="max-h-64 max-w-full h-auto object-contain mx-auto rounded-lg bg-white block"
                              />
                              <span className="block text-[11px] text-[#475569] mt-1 group-hover:text-[#4F46E5]">
                                Bấm để phóng to hình
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {q.type === 'mcq' && q.options && (
                        <div className="grid grid-cols-1 gap-2.5 sm:gap-3 w-full max-w-full">
                          {q.options.map((opt, optIdx) => {
                            const selected = mcqSelections[q.id] === optIdx;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() =>
                                  setMcqSelections((prev) => ({
                                    ...prev,
                                    [q.id]: optIdx,
                                  }))
                                }
                                className={`w-full max-w-full min-w-0 text-left min-h-[48px] py-3 px-3.5 sm:px-5 rounded-xl border flex items-start sm:items-center gap-3 sm:gap-3.5 whitespace-normal break-words [overflow-wrap:anywhere] ${examTypography.option} transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#1E1B4B] font-semibold ring-1 ring-[#6D28D9]/35'
                                    : 'border-indigo-100 bg-white text-[#334155] hover:bg-[#F5F7FF]'
                                }`}
                              >
                                <span
                                  className={`${examTypography.letterBadge} rounded-full font-bold flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${
                                    selected
                                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white'
                                      : 'bg-[#EEF2FF] text-[#4338CA]'
                                  }`}
                                >
                                  {OPTION_LETTERS[optIdx]}
                                </span>
                                <MathText
                                  text={opt}
                                  inline
                                  className="exam-question-media flex-1 min-w-0 break-words [overflow-wrap:anywhere] whitespace-normal"
                                />
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'true_false' && q.statements && (
                        <div className="divide-y divide-indigo-100 border border-indigo-100 rounded-xl overflow-hidden w-full max-w-full">
                          {q.statements.map((st, sIdx) => {
                            const currentPicks = tfSelections[q.id] || [
                              null,
                              null,
                              null,
                              null,
                            ];
                            const val = currentPicks[sIdx];
                            return (
                              <div
                                key={sIdx}
                                className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 bg-white min-w-0"
                              >
                                <div className={`${examTypography.tfStatement} text-[#1E1B4B] min-w-0 flex-1 break-words [overflow-wrap:anywhere] whitespace-normal`}>
                                  <span className="font-bold mr-2 text-[#4F46E5]">
                                    {TF_LETTERS[sIdx]})
                                  </span>
                                  <MathText
                                    text={st.text}
                                    inline
                                    className="exam-question-media break-words [overflow-wrap:anywhere] whitespace-normal"
                                  />
                                </div>
                                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                                  {[
                                    { bool: true, label: 'Đúng' },
                                    { bool: false, label: 'Sai' },
                                  ].map((btn) => (
                                    <button
                                      key={btn.label}
                                      type="button"
                                      onClick={() => {
                                        const nextArr = [...currentPicks];
                                        nextArr[sIdx] = nextArr[sIdx] === btn.bool ? null : btn.bool;
                                        setTfSelections((prev) => ({
                                          ...prev,
                                          [q.id]: nextArr,
                                        }));
                                      }}
                                      className={`min-h-[44px] flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-bold border transition-colors cursor-pointer ${
                                        val === btn.bool
                                          ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white border-[#5B21B6]'
                                          : 'bg-[#F5F7FF] text-[#334155] border-indigo-200 hover:bg-[#EDE9FE]'
                                      }`}
                                    >
                                      {btn.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'short_answer' && (() => {
                        const isFillBlankMode = q.questionFormat === 'fill_blank';
                        const currentVal = shortAnswers[q.id] || '';

                        return (
                          <div className="p-3.5 sm:p-5 rounded-2xl bg-[#F5F7FF] border border-indigo-100 space-y-3 min-w-0 max-w-full">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label
                                htmlFor={`short-answer-input-${q.id}`}
                                className="text-xs font-bold text-[#1E1B4B] uppercase tracking-wider break-words [overflow-wrap:anywhere]"
                              >
                                {isFillBlankMode
                                  ? 'Điền từ / biểu thức vào chỗ trống'
                                  : 'Đáp án trả lời ngắn (hỗ trợ số thập phân, căn thức, phân số & ký hiệu Vật lí)'}
                              </label>
                              {currentVal.trim() && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShortAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: '',
                                    }))
                                  }
                                  className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#475569] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                                >
                                  Xoá hết
                                </button>
                              )}
                            </div>

                            {/* Mobile-friendly quick-insert math & physics symbols */}
                            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-white border border-indigo-100 max-w-full">
                              <span className="text-[11px] font-semibold text-[#5B21B6] mr-1">
                                Chèn nhanh:
                              </span>
                              {MATH_PHYSICS_QUICK_SYMBOLS.map((sym) => (
                                <button
                                  key={sym.label}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() =>
                                    insertMathSymbol(
                                      q.id,
                                      sym.token,
                                      sym.cursorBackOffset || 0,
                                      'short'
                                    )
                                  }
                                  title={sym.title}
                                  className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-[#F5F7FF] hover:bg-[#EDE9FE] hover:border-[#6D28D9] text-xs font-bold text-[#4338CA] cursor-pointer transition-colors"
                                >
                                  {sym.label}
                                </button>
                              ))}
                            </div>

                            <input
                              id={`short-answer-input-${q.id}`}
                              ref={(el) => {
                                shortInputRefs.current[q.id] = el;
                              }}
                              type="text"
                              inputMode="text"
                              autoComplete="off"
                              spellCheck={false}
                              value={currentVal}
                              onChange={(e) =>
                                setShortAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              placeholder={
                                isFillBlankMode
                                  ? 'Nhập từ, giá trị hoặc công thức cần điền...'
                                  : 'Ví dụ: -2,5 hoặc 2\\sqrt{3} hoặc \\frac{3}{2} hoặc 10\\pi...'
                              }
                              className={`w-full max-w-full min-w-0 px-3.5 sm:px-4 py-3 rounded-xl border-2 border-[#C7D2FE] bg-white ${examTypography.input} font-medium text-[#1E1B4B] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-300/40`}
                            />

                            {containsLatexFormula(currentVal) ? (
                              <div className={`p-2.5 rounded-xl bg-white border border-indigo-100 ${examTypography.hint} text-[#1E1B4B] max-w-full overflow-x-auto`}>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B21B6] mr-2">
                                  Xem trước công thức:
                                </span>
                                <MathText text={currentVal} inline className="font-semibold" />
                              </div>
                            ) : (
                              <div className="text-xs text-[#334155] break-words [overflow-wrap:anywhere]">
                                Đáp số đã nhập:{' '}
                                <strong className="font-mono text-sm text-[#4F46E5]">
                                  {currentVal.trim() || '(chưa điền)'}
                                </strong>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      <div className="flex items-center justify-between gap-2 pt-4 border-t border-indigo-100">
                        <button
                          type="button"
                          disabled={currentIdx === 0}
                          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-indigo-200 text-sm font-semibold text-[#4338CA] hover:bg-[#F5F7FF] disabled:opacity-40 cursor-pointer"
                        >
                          Câu trước
                        </button>
                        <button
                          type="button"
                          disabled={currentIdx === selectedExam.questions.length - 1}
                          onClick={() =>
                            setCurrentIdx((i) =>
                              Math.min(selectedExam.questions.length - 1, i + 1)
                            )
                          }
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-sm font-bold hover:opacity-95 disabled:opacity-40 cursor-pointer shadow-2xs"
                        >
                          Câu tiếp theo
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Question Palette Sidebar (Desktop >= lg) */}
              <aside className="hidden lg:block bg-white border border-indigo-100 rounded-2xl p-4 sm:p-5 space-y-5 lg:sticky lg:top-20 shadow-[0_8px_24px_rgba(79,70,229,0.06)]">
                <div>
                  <div className="text-sm font-extrabold text-[#1E1B4B]">
                    {privacySettings.maskIdentityOnScreen ? maskedStudentName : studentName}
                  </div>
                  <div className="text-xs text-[#475569] mt-0.5">
                    {verifiedStudent
                      ? `Mã HS: ${maskStudentCode(verifiedStudent.studentCode, privacySettings.maskIdentityOnScreen)} · `
                      : ''}
                    Lớp {className || '—'} · {selectedExam.title}
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {(() => {
                    const visibleSet = new Set(
                      getVisibleQuestionGroup(selectedExam.questions, currentIdx).map(
                        (v) => v.idx
                      )
                    );
                    return selectedExam.questions.map((q, idx) => {
                      const pairPrimaryId =
                        q.type === 'essay'
                          ? getEssayPairInfo(selectedExam.questions, q.id)
                              .primaryQuestionId
                          : q.id;
                      const isAnswered =
                        q.type === 'mcq'
                          ? mcqSelections[q.id] !== undefined
                          : q.type === 'true_false'
                            ? (tfSelections[q.id] || []).some((v) => v !== null)
                            : (shortAnswers[q.id] || '').trim().length > 0 ||
                              Boolean(shortAnswerImages[q.id]) ||
                              Boolean(
                                q.type === 'essay' && shortAnswerImages[pairPrimaryId]
                              );
                      const isCurrent = visibleSet.has(idx);
                      const isFlagged = flaggedIds.has(q.id);

                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          className={`h-9 rounded-lg text-xs font-bold tabular-nums border transition-colors cursor-pointer ${
                            isCurrent
                              ? 'border-[#5B21B6] ring-2 ring-amber-300/60 bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white'
                              : isFlagged
                                ? 'border-amber-300 bg-amber-50 text-[#B45309]'
                                : isAnswered
                                  ? 'border-indigo-200 bg-[#EDE9FE] text-[#5B21B6]'
                                  : 'border-indigo-100 bg-[#F5F7FF] text-[#475569]'
                          }`}
                        >
                          {q.index}
                        </button>
                      );
                    });
                  })()}
                </div>

                {submissionErrorMsg && (
                  <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2 text-xs text-[#7F1D1D]">
                    <div className="font-bold text-[#991B1B] flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Gửi bài thất bại — đáp án vẫn được giữ</span>
                    </div>
                    <p className="leading-relaxed">{submissionErrorMsg}</p>
                    <button
                      type="button"
                      disabled={retryingPendingSubmit || submitting}
                      onClick={() => void handleRetryPendingSubmission()}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white font-bold cursor-pointer disabled:opacity-60"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>
                        {retryingPendingSubmit ? 'Đang gửi lại...' : 'Gửi lại bài làm'}
                      </span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting || retryingPendingSubmit}
                  onClick={() => handleSubmitExam()}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:from-[#FF7A00] hover:to-[#EA4800] text-white text-sm font-extrabold transition-all disabled:opacity-60 cursor-pointer shadow-[0_6px_18px_rgba(255,107,0,0.28)]"
                >
                  <Send className="w-4 h-4 text-amber-100" />
                  <span>
                    {submitting
                      ? submittingNote || 'Đang lưu lên Firebase...'
                      : retryingPendingSubmit
                        ? 'Đang gửi lại bài làm...'
                        : 'Nộp bài ngay'}
                  </span>
                </button>
              </aside>
            </div>

            {/* Mobile Fixed Bottom Action Bar + Question Drawer (< lg) */}
            {(() => {
              const visibleSet = new Set(
                getVisibleQuestionGroup(selectedExam.questions, currentIdx).map((v) => v.idx)
              );
              const questionStates = selectedExam.questions.map((q, idx) => {
                const pairPrimaryId =
                  q.type === 'essay'
                    ? getEssayPairInfo(selectedExam.questions, q.id).primaryQuestionId
                    : q.id;
                const isAnswered =
                  q.type === 'mcq'
                    ? mcqSelections[q.id] !== undefined
                    : q.type === 'true_false'
                      ? (tfSelections[q.id] || []).some((v) => v !== null)
                      : (shortAnswers[q.id] || '').trim().length > 0 ||
                        Boolean(shortAnswerImages[q.id]) ||
                        Boolean(q.type === 'essay' && shortAnswerImages[pairPrimaryId]);
                return {
                  q,
                  idx,
                  isAnswered,
                  isCurrent: visibleSet.has(idx),
                  isFlagged: flaggedIds.has(q.id),
                };
              });
              const answeredCount = questionStates.filter((s) => s.isAnswered).length;
              const activeQNum = selectedExam.questions[currentIdx]?.index ?? currentIdx + 1;

              return (
                <>
                  {mobilePaletteOpen && (
                    <div
                      className="lg:hidden fixed inset-0 z-40 bg-[#1E1B4B]/55 backdrop-blur-xs flex flex-col justify-end"
                      onClick={() => setMobilePaletteOpen(false)}
                    >
                      <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Bảng chọn câu hỏi"
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-full bg-white rounded-t-3xl border-t border-indigo-200 p-4 pb-5 space-y-4 shadow-2xl max-h-[80vh] overflow-y-auto"
                      >
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-indigo-100">
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold text-[#1E1B4B] truncate">
                              Bảng câu hỏi · {answeredCount}/{selectedExam.questions.length} đã làm
                            </div>
                            <div className="text-xs text-[#475569] truncate mt-0.5">
                              {privacySettings.maskIdentityOnScreen ? maskedStudentName : studentName} · Lớp {className || '—'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setMobilePaletteOpen(false)}
                            aria-label="Đóng bảng câu hỏi"
                            className="p-2 rounded-xl bg-[#F5F7FF] text-[#4338CA] hover:bg-[#EDE9FE] shrink-0 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                          {questionStates.map(({ q, idx, isAnswered, isCurrent, isFlagged }) => (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setCurrentIdx(idx);
                                setMobilePaletteOpen(false);
                              }}
                              className={`h-11 rounded-xl text-sm font-bold tabular-nums border transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'border-[#5B21B6] ring-2 ring-amber-300/60 bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white'
                                  : isFlagged
                                    ? 'border-amber-300 bg-amber-50 text-[#B45309]'
                                    : isAnswered
                                      ? 'border-indigo-200 bg-[#EDE9FE] text-[#5B21B6]'
                                      : 'border-indigo-100 bg-[#F5F7FF] text-[#475569]'
                              }`}
                            >
                              {q.index}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#475569] pt-1">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] inline-block" />
                            Đang xem
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-[#EDE9FE] border border-indigo-200 inline-block" />
                            Đã trả lời
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded bg-amber-50 border border-amber-300 inline-block" />
                            Xem lại sau
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={submitting || retryingPendingSubmit}
                          onClick={() => {
                            setMobilePaletteOpen(false);
                            handleSubmitExam();
                          }}
                          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:from-[#FF7A00] hover:to-[#EA4800] text-white text-sm font-extrabold transition-all disabled:opacity-60 cursor-pointer shadow-[0_6px_18px_rgba(255,107,0,0.28)]"
                        >
                          <Send className="w-4 h-4 text-amber-100" />
                          <span>
                            {submitting
                              ? submittingNote || 'Đang lưu lên Firebase...'
                              : retryingPendingSubmit
                                ? 'Đang gửi lại bài làm...'
                                : 'Nộp bài ngay'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-indigo-200 px-2.5 py-2 shadow-[0_-6px_20px_rgba(30,27,75,0.10)] w-full max-w-full">
                    <div className="flex items-center gap-2 w-full max-w-full">
                      <button
                        type="button"
                        onClick={() => setMobilePaletteOpen((v) => !v)}
                        className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-xl bg-[#EEF2FF] border border-indigo-200 text-[#1E1B4B] flex items-center justify-between gap-2 text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                          <LayoutGrid className="w-4 h-4 text-[#4F46E5] shrink-0" />
                          <span className="truncate tabular-nums">
                            Câu {activeQNum}/{selectedExam.questions.length} · Đã làm {answeredCount}/{selectedExam.questions.length}
                          </span>
                        </span>
                        {mobilePaletteOpen ? (
                          <ChevronDown className="w-4 h-4 text-[#4338CA] shrink-0" />
                        ) : (
                          <ChevronUp className="w-4 h-4 text-[#4338CA] shrink-0" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={submitting || retryingPendingSubmit}
                        onClick={() => handleSubmitExam()}
                        className="shrink-0 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:from-[#FF7A00] hover:to-[#EA4800] text-white text-xs sm:text-sm font-extrabold disabled:opacity-60 cursor-pointer shadow-[0_4px_12px_rgba(255,107,0,0.28)]"
                      >
                        <Send className="w-3.5 h-3.5 text-amber-100 shrink-0" />
                        <span>
                          {submitting
                            ? 'Đang nộp...'
                            : retryingPendingSubmit
                              ? 'Gửi lại...'
                              : 'Nộp bài'}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* SUBMISSION FAILURE & RETRY MODAL */}
        {phase === 'taking' && submissionErrorMsg && showSubmissionErrorModal && (
          <div className="fixed inset-0 z-50 bg-[#1E1B4B]/65 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border-2 border-[#FCA5A5] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold text-[#991B1B]">
                    Nộp bài chưa thành công
                  </h2>
                  <p className="text-xs text-[#7F1D1D] leading-relaxed">
                    Bài làm của bạn chưa thể lưu lên hệ thống Firebase. Toàn bộ đáp án đã chọn vẫn được giữ nguyên và đã lưu tạm vào trình duyệt.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#7F1D1D] leading-relaxed">
                <strong>Chi tiết lỗi:</strong> {submissionErrorMsg}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={retryingPendingSubmit || submitting}
                  onClick={() => setShowSubmissionErrorModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#475569] hover:text-[#1E1B4B] cursor-pointer"
                >
                  Đóng để kiểm tra bài
                </button>
                <button
                  type="button"
                  disabled={retryingPendingSubmit || submitting}
                  onClick={() => void handleRetryPendingSubmission()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {retryingPendingSubmit ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {retryingPendingSubmit ? 'Đang gửi lại...' : 'Gửi lại bài làm'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FIRST-TIME 4-DIGIT PIN MODAL (NON-GOOGLE SUBMIT) */}
        {phase === 'taking' && showFirstTimePinModal && (
          <div className="fixed inset-0 z-50 bg-[#1E1B4B]/65 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-indigo-100 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] border border-indigo-200 text-[#5B21B6] flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold text-[#1E1B4B]">
                    Đặt Mã PIN 4 số bảo vệ bài làm
                  </h2>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Đây là lần đầu <strong>{studentName || 'bạn'}</strong> nộp bài không đăng nhập Google. Hãy đặt một Mã PIN 4 chữ số để dùng khi xem lại điểm và nhận xét AI sau này.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="first-time-pin-input"
                  className="block text-xs font-bold text-[#1E1B4B]"
                >
                  Mã PIN 4 chữ số (ví dụ: 1234) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6366F1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="first-time-pin-input"
                    type={showFirstTimePinValue ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={4}
                    autoFocus
                    value={firstTimePinInput}
                    onChange={(e) => {
                      setFirstTimePinInput(normalizeFourDigitPin(e.target.value));
                      if (firstTimePinError) setFirstTimePinError(null);
                    }}
                    placeholder="Nhập 4 chữ số"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-indigo-200 bg-white text-base font-mono tracking-[0.35em] text-[#1E1B4B] tabular-nums focus:outline-none focus:border-[#4F46E5]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFirstTimePinValue((prev) => !prev)}
                    aria-label={showFirstTimePinValue ? 'Ẩn mã PIN' : 'Hiện mã PIN'}
                    className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1E1B4B] absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    {showFirstTimePinValue ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {firstTimePinError && (
                  <p className="text-xs font-semibold text-[#B91C1C]">
                    {firstTimePinError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setShowFirstTimePinModal(false);
                    setFirstTimePinError(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-[#475569] hover:text-[#1E1B4B] cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    const cleanPin = normalizeFourDigitPin(firstTimePinInput);
                    if (!isValidFourDigitPin(cleanPin)) {
                      setFirstTimePinError('Vui lòng nhập đủ 4 chữ số (0–9), ví dụ: 1234.');
                      return;
                    }
                    setShowFirstTimePinModal(false);
                    void handleSubmitExam(undefined, undefined, cleanPin);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Xác nhận PIN &amp; Nộp bài</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VIOLATION WARNING MODAL (EXITS 1..3) */}
        {phase === 'taking' && showViolationModal && (
          <div className="fixed inset-0 z-50 bg-[#1E1B4B]/65 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-indigo-100 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-[#B45309] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-extrabold text-[#1E1B4B]">
                    Cảnh báo rời màn hình thi
                  </h2>
                  <div className="text-xs font-bold text-[#B45309] tabular-nums">
                    Lần thoát thứ {violationCount}/{MAX_ALLOWED_EXITS}
                  </div>
                </div>
              </div>

              <p className="text-sm text-[#334155] leading-relaxed">
                {violationCount >= MAX_ALLOWED_EXITS ? (
                  <>
                    Bạn đã sử dụng hết{' '}
                    <strong className="text-[#B91C1C]">
                      {MAX_ALLOWED_EXITS}/{MAX_ALLOWED_EXITS} lần
                    </strong>{' '}
                    thoát màn hình cho phép. Nếu thoát thêm một lần nữa, hệ thống sẽ{' '}
                    <strong className="text-[#B91C1C]">
                      ép buộc nộp bài ngay lập tức
                    </strong>
                    !
                  </>
                ) : (
                  <>
                    Hệ thống đã ghi nhận bạn thoát chế độ toàn màn hình hoặc chuyển
                    cửa sổ. Bạn chỉ còn{' '}
                    <strong className="text-[#1E1B4B] tabular-nums">
                      {MAX_ALLOWED_EXITS - violationCount} lần
                    </strong>{' '}
                    cảnh báo — thoát quá {MAX_ALLOWED_EXITS} lần sẽ bị ép buộc nộp
                    bài.
                  </>
                )}
              </p>

              <button
                type="button"
                onClick={async () => {
                  await enterFullscreen();
                  setShowViolationModal(false);
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-sm font-bold hover:opacity-95 cursor-pointer"
              >
                <Maximize2 className="w-4 h-4 text-amber-100" />
                <span>Quay lại toàn màn hình &amp; tiếp tục làm bài</span>
              </button>
            </div>
          </div>
        )}

        {/* PHASE 3: RESULT SUMMARY */}
        {phase === 'result' && submittedResult && selectedExam && (() => {
          const wrongEntries = selectedExam.questions
            .map((q, idx) => ({ q, ans: submittedResult.answers[idx], idx }))
            .filter(({ q, ans }) => {
              const status = getQuestionGradingStatus(
                q,
                ans,
                submittedResult.answers,
                selectedExam.questions
              );
              return status === 'wrong' || status === 'partial' || status === 'unanswered';
            });
          const allEntries = selectedExam.questions.map((q, idx) => ({
            q,
            ans: submittedResult.answers[idx],
            idx,
          }));
          const visibleEntries =
            resultTab === 'wrong_review' ? wrongEntries : allEntries;

          const resultStats = summarizeExamResultStats(
            selectedExam,
            submittedResult.answers,
            submittedResult.durationSeconds
          );
          const { topicBreakdown, cognitiveBreakdown } = analyzeTopicAndCognitiveBreakdown(
            selectedExam,
            submittedResult.answers
          );
          const studyRecommendations = buildStudyRecommendations({
            exam: selectedExam,
            stats: resultStats,
            topicBreakdown,
            cognitiveBreakdown,
            wrongQuestionIndices: wrongEntries.map((w) => w.q.index),
          });
          const priorAttemptsSameOrAll = journalEntries.filter(
            (e) => e.submissionId !== submittedResult.id
          );
          const previousBest10 =
            priorAttemptsSameOrAll.length > 0
              ? Math.max(...priorAttemptsSameOrAll.map((e) => e.score10))
              : null;
          const supportiveBanner = buildSupportiveFeedbackBanner({
            studentName: submittedResult.studentName,
            stats: resultStats,
            previousBest10,
          });
          const recentChartEntries = [...journalEntries]
            .sort((a, b) => Date.parse(a.submittedAtIso) - Date.parse(b.submittedAtIso))
            .slice(-8);

          const renderQuestionReviewCard = ({
            q,
            ans,
          }: {
            q: ExamQuestion;
            ans: StudentAnswer | undefined;
            idx: number;
          }) => {
            const typeLabel =
              q.type === 'mcq'
                ? 'Trắc nghiệm'
                : q.type === 'true_false'
                  ? 'Đúng / Sai'
                  : q.type === 'short_answer'
                    ? q.questionFormat === 'fill_blank'
                      ? 'Điền khuyết'
                      : 'Trả lời ngắn'
                    : 'Tự luận';
            const qStatus = getQuestionGradingStatus(
              q,
              ans,
              submittedResult.answers,
              selectedExam.questions
            );
            const mistakeDiag = diagnoseQuestionMistake(
              q,
              ans,
              submittedResult.answers,
              selectedExam.questions
            );
            const essayGradedByAi = q.type === 'essay' && Boolean(ans?.aiFeedback);
            const isPerfect = qStatus === 'correct';
            const isWrong = qStatus === 'wrong' || qStatus === 'partial' || qStatus === 'unanswered';

            return (
              <div
                key={q.id}
                className={`bg-white border rounded-2xl p-5 space-y-3 ${
                  qStatus === 'unanswered'
                    ? 'border-amber-300'
                    : isWrong
                      ? 'border-[#FCA5A5]'
                      : isPerfect
                        ? 'border-emerald-200'
                        : 'border-indigo-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#1E1B4B]">
                      Câu {q.index} · {typeLabel}
                    </span>
                    {q.topic && (
                      <span className="px-2 py-0.5 rounded-md bg-[#F5F7FF] border border-indigo-100 text-[#4338CA] font-semibold">
                        {q.topic}
                      </span>
                    )}
                    {q.cognitiveLevel && q.cognitiveLevel !== 'chua_xac_dinh' && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[#9A3412] font-semibold">
                        {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel]}
                      </span>
                    )}
                    <span>
                      · Thời gian:{' '}
                      <strong className="font-mono">
                        {formatDurationMMSS(ans?.timeSpentSeconds || 0)}
                      </strong>
                    </span>
                    {qStatus === 'unanswered' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[#9A3412] font-semibold">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Chưa trả lời</span>
                      </span>
                    )}
                    {(qStatus === 'wrong' || qStatus === 'partial') && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF2F2] text-[#B91C1C] font-semibold">
                        <XCircle className="w-3 h-3" />
                        <span>
                          {qStatus === 'partial' ? 'Đúng một phần · Cần củng cố' : 'Chưa đúng · Cần ôn lại'}
                        </span>
                      </span>
                    )}
                    {isPerfect && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{q.type === 'essay' ? 'Đạt tối đa (tự luận)' : 'Đúng'}</span>
                      </span>
                    )}
                    {qStatus === 'pending_essay' && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[#B45309] font-semibold">
                        Chờ giáo viên / AI chấm tự luận
                      </span>
                    )}
                    {essayGradedByAi && !isPerfect && (
                      <span className="px-2 py-0.5 rounded-md bg-[#EDE9FE] text-[#5B21B6] font-semibold">
                        AI đã chấm lập luận &amp; trình bày (GV có thể điều chỉnh)
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-[#1E1B4B] tabular-nums">
                    {formatScore(ans?.score || 0)} / {q.maxScore} điểm
                  </span>
                </div>

                <MathText
                  text={q.prompt}
                  className="text-sm text-[#1E1B4B] whitespace-pre-line leading-relaxed"
                />

                {q.imageUrls && q.imageUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {q.imageUrls.map((url, uIdx) => (
                      <img
                        key={uIdx}
                        src={url}
                        alt={`Hình câu ${q.index}`}
                        onClick={() => setZoomImgUrl(url)}
                        className="max-h-44 rounded-lg border border-indigo-100 object-contain bg-white cursor-zoom-in"
                      />
                    ))}
                  </div>
                )}

                {/* MCQ answer breakdown */}
                {q.type === 'mcq' && q.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {q.options.map((opt, optIdx) => {
                      const picked = ans?.selectedOption === optIdx;
                      const isKey = q.correctOption === optIdx;
                      let cls = 'border-indigo-100 bg-[#F5F7FF] text-[#334155]';
                      if (isKey) {
                        cls = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold';
                      } else if (picked && !isKey) {
                        cls = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] font-semibold';
                      }
                      return (
                        <div
                          key={optIdx}
                          className={`p-2.5 rounded-xl border flex items-start justify-between gap-2 ${cls}`}
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <span className="font-mono font-bold shrink-0">
                              {OPTION_LETTERS[optIdx]}.
                            </span>
                            <MathText text={opt} className="leading-relaxed" inline />
                          </div>
                          {isKey && (
                            <span className="text-[10px] uppercase tracking-wider shrink-0 text-emerald-700 font-bold">
                              Đáp án đúng
                            </span>
                          )}
                          {picked && !isKey && (
                            <span className="text-[10px] uppercase tracking-wider shrink-0 text-[#DC2626] font-bold">
                              Bạn chọn
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* True/False statement breakdown */}
                {q.type === 'true_false' && q.statements && (
                  <div className="space-y-1.5 text-xs">
                    {q.statements.map((st, sIdx) => {
                      const picked = ans?.statementAnswers?.[sIdx];
                      const right = picked === st.isTrue;
                      return (
                        <div
                          key={sIdx}
                          className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            right
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <span className="font-mono font-bold shrink-0">
                              {TF_LETTERS[sIdx]})
                            </span>
                            <MathText text={st.text} className="leading-relaxed" inline />
                          </div>
                          <div className="flex items-center gap-3 shrink-0 font-medium">
                            <span>
                              Bạn chọn:{' '}
                              <strong>
                                {picked === true ? 'Đúng' : picked === false ? 'Sai' : 'Chưa chọn'}
                              </strong>
                            </span>
                            <span>
                              Đáp án: <strong>{st.isTrue ? 'Đúng' : 'Sai'}</strong>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Short Answer / Fill Blank breakdown */}
                {q.type === 'short_answer' && (
                  <div className="text-xs text-[#334155] flex flex-wrap gap-4 p-2.5 rounded-xl bg-[#F5F7FF] border border-indigo-100">
                    <span>
                      Bạn điền:{' '}
                      <strong
                        className={`font-mono ${
                          isWrong ? 'text-[#B91C1C]' : 'text-emerald-700'
                        }`}
                      >
                        {ans?.textAnswer || '(bỏ trống)'}
                      </strong>
                    </span>
                    {q.correctAnswer && (
                      <span>
                        Đáp án chuẩn:{' '}
                        <strong className="font-mono text-[#4F46E5]">
                          <MathText text={q.correctAnswer} inline />
                        </strong>
                      </span>
                    )}
                  </div>
                )}

                {/* Essay student response & rubric breakdown */}
                {q.type === 'essay' && (() => {
                  const resolvedImg = ans
                    ? resolveEssayImageForAnswer(
                        ans,
                        submittedResult.answers,
                        selectedExam.questions
                      )
                    : { imageDataUrl: undefined, isSharedFromPartner: false };
                  const displayImg = resolvedImg.imageDataUrl;
                  const remoteDriveUrls = (
                    resolvedImg.imageUrls && resolvedImg.imageUrls.length > 0
                      ? resolvedImg.imageUrls
                      : []
                  ).filter((u) => isRemoteHttpUrl(u));
                  const fallbackSubmissionDriveUrls = (submittedResult.submissionImageUrls || []).filter((u) =>
                    isRemoteHttpUrl(u)
                  );
                  const shownDriveUrls =
                    remoteDriveUrls.length > 0 ? remoteDriveUrls : fallbackSubmissionDriveUrls;
                  const isInlinePreview = Boolean(displayImg && /^data:/i.test(displayImg));
                  return (
                  <div className="space-y-2.5 text-xs text-[#334155]">
                    <div>
                      <span className="font-bold text-[#1E1B4B]">Bài làm của bạn: </span>
                      <span>
                        {ans?.textAnswer?.trim()
                          ? ans.textAnswer
                          : shownDriveUrls.length > 0
                            ? '(Đã nộp bằng ảnh — ảnh vở gốc đã lưu trên Google Drive)'
                            : !displayImg && (ans?.recognizedText || ans?.aiFeedback)
                              ? '(Đã nộp bằng ảnh — đã chấm bằng AI)'
                              : '(Chưa nhập chữ)'}
                      </span>
                    </div>
                    {shownDriveUrls.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {shownDriveUrls.map((dUrl, dIdx) => (
                          <a
                            key={dUrl}
                            href={dUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-[11px] hover:bg-amber-100"
                          >
                            <span>
                              {shownDriveUrls.length > 1
                                ? `🖼️ Xem ảnh vở gốc ${dIdx + 1}`
                                : '🖼️ Xem ảnh vở gốc'}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                    {isInlinePreview && displayImg && (
                      <div className="space-y-1">
                        {resolvedImg.isSharedFromPartner && (
                          <div className="text-[11px] font-semibold text-[#4F46E5]">
                            Dùng chung ảnh nộp ở Câu {resolvedImg.partnerQuestionIndex ?? 'trước'}
                          </div>
                        )}
                        <img
                          src={displayImg}
                          alt={`Ảnh bài tự luận câu ${q.index}`}
                          onClick={() => setZoomImgUrl(displayImg)}
                          className="max-h-40 rounded-lg border border-indigo-100 object-contain bg-white cursor-zoom-in"
                        />
                      </div>
                    )}
                    {ans?.recognizedText && (
                      <div className="p-3 rounded-xl bg-[#F5F7FF] border border-indigo-100 space-y-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B21B6]">
                          Nội dung đọc được từ bài làm / ảnh chụp
                        </div>
                        <MathText
                          text={ans.recognizedText}
                          className="text-xs text-[#1E1B4B] whitespace-pre-line leading-relaxed"
                        />
                      </div>
                    )}
                    {ans?.aiBreakdown && ans.aiBreakdown.length > 0 && (
                      <div className="p-3 rounded-xl bg-[#F5F7FF] border border-indigo-100 space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
                          Đánh giá lập luận, trình bày &amp; chất lượng diễn đạt
                        </div>
                        {ans.aiBreakdown.map((b, bIdx) => (
                          <div
                            key={bIdx}
                            className="flex items-start justify-between gap-2 text-xs"
                          >
                            <div className="flex items-start gap-1.5 text-[#1E1B4B]">
                              {b.met ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0 mt-0.5" />
                              )}
                              <MathText text={b.criterion} inline />
                            </div>
                            <span className="font-mono font-bold tabular-nums shrink-0 text-[#1E1B4B]">
                              {b.score}/{b.maxScore}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    {ans?.aiFeedback && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-[#92400E]">
                        <span className="font-bold">Nhận xét chi tiết tự luận: </span>
                        <MathText text={ans.aiFeedback} inline />
                      </div>
                    )}
                  </div>
                  );
                })()}

                {/* Mistake Diagnosis Callout */}
                {mistakeDiag && qStatus !== 'pending_essay' && (
                  <div
                    className={`p-3 rounded-xl border text-xs ${
                      mistakeDiag.tone === 'unanswered'
                        ? 'bg-amber-50 border-amber-200 text-[#92400E]'
                        : mistakeDiag.tone === 'partial'
                          ? 'bg-indigo-50 border-indigo-200 text-[#312E81]'
                          : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                    }`}
                  >
                    <span className="font-bold">Nhận diện lỗi sai ({mistakeDiag.tag}): </span>
                    <span>{mistakeDiag.detail}</span>
                  </div>
                )}

                {(q.explanation ||
                  (q.explanationImageUrls && q.explanationImageUrls.length > 0)) && (
                  <div className="p-3.5 rounded-xl bg-[#EEF2FF] border border-indigo-200 text-xs text-[#1E1B4B] space-y-2">
                    <div className="uppercase tracking-wider font-extrabold text-[#4F46E5]">
                      {q.type === 'essay' ? 'Hướng dẫn giải chi tiết:' : 'Lời giải chi tiết:'}
                    </div>
                    {q.explanation && (
                      <MathText
                        text={q.explanation}
                        className="whitespace-pre-line leading-relaxed"
                      />
                    )}
                    {q.explanationImageUrls && q.explanationImageUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {q.explanationImageUrls.map((u, uIdx) => (
                          <img
                            key={uIdx}
                            src={u}
                            alt={`Hướng dẫn giải câu ${q.index}`}
                            onClick={() => setZoomImgUrl(u)}
                            className="max-h-44 rounded-lg border border-indigo-200 object-contain bg-white cursor-zoom-in"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {isPracticeMode && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => void handleRequestPracticeHint(q)}
                      disabled={hintLoadingId === q.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[11px] font-bold text-[#0369A1] cursor-pointer transition-colors disabled:opacity-60"
                    >
                      {hintLoadingId === q.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                      )}
                      <span>
                        {expandedHintIds.has(q.id) && practiceHints[q.id]
                          ? 'Ẩn gợi ý hướng giải'
                          : 'Xem gợi ý hướng giải'}
                      </span>
                    </button>
                    {expandedHintIds.has(q.id) && (hintErrors[q.id] || practiceHints[q.id]) && (
                      <div className="p-3 rounded-xl bg-sky-50/90 border border-sky-200 text-xs text-[#0F172A] space-y-1.5">
                        {hintErrors[q.id] ? (
                          <div className="text-[#B91C1C] font-semibold">{hintErrors[q.id]}</div>
                        ) : (
                          <>
                            {practiceHints[q.id].keyFormula && (
                              <div>
                                <span className="font-bold text-[#1E1B4B]">Công thức / Định luật: </span>
                                <MathText text={practiceHints[q.id].keyFormula} inline />
                              </div>
                            )}
                            {practiceHints[q.id].firstStep && (
                              <div>
                                <span className="font-bold text-[#1E1B4B]">Bước biến đổi đầu tiên: </span>
                                <MathText text={practiceHints[q.id].firstStep} inline />
                              </div>
                            )}
                            {practiceHints[q.id].watchOut && (
                              <div className="text-[#9A3412]">
                                <span className="font-bold">Lưu ý: </span>
                                <MathText text={practiceHints[q.id].watchOut} inline />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Quick Ask AI & Message Teacher per Question */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const optionsText = q.options
                        ? q.options.map((o, oi) => `${'ABCD'[oi]}. ${o}`).join('\n')
                        : '';
                      const studentChoice =
                        q.type === 'mcq'
                          ? typeof ans?.selectedOption === 'number' && ans.selectedOption >= 0
                            ? `${'ABCD'[ans.selectedOption] ?? ''}`
                            : 'Chưa chọn'
                          : q.type === 'short_answer'
                            ? ans?.textAnswer || 'Bỏ trống'
                            : ans?.textAnswer || '';
                      const correctChoice =
                        q.type === 'mcq' && q.correctOption !== undefined
                          ? `${'ABCD'[q.correctOption]}`
                          : q.correctAnswer || '';
                      setChatDrawerState({
                        open: true,
                        initialTab: 'ai',
                        context: {
                          examId: selectedExam.id,
                          examTitle: selectedExam.title,
                          subject: selectedExam.subject || 'Vật lí',
                          questionIndex: q.index,
                          questionSnippet: q.prompt.slice(0, 140),
                          questionContext: [
                            `Câu ${q.index}: ${q.prompt}`,
                            optionsText,
                            studentChoice ? `Học sinh trả lời: ${studentChoice}` : '',
                            correctChoice ? `Đáp án đúng: ${correctChoice}` : '',
                            q.explanation ? `Gợi ý gốc: ${q.explanation}` : '',
                          ]
                            .filter(Boolean)
                            .join('\n'),
                        },
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold text-[#B45309] cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>Hỏi Trợ lý AI câu này</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const pickSafeUrl = (urls?: string[]) =>
                        urls?.find(
                          (u) =>
                            typeof u === 'string' &&
                            u.trim().length > 0 &&
                            u.trim().length <= 1500 &&
                            (/^https?:\/\/\S+$/i.test(u.trim()) ||
                              /^\/assets\/\S+$/i.test(u.trim()))
                        )?.trim();

                      const formatStudentAnswer = (): string => {
                        if (q.type === 'mcq') {
                          if (typeof ans?.selectedOption === 'number' && ans.selectedOption >= 0) {
                            const letter = 'ABCD'[ans.selectedOption] ?? String(ans.selectedOption + 1);
                            const optText = q.options?.[ans.selectedOption]?.trim() || '';
                            return optText ? `${letter}. ${optText}` : letter;
                          }
                          return 'Chưa chọn';
                        }
                        if (q.type === 'true_false') {
                          const stmts = q.statements || [];
                          if (stmts.length === 0) return 'Chưa chọn';
                          return stmts
                            .map((st, si) => {
                              const label = 'abcdefgh'[si] || String(si + 1);
                              const v = ans?.statementAnswers?.[si];
                              return `${label}) ${v === true ? 'Đúng' : v === false ? 'Sai' : '—'}`;
                            })
                            .join(' · ');
                        }
                        if (q.type === 'short_answer') {
                          return ans?.textAnswer?.trim() || 'Bỏ trống';
                        }
                        const essayText = ans?.textAnswer?.trim() || '';
                        const hasPhoto = Boolean(
                          ans?.imageDataUrl || (ans?.imageUrls && ans.imageUrls.length > 0)
                        );
                        if (essayText) return essayText.slice(0, 950);
                        if (hasPhoto) return '[HS đã tải ảnh bài làm tự luận]';
                        return 'Bỏ trống';
                      };

                      const formatCorrectAnswer = (): string => {
                        if (q.type === 'mcq' && typeof q.correctOption === 'number' && q.correctOption >= 0) {
                          const letter = 'ABCD'[q.correctOption] ?? String(q.correctOption + 1);
                          const optText = q.options?.[q.correctOption]?.trim() || '';
                          return optText ? `${letter}. ${optText}` : letter;
                        }
                        if (q.type === 'true_false') {
                          const stmts = q.statements || [];
                          if (stmts.length === 0) return '';
                          return stmts
                            .map((st, si) => {
                              const label = 'abcdefgh'[si] || String(si + 1);
                              return `${label}) ${st.isTrue ? 'Đúng' : 'Sai'}`;
                            })
                            .join(' · ');
                        }
                        return (q.correctAnswer || '').trim().slice(0, 950);
                      };

                      const safeQuestionImg = pickSafeUrl(q.imageUrls);
                      const safeWorkImg =
                        pickSafeUrl(ans?.imageUrls) ||
                        (q.type === 'essay'
                          ? pickSafeUrl(submittedResult.submissionImageUrls)
                          : undefined);

                      setChatDrawerState({
                        open: true,
                        initialTab: 'teacher',
                        context: {
                          examId: selectedExam.id,
                          examTitle: selectedExam.title,
                          subject: selectedExam.subject || 'Vật lí',
                          submissionId: submittedResult.id,
                          questionId: q.id,
                          questionIndex: q.index,
                          questionSnippet: q.prompt.slice(0, 140),
                          questionPrompt: q.prompt.slice(0, 2000),
                          questionImageUrl: safeQuestionImg,
                          studentAnswer: formatStudentAnswer().slice(0, 1000),
                          correctAnswer: formatCorrectAnswer().slice(0, 1000) || undefined,
                          workImageUrl: safeWorkImg,
                        },
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF2FF] hover:bg-indigo-100 border border-indigo-200 text-[11px] font-bold text-[#4338CA] cursor-pointer transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#4F46E5]" />
                    <span>Hỏi GV câu này</span>
                  </button>
                </div>
              </div>
            );
          };

          const hasEssaysInExam = selectedExam.questions.some((q) => q.type === 'essay');
          const hasPendingEssays =
            submittedResult.status === 'pending_essay' ||
            resultStats.pendingEssayCount > 0;
          const submittedEntryForXp = buildStudentJournalEntry(
            submittedResult,
            selectedExam,
            studentReview ?? undefined,
            rewardState.doubleXpSubmissionIds.includes(submittedResult.id) ? 2 : undefined
          );
          const submittedEntryXp = calculateEntryXp(submittedEntryForXp, {
            submission: submittedResult,
            priorBestScore10: getPriorBestScoreForExam(
              journalEntries,
              selectedExam.id,
              submittedResult.id
            ),
            doubleXpApplied: rewardState.doubleXpSubmissionIds.includes(submittedResult.id),
          });

          return (
            <div className="space-y-6">
              {(forcedReason || submittedResult.violationCount > MAX_ALLOWED_EXITS) && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-[#92400E]">
                  <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#D97706]" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">
                      {submittedResult.violationCount > MAX_ALLOWED_EXITS
                        ? 'Bài thi đã được hệ thống thu tự động'
                        : 'Hệ thống đã tự động thu bài khi hết giờ'}
                    </div>
                    <p className="text-xs leading-relaxed">
                      {forcedReason ||
                        `Bạn đã thoát khỏi màn hình thi ${submittedResult.violationCount} lần (giới hạn ${MAX_ALLOWED_EXITS} lần), hệ thống đã lưu toàn bộ phần bạn đã làm.`}
                    </p>
                  </div>
                </div>
              )}

              {instantSaveNotice && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <div className="space-y-0.5">
                      <div className="font-bold text-emerald-950">{instantSaveNotice}</div>
                      {backgroundEssayGrading && (
                        <p className="text-emerald-800 flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 shrink-0" />
                          <span>
                            AI đang chấm bài tự luận ở chế độ nền... Bạn có thể xem ngay điểm trắc nghiệm bên dưới.
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {postSubmitPinBanner && loadedRoster && selectedRosterEntry && !selectedRosterEntry.pinHash && (
                <div className="p-4 rounded-2xl bg-[#EEF2FF] border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-[#1E1B4B] flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-[#5B21B6]" />
                      <span>Đặt Mã PIN 4 số ngay để bảo vệ &amp; xem lại bài làm này</span>
                    </div>
                    <p className="text-[#475569]">
                      Bài làm của bạn được thu tự động nên chưa có Mã PIN. Nhập 4 chữ số để tra cứu kết quả sau này.
                    </p>
                    {firstTimePinError && (
                      <p className="text-[#B91C1C] font-semibold">{firstTimePinError}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={firstTimePinInput}
                      onChange={(e) => {
                        setFirstTimePinInput(normalizeFourDigitPin(e.target.value));
                        if (firstTimePinError) setFirstTimePinError(null);
                      }}
                      placeholder="VD: 1234"
                      className="w-28 px-3 py-2 rounded-xl border border-indigo-200 bg-white font-mono text-sm tracking-widest text-center text-[#1E1B4B] tabular-nums focus:outline-none focus:border-[#4F46E5]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const cleanPin = normalizeFourDigitPin(firstTimePinInput);
                        if (!isValidFourDigitPin(cleanPin)) {
                          setFirstTimePinError('Vui lòng nhập đủ 4 chữ số.');
                          return;
                        }
                        try {
                          const res = await saveFirstTimeStudentPinInRoster({
                            joinCode: loadedRoster.joinCode,
                            entryId: selectedRosterEntry.id,
                            studentCode: selectedRosterEntry.studentCode,
                            studentName: selectedRosterEntry.fullName,
                            pin: cleanPin,
                          });
                          if (res.roster) setLoadedRoster(res.roster);
                          if (res.entry) setSelectedRosterEntry(res.entry);
                          setPostSubmitPinBanner(false);
                          setPostSubmitPinSavedMsg('Đã lưu Mã PIN 4 số vào hồ sơ lớp của bạn.');
                        } catch (err) {
                          setFirstTimePinError(extractFriendlyFirestoreError(err));
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-bold hover:opacity-95 whitespace-nowrap cursor-pointer"
                    >
                      Lưu mã PIN
                    </button>
                  </div>
                </div>
              )}

              {postSubmitPinSavedMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{postSubmitPinSavedMsg}</span>
                </div>
              )}

              {!isGuestMode && !backgroundEssayGrading && (essayAutoError || hasPendingEssays) && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-[#92400E]">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F59E0B]" />
                    <div className="space-y-0.5">
                      <div className="font-bold text-[#1E1B4B]">
                        Trạng thái tự luận: Chờ AI chấm
                      </div>
                      <p>
                        {essayAutoError ||
                          'Bài làm tự luận đã được lưu an toàn trên hệ thống. Giáo viên có thể chấm hàng loạt hoặc bạn bấm nút bên phải để AI chấm ngay.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={retryingEssayAi}
                    onClick={() => void handleRetryAutoGradeEssays()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white font-bold hover:opacity-95 disabled:opacity-60 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {retryingEssayAi ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-100" />
                        <span>AI đang chấm tự luận...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-amber-100" />
                        <span>AI tự chấm tự luận ngay</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Result Score Hero Card — Sky / Lavender / Violet-Indigo Outer Cover Theme */}
              <div className="bg-gradient-to-br from-[#D8F3FF] via-[#E8EAFF] to-[#EAE0FF] border border-indigo-200/80 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-[0_12px_32px_rgba(79,70,229,0.08)]">
                <div className="space-y-2">
                  {isPracticeMode ? (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-100 border border-emerald-400 text-xs font-extrabold uppercase text-emerald-950">
                      <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>{PRACTICE_MODE_BANNER_TEXT}</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#5B21B6]">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Đã hoàn thành &amp; lưu kết quả trên thiết bị</span>
                    </div>
                  )}
                  {equippedNameFrame ? (
                    effectiveTheme === 'tet' ? (
                      <TetNameFrameBanner
                        frame={equippedNameFrame}
                        name={maskStudentDisplayName(
                          submittedResult.studentName || 'Học sinh tự luyện',
                          privacySettings.maskIdentityOnScreen
                        )}
                        subtext={equippedNameFrame.shortTag}
                        avatarConfig={rewardState.avatarConfig}
                        initialsFallback={studentInitials}
                        level={studentProgression.currentRank.level}
                        size="lg"
                      />
                    ) : (
                      <div
                        className={`inline-flex items-center gap-2.5 px-4 py-1.5 rounded-2xl ${equippedNameFrame.containerClass}`}
                      >
                        <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B]">
                          {maskStudentDisplayName(
                            submittedResult.studentName || 'Học sinh tự luyện',
                            privacySettings.maskIdentityOnScreen
                          )}
                        </h1>
                        <span className={`text-xs font-extrabold ${equippedNameFrame.pillTextClass}`}>
                          · {equippedNameFrame.shortTag}
                        </span>
                      </div>
                    )
                  ) : (
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
                      {maskStudentDisplayName(
                        submittedResult.studentName || 'Học sinh tự luyện',
                        privacySettings.maskIdentityOnScreen
                      )}
                    </h1>
                  )}
                  <p className="text-sm text-[#4338CA] tabular-nums">
                    {submittedResult.studentCode
                      ? `Mã HS: ${maskStudentCode(
                          submittedResult.studentCode,
                          privacySettings.maskIdentityOnScreen
                        )} · `
                      : ''}
                    {submittedResult.className ? `Lớp ${submittedResult.className} · ` : ''}
                    {submittedResult.examTitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        void resetAndStartExam(selectedExam, {
                          practiceMode: isPracticeMode,
                          enterFs: false,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer shadow-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isPracticeMode ? 'Luyện tập lại đề này' : 'Thi lại đề này'}</span>
                    </button>
                    {wrongEntries.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setResultTab('retry_wrong')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer shadow-xs"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Luyện lại câu sai ({wrongEntries.length})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPhase('setup')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-[#4338CA] hover:bg-[#F5F7FF] cursor-pointer"
                    >
                      <span>Chọn đề khác</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const wrongSummary = wrongEntries
                          .slice(0, 8)
                          .map((w) => `Câu ${w.q.index}: ${w.q.prompt.slice(0, 220)}`)
                          .join('\n');
                        setChatDrawerState({
                          open: true,
                          initialTab: 'teacher',
                          context: {
                            examId: selectedExam.id,
                            examTitle: selectedExam.title,
                            subject: selectedExam.subject || 'Vật lí',
                            wrongQuestionsSummary: wrongSummary,
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-300 text-xs font-bold text-[#4F46E5] hover:bg-indigo-50 cursor-pointer shadow-2xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Nhắn cô/thầy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const wrongSummary = wrongEntries
                          .slice(0, 8)
                          .map((w) => `Câu ${w.q.index}: ${w.q.prompt.slice(0, 220)}`)
                          .join('\n');
                        setChatDrawerState({
                          open: true,
                          initialTab: 'ai',
                          context: {
                            examId: selectedExam.id,
                            examTitle: selectedExam.title,
                            subject: selectedExam.subject || 'Vật lí',
                            wrongQuestionsSummary: wrongSummary,
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-xs font-extrabold text-[#B45309] hover:bg-amber-100 cursor-pointer shadow-2xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>Hỏi Trợ lý AI ngay</span>
                    </button>
                  </div>
                </div>

                <div className="text-left lg:text-right shrink-0 space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
                    {isPracticeMode
                      ? 'Điểm luyện tập (không lưu sổ điểm)'
                      : hasPendingEssays
                        ? 'Điểm tạm tính'
                        : hasEssaysInExam
                          ? 'Điểm tổng hợp'
                          : 'Điểm chính thức'}
                  </div>
                  <div className="text-4xl font-extrabold text-[#4F46E5] tabular-nums">
                    {formatScore(resultStats.totalScore)}/
                    {formatScore(resultStats.maxScore)}
                  </div>
                  <div className="text-xs text-[#475569] tabular-nums">
                    Quy đổi thang 10:{' '}
                    <strong className="text-[#1E1B4B]">{resultStats.score10.toFixed(2)}/10</strong>
                  </div>
                  <div className="flex flex-wrap lg:justify-end items-center gap-2 pt-1">
                    {isPracticeMode ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums ${
                          (practiceAwardOutcome?.xpAwarded || 0) > 0
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white/85 border-indigo-200 text-[#4338CA]'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {practiceAwardOutcome
                            ? practiceAwardOutcome.xpAwarded > 0
                              ? `+${practiceAwardOutcome.xpAwarded} XP luyện tập (${practiceAwardOutcome.practiceXpToday}/${practiceAwardOutcome.dailyCap} hôm nay · giữ Streak)`
                              : practiceAwardOutcome.calc.blockedReason === 'daily_cap'
                                ? `Đã đạt trần ${practiceAwardOutcome.dailyCap} XP luyện tập hôm nay`
                                : practiceAwardOutcome.calc.blockedReason === 'too_fast'
                                  ? 'Nộp quá nhanh — chưa cộng XP luyện tập'
                                  : 'Cần ≥ 4,0đ & có câu đúng để nhận XP luyện tập'
                            : 'Không ghi vào điểm kiểm tra chính thức'}
                        </span>
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums ${
                          submittedEntryXp.xp > 0
                            ? 'bg-amber-50 border-amber-200 text-[#B45309]'
                            : 'bg-white/85 border-indigo-200 text-[#4338CA]'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {submittedEntryXp.xp > 0
                            ? `+${submittedEntryXp.xp} XP${
                                submittedEntryXp.isDoubleXp ? ' (×2 XP)' : ''
                              }${submittedEntryXp.isRedoReduced ? ' · Làm lại 20%' : ''}`
                            : resultStats.score10 < 5.0
                              ? 'Cần ≥ 5,0đ để nhận XP'
                              : 'Đã lưu lượt làm thử'}
                        </span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setStudentPage('progress')}
                      className="text-xs font-bold text-[#6D28D9] hover:underline cursor-pointer"
                    >
                      Xem tiến độ &amp; danh hiệu
                    </button>
                  </div>
                </div>
              </div>

              {/* Post-exam Feedback & Note to Teacher (hidden in Guest & Practice modes to prevent fake submission refs) */}
              {!isGuestMode && !isPracticeMode && (
                <ExamFeedbackCard
                  teacherId={selectedExam.teacherId || activeChatTeacherId}
                  studentId={activeChatStudentId}
                  studentName={submittedResult.studentName || studentName.trim() || 'Học sinh'}
                  studentCode={submittedResult.studentCode || resolvedStudentCode}
                  className={submittedResult.className || className || 'Tự do'}
                  classJoinCode={loadedRoster?.joinCode || activeClassObj?.joinCode}
                  examId={selectedExam.id}
                  examTitle={selectedExam.title}
                  submissionId={submittedResult.id}
                  score10={resultStats.score10}
                  onOpenChatTeacher={() =>
                    setChatDrawerState({
                      open: true,
                      initialTab: 'teacher',
                      context: {
                        examId: selectedExam.id,
                        examTitle: selectedExam.title,
                        subject: selectedExam.subject || 'Vật lí',
                      },
                    })
                  }
                />
              )}

              {/* Practice Mastery Progress Banner (>80% target) */}
              {isPracticeMode && (() => {
                const conqueredSet = new Set(conqueredRetryIds);
                const recoveredPoints = wrongEntries.reduce((sum, entry) => {
                  if (!conqueredSet.has(entry.q.id)) return sum;
                  return sum + Math.max(0, entry.q.maxScore - (entry.ans?.score || 0));
                }, 0);
                const effectiveTotal = Math.min(
                  resultStats.maxScore,
                  resultStats.totalScore + recoveredPoints
                );
                const masteryPct =
                  resultStats.maxScore > 0
                    ? Math.round((effectiveTotal / resultStats.maxScore) * 100)
                    : 0;
                const masteryAchieved = masteryPct > 80;
                const remainingWrong = Math.max(
                  0,
                  wrongEntries.length - conqueredRetryIds.length
                );

                return (
                  <section
                    aria-label="Tiến độ Chế độ Luyện tập chinh phục"
                    className={`rounded-2xl border p-5 space-y-3 ${
                      masteryAchieved
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-white border-indigo-200 text-[#1E1B4B]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
                          Chế độ Luyện tập chinh phục · Mục tiêu &gt; 80%
                        </div>
                        <div className="text-base sm:text-lg font-extrabold tabular-nums">
                          {masteryAchieved
                            ? `Chúc mừng! Bạn đã chinh phục ${masteryPct}% bài luyện tập`
                            : `Hiện đạt ${masteryPct}% — Cần vượt mốc 80% để hoàn tất chinh phục`}
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {masteryAchieved
                            ? 'Bạn đã nắm chắc kiến thức trọng tâm của đề này. Có thể làm lại câu sai còn lại hoặc chuyển sang đề mới.'
                            : `Còn ${remainingWrong} câu chưa trọn vẹn. Xem giải thích chi tiết từng câu sai bên dưới hoặc bấm «Luyện lại các câu sai» để nâng tỷ lệ lên trên 80%.`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {wrongEntries.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setResultTab('retry_wrong')}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer shadow-xs"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>
                              Luyện lại các câu sai ({remainingWrong || wrongEntries.length})
                            </span>
                          </button>
                        )}
                        {wrongEntries.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setResultTab('wrong_review')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-[#4338CA] hover:bg-[#F5F7FF] cursor-pointer"
                          >
                            <span>Xem giải thích câu sai</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold tabular-nums text-[#475569]">
                        <span>Mức chinh phục hiện tại: {masteryPct}%</span>
                        <span>Ngưỡng đạt: &gt; 80%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-indigo-100 overflow-hidden relative">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            masteryAchieved
                              ? 'bg-emerald-600'
                              : 'bg-gradient-to-r from-[#FF8A00] to-[#6D28D9]'
                          }`}
                          style={{ width: `${Math.max(4, Math.min(100, masteryPct))}%` }}
                        />
                      </div>
                    </div>
                  </section>
                );
              })()}

              {/* 6-Metric Result Summary Table */}
              <section
                aria-label="Bảng kết quả làm bài"
                className="bg-white border border-indigo-100 rounded-2xl p-4 sm:p-5 shadow-[0_6px_20px_rgba(79,70,229,0.04)] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-[#1E1B4B]">
                    Bảng tổng hợp kết quả bài làm
                  </h2>
                  <span className="text-xs font-medium text-[#475569] tabular-nums">
                    Tổng số {resultStats.totalQuestions} câu hỏi
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#EEF2FF] border border-indigo-200">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#4338CA]">
                      Điểm số
                    </div>
                    <div className="text-xl font-extrabold text-[#1E1B4B] mt-1 tabular-nums">
                      {resultStats.score10.toFixed(2)}/10
                    </div>
                    <div className="text-[11px] text-[#475569] tabular-nums">
                      ({formatScore(resultStats.totalScore)}/{formatScore(resultStats.maxScore)} đ)
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Số câu đúng
                    </div>
                    <div className="text-xl font-extrabold text-emerald-800 mt-1 tabular-nums">
                      {resultStats.correctCount} câu
                    </div>
                    <div className="text-[11px] text-emerald-700">Đạt điểm tối đa</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
                      Số câu sai
                    </div>
                    <div className="text-xl font-extrabold text-[#991B1B] mt-1 tabular-nums">
                      {resultStats.wrongCount + resultStats.partialCount} câu
                    </div>
                    <div className="text-[11px] text-[#991B1B] tabular-nums">
                      {resultStats.partialCount > 0
                        ? `Gồm ${resultStats.partialCount} câu đúng 1 phần`
                        : 'Cần xem lại lời giải'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                      Chưa trả lời
                    </div>
                    <div className="text-xl font-extrabold text-[#9A3412] mt-1 tabular-nums">
                      {resultStats.unansweredCount} câu
                    </div>
                    <div className="text-[11px] text-[#9A3412]">
                      {resultStats.unansweredCount > 0 ? 'Có thể luyện bổ sung' : 'Không bỏ sót câu nào'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F5F7FF] border border-indigo-100">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B21B6]">
                      Thời gian làm bài
                    </div>
                    <div className="text-xl font-extrabold text-[#1E1B4B] mt-1 font-mono tabular-nums">
                      {formatDurationMMSS(resultStats.durationSeconds)}
                    </div>
                    <div className="text-[11px] text-[#475569] tabular-nums">
                      Quy định: {selectedExam.durationMinutes} phút
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F5F7FF] border border-indigo-100">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B21B6]">
                      Tỷ lệ hoàn thành
                    </div>
                    <div className="text-xl font-extrabold text-[#4F46E5] mt-1 tabular-nums">
                      {resultStats.completionRate}%
                    </div>
                    <div className="text-[11px] text-[#475569] tabular-nums">
                      Đã làm {resultStats.answeredCount}/{resultStats.totalQuestions} câu
                    </div>
                  </div>
                </div>
              </section>

              {/* Positive, Supportive, Non-comparative Feedback + Mini Personal Progress Sparkline */}
              <section
                className={`rounded-2xl border p-5 space-y-4 ${
                  supportiveBanner.tone === 'celebrate'
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                    : supportiveBanner.tone === 'steady'
                      ? 'bg-[#EEF2FF]/80 border-indigo-200 text-[#1E1B4B]'
                      : 'bg-amber-50/75 border-amber-200 text-[#1E1B4B]'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
                      <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                      <span>Động viên &amp; Nhịp độ cá nhân</span>
                    </div>
                    <h2 className="text-lg font-extrabold text-[#1E1B4B]">
                      {supportiveBanner.headline}
                    </h2>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#334155]">
                      {supportiveBanner.message}
                    </p>
                    <p className="text-xs font-medium text-[#4338CA]">
                      Gợi ý nhẹ nhàng: {supportiveBanner.pacingTip}
                    </p>
                  </div>

                  {recentChartEntries.length > 0 && (
                    <div className="bg-white/95 border border-indigo-100 rounded-xl p-3.5 min-w-[250px] shrink-0 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#1E1B4B] inline-flex items-center gap-1.5">
                          <TrendingUp className="w-3.5 h-3.5 text-[#4F46E5]" />
                          <span>Tiến bộ qua {recentChartEntries.length} lần làm</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setStudentPage('progress')}
                          className="font-bold text-[#6D28D9] hover:underline cursor-pointer"
                        >
                          Chi tiết
                        </button>
                      </div>
                      <div className="flex items-end gap-1.5 h-14 pt-2">
                        {recentChartEntries.map((entry, idx) => {
                          const hPct = Math.max(12, Math.round((Math.min(10, Math.max(0, entry.score10)) / 10) * 100));
                          const isCurrent = entry.submissionId === submittedResult.id;
                          return (
                            <div
                              key={entry.submissionId}
                              className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                              title={`Lần ${idx + 1}: ${entry.score10.toFixed(2)}/10`}
                            >
                              <span className="text-[9px] font-bold text-[#4338CA] tabular-nums leading-none">
                                {entry.score10.toFixed(1)}
                              </span>
                              <div
                                className={`w-full rounded-t-md ${
                                  isCurrent
                                    ? 'bg-gradient-to-t from-[#FF8A00] to-[#F59E0B]'
                                    : 'bg-indigo-300'
                                }`}
                                style={{ height: `${hPct}%` }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Topic & Cognitive Level Breakdown + Study Recommendations */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-7 bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_6px_20px_rgba(79,70,229,0.04)]">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#1E1B4B]">
                      Phân tích theo Chuyên đề &amp; Mức độ đánh giá
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Xác định chính xác phần kiến thức đã vững và nội dung cần củng cố thêm.
                    </p>
                  </div>

                  {/* Topic Breakdown */}
                  <div className="space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#5B21B6]">
                      Theo chuyên đề ({topicBreakdown.length})
                    </div>
                    <div className="space-y-2.5">
                      {topicBreakdown.map((t) => {
                        const barCls =
                          t.status === 'strong'
                            ? 'bg-emerald-500'
                            : t.status === 'developing'
                              ? 'bg-amber-500'
                              : 'bg-[#DC2626]';
                        const badgeCls =
                          t.status === 'strong'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : t.status === 'developing'
                              ? 'bg-amber-50 border-amber-200 text-[#9A3412]'
                              : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]';
                        const statusText =
                          t.status === 'strong'
                            ? 'Vững vàng'
                            : t.status === 'developing'
                              ? 'Đang tiến bộ'
                              : 'Cần củng cố';
                        return (
                          <div key={t.topic} className="p-3 rounded-xl bg-[#FAFBFD] border border-indigo-100 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#1E1B4B]">
                                {t.topic} ({t.correctCount}/{t.questionCount} câu)
                              </span>
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${badgeCls}`}>
                                  {statusText}
                                </span>
                                <span className="font-mono font-bold text-[#4338CA] tabular-nums">
                                  {formatScore(t.earned)}/{formatScore(t.max)}đ ({t.pct}%)
                                </span>
                              </div>
                            </div>
                            <div className="h-2 rounded-full bg-indigo-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barCls}`}
                                style={{ width: `${Math.max(t.pct, 4)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cognitive Level Breakdown */}
                  <div className="space-y-2.5 pt-2 border-t border-indigo-100">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#5B21B6]">
                      Theo mức độ đánh giá
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {cognitiveBreakdown.map((c) => (
                        <div
                          key={c.level}
                          className="p-3 rounded-xl bg-[#F5F7FF] border border-indigo-100 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#1E1B4B]">{c.label}</div>
                            <div className="text-[11px] text-[#475569] tabular-nums">
                              Đúng {c.correctCount}/{c.questionCount} câu
                            </div>
                          </div>
                          <div className="text-right tabular-nums">
                            <div className="font-extrabold text-[#4F46E5]">{c.pct}%</div>
                            <div className="text-[11px] text-[#475569]">
                              {formatScore(c.earned)}/{formatScore(c.max)}đ
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Study Content Recommendations based on Real Results */}
                <section className="lg:col-span-5 bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_6px_20px_rgba(79,70,229,0.04)]">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                      <Lightbulb className="w-4 h-4 text-[#F59E0B]" />
                      <span>Đề xuất nội dung ôn tập</span>
                    </div>
                    <h2 className="text-lg font-extrabold text-[#1E1B4B] mt-0.5">
                      Lộ trình củng cố theo kết quả bài làm
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {studyRecommendations.map((rec) => (
                      <div
                        key={rec.id}
                        className={`p-3.5 rounded-xl border space-y-2 ${
                          rec.priority === 'high'
                            ? 'bg-amber-50/75 border-amber-200'
                            : rec.priority === 'medium'
                              ? 'bg-[#F5F7FF] border-indigo-200'
                              : 'bg-emerald-50/75 border-emerald-200'
                        }`}
                      >
                        <div className="text-xs font-extrabold text-[#1E1B4B]">
                          {rec.title}
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {rec.description}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            if (rec.actionType === 'retry_wrong') {
                              setResultTab('retry_wrong');
                            } else if (rec.actionType === 'ai_practice') {
                              setResultTab('ai_practice');
                              if (
                                wrongEntries.length > 0 &&
                                !practiceData &&
                                !practiceLoading &&
                                !practiceError
                              ) {
                                void fetchRemedialPractice(
                                  selectedExam,
                                  submittedResult.answers
                                );
                              }
                            } else if (rec.actionType === 'theory') {
                              setStudentPage('theory');
                            } else {
                              void resetAndStartExam(selectedExam, {
                                practiceMode: isPracticeMode,
                                enterFs: false,
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-indigo-200 text-[11px] font-bold text-[#4338CA] hover:bg-indigo-50 cursor-pointer"
                        >
                          <span>{rec.actionLabel}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Post-exam Student Analysis & AI Feedback Card */}
              {(() => {
                const typeStats = (
                  [
                    { key: 'mcq', label: 'Trắc nghiệm' },
                    { key: 'true_false', label: 'Đúng / Sai' },
                    { key: 'short_answer', label: 'Trả lời ngắn / Điền khuyết' },
                    { key: 'essay', label: 'Tự luận' },
                  ] as const
                )
                  .map((item) => {
                    const list = selectedExam.questions
                      .map((q, i) => ({ q, a: submittedResult.answers[i] }))
                      .filter((pair) => pair.q.type === item.key);
                    if (list.length === 0) return null;
                    const earned = list.reduce((s, p) => s + (p.a?.score || 0), 0);
                    const max = list.reduce((s, p) => s + p.q.maxScore, 0);
                    return {
                      ...item,
                      count: list.length,
                      earned: Number(earned.toFixed(2)),
                      max: Number(max.toFixed(2)),
                    };
                  })
                  .filter(Boolean) as Array<{
                  key: string;
                  label: string;
                  count: number;
                  earned: number;
                  max: number;
                }>;

                return (
                  <section className="bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_6px_20px_rgba(79,70,229,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                        <h2 className="text-xl font-extrabold text-[#1E1B4B]">
                          Điểm từng dạng câu &amp; Nhận xét từ trợ lý học tập
                        </h2>
                      </div>
                    </div>

                    {/* Instant section-by-section score breakdown */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {typeStats.map((st) => (
                        <div
                          key={st.key}
                          className="p-3 rounded-xl bg-[#F5F7FF] border border-indigo-100"
                        >
                          <div className="text-[11px] font-semibold text-[#5B21B6]">
                            {st.label} ({st.count} câu)
                          </div>
                          <div className="text-lg font-extrabold text-[#1E1B4B] mt-0.5 tabular-nums">
                            {formatScore(st.earned)}/{formatScore(st.max)} đ
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* AI Personalized Commentary */}
                    {reviewLoading ? (
                      <div className="p-4 rounded-xl bg-[#EEF2FF] border border-indigo-200 flex items-center gap-3 text-xs text-[#4F46E5]">
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Đang tổng hợp nhận xét tích cực và gợi ý ôn tập cho bạn...</span>
                      </div>
                    ) : reviewError ? (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-[#92400E]">
                        <span>{reviewError}</span>
                        <button
                          type="button"
                          onClick={() =>
                            fetchStudentReview(
                              selectedExam,
                              submittedResult.answers,
                              submittedResult.totalScore,
                              submittedResult.maxScore,
                              submittedResult.durationSeconds,
                              submittedResult.id
                            )
                          }
                          className="px-3 py-1 rounded-lg bg-white border border-amber-300 font-semibold text-[#92400E] hover:bg-amber-100 cursor-pointer"
                        >
                          Tải lại nhận xét
                        </button>
                      </div>
                    ) : studentReview ? (
                      <div className="space-y-3 text-xs sm:text-sm">
                        <div className="p-3.5 rounded-xl bg-[#F5F7FF] border border-indigo-100 text-[#1E1B4B] leading-relaxed">
                          <MathText text={studentReview.overallComment} className="leading-relaxed" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
                            <div className="font-bold uppercase tracking-wider text-emerald-700">
                              Điểm làm tốt
                            </div>
                            <MathText text={studentReview.strengths} className="leading-relaxed" />
                          </div>

                          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[#92400E] space-y-1">
                            <div className="font-bold uppercase tracking-wider text-[#B45309]">
                              Nội dung nên củng cố
                            </div>
                            <MathText text={studentReview.weaknesses} className="leading-relaxed" />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-[#F5F7FF] border border-indigo-100 text-[#334155] space-y-1">
                            <div className="font-bold text-[#1E1B4B]">Gợi ý phân bổ thời gian</div>
                            <MathText text={studentReview.pacingNote} className="leading-relaxed" />
                          </div>

                          <div className="p-3 rounded-xl bg-[#EEF2FF] border border-indigo-200 text-[#1E1B4B] space-y-1">
                            <div className="font-bold text-[#4F46E5]">Bước ôn tập tiếp theo</div>
                            <MathText text={studentReview.studyPlan} className="leading-relaxed" />
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </section>
                );
              })()}

              {/* Navigation Tabs for Post-Exam Review, Interactive Retry Wrong, & AI Practice */}
              <div className="flex flex-wrap items-center gap-2 border-b border-indigo-100 pb-3">
                {wrongEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setResultTab('retry_wrong')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                      resultTab === 'retry_wrong'
                        ? 'bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white'
                        : 'bg-white border border-amber-200 text-[#B45309] hover:bg-amber-50'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Luyện lại câu sai ({wrongEntries.length})</span>
                  </button>
                )}

                {wrongEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setResultTab('wrong_review')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                      resultTab === 'wrong_review'
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-white border border-indigo-100 text-[#991B1B] hover:bg-[#FEF2F2]'
                    }`}
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Xem &amp; đối chiếu câu sai ({wrongEntries.length})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setResultTab('ai_practice');
                    if (
                      wrongEntries.length > 0 &&
                      !practiceData &&
                      !practiceLoading &&
                      !practiceError
                    ) {
                      void fetchRemedialPractice(selectedExam, submittedResult.answers);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    resultTab === 'ai_practice'
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white'
                      : 'bg-white border border-indigo-100 text-[#4F46E5] hover:bg-[#F5F7FF]'
                  }`}
                >
                  {practiceLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-amber-200" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                  )}
                  <span>
                    Luyện câu tương tự AI
                    {practiceData?.practiceQuestions.length
                      ? ` (${practiceData.practiceQuestions.length})`
                      : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setResultTab('all')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    resultTab === 'all'
                      ? 'bg-[#1E1B4B] text-white'
                      : 'bg-white border border-indigo-100 text-[#334155] hover:bg-[#F5F7FF]'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Tất cả câu trong đề ({allEntries.length})</span>
                </button>
              </div>

              {/* Tab Content */}
              {resultTab === 'retry_wrong' ? (
                <RetryWrongQuestionsPanel
                  exam={selectedExam}
                  wrongItems={wrongEntries.map((w) => ({
                    q: w.q,
                    prevAnswer: w.ans,
                  }))}
                  onConqueredIdsChange={setConqueredRetryIds}
                  onRetakeExam={() =>
                    void resetAndStartExam(selectedExam, {
                      practiceMode: isPracticeMode,
                      enterFs: false,
                    })
                  }
                  onOpenAiPractice={() => {
                    setResultTab('ai_practice');
                    if (
                      wrongEntries.length > 0 &&
                      !practiceData &&
                      !practiceLoading &&
                      !practiceError
                    ) {
                      void fetchRemedialPractice(selectedExam, submittedResult.answers);
                    }
                  }}
                />
              ) : resultTab === 'ai_practice' ? (
                <RemedialPracticePanel
                  practiceData={practiceData}
                  loading={practiceLoading}
                  error={practiceError}
                  wrongCount={wrongEntries.length}
                  onRegenerate={() =>
                    fetchRemedialPractice(selectedExam, submittedResult.answers)
                  }
                />
              ) : (
                <div className="space-y-4">
                  {resultTab === 'wrong_review' && wrongEntries.length > 0 && (
                    <div className="bg-gradient-to-r from-[#D8F3FF]/60 via-[#E8EAFF]/75 to-[#FEF3C7]/60 border border-indigo-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-[#1E1B4B]">
                          Bạn có {wrongEntries.length} câu chưa đạt điểm tối đa hoặc chưa trả lời
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          Đối chiếu câu trả lời của bạn với đáp án chuẩn và lời giải chi tiết bên dưới, rồi bấm "Luyện lại câu sai" để tự tay làm lại ngay.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setResultTab('retry_wrong')}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-xs font-bold hover:opacity-95 cursor-pointer shadow-xs"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Luyện lại câu sai ngay</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setResultTab('ai_practice')}
                          className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-[#4F46E5] hover:bg-[#F5F7FF] cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                          <span>Luyện câu tương tự AI</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {visibleEntries.map(renderQuestionReviewCard)}
                </div>
              )}
            </div>
          );
        })()}
          </>
        )}
      </main>
      </div>

      <MysteryBoxModal
        pendingBox={activeMysteryBox}
        pendingCount={rewardState.pendingBoxes.length}
        onOpenBox={handleOpenMysteryBox}
        onEquipFrame={(frameId) => handleEquipFrame(frameId)}
        onOpenRewardBag={() => {
          setActiveMysteryBox(null);
          setStudentPage('progress');
        }}
        onClose={() => {
          setActiveMysteryBox(null);
        }}
      />

      <StudentAvatarBuilderModal
        isOpen={isAvatarBuilderOpen}
        onClose={() => setIsAvatarBuilderOpen(false)}
        studentName={maskedStudentName}
        level={studentProgression.currentRank.level}
        rankTitle={studentProgression.currentRank.title}
        initialConfig={rewardState.avatarConfig}
        equippedFrameId={rewardState.equippedFrameId ?? null}
        unlockedFrameIds={rewardState.unlockedFrameIds}
        onSave={handleSaveAvatarConfig}
      />

      {chatDrawerState.open && (
        <StudentChatDrawerModal
          mode="modal"
          initialTab={chatDrawerState.initialTab}
          teacherId={chatDrawerState.context?.examId ? selectedExam?.teacherId || activeChatTeacherId : activeChatTeacherId}
          studentId={activeChatStudentId}
          studentUid={user?.uid}
          studentName={studentName.trim() || user?.displayName || 'Học sinh'}
          studentCode={resolvedStudentCode}
          className={className || loadedRoster?.className || 'Tự do'}
          classJoinCode={loadedRoster?.joinCode || activeClassObj?.joinCode}
          context={chatDrawerState.context}
          onClose={() => setChatDrawerState((prev) => ({ ...prev, open: false }))}
        />
      )}

      {zoomImgUrl && (
        <div
          onClick={() => setZoomImgUrl(null)}
          className="fixed inset-0 z-50 bg-[#1E1B4B]/85 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img
            src={zoomImgUrl}
            alt="Hình câu hỏi phóng to"
            className="max-w-full max-h-[90vh] rounded-xl bg-white object-contain"
          />
        </div>
      )}
    </div>
  );
}
