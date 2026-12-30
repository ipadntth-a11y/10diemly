export type QuestionType = 'mcq' | 'true_false' | 'short_answer' | 'essay';

export type CognitiveLevel =
  | 'nhan_biet'
  | 'thong_hieu'
  | 'van_dung'
  | 'van_dung_cao'
  | 'chua_xac_dinh';

export type BankQuestionFormat =
  | 'mcq'
  | 'true_false'
  | 'short_answer'
  | 'fill_blank'
  | 'essay';

export interface TrueFalseStatement {
  text: string;
  isTrue: boolean;
}

export interface ExamDeliveryConfig {
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  activeQuestionCount?: number;
  examLocked?: boolean;
  maxAttempts?: number;
  deadlineAt?: string;
}

export interface ExamQuestion {
  id: string;
  index: number;
  type: QuestionType;
  prompt: string;
  maxScore: number;
  imageUrls?: string[];
  options?: string[];
  correctOption?: number;
  statements?: TrueFalseStatement[];
  correctAnswer?: string;
  explanation: string;
  explanationImageUrls?: string[];
  topic?: string;
  skillTag?: string;
  cognitiveLevel?: CognitiveLevel;
  questionFormat?: BankQuestionFormat;
  deliveryConfig?: ExamDeliveryConfig;
}

export interface QuestionBankAuditIssue {
  category: 'duplicate' | 'missing_data' | 'formula' | 'score_mismatch' | 'answer_unconfirmed';
  severity: 'error' | 'warning';
  questionIndices: number[];
  message: string;
}

export interface QuestionBankAuditReport {
  status: 'passed' | 'needs_review';
  declaredTotalScore: number | null;
  computedTotalScore: number;
  hasScoreMismatch: boolean;
  duplicateCount: number;
  missingDataCount: number;
  formulaWarningCount: number;
  needsReviewCount: number;
  issues: QuestionBankAuditIssue[];
}

