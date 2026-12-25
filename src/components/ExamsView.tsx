import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BarChart3,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  Folder,
  Image as ImageIcon,
  KeyRound,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Square,
  Star,
  Target,
  Trash2,
  TrendingUp,
  Unlock,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../firebase';
import { PHYSICS_12_QUESTIONS } from '../data/seedData';
import {
  createExam,
  deleteExam,
  deleteSubmission,
  deleteSubmissionsBulk,
  extractFriendlyFirestoreError,
  isSubmissionOutOfSyncWithExam,
  normalizeExamCode,
  recordTeacherOfflineSubmission,
  regradeExamSubmissions,
  subscribeTeacherClassRosters,
  toggleExamPin,
  toggleExamPublish,
  updateExam,
  updateTeacherOfflineSubmissionScore,
} from '../services/firestoreService';
import {
  batchAnalyzeSubmissionsWithAi,
  batchRegradeSubmissionsWithAi,
  type BatchAiProgress,
  type BatchAiResult,
} from '../services/batchGradingService';
import {
  autoTagExamSkillsWithAi,
  generateExamWithAi,
  generateExplanationsWithAi,
  parseWordExamWithAi,
} from '../services/geminiService';
import { selectRelevantReferenceContext } from '../services/referenceBankService';
import type {
  BankQuestionFormat,
  ClassRoster,
  Classroom,
  CognitiveLevel,
  EffortLevel,
  Exam,
  ExamQuestion,
  ParentMessage,
  QuestionType,
  ReferenceMaterial,
  StudentRecord,
  Submission,
} from '../types';
import {
  canonicalRosterBaseline,
  canonicalStudentIdentityKey,
  doesSubmissionMatchStudentInClass,
  findRosterForClassroom,
  getSubmissionScore10,
  resolveClassForSubmission,
} from '../utils/classStats';
import { rankStudentCodePriority } from '../utils/googleStudentMatch';
import { summarizeCohortEffort } from '../utils/effortAnalysis';
import {
  parseDocxExam,
  type DocxParseResult,
  type ParsedDocxQuestion,
} from '../utils/docxParser';
import { analyzeCohortWeakKnowledge } from '../utils/examScoring';
import { downloadCsvRows, downloadExcelWorkbook } from '../utils/exportReports';
import {
  parseExamJsonText,
  referenceItemToExamQuestion,
} from '../utils/jsonExamImporter';
import {
  inferSkillTagFromText,
  PHYSICS_SKILL_TAG_PRESETS,
} from '../utils/longitudinalAnalytics';
import { PHYSICS_TOPIC_PRESETS } from '../utils/physicsTopics';
import {
  auditParsedQuestions,
  buildQuestionBankJson,
  COGNITIVE_LEVEL_LABEL,
  QUESTION_FORMAT_LABEL,
} from '../utils/questionBankAudit';
import {
  examMatchesGradeFilter,
  formatGradeLabel,
  GRADE_LEVEL_OPTIONS,
  inferExamGrade,
  normalizeGradeKey,
  resolveAssignedClassLabels,
  type GradeKey,
} from '../utils/examAssignment';
import { formatExamDeadlineVi } from '../utils/examMode';
import {
  extractExamCategory,
  getExamTimestampMs,
  stripVietnameseTones,
} from '../utils/examListHelpers';
import { compareStudentsByCode, formatDurationMMSS, formatScore } from '../utils/formatters';
import { compressExamPhoto } from '../utils/imageUtils';
import {
  getOfflineCheckNote,
  isOfflineCheckedSubmission,
  isOfflineNoScoreSubmission,
  isOfflineScoredSubmission,
} from '../utils/offlineCompletion';
import { ClassStatsSection } from './ClassStatsSection';
import { ExamEditorModal } from './ExamEditorModal';
import { GradeClassAssignmentField } from './GradeClassAssignmentField';
import { containsLatexFormula, MathText } from './MathText';
import { PhotoEssayGraderModal } from './PhotoEssayGraderModal';

interface ExamsViewProps {
  teacherId: string;
  classes?: Classroom[];
  exams: Exam[];
  submissions: Submission[];
  parentMessages?: ParentMessage[];
  referenceMaterials?: ReferenceMaterial[];
  selectedExamId: string | null;
  onSelectExam: (examId: string | null) => void;
  onSelectSubmission: (submissionId: string) => void;
  openCreateModalSignal?: number;
  onOpenAiKeySettings?: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function ExamsView({
  teacherId,
  classes = [],
  exams,
  submissions,
  parentMessages = [],
  referenceMaterials = [],
  selectedExamId,
  onSelectExam,
  onSelectSubmission,
  openCreateModalSignal = 0,
  onOpenAiKeySettings,
}: ExamsViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [searchSub, setSearchSub] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [effortFilter, setEffortFilter] = useState<'all' | EffortLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_essay' | 'graded'>('all');
  const [inspectedQuestionId, setInspectedQuestionId] = useState<string | null>(null);
  const [examDetailTab, setExamDetailTab] = useState<
    'submissions' | 'classes' | 'knowledge' | 'integrity'
  >('submissions');
  const [showPhotoGrader, setShowPhotoGrader] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);

