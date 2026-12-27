import {
  AlertTriangle,
  Award,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns2,
  Compass,
  ExternalLink,
  FileCode2,
  FlaskConical,
  Globe,
  HelpCircle,
  Lightbulb,
  Link2,
  List,
  Loader2,
  Lock,
  Maximize2,
  Microscope,
  Minimize2,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Rows2,
  Trash2,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  buildCurriculumTreeForGrade,
  isPhetUrl,
  normalizePhetLanguageUrl,
  sanitizeEmbedUrl,
  type CurriculumLabNode,
} from '../data/physicsLabCurriculum';
import {
  EXPERIMENT_CATEGORY_LABELS,
  VAT_LI_12_EXPERIMENT_QUESTIONS,
  type ExperimentCategoryId,
  type ExperimentQuestionItem,
} from '../data/vatLi12ExperimentBank';
import {
  awardLabIdToUserProfile,
  extractFriendlyFirestoreError,
  normalizeShortNumeric,
  saveStudentGamificationToProfile,
} from '../services/firestoreService';
import {
  deleteVirtualLabDoc,
  subscribePublishedVirtualLabs,
  subscribeTeacherVirtualLabs,
} from '../services/virtualLabService';
import type {
  ClassRoster,
  Classroom,
  LabWorksheetQuestion,
  QuestionType,
  StudentJournalEntry,
  VirtualLabDoc,
} from '../types';
import {
  CUSTOM_LABS_UPDATED_EVENT,
  loadCustomVirtualLabs,
  type CustomVirtualLabRecord,
} from '../utils/customVirtualLabs';
import {
  inferRosterGrade,
  normalizeGradeKey,
  type GradeKey,
} from '../utils/examAssignment';
import {
  awardLabBankQuestionCompletion,
  awardXPAndUpdateStreak,
  loadStudentRewardState,
  recordQuestAction,
  saveStudentRewardState,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  computeStudentProgression,
  LAB_UPDATED_EVENT,
  loadCompletedWorksheetIds,
  loadMasteredFormIds,
  loadSolvedLabIds,
  saveCompletedWorksheetIds,
  saveSolvedLabIds,
  THEORY_UPDATED_EVENT,
  WORKSHEET_XP_REWARD,
} from '../utils/studentGamification';
import { LabWorksheetEditorModal } from './LabWorksheetEditorModal';
import { MathText } from './MathText';
import { PhysicsLabSimStage, type LabSimId } from './PhysicsLabSimulators';

interface PhysicsLabViewProps {
  roleLabel?: 'teacher' | 'student';
  teacherId?: string;
  userId?: string;
  studentKey?: string;
  awardedLabIds?: string[];
  studentClassName?: string;
  activeClassRoster?: ClassRoster | null;
  teacherClasses?: Classroom[];
  entries?: StudentJournalEntry[];
  initialLabTab?: 'sim' | 'virtual' | 'practice';
  onOpenProgress?: () => void;
  onOpenAiKeySettings?: () => void;
  onLabChallengeCompleted?: (nextState: StudentRewardState, labId: string) => void;
}

function normalizeShortCompare(raw: string): string {
  return normalizeShortNumeric(raw);
}

function getSourceKindLabel(kind: CurriculumLabNode['sourceKind']): string {
  if (kind === 'phet') return 'PhET';
  if (kind === 'threejs_builtin') return '3D Three.js';
  if (kind === 'html_file') return 'HTML5';
  return 'Web Lab';
}

function getSourceKindIcon(kind: CurriculumLabNode['sourceKind']) {
  if (kind === 'phet') return Globe;
  if (kind === 'threejs_builtin') return Box;
  if (kind === 'html_file') return FileCode2;
  return Link2;
}

function getQuestionTypeLabel(type: LabWorksheetQuestion['type']): string {
  if (type === 'true_false') return 'Chùm câu hỏi Đúng / Sai';
  if (type === 'short_answer') return 'Điền số liệu';
  return 'Trắc nghiệm 4 lựa chọn';
}