export interface Classroom {
  id: string;
  teacherId: string;
  name: string;
  subject: string;
  grade: string;
  academicYear: string;
  joinCode: string;
  studentCount: number;
  weeklyXpTarget?: number;
  attendanceBonusScore?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentRecord {
  id: string;
  classId: string;
  teacherId: string;
  fullName: string;
  studentCode: string;
  parentPhone: string;
  parentName: string;
  email?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Exam {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  grade?: string;
  topic?: string;
  category?: string;
  examCode: string;
  durationMinutes: number;
  isPublished: boolean;
  isPinned?: boolean;
  questionCount: number;
  questions: ExamQuestion[];
  assignedClassIds?: string[];
  assignedClassNames?: string[];
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  activeQuestionCount?: number;
  examLocked?: boolean;
  maxAttempts?: number;
  deadlineAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EssayCriterionResult {
  criterion: string;
  score: number;
  maxScore: number;
  met: boolean;
}

export interface StudentAnswer {
  questionId: string;
  type: QuestionType;
  selectedOption?: number | null;
  statementAnswers?: (boolean | null)[];
  textAnswer?: string;
  imageDataUrl?: string;
  imageUrls?: string[];
  recognizedText?: string;
  timeSpentSeconds: number;
  score: number;
  maxScore: number;
  isCorrect: boolean;
  aiFeedback?: string;
  aiBreakdown?: EssayCriterionResult[];
}

export interface Submission {
  id: string;
  examId: string;
  examTitle: string;
  teacherId: string;
  studentUid: string;
  studentCode?: string;
  classJoinCode?: string;
  studentName: string;
  className: string;
  durationSeconds: number;
  violationCount: number;
  status: 'graded' | 'pending_essay';
  totalScore: number;
  maxScore: number;
  teacherComment: string;
  aiAnalysis: string;
  parentPhone: string;
  answers: StudentAnswer[];
  submissionImageUrls?: string[];
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface ParentMessage {
  id: string;
  teacherId: string;
  submissionId: string;
  studentName: string;
  className: string;
  examTitle: string;
  parentPhone: string;
  content: string;
  status: 'draft' | 'sent';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'teacher' | 'student';
  seeded: boolean;
  boundClassJoinCode?: string;
  boundClassId?: string;
  boundClassName?: string;
  boundTeacherId?: string;
  boundStudentName?: string;
  boundStudentCode?: string;
  boundRosterEntryId?: string;
  gamificationJson?: string;
  awardedLabIds?: string[];
  avatarConfig?: {
    skin: string;
    hair: string;
    outfit: string;
    eyes: string;
    accessory: string;
    frameId?: string | null;
  };
  xpProfile?: XpProfile;
  competencyTrack?: StudentCompetencyTrack;
  aiGeminiKey?: string;
  aiGroqKey?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentCodeIndex {
  id: string;
  teacherId: string;
  classId: string;
  className: string;
  studentCode: string;
  studentName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassRosterEntry {
  id: string;
  fullName: string;
  studentCode: string;
  email?: string;
  linkedEmail?: string;
  linkedUid?: string;
  pinHash?: string;
  pinUpdatedAt?: string;
  pinResetRequestedAt?: string;
  activeDates?: string[];
  weeklyKey?: string;
  weeklyBonusXp?: number;
  totalBonusXp?: number;
  totalXpSnapshot?: number;
  weeklyXpSnapshot?: number;
  levelSnapshot?: number;
  streakSnapshot?: number;
  lastActiveDate?: string;
  equippedFrameId?: string;
  avatarConfig?: {
    skin: string;
    hair: string;
    outfit: string;
    eyes: string;
    accessory: string;
    frameId?: string | null;
  };
  unlockedFrameIds?: string[];
  unlockedBadgeIds?: string[];
  doubleXpCards?: number;
  voucherSummaries?: Array<{ code: string; title: string }>;
  pinnedTitleLabel?: string;
  pinnedTitleTier?: 'bronze' | 'silver' | 'gold';
  pinnedCertBadgeLabel?: string;
  pinnedCertBadgeTier?: 'bronze' | 'silver' | 'gold';
  pinnedCertBadgeEmoji?: string;
  awardedTheoryIds?: string[];
  awardedChapterIds?: string[];
  awardedLabIds?: string[];
  solvedLabIds?: string[];
  practiceXpTotal?: number;
  practiceXpWeekKey?: string;
  practiceXpThisWeek?: number;
  claimedQuestXpTotal?: number;
  claimedQuestWeekKey?: string;
  claimedQuestXpThisWeek?: number;
  videoXpTotal?: number;
  videoXpWeekKey?: string;
  videoXpThisWeek?: number;
  awardedVideoIds?: string[];
  doubleXpSubmissionIds?: string[];
  xpResetEpoch?: number;
}

export interface ClassRoster {
  id: string;
  teacherId: string;
  classId: string;
  className: string;
  subject: string;
  joinCode: string;
  weeklyXpTarget?: number;
  attendanceBonusScore?: number;
  studentEntries: ClassRosterEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TeacherNavTab =
  | 'overview'
  | 'classes'
  | 'insights'
  | 'homework_check'
  | 'oral_ai_check'
  | 'exams'
  | 'workbook_assign'
  | 'reference_bank'
  | 'theory_review'
  | 'lab_sim'
  | 'physics_life'
  | 'messages'
  | 'student_feedback'
  | 'themes';

export type ExamDifficultyRating = 'easy' | 'medium' | 'hard' | 'very_hard';

export interface ExamFeedback {
  id: string;
  teacherId: string;
  studentId: string;
  studentName: string;
  studentCode?: string;
  className: string;
  classJoinCode?: string;
  examId: string;
  examTitle: string;
  submissionId?: string;
  score: number;
  rating: number;
  difficulty: ExamDifficultyRating;
  message: string;
  readByTeacher: boolean;
  createdAt?: unknown;
}

export interface DirectChatMessage {
  id: string;
  threadId: string;
  teacherId: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  studentCode?: string;
  className: string;
  classJoinCode?: string;
  senderRole: 'student' | 'teacher';
  senderName: string;
  content: string;
  examId?: string;
  examTitle?: string;
  submissionId?: string;
  questionId?: string;
  questionIndex?: number;
  questionSnippet?: string;
  questionPrompt?: string;
  questionImageUrl?: string;
  studentAnswer?: string;
  correctAnswer?: string;
  workImageUrl?: string;
  askReason?: string;
  readByTeacher: boolean;
  readByStudent: boolean;
  createdAt?: unknown;
}

export type ReferenceDifficulty = 'nhan_biet' | 'thong_hieu' | 'van_dung';

export interface ReferenceQuestionItem {
  id: string;
  type: QuestionType;
  topicTag: string;
  difficulty: ReferenceDifficulty;
  prompt: string;
  options?: string[];
  correctOption?: number;
  statements?: TrueFalseStatement[];
  correctAnswer?: string;
  explanation: string;
}

export interface ReferenceMaterial {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  topic: string;
  grade: string;
  sourceFileName: string;
  knowledgeSummary: string;
  items: ReferenceQuestionItem[];
  itemCount: number;
  isActiveForAi: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type EffortLevel = 'serious' | 'watch' | 'perfunctory';

export interface StudentReviewSummary {
  overallComment: string;
  strengths: string;
  weaknesses: string;
  pacingNote: string;
  studyPlan: string;
}

export interface StudentAttemptTypeStat {
  type: QuestionType;
  label: string;
  count: number;
  earned: number;
  max: number;
}

export interface StudentJournalEntry {
  submissionId: string;
  examId: string;
  examCode: string;
  examTitle: string;
  subject: string;
  teacherId: string;
  studentUid: string;
  studentName: string;
  className: string;
  studentCode?: string;
  totalScore: number;
  maxScore: number;
  score10: number;
  durationSeconds: number;
  violationCount: number;
  status: 'graded' | 'pending_essay';
  teacherComment: string;
  effortLevel: EffortLevel;
  effortRiskScore: number;
  effortReasons: string[];
  typeStats: StudentAttemptTypeStat[];
  statsSummary?: {
    totalQuestions: number;
    correctCount: number;
    partialCount: number;
    wrongCount: number;
    unansweredCount: number;
    completionRate: number;
  };
  aiReview?: StudentReviewSummary;
  xpMultiplier?: number;
  submittedAtIso: string;
}

export interface StudentJournal {
  id: string;
  teacherId: string;
  studentKey: string;
  studentName: string;
  className: string;
  studentCode?: string;
  entries: StudentJournalEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type HomeworkStatus = 'submitted' | 'missing' | 'incomplete';

export interface HomeworkSession {
  id: string;
  teacherId: string;
  classId: string;
  className: string;
  title: string;
  dateLabel: string;
  statuses: Record<string, HomeworkStatus>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HandwrittenCheck {
  id: string;
  teacherId: string;
  classId?: string;
  className?: string;
  studentId?: string;
  studentName: string;
  studentCode?: string;
  promptText?: string;
  score: number;
  maxScore: number;
  recognizedText: string;
  strengths?: string;
  mistakes?: string;
  teacherComment: string;
  breakdown: EssayCriterionResult[];
  submissionImageUrls?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type LabSourceKind = 'phet' | 'html_url' | 'html_file' | 'threejs_builtin';

export interface LabWorksheetQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'short_answer';
  prompt: string;
  options?: string[];
  correctOption?: number;
  statements?: TrueFalseStatement[];
  correctAnswer?: string;
  explanation: string;
}

export interface VirtualLabDoc {
  id: string;
  teacherId: string;
  grade: '10' | '11' | '12';
  chapterId: string;
  lessonId: string;
  overrideTargetId?: string;
  title: string;
  shortTitle?: string;
  sourceKind: LabSourceKind;
  embedUrl?: string;
  htmlContent?: string;
  builtinSimId?: string;
  formula: string;
  description: string;
  xpReward: number;
  isPublished: boolean;
  questions: LabWorksheetQuestion[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppThemeMode = 'default' | 'christmas' | 'tet' | 'exam';
export type AppThemeSelection = 'auto' | AppThemeMode;

export interface AppThemeSettings {
  id: string;
  teacherId: string;
  themeSelection: AppThemeSelection;
  particlesEnabled: boolean;
  examTargetDate?: string;
  examLabel?: string;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PhysicsLifeVideoSourceKind = 'youtube' | 'direct_url' | 'uploaded_file';

export type VideoQuizQuestionType = 'mcq' | 'true_false' | 'number_fill' | 'text_fill';

export interface VideoQuizTrueFalseItem {
  id: string;
  text: string;
  isTrue: boolean;
}

export interface VideoQuizStudentResponse {
  selectedOption?: number;
  boolAnswer?: boolean;
  tfAnswers?: Record<string, boolean>;
  textAnswer?: string;
}

export interface VideoQuizQuestion {
  id: string;
  type: VideoQuizQuestionType;
  timestampSec: number;
  evidenceQuote?: string;
  question: string;
  options: string[];
  answerIndex: number;
  correctBool?: boolean;
  tfItems?: VideoQuizTrueFalseItem[];
  correctNumber?: number;
  unit?: string;
  tolerance?: number;
  acceptedAnswers?: string[];
  questionType?: string;
  explanation: string;
}

export interface PhysicsLifeVideo {
  id: string;
  teacherId: string;
  grade: '10' | '11' | '12';
  title: string;
  topic?: string;
  description?: string;
  sourceKind: PhysicsLifeVideoSourceKind;
  videoUrl: string;
  durationSec?: number;
  xpReward: number;
  isPublished: boolean;
  questions: VideoQuizQuestion[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type WorkbookQuestionType = 'TN' | 'DS' | 'TLN';
export type WorkbookAnswerSource = 'underline' | 'explicit' | 'csv' | 'manual' | 'none';

export interface QuestionXpConfig {
  baseXp: number;
  retryMultiplier: number;
  remediationBonusXp: number;
  maxXpPerQuestion: number;
  awardOnPartialDs?: boolean;
}

export interface WorkbookQuestionExplanation {
  formulaOrRule: string;
  shortExplanation: string;
  commonTrap: string;
}

export interface WorkbookQuestion {
  id: string;
  originId?: string;
  grade: string;
  semester: string;
  chapter: string;
  lesson: string;
  type: WorkbookQuestionType;
  page: number;
  topic: string;
  prompt: string;
  imageUrl?: string;
  image?: string;
  images?: string[];
  options?: string[];
  subQuestions?: { id: 'a' | 'b' | 'c' | 'd'; text: string }[];
  answerKey: string | boolean[];
  answerSource?: WorkbookAnswerSource;
  answerVerified?: boolean;
  answerDraft?: string;
  tolerance?: number;
  unit?: string;
  explanation?: string;
  explanationDetail?: WorkbookQuestionExplanation;
  points: number;
  xpConfig?: Partial<QuestionXpConfig>;
  isNoteBlock?: boolean;
}

export interface WorkbookBook {
  id: string;
  teacherId: string;
  title: string;
  grade: string;
  semester: string;
  chapter: string;
  sourceFileName?: string;
  pdfUrl?: string;
  totalPages?: number;
  questions: WorkbookQuestion[];
  questionCount: number;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type WorkbookAssignmentMode = 'practice' | 'assessment';

export interface WorkbookAssignmentPolicy {
  allowRetry: boolean;
  showHints: boolean;
  maxAttempts: number | null;
  scoreWeight?: 'xp_only' | 'graded';
  durationMinutes?: number;
  requireWorkImageForTLN?: boolean;
}

export interface WorkbookModeHistoryEntry {
  questionId: string;
  assignId?: string;
  earnedPoints: number;
  maxPoints: number;
  isCorrect: boolean;
  isPartial?: boolean;
  needsTeacherReview?: boolean;
  updatedAtIso: string;
}

export type WorkbookGapAlertFlag =
  | 'high_gap'
  | 'low_both'
  | 'consistent_high'
  | 'none'
  | 'insufficient_data';

export interface WorkbookAnswerRecord {
  questionId: string;
  type: WorkbookQuestionType;
  mode?: WorkbookAssignmentMode;
  selectedOption?: string;
  tfAnswers?: (boolean | null)[];
  textAnswer?: string;
  scratchpad?: string;
  imageUrl?: string;
  isCorrect: boolean;
  isPartial?: boolean;
  earnedPoints: number;
  maxPoints: number;
  /** Informational XP payout for this grading event; strictly decoupled from competency & roadmap logic. */
  xpEarned?: number;
  needsTeacherReview?: boolean;
  assignId?: string;
  updatedAtIso: string;
}

export interface StudentWorkbookDoc {
  id: string;
  studentId: string;
  teacherId?: string;
  bookId: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  answers: Record<string, WorkbookAnswerRecord>;
  answersByMode?: {
    practice: Record<string, WorkbookAnswerRecord>;
    assessment: Record<string, WorkbookAnswerRecord>;
  };
  historyByMode?: {
    practice: WorkbookModeHistoryEntry[];
    assessment: WorkbookModeHistoryEntry[];
  };
  practiceScorePct?: number;
  assessmentScorePct?: number;
  practiceAnsweredCount?: number;
  assessmentAnsweredCount?: number;
  submittedAssignIds: string[];
  inProgressAssignIds: string[];
  totalAnswered: number;
  totalCorrect: number;
  totalEarnedPoints: number;
  totalPossiblePoints: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkbookAssignment {
  id: string;
  assignmentId?: string;
  teacherId: string;
  bookId: string;
  title: string;
  grade: string;
  chapter: string;
  mode?: WorkbookAssignmentMode;
  policy?: WorkbookAssignmentPolicy;
  classId?: string;
  className?: string;
  classJoinCode?: string;
  targetClasses?: string[];
  targetClassNames?: string[];
  targetClassJoinCodes?: string[];
  fromPage?: number;
  toPage?: number;
  lessons?: string[];
  questionTypes?: WorkbookQuestionType[];
  fromCode?: string;
  toCode?: string;
  questionIds: string[];
  dueAt?: string;
  deadlineAtIso?: string;
  note?: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkbookQuestionOutcomeSummary {
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
  needsTeacherReview?: boolean;
  updatedAtIso: string;
}

export type WorkbookConductLevel = 'good' | 'slow_weak' | 'poor_conduct';

export interface WorkbookProgressSummary {
  id: string;
  teacherId: string;
  bookId: string;
  assignmentId?: string;
  studentUid: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  submittedAssignIds: string[];
  inProgressAssignIds: string[];
  questionOutcomes: Record<string, WorkbookQuestionOutcomeSummary>;
  questionOutcomesByMode?: {
    practice: Record<string, WorkbookQuestionOutcomeSummary>;
    assessment: Record<string, WorkbookQuestionOutcomeSummary>;
  };
  practiceScorePct?: number;
  assessmentScorePct?: number;
  practiceAnsweredCount?: number;
  assessmentAnsweredCount?: number;
  totalAnswered: number;
  totalCorrect: number;
  totalEarnedPoints: number;
  totalPossiblePoints: number;
  unansweredQuestionIds?: string[];
  wrongQuestionIds?: string[];
  conductLevel?: WorkbookConductLevel;
  conductReasons?: string[];
  awayCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkbookDeepLinkParams {
  book?: string;
  fromPage?: number;
  toPage?: number;
  assignId?: string;
  lesson?: string;
  partId?: string;
}

export type WorkbookPdfPartAttemptMode = 'unlimited' | 'once';
export type WorkbookPdfSubmissionStatus = 'draft' | 'submitted';

export interface WorkbookAttemptRecord {
  attemptNumber: number;
  correctCount: number;
  totalQuestions: number;
  accuracyRate: number;
  submittedAtIso: string;
  awayCount?: number;
  status?: WorkbookPdfSubmissionStatus;
}

export type WorkbookInteractivePinType = 'circle_abcd' | 'box_tf' | 'work_photo';

export interface WorkbookInteractivePin {
  pinId: string;
  questionCode: string;
  page: number;
  type: WorkbookInteractivePinType;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  points?: number;
  xpConfig?: Partial<QuestionXpConfig>;
  answerKey?: string | boolean[];
  answerSource?: WorkbookAnswerSource;
  answerVerified?: boolean;
  answerDraft?: string;
  unit?: string;
  explanation?: string;
  explanationDetail?: WorkbookQuestionExplanation;
}

export interface WorkbookInteractivePdfMeta {
  fileName?: string;
  pdfUrl?: string;
  pdfDataUrl?: string;
  totalPages: number;
  pageAspectRatio?: number;
}

export interface WorkbookPublishedSnapshot {
  revision: number;
  publishedAtIso: string;
  assignId?: string;
  title?: string;
  questionCount?: number;
  pinCount?: number;
}

export interface WorkbookInteractivePackageJson {
  schemaVersion: 1;
  partId: string;
  assignId?: string;
  revision?: number;
  title: string;
  grade?: string;
  semester?: string;
  chapter?: string;
  dueAt?: string;
  sourceFileType?: 'pdf' | 'docx';
  questionImagesMap?: Record<string, string>;
  extractedQuestions?: WorkbookQuestion[];
  explanations?: Record<string, WorkbookQuestionExplanation>;
  pdfMeta: WorkbookInteractivePdfMeta;
  pins: WorkbookInteractivePin[];
  answerKey: Record<string, string | boolean[]>;
  mode: WorkbookAssignmentMode;
  attemptMode: WorkbookPdfPartAttemptMode;
  updatedAtIso?: string;
}

export interface WorkbookPdfPart {
  partId: string;
  teacherId: string;
  bookId?: string;
  assignId?: string;
  revision?: number;
  publishedSnapshot?: WorkbookPublishedSnapshot;
  grade: string;
  semester: string;
  chapter: string;
  title: string;
  pdfUrl: string;
  totalPages: number;
  mode: WorkbookAssignmentMode;
  attemptMode: WorkbookPdfPartAttemptMode;
  sourceFileType?: 'pdf' | 'docx';
  questionImagesMap?: Record<string, string>;
  extractedQuestions?: WorkbookQuestion[];
  linkedQuestionIds?: string[];
  pins?: WorkbookInteractivePin[];
  answerKey?: Record<string, string | boolean[]>;
  pdfMeta?: WorkbookInteractivePdfMeta;
  classId?: string;
  className?: string;
  classJoinCode?: string;
  targetClasses?: string[];
  targetClassNames?: string[];
  targetClassJoinCodes?: string[];
  dueAt?: string;
  deadlineAtIso?: string;
  note?: string;
  knowledgeSummary?: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkbookPdfSubmission {
  partId: string;
  teacherId: string;
  studentId: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  partTitle?: string;
  assignmentId?: string;
  partRevision?: number;
  mode: WorkbookAssignmentMode;
  attemptMode: WorkbookPdfPartAttemptMode;
  status: WorkbookPdfSubmissionStatus;
  score?: number;
  possiblePoints?: number;
  accuracyPct?: number;
  correctCount?: number;
  answeredCount?: number;
  totalQuestions?: number;
  unansweredQuestionIds?: string[];
  wrongQuestionIds?: string[];
  conductLevel?: WorkbookConductLevel;
  conductReasons?: string[];
  awayCount?: number;
  answers?: Record<string, WorkbookAnswerRecord>;
  textNote?: string;
  workImageUrls?: string[];
  teacherScore?: number;
  teacherFeedback?: string;
  submittedAtIso?: string;
  attempts?: WorkbookAttemptRecord[];
  attemptCount?: number;
  firstAttemptAccuracyPct?: number;
  latestAttemptAccuracyPct?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkbookPdfProgressSummary {
  id: string;
  partId: string;
  teacherId: string;
  studentUid: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  partTitle?: string;
  assignmentId?: string;
  mode: WorkbookAssignmentMode;
  attemptMode: WorkbookPdfPartAttemptMode;
  status: WorkbookPdfSubmissionStatus;
  score?: number;
  possiblePoints?: number;
  accuracyPct?: number;
  correctCount?: number;
  answeredCount?: number;
  totalQuestions?: number;
  unansweredQuestionIds?: string[];
  wrongQuestionIds?: string[];
  conductLevel?: WorkbookConductLevel;
  conductReasons?: string[];
  awayCount?: number;
  workImageCount?: number;
  workImageUrls?: string[];
  textNote?: string;
  teacherScore?: number;
  teacherFeedback?: string;
  submittedAtIso?: string;
  attempts?: WorkbookAttemptRecord[];
  attemptCount?: number;
  firstAttemptAccuracyPct?: number;
  latestAttemptAccuracyPct?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// =========================================================================
// SECTION 7: MANDATORY DIAGNOSTIC GATE & SEQUENTIAL COMPETENCY TRACKS
// =========================================================================

export type GradeKey = '10' | '11' | '12';
export type GradeTrackId = 'VL10_2026_2027' | 'VL11_2026_2027' | 'VL12_2026_2027';
export type DiagnosticStatus = 'locked' | 'in_progress' | 'completed';
export type CompetencyFlag =
  | 'diagnostic_pending'
  | 'xp_high_rank_low'
  | 'behind_track'
  | 'low_mastery'
  | 'poor_conduct';

export interface CurriculumNode {
  nodeId: string;
  order: number;
  title: string;
  chapter: string;
  lessonRange: string;
  pageRange?: string;
  questionTagIds: string[];
  unlockThresholdPct: number;
}

export interface CurriculumTrack {
  trackId: GradeTrackId;
  grade: GradeKey;
  academicYear: string;
  title: string;
  diagnosticExamId: string;
  diagnosticDurationMinutes: number;
  diagnosticMaxAwayCount?: number;
  expectedNodeOrder: number;
  unlockThresholdPct: number;
  nodes: CurriculumNode[];
  teacherId?: string;
  isPublished?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface XpProfile {
  totalXp: number;
  xpTier: number;
  xpTierTitle?: string;
  streakDays: number;
}

export interface StudentCompetencyTrack {
  trackId: GradeTrackId;
  diagnosticStatus: DiagnosticStatus;
  diagnosticCompletedAt: string | null;
  diagnosticAwayCount?: number;
  diagnosticAutoSubmitted?: boolean;
  diagnosticScoreByNode: Record<string, number>;
  currentNodeId: string;
  unlockedNodeIds: string[];
  masteredNodeIds: string[];
  provisionalNodeIds: string[];
  remediationQueue: string[];
  flags: CompetencyFlag[];
  checkpointScoresByNode?: Record<string, number>;
  miniCheckScoresByNode?: Record<string, number>;
}

export interface DiagnosticQuestionItem {
  id: string;
  nodeId: string;
  type: WorkbookQuestionType;
  prompt: string;
  options?: string[];
  subQuestions?: { label: string; statement: string }[];
  answerKey: string;
  tolerance?: number;
  explain: string;
  points: number;
  isVariantFor?: string;
}

export interface CompetencySnapshotDoc {
  id: string;
  teacherId: string;
  studentUid: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  grade: GradeKey;
  xpProfile: XpProfile;
  competencyTrack: StudentCompetencyTrack;
  updatedAtIso: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
