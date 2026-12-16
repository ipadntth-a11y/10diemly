import {
  Award,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Columns2,
  Compass,
  ExternalLink,
  FileCode2,
  FlaskConical,
  Globe,
  HelpCircle,
  Link2,
  Maximize2,
  Microscope,
  Minimize2,
  Pencil,
  Plus,
  RotateCcw,
  Rows2,
  Sparkles,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { normalizeShortNumeric } from '../services/firestoreService';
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
  studentClassName?: string;
  activeClassRoster?: ClassRoster | null;
  teacherClasses?: Classroom[];
  entries?: StudentJournalEntry[];
  initialLabTab?: 'sim' | 'virtual' | 'practice';
  onOpenProgress?: () => void;
  onOpenAiKeySettings?: () => void;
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
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
      <div className="text-[11px] font-bold text-slate-700">{chart.title}</div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-md h-auto bg-white rounded-lg border border-slate-100">
        <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#475569" strokeWidth="1.5" />
        <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#475569" strokeWidth="1.5" />
        <text x={padL - 5} y={padT + 4} textAnchor="end" fontSize="9" fill="#475569">
          {maxY}
        </text>
        <text x={padL - 5} y={h - padB} textAnchor="end" fontSize="9" fill="#475569">
          {minY}
        </text>
        <text x={w - padR} y={h - 6} textAnchor="end" fontSize="9" fill="#475569">
          {chart.xLabel}: {maxX}
        </text>
        <text x={padL + 6} y={padT + 8} fontSize="9" fill="#0F4C3F" fontWeight="bold">
          {chart.yLabel}
        </text>
        <polyline
          fill="none"
          stroke="#0284C7"
          strokeWidth="2.5"
          points={mapped.map((m) => `${m.cx.toFixed(1)},${m.cy.toFixed(1)}`).join(' ')}
        />
        {mapped.map((m, idx) => (
          <g key={idx}>
            <circle cx={m.cx} cy={m.cy} r={m.label ? 4.5 : 3} fill={m.label ? '#DC2626' : '#0284C7'} />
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
  studentClassName = '',
  activeClassRoster = null,
  teacherClasses = [],
  entries = [],
  initialLabTab = 'sim',
  onOpenProgress,
  onOpenAiKeySettings,
}: PhysicsLabViewProps) {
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

  // Keep activeLabId valid whenever grade/tree changes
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

  // Interactive Stage Controls
  const [desktopLayout, setDesktopLayout] = useState<'split' | 'stacked'>('split');
  const [treeCollapsed, setTreeCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeReloadTick, setIframeReloadTick] = useState(0);
  const [phetLang, setPhetLang] = useState<'vi' | 'en'>('vi');
  const [interactedLabIds, setInteractedLabIds] = useState<Record<string, boolean>>({});
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const isPointerOverStageRef = useRef(false);

  // Sync fullscreen state on Escape/browser exit
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Detect click inside cross-origin PhET iframe via window blur while hovering stage
  useEffect(() => {
    if (!activeLab) return;
    const onWinBlur = () => {
      if (isPointerOverStageRef.current) {
        setInteractedLabIds((prev) => ({ ...prev, [activeLab.id]: true }));
      }
    };
    window.addEventListener('blur', onWinBlur);
    return () => window.removeEventListener('blur', onWinBlur);
  }, [activeLab]);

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
  const [wsSubmittedLabs, setWsSubmittedLabs] = useState<Record<string, boolean>>({});
  const [wsInteractionWarning, setWsInteractionWarning] = useState<string | null>(null);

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
    newRankTitle?: string;
  } | null>(null);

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
        completedWorksheetIds
      ),
    [entries, masteredTheoryIds, solvedLabIds, completedWorksheetIds]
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

  // Resolved simulation source (including PhET language switch or IndexedDB HTML fallback)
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
      return { total: 0, correctScore: 0, pct: 0, passed: false };
    }
    let sumRatio = 0;
    activeLab.questions.forEach((q) => {
      sumRatio += evaluateWorksheetQuestion(q).ratio;
    });
    const pct = Math.round((sumRatio / activeLab.questions.length) * 100);
    return {
      total: activeLab.questions.length,
      correctScore: Number(sumRatio.toFixed(2)),
      pct,
      passed: pct >= 80,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLab, wsMcqDrafts, wsTfDrafts, wsShortDrafts]);

  const handleSubmitWorksheet = () => {
    if (!activeLab) return;
    setWsInteractionWarning(null);
    const hasInteracted = Boolean(interactedLabIds[activeLab.id]);
    if (roleLabel === 'student' && !hasInteracted) {
      setWsInteractionWarning(
        'Hãy thao tác kéo thanh trượt hoặc thử thông số trên mô phỏng ở khung bên cạnh trước khi nộp phiếu thực hành.'
      );
      return;
    }

    setWsSubmittedLabs((prev) => ({ ...prev, [activeLab.id]: true }));
    if (roleLabel !== 'student') return;

    if (activeWorksheetSummary.passed && !completedWorksheetIds.has(activeLab.id)) {
      const nextCompleted = new Set(completedWorksheetIds);
      nextCompleted.add(activeLab.id);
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
        solvedLabIds,
        undefined,
        0,
        undefined,
        undefined,
        nextCompleted
      );
      setCompletedWorksheetIds(nextCompleted);
      saveCompletedWorksheetIds(nextCompleted);

      const xpGained = Math.max(
        activeLab.xpReward || WORKSHEET_XP_REWARD,
        nextProg.totalXp - prevProg.totalXp
      );
      const newRankTitle =
        nextProg.currentRank.level > prevProg.currentRank.level
          ? nextProg.currentRank.title
          : undefined;

      setXpBanner({
        title: activeLab.shortTitle || activeLab.title,
        xpGained,
        newRankTitle,
      });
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
      setXpBanner({
        title: `${q.sourceOrder} (${q.topicTag})`,
        xpGained,
        newRankTitle:
          nextProg.currentRank.level > prevProg.currentRank.level
            ? nextProg.currentRank.title
            : undefined,
      });
    }
  };

  const completedInGradeCount = useMemo(
    () => flatGradeLabs.filter((x) => completedWorksheetIds.has(x.lab.id)).length,
    [flatGradeLabs, completedWorksheetIds]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <header
        className={`rounded-3xl p-5 sm:p-6 space-y-4 ${
          roleLabel === 'student'
            ? 'bg-gradient-to-br from-[#D8F3FF]/90 via-[#E8EAFF]/90 to-[#EAE0FF]/90 border-2 border-white shadow-[0_14px_34px_-14px_rgba(79,70,229,0.24)]'
            : 'bg-white border border-slate-200 rounded-2xl shadow-2xs'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div
              className={`text-xs font-extrabold uppercase tracking-[0.08em] flex items-center gap-1.5 ${
                roleLabel === 'student' ? 'text-[#6D28D9]' : 'text-[#0F4C3F]'
              }`}
            >
              <Microscope
                className={`w-4 h-4 ${
                  roleLabel === 'student' ? 'text-[#FF5500]' : 'text-[#C89B2B]'
                }`}
              />
              <span>
                Phòng Thí Nghiệm PhET &amp; Mô Phỏng Vật Lí {effectiveGrade}
                {lockedStudentGrade && studentClassName
                  ? ` · Lớp ${studentClassName}`
                  : ''}
              </span>
            </div>
            <h1
              className={`text-2xl sm:text-3xl text-balance ${
                roleLabel === 'student'
                  ? 'font-extrabold text-[#1E1B4B]'
                  : 'font-serif font-semibold text-slate-900'
              }`}
            >
              Thí Nghiệm Ảo PhET &amp; Phiếu Thực Hành
            </h1>
            <p
              className={`text-sm max-w-3xl leading-relaxed ${
                roleLabel === 'student' ? 'text-[#312E81]/85 font-medium' : 'text-slate-600'
              }`}
            >
              {roleLabel === 'teacher'
                ? 'Quản lý thí nghiệm PhET, mô phỏng 3D và HTML5 theo cây chương trình Khối → Chương → Bài học. Dán link PhET hoặc HTML5 mới và dùng AI tự sinh phiếu thực hành 3–5 câu quan sát số liệu.'
                : `Tương tác trực tiếp thí nghiệm PhET / 3D và hoàn thành đúng từ 80% phiếu thực hành bên cạnh để tự động nhận +${WORKSHEET_XP_REWARD} XP vào điểm chuyên cần tuần!`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {roleLabel === 'student' && (
              <div className="px-4 py-2.5 rounded-2xl border border-white bg-white/95 min-w-[205px] shadow-2xs">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6D28D9]">
                  <Award className="w-3.5 h-3.5 text-[#FF7A00] shrink-0" />
                  <span>
                    Cấp {progression.currentRank.level} · {progression.currentRank.title}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-0.5">
                  <div className="text-xl font-extrabold text-[#FF5500] tabular-nums">
                    {progression.totalXp} XP
                  </div>
                  {onOpenProgress && (
                    <button
                      type="button"
                      onClick={onOpenProgress}
                      className="text-[11px] font-bold text-[#5B21B6] hover:underline cursor-pointer"
                    >
                      Hồ sơ &amp; Quà
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              className={`px-4 py-2.5 rounded-2xl border min-w-[185px] ${
                roleLabel === 'student'
                  ? 'bg-white/95 border-white shadow-2xs'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-[11px] font-bold text-slate-500">
                {roleLabel === 'student'
                  ? `Hoàn thành khối ${effectiveGrade}`
                  : `Thí nghiệm khối ${effectiveGrade}`}
              </div>
              <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                {roleLabel === 'student'
                  ? `${completedInGradeCount}/${flatGradeLabs.length} bài`
                  : `${flatGradeLabs.length} mô phỏng`}
              </div>
            </div>

            {roleLabel === 'teacher' && (
              <button
                type="button"
                onClick={() => openAddLabModal()}
                className="px-4 py-2.5 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm PhET / HTML5</span>
              </button>
            )}
          </div>
        </div>

        {/* Mode & Grade Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex p-1 rounded-xl bg-white/85 border border-slate-200 gap-1">
            <button
              type="button"
              onClick={() => setMainMode('curriculum_lab')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                mainMode === 'curriculum_lab'
                  ? roleLabel === 'student'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[#0F4C3F] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Phòng thí nghiệm PhET &amp; Thực hành</span>
            </button>
            <button
              type="button"
              onClick={() => setMainMode('sgk_bank')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                mainMode === 'sgk_bank'
                  ? roleLabel === 'student'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[#0F4C3F] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>31 câu thực hành SGK (+15 XP)</span>
            </button>
          </div>

          {mainMode === 'curriculum_lab' && (
            <div className="flex flex-wrap items-center gap-2">
              {!lockedStudentGrade ? (
                <div className="inline-flex p-1 rounded-xl bg-white/85 border border-slate-200 gap-1 text-xs">
                  {(['12', '11', '10'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSelectedGrade(g)}
                      className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                        effectiveGrade === g
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Khối {g}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-xs font-bold text-indigo-900 bg-white/85 px-3 py-1.5 rounded-xl border border-indigo-200">
                  Tự động lọc theo lớp {studentClassName || `Khối ${lockedStudentGrade}`}
                </div>
              )}

              <button
                type="button"
                onClick={() => setTreeCollapsed((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {treeCollapsed ? 'Hiện cây bài học' : 'Thu gọn cây bài học'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setDesktopLayout((v) => (v === 'split' ? 'stacked' : 'split'))
                }
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                title="Đổi bố cục màn hình thực hành"
              >
                {desktopLayout === 'split' ? (
                  <>
                    <Rows2 className="w-3.5 h-3.5" />
                    <span>Bố cục Trên - Dưới</span>
                  </>
                ) : (
                  <>
                    <Columns2 className="w-3.5 h-3.5" />
                    <span>Chia đôi màn hình</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* XP Reward Toast Banner */}
      {xpBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-amber-500 shrink-0" />
            <div>
              <div className="font-bold text-sm">
                Đã hoàn thành thực hành: {xpBanner.title} (+{xpBanner.xpGained} XP)
              </div>
              <div className="text-xs text-emerald-800">
                {xpBanner.newRankTitle
                  ? `Chúc mừng thăng cấp danh hiệu mới: ${xpBanner.newRankTitle}! `
                  : ''}
                XP đã được cộng vào Tổng XP &amp; KPI Tuần của em.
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

      {mainMode === 'curriculum_lab' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Tree: Khối -> Chương -> Bài học */}
          {!treeCollapsed && (
            <aside className="xl:col-span-3 bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5 max-h-[82vh] overflow-y-auto shadow-2xs">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Cây bài học Vật lí {effectiveGrade}
                </div>
                {roleLabel === 'teacher' && (
                  <button
                    type="button"
                    onClick={() => openAddLabModal()}
                    className="text-[11px] font-bold text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Thêm
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {curriculumTree.map((chapter) => {
                  const isChOpen = expandedChapters[chapter.id] !== false;
                  const chapterLabCount = chapter.lessons.reduce(
                    (s, l) => s + l.labs.length,
                    0
                  );

                  return (
                    <div
                      key={chapter.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedChapters((p) => ({
                            ...p,
                            [chapter.id]: !isChOpen,
                          }))
                        }
                        className="w-full px-3 py-2.5 text-left flex items-start justify-between gap-2 hover:bg-slate-100/70 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-teal-700">
                            {chapter.code} · {chapterLabCount} thí nghiệm
                          </div>
                          <div className="text-xs font-bold text-slate-900 leading-snug">
                            {chapter.title}
                          </div>
                        </div>
                        {isChOpen ? (
                          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        )}
                      </button>

                      {isChOpen && (
                        <div className="px-2 pb-2 space-y-1.5 border-t border-slate-200/70 bg-white">
                          {chapter.lessons.map((lesson) => {
                            const hasLabs = lesson.labs.length > 0;
                            const isLsOpen =
                              expandedLessons[lesson.id] ?? hasLabs;

                            return (
                              <div key={lesson.id} className="pt-1.5">
                                <div className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg hover:bg-slate-50">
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
                                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    ) : (
                                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    )}
                                    <span className="text-[11px] font-semibold text-slate-700 truncate">
                                      {lesson.order} · {lesson.title}
                                    </span>
                                  </button>

                                  {roleLabel === 'teacher' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openAddLabModal(chapter.id, lesson.id)
                                      }
                                      className="p-1 rounded text-teal-700 hover:bg-teal-50 shrink-0 cursor-pointer"
                                      title="Gắn thêm PhET / HTML5 vào bài này"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>

                                {isLsOpen && (
                                  <div className="pl-4 pr-1 py-1 space-y-1">
                                    {lesson.labs.length === 0 ? (
                                      <div className="text-[11px] text-slate-400 italic px-2 py-1">
                                        Chưa có mô phỏng gắn vào bài này
                                      </div>
                                    ) : (
                                      lesson.labs.map((lab) => {
                                        const selected = activeLab?.id === lab.id;
                                        const done = completedWorksheetIds.has(lab.id);
                                        const SrcIcon = getSourceKindIcon(lab.sourceKind);
                                        const hasOverride =
                                          lab.isBuiltin &&
                                          dynamicLabs.some(
                                            (d) => d.overrideTargetId === lab.id
                                          );
                                        const canDelete =
                                          roleLabel === 'teacher' &&
                                          (!lab.isBuiltin || hasOverride);

                                        return (
                                          <div
                                            key={lab.id}
                                            className={`group rounded-xl border p-2 transition-colors ${
                                              selected
                                                ? roleLabel === 'student'
                                                  ? 'bg-indigo-50 border-indigo-400 text-indigo-950'
                                                  : 'bg-[#EFF7F3] border-[#0F4C3F] text-[#0D221D]'
                                                : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                                            }`}
                                          >
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setActiveLabId(lab.id);
                                                setWsInteractionWarning(null);
                                              }}
                                              className="w-full text-left cursor-pointer space-y-1"
                                            >
                                              <div className="flex items-start justify-between gap-1.5">
                                                <div className="flex items-center gap-1.5 text-xs font-bold leading-snug min-w-0">
                                                  <SrcIcon className="w-3.5 h-3.5 shrink-0 text-teal-700" />
                                                  <span className="truncate">
                                                    {lab.shortTitle || lab.title}
                                                  </span>
                                                </div>
                                                {done && (
                                                  <CheckCircle2
                                                    className="w-4 h-4 text-emerald-600 shrink-0"
                                                    aria-label="Đã hoàn thành thực hành"
                                                  />
                                                )}
                                              </div>
                                              <div className="text-[10px] text-slate-500 flex items-center justify-between gap-1">
                                                <span>
                                                  {getSourceKindLabel(lab.sourceKind)} ·{' '}
                                                  {lab.questions.length} câu
                                                </span>
                                                <span className="font-bold text-amber-700 tabular-nums">
                                                  +{lab.xpReward || 30} XP
                                                </span>
                                              </div>
                                            </button>

                                            {roleLabel === 'teacher' && (
                                              <div className="flex items-center justify-end gap-1 pt-1 mt-1 border-t border-slate-100">
                                                <button
                                                  type="button"
                                                  onClick={() => openEditLabModal(lab)}
                                                  className="px-2 py-0.5 rounded text-[10px] font-bold text-slate-600 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                  <Pencil className="w-2.5 h-2.5" /> Sửa
                                                </button>
                                                {canDelete && (
                                                  confirmDeleteId === lab.id ? (
                                                    <div className="flex items-center gap-1">
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          void handleDeleteDynamicLab(lab)
                                                        }
                                                        className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                                                      >
                                                        Xoá
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          setConfirmDeleteId(null)
                                                        }
                                                        className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                                                      >
                                                        Huỷ
                                                      </button>
                                                    </div>
                                                  ) : (
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        setConfirmDeleteId(lab.id)
                                                      }
                                                      className="px-2 py-0.5 rounded text-[10px] font-bold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                                                    >
                                                      <Trash2 className="w-2.5 h-2.5" /> Xoá
                                                    </button>
                                                  )
                                                )}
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
            </aside>
          )}

          {/* Split-Screen Practice Workspace */}
          <section
            className={`${
              treeCollapsed ? 'xl:col-span-12' : 'xl:col-span-9'
            } space-y-4`}
          >
            {!activeLab ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 space-y-3">
                <Compass className="w-8 h-8 mx-auto text-slate-400" />
                <div className="text-sm font-semibold">
                  Chưa có thí nghiệm nào được chọn cho Khối {effectiveGrade}.
                </div>
                {roleLabel === 'teacher' && (
                  <button
                    type="button"
                    onClick={() => openAddLabModal()}
                    className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-xs font-bold cursor-pointer"
                  >
                    + Thêm thí nghiệm PhET đầu tiên
                  </button>
                )}
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 ${
                  desktopLayout === 'split' ? 'lg:grid-cols-12' : ''
                } gap-4 items-start`}
              >
                {/* Simulation Frame (Top on Mobile, Left 7 cols on Desktop Split) */}
                <div
                  ref={stageContainerRef}
                  onMouseEnter={() => {
                    isPointerOverStageRef.current = true;
                  }}
                  onMouseLeave={() => {
                    isPointerOverStageRef.current = false;
                  }}
                  onPointerDown={() =>
                    setInteractedLabIds((p) => ({ ...p, [activeLab.id]: true }))
                  }
                  onTouchStart={() =>
                    setInteractedLabIds((p) => ({ ...p, [activeLab.id]: true }))
                  }
                  className={`${
                    desktopLayout === 'split' ? 'lg:col-span-7' : ''
                  } bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col ${
                    isFullscreen ? 'fixed inset-0 z-50 rounded-none' : ''
                  }`}
                >
                  {/* Stage Toolbar */}
                  <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/90 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-teal-700 truncate">
                        {activeContext?.chapterTitle} · {activeContext?.lessonOrder} ·{' '}
                        {getSourceKindLabel(activeLab.sourceKind)}
                      </div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                        {activeLab.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {(activeLab.sourceKind === 'phet' ||
                        isPhetUrl(activeLab.embedUrl)) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPhetLang((l) => (l === 'vi' ? 'en' : 'vi'));
                            setIframeReloadTick((t) => t + 1);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          title="Chuyển ngôn ngữ giao diện PhET"
                        >
                          {phetLang === 'vi' ? 'Tiếng Việt' : 'English'}
                        </button>
                      )}

                      {activeLab.sourceKind !== 'threejs_builtin' && (
                        <button
                          type="button"
                          onClick={() => setIframeReloadTick((t) => t + 1)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                          title="Tải lại mô phỏng"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {resolvedEmbedUrl && (
                        <a
                          href={resolvedEmbedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                          title="Mở tab riêng"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {roleLabel === 'teacher' && (
                        <button
                          type="button"
                          onClick={() => openEditLabModal(activeLab)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" /> Sửa đề/link
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void toggleFullscreen()}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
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
                    </div>
                  </div>

                  {/* Description & Formula Strip */}
                  {(activeLab.formula || activeLab.description) && (
                    <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-100 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                      <MathText
                        text={activeLab.description}
                        className="leading-relaxed flex-1 min-w-[220px]"
                      />
                      {activeLab.formula && (
                        <span className="font-mono font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-lg shrink-0">
                          {activeLab.formula}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Interactive Viewport */}
                  <div
                    className={`w-full bg-slate-950/5 ${
                      isFullscreen
                        ? 'flex-1 min-h-0 overflow-auto'
                        : activeLab.sourceKind === 'threejs_builtin'
                          ? 'p-3 bg-white'
                          : 'h-[430px] sm:h-[520px] lg:h-[560px]'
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
                        onLoad={() =>
                          setInteractedLabIds((p) => ({
                            ...p,
                            [activeLab.id]: p[activeLab.id] || false,
                          }))
                        }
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
                      <div className="h-full flex items-center justify-center p-6 text-sm text-slate-500">
                        Chưa có nguồn mô phỏng khả dụng trên thiết bị này.
                      </div>
                    )}
                  </div>
                </div>

                {/* Practice Worksheet Panel (Bottom on Mobile, Right 5 cols on Desktop Split) */}
                <div
                  className={`${
                    desktopLayout === 'split' ? 'lg:col-span-5' : ''
                  } bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        Phiếu thực hành quan sát số liệu · Đạt ≥ 80% nhận +{activeLab.xpReward || 30} XP
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {activeLab.questions.length} câu hỏi kiểm chứng thí nghiệm
                      </h3>
                    </div>

                    {completedWorksheetIds.has(activeLab.id) ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Đã hoàn thành thực hành</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setInteractedLabIds((p) => ({ ...p, [activeLab.id]: true }))
                        }
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                          interactedLabIds[activeLab.id]
                            ? 'bg-sky-50 border-sky-200 text-sky-800'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {interactedLabIds[activeLab.id]
                          ? 'Đã tương tác mô phỏng'
                          : 'Bấm xác nhận đã kéo mô phỏng'}
                      </button>
                    )}
                  </div>

                  {wsInteractionWarning && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
                      {wsInteractionWarning}
                    </div>
                  )}

                  {activeLab.questions.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl space-y-2">
                      <div>Bài thực hành này chưa có câu hỏi quan sát số liệu.</div>
                      {roleLabel === 'teacher' && (
                        <button
                          type="button"
                          onClick={() => openEditLabModal(activeLab)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> AI tự sinh câu hỏi thực hành
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {activeLab.questions.map((q, qIdx) => {
                        const key = wsKey(q.id);
                        const submitted = Boolean(wsSubmittedLabs[activeLab.id]);
                        const ev = evaluateWorksheetQuestion(q);

                        return (
                          <div
                            key={q.id}
                            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed flex-1">
                                <span className="font-bold text-teal-800 mr-1">
                                  Câu {qIdx + 1}.
                                </span>
                                <MathText text={q.prompt} inline />
                              </div>
                              {submitted && (
                                <span
                                  className={`text-[11px] font-bold shrink-0 ${
                                    ev.isFullyCorrect
                                      ? 'text-emerald-700'
                                      : ev.ratio > 0
                                        ? 'text-amber-700'
                                        : 'text-rose-700'
                                  }`}
                                >
                                  {ev.isFullyCorrect
                                    ? 'Đúng'
                                    : `${Math.round(ev.ratio * 100)}%`}
                                </span>
                              )}
                            </div>

                            {q.type === 'mcq' && q.options && (
                              <div className="space-y-1.5">
                                {q.options.map((opt, oIdx) => {
                                  const chosen = wsMcqDrafts[key] === oIdx;
                                  const isRightOpt = q.correctOption === oIdx;
                                  let cls =
                                    'bg-white border-slate-200 text-slate-800 hover:border-teal-400';
                                  if (submitted) {
                                    if (isRightOpt) {
                                      cls =
                                        'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                                    } else if (chosen) {
                                      cls =
                                        'bg-rose-50 border-rose-400 text-rose-900';
                                    }
                                  } else if (chosen) {
                                    cls =
                                      'bg-teal-50 border-teal-600 text-teal-950 font-semibold';
                                  }

                                  return (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      onClick={() => {
                                        setWsMcqDrafts((p) => ({ ...p, [key]: oIdx }));
                                        setWsSubmittedLabs((p) => ({
                                          ...p,
                                          [activeLab.id]: false,
                                        }));
                                      }}
                                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-start gap-2 cursor-pointer transition-colors ${cls}`}
                                    >
                                      <span className="font-bold shrink-0">
                                        {'ABCD'[oIdx]}.
                                      </span>
                                      <MathText text={opt} inline className="flex-1" />
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {q.type === 'true_false' && q.statements && (
                              <div className="space-y-1.5">
                                {q.statements.map((st, sIdx) => {
                                  const curVal = (wsTfDrafts[key] || [])[sIdx] ?? null;
                                  return (
                                    <div
                                      key={sIdx}
                                      className="p-2 rounded-lg border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                    >
                                      <div className="text-xs text-slate-800 flex items-start gap-1 flex-1">
                                        <span className="font-bold shrink-0">
                                          {'abcd'[sIdx]})
                                        </span>
                                        <MathText text={st.text} inline />
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        {([true, false] as const).map((bv) => (
                                          <button
                                            key={String(bv)}
                                            type="button"
                                            onClick={() => {
                                              setWsTfDrafts((p) => {
                                                const arr = [
                                                  ...(p[key] || [
                                                    null,
                                                    null,
                                                    null,
                                                    null,
                                                  ]),
                                                ];
                                                arr[sIdx] = bv;
                                                return { ...p, [key]: arr };
                                              });
                                              setWsSubmittedLabs((p) => ({
                                                ...p,
                                                [activeLab.id]: false,
                                              }));
                                            }}
                                            className={`px-2.5 py-1 rounded text-[11px] font-bold border cursor-pointer ${
                                              curVal === bv
                                                ? bv
                                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                                  : 'bg-rose-600 border-rose-600 text-white'
                                                : 'bg-slate-50 border-slate-300 text-slate-700'
                                            }`}
                                          >
                                            {bv ? 'Đúng' : 'Sai'}
                                          </button>
                                        ))}
                                        {submitted && (
                                          <span
                                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                              curVal === st.isTrue
                                                ? 'bg-emerald-100 text-emerald-900'
                                                : 'bg-rose-100 text-rose-900'
                                            }`}
                                          >
                                            {st.isTrue ? 'Đ' : 'S'}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {q.type === 'short_answer' && (
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  value={wsShortDrafts[key] || ''}
                                  onChange={(e) => {
                                    setWsShortDrafts((p) => ({
                                      ...p,
                                      [key]: e.target.value,
                                    }));
                                    setWsSubmittedLabs((p) => ({
                                      ...p,
                                      [activeLab.id]: false,
                                    }));
                                  }}
                                  placeholder="Nhập số liệu..."
                                  className="w-44 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-teal-600"
                                />
                                {submitted && (
                                  <span className="text-xs font-bold text-teal-800">
                                    Đ/A: <span className="font-mono">{q.correctAnswer}</span>
                                  </span>
                                )}
                              </div>
                            )}

                            {submitted && q.explanation && (
                              <div className="p-2.5 rounded-lg bg-[#EFF7F3] border border-[#C5DDD3] text-xs text-slate-800">
                                <MathText text={q.explanation} className="leading-relaxed" />
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* Submit & Result Summary Bar */}
                      <div className="pt-2 space-y-2.5">
                        <button
                          type="button"
                          onClick={handleSubmitWorksheet}
                          className={`w-full py-2.5 px-4 rounded-xl text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                            roleLabel === 'student'
                              ? 'bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 shadow-xs'
                              : 'bg-[#0F4C3F] hover:bg-[#0A362C]'
                          }`}
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>
                            {roleLabel === 'student'
                              ? completedWorksheetIds.has(activeLab.id)
                                ? 'Nộp lại phiếu thực hành'
                                : `Nộp phiếu thực hành (≥ 80% nhận +${activeLab.xpReward || 30} XP)`
                              : 'Chấm thử phiếu thực hành'}
                          </span>
                        </button>

                        {wsSubmittedLabs[activeLab.id] && (
                          <div
                            className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                              activeWorksheetSummary.passed
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-rose-50 border-rose-200 text-rose-900'
                            }`}
                          >
                            <span className="font-bold">
                              Kết quả: {activeWorksheetSummary.correctScore}/
                              {activeWorksheetSummary.total} câu ({activeWorksheetSummary.pct}%)
                            </span>
                            <span className="font-bold">
                              {activeWorksheetSummary.passed
                                ? 'Đạt chuẩn thực hành (≥ 80%)'
                                : 'Chưa đạt 80% — kiểm tra lại mô phỏng'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Secondary Tab: Ngân hàng 31 câu hỏi thí nghiệm SGK */
        <div className="space-y-5">
          <div
            className={`bg-white border rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
              roleLabel === 'student' ? 'border-indigo-100' : 'border-slate-200'
            }`}
          >
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(EXPERIMENT_CATEGORY_LABELS) as ExperimentCategoryId[]).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      categoryFilter === cat
                        ? roleLabel === 'student'
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {EXPERIMENT_CATEGORY_LABELS[cat]}
                  </button>
                )
              )}
            </div>

            <div className="inline-flex p-1 rounded-xl border border-slate-200 bg-slate-100 gap-1 text-xs shrink-0">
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
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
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
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="text-xs font-semibold text-slate-700">
                      <span className="font-bold text-[#0F4C3F]">{q.sourceOrder}</span> ·{' '}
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
                    className="text-sm text-slate-900 leading-relaxed whitespace-pre-line"
                  />

                  {q.tableData && (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-100 text-slate-800">
                          <tr>
                            {q.tableData.headers.map((h, i) => (
                              <th key={i} className="px-3 py-2 font-bold">
                                <MathText text={h} inline />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {q.tableData.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 text-slate-800">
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
                          'border-slate-200 bg-slate-50/70 hover:border-[#0F4C3F]/50 text-slate-800';
                        if (isChecked) {
                          if (isOptCorrect) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                          } else if (chosen) {
                            style = 'border-rose-400 bg-rose-50 text-rose-900';
                          }
                        } else if (chosen) {
                          style = 'border-[#0F4C3F] bg-[#EFF7F3] text-[#0F4C3F] font-semibold';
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
                    <div className="space-y-2">
                      {q.statements.map((st, sIdx) => {
                        const currentVal = (tfDrafts[q.id] || [])[sIdx] ?? null;
                        return (
                          <div
                            key={sIdx}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="text-xs sm:text-sm text-slate-800 flex items-start gap-1.5 flex-1">
                              <span className="font-bold shrink-0">{'abcd'[sIdx]})</span>
                              <MathText text={st.text} inline />
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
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
                                  className={`px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                                    currentVal === boolVal
                                      ? boolVal
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : 'bg-rose-600 border-rose-600 text-white'
                                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  {boolVal ? 'Đúng' : 'Sai'}
                                </button>
                              ))}
                              {isChecked && (
                                <span
                                  className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                    currentVal === st.isTrue
                                      ? 'bg-emerald-100 text-emerald-900'
                                      : 'bg-rose-100 text-rose-900'
                                  }`}
                                >
                                  Đ/A: {st.isTrue ? 'Đúng' : 'Sai'}
                                </span>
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
                        className="w-64 px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:border-[#0F4C3F] focus:bg-white"
                      />
                      {isChecked && (
                        <span className="text-xs font-bold text-[#0F4C3F]">
                          Đáp số chuẩn: <span className="font-mono">{q.correctAnswer}</span>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCheckBankQuestion(q)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${
                        roleLabel === 'student'
                          ? 'bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105'
                          : 'bg-[#0F4C3F] hover:bg-[#0A362C]'
                      }`}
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
                    <div className="p-4 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] text-xs sm:text-sm text-[#0D221D] space-y-1.5">
                      <div className="font-bold text-[#0F4C3F] text-xs uppercase tracking-wider">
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