function ExperimentChartPreview({
  chart,
}: {
  chart: NonNullable<ExperimentQuestionItem['chartHint']>;
}) {
  const w = 360;
  const h = 150;
  const padL = 42;
  const padR = 20;
  const padT = 18;
  const padB = 26;

  const xs = chart.points.map((p) => p.x);
  const ys = chart.points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(0.0001, maxY - minY);

  const mapped = chart.points.map((p) => {
    const cx = padL + ((p.x - minX) / spanX) * (w - padL - padR);
    const cy = padT + (1 - (p.y - minY) / spanY) * (h - padT - padB);
    return { ...p, cx, cy };
  });

  return (
    <div className="p-3 rounded-xl bg-[#FAF4E8] border border-[#E6D7BC] space-y-1.5">
      <div className="text-[11px] font-bold text-[#5B3A1B]">{chart.title}</div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full max-w-md h-auto bg-white rounded-lg border border-[#E8DAC0]"
      >
        <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#6B4E2E" strokeWidth="1.5" />
        <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#6B4E2E" strokeWidth="1.5" />
        <text x={padL - 5} y={padT + 4} textAnchor="end" fontSize="9" fill="#6B4E2E">
          {maxY}
        </text>
        <text x={padL - 5} y={h - padB} textAnchor="end" fontSize="9" fill="#6B4E2E">
          {minY}
        </text>
        <text x={w - padR} y={h - 6} textAnchor="end" fontSize="9" fill="#6B4E2E">
          {chart.xLabel}: {maxX}
        </text>
        <text x={padL + 6} y={padT + 8} fontSize="9" fill="#0F766E" fontWeight="bold">
          {chart.yLabel}
        </text>
        <polyline
          fill="none"
          stroke="#B45309"
          strokeWidth="2.5"
          points={mapped.map((m) => `${m.cx.toFixed(1)},${m.cy.toFixed(1)}`).join(' ')}
        />
        {mapped.map((m, idx) => (
          <g key={idx}>
            <circle cx={m.cx} cy={m.cy} r={m.label ? 4.5 : 3} fill={m.label ? '#DC2626' : '#B45309'} />
            {m.label && (
              <text
                x={m.cx + 5}
                y={m.cy - 6}
                fontSize="9.5"
                fontWeight="bold"
                fill="#B91C1C"
              >
                {m.label}({m.x}; {m.y})
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function PhysicsLabView({
  roleLabel = 'teacher',
  teacherId,
  userId,
  studentKey = 'guest',
  awardedLabIds = [],
  studentClassName = '',
  activeClassRoster = null,
  teacherClasses = [],
  entries = [],
  initialLabTab = 'sim',
  onOpenProgress,
  onOpenAiKeySettings,
  onLabChallengeCompleted,
}: PhysicsLabViewProps) {
  const { effectiveTheme } = useAppTheme();
  const isTet = effectiveTheme === 'tet';

  const lockedStudentGrade = useMemo<GradeKey | null>(() => {
    if (roleLabel !== 'student') return null;
    if (activeClassRoster) {
      const g = inferRosterGrade(activeClassRoster, teacherClasses);
      if (g) return g;
    }
    if (studentClassName.trim()) {
      return normalizeGradeKey(studentClassName);
    }
    return null;
  }, [roleLabel, activeClassRoster, teacherClasses, studentClassName]);

  const [mainMode, setMainMode] = useState<'curriculum_lab' | 'sgk_bank'>(() =>
    initialLabTab === 'practice' ? 'sgk_bank' : 'curriculum_lab'
  );

  useEffect(() => {
    if (initialLabTab === 'practice') {
      setMainMode('sgk_bank');
    } else {
      setMainMode('curriculum_lab');
    }
  }, [initialLabTab]);

  const [selectedGrade, setSelectedGrade] = useState<GradeKey>(
    () => lockedStudentGrade || '12'
  );

  useEffect(() => {
    if (lockedStudentGrade) {
      setSelectedGrade(lockedStudentGrade);
    }
  }, [lockedStudentGrade]);

  const effectiveGrade: GradeKey = lockedStudentGrade || selectedGrade;

  // Dynamic Firestore & IndexedDB virtual labs
  const [dynamicLabs, setDynamicLabs] = useState<VirtualLabDoc[]>([]);
  const [localHtmlRecords, setLocalHtmlRecords] = useState<CustomVirtualLabRecord[]>([]);

  useEffect(() => {
    if (roleLabel === 'teacher' && teacherId) {
      return subscribeTeacherVirtualLabs(teacherId, setDynamicLabs);
    }
    return subscribePublishedVirtualLabs(setDynamicLabs);
  }, [roleLabel, teacherId]);

  useEffect(() => {
    let mounted = true;
    const syncLocal = () => {
      loadCustomVirtualLabs()
        .then((rows) => {
          if (mounted) setLocalHtmlRecords(rows);
        })
        .catch(() => {});
    };
    syncLocal();
    window.addEventListener(CUSTOM_LABS_UPDATED_EVENT, syncLocal);
    return () => {
      mounted = false;
      window.removeEventListener(CUSTOM_LABS_UPDATED_EVENT, syncLocal);
    };
  }, []);

  const visibleDynamicLabs = useMemo(() => {
    if (roleLabel === 'teacher') return dynamicLabs;
    return dynamicLabs.filter((d) => d.isPublished !== false);
  }, [dynamicLabs, roleLabel]);

  const curriculumTree = useMemo(
    () => buildCurriculumTreeForGrade(effectiveGrade, visibleDynamicLabs),
    [effectiveGrade, visibleDynamicLabs]
  );

  const flatGradeLabs = useMemo(() => {
    const list: Array<{
      lab: CurriculumLabNode;
      chapterId: string;
      chapterTitle: string;
      lessonId: string;
      lessonOrder: string;
      lessonTitle: string;
    }> = [];
    curriculumTree.forEach((ch) => {
      ch.lessons.forEach((ls) => {
        ls.labs.forEach((lab) => {
          list.push({
            lab,
            chapterId: ch.id,
            chapterTitle: ch.title,
            lessonId: ls.id,
            lessonOrder: ls.order,
            lessonTitle: ls.title,
          });
        });
      });
    });
    return list;
  }, [curriculumTree]);

  const [activeLabId, setActiveLabId] = useState<string>('');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (flatGradeLabs.length === 0) {
      setActiveLabId('');
      return;
    }
    const stillExists = flatGradeLabs.find((x) => x.lab.id === activeLabId);
    const chosen = stillExists || flatGradeLabs[0];
    if (!stillExists) {
      setActiveLabId(chosen.lab.id);
    }
    setExpandedChapters((prev) => ({ ...prev, [chosen.chapterId]: true }));
    setExpandedLessons((prev) => ({ ...prev, [chosen.lessonId]: true }));
  }, [flatGradeLabs, activeLabId]);

  const activeContext = useMemo(
    () => flatGradeLabs.find((x) => x.lab.id === activeLabId) || flatGradeLabs[0] || null,
    [flatGradeLabs, activeLabId]
  );
  const activeLab = activeContext?.lab || null;

  // Compact layout & drawer state (no squeezed columns on standard desktop/mobile)
  const [desktopLayout, setDesktopLayout] = useState<'split' | 'stacked'>('split');
  const [isTreeDrawerOpen, setIsTreeDrawerOpen] = useState(false);
  const [isTreePinned, setIsTreePinned] = useState(false);
  const [isSimMinimized, setIsSimMinimized] = useState(false);
  const [showLabHint, setShowLabHint] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeReloadTick, setIframeReloadTick] = useState(0);
  const [phetLang, setPhetLang] = useState<'vi' | 'en'>('vi');
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveQuestionIdx(0);
    setIsSimMinimized(false);
    setShowLabHint(false);
  }, [activeLabId]);

  // Sync fullscreen state on Escape/browser exit
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = stageContainerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  // Worksheet practice state (keyed by `${labId}:${questionId}`)
  const [wsMcqDrafts, setWsMcqDrafts] = useState<Record<string, number>>({});
  const [wsTfDrafts, setWsTfDrafts] = useState<Record<string, (boolean | null)[]>>({});
  const [wsShortDrafts, setWsShortDrafts] = useState<Record<string, string>>({});
  const [wsVerifiedQuestionIds, setWsVerifiedQuestionIds] = useState<Record<string, boolean>>({});
  const [wsSubmittedLabs, setWsSubmittedLabs] = useState<Record<string, boolean>>({});
  const [lockingQuestionId, setLockingQuestionId] = useState<string | null>(null);
  const [isSubmittingWorksheet, setIsSubmittingWorksheet] = useState(false);
  const [worksheetFeedback, setWorksheetFeedback] = useState<{
    type: 'error' | 'warning' | 'success';
    title: string;
    detail: string;
  } | null>(null);
  const questionPanelRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showWorksheetToast = (
    type: 'error' | 'warning' | 'success',
    title: string,
    detail: string
  ) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setWorksheetFeedback({ type, title, detail });
    if (type === 'success') {
      toastTimerRef.current = window.setTimeout(() => {
        setWorksheetFeedback((prev) => (prev?.type === 'success' ? null : prev));
        toastTimerRef.current = null;
      }, 6000);
    }
  };

  useEffect(() => {
    setWorksheetFeedback(null);
  }, [activeLabId]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Gamification & XP tracking
  const [solvedLabIds, setSolvedLabIds] = useState<Set<string>>(() => loadSolvedLabIds());
  const [completedWorksheetIds, setCompletedWorksheetIds] = useState<Set<string>>(() =>
    loadCompletedWorksheetIds()
  );
  const [masteredTheoryIds, setMasteredTheoryIds] = useState<Set<string>>(() =>
    loadMasteredFormIds()
  );
  const [xpBanner, setXpBanner] = useState<{
    title: string;
    xpGained: number;
    alreadyAwarded?: boolean;
    newRankTitle?: string;
  } | null>(null);

  const effectiveCompletedLabIds = useMemo(() => {
    const merged = new Set<string>(completedWorksheetIds);
    awardedLabIds.forEach((id) => {
      if (id) merged.add(id);
    });
    return merged;
  }, [completedWorksheetIds, awardedLabIds]);

  useEffect(() => {
    const sync = () => {
      setSolvedLabIds(loadSolvedLabIds());
      setCompletedWorksheetIds(loadCompletedWorksheetIds());
      setMasteredTheoryIds(loadMasteredFormIds());
    };
    window.addEventListener(LAB_UPDATED_EVENT, sync);
    window.addEventListener(THEORY_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LAB_UPDATED_EVENT, sync);
      window.removeEventListener(THEORY_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const progression = useMemo(
    () =>
      computeStudentProgression(
        entries,
        masteredTheoryIds,
        solvedLabIds,
        undefined,
        0,
        undefined,
        undefined,
        effectiveCompletedLabIds,
        lockedStudentGrade
      ),
    [entries, masteredTheoryIds, solvedLabIds, effectiveCompletedLabIds, lockedStudentGrade]
  );

  // Teacher Editor Modal & Delete Confirm
  const [editorState, setEditorState] = useState<{
    open: boolean;
    initialChapterId?: string;
    initialLessonId?: string;
    editingLab?: CurriculumLabNode | null;
    existingOverrideDoc?: VirtualLabDoc | null;
  }>({ open: false });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openAddLabModal = (chapterId?: string, lessonId?: string) => {
    setEditorState({
      open: true,
      initialChapterId: chapterId || activeContext?.chapterId || curriculumTree[0]?.id,
      initialLessonId:
        lessonId || activeContext?.lessonId || curriculumTree[0]?.lessons[0]?.id,
      editingLab: null,
      existingOverrideDoc: null,
    });
  };

  const openEditLabModal = (lab: CurriculumLabNode) => {
    const overrideDoc = lab.isBuiltin
      ? dynamicLabs.find((d) => d.overrideTargetId === lab.id) || null
      : dynamicLabs.find((d) => d.id === lab.id) || null;
    setEditorState({
      open: true,
      initialChapterId: lab.chapterId,
      initialLessonId: lab.lessonId,
      editingLab: lab,
      existingOverrideDoc: overrideDoc,
    });
  };

  const handleDeleteDynamicLab = async (lab: CurriculumLabNode) => {
    const targetDocId = lab.isBuiltin
      ? dynamicLabs.find((d) => d.overrideTargetId === lab.id)?.id
      : lab.id;
    if (!targetDocId) return;
    await deleteVirtualLabDoc(targetDocId);
    setConfirmDeleteId(null);
  };

  // Resolved simulation source
  const resolvedEmbedUrl = useMemo(() => {
    if (!activeLab?.embedUrl) return '';
    const clean = sanitizeEmbedUrl(activeLab.embedUrl);
    if (activeLab.sourceKind === 'phet' || isPhetUrl(clean)) {
      return normalizePhetLanguageUrl(clean, phetLang);
    }
    return clean;
  }, [activeLab, phetLang]);

  const resolvedHtmlContent = useMemo(() => {
    if (!activeLab) return '';
    if (activeLab.htmlContent) return activeLab.htmlContent;
    const localHit = localHtmlRecords.find((r) => r.id === activeLab.id);
    return localHit?.htmlContent || '';
  }, [activeLab, localHtmlRecords]);

  // Evaluate worksheet questions for activeLab
  const wsKey = (qId: string) => `${activeLab?.id || 'lab'}:${qId}`;

  const isWorksheetQuestionAnswered = (q: LabWorksheetQuestion): boolean => {
    const key = wsKey(q.id);
    if (q.type === 'mcq') {
      return typeof wsMcqDrafts[key] === 'number' && Number.isInteger(wsMcqDrafts[key]);
    }
    if (q.type === 'true_false') {
      const sts = q.statements || [];
      if (sts.length === 0) return false;
      const ans = wsTfDrafts[key] || [];
      return sts.every((_, idx) => typeof ans[idx] === 'boolean');
    }
    return (wsShortDrafts[key] || '').trim().length > 0;
  };

  const evaluateWorksheetQuestion = (
    q: LabWorksheetQuestion
  ): { ratio: number; isFullyCorrect: boolean } => {
    const key = wsKey(q.id);
    if (q.type === 'mcq') {
      const ok = wsMcqDrafts[key] === q.correctOption;
      return { ratio: ok ? 1 : 0, isFullyCorrect: ok };
    }
    if (q.type === 'true_false') {
      const ans = wsTfDrafts[key] || [];
      const sts = q.statements || [];
      if (sts.length === 0) return { ratio: 0, isFullyCorrect: false };
      const rightCount = sts.filter((st, idx) => ans[idx] === st.isTrue).length;
      return {
        ratio: rightCount / sts.length,
        isFullyCorrect: rightCount === sts.length,
      };
    }
    const ok =
      normalizeShortCompare(wsShortDrafts[key] || '') ===
      normalizeShortCompare(q.correctAnswer || '');
    return { ratio: ok ? 1 : 0, isFullyCorrect: ok };
  };

  const activeWorksheetSummary = useMemo(() => {
    if (!activeLab || !activeLab.questions.length) {
      return {
        total: 0,
        verifiedCount: 0,
        correctCount: 0,
        requiredCorrect: 0,
        pct: 0,
        passed: false,
      };
    }
    const total = activeLab.questions.length;
    let verifiedCount = 0;
    let correctCount = 0;
    activeLab.questions.forEach((q) => {
      if (wsVerifiedQuestionIds[wsKey(q.id)] && isWorksheetQuestionAnswered(q)) {
        verifiedCount += 1;
      }
      if (evaluateWorksheetQuestion(q).isFullyCorrect) {
        correctCount += 1;
      }
    });
    const requiredCorrect =
      total === 2 ? 2 : Math.max(1, Math.ceil((total * 2) / 3));
    const pct = Math.round((correctCount / total) * 100);
    return {
      total,
      verifiedCount,
      correctCount,
      requiredCorrect,
      pct,
      passed: correctCount >= requiredCorrect,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLab, wsMcqDrafts, wsTfDrafts, wsShortDrafts, wsVerifiedQuestionIds]);

  const clearQuestionVerification = (qId: string) => {
    if (!activeLab) return;
    const key = wsKey(qId);
    setWsVerifiedQuestionIds((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setWsSubmittedLabs((prev) => {
      if (!prev[activeLab.id]) return prev;
      return { ...prev, [activeLab.id]: false };
    });
  };

  const handleVerifyQuestion = (q: LabWorksheetQuestion, qIdx: number) => {
    if (!activeLab || lockingQuestionId) return;
    setLockingQuestionId(q.id);
    try {
      if (!isWorksheetQuestionAnswered(q)) {
        const hint =
          q.type === 'mcq'
            ? 'chọn 1 đáp án'
            : q.type === 'true_false'
              ? 'chọn Đúng hoặc Sai cho đầy đủ tất cả các ý'
              : 'nhập kết quả trả lời';
        showWorksheetToast(
          'warning',
          `Câu ${qIdx + 1} chưa có câu trả lời`,
          `Vui lòng ${hint} cho Câu ${qIdx + 1} trước khi bấm «Gửi câu trả lời & Khóa trạng thái».`
        );
        return;
      }

      const key = wsKey(q.id);
      const nextVerifiedMap = { ...wsVerifiedQuestionIds, [key]: true };
      setWsVerifiedQuestionIds(nextVerifiedMap);

      const remainingIdx = activeLab.questions.findIndex(
        (item) =>
          item.id !== q.id &&
          (!nextVerifiedMap[wsKey(item.id)] || !isWorksheetQuestionAnswered(item))
      );
      const lockedTotal = activeLab.questions.filter(
        (item) => Boolean(nextVerifiedMap[wsKey(item.id)] && isWorksheetQuestionAnswered(item))
      ).length;

      if (remainingIdx === -1) {
        showWorksheetToast(
          'success',
          `Đã khóa trạng thái Câu ${qIdx + 1} (${lockedTotal}/${activeLab.questions.length} câu)`,
          `Bạn đã khóa đủ toàn bộ câu hỏi. Bấm «Nộp bài thực hành (+${activeLab.xpReward || WORKSHEET_XP_REWARD} XP)» để hoàn tất!`
        );
      } else {
        const remainingCount = activeLab.questions.length - lockedTotal;
        showWorksheetToast(
          'success',
          `Đã khóa trạng thái Câu ${qIdx + 1} (${lockedTotal}/${activeLab.questions.length})`,
          `Còn ${remainingCount} câu chưa khóa. Bạn có thể chuyển sang Câu ${remainingIdx + 1} ngay bên trên.`
        );
      }
    } catch (err) {
      showWorksheetToast(
        'error',
        `Không thể khóa trạng thái Câu ${qIdx + 1}`,
        err instanceof Error ? err.message : 'Vui lòng thử bấm lại.'
      );
    } finally {
      setLockingQuestionId(null);
    }
  };

  const handleSubmitWorksheet = async () => {
    if (!activeLab || activeLab.questions.length === 0 || isSubmittingWorksheet) return;

    setIsSubmittingWorksheet(true);
    try {
      // (1) Check completion strictly per question.id
      const unsubmitted = activeLab.questions
        .map((q, idx) => ({ q, idx }))
        .filter(({ q }) => !wsVerifiedQuestionIds[wsKey(q.id)] || !isWorksheetQuestionAnswered(q));

      if (unsubmitted.length > 0) {
        const missingNums = unsubmitted.map(({ idx }) => `Câu ${idx + 1}`).join(', ');
        setActiveQuestionIdx(unsubmitted[0].idx);
        showWorksheetToast(
          'warning',
          `Chưa khóa đủ câu hỏi (${activeLab.questions.length - unsubmitted.length}/${activeLab.questions.length} câu)`,
          `Còn ${unsubmitted.length} câu chưa khóa trạng thái: ${missingNums}. Đã chuyển tới Câu ${unsubmitted[0].idx + 1} để bạn hoàn tất.`
        );
        questionPanelRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
        return;
      }

      if (roleLabel !== 'student') {
        setWsSubmittedLabs((prev) => ({ ...prev, [activeLab.id]: true }));
        showWorksheetToast(
          'success',
          'Đã chấm thử thách (Chế độ giáo viên)',
          `Kết quả hiện tại: ${activeWorksheetSummary.correctCount}/${activeWorksheetSummary.total} câu đúng.`
        );
        return;
      }

      if (!activeWorksheetSummary.passed) {
        setWsSubmittedLabs((prev) => ({ ...prev, [activeLab.id]: true }));
        showWorksheetToast(
          'warning',
          `Chưa đủ điều kiện nhận XP (${activeWorksheetSummary.correctCount}/${activeWorksheetSummary.total} câu đúng)`,
          `Cần đúng tối thiểu ${activeWorksheetSummary.requiredCorrect}/${activeWorksheetSummary.total} câu để nhận +${activeLab.xpReward || WORKSHEET_XP_REWARD} XP. Hãy xem gợi ý giải thích và điều chỉnh các câu chưa đúng rồi gửi lại!`
        );
        return;
      }

      // (2) Wrap submit + XP award inside try/catch/finally
      setWorksheetFeedback(null);
      const prevRewardState = loadStudentRewardState(studentKey);
      const prevCompletedSet = loadCompletedWorksheetIds();
      const now = new Date();
      const nowMs = now.getTime();

      try {
        const wasAlreadyCompleted =
          effectiveCompletedLabIds.has(activeLab.id) ||
          (prevRewardState.awardedLabIds || []).includes(activeLab.id);

        const prevProg = computeStudentProgression(
          entries,
          masteredTheoryIds,
          solvedLabIds,
          undefined,
          0,
          undefined,
          undefined,
          effectiveCompletedLabIds,
          lockedStudentGrade
        );

        const xpRewardAmount = Math.max(0, Math.round(activeLab.xpReward || WORKSHEET_XP_REWARD));
        const xpToAward = wasAlreadyCompleted ? 0 : xpRewardAmount;

        const awardedLabSet = new Set(prevRewardState.awardedLabIds || []);
        const nextLabTimes: Record<string, number> = {
          ...(prevRewardState.labAwardedAtById || {}),
        };
        if (!awardedLabSet.has(activeLab.id)) {
          awardedLabSet.add(activeLab.id);
          nextLabTimes[activeLab.id] = nowMs;
        }

        const withAwardedMeta: StudentRewardState = {
          ...prevRewardState,
          awardedLabIds: Array.from(awardedLabSet),
          labAwardedAtById: nextLabTimes,
        };

        const withQuestState = recordQuestAction({
          studentKey,
          actionKey: 'complete_3d_lab',
          delta: 1,
          now,
          state: withAwardedMeta,
        });

        // Unified XP + streak helper
        const xpOutcome =
          xpToAward > 0
            ? awardXPAndUpdateStreak({
                studentKey,
                amount: xpToAward,
                source: 'lab_worksheet',
                now,
                state: withQuestState,
              })
            : {
                state: saveStudentRewardState(studentKey, withQuestState),
                xpAwarded: 0,
                streak: withQuestState.streak,
                lastActiveDate: withQuestState.lastActiveDate,
                streakUpdated: false,
              };

        const finalState = xpOutcome.state;

        if (userId) {
          await awardLabIdToUserProfile(
            userId,
            activeLab.id,
            JSON.stringify(finalState),
            { throwOnError: true }
          );
        }

        const nextCompleted = new Set(prevCompletedSet);
        nextCompleted.add(activeLab.id);
        saveCompletedWorksheetIds(nextCompleted);

        const mergedCompleted = new Set(effectiveCompletedLabIds);
        mergedCompleted.add(activeLab.id);
        setCompletedWorksheetIds(nextCompleted);
        setWsSubmittedLabs((prev) => ({ ...prev, [activeLab.id]: true }));
        onLabChallengeCompleted?.(finalState, activeLab.id);

        const nextProg = computeStudentProgression(
          entries,
          masteredTheoryIds,
          solvedLabIds,
          undefined,
          0,
          undefined,
          undefined,
          mergedCompleted,
          lockedStudentGrade
        );

        const newRankTitle =
          nextProg.currentRank.level > prevProg.currentRank.level
            ? nextProg.currentRank.title
            : undefined;

        setXpBanner({
          title: activeLab.shortTitle || activeLab.title,
          xpGained: xpOutcome.xpAwarded,
          alreadyAwarded: wasAlreadyCompleted,
          newRankTitle,
        });

        showWorksheetToast(
          'success',
          xpOutcome.xpAwarded > 0
            ? `Nộp bài thành công! +${xpOutcome.xpAwarded} XP`
            : 'Đã hoàn thành lại bài thực hành!',
          xpOutcome.xpAwarded > 0
            ? `Đã lưu XP vào Firebase và giữ chuỗi học tập (${xpOutcome.streak} ngày liên tiếp).`
            : 'Bài thí nghiệm này đã được ghi nhận và cộng XP trước đó.'
        );
      } catch (err) {
        saveStudentRewardState(studentKey, prevRewardState);
        saveCompletedWorksheetIds(prevCompletedSet);

        const errCode =
          err &&
          typeof err === 'object' &&
          'code' in err &&
          typeof (err as { code?: unknown }).code === 'string'
            ? (err as { code: string }).code
            : '';
        const friendlyDetail = extractFriendlyFirestoreError(err);
        const rawFallback = err instanceof Error ? err.message : String(err);

        showWorksheetToast(
          'error',
          `Lỗi lưu XP lên Firebase${errCode ? ` (${errCode})` : ''}`,
          friendlyDetail ||
            rawFallback ||
            'Không thể kết nối tới máy chủ Firebase. Vui lòng thử nộp lại!'
        );
      }
    } finally {
      setIsSubmittingWorksheet(false);
    }
  };

  // Secondary Tab: 31 SGK Bank Questions state
  const [categoryFilter, setCategoryFilter] = useState<ExperimentCategoryId>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | Exclude<QuestionType, 'essay'>>('all');
  const [mcqDrafts, setMcqDrafts] = useState<Record<string, number>>({});
  const [tfDrafts, setTfDrafts] = useState<Record<string, (boolean | null)[]>>({});
  const [shortDrafts, setShortDrafts] = useState<Record<string, string>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const filteredQuestions = useMemo(
    () =>
      VAT_LI_12_EXPERIMENT_QUESTIONS.filter((q) => {
        if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;
        if (typeFilter !== 'all' && q.type !== typeFilter) return false;
        return true;
      }),
    [categoryFilter, typeFilter]
  );

  const isBankQuestionCorrect = (q: ExperimentQuestionItem): boolean => {
    if (q.type === 'mcq') return mcqDrafts[q.id] === q.correctOption;
    if (q.type === 'true_false') {
      const ans = tfDrafts[q.id] || [];
      return (q.statements || []).every((st, idx) => ans[idx] === st.isTrue);
    }
    if (q.type === 'short_answer') {
      return (
        normalizeShortCompare(shortDrafts[q.id] || '') ===
        normalizeShortCompare(q.correctAnswer || '')
      );
    }
    return false;
  };

  const handleCheckBankQuestion = (q: ExperimentQuestionItem) => {
    setCheckedIds((prev) => ({ ...prev, [q.id]: true }));
    if (roleLabel !== 'student') return;
    if (isBankQuestionCorrect(q) && !solvedLabIds.has(q.id)) {
      const nextSolved = new Set(solvedLabIds);
      nextSolved.add(q.id);
      const prevProg = computeStudentProgression(
        entries,
        masteredTheoryIds,
        solvedLabIds,
        undefined,
        0,
        undefined,
        undefined,
        completedWorksheetIds
      );
      const nextProg = computeStudentProgression(
        entries,
        masteredTheoryIds,
        nextSolved,
        undefined,
        0,
        undefined,
        undefined,
        completedWorksheetIds
      );
      setSolvedLabIds(nextSolved);
      saveSolvedLabIds(nextSolved);
      const xpGained = Math.max(15, nextProg.totalXp - prevProg.totalXp);
      const awarded = awardLabBankQuestionCompletion({
        studentKey,
        questionId: q.id,
        xpReward: xpGained,
      });
      if (userId && awarded.awardedNow) {
        void saveStudentGamificationToProfile(userId, JSON.stringify(awarded.state));
      }
      onLabChallengeCompleted?.(awarded.state, q.id);
      setXpBanner({
        title: `${q.sourceOrder} (${q.topicTag})`,
        xpGained: awarded.xpGained > 0 ? awarded.xpGained : xpGained,
        newRankTitle:
          nextProg.currentRank.level > prevProg.currentRank.level
            ? nextProg.currentRank.title
            : undefined,
      });
    }
  };

  const completedInGradeCount = useMemo(
    () => flatGradeLabs.filter((x) => effectiveCompletedLabIds.has(x.lab.id)).length,
    [flatGradeLabs, effectiveCompletedLabIds]
  );

  const safeActiveIdx = activeLab?.questions.length
    ? Math.min(activeQuestionIdx, activeLab.questions.length - 1)
    : 0;
  const currentQuestion = activeLab?.questions[safeActiveIdx] || null;
  const isLabSubmitted = activeLab ? Boolean(wsSubmittedLabs[activeLab.id]) : false;

  const renderCurriculumTreeBody = (isDrawerContext: boolean) => (
    <div className="space-y-2">
      {curriculumTree.map((chapter) => {
        const isChOpen = expandedChapters[chapter.id] !== false;
        const chapterLabCount = chapter.lessons.reduce((s, l) => s + l.labs.length, 0);

        return (
          <div
            key={chapter.id}
            className="rounded-xl border border-[#E6D7BC] bg-[#FBF6EB]/75 overflow-hidden"
          >
            <button
              type="button"
              onClick={() =>
                setExpandedChapters((p) => ({
                  ...p,
                  [chapter.id]: !isChOpen,
                }))
              }
              className="w-full px-3 py-2.5 text-left flex items-start justify-between gap-2 hover:bg-[#F5EBD7]/70 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#B45309]">
                  {chapter.code} · {chapterLabCount} thí nghiệm
                </div>
                <div className="text-xs font-bold text-[#3D2410] leading-snug">
                  {chapter.title}
                </div>
              </div>
              {isChOpen ? (
                <ChevronDown className="w-4 h-4 text-[#8C6D46] shrink-0 mt-0.5" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#8C6D46] shrink-0 mt-0.5" />
              )}
            </button>

            {isChOpen && (
              <div className="px-2 pb-2 space-y-1.5 border-t border-[#E6D7BC] bg-[#FFFDF8]">
                {chapter.lessons.map((lesson) => {
                  const hasLabs = lesson.labs.length > 0;
                  const isLsOpen = expandedLessons[lesson.id] ?? hasLabs;

                  return (
                    <div key={lesson.id} className="pt-1.5">
                      <div className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg hover:bg-[#FAF3E4]">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedLessons((p) => ({
                              ...p,
                              [lesson.id]: !isLsOpen,
                            }))
                          }
                          className="flex-1 text-left flex items-center gap-1.5 min-w-0 cursor-pointer"
                        >
                          {isLsOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-[#9C7A54] shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-[#9C7A54] shrink-0" />
                          )}
                          <span className="text-[11px] font-semibold text-[#5B3A1B] truncate">
                            {lesson.order} · {lesson.title}
                          </span>
                        </button>

                        {roleLabel === 'teacher' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isDrawerContext) setIsTreeDrawerOpen(false);
                              openAddLabModal(chapter.id, lesson.id);
                            }}
                            className="p-1 rounded text-[#0F766E] hover:bg-teal-50 shrink-0 cursor-pointer"
                            title="Gắn thêm PhET / HTML5 vào bài này"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {isLsOpen && (
                        <div className="pl-3.5 pr-1 py-1 space-y-1">
                          {lesson.labs.length === 0 ? (
                            <div className="text-[11px] text-[#9C7A54] italic px-2 py-1">
                              Chưa có mô phỏng gắn vào bài này
                            </div>
                          ) : (
                            lesson.labs.map((lab) => {
                              const selected = activeLab?.id === lab.id;
                              const done = effectiveCompletedLabIds.has(lab.id);
                              const SrcIcon = getSourceKindIcon(lab.sourceKind);
                              const hasOverride =
                                lab.isBuiltin &&
                                dynamicLabs.some((d) => d.overrideTargetId === lab.id);
                              const canDelete =
                                roleLabel === 'teacher' && (!lab.isBuiltin || hasOverride);

                              return (
                                <div
                                  key={lab.id}
                                  className={`group rounded-xl border p-2 transition-colors ${
                                    selected
                                      ? 'bg-[#FEF3C7]/85 border-[#D97706] text-[#4A2611]'
                                      : 'bg-white border-[#E8DAC0] hover:border-[#C9A875] text-[#4A2E14]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveLabId(lab.id);
                                      if (isDrawerContext) {
                                        setIsTreeDrawerOpen(false);
                                      }
                                    }}
                                    className="w-full text-left cursor-pointer space-y-1"
                                  >
                                    <div className="flex items-start justify-between gap-1.5">
                                      <div className="flex items-center gap-1.5 text-xs font-bold leading-snug min-w-0">
                                        <SrcIcon className="w-3.5 h-3.5 shrink-0 text-[#0F766E]" />
                                        <span className="truncate">
                                          {lab.shortTitle || lab.title}
                                        </span>
                                      </div>
                                      {done && (
                                        <CheckCircle2
                                          className="w-4 h-4 text-emerald-600 shrink-0"
                                          aria-label="Đã chinh phục · Đã nhận XP"
                                        />
                                      )}
                                    </div>
                                    <div className="text-[10px] text-[#7C5F3B] flex flex-wrap items-center justify-between gap-1 tabular-nums">
                                      <span>
                                        {getSourceKindLabel(lab.sourceKind)} · {lab.questions.length} câu
                                      </span>
                                      {done ? (
                                        <span className="font-bold text-emerald-700">
                                          Đã nhận XP
                                        </span>
                                      ) : (
                                        <span className="font-bold text-[#B45309]">
                                          +{lab.xpReward || 30} XP
                                        </span>
                                      )}
                                    </div>
                                  </button>

                                  {roleLabel === 'teacher' && (
                                    <div className="flex items-center justify-end gap-1 pt-1 mt-1 border-t border-[#EFE3CC]">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (isDrawerContext) setIsTreeDrawerOpen(false);
                                          openEditLabModal(lab);
                                        }}
                                        className="px-2 py-0.5 rounded text-[10px] font-bold text-[#5B3A1B] hover:bg-[#FAF1E0] inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Pencil className="w-2.5 h-2.5" /> Sửa
                                      </button>
                                      {canDelete &&
                                        (confirmDeleteId === lab.id ? (
                                          <div className="flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() => void handleDeleteDynamicLab(lab)}
                                              className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                                            >
                                              Xoá
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setConfirmDeleteId(null)}
                                              className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                                            >
                                              Huỷ
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteId(lab.id)}
                                            className="px-2 py-0.5 rounded text-[10px] font-bold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                                          >
                                            <Trash2 className="w-2.5 h-2.5" /> Xoá
                                          </button>
                                        ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className="relative rounded-3xl overflow-x-clip min-h-[calc(100vh-5rem)] p-3 sm:p-4 lg:p-5 space-y-4 border border-[#E5D4B6]"
      style={{
        background:
          'linear-gradient(180deg, #FBF3E4 0%, #F3E4CA 52%, #E8D2AE 100%)',
      }}
    >
      {/* Subtle oak desk grain & corner botanical/stationery props (strictly pointer-events-none) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 rounded-3xl opacity-35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(160,115,62,0.06) 0px, rgba(160,115,62,0.06) 2px, transparent 2px, transparent 28px), repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 6px)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-amber-200/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:flex items-end gap-1.5 absolute bottom-4 left-4 px-3 py-1.5 rounded-lg bg-[#E4CFA8]/80 border border-[#C8AC7D]/70 shadow-sm -rotate-3 opacity-75"
      >
        {Array.from({ length: 8 }).map((_, idx) => (
          <span
            key={idx}
            className={`w-[1.5px] rounded-full bg-[#8B6338]/70 ${
              idx % 2 === 0 ? 'h-3.5' : 'h-2'
            }`}
          />
        ))}
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 120 80"
        className="pointer-events-none select-none hidden md:block absolute top-1.5 right-2 w-24 h-16 opacity-65"
      >
        <path
          d="M 118 8 Q 82 26 42 18 T 8 36"
          fill="none"
          stroke={isTet ? '#78350F' : '#5B7C4B'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="90" cy="18" r="6.5" fill={isTet ? '#FACC15' : '#A3C585'} />
        <circle cx="62" cy="20" r="5.5" fill={isTet ? '#FBBF24' : '#84A96C'} />
        <circle cx="34" cy="25" r="4.5" fill={isTet ? '#FDE047' : '#B7D79B'} />
      </svg>

      {/* Floating Toast for Validation / Firebase Errors / Success */}
      {worksheetFeedback && (
        <div
          role={worksheetFeedback.type === 'error' ? 'alert' : 'status'}
          className={`fixed top-4 right-4 z-[80] max-w-md w-[calc(100vw-2rem)] rounded-2xl border-2 p-4 shadow-xl flex items-start gap-3 transition-all ${
            worksheetFeedback.type === 'error'
              ? 'bg-rose-50 border-rose-400 text-rose-950'
              : worksheetFeedback.type === 'warning'
                ? 'bg-amber-50 border-amber-400 text-amber-950'
                : 'bg-emerald-50 border-emerald-400 text-emerald-950'
          }`}
        >
          {worksheetFeedback.type === 'error' ? (
            <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          ) : worksheetFeedback.type === 'warning' ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0 space-y-0.5">
            <div className="text-xs sm:text-sm font-extrabold leading-snug">
              {worksheetFeedback.title}
            </div>
            <div className="text-xs leading-relaxed opacity-90 break-words">
              {worksheetFeedback.detail}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWorksheetFeedback(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
            aria-label="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ============ 1. COMPACT TOPBAR ============ */}
      <header className="relative z-20 rounded-2xl bg-[#FFFDF8]/95 border border-[#DFCFAF] shadow-[0_10px_26px_-14px_rgba(92,54,18,0.3)] px-3.5 sm:px-5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Area Title + Grade Switcher */}
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] border border-[#F2C97D] text-[#B45309] flex items-center justify-center shrink-0">
              <Microscope className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] truncate">
                Phòng thí nghiệm PhET &amp; Thực hành · Khối {effectiveGrade}
                {lockedStudentGrade && studentClassName ? ` · ${studentClassName}` : ''}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                {!lockedStudentGrade ? (
                  <div className="inline-flex items-center rounded-lg bg-[#F4E8D2] border border-[#DEC9A5] p-0.5">
                    {(['12', '11', '10'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setSelectedGrade(g)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          effectiveGrade === g
                            ? 'bg-[#FFFDF8] text-[#4A2611] shadow-2xs'
                            : 'text-[#6B4E2E] hover:text-[#3E240D]'
                        }`}
                      >
                        Khối {g}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs font-bold text-[#5B3A1B]">
                    Lớp {studentClassName || `Khối ${lockedStudentGrade}`}
                  </span>
                )}

                <span className="text-[#D4BC94]" aria-hidden="true">·</span>

                {/* Compact mode switcher */}
                <div className="inline-flex items-center rounded-lg bg-[#F4E8D2] border border-[#DEC9A5] p-0.5">
                  <button
                    type="button"
                    onClick={() => setMainMode('curriculum_lab')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      mainMode === 'curriculum_lab'
                        ? 'bg-[#B45309] text-white shadow-2xs'
                        : 'text-[#6B4E2E] hover:text-[#3E240D]'
                    }`}
                  >
                    <FlaskConical className="w-3 h-3" />
                    <span>PhET &amp; 3D ({completedInGradeCount}/{flatGradeLabs.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMainMode('sgk_bank')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      mainMode === 'sgk_bank'
                        ? 'bg-[#B45309] text-white shadow-2xs'
                        : 'text-[#6B4E2E] hover:text-[#3E240D]'
                    }`}
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Thực hành SGK (+15 XP)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Compact Controls (Cây bài học, Bố cục, Toàn màn hình, + Thêm PhET cho GV) */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {roleLabel === 'student' && (
              <button
                type="button"
                onClick={() => onOpenProgress?.()}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FEF3C7]/80 border border-[#F2C97D] text-[#78350F] text-[11px] font-extrabold tabular-nums cursor-pointer hover:bg-[#FEF3C7]"
                title="Xem hồ sơ XP và huy hiệu"
              >
                <Award className="w-3.5 h-3.5 text-[#D97706]" />
                <span>{progression.totalXp} XP</span>
              </button>
            )}

            {mainMode === 'curriculum_lab' && (
              <>
                <button
                  type="button"
                  onClick={() => setIsTreeDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5E7CE] hover:bg-[#ECD7B2] border border-[#D9BC8A] text-[#4A2611] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <List className="w-3.5 h-3.5 text-[#B45309]" />
                  <span>Cây bài học</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsTreePinned((v) => !v)}
                  className={`hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isTreePinned
                      ? 'bg-[#FEF3C7] border-[#D97706] text-[#78350F]'
                      : 'bg-white border-[#DFCFAF] text-[#5B3A1B] hover:bg-[#FAF3E4]'
                  }`}
                  title={isTreePinned ? 'Thu gọn cây bài học về dạng drawer' : 'Ghim cây bài học bên trái'}
                >
                  {isTreePinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  <span>{isTreePinned ? 'Bỏ ghim' : 'Ghim cây'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setDesktopLayout((v) => (v === 'split' ? 'stacked' : 'split'))
                  }
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#FAF3E4] border border-[#DFCFAF] text-[#4A2611] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  title="Chuyển đổi bố cục Ngang / Trên-Dưới"
                >
                  {desktopLayout === 'split' ? (
                    <>
                      <Rows2 className="w-3.5 h-3.5 text-[#B45309]" />
                      <span>Trên - Dưới</span>
                    </>
                  ) : (
                    <>
                      <Columns2 className="w-3.5 h-3.5 text-[#B45309]" />
                      <span>Ngang</span>
                    </>
                  )}
                </button>

                {activeLab && (
                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4A2611] hover:bg-[#351A0A] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5" />
                        <span>Thu nhỏ</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Toàn màn hình</span>
                      </>
                    )}
                  </button>
                )}
              </>
            )}

            {roleLabel === 'teacher' && (
              <button
                type="button"
                onClick={() => openAddLabModal()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D5D57] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm PhET</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* XP Reward Toast Banner */}
      {xpBanner && (
        <div className="relative z-10 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <div className="font-bold text-sm">
                {xpBanner.xpGained > 0
                  ? `Đã hoàn thành thử thách: ${xpBanner.title} (+${xpBanner.xpGained} XP)`
                  : `Đã chinh phục lại thử thách: ${xpBanner.title}`}
              </div>
              <div className="text-xs text-emerald-800">
                {xpBanner.newRankTitle
                  ? `Chúc mừng thăng cấp danh hiệu mới: ${xpBanner.newRankTitle}! `
                  : ''}
                {xpBanner.xpGained > 0
                  ? 'XP đã được cộng vào hồ sơ và giữ chuỗi học tập.'
                  : 'Bài thí nghiệm này đã được ghi nhận và trao XP trước đó.'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setXpBanner(null)}
            className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* ============ CURRICULUM TREE SLIDE-OVER DRAWER ============ */}
      {isTreeDrawerOpen && (
        <div className="fixed inset-0 z-[75] flex">
          <div
            className="fixed inset-0 bg-[#2C1A0B]/35 backdrop-blur-[2px]"
            onClick={() => setIsTreeDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-full max-w-sm h-full bg-[#FFFDF8] border-r border-[#DFCFAF] shadow-2xl flex flex-col">
            <div className="px-4 py-3.5 border-b border-[#E6D7BC] bg-[#FBF4E6] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                  Mục lục thí nghiệm
                </div>
                <div className="text-sm font-extrabold text-[#4A2611] truncate">
                  Cây bài học Vật lí {effectiveGrade} ({flatGradeLabs.length})
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsTreePinned((v) => !v);
                    setIsTreeDrawerOpen(false);
                  }}
                  className="hidden 2xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#DFCFAF] text-[11px] font-bold text-[#5B3A1B] hover:bg-[#FAF1E0] cursor-pointer"
                  title="Ghim cây bài học sang trái trên màn hình siêu rộng"
                >
                  {isTreePinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  <span>{isTreePinned ? 'Bỏ ghim' : 'Ghim'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsTreeDrawerOpen(false)}
                  className="p-1.5 rounded-lg bg-white border border-[#DFCFAF] text-[#5B3A1B] hover:bg-[#FAF1E0] cursor-pointer"
                  aria-label="Đóng cây bài học"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
              {roleLabel === 'teacher' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsTreeDrawerOpen(false);
                    openAddLabModal();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-[#0F766E] hover:bg-[#0D5D57] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm thí nghiệm PhET / HTML5</span>
                </button>
              )}
              {renderCurriculumTreeBody(true)}
            </div>
          </aside>
        </div>
      )}

      {/* ============ 2. MAIN WORKSPACE ============ */}
      {mainMode === 'curriculum_lab' ? (
        <div
          className={`relative z-10 grid grid-cols-1 ${
            isTreePinned ? '2xl:grid-cols-[280px_minmax(0,1fr)] gap-5 items-start' : ''
          }`}
        >
          {/* Optional pinned tree strictly on 2xl ultrawide screens */}
          {isTreePinned && (
            <aside className="hidden 2xl:flex flex-col bg-[#FFFDF8] border border-[#DFCFAF] rounded-2xl p-3.5 space-y-2.5 max-h-[84vh] overflow-y-auto shadow-[0_12px_28px_-16px_rgba(92,54,18,0.25)] sticky top-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EFE3CC]">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#5B3A1B]">
                  Cây bài học Vật lí {effectiveGrade}
                </div>
                <button
                  type="button"
                  onClick={() => setIsTreePinned(false)}
                  className="p-1 rounded-lg hover:bg-[#FAF1E0] text-[#7C5F3B] cursor-pointer"
                  title="Thu gọn thành drawer"
                >
                  <PinOff className="w-3.5 h-3.5" />
                </button>
              </div>
              {renderCurriculumTreeBody(false)}
            </aside>
          )}

          {/* Two-Zone Lab + Verification Questions Area */}
          <section className="min-w-0">
            {!activeLab ? (
              <div className="bg-[#FFFDF8] border border-[#DFCFAF] rounded-2xl p-8 text-center text-[#6B4E2E] space-y-3 shadow-xs">
                <Compass className="w-8 h-8 mx-auto text-[#B45309]" />
                <div className="text-sm font-bold text-[#4A2611]">
                  Chưa có thí nghiệm nào được chọn cho Khối {effectiveGrade}.
                </div>
                {roleLabel === 'teacher' && (
                  <button
                    type="button"
                    onClick={() => openAddLabModal()}
                    className="px-4 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-bold cursor-pointer"
                  >
                    + Thêm thí nghiệm PhET đầu tiên
                  </button>
                )}
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 ${
                  desktopLayout === 'split'
                    ? 'lg:grid-cols-[minmax(0,68fr)_minmax(360px,32fr)] xl:grid-cols-[minmax(0,68fr)_minmax(380px,32fr)]'
                    : ''
                } gap-4 lg:gap-5 items-start`}
              >
                {/* -------- LEFT / TOP: INTERACTIVE PhET / 3D STAGE -------- */}
                <div
                  ref={stageContainerRef}
                  className={`min-w-0 bg-[#FFFDF8] border border-[#DFCFAF] rounded-2xl overflow-hidden shadow-[0_14px_34px_-18px_rgba(92,54,18,0.28)] flex flex-col ${
                    isFullscreen ? 'fixed inset-0 z-[90] rounded-none' : ''
                  }`}
                >
                  {/* Cream Card Header */}
                  <div className="px-4 sm:px-5 py-3 border-b border-[#E8D9BE] bg-[#FBF4E6]/90 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] truncate">
                          {activeContext?.chapterTitle} · {activeContext?.lessonOrder} ·{' '}
                          {getSourceKindLabel(activeLab.sourceKind)}
                        </div>
                        <h2 className="text-base sm:text-lg font-extrabold text-[#3D2410] leading-snug text-balance">
                          {activeLab.title}
                        </h2>
                      </div>

                      {isFullscreen && (
                        <button
                          type="button"
                          onClick={() => void toggleFullscreen()}
                          className="px-3 py-1.5 rounded-lg bg-[#4A2611] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Thoát toàn màn hình</span>
                        </button>
                      )}
                    </div>

                    {/* Compact Stage Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(activeLab.sourceKind === 'phet' ||
                          isPhetUrl(activeLab.embedUrl)) && (
                          <button
                            type="button"
                            onClick={() => {
                              setPhetLang((l) => (l === 'vi' ? 'en' : 'vi'));
                              setIframeReloadTick((t) => t + 1);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-[#DFCFAF] bg-white text-[11px] font-bold text-[#5B3A1B] hover:bg-[#FAF1E0] cursor-pointer"
                            title="Chuyển ngôn ngữ giao diện PhET"
                          >
                            {phetLang === 'vi' ? 'Tiếng Việt' : 'English'}
                          </button>
                        )}

                        {activeLab.sourceKind !== 'threejs_builtin' && (
                          <button
                            type="button"
                            onClick={() => setIframeReloadTick((t) => t + 1)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DFCFAF] bg-white text-[11px] font-bold text-[#5B3A1B] hover:bg-[#FAF1E0] cursor-pointer"
                            title="Đặt lại mô phỏng"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Đặt lại</span>
                          </button>
                        )}

                        {roleLabel === 'teacher' && (
                          <button
                            type="button"
                            onClick={() => openEditLabModal(activeLab)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DFCFAF] bg-white text-[11px] font-bold text-[#5B3A1B] hover:bg-[#FAF1E0] cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Sửa đề/link</span>
                          </button>
                        )}

                        {(activeLab.description || activeLab.formula) && (
                          <button
                            type="button"
                            onClick={() => setShowLabHint((v) => !v)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                              showLabHint
                                ? 'bg-[#FEF3C7] border-[#D97706] text-[#78350F]'
                                : 'bg-white border-[#DFCFAF] text-[#5B3A1B] hover:bg-[#FAF1E0]'
                            }`}
                          >
                            <Lightbulb className="w-3 h-3 text-[#B45309]" />
                            <span>{showLabHint ? 'Ẩn gợi ý' : 'Gợi ý thực hành'}</span>
                          </button>
                        )}

                        {resolvedEmbedUrl && (
                          <a
                            href={resolvedEmbedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DFCFAF] bg-white text-[11px] font-bold text-[#5B3A1B] hover:bg-[#FAF1E0]"
                            title="Mở mô phỏng ở tab mới"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span className="hidden sm:inline">Tab mới</span>
                          </a>
                        )}
                      </div>

                      {/* Shrink / Expand simulation button for stacked mode & mobile */}
                      {!isFullscreen && (
                        <button
                          type="button"
                          onClick={() => setIsSimMinimized((v) => !v)}
                          className={`${
                            desktopLayout === 'stacked' ? 'inline-flex' : 'inline-flex lg:hidden'
                          } items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D9BC8A] bg-[#F5E7CE] text-[#5B3A1B] text-[11px] font-bold hover:bg-[#ECD7B2] cursor-pointer`}
                        >
                          {isSimMinimized ? (
                            <>
                              <ChevronDown className="w-3.5 h-3.5" />
                              <span>Mở rộng mô phỏng</span>
                            </>
                          ) : (
                            <>
                              <ChevronUp className="w-3.5 h-3.5" />
                              <span>Thu nhỏ mô phỏng</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible Description & Formula Hint */}
                  {showLabHint && (activeLab.formula || activeLab.description) && (
                    <div className="px-4 py-2.5 bg-[#FAF4E8] border-b border-[#E8D9BE] text-xs text-[#4A2E14] flex flex-wrap items-center justify-between gap-2">
                      <MathText
                        text={activeLab.description}
                        className="leading-relaxed flex-1 min-w-[220px]"
                      />
                      {activeLab.formula && (
                        <span className="font-mono font-bold text-[#0F766E] bg-white border border-[#CDE3DD] px-2.5 py-1 rounded-lg shrink-0">
                          {activeLab.formula}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Interactive Viewport */}
                  {!isSimMinimized || isFullscreen ? (
                    <div
                      className={`w-full ${
                        isFullscreen
                          ? 'flex-1 min-h-0 overflow-auto bg-[#FBF6EB]'
                          : activeLab.sourceKind === 'threejs_builtin'
                            ? 'p-3 sm:p-4 bg-[#FFFDF8]'
                            : desktopLayout === 'stacked'
                              ? 'h-[400px] sm:h-[460px] lg:h-[500px] bg-white'
                              : 'h-[420px] sm:h-[500px] lg:h-[560px] bg-white'
                      }`}
                    >
                      {activeLab.sourceKind === 'threejs_builtin' &&
                      activeLab.builtinSimId ? (
                        <PhysicsLabSimStage
                          activeSim={activeLab.builtinSimId as LabSimId}
                        />
                      ) : resolvedHtmlContent ? (
                        <iframe
                          key={`${activeLab.id}_${iframeReloadTick}`}
                          title={activeLab.title}
                          srcDoc={resolvedHtmlContent}
                          sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock"
                          allow="fullscreen"
                          className="w-full h-full border-0 bg-white"
                        />
                      ) : resolvedEmbedUrl ? (
                        <iframe
                          key={`${activeLab.id}_${phetLang}_${iframeReloadTick}`}
                          title={activeLab.title}
                          src={resolvedEmbedUrl}
                          allowFullScreen
                          allow="fullscreen; autoplay"
                          className="w-full h-full border-0 bg-white"
                        />
                      ) : (
                        <div className="h-full flex items-center justify-center p-6 text-sm text-[#7C5F3B]">
                          Chưa có nguồn mô phỏng khả dụng trên thiết bị này.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="px-4 py-3 bg-[#FAF4E8] text-xs text-[#6B4E2E] flex items-center justify-between gap-2">
                      <span>Mô phỏng đang được thu gọn để bạn tập trung làm câu hỏi bên dưới.</span>
                      <button
                        type="button"
                        onClick={() => setIsSimMinimized(false)}
                        className="font-bold text-[#B45309] hover:underline cursor-pointer shrink-0"
                      >
                        Mở lại ngay
                      </button>
                    </div>
                  )}

                  {/* Bottom Subtle Caption Strip */}
                  <div className="px-4 py-2 border-t border-[#ECE0C9] bg-[#FBF6EB] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B4E2E]">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Microscope className="w-3.5 h-3.5 text-[#B45309]" />
                      <span>
                        Quan sát trực tiếp số liệu trên mô phỏng rồi đối chiếu từng câu hỏi kiểm chứng.
                      </span>
                    </span>
                    {activeLab.formula && (
                      <span className="font-mono font-bold text-[#4A2611]">
                        {activeLab.formula}
                      </span>
                    )}
                  </div>
                </div>

                {/* -------- RIGHT / BOTTOM: STICKY VERIFICATION QUESTIONS COLUMN -------- */}
                <div
                  ref={questionPanelRef}
                  className={`min-w-0 ${
                    desktopLayout === 'split' ? 'lg:sticky lg:top-4' : ''
                  }`}
                >
                  <div className="bg-[#FFFDF8] border border-[#DFCFAF] rounded-2xl shadow-[0_14px_34px_-18px_rgba(92,54,18,0.28)] overflow-hidden">
                    {/* Card Header */}
                    <div className="px-4 sm:px-5 py-3 border-b border-[#E8D9BE] bg-[#FBF4E6]/90 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                          Câu hỏi kiểm chứng &amp; Thử thách thực hành
                        </span>
                        <span className="text-[11px] font-extrabold text-[#78350F] tabular-nums">
                          +{activeLab.xpReward || WORKSHEET_XP_REWARD} XP
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs sm:text-sm font-extrabold text-[#3D2410] tabular-nums">
                          Câu hỏi {safeActiveIdx + 1} / {Math.max(1, activeLab.questions.length)} · Đạt ≥{' '}
                          {activeWorksheetSummary.requiredCorrect}/{activeWorksheetSummary.total} câu
                        </div>
                        {effectiveCompletedLabIds.has(activeLab.id) && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đã nhận XP</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 space-y-4">
                      {activeLab.questions.length === 0 ? (
                        <div className="p-5 text-center text-xs text-[#7C5F3B] border border-dashed border-[#DFCFAF] rounded-xl">
                          Bài thực hành này chưa có câu hỏi quan sát số liệu.
                        </div>
                      ) : (
                        <>
                          {/* Top Question Switcher Bar: Câu 1 / 2 / 3 / 4 */}
                          <div
                            className="grid gap-1.5"
                            style={{
                              gridTemplateColumns: `repeat(${Math.min(
                                4,
                                Math.max(1, activeLab.questions.length)
                              )}, minmax(0, 1fr))`,
                            }}
                          >
                            {activeLab.questions.map((q, idx) => {
                              const key = wsKey(q.id);
                              const isCurrent = idx === safeActiveIdx;
                              const isVerified = Boolean(
                                wsVerifiedQuestionIds[key] && isWorksheetQuestionAnswered(q)
                              );
                              const ev = evaluateWorksheetQuestion(q);

                              let tabCls =
                                'bg-white border-[#E4D5BA] text-[#6B4E2E] hover:bg-[#FAF1E0]';
                              if (isCurrent) {
                                tabCls =
                                  'bg-[#FEF3C7] border-[#D97706] text-[#78350F] shadow-2xs';
                              } else if (isLabSubmitted) {
                                tabCls = ev.isFullyCorrect
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                  : 'bg-rose-50 border-rose-300 text-rose-800';
                              } else if (isVerified) {
                                tabCls =
                                  'bg-emerald-50 border-emerald-300 text-emerald-800';
                              }

                              return (
                                <button
                                  key={q.id}
                                  type="button"
                                  onClick={() => setActiveQuestionIdx(idx)}
                                  className={`px-2 py-2 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${tabCls}`}
                                >
                                  <span>Câu {idx + 1}</span>
                                  {isLabSubmitted ? (
                                    ev.isFullyCorrect ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    ) : (
                                      <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                    )
                                  ) : isVerified ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  ) : isCurrent ? (
                                    <span className="text-[10px] font-bold text-[#B45309]">•</span>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>

                          {/* Current Question Card */}
                          {currentQuestion && (() => {
                            const q = currentQuestion;
                            const key = wsKey(q.id);
                            const isVerified = Boolean(
                              wsVerifiedQuestionIds[key] && isWorksheetQuestionAnswered(q)
                            );
                            const ev = evaluateWorksheetQuestion(q);

                            return (
                              <div className="rounded-xl border border-[#E6D7BC] bg-[#FBF6EB]/75 p-3.5 sm:p-4 space-y-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <div className="flex items-center gap-2 font-bold text-[#4A2611]">
                                    <span>Câu {safeActiveIdx + 1}</span>
                                    <span className="text-[#C8B28E]" aria-hidden="true">·</span>
                                    <span className="text-[#7C5F3B] font-semibold">
                                      {getQuestionTypeLabel(q.type)}
                                    </span>
                                  </div>

                                  {isLabSubmitted ? (
                                    <span
                                      className={`inline-flex items-center gap-1 text-[11px] font-extrabold ${
                                        ev.isFullyCorrect ? 'text-emerald-700' : 'text-rose-700'
                                      }`}
                                    >
                                      {ev.isFullyCorrect ? (
                                        <>
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                          <span>Chính xác</span>
                                        </>
                                      ) : (
                                        <>
                                          <XCircle className="w-3.5 h-3.5" />
                                          <span>Cần xem lại</span>
                                        </>
                                      )}
                                    </span>
                                  ) : isVerified ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700">
                                      <Lock className="w-3 h-3" />
                                      <span>Đã khóa trạng thái</span>
                                    </span>
                                  ) : (
                                    <span className="text-[11px] font-bold text-[#B45309]">
                                      Chưa khóa
                                    </span>
                                  )}
                                </div>

                                <div className="text-sm sm:text-[15px] font-semibold text-[#2E1A0B] leading-relaxed">
                                  <MathText text={q.prompt} inline />
                                </div>

                                {/* MCQ Options */}
                                {q.type === 'mcq' && q.options && (
                                  <div
                                    className={`grid grid-cols-1 ${
                                      desktopLayout === 'stacked' ? 'md:grid-cols-2' : ''
                                    } gap-2`}
                                  >
                                    {q.options.map((opt, oIdx) => {
                                      const chosen = wsMcqDrafts[key] === oIdx;
                                      const isRightOpt = q.correctOption === oIdx;
                                      let cls =
                                        'bg-white border-[#DFCFAF] text-[#3D2410] hover:border-[#B45309]';
                                      if (isLabSubmitted) {
                                        if (isRightOpt) {
                                          cls =
                                            'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                                        } else if (chosen) {
                                          cls =
                                            'bg-rose-50 border-rose-400 text-rose-900';
                                        }
                                      } else if (chosen) {
                                        cls =
                                          'bg-[#FEF3C7] border-[#D97706] text-[#4A2611] font-semibold';
                                      }

                                      return (
                                        <button
                                          key={oIdx}
                                          type="button"
                                          onClick={() => {
                                            setWsMcqDrafts((p) => ({ ...p, [key]: oIdx }));
                                            clearQuestionVerification(q.id);
                                          }}
                                          className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer flex items-start justify-between gap-2 min-h-[42px] ${cls}`}
                                        >
                                          <div className="flex items-start gap-2 min-w-0">
                                            <span className="font-extrabold shrink-0">
                                              {'ABCD'[oIdx]}.
                                            </span>
                                            <MathText text={opt} inline />
                                          </div>
                                          {isLabSubmitted && isRightOpt && (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* True/False Cluster: 2-col large-text grid in stacked mode, crisp 2-button rows in split mode */}
                                {q.type === 'true_false' && q.statements && (
                                  <div
                                    className={`grid grid-cols-1 ${
                                      desktopLayout === 'stacked' ? 'md:grid-cols-2 gap-3' : 'gap-2.5'
                                    }`}
                                  >
                                    {q.statements.map((st, sIdx) => {
                                      const currentVal = (wsTfDrafts[key] || [])[sIdx] ?? null;
                                      return (
                                        <div
                                          key={sIdx}
                                          className="p-3 rounded-xl border border-[#E4D5BA] bg-white flex flex-col justify-between gap-2.5 shadow-2xs"
                                        >
                                          <div
                                            className={`${
                                              desktopLayout === 'stacked'
                                                ? 'text-sm sm:text-[15px]'
                                                : 'text-[13px] sm:text-sm'
                                            } text-[#2E1A0B] leading-relaxed`}
                                          >
                                            <span className="font-extrabold text-[#B45309] mr-1.5">
                                              {'abcd'[sIdx]})
                                            </span>
                                            <MathText text={st.text} inline />
                                          </div>

                                          <div className="space-y-1.5">
                                            <div className="grid grid-cols-2 gap-2">
                                              {([true, false] as const).map((boolVal) => {
                                                const active = currentVal === boolVal;
                                                let btnCls =
                                                  'bg-[#FAF6EE] border-[#DFCFAF] text-[#5B3A1B] hover:bg-[#F3E8D4]';
                                                if (active) {
                                                  btnCls = boolVal
                                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-2xs'
                                                    : 'bg-rose-50 border-rose-500 text-rose-800 shadow-2xs';
                                                }
                                                return (
                                                  <button
                                                    key={String(boolVal)}
                                                    type="button"
                                                    onClick={() => {
                                                      setWsTfDrafts((prev) => {
                                                        const baseArr = [
                                                          ...(prev[key] ||
                                                            Array(q.statements?.length || 0).fill(
                                                              null
                                                            )),
                                                        ];
                                                        baseArr[sIdx] = boolVal;
                                                        return { ...prev, [key]: baseArr };
                                                      });
                                                      clearQuestionVerification(q.id);
                                                    }}
                                                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs sm:text-[13px] font-extrabold cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 ${btnCls}`}
                                                  >
                                                    <span>{boolVal ? '✓ Đúng' : '✕ Sai'}</span>
                                                  </button>
                                                );
                                              })}
                                            </div>

                                            {isLabSubmitted && (
                                              <div
                                                className={`text-[11px] font-bold px-2.5 py-1 rounded-md text-center ${
                                                  currentVal === st.isTrue
                                                    ? 'bg-emerald-50 text-emerald-800'
                                                    : 'bg-rose-50 text-rose-800'
                                                }`}
                                              >
                                                Đáp án chuẩn: {st.isTrue ? 'Đúng' : 'Sai'}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Short Answer */}
                                {q.type === 'short_answer' && (
                                  <div className="space-y-2">
                                    <input
                                      type="text"
                                      value={wsShortDrafts[key] || ''}
                                      onChange={(e) => {
                                        setWsShortDrafts((p) => ({
                                          ...p,
                                          [key]: e.target.value,
                                        }));
                                        clearQuestionVerification(q.id);
                                      }}
                                      placeholder="Nhập kết quả số quan sát được..."
                                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4BFA0] bg-white text-sm font-mono font-bold text-[#2E1A0B] focus:outline-none focus:border-[#B45309]"
                                    />
                                    {isLabSubmitted && (
                                      <div className="text-xs font-bold text-[#0F766E]">
                                        Đáp số chuẩn:{' '}
                                        <span className="font-mono">{q.correctAnswer}</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Post-submission explanation */}
                                {isLabSubmitted && q.explanation && (
                                  <div className="p-3 rounded-xl bg-white border border-[#E2D2B5] text-xs text-[#4A2E14] leading-relaxed">
                                    <span className="font-extrabold text-[#0F766E]">
                                      Giải thích:{' '}
                                    </span>
                                    <MathText text={q.explanation} inline />
                                  </div>
                                )}

                                {/* Lock Question State & Step Navigation */}
                                <div className="pt-2 border-t border-[#E6D7BC] space-y-2">
                                  <button
                                    type="button"
                                    disabled={lockingQuestionId === q.id}
                                    onClick={() => handleVerifyQuestion(q, safeActiveIdx)}
                                    className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
                                      isVerified
                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                        : 'bg-[#E5B869] hover:bg-[#D8A651] text-[#3D2410] border border-[#C6923C]'
                                    }`}
                                  >
                                    {lockingQuestionId === q.id ? (
                                      <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Đang khóa trạng thái...</span>
                                      </>
                                    ) : isVerified ? (
                                      <>
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>Đã khóa trạng thái Câu {safeActiveIdx + 1} ✓</span>
                                      </>
                                    ) : (
                                      <>
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>
                                          Gửi câu trả lời &amp; Khóa trạng thái Câu {safeActiveIdx + 1}
                                        </span>
                                      </>
                                    )}
                                  </button>

                                  {activeLab.questions.length > 1 && (
                                    <div className="flex items-center justify-between gap-2">
                                      <button
                                        type="button"
                                        disabled={safeActiveIdx === 0}
                                        onClick={() =>
                                          setActiveQuestionIdx((i) => Math.max(0, i - 1))
                                        }
                                        className="px-3 py-1.5 rounded-lg border border-[#DFCFAF] bg-white text-xs font-bold text-[#5B3A1B] hover:bg-[#FAF1E0] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
                                      >
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                        <span>Câu trước</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={safeActiveIdx >= activeLab.questions.length - 1}
                                        onClick={() =>
                                          setActiveQuestionIdx((i) =>
                                            Math.min(activeLab.questions.length - 1, i + 1)
                                          )
                                        }
                                        className="px-3 py-1.5 rounded-lg border border-[#DFCFAF] bg-white text-xs font-bold text-[#5B3A1B] hover:bg-[#FAF1E0] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
                                      >
                                        <span>Câu tiếp</span>
                                        <ChevronRight className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Inline Validation / Firebase Alert */}
                          {worksheetFeedback && worksheetFeedback.type !== 'success' && (
                            <div
                              role="alert"
                              className={`p-3 rounded-xl border text-xs leading-relaxed ${
                                worksheetFeedback.type === 'error'
                                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                                  : 'bg-amber-50 border-amber-300 text-amber-900'
                              }`}
                            >
                              <div className="font-extrabold">{worksheetFeedback.title}</div>
                              <div className="mt-0.5 break-words">{worksheetFeedback.detail}</div>
                            </div>
                          )}

                          {/* Bottom Progress & Final Submit */}
                          <div className="pt-1 space-y-2.5">
                            <div className="flex items-center justify-between text-xs font-bold text-[#6B4E2E] tabular-nums">
                              <span>
                                Tiến độ khóa: {activeWorksheetSummary.verifiedCount}/
                                {activeWorksheetSummary.total} câu đã khóa
                              </span>
                              <span
                                className={
                                  activeWorksheetSummary.verifiedCount ===
                                  activeWorksheetSummary.total
                                    ? 'text-emerald-700'
                                    : 'text-[#B45309]'
                                }
                              >
                                {activeWorksheetSummary.verifiedCount ===
                                activeWorksheetSummary.total
                                  ? 'Sẵn sàng nộp bài'
                                  : 'Khóa từng câu trước khi nộp'}
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={isSubmittingWorksheet}
                              onClick={() => void handleSubmitWorksheet()}
                              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#D97706] to-[#B45309] text-white font-extrabold text-xs sm:text-sm shadow-sm hover:brightness-105 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                            >
                              {isSubmittingWorksheet ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  <span>Đang nộp bài &amp; lưu XP...</span>
                                </>
                              ) : effectiveCompletedLabIds.has(activeLab.id) ? (
                                <span>Chấm lại bài thực hành (Đã nhận XP)</span>
                              ) : (
                                <span>
                                  Nộp bài thực hành (+{activeLab.xpReward || WORKSHEET_XP_REWARD} XP)
                                </span>
                              )}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* ============ SECONDARY TAB: NGÂN HÀNG 31 CÂU THỰC HÀNH SGK ============ */
        <div className="relative z-10 space-y-4">
          <div className="bg-[#FFFDF8] border border-[#DFCFAF] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(EXPERIMENT_CATEGORY_LABELS) as ExperimentCategoryId[]).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      categoryFilter === cat
                        ? 'bg-[#B45309] border-[#B45309] text-white'
                        : 'bg-[#FAF4E8] border-[#E4D5BA] text-[#5B3A1B] hover:bg-[#F3E7D2]'
                    }`}
                  >
                    {EXPERIMENT_CATEGORY_LABELS[cat]}
                  </button>
                )
              )}
            </div>

            <div className="inline-flex flex-wrap p-1 rounded-xl border border-[#DFCFAF] bg-[#F4E8D2] gap-1 text-xs shrink-0">
              {(
                [
                  { id: 'all', label: 'Tất cả dạng' },
                  { id: 'mcq', label: 'Trắc nghiệm (14)' },
                  { id: 'true_false', label: 'Đúng / Sai (12)' },
                  { id: 'short_answer', label: 'Trả lời ngắn (5)' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    typeFilter === t.id
                      ? 'bg-[#FFFDF8] text-[#4A2611] shadow-2xs'
                      : 'text-[#6B4E2E]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const isChecked = Boolean(checkedIds[q.id]);
              const isRight = isChecked && isBankQuestionCorrect(q);
              const isSolvedBefore = solvedLabIds.has(q.id);

              return (
                <article
                  key={q.id}
                  className="bg-[#FFFDF8] border border-[#DFCFAF] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFE3CC]">
                    <div className="text-xs font-semibold text-[#5B3A1B]">
                      <span className="font-extrabold text-[#B45309]">{q.sourceOrder}</span> ·{' '}
                      {q.topicTag}
                      {isSolvedBefore && (
                        <span className="ml-2 text-emerald-700 font-bold">
                          · Đã vượt qua (+15 XP)
                        </span>
                      )}
                    </div>
                  </div>

                  <MathText
                    text={q.prompt}
                    className="text-sm text-[#2E1A0B] leading-relaxed whitespace-pre-line"
                  />

                  {q.tableData && (
                    <div className="overflow-x-auto border border-[#DFCFAF] rounded-xl">
                      <table className="w-full text-xs text-left tabular-nums">
                        <thead className="bg-[#F5EBD7] text-[#4A2611]">
                          <tr>
                            {q.tableData.headers.map((h, i) => (
                              <th key={i} className="px-3 py-2 font-bold">
                                <MathText text={h} inline />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFE3CC] bg-white">
                          {q.tableData.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 text-[#3D2410]">
                                  <MathText text={cell} inline />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {q.chartHint && <ExperimentChartPreview chart={q.chartHint} />}

                  {q.type === 'mcq' && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const chosen = mcqDrafts[q.id] === oIdx;
                        const isOptCorrect = q.correctOption === oIdx;
                        let style =
                          'border-[#DFCFAF] bg-[#FAF4E8]/70 hover:border-[#B45309] text-[#3D2410]';
                        if (isChecked) {
                          if (isOptCorrect) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                          } else if (chosen) {
                            style = 'border-rose-400 bg-rose-50 text-rose-900';
                          }
                        } else if (chosen) {
                          style = 'border-[#D97706] bg-[#FEF3C7] text-[#4A2611] font-semibold';
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => {
                              setMcqDrafts((p) => ({ ...p, [q.id]: oIdx }));
                              setCheckedIds((p) => ({ ...p, [q.id]: false }));
                            }}
                            className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2 cursor-pointer transition-colors ${style}`}
                          >
                            <span className="font-bold shrink-0">{'ABCD'[oIdx]}.</span>
                            <MathText text={opt} inline className="flex-1" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'true_false' && q.statements && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {q.statements.map((st, sIdx) => {
                        const currentVal = (tfDrafts[q.id] || [])[sIdx] ?? null;
                        return (
                          <div
                            key={sIdx}
                            className="p-3.5 rounded-xl border border-[#DFCFAF] bg-[#FAF4E8]/60 flex flex-col justify-between gap-2.5"
                          >
                            <div className="text-sm text-[#2E1A0B] flex items-start gap-1.5 leading-relaxed">
                              <span className="font-extrabold text-[#B45309] shrink-0">
                                {'abcd'[sIdx]})
                              </span>
                              <MathText text={st.text} inline />
                            </div>
                            <div className="space-y-1.5">
                              <div className="grid grid-cols-2 gap-2">
                                {([true, false] as const).map((boolVal) => (
                                  <button
                                    key={String(boolVal)}
                                    type="button"
                                    onClick={() => {
                                      setTfDrafts((prev) => {
                                        const arr = [...(prev[q.id] || [null, null, null, null])];
                                        arr[sIdx] = boolVal;
                                        return { ...prev, [q.id]: arr };
                                      });
                                      setCheckedIds((p) => ({ ...p, [q.id]: false }));
                                    }}
                                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer transition-colors ${
                                      currentVal === boolVal
                                        ? boolVal
                                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                                          : 'bg-rose-50 border-rose-500 text-rose-800'
                                        : 'bg-white border-[#DFCFAF] text-[#5B3A1B] hover:bg-[#F5EBD7]'
                                    }`}
                                  >
                                    {boolVal ? '✓ Đúng' : '✕ Sai'}
                                  </button>
                                ))}
                              </div>
                              {isChecked && (
                                <div
                                  className={`text-[11px] font-bold px-2 py-0.5 rounded text-center ${
                                    currentVal === st.isTrue
                                      ? 'bg-emerald-100 text-emerald-900'
                                      : 'bg-rose-100 text-rose-900'
                                  }`}
                                >
                                  Đ/A: {st.isTrue ? 'Đúng' : 'Sai'}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'short_answer' && (
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        value={shortDrafts[q.id] || ''}
                        onChange={(e) => {
                          setShortDrafts((p) => ({ ...p, [q.id]: e.target.value }));
                          setCheckedIds((p) => ({ ...p, [q.id]: false }));
                        }}
                        placeholder="Nhập kết quả số..."
                        className="w-64 px-3.5 py-2 rounded-xl border border-[#DFCFAF] bg-white text-sm font-mono font-semibold text-[#2E1A0B] focus:outline-none focus:border-[#B45309]"
                      />
                      {isChecked && (
                        <span className="text-xs font-bold text-[#0F766E]">
                          Đáp số chuẩn: <span className="font-mono">{q.correctAnswer}</span>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCheckBankQuestion(q)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white text-xs font-bold cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>
                        {roleLabel === 'student'
                          ? 'Kiểm tra đáp án (+15 XP nếu đúng)'
                          : 'Kiểm tra & Xem lời giải'}
                      </span>
                    </button>

                    {isChecked && (
                      <div
                        className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                          isRight ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isRight ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Chính xác hoàn toàn!</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            <span>Chưa đúng — xem hướng dẫn bên dưới</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {isChecked && (
                    <div className="p-4 rounded-xl bg-[#F4FBF8] border border-[#CBE4DC] text-xs sm:text-sm text-[#1E3A34] space-y-1.5">
                      <div className="font-bold text-[#0F766E] text-xs uppercase tracking-wider">
                        Hướng dẫn &amp; Lời giải chi tiết
                      </div>
                      <MathText text={q.explanation} className="leading-relaxed whitespace-pre-line" />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Teacher Add/Edit Lab & Worksheet Modal */}
      {editorState.open && roleLabel === 'teacher' && teacherId && (
        <LabWorksheetEditorModal
          teacherId={teacherId}
          defaultGrade={effectiveGrade}
          initialChapterId={editorState.initialChapterId}
          initialLessonId={editorState.initialLessonId}
          editingLab={editorState.editingLab}
          existingOverrideDoc={editorState.existingOverrideDoc}
          onClose={() => setEditorState({ open: false })}
          onSaved={(savedLab) => {
            setSelectedGrade(savedLab.grade);
            setActiveLabId(savedLab.overrideTargetId || savedLab.id);
            setExpandedChapters((p) => ({ ...p, [savedLab.chapterId]: true }));
            setExpandedLessons((p) => ({ ...p, [savedLab.lessonId]: true }));
            setEditorState({ open: false });
          }}
          onOpenAiKeySettings={onOpenAiKeySettings}
        />
      )}
    </div>
  );
}