  // Exam list filters, view mode, pin & accordion state
  const [examGradeFilter, setExamGradeFilter] = useState<'all' | GradeKey | 'unclassified'>('all');
  const [examListClassFilter, setExamListClassFilter] = useState<string>('all');
  const [examSearchQuery, setExamSearchQuery] = useState('');
  const [examStatusFilter, setExamStatusFilter] = useState<'all' | 'open' | 'locked'>('all');
  const [examCategoryFilter, setExamCategoryFilter] = useState<string>('all');
  const [examSortBy, setExamSortBy] = useState<'newest' | 'submissions' | 'avg_desc' | 'title_asc'>('newest');
  const [examViewMode, setExamViewMode] = useState<'table' | 'card'>('card');
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());
  const [pinnedOverrideMap, setPinnedOverrideMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(`exams_pinned_${teacherId}`);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [confirmDeleteExamId, setConfirmDeleteExamId] = useState<string | null>(null);
  const [deletingExamId, setDeletingExamId] = useState<string | null>(null);

  // Quick Edit Exam Code & Class Assignment Modal
  const [assigningExam, setAssigningExam] = useState<Exam | null>(null);
  const [assignExamCode, setAssignExamCode] = useState('');
  const [assignGradeKey, setAssignGradeKey] = useState<GradeKey | ''>('');
  const [assignClassIds, setAssignClassIds] = useState<string[]>([]);
  const [assignExamLocked, setAssignExamLocked] = useState(false);
  const [assignMaxAttempts, setAssignMaxAttempts] = useState('');
  const [assignDeadlineAt, setAssignDeadlineAt] = useState('');
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);

  // Create Exam Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createMode, setCreateMode] = useState<'word' | 'json' | 'bank' | 'ai' | 'template'>('word');
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('Vật lí');
  const [newGradeKey, setNewGradeKey] = useState<GradeKey | ''>('12');
  const [newTopic, setNewTopic] = useState('');
  const [newExamCode, setNewExamCode] = useState('');
  const [newDuration, setNewDuration] = useState(45);
  const [newAssignedClassIds, setNewAssignedClassIds] = useState<string[]>([]);
  const [newShuffleQuestions, setNewShuffleQuestions] = useState(false);
  const [newShuffleOptions, setNewShuffleOptions] = useState(false);
  const [newLimitQuestionsEnabled, setNewLimitQuestionsEnabled] = useState(false);
  const [newActiveQuestionCount, setNewActiveQuestionCount] = useState(20);
  const [aiTopic, setAiTopic] = useState('Nhiệt học và Khí lí tưởng — Vật lí 12');
  const [aiMcqCount, setAiMcqCount] = useState(4);
  const [aiTfCount, setAiTfCount] = useState(1);
  const [aiShortCount, setAiShortCount] = useState(1);
  const [aiEssayCount, setAiEssayCount] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [previewQuestions, setPreviewQuestions] = useState<ExamQuestion[] | null>(null);

  // JSON Exam Import state
  const [jsonText, setJsonText] = useState('');
  const [jsonFileName, setJsonFileName] = useState('');
  const [jsonQuestions, setJsonQuestions] = useState<ParsedDocxQuestion[]>([]);
  const [jsonWarnings, setJsonWarnings] = useState<string[]>([]);

  // Question Bank Exam Builder state
  const [bankSearch, setBankSearch] = useState('');
  const [bankTypeFilter, setBankTypeFilter] = useState<'all' | QuestionType>('all');
  const [bankSelectedQuestions, setBankSelectedQuestions] = useState<ExamQuestion[]>([]);
  const [bankRandomCount, setBankRandomCount] = useState(10);

  // Word (.docx) import & Question Bank digitization state
  const [wordFileName, setWordFileName] = useState('');
  const [wordGrade, setWordGrade] = useState('Lớp 12');
  const [wordResult, setWordResult] = useState<DocxParseResult | null>(null);
  const [wordQuestions, setWordQuestions] = useState<ParsedDocxQuestion[]>([]);
  const [wordFilterMode, setWordFilterMode] = useState<'all' | 'essay' | 'needs_review'>('all');
  const [strictWordFidelity, setStrictWordFidelity] = useState(true);
  const [autoGenerateWordExplanations, setAutoGenerateWordExplanations] = useState(false);
  const [wordDeclaredTotalScore, setWordDeclaredTotalScore] = useState<number | null>(null);
  const [wordAiAuditFindings, setWordAiAuditFindings] = useState<
    | {
        duplicateWarnings?: string[];
        missingDataWarnings?: string[];
        formulaWarnings?: string[];
        scoreWarnings?: string[];
      }
    | undefined
  >(undefined);
  const [generatingWordExplanations, setGeneratingWordExplanations] = useState(false);
  const [parsingWord, setParsingWord] = useState(false);
  const [refiningWordAi, setRefiningWordAi] = useState(false);

  // Submission deletion state (for pruning test runs / keeping clean analytics)
  const [selectedSubIds, setSelectedSubIds] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);
  const [deletingSubId, setDeletingSubId] = useState<string | null>(null);
  const [subActionError, setSubActionError] = useState<string | null>(null);

  // Batch AI re-grading & batch analysis state
  const [batchPanelMode, setBatchPanelMode] = useState<'none' | 'regrade' | 'analyze'>('none');
  const [batchCustomBarem, setBatchCustomBarem] = useState('');
  const [batchAlsoAnalyze, setBatchAlsoAnalyze] = useState(false);
  const [batchOverwriteComment, setBatchOverwriteComment] = useState(true);
  const [batchSyncMessages, setBatchSyncMessages] = useState(true);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<BatchAiProgress | null>(null);
  const [batchResult, setBatchResult] = useState<BatchAiResult | null>(null);
  const batchAbortRef = useRef(false);
  const [syncingExamId, setSyncingExamId] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Teacher offline checkoff rosters & modal state
  const [teacherRosters, setTeacherRosters] = useState<ClassRoster[]>([]);
  const [studentsByClass, setStudentsByClass] = useState<Record<string, StudentRecord[]>>({});
  const [showOfflineCheckoffModal, setShowOfflineCheckoffModal] = useState(false);
  const [offlineCheckFilter, setOfflineCheckFilter] = useState<'missing' | 'offline' | 'all'>('missing');
  const [offlineCheckClassId, setOfflineCheckClassId] = useState<string>('all');
  const [offlineCheckSearch, setOfflineCheckSearch] = useState('');
  const [offlineBusyKeys, setOfflineBusyKeys] = useState<Set<string>>(() => new Set());
  const [batchCheckingOffline, setBatchCheckingOffline] = useState(false);
  const [offlineCheckError, setOfflineCheckError] = useState<string | null>(null);
  const [offlineDrafts, setOfflineDrafts] = useState<
    Record<string, { score: string; note: string }>
  >({});
  const [editingOfflineSubModal, setEditingOfflineSubModal] = useState<{
    submission: Submission;
    scoreInput: string;
    noteInput: string;
    saving: boolean;
    deleting: boolean;
    error: string;
  } | null>(null);

  useEffect(() => {
    if (!teacherId) {
      setTeacherRosters([]);
      return;
    }
    return subscribeTeacherClassRosters(teacherId, setTeacherRosters);
  }, [teacherId]);

  useEffect(() => {
    let active = true;
    async function loadStudentsForClasses() {
      if (!teacherId || classes.length === 0) {
        setStudentsByClass({});
        return;
      }
      try {
        const entries = await Promise.all(
          classes.map(async (cls) => {
            try {
              const snap = await getDocs(
                query(
                  collection(db, 'classes', cls.id, 'students'),
                  where('teacherId', '==', teacherId)
                )
              );
              const list = snap.docs.map((d) => d.data() as StudentRecord);
              list.sort(compareStudentsByCode);
              return [cls.id, list] as const;
            } catch {
              return [cls.id, [] as StudentRecord[]] as const;
            }
          })
        );
        if (!active) return;
        const map: Record<string, StudentRecord[]> = {};
        for (const [cid, list] of entries) map[cid] = list;
        setStudentsByClass(map);
      } catch {
        // ignore transient fetch errors
      }
    }
    void loadStudentsForClasses();
    return () => {
      active = false;
    };
  }, [teacherId, classes]);

  useEffect(() => {
    if (openCreateModalSignal > 0) {
      setShowCreateModal(true);
      setCreateMode('word');
    }
  }, [openCreateModalSignal]);

  useEffect(() => {
    setExamDetailTab('submissions');
    setInspectedQuestionId(null);
    setClassFilter('all');
    setStatusFilter('all');
    setEffortFilter('all');
    setSearchSub('');
    setSelectedSubIds(new Set());
    setConfirmBulkDelete(false);
    setConfirmDeleteSubId(null);
    setSubActionError(null);
    setBatchPanelMode('none');
    setBatchResult(null);
    setBatchProgress(null);
    setShowOfflineCheckoffModal(false);
    setOfflineCheckClassId('all');
    setOfflineCheckSearch('');
    setOfflineCheckError(null);
    setEditingOfflineSubModal(null);
    batchAbortRef.current = true;
  }, [selectedExamId]);

  const activeExam = exams.find((e) => e.id === selectedExamId) || null;

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleCopyDirectLink = (exam: Exam) => {
    const link = `${window.location.origin}${window.location.pathname}?exam=${encodeURIComponent(exam.examCode)}`;
    navigator.clipboard.writeText(link);
    setCopiedCode(`link_${exam.id}`);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const isExamPinned = (exam: Exam): boolean => {
    if (Object.prototype.hasOwnProperty.call(pinnedOverrideMap, exam.id)) {
      return Boolean(pinnedOverrideMap[exam.id]);
    }
    return Boolean(exam.isPinned);
  };

  const handleToggleExamPin = async (exam: Exam) => {
    const nextPinned = !isExamPinned(exam);
    setPinnedOverrideMap((prev) => {
      const next = { ...prev, [exam.id]: nextPinned };
      try {
        localStorage.setItem(`exams_pinned_${teacherId}`, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    try {
      await toggleExamPin(exam.id, nextPinned);
    } catch {
      // Keep local override if offline or rules pending
    }
  };

  const handleConfirmDeleteExam = async (examId: string) => {
    setDeletingExamId(examId);
    try {
      await deleteExam(examId);
      setConfirmDeleteExamId(null);
    } finally {
      setDeletingExamId(null);
    }
  };

  const toggleAccordionGroup = (groupKey: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  };

  const examStatsMap = useMemo(() => {
    const grouped = new Map<
      string,
      { allSubs: Submission[]; pendingCount: number; scoreSum10: number; scoredCount: number }
    >();
    for (const sub of submissions) {
      let bucket = grouped.get(sub.examId);
      if (!bucket) {
        bucket = { allSubs: [], pendingCount: 0, scoreSum10: 0, scoredCount: 0 };
        grouped.set(sub.examId, bucket);
      }
      bucket.allSubs.push(sub);
      if (sub.status === 'pending_essay') bucket.pendingCount += 1;
      if (!isOfflineNoScoreSubmission(sub)) {
        bucket.scoreSum10 += getSubmissionScore10(sub);
        bucket.scoredCount += 1;
      }
    }
    const result = new Map<
      string,
      {
        allSubs: Submission[];
        subCount: number;
        pendingCount: number;
        avg10: number | null;
      }
    >();
    for (const [examId, bucket] of grouped.entries()) {
      const subCount = bucket.allSubs.length;
      result.set(examId, {
        allSubs: bucket.allSubs,
        subCount,
        pendingCount: bucket.pendingCount,
        avg10: bucket.scoredCount > 0 ? bucket.scoreSum10 / bucket.scoredCount : null,
      });
    }
    return result;
  }, [submissions]);

  const examMetaById = useMemo(() => {
    const map = new Map<
      string,
      {
        category: string;
        inferredGrade: GradeKey | null;
        assignedLabels: string[];
        searchBlob: string;
        createdMs: number;
        outOfSyncSubs: Submission[];
      }
    >();
    for (const exam of exams) {
      const category = extractExamCategory(exam);
      const inferredGrade = inferExamGrade(exam, classes);
      const assignedLabels = resolveAssignedClassLabels(exam, classes);
      const stats = examStatsMap.get(exam.id);
      const outOfSyncSubs = stats
        ? stats.allSubs.filter((s) => isSubmissionOutOfSyncWithExam(s, exam))
        : [];
      const searchBlob = stripVietnameseTones(
        `${exam.title} ${exam.examCode} ${category} ${exam.topic || ''} ${assignedLabels.join(' ')}`
      );
      map.set(exam.id, {
        category,
        inferredGrade,
        assignedLabels,
        searchBlob,
        createdMs: getExamTimestampMs(exam),
        outOfSyncSubs,
      });
    }
    return map;
  }, [exams, classes, examStatsMap]);

  const categoryFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const exam of exams) {
      const cat = examMetaById.get(exam.id)?.category || 'Khác / Tổng hợp';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
  }, [exams, examMetaById]);

  const toVietnamDatetimeLocalInput = (iso?: string | null): string => {
    if (!iso) return '';
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return '';
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(new Date(ms));
      const map: Record<string, string> = {};
      parts.forEach((p) => {
        if (p.type !== 'literal') map[p.type] = p.value;
      });
      const hh = map.hour === '24' ? '00' : map.hour;
      return `${map.year}-${map.month}-${map.day}T${hh}:${map.minute}`;
    } catch {
      return '';
    }
  };

  const openQuickAssignModal = (exam: Exam) => {
    setAssignmentError(null);
    setAssigningExam(exam);
    setAssignExamCode(exam.examCode);
    setAssignGradeKey(normalizeGradeKey(exam.grade) || inferExamGrade(exam, classes) || '');
    setAssignClassIds(Array.isArray(exam.assignedClassIds) ? [...exam.assignedClassIds] : []);
    setAssignExamLocked(Boolean(exam.examLocked));
    setAssignMaxAttempts(
      typeof exam.maxAttempts === 'number' && exam.maxAttempts >= 1
        ? String(Math.floor(exam.maxAttempts))
        : ''
    );
    setAssignDeadlineAt(toVietnamDatetimeLocalInput(exam.deadlineAt));
  };

  const handleSaveQuickAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningExam) return;
    const normalized = normalizeExamCode(assignExamCode);
    if (normalized.length < 3 || normalized.length > 30) {
      setAssignmentError(
        'Mã đề phải dài từ 3 đến 30 ký tự, chỉ gồm chữ không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).'
      );
      return;
    }

    const trimmedAttempts = assignMaxAttempts.trim();
    let maxAttemptsPatch: number | null = null;
    if (trimmedAttempts) {
      const parsed = Number(trimmedAttempts);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 99) {
        setAssignmentError('Số lượt làm Kiểm tra tối đa phải là số nguyên từ 1 đến 99.');
        return;
      }
      maxAttemptsPatch = Math.floor(parsed);
    }

    let deadlinePatch: string | null = null;
    if (assignDeadlineAt.trim()) {
      const vnIsoCandidate = assignDeadlineAt.trim().includes('+')
        ? assignDeadlineAt.trim()
        : `${assignDeadlineAt.trim()}:00+07:00`;
      const ms = Date.parse(vnIsoCandidate);
      if (!Number.isFinite(ms)) {
        setAssignmentError('Hạn nộp bài chưa đúng định dạng ngày/giờ.');
        return;
      }
      deadlinePatch = new Date(ms).toISOString();
    }

    const classMap = new Map(classes.map((c) => [c.id, c.name]));
    const cleanIds = assignClassIds.filter((id) => classMap.has(id) || id.length > 0);
    const cleanNames = cleanIds.map((id) => classMap.get(id) || id);

    setSavingAssignment(true);
    setAssignmentError(null);
    try {
      await updateExam(assigningExam.id, {
        examCode: normalized,
        grade: assignGradeKey ? `Khối ${assignGradeKey}` : '',
        assignedClassIds: cleanIds,
        assignedClassNames: cleanNames,
        examLocked: assignExamLocked,
        maxAttempts: maxAttemptsPatch,
        deadlineAt: deadlinePatch,
      });
      setAssigningExam(null);
    } catch (err) {
      setAssignmentError(extractFriendlyFirestoreError(err));
    } finally {
      setSavingAssignment(false);
    }
  };

  const handleGenerateWordExplanations = async (
    targetQuestions: ParsedDocxQuestion[],
    meta?: { title?: string; subject?: string; overwriteAll?: boolean }
  ) => {
    const overwriteAll = Boolean(meta?.overwriteAll);
    const missingCount = targetQuestions.filter((q) => !q.explanation?.trim()).length;
    if (!overwriteAll && missingCount === 0) return;

    setGeneratingWordExplanations(true);
    setCreateError(null);
    try {
      const data = await generateExplanationsWithAi({
        title: meta?.title ?? (newTitle.trim() || 'Đề kiểm tra từ file Word'),
        subject: meta?.subject ?? (newSubject.trim() || 'Tổng hợp'),
        overwriteAll,
        questions: targetQuestions.map((q) => ({
          id: q.id,
          index: q.index,
          type: q.type,
          prompt: q.prompt,
          ...(q.options ? { options: q.options } : {}),
          ...(typeof q.correctOption === 'number'
            ? { correctOption: q.correctOption }
            : {}),
          ...(q.statements ? { statements: q.statements } : {}),
          ...(q.correctAnswer ? { correctAnswer: q.correctAnswer } : {}),
          explanation: q.explanation || '',
        })),
      });
      const expMap = new Map<string, string>();
      if (Array.isArray(data.explanations)) {
        for (const item of data.explanations) {
          if (item?.id && item?.explanation) {
            expMap.set(String(item.id), String(item.explanation));
          }
        }
      }
      if (expMap.size > 0) {
        setWordQuestions((prev) =>
          prev.map((q) => {
            const generated = expMap.get(q.id);
            if (!generated) return q;
            return {
              ...q,
              explanation: generated,
              ...(q.type === 'essay' ? { needsReview: false } : {}),
            };
          })
        );
      }
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? `Đã đọc xong file Word, nhưng bước AI tạo lời giải gặp lỗi: ${err.message}`
          : 'Không thể tạo lời giải tự động bằng AI.'
      );
    } finally {
      setGeneratingWordExplanations(false);
    }
  };

  const wordAudit = auditParsedQuestions(wordQuestions, {
    declaredTotalScore: wordDeclaredTotalScore,
    extraAiFindings: wordAiAuditFindings,
  });

  const handleExportWordQuestionBankJson = () => {
    if (wordQuestions.length === 0) return;
    const payload = buildQuestionBankJson({
      title: newTitle.trim() || wordResult?.title || 'Ngân hàng câu hỏi từ file Word',
      subject: newSubject.trim() || 'Tổng hợp',
      grade: wordGrade.trim() || 'Chưa xác định',
      durationMinutes: newDuration,
      sourceFileName: wordFileName,
      questions: wordAudit.auditedQuestions,
      auditReport: wordAudit.report,
    });
    const baseName = (wordFileName || newTitle || 'ngan_hang_cau_hoi')
      .replace(/\.docx$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'ngan_hang_cau_hoi';
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}_ngan_hang_cau_hoi.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleWordFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setParsingWord(true);
    setCreateError(null);
    setWordFileName(file.name);
    setWordAiAuditFindings(undefined);
    try {
      const parsed = await parseDocxExam(file);
      setWordResult(parsed);
      setWordQuestions(parsed.questions);
      setWordDeclaredTotalScore(parsed.declaredTotalScore);
      setNewTitle(parsed.title);
      setNewSubject(parsed.subject);
      if (parsed.grade) {
        setWordGrade(parsed.grade);
        const g = normalizeGradeKey(parsed.grade);
        if (g) setNewGradeKey(g);
      }
      setNewDuration(parsed.durationMinutes);
      if (parsed.questions.length === 0) {
        setCreateError(
          'Không nhận diện được cấu trúc "Câu 1: ..." tự động. Hãy bấm "Chuẩn hoá & Đối chiếu bằng AI" để Gemini phân tích toàn bộ nội dung, bảng biểu và hình ảnh.'
        );
      } else if (
        autoGenerateWordExplanations &&
        !strictWordFidelity &&
        parsed.questions.some((q) => !q.explanation?.trim())
      ) {
        void handleGenerateWordExplanations(parsed.questions, {
          title: parsed.title,
          subject: parsed.subject,
          overwriteAll: false,
        });
      }
    } catch (err) {
      setWordResult(null);
      setWordQuestions([]);
      setWordDeclaredTotalScore(null);
      setCreateError(
        err instanceof Error ? err.message : 'Không thể đọc tệp Word (.docx).'
      );
    } finally {
      setParsingWord(false);
    }
  };

  const handleRefineWordWithAI = async () => {
    if (!wordResult?.annotatedTextForAi) return;
    setRefiningWordAi(true);
    setCreateError(null);
    try {
      const data = await parseWordExamWithAi({
        annotatedText: wordResult.annotatedTextForAi,
        subjectHint: newSubject,
        gradeHint: wordGrade,
        strictFidelity: strictWordFidelity,
      });
      const pool = wordResult.imagePool;
      const mapped: ParsedDocxQuestion[] = (data.questions || []).map((q, idx) => {
        const formatRaw = q.questionFormat;
        const type: QuestionType =
          q.type === 'true_false' ||
          q.type === 'short_answer' ||
          q.type === 'essay'
            ? q.type
            : formatRaw === 'fill_blank'
              ? 'short_answer'
              : 'mcq';
        const questionFormat: BankQuestionFormat =
          formatRaw === 'mcq' ||
          formatRaw === 'true_false' ||
          formatRaw === 'short_answer' ||
          formatRaw === 'fill_blank' ||
          formatRaw === 'essay'
            ? formatRaw
            : type;
        const cognitiveLevel: CognitiveLevel =
          q.cognitiveLevel === 'nhan_biet' ||
          q.cognitiveLevel === 'thong_hieu' ||
          q.cognitiveLevel === 'van_dung' ||
          q.cognitiveLevel === 'van_dung_cao' ||
          q.cognitiveLevel === 'chua_xac_dinh'
            ? q.cognitiveLevel
            : 'chua_xac_dinh';
        const imageUrls = Array.isArray(q.imageIndices)
          ? q.imageIndices
              .map((i) => pool[i])
              .filter((u): u is string => Boolean(u))
          : undefined;
        const explanationImageUrls = Array.isArray(q.explanationImageIndices)
          ? q.explanationImageIndices
              .map((i) => pool[i])
              .filter((u): u is string => Boolean(u))
          : undefined;
        const answerSource: ParsedDocxQuestion['answerSource'] =
          q.answerSource === 'underline' ||
          q.answerSource === 'explicit' ||
          q.answerSource === 'table' ||
          q.answerSource === 'missing'
            ? q.answerSource
            : 'explicit';
        const reviewReasons = Array.isArray(q.reviewReasons)
          ? q.reviewReasons.map((r) => String(r).trim()).filter(Boolean)
          : [];
        return {
          id: `q${idx + 1}`,
          index: idx + 1,
          type,
          questionFormat,
          topic: (q.topic || '').trim() || 'Chưa phân loại',
          skillTag:
            inferSkillTagFromText(`${q.prompt || ''} ${q.explanation || ''}`) ||
            undefined,
          cognitiveLevel,
          prompt: q.prompt || `Câu hỏi ${idx + 1}`,
          maxScore: Number(
            q.maxScore ||
              (type === 'true_false'
                ? 1
                : type === 'essay'
                  ? 1
                  : type === 'short_answer'
                    ? 0.5
                    : 0.25)
          ),
          ...(imageUrls && imageUrls.length > 0 ? { imageUrls } : {}),
          ...(type === 'mcq'
            ? {
                options:
                  q.options && q.options.length > 0
                    ? q.options.slice(0, 4)
                    : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
                correctOption:
                  typeof q.correctOption === 'number' ? q.correctOption : 0,
              }
            : {}),
          ...(type === 'true_false'
            ? {
                statements:
                  q.statements && q.statements.length > 0
                    ? q.statements.slice(0, 4)
                    : [
                        { text: 'Ý a', isTrue: true },
                        { text: 'Ý b', isTrue: false },
                        { text: 'Ý c', isTrue: true },
                        { text: 'Ý d', isTrue: false },
                      ],
              }
            : {}),
          ...(type === 'short_answer' || type === 'essay'
            ? { correctAnswer: q.correctAnswer || '' }
            : {}),
          explanation: q.explanation || '',
          ...(explanationImageUrls && explanationImageUrls.length > 0
            ? { explanationImageUrls }
            : {}),
          answerSource,
          needsReview: Boolean(q.needsReview) || answerSource === 'missing' || reviewReasons.length > 0,
          reviewReasons,
        };
      });

      if (mapped.length === 0) {
        throw new Error('AI không trích xuất được câu hỏi nào từ tệp Word.');
      }
      if (data.title && !newTitle.trim()) setNewTitle(data.title);
      if (data.subject) setNewSubject(data.subject);
      if (data.grade) {
        setWordGrade(data.grade);
        const g = normalizeGradeKey(data.grade);
        if (g) setNewGradeKey(g);
      }
      if (data.declaredTotalScore !== undefined) {
        setWordDeclaredTotalScore(data.declaredTotalScore);
      }
      setWordAiAuditFindings(data.auditFindings);
      setWordQuestions(mapped);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Lỗi chuẩn hoá bằng AI.');
    } finally {
      setRefiningWordAi(false);
    }
  };

  const updateWordQuestion = (
    idx: number,
    updater: (prev: ParsedDocxQuestion) => ParsedDocxQuestion
  ) => {
    setWordQuestions((prev) => prev.map((q, i) => (i === idx ? updater(q) : q)));
  };

  const handleAddEssayToWordQuestions = () => {
    const nextIdx = wordQuestions.length + 1;
    setWordQuestions((prev) => [
      ...prev,
      {
        id: `q_essay_${Date.now().toString(36)}_${nextIdx}`,
        index: nextIdx,
        type: 'essay',
        prompt: '',
        maxScore: 1,
        correctAnswer: '',
        explanation: '',
        answerSource: 'explicit',
        needsReview: false,
      },
    ]);
    setWordFilterMode('essay');
  };

  const handleDeleteWordQuestion = (idx: number) => {
    setWordQuestions((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((q, newIdx) => ({ ...q, index: newIdx + 1 }))
    );
  };

  const handleAttachExtraImageToWordQuestion = async (
    qIdx: number,
    file: File | undefined,
    targetField: 'imageUrls' | 'explanationImageUrls' = 'imageUrls'
  ) => {
    if (!file) return;
    try {
      const compressed = await compressExamPhoto(file, {
        grayscale: false,
        maxDimension: 1000,
        maxBytes: 180 * 1024,
      });
      updateWordQuestion(qIdx, (prev) => ({
        ...prev,
        [targetField]: [...(prev[targetField] || []), compressed.storageDataUrl],
      }));
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Không thể đọc ảnh.');
    }
  };

  const handleGenerateWithAI = async () => {
    setGenerating(true);
    setCreateError(null);
    try {
      const referenceContext = selectRelevantReferenceContext({
        materials: referenceMaterials,
        subject: newSubject,
        examTitle: aiTopic,
        queryTexts: [aiTopic, newTitle].filter(Boolean),
        maxItems: 8,
      });
      const data = await generateExamWithAi({
        subject: newSubject,
        topic: aiTopic,
        mcqCount: aiMcqCount,
        tfCount: aiTfCount,
        shortCount: aiShortCount,
        essayCount: aiEssayCount,
        referenceContext,
      });
      const normalized: ExamQuestion[] = (data.questions || []).map(
        (q: Partial<ExamQuestion>, idx: number) => {
          const type: QuestionType =
            q.type === 'true_false' ||
            q.type === 'short_answer' ||
            q.type === 'essay'
              ? q.type
              : 'mcq';
          return {
            id: `q${idx + 1}`,
            index: idx + 1,
            type,
            prompt: q.prompt || `Câu hỏi ${idx + 1}`,
            maxScore: Number(
              q.maxScore ||
                (type === 'true_false'
                  ? 1
                  : type === 'essay'
                    ? 1
                    : type === 'short_answer'
                      ? 0.5
                      : 0.25)
            ),
            options: q.options,
            correctOption: q.correctOption ?? 0,
            statements: q.statements,
            correctAnswer: q.correctAnswer || '',
            explanation: q.explanation || 'Xem lại kiến thức trọng tâm trong bài.',
          };
        }
      );
      if (normalized.length === 0) {
        throw new Error('AI không trả về câu hỏi nào. Vui lòng thử mô tả rõ hơn.');
      }
      if (!newTitle.trim() && data.title) {
        setNewTitle(data.title);
      }
      setPreviewQuestions(normalized);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Lỗi không xác định.');
    } finally {
      setGenerating(false);
    }
  };

  const handleParseJsonExam = (rawInput: string, sourceFileName = '') => {
    setCreateError(null);
    try {
      const payload = parseExamJsonText(rawInput);
      setJsonQuestions(payload.questions);
      setJsonWarnings(payload.warnings);
      if (sourceFileName) setJsonFileName(sourceFileName);
      if (!newTitle.trim() && payload.title) setNewTitle(payload.title);
      if (payload.subject) setNewSubject(payload.subject);
      if (payload.examCode && !newExamCode.trim()) setNewExamCode(payload.examCode);
      if (payload.durationMinutes) setNewDuration(payload.durationMinutes);
      if (payload.shuffleQuestions !== undefined) setNewShuffleQuestions(payload.shuffleQuestions);
      if (payload.shuffleOptions !== undefined) setNewShuffleOptions(payload.shuffleOptions);
      if (payload.activeQuestionCount && payload.activeQuestionCount < payload.questions.length) {
        setNewLimitQuestionsEnabled(true);
        setNewActiveQuestionCount(payload.activeQuestionCount);
      }
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Dữ liệu JSON không hợp lệ.');
    }
  };

  const bankCatalogItems: Array<{
    key: string;
    sourceLabel: string;
    question: ExamQuestion;
  }> = [
    ...referenceMaterials.flatMap((mat) =>
      mat.items.map((it) => ({
        key: `ref::${mat.id}::${it.id}`,
        sourceLabel: `${mat.title} (${it.topicTag || mat.subject})`,
        question: referenceItemToExamQuestion(it, 1) as ExamQuestion,
      }))
    ),
    ...exams.flatMap((ex) =>
      ex.questions.map((q) => ({
        key: `exam::${ex.id}::${q.id}`,
        sourceLabel: `${ex.title} (${ex.examCode})`,
        question: {
          ...q,
          topic: q.topic || ex.subject,
        },
      }))
    ),
  ];

  const handleToggleBankCatalogItem = (sourceQuestion: ExamQuestion) => {
    setBankSelectedQuestions((prev) => {
      const exists = prev.some((p) => p.prompt.trim() === sourceQuestion.prompt.trim());
      if (exists) {
        return prev
          .filter((p) => p.prompt.trim() !== sourceQuestion.prompt.trim())
          .map((q, idx) => ({ ...q, index: idx + 1 }));
      }
      const nextIdx = prev.length + 1;
      return [
        ...prev,
        {
          ...sourceQuestion,
          id: `q_bank_${Date.now().toString(36)}_${nextIdx}_${Math.random().toString(36).slice(2, 5)}`,
          index: nextIdx,
          options: sourceQuestion.options ? [...sourceQuestion.options] : undefined,
          statements: sourceQuestion.statements
            ? sourceQuestion.statements.map((s) => ({ ...s }))
            : undefined,
          imageUrls: sourceQuestion.imageUrls ? [...sourceQuestion.imageUrls] : undefined,
          explanationImageUrls: sourceQuestion.explanationImageUrls
            ? [...sourceQuestion.explanationImageUrls]
            : undefined,
        },
      ];
    });
  };

  const handlePickRandomFromBank = (
    pool: Array<{ key: string; sourceLabel: string; question: ExamQuestion }>,
    count: number
  ) => {
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }
    const picked = shuffled.slice(0, Math.max(1, Math.min(count, shuffled.length)));
    setBankSelectedQuestions(
      picked.map((entry, idx) => ({
        ...entry.question,
        id: `q_bank_${Date.now().toString(36)}_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`,
        index: idx + 1,
      }))
    );
  };

  const handleSaveNewExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const questionsToUse =
      createMode === 'template'
        ? PHYSICS_12_QUESTIONS
        : createMode === 'word'
          ? wordQuestions
          : createMode === 'json'
            ? jsonQuestions
            : createMode === 'bank'
              ? bankSelectedQuestions
              : previewQuestions || [];

    if (questionsToUse.length === 0) {
      setCreateError(
        createMode === 'word'
          ? 'Vui lòng tải lên tệp Word (.docx) chứa câu hỏi trước khi lưu.'
          : createMode === 'json'
            ? 'Vui lòng chọn file .json hoặc dán dữ liệu JSON câu hỏi rồi nhấn "Đọc & Kiểm tra JSON".'
            : createMode === 'bank'
              ? 'Vui lòng chọn ít nhất 1 câu hỏi từ Ngân hàng câu hỏi.'
              : 'Vui lòng nhấn "Sinh câu hỏi bằng AI" hoặc chọn tab Đề mẫu.'
      );
      return;
    }

    const classMap = new Map(classes.map((c) => [c.id, c.name]));
    const cleanClassIds = newAssignedClassIds.filter((id) => classMap.has(id) || id.length > 0);
    const cleanClassNames = cleanClassIds.map((id) => classMap.get(id) || id);
    const resolvedLimit =
      newLimitQuestionsEnabled &&
      newActiveQuestionCount >= 1 &&
      newActiveQuestionCount < questionsToUse.length
        ? Math.floor(newActiveQuestionCount)
        : undefined;

    const cleanTopic = newTopic.trim();
    const enrichedQuestions = cleanTopic
      ? questionsToUse.map((q) => (q.topic?.trim() ? q : { ...q, topic: cleanTopic }))
      : questionsToUse;

    const resolvedGradeKey =
      newGradeKey ||
      normalizeGradeKey(wordGrade) ||
      (createMode === 'template' ? '12' : '');

    setGenerating(true);
    try {
      const id = await createExam(teacherId, {
        title:
          newTitle.trim() ||
          (createMode === 'template'
            ? 'Đề ôn tập mẫu — Vật lí 12'
            : `Đề kiểm tra ${newSubject}`),
        subject: newSubject.trim() || 'Vật lí',
        ...(resolvedGradeKey ? { grade: `Khối ${resolvedGradeKey}` } : {}),
        ...(cleanTopic ? { topic: cleanTopic } : {}),
        ...(newExamCode.trim() ? { examCode: newExamCode.trim() } : {}),
        durationMinutes: newDuration,
        isPublished: true,
        shuffleQuestions: newShuffleQuestions,
        shuffleOptions: newShuffleOptions,
        ...(resolvedLimit ? { activeQuestionCount: resolvedLimit } : {}),
        questions: enrichedQuestions,
        assignedClassIds: cleanClassIds,
        assignedClassNames: cleanClassNames,
      });
      setShowCreateModal(false);
      setPreviewQuestions(null);
      setWordResult(null);
      setWordQuestions([]);
      setWordFileName('');
      setWordAiAuditFindings(undefined);
      setWordDeclaredTotalScore(null);
      setJsonText('');
      setJsonFileName('');
      setJsonQuestions([]);
      setJsonWarnings([]);
      setBankSelectedQuestions([]);
      setNewTitle('');
      setNewGradeKey('12');
      setNewTopic('');
      setNewExamCode('');
      setNewAssignedClassIds([]);
      setNewShuffleQuestions(false);
      setNewShuffleOptions(false);
      setNewLimitQuestionsEnabled(false);
      onSelectExam(id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Không thể lưu đề.');
    } finally {
      setGenerating(false);
    }
  };

  const renderQuickAssignModal = () =>
    assigningExam ? (
      <div className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-[#DAE5E0] max-w-lg w-full p-6 space-y-4 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold tracking-[0.08em] text-[#8A630D] uppercase">
                Cấu hình đề thi
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#0D221D] mt-0.5">
                Chỉnh mã đề &amp; phân đề cho lớp
              </h3>
              <p className="text-xs text-[#597169] mt-0.5 truncate max-w-sm">
                {assigningExam.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAssigningExam(null)}
              className="p-1.5 rounded-lg text-[#597169] hover:bg-[#EFF7F3] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveQuickAssignment} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#3A524A] mb-1">
                Mã đề (3–30 ký tự không dấu) *
              </label>
              <input
                type="text"
                required
                maxLength={30}
                value={assignExamCode}
                onChange={(e) => setAssignExamCode(e.target.value.toUpperCase())}
                placeholder="VD: DE_CK1_VL12"
                className="w-full px-3.5 py-2 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] font-mono text-sm font-semibold uppercase text-[#8A630D] focus:outline-none focus:border-[#0F4C3F]"
              />
              <p className="text-[11px] text-[#597169] mt-1">
                Mã chuẩn hoá:{' '}
                <strong className="font-mono text-[#0F4C3F]">
                  {normalizeExamCode(assignExamCode) || '—'}
                </strong>
              </p>
            </div>

            <GradeClassAssignmentField
              gradeKey={assignGradeKey}
              onChangeGrade={setAssignGradeKey}
              classes={classes}
              selectedClassIds={assignClassIds}
              onChangeClassIds={setAssignClassIds}
              titlePrefix="Phân loại khối & giao đề"
            />

            <div className="rounded-xl border border-[#DAE5E0] bg-[#F8FAF9] p-3.5 space-y-3">
              <div className="text-xs font-semibold text-[#0D221D]">
                Quy chế chế độ Kiểm tra (Luyện tập vẫn luôn mở)
              </div>
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#3A524A]">
                <input
                  type="checkbox"
                  checked={assignExamLocked}
                  onChange={(e) => setAssignExamLocked(e.target.checked)}
                  className="mt-0.5 rounded border-[#CEDCD6] text-[#0F4C3F] focus:ring-[#0F4C3F]"
                />
                <span>
                  <strong className="text-[#0D221D]">Khóa chế độ Kiểm tra</strong>{' '}
                  (chỉ cho phép học sinh bấm «Luyện tập đề này» để ôn tập, không ghi điểm kiểm tra)
                </span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#3A524A] mb-1">
                    Số lượt làm Kiểm tra tối đa (để trống = không giới hạn)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    step={1}
                    value={assignMaxAttempts}
                    onChange={(e) => setAssignMaxAttempts(e.target.value)}
                    placeholder="VD: 1 hoặc 2"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#3A524A] mb-1">
                    Hạn nộp Kiểm tra chính thức (giờ VN)
                  </label>
                  <input
                    type="datetime-local"
                    value={assignDeadlineAt}
                    onChange={(e) => setAssignDeadlineAt(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
              </div>
              {assignDeadlineAt && (
                <button
                  type="button"
                  onClick={() => setAssignDeadlineAt('')}
                  className="text-[11px] font-medium text-[#B45309] hover:underline cursor-pointer"
                >
                  Xóa hạn nộp (mở không giới hạn thời gian)
                </button>
              )}
            </div>

            {assignmentError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {assignmentError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAssigningExam(null)}
                className="px-4 py-2 rounded-xl border border-[#CEDCD6] text-sm font-medium text-[#3A524A] hover:bg-[#F8FAF9] cursor-pointer"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={savingAssignment}
                className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-semibold hover:bg-[#0A362C] disabled:opacity-60 cursor-pointer"
              >
                {savingAssignment ? 'Đang lưu...' : 'Lưu cấu hình đề'}
              </button>
            </div>
          </form>
        </div>
      </div>
    ) : null;

  // ---------------- EXAM ANALYTICS VIEW (4-Tab Focused Workspace) ----------------
  if (activeExam) {
    const allExamSubs = submissions.filter((s) => s.examId === activeExam.id);
    const outOfSyncSubs = allExamSubs.filter((s) =>
      isSubmissionOutOfSyncWithExam(s, activeExam)
    );
    const getSubClassLabel = (s: Submission) => {
      const resolved = resolveClassForSubmission(s, classes);
      return (resolved?.name || s.className || 'Chưa ghi lớp').trim();
    };
    const examSubs =
      classFilter === 'all'
        ? allExamSubs
        : allExamSubs.filter(
            (s) => getSubClassLabel(s).toLowerCase() === classFilter.trim().toLowerCase()
          );
    const totalSubs = examSubs.length;
    const scoredExamSubs = examSubs.filter((s) => !isOfflineNoScoreSubmission(s));
    const scoredSubCount = scoredExamSubs.length;
    const onlineExamSubs = examSubs.filter((s) => !isOfflineCheckedSubmission(s));
    const onlineSubCount = onlineExamSubs.length;

    const avgScore10 =
      scoredSubCount > 0
        ? scoredExamSubs.reduce((sum, s) => sum + getSubmissionScore10(s), 0) / scoredSubCount
        : 0;
    const avgRawScore =
      scoredSubCount > 0
        ? scoredExamSubs.reduce((sum, s) => sum + s.totalScore, 0) / scoredSubCount
        : 0;
    const avgRawMax =
      scoredSubCount > 0
        ? scoredExamSubs.reduce((sum, s) => sum + s.maxScore, 0) / scoredSubCount
        : 10;
    const passCount = scoredExamSubs.filter(
      (s) => s.maxScore > 0 && s.totalScore / s.maxScore >= 0.5
    ).length;
    const passRate = scoredSubCount > 0 ? Math.round((passCount / scoredSubCount) * 100) : 0;
    const pendingEssaySubs = examSubs.filter((s) => s.status === 'pending_essay');
    const pendingEssay = pendingEssaySubs.length;
    const gradedEssayCount = totalSubs - pendingEssay;

    const buckets = [
      { label: 'Dưới 40%', count: 0 },
      { label: '40–59%', count: 0 },
      { label: '60–74%', count: 0 },
      { label: '75–89%', count: 0 },
      { label: '90–100%', count: 0 },
    ];
    scoredExamSubs.forEach((s) => {
      const pct = s.maxScore > 0 ? (s.totalScore / s.maxScore) * 100 : 0;
      if (pct < 40) buckets[0].count++;
      else if (pct < 60) buckets[1].count++;
      else if (pct < 75) buckets[2].count++;
      else if (pct < 90) buckets[3].count++;
      else buckets[4].count++;
    });
    const maxBucketCount = Math.max(4, ...buckets.map((b) => b.count));
    const yAxisStep = Math.ceil(maxBucketCount / 4);
    const yAxisMax = yAxisStep * 4;

    const partGroups: { key: QuestionType; label: string }[] = [
      { key: 'mcq', label: 'Trắc nghiệm' },
      { key: 'true_false', label: 'Đúng / Sai' },
      { key: 'short_answer', label: 'Trả lời ngắn' },
      { key: 'essay', label: 'Tự luận' },
    ];
    const partStats = partGroups.map((grp) => {
      const qIds = new Set(
        activeExam.questions.filter((q) => q.type === grp.key).map((q) => q.id)
      );
      if (qIds.size === 0 || onlineSubCount === 0) {
        return { label: grp.label, pct: 0, hasQuestions: qIds.size > 0 };
      }
      let earned = 0;
      let max = 0;
      onlineExamSubs.forEach((sub) => {
        sub.answers.forEach((ans) => {
          if (qIds.has(ans.questionId)) {
            earned += ans.score;
            max += ans.maxScore;
          }
        });
      });
      const pct = max > 0 ? Math.round((earned / max) * 100) : 0;
      return { label: grp.label, pct, hasQuestions: true };
    });

    // Deep per-question + per-response-time analytics across all submissions
    const questionStats = activeExam.questions.map((q) => {
      let correctCount = 0;
      let earnedSum = 0;
      let maxSum = 0;
      let totalTimeSec = 0;
      let timeCount = 0;
      let rightTimeSum = 0;
      let rightTimeCount = 0;
      let wrongTimeSum = 0;
      let wrongTimeCount = 0;
      let fastGuessCount = 0;
      const optionCounts = [0, 0, 0, 0];
      const studentBreakdown: {
        submissionId: string;
        studentName: string;
        className: string;
        timeSpentSeconds: number;
        score: number;
        maxScore: number;
        isCorrect: boolean;
        isFast: boolean;
      }[] = [];

      examSubs.forEach((sub) => {
        if (isOfflineCheckedSubmission(sub)) return;
        const ans = sub.answers.find((a) => a.questionId === q.id);
        if (ans) {
          earnedSum += ans.score;
          maxSum += ans.maxScore;
          const isRight =
            ans.isCorrect || (ans.maxScore > 0 && ans.score >= ans.maxScore);
          if (isRight) correctCount++;

          const t = ans.timeSpentSeconds || 0;
          totalTimeSec += t;
          timeCount++;
          if (isRight) {
            rightTimeSum += t;
            rightTimeCount++;
          } else {
            wrongTimeSum += t;
            wrongTimeCount++;
          }

          const isFast = t > 0 && t < 5;
          if (isFast) fastGuessCount++;

          if (
            q.type === 'mcq' &&
            ans.selectedOption !== null &&
            ans.selectedOption !== undefined &&
            ans.selectedOption >= 0 &&
            ans.selectedOption < 4
          ) {
            optionCounts[ans.selectedOption]++;
          }

          studentBreakdown.push({
            submissionId: sub.id,
            studentName: sub.studentName,
            className: sub.className,
            timeSpentSeconds: t,
            score: ans.score,
            maxScore: ans.maxScore,
            isCorrect: isRight,
            isFast,
          });
        }
      });

      const pct =
        onlineSubCount > 0
          ? q.type === 'mcq'
            ? Math.round((correctCount / onlineSubCount) * 100)
            : maxSum > 0
              ? Math.round((earnedSum / maxSum) * 100)
              : 0
          : 0;
      const avgSec = timeCount > 0 ? Math.round(totalTimeSec / timeCount) : 0;
      const avgRightSec =
        rightTimeCount > 0 ? Math.round(rightTimeSum / rightTimeCount) : 0;
      const avgWrongSec =
        wrongTimeCount > 0 ? Math.round(wrongTimeSum / wrongTimeCount) : 0;
      const typeLabel =
        q.type === 'mcq'
          ? 'Trắc nghiệm'
          : q.type === 'true_false'
            ? 'Đúng / Sai'
            : q.type === 'short_answer'
              ? 'Trả lời ngắn'
              : 'Tự luận';

      return {
        question: q,
        typeLabel,
        correctCount,
        totalSubs: onlineSubCount,
        pct,
        avgSec,
        avgRightSec,
        avgWrongSec,
        fastGuessCount,
        optionCounts,
        studentBreakdown,
      };
    });

    const inspectedStat =
      questionStats.find((qs) => qs.question.id === inspectedQuestionId) || null;

    const classOptions = Array.from(
      new Set(allExamSubs.map((s) => getSubClassLabel(s)).filter(Boolean))
    );
    const assignedLabels = resolveAssignedClassLabels(activeExam, classes);
    const assignedOrSubmittedClassCount = new Set<string>([
      ...assignedLabels.map((l) => l.trim().toLowerCase()),
      ...allExamSubs.map((s) => getSubClassLabel(s).trim().toLowerCase()),
    ]).size;

    const cohortEffort = summarizeCohortEffort(onlineExamSubs, [activeExam]);
    const normalizedSubSearch = stripVietnameseTones(searchSub);
    const matchesSubSearch = (s: Submission) => {
      if (!normalizedSubSearch) return true;
      const haystack = stripVietnameseTones(`${s.studentName} ${s.studentCode || ''} ${s.className || ''}`);
      return haystack.includes(normalizedSubSearch);
    };

    const filteredSubs = examSubs.filter((s) => {
      if (!matchesSubSearch(s)) return false;
      if (statusFilter === 'pending_essay' && s.status !== 'pending_essay') return false;
      if (statusFilter === 'graded' && s.status === 'pending_essay') return false;
      return true;
    });

    const integritySubs = onlineExamSubs
      .filter((s) => {
        if (!matchesSubSearch(s)) return false;
        if (effortFilter !== 'all') {
          const eff = cohortEffort.bySubmissionId.get(s.id);
          if (!eff || eff.level !== effortFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ra = cohortEffort.bySubmissionId.get(a.id)?.riskScore ?? 0;
        const rb = cohortEffort.bySubmissionId.get(b.id)?.riskScore ?? 0;
        return rb - ra;
      });

    const flaggedBehaviorCount = cohortEffort.perfunctoryCount + cohortEffort.watchCount;

    const weakKnowledge = analyzeCohortWeakKnowledge(activeExam, examSubs);

    const buildConsolidatedExamStudentRows = () => {
      const grouped = new Map<
        string,
        {
          studentName: string;
          studentCode: string;
          className: string;
          subs: Submission[];
        }
      >();
      examSubs.forEach((s) => {
        const clsLabel = getSubClassLabel(s);
        const key = canonicalStudentIdentityKey({
          className: clsLabel,
          studentName: s.studentName,
          studentCode: s.studentCode,
          includeClass: true,
          fallbackId: s.id,
        });
        const codeNorm = (s.studentCode || '').trim().toUpperCase();
        const existing = grouped.get(key);
        if (!existing) {
          grouped.set(key, {
            studentName: s.studentName.trim() || 'Học sinh',
            studentCode: codeNorm,
            className: clsLabel,
            subs: [s],
          });
        } else {
          existing.subs.push(s);
          if (rankStudentCodePriority(codeNorm) > rankStudentCodePriority(existing.studentCode)) {
            existing.studentCode = codeNorm;
          }
        }
      });
      return Array.from(grouped.values()).map((g) => {
        const scoredSubs = g.subs.filter((s) => !isOfflineNoScoreSubmission(s));
        const scores10 = scoredSubs.map((s) => getSubmissionScore10(s));
        const avg10: number | '' =
          scores10.length > 0
            ? Number((scores10.reduce((sum, v) => sum + v, 0) / scores10.length).toFixed(2))
            : '';
        const best10: number | '' =
          scores10.length > 0 ? Number(Math.max(...scores10).toFixed(2)) : '';
        const latestScored = scoredSubs[0];
        const latest10: number | '' = latestScored
          ? Number(getSubmissionScore10(latestScored).toFixed(2))
          : '';
        const hasPending = g.subs.some((s) => s.status === 'pending_essay');
        const allOfflineNoScore = g.subs.every((s) => isOfflineNoScoreSubmission(s));
        const hasOfflineScored = g.subs.some((s) => isOfflineScoredSubmission(s));
        const comment = g.subs.map((s) => s.teacherComment).find(Boolean) || '';
        return {
          ...g,
          attemptCount: g.subs.length,
          avg10,
          best10,
          latest10,
          statusText: allOfflineNoScore
            ? 'Đã làm (ngoài HT)'
            : hasPending
              ? 'Chờ AI chấm'
              : hasOfflineScored
                ? 'Đã chấm (ngoài HT)'
                : 'Đã chấm',
          comment,
        };
      });
    };

    const handleExportCSV = () => {
      const consolidatedRows = buildConsolidatedExamStudentRows();
      downloadCsvRows(
        `${activeExam.examCode}_bang_diem.csv`,
        [
          'Mã HS',
          'Họ tên',
          'Lớp',
          'Số lần làm bài',
          'Điểm TB (/10)',
          'Cao nhất (/10)',
          'Gần nhất (/10)',
          'Trạng thái',
          'Lời phê',
        ],
        consolidatedRows.map((r) => [
          r.studentCode,
          r.studentName,
          r.className,
          r.attemptCount,
          r.avg10,
          r.best10,
          r.latest10,
          r.statusText,
          r.comment,
        ])
      );
    };

    const handleExportExcel = () => {
      const consolidatedRows = buildConsolidatedExamStudentRows();
      downloadExcelWorkbook(
        `${activeExam.examCode}_bao_cao_chi_tiet.xls`,
        `Báo cáo kết quả: ${activeExam.title} (${activeExam.examCode})`,
        [
          {
            title: `1. Bảng điểm tổng hợp theo học sinh (${consolidatedRows.length} HS)`,
            headers: [
              'STT',
              'Mã HS',
              'Họ và tên',
              'Lớp',
              'Số lần làm bài',
              'Điểm TB (/10)',
              'Cao nhất (/10)',
              'Mới nhất (/10)',
              'Trạng thái',
              'Lời phê',
            ],
            rows: consolidatedRows.map((r, idx) => [
              idx + 1,
              r.studentCode,
              r.studentName,
              r.className,
              r.attemptCount,
              r.avg10,
              r.best10,
              r.latest10,
              r.statusText,
              r.comment,
            ]),
          },
          {
            title: `2. Chi tiết từng lượt nộp (${examSubs.length} bài)`,
            headers: [
              'STT',
              'Mã HS',
              'Họ và tên',
              'Lớp',
              'Thời gian (giây)',
              'Vi phạm',
              'Điểm gốc',
              'Thang điểm',
              'Điểm /10',
              'Trạng thái',
              'Lời phê',
            ],
            rows: examSubs.map((s, idx) => {
              const noScoreOffline = isOfflineNoScoreSubmission(s);
              return [
                idx + 1,
                s.studentCode || '',
                s.studentName,
                getSubClassLabel(s),
                s.durationSeconds,
                s.violationCount,
                noScoreOffline ? '' : s.totalScore,
                s.maxScore,
                noScoreOffline ? '' : Number(getSubmissionScore10(s).toFixed(2)),
                noScoreOffline
                  ? 'Đã làm (ngoài HT)'
                  : isOfflineScoredSubmission(s)
                    ? 'Đã chấm (ngoài HT)'
                    : s.status === 'pending_essay'
                      ? 'Chờ AI chấm'
                      : 'Đã chấm',
                s.teacherComment || '',
              ];
            }),
          },
          {
            title: '3. Tỉ lệ trả lời đúng theo từng câu hỏi',
            headers: ['Câu', 'Dạng câu hỏi', 'Chuyên đề', 'Tỉ lệ đúng (%)', 'Số lượt đạt / Tổng', 'Thời gian TB (giây)'],
            rows: questionStats.map((qs) => [
              `Câu ${qs.question.index}`,
              qs.typeLabel,
              qs.question.topic || activeExam.subject,
              qs.pct,
              `${qs.correctCount}/${qs.totalSubs}`,
              qs.avgSec,
            ]),
          },
          {
            title: '4. Kiến thức & chuyên đề học sinh còn yếu',
            headers: ['Chuyên đề kiến thức', 'Tỉ lệ đạt điểm (%)', 'Số lượt trả lời đúng (%)', 'Lượt chưa đạt', 'Các câu liên quan'],
            rows: weakKnowledge.weakTopics.map((wt) => [
              wt.topic,
              wt.avgEarnedPct,
              wt.accuracyPct,
              wt.wrongOrPartialCount,
              wt.questionIndices.map((i) => `Câu ${i}`).join(', '),
            ]),
          },
        ]
      );
    };

    const handleDeleteSingleSub = async (subId: string) => {
      setDeletingSubId(subId);
      setSubActionError(null);
      try {
        await deleteSubmission(subId, teacherId);
        setConfirmDeleteSubId(null);
        setSelectedSubIds((prev) => {
          if (!prev.has(subId)) return prev;
          const next = new Set(prev);
          next.delete(subId);
          return next;
        });
      } catch (err) {
        setSubActionError(extractFriendlyFirestoreError(err));
      } finally {
        setDeletingSubId(null);
      }
    };

    const handleBulkDeleteSubs = async () => {
      const ids = Array.from(selectedSubIds);
      if (ids.length === 0) return;
      setBulkDeleting(true);
      setSubActionError(null);
      try {
        await deleteSubmissionsBulk(ids, teacherId);
        setSelectedSubIds(new Set());
        setConfirmBulkDelete(false);
        setConfirmDeleteSubId(null);
      } catch (err) {
        setSubActionError(extractFriendlyFirestoreError(err));
      } finally {
        setBulkDeleting(false);
      }
    };

    const allFilteredSelected =
      filteredSubs.length > 0 && filteredSubs.every((s) => selectedSubIds.has(s.id));

    const targetBatchSubs = (
      selectedSubIds.size > 0
        ? filteredSubs.filter((s) => selectedSubIds.has(s.id))
        : filteredSubs
    ).filter((s) => !isOfflineCheckedSubmission(s));

    // Offline checkoff roster rows for classes assigned to this exam
    const offlineTargetClasses =
      activeExam.assignedClassIds && activeExam.assignedClassIds.length > 0
        ? classes.filter((c) => activeExam.assignedClassIds!.includes(c.id))
        : classes;

    const offlineRosterRows = offlineTargetClasses.flatMap((cls) => {
      const roster = canonicalRosterBaseline(
        cls,
        findRosterForClassroom(cls, teacherRosters),
        studentsByClass[cls.id] || []
      );
      return roster.map((stu) => {
        const matchedSubs = allExamSubs.filter((s) =>
          doesSubmissionMatchStudentInClass(s, stu, cls)
        );
        const onlineSub = matchedSubs.find((s) => !isOfflineCheckedSubmission(s)) || null;
        const offlineSub = matchedSubs.find((s) => isOfflineCheckedSubmission(s)) || null;
        const sub = onlineSub || offlineSub || null;
        const state: 'online' | 'offline' | 'missing' = onlineSub
          ? 'online'
          : offlineSub
            ? 'offline'
            : 'missing';
        return {
          key: `${cls.id}::${stu.id}`,
          classroom: cls,
          student: stu,
          submission: sub,
          state,
        };
      });
    });

    const missingRosterCount = offlineRosterRows.filter((r) => r.state === 'missing').length;
    const offlineCheckedCount = offlineRosterRows.filter((r) => r.state === 'offline').length;
    const onlineRosterCount = offlineRosterRows.filter((r) => r.state === 'online').length;

    const filteredOfflineRosterRows = offlineRosterRows.filter((r) => {
      if (offlineCheckClassId !== 'all' && r.classroom.id !== offlineCheckClassId) return false;
      if (offlineCheckFilter === 'missing' && r.state !== 'missing') return false;
      if (offlineCheckFilter === 'offline' && r.state !== 'offline') return false;
      const q = stripVietnameseTones(offlineCheckSearch);
      if (q) {
        const blob = stripVietnameseTones(
          `${r.student.fullName} ${r.student.studentCode || ''} ${r.classroom.name}`
        );
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    const visibleMissingOfflineRows = filteredOfflineRosterRows.filter((r) => r.state === 'missing');

    const handleToggleOfflineRow = async (row: (typeof offlineRosterRows)[number]) => {
      if (row.state === 'online') return;
      if (offlineBusyKeys.has(row.key)) return;
      setOfflineCheckError(null);
      setOfflineBusyKeys((prev) => new Set(prev).add(row.key));
      try {
        if (row.state === 'missing') {
          await recordTeacherOfflineSubmission({
            teacherId,
            exam: activeExam,
            studentName: row.student.fullName,
            studentCode: row.student.studentCode,
            className: row.classroom.name,
            classJoinCode: row.classroom.joinCode,
            parentPhone: row.student.parentPhone,
          });
        } else if (row.submission) {
          await deleteSubmission(row.submission.id, teacherId);
        }
      } catch (err) {
        setOfflineCheckError(extractFriendlyFirestoreError(err));
      } finally {
        setOfflineBusyKeys((prev) => {
          const next = new Set(prev);
          next.delete(row.key);
          return next;
        });
      }
    };

    const handleSaveOfflineRowScore = async (sub: Submission) => {
      const draft = offlineDrafts[sub.id];
      const raw = (draft?.score ?? '').trim().replace(',', '.');
      let parsedScore: number | null = null;
      if (raw !== '') {
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0 || n > 10) {
          setOfflineCheckError('Điểm nhập phải nằm trong khoảng 0 đến 10 (hoặc để trống).');
          return;
        }
        parsedScore = n;
      }
      setOfflineCheckError(null);
      setOfflineBusyKeys((prev) => new Set(prev).add(sub.id));
      try {
        await updateTeacherOfflineSubmissionScore({
          submissionId: sub.id,
          maxScore: sub.maxScore || 10,
          score10: parsedScore,
          note: draft?.note ?? getOfflineCheckNote(sub),
        });
      } catch (err) {
        setOfflineCheckError(extractFriendlyFirestoreError(err));
      } finally {
        setOfflineBusyKeys((prev) => {
          const next = new Set(prev);
          next.delete(sub.id);
          return next;
        });
      }
    };

    const handleBatchCheckMissingOffline = async () => {
      if (visibleMissingOfflineRows.length === 0 || batchCheckingOffline) return;
      setBatchCheckingOffline(true);
      setOfflineCheckError(null);
      try {
        for (const row of visibleMissingOfflineRows) {
          await recordTeacherOfflineSubmission({
            teacherId,
            exam: activeExam,
            studentName: row.student.fullName,
            studentCode: row.student.studentCode,
            className: row.classroom.name,
            classJoinCode: row.classroom.joinCode,
            parentPhone: row.student.parentPhone,
          });
        }
      } catch (err) {
        setOfflineCheckError(extractFriendlyFirestoreError(err));
      } finally {
        setBatchCheckingOffline(false);
      }
    };

    const openEditOfflineSubModal = (sub: Submission) => {
      const existingScore = isOfflineScoredSubmission(sub)
        ? String(Number(getSubmissionScore10(sub).toFixed(2)))
        : '';
      const rawNote = getOfflineCheckNote(sub);
      const customNote = rawNote.startsWith('GV tích xác nhận đã làm bài ngoài hệ thống')
        ? ''
        : rawNote;
      setEditingOfflineSubModal({
        submission: sub,
        scoreInput: existingScore,
        noteInput: customNote,
        saving: false,
        deleting: false,
        error: '',
      });
    };

    const handleSaveEditingOfflineSubModal = async () => {
      if (!editingOfflineSubModal) return;
      const raw = editingOfflineSubModal.scoreInput.trim().replace(',', '.');
      let parsedScore: number | null = null;
      if (raw !== '') {
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0 || n > 10) {
          setEditingOfflineSubModal((prev) =>
            prev ? { ...prev, error: 'Điểm nhập phải là số từ 0 đến 10 (hoặc để trống).' } : null
          );
          return;
        }
        parsedScore = n;
      }
      setEditingOfflineSubModal((prev) => (prev ? { ...prev, saving: true, error: '' } : null));
      try {
        await updateTeacherOfflineSubmissionScore({
          submissionId: editingOfflineSubModal.submission.id,
          maxScore: editingOfflineSubModal.submission.maxScore || 10,
          score10: parsedScore,
          note: editingOfflineSubModal.noteInput,
        });
        setEditingOfflineSubModal(null);
      } catch (err) {
        setEditingOfflineSubModal((prev) =>
          prev
            ? {
                ...prev,
                saving: false,
                error: extractFriendlyFirestoreError(err),
              }
            : null
        );
      }
    };

    const handleDeleteEditingOfflineSubModal = async () => {
      if (!editingOfflineSubModal) return;
      setEditingOfflineSubModal((prev) => (prev ? { ...prev, deleting: true, error: '' } : null));
      try {
        await deleteSubmission(editingOfflineSubModal.submission.id, teacherId);
        setEditingOfflineSubModal(null);
      } catch (err) {
        setEditingOfflineSubModal((prev) =>
          prev
            ? {
                ...prev,
                deleting: false,
                error: extractFriendlyFirestoreError(err),
              }
            : null
        );
      }
    };

    const handleRunBatchGradePendingEssays = async () => {
      if (pendingEssaySubs.length === 0 || batchRunning) return;
      batchAbortRef.current = false;
      setBatchRunning(true);
      setBatchResult(null);
      setBatchPanelMode('none');
      setSubActionError(null);
      setBatchProgress({
        completed: 0,
        total: pendingEssaySubs.length,
        currentStudentName: pendingEssaySubs[0].studentName,
        phase: 'regrading',
      });
      try {
        const res = await batchRegradeSubmissionsWithAi({
          teacherId,
          exam: activeExam,
          targetSubmissions: pendingEssaySubs,
          allExamSubmissions: allExamSubs,
          customBarem: batchCustomBarem,
          alsoAnalyzeAfterRegrade: false,
          overwriteComment: true,
          syncParentMessages: batchSyncMessages,
          existingMessages: parentMessages,
          shouldAbort: () => batchAbortRef.current,
          onProgress: (p) => setBatchProgress(p),
        });
        setBatchResult(res);
      } catch (err) {
        setSubActionError(
          err instanceof Error ? err.message : 'Lỗi khi AI chấm hàng loạt bài tự luận.'
        );
      } finally {
        setBatchRunning(false);
        setBatchProgress(null);
      }
    };

    const handleRunBatchRegrade = async () => {
      if (targetBatchSubs.length === 0 || batchRunning) return;
      batchAbortRef.current = false;
      setBatchRunning(true);
      setBatchResult(null);
      setSubActionError(null);
      setBatchProgress({
        completed: 0,
        total: targetBatchSubs.length,
        currentStudentName: targetBatchSubs[0].studentName,
        phase: 'regrading',
      });
      try {
        const res = await batchRegradeSubmissionsWithAi({
          teacherId,
          exam: activeExam,
          targetSubmissions: targetBatchSubs,
          allExamSubmissions: allExamSubs,
          customBarem: batchCustomBarem,
          alsoAnalyzeAfterRegrade: batchAlsoAnalyze,
          overwriteComment: batchOverwriteComment,
          syncParentMessages: batchSyncMessages,
          existingMessages: parentMessages,
          shouldAbort: () => batchAbortRef.current,
          onProgress: (p) => setBatchProgress(p),
        });
        setBatchResult(res);
        setBatchPanelMode('none');
      } catch (err) {
        setSubActionError(
          err instanceof Error ? err.message : 'Lỗi khi chấm lại hàng loạt bằng AI.'
        );
      } finally {
        setBatchRunning(false);
        setBatchProgress(null);
      }
    };

    const handleRunBatchAnalyze = async () => {
      if (targetBatchSubs.length === 0 || batchRunning) return;
      batchAbortRef.current = false;
      setBatchRunning(true);
      setBatchResult(null);
      setSubActionError(null);
      setBatchProgress({
        completed: 0,
        total: targetBatchSubs.length,
        currentStudentName: targetBatchSubs[0].studentName,
        phase: 'analyzing',
      });
      try {
        const res = await batchAnalyzeSubmissionsWithAi({
          teacherId,
          exam: activeExam,
          targetSubmissions: targetBatchSubs,
          allExamSubmissions: allExamSubs,
          overwriteComment: batchOverwriteComment,
          syncParentMessages: batchSyncMessages,
          existingMessages: parentMessages,
          shouldAbort: () => batchAbortRef.current,
          onProgress: (p) => setBatchProgress(p),
        });
        setBatchResult(res);
        setBatchPanelMode('none');
      } catch (err) {
        setSubActionError(
          err instanceof Error ? err.message : 'Lỗi khi phân tích hàng loạt bằng AI.'
        );
      } finally {
        setBatchRunning(false);
        setBatchProgress(null);
      }
    };

    const handleSyncSubsWithExam = async (subsToSync: Submission[]) => {
      if (subsToSync.length === 0 || syncingExamId) return;
      setSyncingExamId(activeExam.id);
      setSubActionError(null);
      setSyncNotice(null);
      try {
        const count = await regradeExamSubmissions(subsToSync, activeExam.questions);
        setSyncNotice(
          `Đã cập nhật lại điểm & thang điểm cho ${count} bài đã nộp theo đáp án mới nhất của đề.`
        );
      } catch (err) {
        setSubActionError(extractFriendlyFirestoreError(err));
      } finally {
        setSyncingExamId(null);
      }
    };

    const allIntegritySelected =
      integritySubs.length > 0 && integritySubs.every((s) => selectedSubIds.has(s.id));

    return (
      <div className="space-y-4">
        {/* FIXED TOP HEADER CARD */}
        <header className="bg-white border border-[#DAE5E0] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_1px_2px_rgba(10,54,44,0.03)]">
          {/* Top Breadcrumb + Action Buttons */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <button
                type="button"
                onClick={() => onSelectExam(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A615A] hover:text-[#0F4C3F] transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Danh sách đề</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-2xl font-semibold text-[#0D221D] tracking-tight">
                  {activeExam.title}
                </h1>
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeExam.examCode)}
                  title="Sao chép mã đề"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border border-[#EAD8A6] bg-[#FDF8EB] font-mono text-xs font-semibold text-[#8A630D] hover:bg-[#FAF1D6] cursor-pointer shrink-0"
                >
                  <span>{activeExam.examCode}</span>
                  {copiedCode === activeExam.examCode ? (
                    <Check className="w-3 h-3 text-[#0F6D4F]" />
                  ) : (
                    <Copy className="w-3 h-3 text-[#B0831A]" />
                  )}
                </button>
              </div>

              <div className="text-xs text-[#4A615A] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                <span className="font-semibold text-[#0F4C3F]">
                  {formatGradeLabel(inferExamGrade(activeExam, classes))}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeExam.subject}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeExam.activeQuestionCount &&
                  activeExam.activeQuestionCount < activeExam.questions.length
                    ? `${activeExam.activeQuestionCount}/${activeExam.questions.length} câu ngẫu nhiên`
                    : `${activeExam.questionCount} câu`}
                </span>
                {(activeExam.shuffleQuestions || activeExam.shuffleOptions) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#8A630D] font-medium">
                      {[
                        activeExam.shuffleQuestions ? 'Đảo câu' : '',
                        activeExam.shuffleOptions ? 'Đảo đáp án' : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{activeExam.durationMinutes} phút</span>
                <span aria-hidden="true">·</span>
                {assignedLabels.length > 0 ? (
                  <span className="font-medium text-[#0F4C3F]">
                    Giao cho: Lớp {assignedLabels.join(', ')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openQuickAssignModal(activeExam)}
                    className="font-semibold text-[#B45309] hover:underline cursor-pointer"
                  >
                    Chưa giao lớp nào (Bấm để giao)
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingQuestionId(null);
                  setEditingExam(activeExam);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-[#0D221D] text-xs font-semibold hover:border-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#0F4C3F]" />
                <span>Sửa đề &amp; đáp án</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPhotoGrader(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] text-[#8A630D] text-xs font-semibold hover:bg-[#FAF1D6] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#B0831A]" />
                <span>Chấm ảnh chụp bằng AI</span>
              </button>

              <button
                type="button"
                onClick={() => openQuickAssignModal(activeExam)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0D221D] hover:border-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[#8A630D]" />
                <span>Mã đề &amp; Giao lớp</span>
              </button>

              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0F4C3F] bg-[#EFF7F3] text-xs font-semibold text-[#0F4C3F] hover:bg-[#DCECE4] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#0F4C3F]" />
                <span>Xuất Excel</span>
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                title="Xuất bảng điểm CSV"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs font-medium text-[#3A524A] hover:bg-[#F8FAF9] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#597169]" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          {/* Quick Stats Strip + Pending AI / Sync Banner */}
          <div className="pt-3 border-t border-[#EDF3F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tabular-nums">
              <div className="inline-flex items-center gap-1.5 text-[#0D221D]">
                <BarChart3 className="w-3.5 h-3.5 text-[#597169]" />
                <span className="font-semibold text-sm">{totalSubs}</span>
                <span className="text-[#4A615A]">
                  {classFilter === 'all' ? 'Bài đã nộp' : `Bài (Lớp ${classFilter})`}
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-[#0D221D]">
                <Star className="w-3.5 h-3.5 text-[#C89B2B]" />
                <span className="text-[#4A615A]">ĐTB:</span>
                <span className="font-semibold text-sm text-[#0A362C]">
                  {scoredSubCount > 0 ? avgScore10.toFixed(2) : '—'}
                  {scoredSubCount > 0 ? '/10' : ''}
                </span>
                {scoredSubCount > 0 && Math.abs(avgRawMax - 10) > 0.01 && (
                  <span className="text-[11px] text-[#7A580B]">
                    (gốc {formatScore(avgRawScore)}/{formatScore(avgRawMax)})
                  </span>
                )}
              </div>

              <div className="inline-flex items-center gap-1.5 text-[#0D221D]">
                <TrendingUp className="w-3.5 h-3.5 text-[#0F6D4F]" />
                <span className="text-[#4A615A]">Tỉ lệ đạt:</span>
                <span className="font-semibold text-sm text-[#0F6D4F]">
                  {scoredSubCount > 0 ? `${passRate}%` : '—'}
                </span>
                <span className="text-[#597169]">
                  ({passCount}/{scoredSubCount} em có điểm)
                </span>
              </div>

              {pendingEssay > 0 && (
                <div className="inline-flex items-center gap-1.5 text-[#8A630D]">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#C89B2B]" />
                  <span className="font-semibold">{pendingEssay} bài chờ AI chấm</span>
                </div>
              )}

              {classFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setClassFilter('all')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#EAD8A6] bg-[#FDF8EB] text-[11px] font-semibold text-[#8A630D] hover:bg-[#FAF1D6] cursor-pointer"
                >
                  <span>Đang lọc Lớp {classFilter}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {outOfSyncSubs.length > 0 && (
                <button
                  type="button"
                  disabled={syncingExamId === activeExam.id}
                  onClick={() => void handleSyncSubsWithExam(outOfSyncSubs)}
                  title="Tính lại điểm theo đáp án/thang điểm mới của đề"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] text-xs font-semibold text-[#8A630D] hover:bg-[#FAF1D6] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      syncingExamId === activeExam.id ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {syncingExamId === activeExam.id
                      ? 'Đang cập nhật...'
                      : `Cập nhật điểm (${outOfSyncSubs.length})`}
                  </span>
                </button>
              )}

              {pendingEssaySubs.length > 0 && (
                <button
                  type="button"
                  disabled={batchRunning}
                  onClick={() => {
                    setExamDetailTab('submissions');
                    void handleRunBatchGradePendingEssays();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] disabled:opacity-60 whitespace-nowrap cursor-pointer shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#E5C665]" />
                  <span>
                    {batchRunning
                      ? 'Đang chạy AI chấm...'
                      : `Chấm AI ngay (${pendingEssaySubs.length})`}
                  </span>
                </button>
              )}
            </div>
          </div>

          {syncNotice && (
            <div className="p-3 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] text-xs text-[#0A362C] flex items-center justify-between gap-2">
              <span className="font-semibold">{syncNotice}</span>
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </header>

        {/* 4 HORIZONTAL TABS (Instant Switch) */}
        <nav
          aria-label="Phân khu chi tiết đề thi"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        >
          {(
            [
              {
                id: 'submissions' as const,
                label: `Bài nộp & Chấm điểm (${totalSubs})`,
                icon: Edit3,
              },
              {
                id: 'classes' as const,
                label: `Thống kê theo lớp (${assignedOrSubmittedClassCount})`,
                icon: BarChart3,
              },
              {
                id: 'knowledge' as const,
                label: 'Phân tích kiến thức & Câu hỏi',
                icon: Target,
              },
              {
                id: 'integrity' as const,
                label: `Giám sát đối phó (${flaggedBehaviorCount})`,
                icon: ShieldAlert,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = examDetailTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setExamDetailTab(tab.id)}
                className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#E5B53B] border-[#C89B2B] text-[#0D221D] shadow-2xs'
                    : 'bg-white border-[#DAE5E0] text-[#3A524A] hover:border-[#0F4C3F] hover:text-[#0D221D]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active
                      ? 'text-[#0D221D]'
                      : tab.id === 'integrity' && cohortEffort.perfunctoryCount > 0
                        ? 'text-[#B91C1C]'
                        : 'text-[#597169]'
                  }`}
                />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* TAB 1 (DEFAULT): BÀI NỘP & CHẤM ĐIỂM */}
        {examDetailTab === 'submissions' && (
          <section className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(10,54,44,0.03)]">
            {/* Toolbar: Title + Class filter + Search */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
                  Bài nộp &amp; Chấm điểm
                </h2>
                <p className="text-xs text-[#597169] mt-0.5">
                  Tick chọn từng bài hoặc chạy tuần tự AI chấm tự luận &amp; nhận xét ngắn gọn.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {classOptions.length > 0 && (
                  <select
                    aria-label="Lọc bài nộp theo lớp"
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-medium text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                  >
                    <option value="all">Tất cả các lớp ({allExamSubs.length})</option>
                    {classOptions.map((c) => (
                      <option key={c} value={c}>
                        Lớp {c}
                      </option>
                    ))}
                  </select>
                )}

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#698078] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchSub}
                    onChange={(e) => setSearchSub(e.target.value)}
                    placeholder="Tìm tên học sinh, mã HS..."
                    aria-label="Tìm tên học sinh hoặc mã học sinh"
                    className="pl-8 pr-7 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] focus:bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] w-52"
                  />
                  {searchSub && (
                    <button
                      type="button"
                      onClick={() => setSearchSub('')}
                      aria-label="Xóa từ khóa tìm học sinh"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#597169] hover:text-[#0D221D] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Status Filter Chips + Batch Action Buttons */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-1 border-t border-[#EDF3F0]">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    { id: 'all', label: `Tất cả (${examSubs.length})` },
                    { id: 'pending_essay', label: `Chờ AI chấm (${pendingEssay})` },
                    { id: 'graded', label: `Đã chấm (${gradedEssayCount})` },
                  ] as const
                ).map((chip) => {
                  const active = statusFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setStatusFilter(chip.id)}
                      className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                        active
                          ? chip.id === 'pending_essay'
                            ? 'bg-[#D9A326] border-[#C89B2B] text-[#0D221D]'
                            : 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                          : 'bg-[#F8FAF9] border-[#DAE5E0] text-[#3A524A] hover:bg-[#EFF7F3]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {offlineRosterRows.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOfflineCheckError(null);
                      setOfflineCheckFilter(missingRosterCount > 0 ? 'missing' : 'all');
                      setShowOfflineCheckoffModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0F4C3F] bg-[#EFF7F3] text-[#0F4C3F] text-xs font-semibold hover:bg-[#DCECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>
                      Điểm danh / Tích làm ngoài
                      {missingRosterCount > 0
                        ? ` (${missingRosterCount} chưa nộp)`
                        : offlineCheckedCount > 0
                          ? ` (${offlineCheckedCount} ngoài HT)`
                          : ''}
                    </span>
                  </button>
                )}

                {filteredSubs.length > 0 && (
                  <>
                    <button
                      type="button"
                      disabled={batchRunning}
                      onClick={() => {
                        setBatchResult(null);
                        setBatchPanelMode((m) => (m === 'regrade' ? 'none' : 'regrade'));
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                        batchPanelMode === 'regrade'
                          ? 'bg-[#B0831A] border-[#9A7113] text-white'
                          : 'bg-[#FDF8EB] border-[#EAD8A6] text-[#8A630D] hover:bg-[#FAF1D6]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        AI chấm hàng loạt (
                        {selectedSubIds.size > 0
                          ? `${selectedSubIds.size} bài chọn`
                          : `${filteredSubs.length} bài`}
                        )
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={batchRunning}
                      onClick={() => {
                        setBatchResult(null);
                        setBatchPanelMode((m) => (m === 'analyze' ? 'none' : 'analyze'));
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                        batchPanelMode === 'analyze'
                          ? 'bg-[#0F4C3F] border-[#0A362C] text-white'
                          : 'bg-[#EFF7F3] border-[#C5DDD3] text-[#0F4C3F] hover:bg-[#DCECE4]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        Phân tích AI (
                        {selectedSubIds.size > 0
                          ? `${selectedSubIds.size} bài chọn`
                          : `${filteredSubs.length} bài`}
                        )
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={syncingExamId === activeExam.id || batchRunning}
                      onClick={() => void handleSyncSubsWithExam(targetBatchSubs)}
                      title="Tính lại điểm các bài đã nộp theo đáp án và thang điểm hiện tại của đề"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          syncingExamId === activeExam.id ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Cập nhật điểm</span>
                    </button>
                  </>
                )}

                {onOpenAiKeySettings && (
                  <button
                    type="button"
                    onClick={onOpenAiKeySettings}
                    title="Dán hoặc cập nhật khóa Gemini API (AIzaSy...) trực tiếp"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#B0831A]" />
                    <span>Cài đặt khóa AI</span>
                  </button>
                )}

                {selectedSubIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-semibold hover:bg-[#FEE2E2] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xoá đã chọn ({selectedSubIds.size})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Batch AI Options Strip */}
            {batchPanelMode !== 'none' && !batchRunning && targetBatchSubs.length > 0 && (
              <div className="p-4 rounded-xl border border-[#C5DDD3] bg-[#F8FAF9] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0D221D] flex items-center gap-1.5">
                      {batchPanelMode === 'regrade' ? (
                        <>
                          <Sparkles className="w-4 h-4 text-[#B0831A]" />
                          <span>
                            AI chấm hàng loạt cho {targetBatchSubs.length} bài nộp
                          </span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-[#0F4C3F]" />
                          <span>
                            Phân tích &amp; tạo nhận xét ngắn gọn bằng AI cho {targetBatchSubs.length} bài nộp
                          </span>
                        </>
                      )}
                    </h3>
                    <p className="text-xs text-[#597169] mt-0.5">
                      {batchPanelMode === 'regrade'
                        ? 'Tính lại điểm trắc nghiệm/Đúng-Sai/điền số theo đáp án mới nhất, đồng thời chạy tuần tự từng bài một (nghỉ 1,5 giây) để AI chấm tự luận/ảnh theo barem và lưu ngay điểm + nhận xét.'
                        : 'AI đối chiếu thời gian từng câu, tỉ lệ đúng của lớp và dấu hiệu đối phó để lưu phân tích chi tiết và lời phê ngắn gọn (1–2 câu).'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBatchPanelMode('none')}
                    className="p-1 rounded-lg text-[#597169] hover:text-[#0D221D] cursor-pointer"
                    aria-label="Đóng bảng tùy chọn AI"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {batchPanelMode === 'regrade' && (
                  <div>
                    <label className="block text-xs font-medium text-[#3A524A] mb-1">
                      Ghi chú barem chấm tự luận bổ sung (tuỳ chọn)
                    </label>
                    <input
                      type="text"
                      value={batchCustomBarem}
                      onChange={(e) => setBatchCustomBarem(e.target.value)}
                      placeholder="VD: Thiếu đơn vị trừ 0.25đ; chấp nhận làm tròn 2 chữ số thập phân..."
                      className="w-full px-3 py-2 rounded-xl border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#3A524A]">
                  {batchPanelMode === 'regrade' && (
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={batchAlsoAnalyze}
                        onChange={(e) => setBatchAlsoAnalyze(e.target.checked)}
                        className="rounded border-[#CEDCD6] accent-[#0F4C3F]"
                      />
                      <span>Kèm phân tích học lực toàn bài bằng AI</span>
                    </label>
                  )}
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={batchOverwriteComment}
                      onChange={(e) => setBatchOverwriteComment(e.target.checked)}
                      className="rounded border-[#CEDCD6] accent-[#0F4C3F]"
                    />
                    <span>Cập nhật lời phê ngắn gọn mới (dưới 195 ký tự)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={batchSyncMessages}
                      onChange={(e) => setBatchSyncMessages(e.target.checked)}
                      className="rounded border-[#CEDCD6] accent-[#0F4C3F]"
                    />
                    <span>Đồng bộ sẵn vào Tin nhắn phụ huynh</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setBatchPanelMode('none')}
                    className="px-3.5 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs font-medium text-[#4A615A] hover:bg-[#EFF7F3] cursor-pointer"
                  >
                    Huỷ
                  </button>
                  <button
                    type="button"
                    onClick={
                      batchPanelMode === 'regrade'
                        ? handleRunBatchRegrade
                        : handleRunBatchAnalyze
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#E5C665]" />
                    <span>
                      {batchPanelMode === 'regrade'
                        ? `Bắt đầu chấm lại (${targetBatchSubs.length} bài)`
                        : `Bắt đầu phân tích (${targetBatchSubs.length} bài)`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Live Batch AI Progress */}
            {batchRunning && batchProgress && (
              <div className="p-4 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-semibold text-[#7A580B]">
                    {batchProgress.phase === 'regrading'
                      ? 'Đang AI chấm hàng loạt'
                      : 'Đang AI phân tích hàng loạt'}{' '}
                    (tuần tự từng bài, nghỉ 1,5s): {batchProgress.completed}/
                    {batchProgress.total} bài
                    {batchProgress.currentStudentName
                      ? ` — ${batchProgress.currentStudentName}`
                      : ''}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-semibold text-[#7A580B] tabular-nums">
                      {batchProgress.total > 0
                        ? Math.round((batchProgress.completed / batchProgress.total) * 100)
                        : 100}
                      %
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        batchAbortRef.current = true;
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#EAD8A6] bg-white text-[#8A630D] font-semibold hover:bg-[#FAF1D6] cursor-pointer"
                    >
                      <Square className="w-3 h-3" />
                      <span>Dừng lại</span>
                    </button>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-[#F3E6C3] overflow-hidden">
                  <div
                    className="h-full bg-[#0F4C3F] transition-all duration-300"
                    style={{
                      width: `${
                        batchProgress.total > 0
                          ? Math.max(
                              4,
                              Math.round((batchProgress.completed / batchProgress.total) * 100)
                            )
                          : 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Batch Result Banner */}
            {batchResult && !batchRunning && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                  batchResult.failedItems.length > 0
                    ? 'bg-[#FDF8EB] border-[#EAD8A6] text-[#7A580B]'
                    : 'bg-[#EFF7F3] border-[#C5DDD3] text-[#0A362C]'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-semibold">
                    {batchResult.aborted
                      ? `Đã dừng sớm — hoàn tất ${batchResult.succeededCount} bài.`
                      : `Hoàn tất xử lý AI cho ${batchResult.succeededCount} bài nộp (tuần tự từng bài).`}
                    {batchResult.groqFallbackCount && batchResult.groqFallbackCount > 0
                      ? ` (${batchResult.groqFallbackCount} bài dạng chữ đã tự động chuyển sang Groq dự phòng do hết lượt Gemini)`
                      : ''}
                  </div>
                  {batchResult.failedItems.length > 0 && (
                    <div className="text-[#991B1B] flex flex-wrap items-center gap-2">
                      <span>
                        Chưa xử lý được {batchResult.failedItems.length} bài:{' '}
                        {batchResult.failedItems
                          .map((f) => `${f.studentName} (${f.error})`)
                          .join('; ')}
                      </span>
                      {onOpenAiKeySettings && (
                        <button
                          type="button"
                          onClick={onOpenAiKeySettings}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#FECACA] text-[#991B1B] font-semibold hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>Cài đặt khóa AI</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setBatchResult(null)}
                  className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {confirmBulkDelete && selectedSubIds.size > 0 && (
              <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#991B1B]">
                <span>
                  Xác nhận xoá <strong>{selectedSubIds.size}</strong> bài nộp đã chọn để thu số liệu chuẩn? Điểm TB, biểu đồ phân bố và thống kê từng câu sẽ tự động tính lại.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={handleBulkDeleteSubs}
                    className="px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white font-semibold hover:bg-[#991B1B] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    {bulkDeleting ? 'Đang xoá...' : 'Xác nhận xoá'}
                  </button>
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={() => setConfirmBulkDelete(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#FECACA] bg-white text-[#991B1B] font-medium hover:bg-[#FEF2F2] whitespace-nowrap cursor-pointer"
                  >
                    Huỷ
                  </button>
                </div>
              </div>
            )}

            {subActionError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {subActionError}
              </div>
            )}

            {filteredSubs.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#597169]">
                Chưa có bài nộp nào khớp bộ lọc.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DAE5E0] text-[11px] font-semibold text-[#597169] uppercase tracking-wider">
                      <th className="py-3 pr-3 w-8">
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả bài nộp đang hiển thị"
                          checked={allFilteredSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSubIds(new Set(filteredSubs.map((s) => s.id)));
                            } else {
                              setSelectedSubIds(new Set());
                              setConfirmBulkDelete(false);
                            }
                          }}
                          className="rounded border-[#CEDCD6] accent-[#0F4C3F] cursor-pointer"
                        />
                      </th>
                      <th className="py-3 pr-4">Họ tên</th>
                      <th className="py-3 pr-4">Lớp</th>
                      <th className="py-3 pr-4">Thời gian</th>
                      <th className="py-3 pr-4">Cảnh báo / Vi phạm</th>
                      <th className="py-3 pr-4">Điểm / Trạng thái</th>
                      <th className="py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF3F0] text-sm">
                    {filteredSubs.map((sub) => {
                      const isOfflineSub = isOfflineCheckedSubmission(sub);
                      const isOfflineNoScore = isOfflineNoScoreSubmission(sub);
                      const fastCount = isOfflineSub
                        ? 0
                        : sub.answers.filter(
                            (a) => a.timeSpentSeconds > 0 && a.timeSpentSeconds < 5
                          ).length;
                      const eff = isOfflineSub ? undefined : cohortEffort.bySubmissionId.get(sub.id);
                      const isChecked = selectedSubIds.has(sub.id);
                      const isConfirming = confirmDeleteSubId === sub.id;
                      const isDeleting = deletingSubId === sub.id;
                      return (
                        <tr
                          key={sub.id}
                          onClick={() =>
                            isOfflineSub
                              ? openEditOfflineSubModal(sub)
                              : onSelectSubmission(sub.id)
                          }
                          className={`transition-colors cursor-pointer ${
                            isChecked ? 'bg-[#EFF7F3]' : 'hover:bg-[#F8FAF9]'
                          }`}
                        >
                          <td
                            className="py-3 pr-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Chọn bài của ${sub.studentName}`}
                              checked={isChecked}
                              onChange={(e) => {
                                setSelectedSubIds((prev) => {
                                  const next = new Set(prev);
                                  if (e.target.checked) next.add(sub.id);
                                  else next.delete(sub.id);
                                  if (next.size === 0) setConfirmBulkDelete(false);
                                  return next;
                                });
                              }}
                              className="rounded border-[#CEDCD6] accent-[#0F4C3F] cursor-pointer"
                            />
                          </td>
                          <td className="py-3 pr-4 font-medium text-[#0D221D]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{sub.studentName}</span>
                              {eff && eff.level === 'perfunctory' && (
                                <span
                                  title={eff.reasons.join(' • ')}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B91C1C]"
                                >
                                  <ShieldAlert className="w-3 h-3" /> Đối phó ({eff.riskScore}%)
                                </span>
                              )}
                              {eff && eff.level === 'watch' && (
                                <span
                                  title={eff.reasons.join(' • ')}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8A630D]"
                                >
                                  <AlertTriangle className="w-3 h-3" /> Lưu ý
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#597169] mt-0.5">
                              {sub.studentCode && (
                                <span className="font-mono">Mã HS: {sub.studentCode}</span>
                              )}
                              {isOfflineSub ? (
                                <span className="text-[#0F6D4F] font-medium">
                                  Đã làm ngoài hệ thống
                                </span>
                              ) : (
                                sub.aiAnalysis?.trim() && (
                                  <span className="text-[#0F6D4F] font-medium">
                                    Đã phân tích AI
                                  </span>
                                )
                              )}
                            </div>
                            {sub.teacherComment?.trim() && (
                              <div
                                title={sub.teacherComment}
                                className="text-[11px] text-[#4A615A] truncate max-w-xs mt-0.5"
                              >
                                {sub.teacherComment}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#4A615A] whitespace-nowrap">
                            {sub.className || '—'}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-[#3A524A] tabular-nums whitespace-nowrap">
                            {isOfflineSub ? 'Ngoài HT' : formatDurationMMSS(sub.durationSeconds)}
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            {isOfflineSub ? (
                              <span className="text-[#0F6D4F] font-medium">GV tích xác nhận</span>
                            ) : eff && eff.reasons.length > 0 ? (
                              <span
                                className={
                                  eff.level === 'perfunctory'
                                    ? 'text-[#B91C1C] font-medium'
                                    : 'text-[#8A630D]'
                                }
                              >
                                {eff.reasons[0]}
                              </span>
                            ) : sub.violationCount > 3 ? (
                              <span className="text-[#B91C1C] font-semibold">
                                {sub.violationCount} vi phạm · Ép buộc nộp
                              </span>
                            ) : sub.violationCount > 0 ? (
                              <span className="text-[#8A630D] font-medium">
                                {sub.violationCount} vi phạm
                              </span>
                            ) : fastCount > 0 ? (
                              <span className="text-[#8A630D]">
                                {fastCount} câu &lt;5s
                              </span>
                            ) : (
                              <span className="text-[#0F6D4F]">Nghiêm túc</span>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs font-semibold tabular-nums text-[#0D221D] whitespace-nowrap">
                            {isOfflineNoScore ? (
                              <div className="space-y-0.5">
                                <div className="inline-flex items-center gap-1 text-[#0F4C3F]">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Đã làm (Ngoài HT)</span>
                                </div>
                                <div className="text-[11px] font-normal text-[#597169]">
                                  Chưa nhập điểm
                                </div>
                              </div>
                            ) : isOfflineSub ? (
                              <div className="space-y-0.5">
                                <div>
                                  {formatScore(sub.totalScore)}/{formatScore(sub.maxScore)}
                                </div>
                                <div className="text-[11px] font-medium text-[#0F6D4F]">
                                  ✓ Ngoài hệ thống
                                </div>
                              </div>
                            ) : sub.status === 'pending_essay' ? (
                              <div className="space-y-0.5">
                                <div className="inline-flex items-center gap-1 text-[#8A630D]">
                                  <Clock className="w-3 h-3" />
                                  <span>Chờ AI chấm</span>
                                </div>
                                <div className="text-[11px] font-normal text-[#597169]">
                                  Tạm tính: {formatScore(sub.totalScore)}/{formatScore(sub.maxScore)}
                                </div>
                              </div>
                            ) : (
                              <span>
                                {formatScore(sub.totalScore)}/{formatScore(sub.maxScore)}
                              </span>
                            )}
                          </td>
                          <td
                            className="py-3 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isConfirming ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => handleDeleteSingleSub(sub.id)}
                                  className="px-2.5 py-1 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                                >
                                  {isDeleting ? 'Đang xoá...' : 'Xoá'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => setConfirmDeleteSubId(null)}
                                  className="px-2 py-1 rounded-lg border border-[#CEDCD6] bg-white text-xs font-medium text-[#4A615A] hover:bg-[#F8FAF9] whitespace-nowrap cursor-pointer"
                                >
                                  Huỷ
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isOfflineSub
                                      ? openEditOfflineSubModal(sub)
                                      : onSelectSubmission(sub.id)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap cursor-pointer"
                                >
                                  {isOfflineSub ? (
                                    <>
                                      <Edit3 className="w-3 h-3" />
                                      <span>Nhập điểm / Sửa</span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3 h-3" />
                                      <span>Xem bài</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSubActionError(null);
                                    setConfirmDeleteSubId(sub.id);
                                  }}
                                  title={isOfflineSub ? 'Bỏ tích đã làm' : 'Xoá bài làm này'}
                                  aria-label={isOfflineSub ? 'Bỏ tích đã làm' : 'Xoá bài làm này'}
                                  className="p-1.5 rounded-lg text-[#597169] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: THỐNG KÊ THEO LỚP */}
        {examDetailTab === 'classes' && (
          <ClassStatsSection
            teacherId={teacherId}
            title={`Thống kê điểm theo từng lớp — ${activeExam.title}`}
            subtitle="Mặc định hiển thị các lớp đã được giao đề hoặc đã có bài nộp. Bấm «Lọc lớp» để lọc số liệu ở các tab khác."
            classes={classes}
            submissions={allExamSubs}
            activeClassFilter={classFilter}
            onSelectClassFilter={setClassFilter}
            exportPrefix={activeExam.examCode}
            assignedClassIds={activeExam.assignedClassIds}
            assignedClassNames={activeExam.assignedClassNames}
            filterAssignedByDefault
          />
        )}

        {/* TAB 3: PHÂN TÍCH KIẾN THỨC & CÂU HỎI */}
        {examDetailTab === 'knowledge' && (
          <div className="space-y-5">
            {/* Charts Row: Phân bố điểm + Điểm trung bình theo phần */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Chart 1: Phân bố điểm */}
              <div className="lg:col-span-7 bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(10,54,44,0.03)]">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
                    Phân bố điểm
                  </h2>
                  <p className="text-xs text-[#597169] mt-0.5">
                    Số học sinh theo mức phần trăm điểm đạt được
                  </p>
                </div>

                <div className="h-52 flex items-stretch gap-3 pt-2">
                  <div className="flex flex-col justify-between text-[11px] text-[#597169] tabular-nums pb-7 text-right w-7 shrink-0">
                    <span>{yAxisMax}</span>
                    <span>{yAxisStep * 3}</span>
                    <span>{yAxisStep * 2}</span>
                    <span>{yAxisStep}</span>
                    <span>0</span>
                  </div>

                  <div className="flex-1 flex flex-col">
                    <div className="relative flex-1 flex items-end justify-around gap-3 border-b border-[#DAE5E0] px-2">
                      {[0, 25, 50, 75, 100].map((topPct) => (
                        <div
                          key={topPct}
                          style={{ top: `${topPct}%` }}
                          className="absolute left-0 right-0 border-t border-dashed border-[#E6EEEA] pointer-events-none"
                        />
                      ))}

                      {buckets.map((b) => {
                        const heightPct =
                          yAxisMax > 0 ? Math.round((b.count / yAxisMax) * 100) : 0;
                        return (
                          <div
                            key={b.label}
                            className="relative z-10 flex-1 max-w-14 h-full flex flex-col justify-end items-center group"
                          >
                            <div className="text-[11px] font-semibold text-[#0F4C3F] mb-1 opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                              {b.count} em
                            </div>
                            <div
                              style={{
                                height: b.count > 0 ? `${Math.max(heightPct, 6)}%` : '0%',
                              }}
                              className="w-full bg-[#0F4C3F] rounded-t-lg transition-all duration-200 group-hover:bg-[#0A362C]"
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-around gap-3 pt-2.5 text-xs text-[#4A615A]">
                      {buckets.map((b) => (
                        <span key={b.label} className="flex-1 text-center truncate">
                          {b.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Chart 2: Điểm trung bình theo phần */}
              <div className="lg:col-span-5 bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(10,54,44,0.03)]">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
                    Điểm trung bình theo phần
                  </h2>
                  <p className="text-xs text-[#597169] mt-0.5">
                    Phần nào cả lớp còn yếu nhất
                  </p>
                </div>

                <div className="h-52 flex items-stretch gap-3 pt-2">
                  <div className="flex flex-col justify-between text-[11px] text-[#597169] tabular-nums pb-7 text-right w-9 shrink-0">
                    <span>100%</span>
                    <span>75%</span>
                    <span>50%</span>
                    <span>25%</span>
                    <span>0%</span>
                  </div>

                  <div className="flex-1 flex flex-col">
                    <div className="relative flex-1 flex items-end justify-around gap-4 border-b border-[#DAE5E0] px-2">
                      {[0, 25, 50, 75, 100].map((topPct) => (
                        <div
                          key={topPct}
                          style={{ top: `${topPct}%` }}
                          className="absolute left-0 right-0 border-t border-dashed border-[#E6EEEA] pointer-events-none"
                        />
                      ))}

                      {partStats.map((part) => (
                        <div
                          key={part.label}
                          className="relative z-10 flex-1 max-w-14 h-full flex flex-col justify-end items-center group"
                        >
                          <div className="text-[11px] font-semibold text-[#8A630D] mb-1 tabular-nums">
                            {part.hasQuestions ? `${part.pct}%` : '—'}
                          </div>
                          <div
                            style={{
                              height: part.hasQuestions
                                ? `${Math.max(part.pct, 4)}%`
                                : '0%',
                            }}
                            className="w-full bg-gradient-to-t from-[#B0831A] to-[#D6AE45] rounded-t-lg transition-all duration-200 group-hover:from-[#8A630D] group-hover:to-[#C89B2B]"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-around gap-4 pt-2.5 text-xs text-[#4A615A]">
                      {partStats.map((part) => (
                        <span key={part.label} className="flex-1 text-center truncate">
                          {part.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Weak Knowledge & Cognitive Level Analytics */}
            {examSubs.length > 0 && weakKnowledge.totalSamples > 0 && (
              <section className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(10,54,44,0.03)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
                      Chuyên đề kiến thức yếu &amp; Mức độ nhận thức
                    </h2>
                    <p className="text-xs text-[#597169] mt-0.5">
                      Tổng hợp từ {examSubs.length} bài đã nộp để tập trung ôn tập đúng trọng tâm bị hổng.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Tải báo cáo Excel</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#597169]">
                      Chuyên đề cần củng cố (xếp từ yếu nhất)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {weakKnowledge.weakTopics.slice(0, 6).map((wt) => {
                        const barColor =
                          wt.avgEarnedPct >= 75
                            ? 'bg-[#0F6D4F]'
                            : wt.avgEarnedPct >= 50
                              ? 'bg-[#C89B2B]'
                              : 'bg-[#DC2626]';
                        return (
                          <div
                            key={wt.topic}
                            className="p-3 rounded-xl bg-[#F8FAF9] border border-[#E6EEEA] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#0D221D] truncate">
                                {wt.topic}
                              </span>
                              <span className="font-mono font-semibold text-[#0D221D] tabular-nums shrink-0">
                                {wt.avgEarnedPct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#E6EEEA] overflow-hidden">
                              <div
                                style={{ width: `${wt.avgEarnedPct}%` }}
                                className={`h-full rounded-full ${barColor}`}
                              />
                            </div>
                            <div className="text-[11px] text-[#597169] tabular-nums truncate">
                              {wt.wrongOrPartialCount}/{wt.attemptSamples} lượt chưa đạt ·{' '}
                              {wt.questionIndices
                                .slice(0, 5)
                                .map((i) => `C${i}`)
                                .join(', ')}
                              {wt.questionIndices.length > 5 ? '...' : ''}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#597169]">
                      Kết quả theo mức độ nhận thức
                    </div>
                    <div className="space-y-2">
                      {weakKnowledge.cognitiveBreakdown.map((cog) => {
                        const barColor =
                          cog.accuracyPct >= 75
                            ? 'bg-[#0F6D4F]'
                            : cog.accuracyPct >= 50
                              ? 'bg-[#C89B2B]'
                              : 'bg-[#DC2626]';
                        return (
                          <div
                            key={cog.level}
                            className="p-2.5 rounded-xl bg-[#F8FAF9] border border-[#E6EEEA] space-y-1"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#0D221D]">
                                {cog.label}
                              </span>
                              <span className="font-mono font-semibold tabular-nums">
                                {cog.accuracyPct}%{' '}
                                <span className="text-[11px] font-normal text-[#597169]">
                                  ({cog.attemptSamples} lượt)
                                </span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#E6EEEA] overflow-hidden">
                              <div
                                style={{ width: `${cog.accuracyPct}%` }}
                                className={`h-full rounded-full ${barColor}`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Compact 4-5 Column Grid for Per-Question Accuracy */}
            <section className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(10,54,44,0.03)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
                    Tỉ lệ đúng từng câu ({questionStats.length} câu)
                  </h2>
                  <p className="text-xs text-[#597169] mt-0.5">
                    Bấm vào từng ô câu hỏi để xem phân bố đáp án A/B/C/D và tốc độ trả lời chi tiết.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {questionStats.map((item) => {
                  const barColor =
                    item.pct >= 70
                      ? 'bg-[#0F6D4F]'
                      : item.pct >= 45
                        ? 'bg-[#C89B2B]'
                        : 'bg-[#DC2626]';
                  const shortType =
                    item.question.type === 'mcq'
                      ? 'TN'
                      : item.question.type === 'true_false'
                        ? 'Đ/S'
                        : item.question.type === 'short_answer'
                          ? 'TLN'
                          : 'TL';
                  const isSelected = inspectedQuestionId === item.question.id;
                  return (
                    <button
                      key={item.question.id}
                      type="button"
                      onClick={() =>
                        setInspectedQuestionId(isSelected ? null : item.question.id)
                      }
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'bg-[#EFF7F3] border-[#0F4C3F] ring-1 ring-[#0F4C3F]/25'
                          : 'bg-[#F8FAF9] border-[#E6EEEA] hover:border-[#0F4C3F]/50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-[#0D221D] truncate">
                          Câu {item.question.index}{' '}
                          <span className="text-[10px] font-medium text-[#597169]">
                            · {shortType}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                            item.pct >= 70
                              ? 'text-[#0F6D4F]'
                              : item.pct >= 45
                                ? 'text-[#8A630D]'
                                : 'text-[#DC2626]'
                          }`}
                        >
                          {item.pct}%
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-[#E6EEEA] overflow-hidden">
                        <div
                          style={{ width: `${item.pct}%` }}
                          className={`h-full rounded-full ${barColor} transition-all duration-300`}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-1 text-[11px] text-[#597169] tabular-nums">
                        <span>
                          {item.question.type === 'mcq'
                            ? `${item.correctCount}/${item.totalSubs}`
                            : `${item.totalSubs} bài`}
                        </span>
                        <span className="font-mono">
                          {item.avgSec}s
                          {item.fastGuessCount > 0 && (
                            <span className="text-[#8A630D] font-semibold">
                              {' '}
                              · {item.fastGuessCount}&lt;5s
                            </span>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Expanded Single Question Inspector */}
              {inspectedStat && (
                <div className="mt-4 p-5 rounded-2xl bg-[#F8FAF9] border border-[#CEDCD6] space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-[#0F4C3F] uppercase tracking-wider">
                        Chi tiết Câu {inspectedStat.question.index} · {inspectedStat.typeLabel}
                      </div>
                      <MathText
                        text={inspectedStat.question.prompt}
                        className="text-sm text-[#0D221D] mt-1 leading-relaxed whitespace-pre-line"
                      />
                      {inspectedStat.question.imageUrls &&
                        inspectedStat.question.imageUrls.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {inspectedStat.question.imageUrls.map((url, uIdx) => (
                              <img
                                key={uIdx}
                                src={url}
                                alt={`Hình câu ${inspectedStat.question.index}`}
                                className="max-h-36 rounded-lg border border-[#CEDCD6] bg-white object-contain"
                              />
                            ))}
                          </div>
                        )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestionId(inspectedStat.question.id);
                          setEditingExam(activeExam);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#0F4C3F] bg-white text-[#0F4C3F] text-xs font-semibold hover:bg-[#EFF7F3] whitespace-nowrap cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa câu này</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectedQuestionId(null)}
                        className="p-1.5 rounded-lg text-[#597169] hover:bg-[#E6EEEA] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="bg-white border border-[#DAE5E0] rounded-xl p-3">
                      <div className="text-[#597169]">Thời gian TB nhóm làm đúng</div>
                      <div className="font-mono text-lg font-semibold text-[#0F6D4F] mt-0.5 tabular-nums">
                        {formatDurationMMSS(inspectedStat.avgRightSec)}
                      </div>
                    </div>
                    <div className="bg-white border border-[#DAE5E0] rounded-xl p-3">
                      <div className="text-[#597169]">Thời gian TB nhóm làm sai</div>
                      <div className="font-mono text-lg font-semibold text-[#DC2626] mt-0.5 tabular-nums">
                        {formatDurationMMSS(inspectedStat.avgWrongSec)}
                      </div>
                    </div>
                    <div className="bg-white border border-[#DAE5E0] rounded-xl p-3">
                      <div className="text-[#597169]">Số lượt trả lời nhanh (&lt;5s)</div>
                      <div className="font-mono text-lg font-semibold text-[#8A630D] mt-0.5 tabular-nums">
                        {inspectedStat.fastGuessCount} em
                      </div>
                    </div>
                  </div>

                  {inspectedStat.question.type === 'mcq' &&
                    inspectedStat.question.options && (
                      <div className="bg-white border border-[#DAE5E0] rounded-xl p-4 space-y-2.5">
                        <div className="text-xs font-semibold text-[#0D221D]">
                          Phân bố lựa chọn A / B / C / D của cả lớp
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {inspectedStat.question.options.map((optText, oIdx) => {
                            const count = inspectedStat.optionCounts[oIdx] || 0;
                            const pct =
                              inspectedStat.totalSubs > 0
                                ? Math.round((count / inspectedStat.totalSubs) * 100)
                                : 0;
                            const isKey = inspectedStat.question.correctOption === oIdx;
                            return (
                              <div
                                key={oIdx}
                                className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                                  isKey
                                    ? 'border-[#0F6D4F] bg-[#F0FBF6]'
                                    : 'border-[#EBF1EE] bg-[#F8FAF9]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-medium text-[#0D221D] min-w-0">
                                    {OPTION_LETTERS[oIdx]}. <MathText text={optText} inline />
                                  </span>
                                  <span className="font-mono font-semibold tabular-nums shrink-0">
                                    {count} em ({pct}%)
                                  </span>
                                </div>
                                <div className="h-1.5 w-full bg-[#DAE5E0] rounded-full overflow-hidden">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className={`h-full ${
                                      isKey ? 'bg-[#0F6D4F]' : 'bg-[#698078]'
                                    }`}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  <div className="bg-white border border-[#DAE5E0] rounded-xl p-4 space-y-2">
                    <div className="text-xs font-semibold text-[#0D221D]">
                      Chi tiết thời gian &amp; kết quả từng học sinh ở Câu{' '}
                      {inspectedStat.question.index}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto">
                      {inspectedStat.studentBreakdown.map((sb) => (
                        <button
                          key={sb.submissionId}
                          type="button"
                          onClick={() => onSelectSubmission(sb.submissionId)}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#EBF1EE] hover:border-[#0F4C3F] text-xs text-left cursor-pointer"
                        >
                          <span className="font-medium text-[#0D221D] truncate">
                            {sb.studentName}
                          </span>
                          <span className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                            <span
                              className={
                                sb.isFast ? 'text-[#8A630D] font-semibold' : 'text-[#4A615A]'
                              }
                            >
                              {sb.timeSpentSeconds}s{sb.isFast ? '!' : ''}
                            </span>
                            <span
                              className={
                                sb.isCorrect
                                  ? 'text-[#0F6D4F] font-semibold'
                                  : 'text-[#DC2626] font-semibold'
                              }
                            >
                              {sb.score}/{sb.maxScore}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: GIÁM SÁT ĐỐI PHÓ */}
        {examDetailTab === 'integrity' && (
          <section className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(10,54,44,0.03)]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#0D221D] flex items-center gap-2">
                  {cohortEffort.perfunctoryCount > 0 ? (
                    <ShieldAlert className="w-4 h-4 text-[#B91C1C]" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#0F6D4F]" />
                  )}
                  <span>Giám sát hành vi làm bài &amp; phát hiện đối phó</span>
                </h2>
                <p className="text-xs text-[#597169] mt-0.5">
                  Đánh giá dựa trên tốc độ trả lời (&lt;5s/câu), chọn lặp một đáp án, bỏ trống tự luận và số lần thoát màn hình.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {classOptions.length > 0 && (
                  <select
                    aria-label="Lọc giám sát theo lớp"
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-medium text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                  >
                    <option value="all">Tất cả các lớp</option>
                    {classOptions.map((c) => (
                      <option key={c} value={c}>
                        Lớp {c}
                      </option>
                    ))}
                  </select>
                )}

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#698078] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchSub}
                    onChange={(e) => setSearchSub(e.target.value)}
                    placeholder="Tìm tên học sinh, mã HS..."
                    className="pl-8 pr-7 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] focus:bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] w-48"
                  />
                  {searchSub && (
                    <button
                      type="button"
                      onClick={() => setSearchSub('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#597169] hover:text-[#0D221D] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 3 Effort Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() =>
                  setEffortFilter((prev) => (prev === 'perfunctory' ? 'all' : 'perfunctory'))
                }
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  effortFilter === 'perfunctory'
                    ? 'bg-[#FEF2F2] border-[#DC2626]'
                    : 'bg-[#FEF2F2]/50 border-[#FECACA] hover:bg-[#FEF2F2]'
                }`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B91C1C]">
                  Làm bài đối phó
                </div>
                <div className="font-serif text-2xl font-semibold text-[#991B1B] mt-1 tabular-nums">
                  {cohortEffort.perfunctoryCount} bài
                </div>
                <div className="text-[11px] text-[#B91C1C] mt-0.5">
                  Rủi ro cao · Bấm để lọc riêng
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setEffortFilter((prev) => (prev === 'watch' ? 'all' : 'watch'))
                }
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  effortFilter === 'watch'
                    ? 'bg-[#FDF8EB] border-[#C89B2B]'
                    : 'bg-[#FDF8EB]/50 border-[#EAD8A6] hover:bg-[#FDF8EB]'
                }`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A630D]">
                  Cần lưu ý
                </div>
                <div className="font-serif text-2xl font-semibold text-[#7A580B] mt-1 tabular-nums">
                  {cohortEffort.watchCount} bài
                </div>
                <div className="text-[11px] text-[#8A630D] mt-0.5">
                  Có câu &lt;5s hoặc vi phạm nhẹ
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setEffortFilter((prev) => (prev === 'serious' ? 'all' : 'serious'))
                }
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  effortFilter === 'serious'
                    ? 'bg-[#EFF7F3] border-[#0F4C3F]'
                    : 'bg-[#F8FAF9] border-[#DAE5E0] hover:bg-[#EFF7F3]'
                }`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0F6D4F]">
                  Nghiêm túc
                </div>
                <div className="font-serif text-2xl font-semibold text-[#0A362C] mt-1 tabular-nums">
                  {cohortEffort.seriousCount} bài
                </div>
                <div className="text-[11px] text-[#4A615A] mt-0.5">
                  Thời gian &amp; thao tác ổn định
                </div>
              </button>
            </div>

            {/* Effort Filter Chips + Bulk Actions for Perfunctory Cleanup */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#EDF3F0] text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'perfunctory', 'watch', 'serious'] as const).map((lvl) => {
                  const count =
                    lvl === 'all'
                      ? examSubs.length
                      : lvl === 'perfunctory'
                        ? cohortEffort.perfunctoryCount
                        : lvl === 'watch'
                          ? cohortEffort.watchCount
                          : cohortEffort.seriousCount;
                  const label =
                    lvl === 'all'
                      ? 'Tất cả'
                      : lvl === 'perfunctory'
                        ? 'Đối phó'
                        : lvl === 'watch'
                          ? 'Cần lưu ý'
                          : 'Nghiêm túc';
                  const active = effortFilter === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEffortFilter(lvl)}
                      className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer tabular-nums ${
                        active
                          ? lvl === 'perfunctory'
                            ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                            : lvl === 'watch'
                              ? 'bg-[#D9A326] border-[#C89B2B] text-[#0D221D]'
                              : 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                          : 'bg-[#F8FAF9] border-[#DAE5E0] text-[#3A524A] hover:bg-[#EFF7F3]'
                      }`}
                    >
                      {label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {cohortEffort.perfunctoryCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubIds(
                        new Set(cohortEffort.flaggedItems.map((it) => it.submission.id))
                      );
                      setEffortFilter('perfunctory');
                    }}
                    className="px-3 py-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] font-semibold hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    Chọn {cohortEffort.perfunctoryCount} bài đối phó
                  </button>
                )}

                {selectedSubIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#FECACA] bg-[#B91C1C] text-white font-semibold hover:bg-[#991B1B] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xoá {selectedSubIds.size} bài đã chọn</span>
                  </button>
                )}
              </div>
            </div>

            {confirmBulkDelete && selectedSubIds.size > 0 && (
              <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#991B1B]">
                <span>
                  Xác nhận xoá <strong>{selectedSubIds.size}</strong> bài nộp đã chọn để thu số liệu chuẩn?
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={handleBulkDeleteSubs}
                    className="px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white font-semibold hover:bg-[#991B1B] disabled:opacity-60 cursor-pointer"
                  >
                    {bulkDeleting ? 'Đang xoá...' : 'Xác nhận xoá'}
                  </button>
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={() => setConfirmBulkDelete(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#FECACA] bg-white text-[#991B1B] font-medium hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    Huỷ
                  </button>
                </div>
              </div>
            )}

            {integritySubs.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#597169]">
                Không có bài nộp nào thuộc nhóm hành vi đang lọc.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DAE5E0] text-[11px] font-semibold text-[#597169] uppercase tracking-wider">
                      <th className="py-3 pr-3 w-8">
                        <input
                          type="checkbox"
                          aria-label="Chọn tất cả bài đang hiển thị"
                          checked={allIntegritySelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSubIds(new Set(integritySubs.map((s) => s.id)));
                            } else {
                              setSelectedSubIds(new Set());
                              setConfirmBulkDelete(false);
                            }
                          }}
                          className="rounded border-[#CEDCD6] accent-[#0F4C3F] cursor-pointer"
                        />
                      </th>
                      <th className="py-3 pr-4">Học sinh</th>
                      <th className="py-3 pr-4">Lớp</th>
                      <th className="py-3 pr-4">Mức độ</th>
                      <th className="py-3 pr-4">Thời gian / Vi phạm</th>
                      <th className="py-3 pr-4">Dấu hiệu chi tiết</th>
                      <th className="py-3 pr-4">Điểm</th>
                      <th className="py-3 text-right">Xử lý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF3F0] text-xs">
                    {integritySubs.map((sub) => {
                      const eff = cohortEffort.bySubmissionId.get(sub.id);
                      const fastCount = sub.answers.filter(
                        (a) => a.timeSpentSeconds > 0 && a.timeSpentSeconds < 5
                      ).length;
                      const isChecked = selectedSubIds.has(sub.id);
                      const isConfirming = confirmDeleteSubId === sub.id;
                      const isDeleting = deletingSubId === sub.id;

                      return (
                        <tr
                          key={sub.id}
                          onClick={() => onSelectSubmission(sub.id)}
                          className={`transition-colors cursor-pointer ${
                            isChecked ? 'bg-[#EFF7F3]' : 'hover:bg-[#F8FAF9]'
                          }`}
                        >
                          <td
                            className="py-3 pr-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Chọn bài của ${sub.studentName}`}
                              checked={isChecked}
                              onChange={(e) => {
                                setSelectedSubIds((prev) => {
                                  const next = new Set(prev);
                                  if (e.target.checked) next.add(sub.id);
                                  else next.delete(sub.id);
                                  if (next.size === 0) setConfirmBulkDelete(false);
                                  return next;
                                });
                              }}
                              className="rounded border-[#CEDCD6] accent-[#0F4C3F] cursor-pointer"
                            />
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#0D221D]">
                              {sub.studentName}
                            </div>
                            {sub.studentCode && (
                              <div className="font-mono text-[11px] text-[#597169]">
                                Mã HS: {sub.studentCode}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-[#4A615A] whitespace-nowrap">
                            {sub.className || '—'}
                          </td>
                          <td className="py-3 pr-4 whitespace-nowrap font-semibold tabular-nums">
                            {eff?.level === 'perfunctory' ? (
                              <span className="text-[#B91C1C]">
                                Đối phó ({eff.riskScore}%)
                              </span>
                            ) : eff?.level === 'watch' ? (
                              <span className="text-[#8A630D]">
                                Lưu ý ({eff.riskScore}%)
                              </span>
                            ) : (
                              <span className="text-[#0F6D4F]">Nghiêm túc</span>
                            )}
                          </td>
                          <td className="py-3 pr-4 font-mono tabular-nums text-[#3A524A] whitespace-nowrap">
                            <span>{formatDurationMMSS(sub.durationSeconds)}</span>
                            <span className="text-[#9DB0A8]"> · </span>
                            <span>{sub.violationCount} vi phạm</span>
                            {fastCount > 0 && (
                              <>
                                <span className="text-[#9DB0A8]"> · </span>
                                <span className="text-[#8A630D]">{fastCount} câu &lt;5s</span>
                              </>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-[#4A615A] max-w-xs">
                            {eff && eff.reasons.length > 0 ? (
                              <span
                                className={
                                  eff.level === 'perfunctory'
                                    ? 'text-[#B91C1C] font-medium'
                                    : 'text-[#8A630D]'
                                }
                              >
                                {eff.reasons.join(' · ')}
                              </span>
                            ) : (
                              <span className="text-[#597169]">Không có bất thường</span>
                            )}
                          </td>
                          <td className="py-3 pr-4 font-semibold tabular-nums text-[#0D221D] whitespace-nowrap">
                            {formatScore(sub.totalScore)}/{formatScore(sub.maxScore)}
                          </td>
                          <td
                            className="py-3 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isConfirming ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => handleDeleteSingleSub(sub.id)}
                                  className="px-2 py-1 rounded bg-[#B91C1C] text-white font-semibold hover:bg-[#991B1B] cursor-pointer"
                                >
                                  {isDeleting ? 'Đang xoá...' : 'Xoá'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => setConfirmDeleteSubId(null)}
                                  className="px-2 py-1 rounded border border-[#CEDCD6] bg-white text-[#4A615A] cursor-pointer"
                                >
                                  Huỷ
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onSelectSubmission(sub.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CEDCD6] bg-white font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Xem bài</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSubActionError(null);
                                    setConfirmDeleteSubId(sub.id);
                                  }}
                                  title="Xoá bài làm đối phó"
                                  aria-label="Xoá bài làm đối phó"
                                  className="p-1.5 rounded-lg text-[#597169] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {showPhotoGrader && (
          <PhotoEssayGraderModal
            exams={exams}
            onClose={() => setShowPhotoGrader(false)}
          />
        )}

        {editingExam && (
          <ExamEditorModal
            exam={editingExam}
            classes={classes}
            examSubmissions={allExamSubs}
            initialFilter="all"
            initialQuestionId={editingQuestionId}
            onOpenAiKeySettings={onOpenAiKeySettings}
            onClose={() => {
              setEditingExam(null);
              setEditingQuestionId(null);
            }}
          />
        )}

        {renderQuickAssignModal()}

        {/* Modal Điểm danh & Tích học sinh làm bài ngoài hệ thống */}
        {showOfflineCheckoffModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => !batchCheckingOffline && setShowOfflineCheckoffModal(false)}
          >
            <div
              className="bg-white border border-[#DAE5E0] rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[#EBF1EE] flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C3F]">
                    Điểm danh &amp; Tích hoàn thành ngoài hệ thống
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#0D221D]">
                    {activeExam.title}
                  </h3>
                  <p className="text-xs text-[#597169] tabular-nums">
                    Nộp online: <strong className="text-[#0F4C3F]">{onlineRosterCount}</strong> ·
                    GV tích ngoài HT:{' '}
                    <strong className="text-[#0F4C3F]">{offlineCheckedCount}</strong> · Chưa nộp:{' '}
                    <strong className="text-[#B91C1C]">{missingRosterCount}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={batchCheckingOffline}
                  onClick={() => setShowOfflineCheckoffModal(false)}
                  className="p-1.5 rounded-lg text-[#597169] hover:bg-slate-100 cursor-pointer"
                  aria-label="Đóng cửa sổ điểm danh"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 py-3 bg-[#F8FAF9] border-b border-[#EBF1EE] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {(
                      [
                        { id: 'missing', label: `Chưa nộp (${missingRosterCount})` },
                        { id: 'offline', label: `Đã làm ngoài HT (${offlineCheckedCount})` },
                        { id: 'all', label: `Tất cả (${offlineRosterRows.length})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setOfflineCheckFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer tabular-nums ${
                          offlineCheckFilter === tab.id
                            ? 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                            : 'bg-white border-[#DAE5E0] text-[#3A524A] hover:bg-[#EFF7F3]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {visibleMissingOfflineRows.length > 0 && (
                    <button
                      type="button"
                      disabled={batchCheckingOffline}
                      onClick={() => void handleBatchCheckMissingOffline()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {batchCheckingOffline ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#E5C665]" />
                      )}
                      <span>
                        {batchCheckingOffline
                          ? 'Đang lưu...'
                          : `Tích cả ${visibleMissingOfflineRows.length} em đang lọc là Đã làm`}
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {offlineTargetClasses.length > 1 && (
                    <select
                      value={offlineCheckClassId}
                      onChange={(e) => setOfflineCheckClassId(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0D221D]"
                    >
                      <option value="all">
                        Tất cả lớp ({offlineTargetClasses.length})
                      </option>
                      {offlineTargetClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          Lớp {c.name}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-[#597169] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={offlineCheckSearch}
                      onChange={(e) => setOfflineCheckSearch(e.target.value)}
                      placeholder="Tìm tên học sinh hoặc mã HS..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                    />
                  </div>
                </div>

                {offlineCheckError && (
                  <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                    {offlineCheckError}
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#EEF3F0]">
                {filteredOfflineRosterRows.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#597169]">
                    Không có học sinh nào khớp bộ lọc hiện tại.
                  </div>
                ) : (
                  filteredOfflineRosterRows.map((row) => {
                    const isBusy =
                      offlineBusyKeys.has(row.key) ||
                      (row.submission ? offlineBusyKeys.has(row.submission.id) : false);
                    const sub = row.submission;
                    const draft = sub
                      ? offlineDrafts[sub.id] ?? {
                          score: isOfflineScoredSubmission(sub)
                            ? String(Number(getSubmissionScore10(sub).toFixed(2)))
                            : '',
                          note: getOfflineCheckNote(sub).startsWith(
                            'GV tích xác nhận đã làm bài ngoài hệ thống'
                          )
                            ? ''
                            : getOfflineCheckNote(sub),
                        }
                      : null;

                    return (
                      <div
                        key={row.key}
                        className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[#FAFCFB]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {row.state === 'online' ? (
                            <span
                              title="Học sinh đã nộp bài trực tuyến trên hệ thống"
                              className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 border border-emerald-200 inline-flex items-center justify-center shrink-0"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy || batchCheckingOffline}
                              onClick={() => void handleToggleOfflineRow(row)}
                              title={
                                row.state === 'offline'
                                  ? 'Bỏ tích (chuyển về Chưa nộp)'
                                  : 'Tích xác nhận đã làm bài ngoài hệ thống'
                              }
                              className={`w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors disabled:opacity-60 ${
                                row.state === 'offline'
                                  ? 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                                  : 'bg-white border-slate-300 hover:border-[#0F4C3F]'
                              }`}
                            >
                              {isBusy ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : row.state === 'offline' ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : null}
                            </button>
                          )}

                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#0D221D] truncate">
                              {row.student.fullName}
                            </div>
                            <div className="text-[11px] text-[#597169] flex flex-wrap items-center gap-2">
                              <span>Lớp {row.classroom.name}</span>
                              {row.student.studentCode && (
                                <span className="font-mono">· {row.student.studentCode}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {row.state === 'online' && sub ? (
                          <div className="flex items-center gap-2 shrink-0 text-xs">
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold tabular-nums">
                              Đã nộp trên HT ({formatScore(getSubmissionScore10(sub))}/10)
                            </span>
                          </div>
                        ) : row.state === 'offline' && sub && draft ? (
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={draft.score}
                              onChange={(e) =>
                                setOfflineDrafts((prev) => ({
                                  ...prev,
                                  [sub.id]: { ...draft, score: e.target.value },
                                }))
                              }
                              placeholder="Điểm /10"
                              className="w-20 px-2 py-1 rounded-lg border border-[#CEDCD6] bg-white text-xs font-mono text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                            />
                            <input
                              type="text"
                              value={draft.note}
                              onChange={(e) =>
                                setOfflineDrafts((prev) => ({
                                  ...prev,
                                  [sub.id]: { ...draft, note: e.target.value },
                                }))
                              }
                              placeholder="Ghi chú (tùy chọn)..."
                              className="w-36 sm:w-44 px-2 py-1 rounded-lg border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSaveOfflineRowScore(sub)}
                              className="px-2.5 py-1 rounded-lg bg-[#EFF7F3] border border-[#0F4C3F] text-[#0F4C3F] hover:bg-[#DCECE4] text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              Lưu
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy || batchCheckingOffline}
                            onClick={() => void handleToggleOfflineRow(row)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#BFD6CC] bg-[#EFF7F3] hover:bg-[#DCECE4] text-[#0F4C3F] text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Tích đã làm</span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="px-5 py-3 border-t border-[#EBF1EE] bg-[#FAFCFB] flex items-center justify-between gap-2 text-xs text-[#597169]">
                <span>
                  Học sinh được tích «Đã làm» mà không nhập điểm vẫn tính đủ chuyên cần/nộp bài và không bị tính 0 điểm vào ĐTB.
                </span>
                <button
                  type="button"
                  onClick={() => setShowOfflineCheckoffModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-[#0F4C3F] text-white font-semibold hover:bg-[#0A362C] cursor-pointer shrink-0"
                >
                  Xong
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal sửa nhanh điểm/ghi chú hoặc bỏ tích của 1 dòng làm ngoài HT */}
        {editingOfflineSubModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() =>
              !editingOfflineSubModal.saving &&
              !editingOfflineSubModal.deleting &&
              setEditingOfflineSubModal(null)
            }
          >
            <div
              className="bg-white border border-[#DAE5E0] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C3F]">
                    Đã làm ngoài hệ thống
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#0D221D]">
                    {editingOfflineSubModal.submission.studentName}
                  </h3>
                  <p className="text-xs text-[#597169]">
                    {activeExam.title} · Lớp {editingOfflineSubModal.submission.className}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={editingOfflineSubModal.saving || editingOfflineSubModal.deleting}
                  onClick={() => setEditingOfflineSubModal(null)}
                  className="p-1.5 rounded-lg text-[#597169] hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0D221D] mb-1">
                    Điểm bài làm (thang 10 — để trống nếu chỉ tích hoàn thành)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={editingOfflineSubModal.scoreInput}
                    onChange={(e) =>
                      setEditingOfflineSubModal((prev) =>
                        prev ? { ...prev, scoreInput: e.target.value, error: '' } : null
                      )
                    }
                    placeholder="Ví dụ: 8.5 (để trống = không tính vào ĐTB)"
                    className="w-full px-3 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-sm font-mono text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0D221D] mb-1">
                    Ghi chú của giáo viên (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={editingOfflineSubModal.noteInput}
                    onChange={(e) =>
                      setEditingOfflineSubModal((prev) =>
                        prev ? { ...prev, noteInput: e.target.value } : null
                      )
                    }
                    placeholder="Ví dụ: Nộp bài giấy trên lớp / Làm trên Azota..."
                    className="w-full px-3 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-sm text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>

                {editingOfflineSubModal.error && (
                  <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {editingOfflineSubModal.error}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF3F0]">
                <button
                  type="button"
                  disabled={editingOfflineSubModal.saving || editingOfflineSubModal.deleting}
                  onClick={() => void handleDeleteEditingOfflineSubModal()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-800 cursor-pointer disabled:opacity-60"
                >
                  {editingOfflineSubModal.deleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Bỏ tích (Chưa nộp)</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={editingOfflineSubModal.saving || editingOfflineSubModal.deleting}
                    onClick={() => setEditingOfflineSubModal(null)}
                    className="px-3.5 py-2 rounded-xl border border-[#CEDCD6] bg-white hover:bg-slate-50 text-xs font-semibold text-[#3A524A] cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    disabled={editingOfflineSubModal.saving || editingOfflineSubModal.deleting}
                    onClick={() => void handleSaveEditingOfflineSubModal()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {editingOfflineSubModal.saving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Lưu thay đổi</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------------- EXAM LIST VIEW ----------------
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold tracking-[0.12em] text-[#8A630D] uppercase">
            Ngân hàng đề &amp; chấm thi
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#0D221D] mt-1">
            Đề &amp; bài chấm
          </h1>
          <p className="text-sm text-[#4A615A] mt-1">
            Soạn đề mới, theo dõi phân bố điểm, thời gian trả lời từng câu và chấm bài chụp tự luận bằng AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPhotoGrader(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] text-[#8A630D] text-sm font-semibold hover:bg-[#FAF1D6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-4 h-4 text-[#B0831A]" />
            <span>Chấm ảnh chụp bằng AI</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateMode('word');
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CEDCD6] bg-white text-[#0D221D] text-sm font-medium hover:bg-[#EFF7F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#0F4C3F]" />
            <span>Đẩy đề Word (.docx)</span>
          </button>
        </div>
      </div>

      {exams.length === 0 ? (
        <div className="bg-white border border-[#DAE5E0] rounded-2xl p-12 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-[#698078] mx-auto" />
          <h2 className="font-serif text-xl font-semibold text-[#0D221D]">
            Chưa có đề kiểm tra nào
          </h2>
          <p className="text-sm text-[#4A615A]">
            Tạo đề mới từ đề mẫu Vật lí 12 hoặc dùng Gemini AI sinh câu hỏi theo chủ đề.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-semibold hover:bg-[#0A362C] cursor-pointer"
          >
            Soạn đề đầu tiên
          </button>
        </div>
      ) : (() => {
        const gradeCounts = {
          '10': exams.filter((e) => examMetaById.get(e.id)?.inferredGrade === '10').length,
          '11': exams.filter((e) => examMetaById.get(e.id)?.inferredGrade === '11').length,
          '12': exams.filter((e) => examMetaById.get(e.id)?.inferredGrade === '12').length,
          unclassified: exams.filter((e) => examMetaById.get(e.id)?.inferredGrade === null).length,
        };

        const normalizedQuery = stripVietnameseTones(examSearchQuery);

        const visibleExams = exams.filter((exam) => {
          const meta = examMetaById.get(exam.id);
          if (!examMatchesGradeFilter(exam, examGradeFilter, classes)) return false;

          if (examStatusFilter === 'open' && !exam.isPublished) return false;
          if (examStatusFilter === 'locked' && exam.isPublished) return false;

          if (examCategoryFilter !== 'all' && meta?.category !== examCategoryFilter) {
            return false;
          }

          if (examListClassFilter === 'unassigned') {
            if ((meta?.assignedLabels.length || 0) > 0) return false;
          } else if (examListClassFilter !== 'all') {
            const ids = Array.isArray(exam.assignedClassIds) ? exam.assignedClassIds : [];
            const names = Array.isArray(exam.assignedClassNames) ? exam.assignedClassNames : [];
            const targetCls = classes.find((c) => c.id === examListClassFilter);
            const matchId = ids.includes(examListClassFilter);
            const matchName = targetCls
              ? names.some((n) => n.trim().toLowerCase() === targetCls.name.trim().toLowerCase())
              : false;
            if (!matchId && !matchName) return false;
          }

          if (normalizedQuery) {
            const blob = meta?.searchBlob || '';
            if (!blob.includes(normalizedQuery)) return false;
          }

          return true;
        });

        const sortedVisibleExams = [...visibleExams].sort((a, b) => {
          const statsA = examStatsMap.get(a.id);
          const statsB = examStatsMap.get(b.id);
          const metaA = examMetaById.get(a.id);
          const metaB = examMetaById.get(b.id);

          if (examSortBy === 'submissions') {
            const diff = (statsB?.subCount || 0) - (statsA?.subCount || 0);
            if (diff !== 0) return diff;
          } else if (examSortBy === 'avg_desc') {
            const diff = (statsB?.avg10 ?? -1) - (statsA?.avg10 ?? -1);
            if (diff !== 0) return diff;
          } else if (examSortBy === 'title_asc') {
            return a.title.localeCompare(b.title, 'vi');
          }
          return (metaB?.createdMs || 0) - (metaA?.createdMs || 0);
        });

        const pinnedExams = sortedVisibleExams.filter((e) => isExamPinned(e));
        const unpinnedExams = sortedVisibleExams.filter((e) => !isExamPinned(e));

        const groupedByCategory = new Map<string, Exam[]>();
        for (const exam of unpinnedExams) {
          const cat = examMetaById.get(exam.id)?.category || 'Khác / Tổng hợp';
          const bucket = groupedByCategory.get(cat);
          if (bucket) bucket.push(exam);
          else groupedByCategory.set(cat, [exam]);
        }

        const accordionSections: Array<{
          key: string;
          title: string;
          isPinnedSection: boolean;
          exams: Exam[];
        }> = [];
        if (pinnedExams.length > 0) {
          accordionSections.push({
            key: '__pinned__',
            title: 'Đề đã ghim lên đầu',
            isPinnedSection: true,
            exams: pinnedExams,
          });
        }
        for (const [catTitle, list] of groupedByCategory.entries()) {
          accordionSections.push({
            key: `cat::${catTitle}`,
            title: catTitle,
            isPinnedSection: false,
            exams: list,
          });
        }

        const hasActiveFilters =
          examGradeFilter !== 'all' ||
          examListClassFilter !== 'all' ||
          examStatusFilter !== 'all' ||
          examCategoryFilter !== 'all' ||
          examSearchQuery.trim().length > 0;

        const allCollapsed =
          accordionSections.length > 0 &&
          accordionSections.every((sec) => collapsedGroups.has(sec.key));

        const toggleAllAccordions = () => {
          if (allCollapsed) {
            setCollapsedGroups(new Set());
          } else {
            setCollapsedGroups(new Set(accordionSections.map((s) => s.key)));
          }
        };

        return (
          <div className="space-y-4">
            {/* Grade Tabs + Filter Toolbar + View Switcher */}
            <div className="bg-white border border-[#DAE5E0] rounded-2xl p-3.5 space-y-3 shadow-[0_1px_2px_rgba(10,54,44,0.02)]">
              {/* Row 1: Grade tabs + View Mode Toggle + Create Button */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setExamGradeFilter('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      examGradeFilter === 'all'
                        ? 'bg-[#0F4C3F] text-white border-[#0F4C3F]'
                        : 'bg-[#F8FAF9] text-[#3A524A] border-[#DAE5E0] hover:border-[#0F4C3F]'
                    }`}
                  >
                    Tất cả khối ({exams.length})
                  </button>
                  {GRADE_LEVEL_OPTIONS.map((opt) => {
                    const active = examGradeFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setExamGradeFilter(opt.key)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#0F4C3F] text-white border-[#0F4C3F]'
                            : 'bg-[#F8FAF9] text-[#3A524A] border-[#DAE5E0] hover:border-[#0F4C3F]'
                        }`}
                      >
                        {opt.label} ({gradeCounts[opt.key]})
                      </button>
                    );
                  })}
                  {gradeCounts.unclassified > 0 && (
                    <button
                      type="button"
                      onClick={() => setExamGradeFilter('unclassified')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        examGradeFilter === 'unclassified'
                          ? 'bg-[#8A630D] text-white border-[#8A630D]'
                          : 'bg-[#FDF8EB] text-[#8A630D] border-[#EAD8A6] hover:border-[#C89B2B]'
                      }`}
                    >
                      Chưa phân khối ({gradeCounts.unclassified})
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {accordionSections.length > 1 && (
                    <button
                      type="button"
                      onClick={toggleAllAccordions}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DAE5E0] bg-[#F8FAF9] text-xs font-medium text-[#3A524A] hover:border-[#0F4C3F] hover:text-[#0F4C3F] whitespace-nowrap cursor-pointer"
                    >
                      {allCollapsed ? (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          <span>Mở tất cả ({accordionSections.length})</span>
                        </>
                      ) : (
                        <>
                          <ChevronRight className="w-3.5 h-3.5" />
                          <span>Thu gọn</span>
                        </>
                      )}
                    </button>
                  )}

                  <div
                    role="group"
                    aria-label="Chế độ hiển thị danh sách đề"
                    className="inline-flex items-center p-0.5 rounded-xl border border-[#DAE5E0] bg-[#F8FAF9]"
                  >
                    <button
                      type="button"
                      onClick={() => setExamViewMode('table')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        examViewMode === 'table'
                          ? 'bg-white text-[#0F4C3F] shadow-2xs border border-[#DAE5E0]'
                          : 'text-[#597169] hover:text-[#0D221D] border border-transparent'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>Dạng bảng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExamViewMode('card')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        examViewMode === 'card'
                          ? 'bg-white text-[#0F4C3F] shadow-2xs border border-[#DAE5E0]'
                          : 'text-[#597169] hover:text-[#0D221D] border border-transparent'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Dạng ô vuông</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCreateMode('ai');
                      setShowCreateModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-[#0D221D] text-xs font-semibold hover:border-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#0F4C3F]" />
                    <span>Tạo đề mới</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Search + Category + Status + Class + Sort Filter Toolbar */}
              <div className="pt-2.5 border-t border-[#EDF3F0] flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[210px]">
                  <Search className="w-3.5 h-3.5 text-[#597169] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={examSearchQuery}
                    onChange={(e) => setExamSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên đề, mã đề hoặc chủ đề..."
                    aria-label="Tìm theo tên đề hoặc mã đề"
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] focus:bg-white text-xs text-[#0D221D] placeholder:text-[#7B9189] focus:outline-none focus:border-[#0F4C3F]"
                  />
                  {examSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setExamSearchQuery('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#597169] hover:text-[#0D221D] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Category / Topic Filter */}
                <div className="inline-flex items-center gap-1.5 shrink-0">
                  <Folder className="w-3.5 h-3.5 text-[#597169]" />
                  <select
                    aria-label="Lọc theo chủ đề hoặc kì thi"
                    value={examCategoryFilter}
                    onChange={(e) => setExamCategoryFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs font-medium text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] max-w-[210px]"
                  >
                    <option value="all">Chủ đề / Kì thi: Tất cả</option>
                    {categoryFilterOptions.map((opt) => (
                      <option key={opt.name} value={opt.name}>
                        {opt.name} ({opt.count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status Filter */}
                <select
                  aria-label="Lọc theo trạng thái đề"
                  value={examStatusFilter}
                  onChange={(e) =>
                    setExamStatusFilter(e.target.value as 'all' | 'open' | 'locked')
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs font-medium text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] shrink-0"
                >
                  <option value="all">Trạng thái: Tất cả</option>
                  <option value="open">Đang mở</option>
                  <option value="locked">Đã khóa</option>
                </select>

                {/* Assigned Class Filter */}
                {classes.length > 0 && (
                  <select
                    id="teacher-exam-class-filter"
                    aria-label="Lọc theo lớp giao"
                    value={examListClassFilter}
                    onChange={(e) => setExamListClassFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs font-medium text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] shrink-0"
                  >
                    <option value="all">Lớp giao: Tất cả</option>
                    <option value="unassigned">Chưa giao lớp</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        Lớp {cls.name}
                      </option>
                    ))}
                  </select>
                )}

                {/* Sort Select */}
                <div className="inline-flex items-center gap-1 shrink-0">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#597169]" />
                  <select
                    aria-label="Sắp xếp đề thi"
                    value={examSortBy}
                    onChange={(e) =>
                      setExamSortBy(
                        e.target.value as 'newest' | 'submissions' | 'avg_desc' | 'title_asc'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs font-medium text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                  >
                    <option value="newest">Sắp xếp: Mới nhất</option>
                    <option value="submissions">Nhiều bài nộp nhất</option>
                    <option value="avg_desc">Điểm TB cao nhất</option>
                    <option value="title_asc">Tên đề A → Z</option>
                  </select>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setExamGradeFilter('all');
                      setExamListClassFilter('all');
                      setExamStatusFilter('all');
                      setExamCategoryFilter('all');
                      setExamSearchQuery('');
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#EAD8A6] bg-[#FDF8EB] text-xs font-semibold text-[#8A630D] hover:bg-[#FAF1D6] whitespace-nowrap cursor-pointer"
                  >
                    Đặt lại lọc ({sortedVisibleExams.length}/{exams.length})
                  </button>
                )}
              </div>
            </div>

            {sortedVisibleExams.length === 0 ? (
              <div className="bg-white border border-[#DAE5E0] rounded-2xl p-10 text-center space-y-2.5">
                <p className="text-sm font-semibold text-[#0D221D]">
                  Không tìm thấy đề thi nào khớp từ khóa hoặc bộ lọc đang chọn.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setExamGradeFilter('all');
                    setExamListClassFilter('all');
                    setExamStatusFilter('all');
                    setExamCategoryFilter('all');
                    setExamSearchQuery('');
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-[#CEDCD6] text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] cursor-pointer"
                >
                  Hiển thị tất cả {exams.length} đề
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {accordionSections.map((section) => {
                  const isCollapsed = collapsedGroups.has(section.key);
                  return (
                    <section
                      key={section.key}
                      className={`bg-white border rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(10,54,44,0.02)] ${
                        section.isPinnedSection ? 'border-[#EAD8A6]' : 'border-[#DAE5E0]'
                      }`}
                    >
                      {/* Accordion Header */}
                      <button
                        type="button"
                        onClick={() => toggleAccordionGroup(section.key)}
                        aria-expanded={!isCollapsed}
                        className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          section.isPinnedSection
                            ? 'bg-[#FDF8EB] hover:bg-[#FAF1D6]/80'
                            : 'bg-[#F8FAF9] hover:bg-[#EFF7F3]'
                        } ${!isCollapsed ? 'border-b border-[#EDF3F0]' : ''}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {section.isPinnedSection ? (
                            <Star className="w-4 h-4 text-[#C89B2B] fill-[#C89B2B] shrink-0" />
                          ) : (
                            <Folder className="w-4 h-4 text-[#0F4C3F] shrink-0" />
                          )}
                          <span className="text-xs font-bold tracking-wide text-[#0D221D] uppercase truncate">
                            {section.title}
                          </span>
                          <span className="text-xs font-medium text-[#597169] tabular-nums shrink-0">
                            ({section.exams.length} đề)
                          </span>
                        </div>
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4 text-[#597169] shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#597169] shrink-0" />
                        )}
                      </button>

                      {/* Accordion Body */}
                      {!isCollapsed &&
                        (examViewMode === 'table' ? (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-[#EDF3F0] text-[11px] font-semibold text-[#597169] uppercase tracking-wider bg-white">
                                  <th className="py-2 pl-3 pr-1 w-8" aria-label="Ghim đề" />
                                  <th className="py-2 px-2.5 whitespace-nowrap">Mã đề</th>
                                  <th className="py-2 px-2.5">Tên đề</th>
                                  <th className="py-2 px-2.5 whitespace-nowrap">Khối &amp; Lớp giao</th>
                                  <th className="py-2 px-2.5 text-right whitespace-nowrap">
                                    Bài nộp &amp; ĐTB
                                  </th>
                                  <th className="py-2 px-2.5 whitespace-nowrap">Trạng thái</th>
                                  <th className="py-2 pl-2 pr-3 text-right whitespace-nowrap">
                                    Thao tác
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EDF3F0] text-xs">
                                {section.exams.map((exam) => {
                                  const pinned = isExamPinned(exam);
                                  const meta = examMetaById.get(exam.id);
                                  const stats = examStatsMap.get(exam.id);
                                  const subCount = stats?.subCount || 0;
                                  const pendingCount = stats?.pendingCount || 0;
                                  const avgStr =
                                    stats?.avg10 !== null && stats?.avg10 !== undefined
                                      ? stats.avg10.toFixed(2)
                                      : '—';
                                  const outOfSyncSubs = meta?.outOfSyncSubs || [];
                                  const inferredGrade = meta?.inferredGrade ?? null;
                                  const assignedLabels = meta?.assignedLabels || [];
                                  const questionCountLabel =
                                    exam.activeQuestionCount &&
                                    exam.activeQuestionCount < exam.questions.length
                                      ? `${exam.activeQuestionCount}/${exam.questions.length} câu`
                                      : `${exam.questionCount} câu`;
                                  const isConfirmingDel = confirmDeleteExamId === exam.id;
                                  const isDeleting = deletingExamId === exam.id;

                                  return (
                                    <tr
                                      key={exam.id}
                                      className="hover:bg-[#F8FAF9] transition-colors group"
                                    >
                                      {/* Pin star */}
                                      <td className="py-2.5 pl-3 pr-1 align-middle">
                                        <button
                                          type="button"
                                          onClick={() => void handleToggleExamPin(exam)}
                                          title={pinned ? 'Bỏ ghim đề' : 'Ghim đề lên đầu'}
                                          aria-label={pinned ? 'Bỏ ghim đề' : 'Ghim đề lên đầu'}
                                          className="p-1 rounded-md hover:bg-[#FDF8EB] transition-colors cursor-pointer"
                                        >
                                          <Star
                                            className={`w-3.5 h-3.5 ${
                                              pinned
                                                ? 'text-[#C89B2B] fill-[#C89B2B]'
                                                : 'text-[#9DB0A8] hover:text-[#C89B2B]'
                                            }`}
                                          />
                                        </button>
                                      </td>

                                      {/* Mã đề + copy */}
                                      <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                                        <button
                                          type="button"
                                          onClick={() => handleCopyCode(exam.examCode)}
                                          title={`Sao chép mã đề ${exam.examCode}`}
                                          aria-label={`Sao chép mã đề ${exam.examCode}`}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#EAD8A6] bg-[#FDF8EB] font-mono text-[11px] font-semibold text-[#8A630D] hover:bg-[#FAF1D6] cursor-pointer"
                                        >
                                          <span>{exam.examCode}</span>
                                          {copiedCode === exam.examCode ? (
                                            <Check className="w-3 h-3 text-[#0F6D4F]" />
                                          ) : (
                                            <Copy className="w-3 h-3 text-[#B0831A]" />
                                          )}
                                        </button>
                                      </td>

                                      {/* Tên đề + compact meta */}
                                      <td className="py-2.5 px-2.5 align-middle min-w-[220px] max-w-[420px]">
                                        <button
                                          type="button"
                                          onClick={() => onSelectExam(exam.id)}
                                          className="text-left font-semibold text-[13px] text-[#0D221D] hover:text-[#0F4C3F] transition-colors line-clamp-1 cursor-pointer"
                                          title={exam.title}
                                        >
                                          {exam.title}
                                        </button>
                                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#597169] tabular-nums mt-0.5">
                                          <span>{questionCountLabel}</span>
                                          <span aria-hidden="true">·</span>
                                          <span>{exam.durationMinutes} phút</span>
                                          {section.isPinnedSection && meta?.category && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="text-[#0F4C3F] font-medium truncate max-w-[160px]">
                                                {meta.category}
                                              </span>
                                            </>
                                          )}
                                          {pendingCount > 0 && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <button
                                                type="button"
                                                onClick={() => onSelectExam(exam.id)}
                                                className="font-semibold text-[#8A630D] hover:underline cursor-pointer"
                                              >
                                                {pendingCount} bài chờ AI
                                              </button>
                                            </>
                                          )}
                                          {outOfSyncSubs.length > 0 && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <button
                                                type="button"
                                                disabled={syncingExamId === exam.id}
                                                onClick={async () => {
                                                  setSyncingExamId(exam.id);
                                                  try {
                                                    await regradeExamSubmissions(
                                                      outOfSyncSubs,
                                                      exam.questions
                                                    );
                                                  } finally {
                                                    setSyncingExamId(null);
                                                  }
                                                }}
                                                className="inline-flex items-center gap-1 font-semibold text-[#8A630D] hover:underline disabled:opacity-60 cursor-pointer"
                                              >
                                                <RefreshCw
                                                  className={`w-2.5 h-2.5 ${
                                                    syncingExamId === exam.id ? 'animate-spin' : ''
                                                  }`}
                                                />
                                                <span>
                                                  {syncingExamId === exam.id
                                                    ? 'Đang đồng bộ...'
                                                    : `Cập nhật ${outOfSyncSubs.length} bài`}
                                                </span>
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </td>

                                      {/* Khối & Lớp giao */}
                                      <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                                        <div
                                          className={`text-[11px] font-semibold ${
                                            inferredGrade ? 'text-[#0F4C3F]' : 'text-[#B45309]'
                                          }`}
                                        >
                                          {formatGradeLabel(inferredGrade)}
                                        </div>
                                        {assignedLabels.length > 0 ? (
                                          <div
                                            title={`Giao cho lớp: ${assignedLabels.join(', ')}`}
                                            className="text-[11px] text-[#4A615A] max-w-[160px] truncate"
                                          >
                                            Lớp: {assignedLabels.join(', ')}
                                          </div>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => openQuickAssignModal(exam)}
                                            className="text-[11px] font-medium text-[#B45309] hover:underline cursor-pointer"
                                          >
                                            Chưa giao lớp
                                          </button>
                                        )}
                                        {(exam.examLocked || exam.maxAttempts || exam.deadlineAt) && (
                                          <div className="flex flex-wrap items-center gap-1 mt-0.5 text-[10px] font-semibold">
                                            {exam.examLocked && (
                                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                                                <Lock className="w-2.5 h-2.5" />
                                                Khóa KT · Mở Luyện tập
                                              </span>
                                            )}
                                            {typeof exam.maxAttempts === 'number' && exam.maxAttempts >= 1 && (
                                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700">
                                                Tối đa {exam.maxAttempts} lượt
                                              </span>
                                            )}
                                            {exam.deadlineAt && (
                                              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700">
                                                Hạn: {formatExamDeadlineVi(exam.deadlineAt)}
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </td>

                                      {/* Số bài nộp & ĐTB */}
                                      <td className="py-2.5 px-2.5 align-middle text-right tabular-nums whitespace-nowrap">
                                        <div className="font-semibold text-[#0D221D]">
                                          {subCount} bài
                                        </div>
                                        <div className="text-[11px] font-medium text-[#8A630D]">
                                          {subCount > 0 ? `ĐTB: ${avgStr}/10` : 'Chưa có bài'}
                                        </div>
                                      </td>

                                      {/* Trạng thái */}
                                      <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                                        <span
                                          className={`text-xs font-semibold ${
                                            exam.isPublished ? 'text-[#0F6D4F]' : 'text-[#8A630D]'
                                          }`}
                                        >
                                          {exam.isPublished ? 'Đang mở' : 'Đã khóa'}
                                        </span>
                                      </td>

                                      {/* Thao tác icon buttons */}
                                      <td className="py-2.5 pl-2 pr-3 align-middle text-right whitespace-nowrap">
                                        {isConfirmingDel ? (
                                          <div className="inline-flex items-center justify-end gap-1">
                                            <button
                                              type="button"
                                              disabled={isDeleting}
                                              onClick={() => void handleConfirmDeleteExam(exam.id)}
                                              className="px-2 py-1 rounded bg-[#B91C1C] text-white text-[11px] font-semibold hover:bg-[#991B1B] disabled:opacity-60 cursor-pointer"
                                            >
                                              {isDeleting ? 'Đang xóa...' : 'Xác nhận xóa'}
                                            </button>
                                            <button
                                              type="button"
                                              disabled={isDeleting}
                                              onClick={() => setConfirmDeleteExamId(null)}
                                              className="px-2 py-1 rounded border border-[#CEDCD6] bg-white text-[11px] font-medium text-[#4A615A] hover:bg-[#F8FAF9] cursor-pointer"
                                            >
                                              Huỷ
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="inline-flex items-center justify-end gap-0.5">
                                            <button
                                              type="button"
                                              onClick={() => handleCopyDirectLink(exam)}
                                              title={
                                                copiedCode === `link_${exam.id}`
                                                  ? 'Đã chép link làm bài!'
                                                  : 'Chép link làm bài cho học sinh'
                                              }
                                              aria-label="Chép link làm bài cho học sinh"
                                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                                copiedCode === `link_${exam.id}`
                                                  ? 'bg-[#EFF7F3] text-[#0F6D4F]'
                                                  : 'text-[#597169] hover:text-[#6D28D9] hover:bg-indigo-50'
                                              }`}
                                            >
                                              {copiedCode === `link_${exam.id}` ? (
                                                <Check className="w-3.5 h-3.5" />
                                              ) : (
                                                <Link2 className="w-3.5 h-3.5" />
                                              )}
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() => openQuickAssignModal(exam)}
                                              title="Mã đề & Giao lớp"
                                              aria-label="Mã đề & Giao lớp"
                                              className="p-1.5 rounded-lg text-[#597169] hover:text-[#8A630D] hover:bg-[#FDF8EB] transition-colors cursor-pointer"
                                            >
                                              <Users className="w-3.5 h-3.5" />
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() => {
                                                setEditingQuestionId(null);
                                                setEditingExam(exam);
                                              }}
                                              title="Sửa đề & đáp án"
                                              aria-label="Sửa đề & đáp án"
                                              className="p-1.5 rounded-lg text-[#597169] hover:text-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors cursor-pointer"
                                            >
                                              <Edit3 className="w-3.5 h-3.5" />
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() => toggleExamPublish(exam.id, !exam.isPublished)}
                                              title={exam.isPublished ? 'Khóa đề' : 'Mở đề cho học sinh'}
                                              aria-label={
                                                exam.isPublished ? 'Khóa đề' : 'Mở đề cho học sinh'
                                              }
                                              className="p-1.5 rounded-lg text-[#597169] hover:text-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors cursor-pointer"
                                            >
                                              {exam.isPublished ? (
                                                <Unlock className="w-3.5 h-3.5 text-[#0F4C3F]" />
                                              ) : (
                                                <Lock className="w-3.5 h-3.5 text-[#8A630D]" />
                                              )}
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() => setConfirmDeleteExamId(exam.id)}
                                              title="Xóa đề"
                                              aria-label="Xóa đề"
                                              className="p-1.5 rounded-lg text-[#597169] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() => onSelectExam(exam.id)}
                                              title="Xem phân tích & bài nộp"
                                              aria-label="Xem phân tích & bài nộp"
                                              className="p-1.5 rounded-lg text-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors cursor-pointer"
                                            >
                                              <ArrowRight className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          /* Square Card Grid View (Dạng ô vuông) */
                          <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 bg-[#FAFBF9]/60">
                            {section.exams.map((exam) => {
                              const pinned = isExamPinned(exam);
                              const meta = examMetaById.get(exam.id);
                              const stats = examStatsMap.get(exam.id);
                              const subCount = stats?.subCount || 0;
                              const pendingCount = stats?.pendingCount || 0;
                              const avgStr =
                                stats?.avg10 !== null && stats?.avg10 !== undefined
                                  ? stats.avg10.toFixed(2)
                                  : '—';
                              const outOfSyncSubs = meta?.outOfSyncSubs || [];
                              const inferredGrade = meta?.inferredGrade ?? null;
                              const assignedLabels = meta?.assignedLabels || [];
                              const questionCountLabel =
                                exam.activeQuestionCount &&
                                exam.activeQuestionCount < exam.questions.length
                                  ? `${exam.activeQuestionCount}/${exam.questions.length} câu`
                                  : `${exam.questionCount} câu`;
                              const isConfirmingDel = confirmDeleteExamId === exam.id;
                              const isDeleting = deletingExamId === exam.id;
                              const thumbBadge = inferredGrade
                                ? `VL${inferredGrade}`
                                : exam.examCode.slice(0, 4);

                              return (
                                <div
                                  key={exam.id}
                                  className="group border border-[#DAE5E0] rounded-2xl p-3.5 bg-white hover:border-[#0F4C3F]/45 hover:shadow-[0_4px_14px_rgba(10,54,44,0.06)] transition-all flex flex-col justify-between gap-2.5"
                                >
                                  <div className="space-y-2.5">
                                    {/* Top Row: Star + Exam Code + Open/Closed Status */}
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <button
                                          type="button"
                                          onClick={() => void handleToggleExamPin(exam)}
                                          title={pinned ? 'Bỏ ghim đề' : 'Ghim đề lên đầu'}
                                          aria-label={pinned ? 'Bỏ ghim đề' : 'Ghim đề lên đầu'}
                                          className="p-1 rounded-md hover:bg-[#FDF8EB] transition-colors cursor-pointer shrink-0"
                                        >
                                          <Star
                                            className={`w-3.5 h-3.5 ${
                                              pinned
                                                ? 'text-[#C89B2B] fill-[#C89B2B]'
                                                : 'text-[#9DB0A8] hover:text-[#C89B2B]'
                                            }`}
                                          />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleCopyCode(exam.examCode)}
                                          title={`Sao chép mã đề ${exam.examCode}`}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#EAD8A6] bg-[#FDF8EB] font-mono text-[11px] font-semibold text-[#8A630D] hover:bg-[#FAF1D6] cursor-pointer truncate"
                                        >
                                          <span className="truncate">{exam.examCode}</span>
                                          {copiedCode === exam.examCode ? (
                                            <Check className="w-3 h-3 text-[#0F6D4F] shrink-0" />
                                          ) : (
                                            <Copy className="w-3 h-3 text-[#B0831A] shrink-0 opacity-75" />
                                          )}
                                        </button>
                                      </div>

                                      <span
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                                          exam.isPublished
                                            ? 'bg-[#EFF7F3] text-[#0F6D4F]'
                                            : 'bg-[#FEF2F2] text-[#B91C1C]'
                                        }`}
                                      >
                                        {exam.isPublished ? (
                                          <>
                                            <CheckCircle2 className="w-3 h-3" />
                                            <span>Đang mở</span>
                                          </>
                                        ) : (
                                          <>
                                            <Lock className="w-3 h-3" />
                                            <span>Đã đóng</span>
                                          </>
                                        )}
                                      </span>
                                    </div>

                                    {/* Middle Block: Document Thumbnail + Bold Title */}
                                    <button
                                      type="button"
                                      onClick={() => onSelectExam(exam.id)}
                                      className="w-full flex items-start gap-2.5 text-left cursor-pointer"
                                    >
                                      <div
                                        className={`w-10 h-11 rounded-lg border shrink-0 flex flex-col items-center justify-center px-1 gap-1 ${
                                          exam.isPublished
                                            ? 'bg-[#F7F1E1] border-[#E5D7B8] text-[#8A630D]'
                                            : 'bg-[#FDF2F2] border-[#F3D0D0] text-[#B91C1C]'
                                        }`}
                                        aria-hidden="true"
                                      >
                                        <span className="text-[9px] font-bold tracking-tight leading-none font-mono">
                                          {thumbBadge}
                                        </span>
                                        <div className="w-5 space-y-0.5">
                                          <div className="h-[2px] w-full rounded-full bg-current opacity-40" />
                                          <div className="h-[2px] w-4/5 rounded-full bg-current opacity-30" />
                                          <div className="h-[2px] w-full rounded-full bg-current opacity-25" />
                                        </div>
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <div
                                          title={exam.title}
                                          className="font-sans text-[13.5px] font-bold leading-snug text-[#0D221D] group-hover:text-[#0F4C3F] transition-colors line-clamp-2 uppercase"
                                        >
                                          {exam.title}
                                        </div>
                                        {section.isPinnedSection && meta?.category && (
                                          <div className="text-[10.5px] font-medium text-[#0F4C3F] truncate mt-0.5">
                                            {meta.category}
                                          </div>
                                        )}
                                      </div>
                                    </button>

                                    {/* Metadata Lines */}
                                    <div className="space-y-1 text-[11.5px] text-[#597169] tabular-nums">
                                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <span className="inline-flex items-center gap-1">
                                          <Clock className="w-3 h-3 text-[#7B9189]" />
                                          <span>{questionCountLabel}</span>
                                          <span aria-hidden="true">·</span>
                                          <span>{exam.durationMinutes} phút</span>
                                        </span>
                                        {examGradeFilter === 'all' && (
                                          <span className="font-medium text-[#0F4C3F]">
                                            {formatGradeLabel(inferredGrade)}
                                          </span>
                                        )}
                                        <span className="inline-flex items-center gap-1 min-w-0">
                                          <Users className="w-3 h-3 text-[#7B9189] shrink-0" />
                                          {assignedLabels.length > 0 ? (
                                            <span
                                              title={`Lớp: ${assignedLabels.join(', ')}`}
                                              className="truncate max-w-[140px]"
                                            >
                                              Lớp: {assignedLabels.join(', ')}
                                            </span>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => openQuickAssignModal(exam)}
                                              className="text-[#B45309] font-medium hover:underline cursor-pointer"
                                            >
                                              Chưa giao lớp
                                            </button>
                                          )}
                                        </span>
                                      </div>

                                      {(exam.examLocked || exam.maxAttempts || exam.deadlineAt) && (
                                        <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[10px] font-semibold">
                                          {exam.examLocked && (
                                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                                              <Lock className="w-2.5 h-2.5" />
                                              Khóa KT · Mở Luyện tập
                                            </span>
                                          )}
                                          {typeof exam.maxAttempts === 'number' && exam.maxAttempts >= 1 && (
                                            <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700">
                                              Tối đa {exam.maxAttempts} lượt
                                            </span>
                                          )}
                                          {exam.deadlineAt && (
                                            <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700">
                                              Hạn: {formatExamDeadlineVi(exam.deadlineAt)}
                                            </span>
                                          )}
                                        </div>
                                      )}

                                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <span className="inline-flex items-center gap-1 text-[#4A615A]">
                                          <FileText className="w-3 h-3 text-[#7B9189]" />
                                          <span>
                                            <strong className="text-[#0D221D] font-semibold">
                                              {subCount}
                                            </strong>{' '}
                                            bài nộp
                                          </span>
                                        </span>
                                        <span aria-hidden="true">·</span>
                                        <span
                                          className={
                                            subCount > 0
                                              ? 'font-semibold text-[#B0831A]'
                                              : 'text-[#7B9189]'
                                          }
                                        >
                                          ĐTB: {subCount > 0 ? `${avgStr}/10` : 'Chưa có bài'}
                                        </span>
                                        {pendingCount > 0 && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <button
                                              type="button"
                                              onClick={() => onSelectExam(exam.id)}
                                              className="text-[#8A630D] font-semibold hover:underline cursor-pointer"
                                            >
                                              {pendingCount} chờ AI
                                            </button>
                                          </>
                                        )}
                                        {outOfSyncSubs.length > 0 && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <button
                                              type="button"
                                              disabled={syncingExamId === exam.id}
                                              onClick={async () => {
                                                setSyncingExamId(exam.id);
                                                try {
                                                  await regradeExamSubmissions(
                                                    outOfSyncSubs,
                                                    exam.questions
                                                  );
                                                } finally {
                                                  setSyncingExamId(null);
                                                }
                                              }}
                                              className="text-[#8A630D] font-semibold hover:underline cursor-pointer disabled:opacity-60"
                                            >
                                              {syncingExamId === exam.id
                                                ? 'Đang đồng bộ...'
                                                : `Đồng bộ (${outOfSyncSubs.length})`}
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Card Action Footer */}
                                  <div className="pt-2.5 border-t border-[#EDF3F0] flex items-center justify-between gap-1.5">
                                    {isConfirmingDel ? (
                                      <div className="flex items-center justify-end gap-1.5 w-full">
                                        <span className="text-[11px] text-[#991B1B] font-medium mr-auto">
                                          Xóa đề này?
                                        </span>
                                        <button
                                          type="button"
                                          disabled={isDeleting}
                                          onClick={() => void handleConfirmDeleteExam(exam.id)}
                                          className="px-2.5 py-1 rounded bg-[#B91C1C] text-white text-[11px] font-semibold hover:bg-[#991B1B] cursor-pointer"
                                        >
                                          {isDeleting ? 'Đang xóa...' : 'Xóa'}
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isDeleting}
                                          onClick={() => setConfirmDeleteExamId(null)}
                                          className="px-2 py-1 rounded border border-[#CEDCD6] bg-white text-[11px] text-[#4A615A] cursor-pointer"
                                        >
                                          Huỷ
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <button
                                            type="button"
                                            onClick={() => handleCopyDirectLink(exam)}
                                            title="Chép link làm bài cho học sinh"
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-indigo-200 bg-indigo-50/70 text-[11px] font-semibold text-[#6D28D9] hover:bg-indigo-100 whitespace-nowrap cursor-pointer"
                                          >
                                            {copiedCode === `link_${exam.id}` ? (
                                              <>
                                                <Check className="w-3 h-3 text-emerald-600" />
                                                <span>Đã chép</span>
                                              </>
                                            ) : (
                                              <>
                                                <Link2 className="w-3 h-3" />
                                                <span>Chép link</span>
                                              </>
                                            )}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => openQuickAssignModal(exam)}
                                            title="Mã đề & Giao lớp"
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#CEDCD6] bg-[#F8FAF9] text-[11px] font-semibold text-[#0D221D] hover:bg-[#EFF7F3] whitespace-nowrap cursor-pointer"
                                          >
                                            <Users className="w-3 h-3 text-[#597169]" />
                                            <span>Giao</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingQuestionId(null);
                                              setEditingExam(exam);
                                            }}
                                            title="Sửa đề & đáp án"
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#CEDCD6] bg-white text-[11px] font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap cursor-pointer"
                                          >
                                            <Edit3 className="w-3 h-3" />
                                            <span>Sửa</span>
                                          </button>
                                        </div>

                                        <div className="flex items-center gap-0.5 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              toggleExamPublish(exam.id, !exam.isPublished)
                                            }
                                            title={
                                              exam.isPublished
                                                ? 'Khóa đề'
                                                : 'Mở đề cho học sinh'
                                            }
                                            aria-label={
                                              exam.isPublished
                                                ? 'Khóa đề'
                                                : 'Mở đề cho học sinh'
                                            }
                                            className="p-1.5 rounded-lg text-[#597169] hover:text-[#0F4C3F] hover:bg-[#EFF7F3] cursor-pointer"
                                          >
                                            {exam.isPublished ? (
                                              <Unlock className="w-3.5 h-3.5 text-[#0F4C3F]" />
                                            ) : (
                                              <Lock className="w-3.5 h-3.5 text-[#B91C1C]" />
                                            )}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteExamId(exam.id)}
                                            title="Xóa đề"
                                            aria-label="Xóa đề"
                                            className="p-1.5 rounded-lg text-[#597169] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Create Exam Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#DAE5E0] max-w-3xl w-full p-6 space-y-5 my-8 max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-[#0D221D]">
                Soạn &amp; đẩy đề kiểm tra mới
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-[#597169] hover:bg-[#EFF7F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 p-1 bg-[#EFF7F3] rounded-xl">
              <button
                type="button"
                onClick={() => setCreateMode('word')}
                className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  createMode === 'word'
                    ? 'bg-white text-[#0F4C3F] shadow-sm font-semibold'
                    : 'text-[#4A615A] hover:text-[#0D221D]'
                }`}
              >
                File Word (.docx)
              </button>
              <button
                type="button"
                onClick={() => setCreateMode('json')}
                className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  createMode === 'json'
                    ? 'bg-white text-[#0F4C3F] shadow-sm font-semibold'
                    : 'text-[#4A615A] hover:text-[#0D221D]'
                }`}
              >
                Nhập từ JSON
              </button>
              <button
                type="button"
                onClick={() => setCreateMode('bank')}
                className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  createMode === 'bank'
                    ? 'bg-white text-[#0F4C3F] shadow-sm font-semibold'
                    : 'text-[#4A615A] hover:text-[#0D221D]'
                }`}
              >
                Từ Ngân hàng
              </button>
              <button
                type="button"
                onClick={() => setCreateMode('ai')}
                className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  createMode === 'ai'
                    ? 'bg-white text-[#0F4C3F] shadow-sm font-semibold'
                    : 'text-[#4A615A] hover:text-[#0D221D]'
                }`}
              >
                Sinh đề bằng AI
              </button>
              <button
                type="button"
                onClick={() => setCreateMode('template')}
                className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  createMode === 'template'
                    ? 'bg-white text-[#0F4C3F] shadow-sm font-semibold'
                    : 'text-[#4A615A] hover:text-[#0D221D]'
                }`}
              >
                Đề mẫu 20 câu
              </button>
            </div>

            <form onSubmit={handleSaveNewExam} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label className="block text-xs font-medium text-[#3A524A] mb-1">
                    Tên đề kiểm tra
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={
                      createMode === 'template'
                        ? 'Đề ôn tập mẫu — Vật lí 12'
                        : 'Ví dụ: Kiểm tra giữa kì I — Vật lí 12'
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-[#3A524A] mb-1">
                    Mã đề (tuỳ chọn)
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={newExamCode}
                    onChange={(e) => setNewExamCode(e.target.value.toUpperCase())}
                    placeholder="Để trống tự tạo"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] font-mono text-sm font-semibold uppercase text-[#8A630D] focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#3A524A] mb-1">
                    Thời gian (phút)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm tabular-nums focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  Chuyên đề Vật lí toàn đề (tuỳ chọn — giúp học sinh tự động thống kê theo chuyên đề)
                </label>
                <input
                  type="text"
                  list="create-exam-topic-presets"
                  maxLength={160}
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="Chọn hoặc nhập chuyên đề (VD: Dao động cơ, Sóng cơ, Khí lí tưởng, Từ trường...)"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                />
                <datalist id="create-exam-topic-presets">
                  {PHYSICS_TOPIC_PRESETS.map((topicName) => (
                    <option key={topicName} value={topicName} />
                  ))}
                </datalist>
              </div>

              {/* Grade classification & Class assignment picker during exam creation */}
              <GradeClassAssignmentField
                gradeKey={newGradeKey}
                onChangeGrade={(next) => {
                  setNewGradeKey(next);
                  if (next) setWordGrade(`Lớp ${next}`);
                }}
                classes={classes}
                selectedClassIds={newAssignedClassIds}
                onChangeClassIds={setNewAssignedClassIds}
                titlePrefix="Phân loại & giao đề"
              />

              {/* Delivery Config Strip during Exam Creation */}
              <div className="p-3 rounded-xl bg-[#FDF8EB]/70 border border-[#EAD8A6] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#8A630D]">
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Phát đề:</span>
                </span>
                <label className="inline-flex items-center gap-1.5 text-[#0D221D] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newShuffleQuestions}
                    onChange={(e) => setNewShuffleQuestions(e.target.checked)}
                    className="rounded border-[#C89B2B] accent-[#0F4C3F]"
                  />
                  <span>Đảo câu hỏi</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[#0D221D] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newShuffleOptions}
                    onChange={(e) => setNewShuffleOptions(e.target.checked)}
                    className="rounded border-[#C89B2B] accent-[#0F4C3F]"
                  />
                  <span>Đảo phương án</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[#0D221D] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newLimitQuestionsEnabled}
                    onChange={(e) => setNewLimitQuestionsEnabled(e.target.checked)}
                    className="rounded border-[#C89B2B] accent-[#0F4C3F]"
                  />
                  <span>Giới hạn số câu thi mỗi lượt:</span>
                </label>
                {newLimitQuestionsEnabled && (
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newActiveQuestionCount}
                    onChange={(e) =>
                      setNewActiveQuestionCount(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-16 px-2 py-1 rounded-lg border border-[#C89B2B] bg-white text-center font-mono text-xs font-semibold text-[#0F4C3F] tabular-nums"
                  />
                )}
              </div>

              {createMode === 'word' && (
                <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] space-y-4">
                  {/* Context inputs for Môn học & Lớp */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-[#DAE5E0]">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#3A524A] mb-1">
                        Môn học
                      </label>
                      <input
                        type="text"
                        value={newSubject}
                        onChange={(e) => setNewSubject(e.target.value)}
                        placeholder="VD: Vật lí, Toán học, Hoá học..."
                        className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#3A524A] mb-1">
                        Khối / Lớp
                      </label>
                      <input
                        type="text"
                        value={wordGrade}
                        onChange={(e) => setWordGrade(e.target.value)}
                        placeholder="VD: Lớp 12, Lớp 11..."
                        className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#0D221D]">
                        Số hoá &amp; Đối chiếu đề thi từ Microsoft Word (.docx)
                      </div>
                      <ul className="text-[11px] text-[#4A615A] space-y-0.5 leading-relaxed">
                        <li>
                          • <strong>Đa dạng câu hỏi:</strong> tự động nhận diện Trắc nghiệm, Đúng/Sai, Trả lời ngắn, Điền khuyết &amp; Tự luận.
                        </li>
                        <li>
                          • <strong>Công thức, bảng biểu &amp; ảnh:</strong> giữ nguyên LaTeX <code>$...$</code>, bảng số liệu và hình ảnh nhúng từ Word.
                        </li>
                        <li>
                          • <strong>Đối chiếu kiểm tra lỗi:</strong> tự phát hiện trùng lặp, thiếu dữ kiện, lỗi công thức và sai lệch tổng điểm.
                        </li>
                      </ul>
                      <div className="pt-1 space-y-1">
                        <label className="flex items-center gap-2 text-[11px] font-medium text-[#0F4C3F] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={strictWordFidelity}
                            onChange={(e) => {
                              const nextStrict = e.target.checked;
                              setStrictWordFidelity(nextStrict);
                              if (nextStrict) setAutoGenerateWordExplanations(false);
                            }}
                            className="rounded border-[#0F4C3F] accent-[#0F4C3F]"
                          />
                          <span>
                            Chế độ nguyên bản: Không tự ý sửa đáp án hoặc viết thêm kiến thức ngoài file gốc
                          </span>
                        </label>
                        {!strictWordFidelity && (
                          <label className="flex items-center gap-2 text-[11px] font-medium text-[#7A580B] cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={autoGenerateWordExplanations}
                              onChange={(e) => setAutoGenerateWordExplanations(e.target.checked)}
                              className="rounded border-[#C89B2B] accent-[#C89B2B]"
                            />
                            <span>
                              Tự động dùng AI viết lời giải bổ sung cho các câu chưa có giải thích
                            </span>
                          </label>
                        )}
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] cursor-pointer shrink-0 self-start sm:self-center">
                      <Upload className="w-4 h-4 text-[#E5C665]" />
                      <span>
                        {parsingWord
                          ? 'Đang đọc file...'
                          : wordFileName
                            ? 'Chọn file Word khác'
                            : 'Chọn file Word (.docx)'}
                      </span>
                      <input
                        type="file"
                        accept=".docx"
                        onChange={(e) => {
                          handleWordFileSelected(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {wordResult && (
                    <div className="pt-3 border-t border-[#DAE5E0] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-[#0D221D] flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#0F4C3F]">
                            {wordFileName}
                          </span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {wordQuestions.length} câu hỏi
                          </span>
                          <span>·</span>
                          <span className="tabular-nums font-semibold text-[#0F4C3F]">
                            Tổng: {wordAudit.report.computedTotalScore} điểm
                          </span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {wordResult.imageCount} ảnh
                          </span>
                          {wordResult.bottomAnswerCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="tabular-nums text-[#0F6D4F] font-medium">
                                {wordResult.bottomAnswerCount} đáp án cuối đề
                              </span>
                            </>
                          )}
                          {wordResult.underlineAnswerCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="tabular-nums text-[#0F6D4F] font-medium">
                                {wordResult.underlineAnswerCount} đáp án gạch chân
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {wordQuestions.length > 0 && (
                            <button
                              type="button"
                              onClick={handleExportWordQuestionBankJson}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5 text-[#E5C665]" />
                              <span>Xuất JSON ngân hàng câu hỏi</span>
                            </button>
                          )}

                          {wordQuestions.length > 0 && !strictWordFidelity && (
                            <button
                              type="button"
                              disabled={generatingWordExplanations || refiningWordAi}
                              onClick={() => {
                                const hasMissing = wordQuestions.some(
                                  (q) => !q.explanation?.trim()
                                );
                                handleGenerateWordExplanations(wordQuestions, {
                                  overwriteAll: !hasMissing,
                                });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDF8EB] border border-[#EAD8A6] text-[#8A630D] text-xs font-semibold hover:bg-[#FAF1D6] disabled:opacity-60 cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-[#B0831A]" />
                              <span>
                                {generatingWordExplanations
                                  ? 'AI đang viết lời giải...'
                                  : wordQuestions.some((q) => !q.explanation?.trim())
                                    ? `AI viết lời giải (${
                                        wordQuestions.filter((q) => !q.explanation?.trim()).length
                                      } câu)`
                                    : 'AI viết lại lời giải'}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={refiningWordAi || generatingWordExplanations}
                            onClick={async () => {
                              setRefiningWordAi(true);
                              setCreateError(null);
                              try {
                                const res = await autoTagExamSkillsWithAi({
                                  examTitle: newTitle || wordFileName || 'Đề Word',
                                  subject: newSubject,
                                  grade: wordGrade,
                                  presetSkillTags: PHYSICS_SKILL_TAG_PRESETS,
                                  questions: wordQuestions.map((q) => ({
                                    id: q.id,
                                    index: q.index,
                                    type: q.type,
                                    prompt: q.prompt,
                                    explanation: q.explanation,
                                    existingTopic: q.topic,
                                    existingSkillTag: q.skillTag,
                                  })),
                                });
                                const tagMap = new Map(res.tags.map((t) => [t.id, t]));
                                setWordQuestions((prev) =>
                                  prev.map((q) => {
                                    const hit = tagMap.get(q.id);
                                    if (!hit) return q;
                                    return {
                                      ...q,
                                      skillTag: hit.skillTag,
                                      ...(q.topic?.trim() && q.topic !== 'Chưa phân loại'
                                        ? {}
                                        : hit.topic
                                          ? { topic: hit.topic }
                                          : {}),
                                    };
                                  })
                                );
                              } catch (err) {
                                setCreateError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Không thể gọi AI gắn thẻ dạng bài.'
                                );
                              } finally {
                                setRefiningWordAi(false);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C5DDD3] bg-[#EFF7F3] text-[#0F4C3F] text-xs font-semibold hover:bg-[#DCECE4] disabled:opacity-60 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#0F6D4F]" />
                            <span>Gắn thẻ dạng bài (AI)</span>
                          </button>

                          <button
                            type="button"
                            disabled={refiningWordAi || generatingWordExplanations}
                            onClick={handleRefineWordWithAI}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F4C3F] bg-white text-[#0F4C3F] text-xs font-semibold hover:bg-[#EFF7F3] disabled:opacity-60 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {refiningWordAi
                                ? 'AI đang phân tích & đối chiếu...'
                                : 'Phân tích chủ đề, mức độ & đối chiếu AI'}
                            </span>
                          </button>
                        </div>
                      </div>
                      <datalist id="word-physics-skill-presets">
                        {PHYSICS_SKILL_TAG_PRESETS.map((skill) => (
                          <option key={skill} value={skill} />
                        ))}
                      </datalist>

                      {wordResult.warnings.length > 0 && (
                        <div className="p-2.5 rounded-lg bg-[#FDF8EB] border border-[#EAD8A6] text-[11px] text-[#7A580B] space-y-1">
                          {wordResult.warnings.map((w, wIdx) => (
                            <div key={wIdx}>{w}</div>
                          ))}
                        </div>
                      )}

                      {/* Audit Summary Panel */}
                      {wordQuestions.length > 0 && (
                        <div
                          className={`p-3 rounded-xl border text-[11px] space-y-2 ${
                            wordAudit.report.status === 'passed'
                              ? 'bg-[#EFF7F3] border-[#C5DDD3] text-[#0A362C]'
                              : 'bg-[#FDF8EB] border-[#EAD8A6] text-[#7A580B]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-semibold">
                              {wordAudit.report.status === 'passed' ? (
                                <CheckCircle2 className="w-4 h-4 text-[#0F6D4F]" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 text-[#C89B2B]" />
                              )}
                              <span>
                                {wordAudit.report.status === 'passed'
                                  ? 'Đối chiếu đề & đáp án hợp lệ — không phát hiện lỗi.'
                                  : `Phát hiện ${wordAudit.report.issues.length} cảnh báo đối chiếu · ${wordAudit.report.needsReviewCount} câu đánh dấu giáo viên kiểm tra`}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] tabular-nums">
                              Tổng điểm câu hỏi: <strong>{wordAudit.report.computedTotalScore}</strong>
                              {wordAudit.report.declaredTotalScore !== null
                                ? ` / Đề ghi: ${wordAudit.report.declaredTotalScore}`
                                : ''}
                            </span>
                          </div>
                          {wordAudit.report.issues.length > 0 && (
                            <ul className="space-y-0.5 pl-5 list-disc max-h-28 overflow-y-auto">
                              {wordAudit.report.issues.slice(0, 10).map((iss, idx) => (
                                <li key={idx}>{iss.message}</li>
                              ))}
                              {wordAudit.report.issues.length > 10 && (
                                <li className="italic">
                                  ...và {wordAudit.report.issues.length - 10} mục cần kiểm tra khác (xem thẻ từng câu bên dưới).
                                </li>
                              )}
                            </ul>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E6EEEA]">
                          <button
                            type="button"
                            onClick={() => setWordFilterMode('all')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                              wordFilterMode === 'all'
                                ? 'bg-white text-[#0F4C3F] font-semibold shadow-sm'
                                : 'text-[#4A615A] hover:text-[#0D221D]'
                            }`}
                          >
                            Tất cả ({wordQuestions.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setWordFilterMode('needs_review')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                              wordFilterMode === 'needs_review'
                                ? 'bg-white text-[#8A630D] font-semibold shadow-sm'
                                : 'text-[#4A615A] hover:text-[#0D221D]'
                            }`}
                          >
                            Cần kiểm tra ({wordAudit.report.needsReviewCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => setWordFilterMode('essay')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                              wordFilterMode === 'essay'
                                ? 'bg-white text-[#0F4C3F] font-semibold shadow-sm'
                                : 'text-[#4A615A] hover:text-[#0D221D]'
                            }`}
                          >
                            Câu Tự luận ({wordQuestions.filter((w) => w.type === 'essay').length})
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleAddEssayToWordQuestions}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#0F4C3F] bg-white text-[#0F4C3F] text-[11px] font-semibold hover:bg-[#EFF7F3] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Thêm câu tự luận</span>
                        </button>
                      </div>

                      {wordQuestions.length > 0 && (
                        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                          {wordAudit.auditedQuestions
                            .map((q, qIdx) => ({ q, qIdx }))
                            .filter(({ q }) => {
                              if (wordFilterMode === 'essay') return q.type === 'essay';
                              if (wordFilterMode === 'needs_review') return Boolean(q.needsReview);
                              return true;
                            })
                            .map(({ q, qIdx }) => (
                              <div
                                key={q.id}
                                className={`p-3.5 rounded-xl bg-white border space-y-2.5 ${
                                  q.needsReview
                                    ? 'border-[#C89B2B]'
                                    : 'border-[#DAE5E0]'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-[#0D221D]">
                                      Câu {q.index}
                                    </span>
                                    <select
                                      value={q.questionFormat || q.type}
                                      onChange={(e) => {
                                        const nextFormat = e.target.value as BankQuestionFormat;
                                        const nextType: QuestionType =
                                          nextFormat === 'fill_blank' ? 'short_answer' : nextFormat;
                                        updateWordQuestion(qIdx, (prev) => ({
                                          ...prev,
                                          type: nextType,
                                          questionFormat: nextFormat,
                                          maxScore:
                                            nextType === 'true_false'
                                              ? 1
                                              : nextType === 'essay'
                                                ? 1
                                                : nextType === 'short_answer'
                                                  ? 0.5
                                                  : 0.25,
                                          options:
                                            nextType === 'mcq'
                                              ? prev.options || [
                                                  'Phương án A',
                                                  'Phương án B',
                                                  'Phương án C',
                                                  'Phương án D',
                                                ]
                                              : prev.options,
                                          statements:
                                            nextType === 'true_false'
                                              ? prev.statements || [
                                                  { text: 'Ý a', isTrue: true },
                                                  { text: 'Ý b', isTrue: false },
                                                  { text: 'Ý c', isTrue: true },
                                                  { text: 'Ý d', isTrue: false },
                                                ]
                                              : prev.statements,
                                        }));
                                      }}
                                      className="px-2 py-1 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] text-[11px] font-medium text-[#0D221D]"
                                    >
                                      <option value="mcq">{QUESTION_FORMAT_LABEL.mcq}</option>
                                      <option value="true_false">{QUESTION_FORMAT_LABEL.true_false}</option>
                                      <option value="short_answer">{QUESTION_FORMAT_LABEL.short_answer}</option>
                                      <option value="fill_blank">{QUESTION_FORMAT_LABEL.fill_blank}</option>
                                      <option value="essay">{QUESTION_FORMAT_LABEL.essay}</option>
                                    </select>

                                    <select
                                      value={q.cognitiveLevel || 'chua_xac_dinh'}
                                      onChange={(e) =>
                                        updateWordQuestion(qIdx, (prev) => ({
                                          ...prev,
                                          cognitiveLevel: e.target.value as CognitiveLevel,
                                        }))
                                      }
                                      className="px-2 py-1 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] text-[11px] text-[#3A524A]"
                                    >
                                      {(Object.keys(COGNITIVE_LEVEL_LABEL) as CognitiveLevel[]).map(
                                        (lvl) => (
                                          <option key={lvl} value={lvl}>
                                            {COGNITIVE_LEVEL_LABEL[lvl]}
                                          </option>
                                        )
                                      )}
                                    </select>

                                    {q.answerSource === 'underline' && (
                                      <span className="text-[11px] font-medium text-[#0F6D4F]">
                                        · Đọc từ gạch chân
                                      </span>
                                    )}
                                    {q.answerSource === 'table' && (
                                      <span className="text-[11px] font-medium text-[#0F6D4F]">
                                        · Đọc từ đáp án cuối đề
                                      </span>
                                    )}
                                    {q.answerSource === 'explicit' && (
                                      <span className="text-[11px] font-medium text-[#0F6D4F]">
                                        · Đọc từ đáp án/lời giải
                                      </span>
                                    )}
                                    {q.needsReview && (
                                      <span className="text-[11px] font-semibold text-[#8A630D]">
                                        · Cần GV kiểm tra
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 text-[11px]">
                                    <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] text-[#3A524A] hover:text-[#0F4C3F] cursor-pointer">
                                      <ImageIcon className="w-3 h-3" />
                                      <span>+ Ảnh đề</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                          handleAttachExtraImageToWordQuestion(
                                            qIdx,
                                            e.target.files?.[0],
                                            'imageUrls'
                                          );
                                          e.target.value = '';
                                        }}
                                        className="hidden"
                                      />
                                    </label>
                                    <input
                                      type="number"
                                      step="0.05"
                                      min={0.1}
                                      max={10}
                                      value={q.maxScore}
                                      onChange={(e) =>
                                        updateWordQuestion(qIdx, (prev) => ({
                                          ...prev,
                                          maxScore: Number(e.target.value) || 0.25,
                                        }))
                                      }
                                      className="w-14 px-1.5 py-1 rounded-lg border border-[#CEDCD6] text-center font-mono tabular-nums"
                                    />
                                    <span className="text-[#597169]">đ</span>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteWordQuestion(qIdx)}
                                      title="Xoá câu hỏi này"
                                      className="p-1 rounded-lg text-[#597169] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {q.reviewReasons && q.reviewReasons.length > 0 && (
                                  <div className="px-2.5 py-1.5 rounded-lg bg-[#FDF8EB] border border-[#EAD8A6] text-[11px] text-[#7A580B]">
                                    <strong>Cần kiểm tra:</strong> {q.reviewReasons.join(' · ')}
                                  </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div className="flex items-center gap-2">
                                    <label className="text-[11px] font-medium text-[#4A615A] shrink-0">
                                      Chủ đề:
                                    </label>
                                    <input
                                      type="text"
                                      value={q.topic || ''}
                                      onChange={(e) =>
                                        updateWordQuestion(qIdx, (prev) => ({
                                          ...prev,
                                          topic: e.target.value,
                                        }))
                                      }
                                      placeholder="Nhập chủ đề (VD: Khí lí tưởng)..."
                                      className="flex-1 px-2.5 py-1 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] text-[11px] text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                                    />
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <label className="text-[11px] font-medium text-[#0F4C3F] shrink-0">
                                      Dạng bài:
                                    </label>
                                    <input
                                      type="text"
                                      list="word-physics-skill-presets"
                                      value={q.skillTag || ''}
                                      onChange={(e) =>
                                        updateWordQuestion(qIdx, (prev) => ({
                                          ...prev,
                                          skillTag: e.target.value,
                                        }))
                                      }
                                      placeholder="Thẻ kỹ năng (VD: Đổi đơn vị, Đọc đồ thị...)"
                                      className="flex-1 px-2.5 py-1 rounded-lg border border-[#C5DDD3] bg-[#EFF7F3]/50 text-[11px] font-medium text-[#0F4C3F] focus:outline-none focus:border-[#0F4C3F]"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-medium text-[#4A615A] mb-1">
                                    Nội dung câu hỏi:
                                  </label>
                                  <textarea
                                    rows={q.type === 'essay' ? 3 : 2}
                                    value={q.prompt}
                                    onChange={(e) =>
                                      updateWordQuestion(qIdx, (prev) => ({
                                        ...prev,
                                        prompt: e.target.value,
                                      }))
                                    }
                                    placeholder="Nhập hoặc chỉnh sửa nội dung đề bài (hỗ trợ $...$ LaTeX và bảng Markdown |...|)..."
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] text-xs text-[#0D221D] leading-relaxed focus:outline-none focus:border-[#0F4C3F]"
                                  />
                                  {(containsLatexFormula(q.prompt) || q.prompt.includes('|')) && (
                                    <div className="mt-1 p-2 rounded-lg bg-[#F8FAF9] border border-[#DAE5E0] text-xs text-[#0D221D]">
                                      <MathText
                                        text={q.prompt}
                                        className="whitespace-pre-line leading-relaxed"
                                      />
                                    </div>
                                  )}
                                </div>

                                {q.imageUrls && q.imageUrls.length > 0 && (
                                  <div className="flex flex-wrap gap-2">
                                    {q.imageUrls.map((url, imgIdx) => (
                                      <div key={imgIdx} className="relative group">
                                        <img
                                          src={url}
                                          alt={`Ảnh câu ${q.index}`}
                                          className="max-h-28 rounded-lg border border-[#CEDCD6] object-contain bg-white"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateWordQuestion(qIdx, (prev) => ({
                                              ...prev,
                                              imageUrls: (prev.imageUrls || []).filter(
                                                (_, i) => i !== imgIdx
                                              ),
                                            }))
                                          }
                                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#B91C1C] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                          title="Xoá ảnh khỏi câu này"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {q.type === 'mcq' && q.options && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {q.options.map((opt, optIdx) => {
                                      const active = q.correctOption === optIdx;
                                      return (
                                        <button
                                          key={optIdx}
                                          type="button"
                                          onClick={() =>
                                            updateWordQuestion(qIdx, (prev) => ({
                                              ...prev,
                                              correctOption: optIdx,
                                              needsReview: false,
                                            }))
                                          }
                                          className={`text-left px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 cursor-pointer ${
                                            active
                                              ? 'border-[#0F6D4F] bg-[#F0FBF6] text-[#0A362C] font-semibold'
                                              : 'border-[#EBF1EE] bg-[#F8FAF9] text-[#3A524A]'
                                          }`}
                                        >
                                          <span className="font-mono font-bold">
                                            {OPTION_LETTERS[optIdx]}.
                                          </span>
                                          <MathText text={opt} inline className="min-w-0" />
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                {q.type === 'true_false' && q.statements && (
                                  <div className="space-y-1">
                                    {q.statements.map((st, sIdx) => (
                                      <div
                                        key={sIdx}
                                        className="flex items-center justify-between gap-2 text-[11px] px-2.5 py-1.5 rounded-lg bg-[#F8FAF9] border border-[#EBF1EE]"
                                      >
                                        <span className="text-[#0D221D] min-w-0">
                                          <strong>{'abcd'[sIdx]})</strong>{' '}
                                          <MathText text={st.text} inline />
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateWordQuestion(qIdx, (prev) => ({
                                              ...prev,
                                              needsReview: false,
                                              statements: (prev.statements || []).map(
                                                (item, idx2) =>
                                                  idx2 === sIdx
                                                    ? { ...item, isTrue: !item.isTrue }
                                                    : item
                                              ),
                                            }))
                                          }
                                          className={`px-2 py-0.5 rounded font-semibold shrink-0 cursor-pointer ${
                                            st.isTrue
                                              ? 'bg-[#DCFCE7] text-[#0A362C]'
                                              : 'bg-[#FEE2E2] text-[#991B1B]'
                                          }`}
                                        >
                                          {st.isTrue ? 'Đúng' : 'Sai'}
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {q.type === 'short_answer' && (
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="text-[#4A615A]">
                                      {q.questionFormat === 'fill_blank'
                                        ? 'Đáp án điền khuyết:'
                                        : 'Đáp số 4 ô:'}
                                    </span>
                                    <input
                                      type="text"
                                      maxLength={q.questionFormat === 'fill_blank' ? 120 : 6}
                                      value={q.correctAnswer || ''}
                                      onChange={(e) =>
                                        updateWordQuestion(qIdx, (prev) => ({
                                          ...prev,
                                          correctAnswer: e.target.value,
                                          needsReview: !e.target.value.trim(),
                                        }))
                                      }
                                      placeholder={
                                        q.questionFormat === 'fill_blank'
                                          ? 'Nhập từ/số điền vào chỗ trống...'
                                          : 'VD: -2,5'
                                      }
                                      className={`${
                                        q.questionFormat === 'fill_blank' ? 'flex-1 min-w-[160px]' : 'w-24'
                                      } px-2.5 py-1 rounded-lg border border-[#CEDCD6] font-mono text-xs font-semibold text-[#0F4C3F]`}
                                    />
                                  </div>
                                )}

                                {q.type === 'essay' && (
                                  <div>
                                    <label className="block text-[11px] font-medium text-[#4A615A] mb-1">
                                      Đáp án chuẩn / Barem chấm (AI dùng để chấm bài chụp):
                                    </label>
                                    <input
                                      type="text"
                                      value={q.correctAnswer || ''}
                                      onChange={(e) =>
                                        updateWordQuestion(qIdx, (prev) => ({
                                          ...prev,
                                          correctAnswer: e.target.value,
                                          needsReview: false,
                                        }))
                                      }
                                      placeholder="VD: p2 = 300 kPa; m = 12 g (ý a: 0,5đ, ý b: 0,5đ)"
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] text-[11px] text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                                    />
                                  </div>
                                )}

                                <div>
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <label className="block text-[11px] font-medium text-[#4A615A]">
                                      {q.type === 'essay'
                                        ? 'Hướng dẫn giải chi tiết (Tự luận):'
                                        : 'Lời giải / ghi chú:'}
                                    </label>
                                    <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#CEDCD6] bg-[#F8FAF9] text-[10px] text-[#3A524A] hover:text-[#0F4C3F] cursor-pointer">
                                      <ImageIcon className="w-3 h-3" />
                                      <span>+ Ảnh lời giải</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                          handleAttachExtraImageToWordQuestion(
                                            qIdx,
                                            e.target.files?.[0],
                                            'explanationImageUrls'
                                          );
                                          e.target.value = '';
                                        }}
                                        className="hidden"
                                      />
                                    </label>
                                  </div>
                                  <textarea
                                    rows={q.type === 'essay' ? 3 : 1}
                                    value={q.explanation}
                                    onChange={(e) =>
                                      updateWordQuestion(qIdx, (prev) => ({
                                        ...prev,
                                        explanation: e.target.value,
                                        needsReview:
                                          prev.type === 'essay'
                                            ? !e.target.value.trim()
                                            : prev.needsReview,
                                      }))
                                    }
                                    placeholder="Nhập hoặc chỉnh sửa hướng dẫn giải cho câu này (hỗ trợ $...$ LaTeX)..."
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#CEDCD6] bg-[#F8FAF9] text-[11px] focus:outline-none focus:border-[#0F4C3F]"
                                  />
                                  {containsLatexFormula(q.explanation) && (
                                    <div className="mt-1 p-2 rounded-lg bg-[#EFF7F3] border border-[#C5DDD3] text-[11px] text-[#0D221D]">
                                      <MathText
                                        text={q.explanation}
                                        className="whitespace-pre-line leading-relaxed"
                                      />
                                    </div>
                                  )}
                                  {q.explanationImageUrls &&
                                    q.explanationImageUrls.length > 0 && (
                                      <div className="flex flex-wrap gap-2 mt-2">
                                        {q.explanationImageUrls.map((url, imgIdx) => (
                                          <div key={imgIdx} className="relative group">
                                            <img
                                              src={url}
                                              alt={`Ảnh lời giải câu ${q.index}`}
                                              className="max-h-24 rounded-lg border border-[#CEDCD6] object-contain bg-white"
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                updateWordQuestion(qIdx, (prev) => ({
                                                  ...prev,
                                                  explanationImageUrls: (
                                                    prev.explanationImageUrls || []
                                                  ).filter((_, i) => i !== imgIdx),
                                                }))
                                              }
                                              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#B91C1C] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                              title="Xoá ảnh lời giải"
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                </div>
                              </div>
                            ))}
                          {wordFilterMode === 'essay' &&
                            wordQuestions.filter((w) => w.type === 'essay').length === 0 && (
                              <div className="p-4 rounded-xl bg-white border border-[#DAE5E0] text-center text-xs text-[#4A615A]">
                                Chưa có câu tự luận nào trong danh sách. Bạn có thể chuyển loại câu hỏi sang &ldquo;Tự luận&rdquo; ở tab Tất cả hoặc nhấn &ldquo;+ Thêm câu tự luận&rdquo;.
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {createMode === 'json' && (
                <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#0D221D] flex items-center gap-1.5">
                        <FileJson className="w-4 h-4 text-[#0F4C3F]" />
                        <span>Nhập đề kiểm tra mới từ dữ liệu JSON</span>
                      </div>
                      <p className="text-[11px] text-[#597169] mt-0.5">
                        Hỗ trợ định dạng JSON chuẩn xuất từ Ngân hàng câu hỏi Word, tệp sao lưu hoặc mảng câu hỏi có sẵn.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5 text-[#E5C665]" />
                      <span>{jsonFileName ? `File: ${jsonFileName}` : 'Chọn tệp .json'}</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={async (ev) => {
                          const f = ev.target.files?.[0];
                          ev.target.value = '';
                          if (!f) return;
                          const txt = await f.text();
                          setJsonText(txt);
                          handleParseJsonExam(txt, f.name);
                        }}
                      />
                    </label>
                  </div>

                  <textarea
                    rows={5}
                    value={jsonText}
                    onChange={(e) => setJsonText(e.target.value)}
                    placeholder='Dán nội dung JSON đề thi vào đây... VD: { "title": "Đề ôn tập", "questions": [...] }'
                    className="w-full px-3 py-2 rounded-xl border border-[#CEDCD6] bg-white font-mono text-[11px] text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleParseJsonExam(jsonText)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#0F4C3F] bg-white text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Đọc &amp; Kiểm tra JSON</span>
                    </button>
                    {jsonQuestions.length > 0 && (
                      <span className="text-xs font-semibold text-[#0F6D4F] tabular-nums">
                        Đã nhận diện {jsonQuestions.length} câu hỏi hợp lệ
                      </span>
                    )}
                  </div>

                  {jsonWarnings.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-[#FDF8EB] border border-[#EAD8A6] text-[11px] text-[#7A580B]">
                      {jsonWarnings.join(' · ')}
                    </div>
                  )}

                  {jsonQuestions.length > 0 && (
                    <div className="space-y-2 max-h-64 overflow-y-auto pt-2 border-t border-[#DAE5E0]">
                      {jsonQuestions.map((jq, idx) => (
                        <div
                          key={jq.id}
                          className="p-2.5 rounded-xl bg-white border border-[#DAE5E0] text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#0D221D]">
                              Câu {idx + 1} · {QUESTION_FORMAT_LABEL[jq.questionFormat || jq.type]}
                            </span>
                            <span className="text-[11px] text-[#597169] tabular-nums">
                              {jq.topic ? `${jq.topic} · ` : ''}
                              {jq.maxScore}đ
                            </span>
                          </div>
                          <div className="text-[#3A524A] line-clamp-2">{jq.prompt}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {createMode === 'bank' && (() => {
                const qText = bankSearch.trim().toLowerCase();
                const filteredPool = bankCatalogItems.filter((entry) => {
                  if (bankTypeFilter !== 'all' && entry.question.type !== bankTypeFilter) {
                    return false;
                  }
                  if (!qText) return true;
                  return (
                    entry.question.prompt.toLowerCase().includes(qText) ||
                    (entry.question.topic || '').toLowerCase().includes(qText) ||
                    entry.sourceLabel.toLowerCase().includes(qText)
                  );
                });
                const selectedPrompts = new Set(
                  bankSelectedQuestions.map((q) => q.prompt.trim())
                );
                return (
                  <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-[#0D221D] flex items-center gap-1.5">
                        <Database className="w-4 h-4 text-[#0F4C3F]" />
                        <span>Chọn câu hỏi từ Ngân hàng &amp; Kho đề ({bankCatalogItems.length} câu khả dụng)</span>
                      </div>
                      <span className="text-xs font-bold text-[#0F4C3F] tabular-nums">
                        Đã chọn: {bankSelectedQuestions.length} câu
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-[#597169] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={bankSearch}
                          onChange={(e) => setBankSearch(e.target.value)}
                          placeholder="Tìm theo chuyên đề, nội dung hoặc tên tài liệu..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs text-[#0D221D]"
                        />
                      </div>

                      <select
                        value={bankTypeFilter}
                        onChange={(e) => setBankTypeFilter(e.target.value as 'all' | QuestionType)}
                        className="px-2.5 py-1.5 rounded-xl border border-[#CEDCD6] bg-white text-xs text-[#0D221D]"
                      >
                        <option value="all">Mọi dạng câu</option>
                        <option value="mcq">Trắc nghiệm</option>
                        <option value="true_false">Đúng / Sai</option>
                        <option value="short_answer">Trả lời ngắn</option>
                        <option value="essay">Tự luận</option>
                      </select>

                      <div className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          max={Math.max(1, filteredPool.length)}
                          value={bankRandomCount}
                          onChange={(e) =>
                            setBankRandomCount(Math.max(1, Number(e.target.value) || 1))
                          }
                          className="w-14 px-2 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-center font-mono text-xs tabular-nums"
                        />
                        <button
                          type="button"
                          disabled={filteredPool.length === 0}
                          onClick={() => handlePickRandomFromBank(filteredPool, bankRandomCount)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] text-xs font-semibold text-[#8A630D] hover:bg-[#FAF1D6] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Lấy ngẫu nhiên</span>
                        </button>
                      </div>
                    </div>

                    {filteredPool.length === 0 ? (
                      <div className="p-4 rounded-xl bg-white border border-[#DAE5E0] text-center text-xs text-[#597169]">
                        Chưa tìm thấy câu hỏi nào phù hợp trong Ngân hàng câu hỏi &amp; Kho đề.
                      </div>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                        {filteredPool.slice(0, 80).map((entry) => {
                          const picked = selectedPrompts.has(entry.question.prompt.trim());
                          return (
                            <button
                              key={entry.key}
                              type="button"
                              onClick={() => handleToggleBankCatalogItem(entry.question)}
                              className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                                picked
                                  ? 'bg-[#EFF7F3] border-[#0F4C3F]'
                                  : 'bg-white border-[#DAE5E0] hover:border-[#0F4C3F]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-semibold text-[#0F4C3F] truncate">
                                  {entry.sourceLabel} · {QUESTION_FORMAT_LABEL[entry.question.questionFormat || entry.question.type]}
                                </span>
                                <span className="font-semibold shrink-0">
                                  {picked ? '✓ Đã chọn' : '+ Chọn câu'}
                                </span>
                              </div>
                              <div className="text-xs text-[#0D221D] line-clamp-2">
                                {entry.question.prompt}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {createMode === 'ai' && (
                <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#3A524A] mb-1">
                        Môn học
                      </label>
                      <input
                        type="text"
                        value={newSubject}
                        onChange={(e) => setNewSubject(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#CEDCD6] bg-white text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#3A524A] mb-1">
                        Chủ đề / Nội dung kiến thức
                      </label>
                      <input
                        type="text"
                        value={aiTopic}
                        onChange={(e) => setAiTopic(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#CEDCD6] bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-[#4A615A] mb-1">
                        Trắc nghiệm
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={aiMcqCount}
                        onChange={(e) => setAiMcqCount(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#4A615A] mb-1">
                        Đúng / Sai
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={4}
                        value={aiTfCount}
                        onChange={(e) => setAiTfCount(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#4A615A] mb-1">
                        Trả lời ngắn
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={4}
                        value={aiShortCount}
                        onChange={(e) => setAiShortCount(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#4A615A] mb-1">
                        Tự luận
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={4}
                        value={aiEssayCount}
                        onChange={(e) => setAiEssayCount(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={generating}
                    onClick={handleGenerateWithAI}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#EAD8A6] text-[#8A630D] bg-[#FDF8EB] text-xs font-semibold hover:bg-[#FAF1D6] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#B0831A]" />
                    <span>
                      {generating ? 'Đang sinh câu hỏi...' : 'Sinh câu hỏi bằng AI'}
                    </span>
                  </button>

                  {previewQuestions && (
                    <div className="pt-3 space-y-2.5 max-h-72 overflow-y-auto border-t border-[#DAE5E0]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#0F4C3F]">
                          Đã sinh {previewQuestions.length} câu hỏi (chỉnh sửa trực tiếp nếu cần):
                        </div>
                      </div>
                      {previewQuestions.map((q, idx) => (
                        <div
                          key={q.id}
                          className="text-xs text-[#3A524A] bg-white p-3 rounded-lg border border-[#DAE5E0] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#0D221D]">
                              Câu {q.index} ·{' '}
                              {q.type === 'essay'
                                ? 'Tự luận'
                                : q.type === 'true_false'
                                  ? 'Đúng/Sai'
                                  : q.type === 'short_answer'
                                    ? 'Trả lời ngắn'
                                    : 'Trắc nghiệm'}
                            </span>
                            <span className="text-[11px] text-[#597169] tabular-nums">
                              {q.maxScore} điểm
                            </span>
                          </div>
                          <textarea
                            rows={q.type === 'essay' ? 2 : 1}
                            value={q.prompt}
                            onChange={(e) =>
                              setPreviewQuestions((prev) =>
                                prev
                                  ? prev.map((item, i) =>
                                      i === idx ? { ...item, prompt: e.target.value } : item
                                    )
                                  : prev
                              )
                            }
                            className="w-full px-2 py-1 rounded border border-[#CEDCD6] bg-[#F8FAF9] text-xs text-[#0D221D]"
                          />
                          {containsLatexFormula(q.prompt) && (
                            <div className="p-2 rounded bg-[#F8FAF9] border border-[#DAE5E0] text-xs text-[#0D221D]">
                              <MathText
                                text={q.prompt}
                                className="whitespace-pre-line leading-relaxed"
                              />
                            </div>
                          )}
                          {q.type === 'essay' && (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={q.correctAnswer || ''}
                                onChange={(e) =>
                                  setPreviewQuestions((prev) =>
                                    prev
                                      ? prev.map((item, i) =>
                                          i === idx
                                            ? { ...item, correctAnswer: e.target.value }
                                            : item
                                        )
                                      : prev
                                  )
                                }
                                placeholder="Đáp án chuẩn / Barem chấm tự luận..."
                                className="w-full px-2 py-1 rounded border border-[#CEDCD6] bg-[#F8FAF9] text-[11px]"
                              />
                              <textarea
                                rows={2}
                                value={q.explanation}
                                onChange={(e) =>
                                  setPreviewQuestions((prev) =>
                                    prev
                                      ? prev.map((item, i) =>
                                          i === idx
                                            ? { ...item, explanation: e.target.value }
                                            : item
                                        )
                                      : prev
                                  )
                                }
                                placeholder="Hướng dẫn giải chi tiết câu tự luận..."
                                className="w-full px-2 py-1 rounded border border-[#CEDCD6] bg-[#F8FAF9] text-[11px]"
                              />
                              {containsLatexFormula(q.explanation) && (
                                <div className="p-2 rounded bg-[#EFF7F3] border border-[#C5DDD3] text-[11px] text-[#0D221D]">
                                  <MathText
                                    text={q.explanation}
                                    className="whitespace-pre-line leading-relaxed"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {createMode === 'template' && (
                <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] text-sm text-[#3A524A]">
                  Đề mẫu gồm <strong>20 câu Vật lí 12 (HK1)</strong> chuẩn cấu trúc mới: 12 câu Trắc nghiệm, 4 câu Đúng/Sai, 3 câu Trả lời ngắn (4 ô điền số) và 1 câu Tự luận có Hướng dẫn giải chi tiết.
                </div>
              )}

              {createError && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {createError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#CEDCD6] text-sm font-medium text-[#3A524A] hover:bg-[#F8FAF9] cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={
                    generating ||
                    parsingWord ||
                    refiningWordAi ||
                    generatingWordExplanations
                  }
                  className="px-5 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-semibold hover:bg-[#0A362C] disabled:opacity-60 cursor-pointer"
                >
                  {generating
                    ? 'Đang xử lý...'
                    : generatingWordExplanations
                      ? 'Đang tạo lời giải...'
                      : 'Lưu và mở đề'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPhotoGrader && (
        <PhotoEssayGraderModal
          exams={exams}
          onClose={() => setShowPhotoGrader(false)}
        />
      )}

      {editingExam && (
        <ExamEditorModal
          exam={editingExam}
          classes={classes}
          examSubmissions={submissions.filter((s) => s.examId === editingExam.id)}
          initialFilter="all"
          initialQuestionId={editingQuestionId}
          onOpenAiKeySettings={onOpenAiKeySettings}
          onClose={() => {
            setEditingExam(null);
            setEditingQuestionId(null);
          }}
        />
      )}

      {renderQuickAssignModal()}
    </div>
  );
}
