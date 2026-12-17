import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  GitMerge,
  Loader2,
  MoreHorizontal,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { db } from '../firebase';
import {
  deleteSubmission,
  extractFriendlyFirestoreError,
  mergeStudentIntoExisting,
  recordTeacherOfflineSubmission,
  subscribeTeacherClassRosters,
  updateTeacherOfflineSubmissionScore,
} from '../services/firestoreService';
import type { ClassRoster, Classroom, Exam, StudentRecord, Submission } from '../types';
import {
  canonicalRosterBaseline,
  canonicalStudentIdentityKey,
  doesSubmissionMatchStudentInClass,
  findRosterForClassroom,
  getSubmissionScore10,
  normalizeStudentNameKey,
  resolveClassForSubmission,
} from '../utils/classStats';
import { analyzeSubmissionEffort } from '../utils/effortAnalysis';
import {
  analyzeCohortWeakKnowledge,
  analyzeMultiExamWeakKnowledge,
} from '../utils/examScoring';
import { downloadCsvRows, downloadExcelWorkbook } from '../utils/exportReports';
import {
  compareStudentsByCode,
  formatDurationMMSS,
  formatScore,
} from '../utils/formatters';
import { rankStudentCodePriority } from '../utils/googleStudentMatch';
import {
  analyzeStudentLongitudinalProgress,
  type StudentLongitudinalAnalysis,
} from '../utils/longitudinalAnalytics';
import {
  DEFAULT_ATTENDANCE_BONUS_SCORE,
  DEFAULT_WEEKLY_XP_TARGET,
  computeClassStudentsKpiRows,
  normalizeAttendanceBonusScore,
  normalizeClassWeeklyTarget,
} from '../utils/weeklyKpi';
import {
  getOfflineCheckNote,
  isOfflineCheckedSubmission,
  isOfflineNoScoreSubmission,
  isOfflineScoredSubmission,
} from '../utils/offlineCompletion';
import { LongitudinalStudentPanel } from './LongitudinalStudentPanel';
import {
  MergeStudentModal,
  type MergeSourceCandidate,
  type MergeTargetCandidate,
} from './MergeStudentModal';

interface SubmissionAnalyticsViewProps {
  teacherId: string;
  classes: Classroom[];
  exams: Exam[];
  submissions: Submission[];
  onOpenSubmission: (submissionId: string) => void;
  onOpenExam: (examId: string) => void;
  onOpenAiKeySettings?: () => void;
}

type AnalyticsSubTab = 'submissions_stats' | 'gradebook_matrix' | 'insights' | 'live_submissions';
type MatrixDisplayMode = 'score_and_status' | 'score_only' | 'status_only';
type CohortTrendFilter = 'all' | 'declining' | 'regressed' | 'chronic' | 'improving';

function toTimestampMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof ts === 'object') {
    const rec = ts as { toMillis?: () => number; seconds?: number };
    if (typeof rec.toMillis === 'function') {
      try {
        return rec.toMillis();
      } catch {
        return 0;
      }
    }
    if (typeof rec.seconds === 'number') {
      return rec.seconds * 1000;
    }
  }
  return 0;
}

function formatShortViDate(ts: unknown): string {
  const ms = toTimestampMs(ts);
  if (!ms) return 'Gần đây';
  const d = new Date(ms);
  return `${d.getDate()} thg ${d.getMonth() + 1}`;
}

function formatFullDateTime(ts: unknown): string {
  const ms = toTimestampMs(ts);
  if (!ms) return 'Vừa mới nộp';
  const d = new Date(ms);
  const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const date = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${time} — ${date}`;
}

function normalizeStr(val: string | undefined | null): string {
  return (val ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeCode(val: string | undefined | null): string {
  return (val ?? '').trim().toUpperCase();
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

const AVATAR_PALETTES = [
  'bg-rose-100 text-rose-800 border-rose-200',
  'bg-emerald-100 text-emerald-800 border-emerald-200',
  'bg-sky-100 text-sky-800 border-sky-200',
  'bg-amber-100 text-amber-800 border-amber-200',
  'bg-indigo-100 text-indigo-800 border-indigo-200',
  'bg-teal-100 text-teal-800 border-teal-200',
  'bg-violet-100 text-violet-800 border-violet-200',
];

function avatarClassForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

function matchSubmissionToStudent(
  sub: Submission,
  student: StudentRecord,
  classroom: Classroom
): boolean {
  return doesSubmissionMatchStudentInClass(sub, student, classroom);
}

export function SubmissionAnalyticsView({
  teacherId,
  classes,
  exams,
  submissions,
  onOpenSubmission,
  onOpenExam,
  onOpenAiKeySettings,
}: SubmissionAnalyticsViewProps) {
  const [subTab, setSubTab] = useState<AnalyticsSubTab>('submissions_stats');
  const [selectedClassId, setSelectedClassId] = useState<string>(
    classes[0]?.id || 'all'
  );
  const [statsClassFilter, setStatsClassFilter] = useState<string>('all');
  const [sortDateDesc, setSortDateDesc] = useState(true);
  const [showAllRows, setShowAllRows] = useState(false);

  // Live submissions stream state
  const [liveClassFilter, setLiveClassFilter] = useState<string>('all');
  const [liveSearchQuery, setLiveSearchQuery] = useState<string>('');

  const sortedLiveSubmissions = useMemo(() => {
    let arr = [...submissions];
    if (liveClassFilter !== 'all') {
      const cls = classes.find((c) => c.id === liveClassFilter);
      if (cls) {
        arr = arr.filter((s) => {
          const resolved = resolveClassForSubmission(s, [cls]);
          return (
            Boolean(resolved && resolved.id === cls.id) ||
            normalizeStr(s.className) === normalizeStr(cls.name)
          );
        });
      }
    }
    const q = liveSearchQuery.trim().toLowerCase();
    if (q) {
      arr = arr.filter((s) => {
        const ex = exams.find((e) => e.id === s.examId);
        const exTitle = (ex?.title || '').toLowerCase();
        return (
          s.studentName.toLowerCase().includes(q) ||
          (s.studentCode || '').toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q) ||
          exTitle.includes(q)
        );
      });
    }
    arr.sort((a, b) => toTimestampMs(b.submittedAt) - toTimestampMs(a.submittedAt));
    return arr;
  }, [submissions, liveClassFilter, liveSearchQuery, classes, exams]);

  // Matrix gradebook state
  const [studentSearch, setStudentSearch] = useState('');
  const [matrixDisplayMode, setMatrixDisplayMode] =
    useState<MatrixDisplayMode>('score_and_status');
  const [cohortTrendFilter, setCohortTrendFilter] = useState<CohortTrendFilter>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Insight target mode: either inspect a student or inspect an exam
  const [insightMode, setInsightMode] = useState<'student' | 'exam'>('student');
  const [insightExamId, setInsightExamId] = useState<string>(exams[0]?.id || '');

  // All class rosters loaded from classRosters (canonical baseline) + students subcollection
  const [teacherRosters, setTeacherRosters] = useState<ClassRoster[]>([]);
  const [studentsByClass, setStudentsByClass] = useState<
    Record<string, StudentRecord[]>
  >({});
  const [loadingRosters, setLoadingRosters] = useState(false);
  const [checkingOfflineKey, setCheckingOfflineKey] = useState<string | null>(null);
  const [offlineActionError, setOfflineActionError] = useState<string | null>(null);
  const [editingOfflineModal, setEditingOfflineModal] = useState<{
    submission: Submission;
    examTitle: string;
    studentName: string;
    className: string;
    scoreInput: string;
    noteInput: string;
    saving: boolean;
    deleting: boolean;
    error: string;
  } | null>(null);
  const [mergeModalSource, setMergeModalSource] = useState<MergeSourceCandidate | null>(null);
  const [mergingSingleStudent, setMergingSingleStudent] = useState(false);
  const [mergeSingleError, setMergeSingleError] = useState<string | null>(null);
  const [mergeSuccessNotice, setMergeSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    if (
      classes.length > 0 &&
      (selectedClassId === 'all' || !classes.some((c) => c.id === selectedClassId))
    ) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  useEffect(() => {
    if (exams.length > 0 && !exams.some((e) => e.id === insightExamId)) {
      setInsightExamId(exams[0].id);
    }
  }, [exams, insightExamId]);

  useEffect(() => {
    if (!teacherId) {
      setTeacherRosters([]);
      return;
    }
    return subscribeTeacherClassRosters(teacherId, setTeacherRosters);
  }, [teacherId]);

  useEffect(() => {
    let active = true;
    async function fetchAllClassRosters() {
      if (!teacherId || classes.length === 0) {
        setStudentsByClass({});
        return;
      }
      setLoadingRosters(true);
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
        for (const [cid, list] of entries) {
          map[cid] = list;
        }
        setStudentsByClass(map);
      } finally {
        if (active) setLoadingRosters(false);
      }
    }
    void fetchAllClassRosters();
    return () => {
      active = false;
    };
  }, [teacherId, classes]);

  const canonicalStudentsByClass = useMemo(() => {
    const map: Record<string, StudentRecord[]> = {};
    for (const cls of classes) {
      const roster = findRosterForClassroom(cls, teacherRosters);
      map[cls.id] = canonicalRosterBaseline(cls, roster, studentsByClass[cls.id] || []);
    }
    return map;
  }, [classes, teacherRosters, studentsByClass]);

  const sortedExams = useMemo(() => {
    const arr = [...exams];
    arr.sort((a, b) => {
      const ma = toTimestampMs(a.createdAt || a.updatedAt);
      const mb = toTimestampMs(b.createdAt || b.updatedAt);
      return sortDateDesc ? mb - ma : ma - mb;
    });
    return arr;
  }, [exams, sortDateDesc]);

  // ---------------------------------------------------------------------------
  // 1. SUBMISSION STATISTICS ROWS (Image 1 style)
  // ---------------------------------------------------------------------------
  const examStatsRows = useMemo(() => {
    const filterClass =
      statsClassFilter === 'all'
        ? null
        : classes.find((c) => c.id === statsClassFilter) || null;

    return sortedExams
      .filter((ex) => {
        if (!filterClass) return true;
        if (!ex.assignedClassIds || ex.assignedClassIds.length === 0) return true;
        return ex.assignedClassIds.includes(filterClass.id);
      })
      .map((ex) => {
        const targetClasses = filterClass
          ? [filterClass]
          : ex.assignedClassIds && ex.assignedClassIds.length > 0
            ? classes.filter((c) => ex.assignedClassIds!.includes(c.id))
            : classes;

        const assignedRosterTotal = targetClasses.reduce((sum, cls) => {
          const loadedCount = canonicalStudentsByClass[cls.id]?.length;
          return sum + (loadedCount !== undefined ? loadedCount : cls.studentCount || 0);
        }, 0);

        const exSubs = submissions.filter((s) => {
          if (s.examId !== ex.id) return false;
          if (!filterClass) return true;
          const resolved = resolveClassForSubmission(s, [filterClass]);
          return (
            Boolean(resolved && resolved.id === filterClass.id) ||
            normalizeStr(s.className) === normalizeStr(filterClass.name)
          );
        });

        const uniqueStudentKeys = new Set<string>();
        const gradedKeys = new Set<string>();
        const pendingKeys = new Set<string>();
        let sum10 = 0;
        let scoredCount = 0;

        for (const s of exSubs) {
          const resolvedCls = resolveClassForSubmission(s, targetClasses);
          const key = canonicalStudentIdentityKey({
            className: resolvedCls?.name || s.className,
            studentName: s.studentName,
            studentCode: s.studentCode,
            includeClass: true,
            fallbackId: s.id,
          });
          uniqueStudentKeys.add(key);
          if (!isOfflineNoScoreSubmission(s)) {
            sum10 += getSubmissionScore10(s);
            scoredCount++;
          }
          if (s.status === 'pending_essay') {
            pendingKeys.add(key);
          } else {
            gradedKeys.add(key);
          }
        }

        const assignedCount = Math.max(assignedRosterTotal, uniqueStudentKeys.size);
        const submittedUniqueCount = uniqueStudentKeys.size;
        const missingCount = Math.max(0, assignedCount - submittedUniqueCount);
        const pendingCount = pendingKeys.size;
        const returnedCount = gradedKeys.size;
        const avg10 = scoredCount > 0 ? sum10 / scoredCount : null;

        return {
          exam: ex,
          dateLabel: formatShortViDate(ex.createdAt || ex.updatedAt),
          assignedCount,
          submittedUniqueCount,
          totalAttemptCount: exSubs.length,
          missingCount,
          pendingCount,
          returnedCount,
          avg10,
        };
      });
  }, [sortedExams, statsClassFilter, classes, canonicalStudentsByClass, submissions]);

  const visibleExamStatsRows = showAllRows
    ? examStatsRows
    : examStatsRows.slice(0, 10);

  // ---------------------------------------------------------------------------
  // 2. GRADEBOOK MATRIX (Image 2 style: Students x Exam Columns)
  // ---------------------------------------------------------------------------
  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId]
  );

  const classExams = useMemo(() => {
    if (!activeClass) return sortedExams;
    return sortedExams.filter((ex) => {
      const isAssigned =
        !ex.assignedClassIds ||
        ex.assignedClassIds.length === 0 ||
        ex.assignedClassIds.includes(activeClass.id);
      if (isAssigned) return true;
      // Also include if class already has submissions for this exam
      return submissions.some(
        (s) =>
          s.examId === ex.id &&
          (resolveClassForSubmission(s, [activeClass])?.id === activeClass.id ||
            normalizeStr(s.className) === normalizeStr(activeClass.name))
      );
    });
  }, [activeClass, sortedExams, submissions]);

  const classRoster = useMemo(() => {
    if (!activeClass) return [];
    const roster = canonicalStudentsByClass[activeClass.id] || [];
    const knownNames = new Set(
      roster.map((st) => normalizeStudentNameKey(st.fullName)).filter(Boolean)
    );
    const knownCodes = new Set(
      roster.map((st) => normalizeCode(st.studentCode)).filter(Boolean)
    );

    const extrasByName = new Map<string, StudentRecord>();
    for (const s of submissions) {
      const sameClass =
        resolveClassForSubmission(s, [activeClass])?.id === activeClass.id ||
        normalizeStr(s.className) === normalizeStr(activeClass.name);
      if (!sameClass) continue;

      const nameKey = normalizeStudentNameKey(s.studentName);
      const codeKey = normalizeCode(s.studentCode);
      if ((nameKey && knownNames.has(nameKey)) || (codeKey && knownCodes.has(codeKey))) {
        continue;
      }

      const bucketKey = nameKey || (codeKey ? `code:${codeKey}` : `sub:${s.id}`);
      const existing = extrasByName.get(bucketKey);
      if (!existing) {
        extrasByName.set(bucketKey, {
          id: `extra_${s.id}`,
          classId: activeClass.id,
          teacherId,
          fullName: s.studentName.trim() || 'Học sinh',
          studentCode: codeKey,
          parentPhone: s.parentPhone || '',
          parentName: '',
        });
      } else if (
        rankStudentCodePriority(codeKey) > rankStudentCodePriority(existing.studentCode)
      ) {
        existing.studentCode = codeKey;
      }
    }
    return [...roster, ...Array.from(extrasByName.values())].sort(compareStudentsByCode);
  }, [activeClass, canonicalStudentsByClass, submissions, teacherId]);

  interface MatrixCell {
    exam: Exam;
    submission: Submission | null;
    score10: number | null;
    attemptCount: number;
  }

  interface MatrixStudentRow {
    student: StudentRecord;
    cellsByExamId: Record<string, MatrixCell>;
    overallAvg10: number | null;
    submittedExamCount: number;
    missingExamCount: number;
    allSubmissions: Submission[];
  }

  const matrixData = useMemo(() => {
    if (!activeClass) {
      return {
        rows: [] as MatrixStudentRow[],
        classExamAvg: {} as Record<string, number | null>,
        classOverallAvg10: null as number | null,
      };
    }

    const rows: MatrixStudentRow[] = classRoster.map((stu) => {
      const stuSubs = submissions.filter((sub) =>
        matchSubmissionToStudent(sub, stu, activeClass)
      );
      const cellsByExamId: Record<string, MatrixCell> = {};
      const scoresForAvg: number[] = [];

      for (const ex of classExams) {
        const exSubs = stuSubs
          .filter((s) => s.examId === ex.id)
          .sort(
            (a, b) =>
              toTimestampMs(b.submittedAt) - toTimestampMs(a.submittedAt)
          );
        const latest = exSubs[0] || null;
        const isNoScoreOffline = isOfflineNoScoreSubmission(latest);
        const score10 = latest && !isNoScoreOffline ? getSubmissionScore10(latest) : null;
        if (latest && !isNoScoreOffline && score10 !== null && latest.status === 'graded') {
          scoresForAvg.push(score10);
        } else if (latest && !isNoScoreOffline && score10 !== null && latest.totalScore > 0) {
          scoresForAvg.push(score10);
        }
        cellsByExamId[ex.id] = {
          exam: ex,
          submission: latest,
          score10,
          attemptCount: exSubs.length,
        };
      }

      const submittedExamCount = Object.values(cellsByExamId).filter(
        (c) => c.submission !== null
      ).length;
      const missingExamCount = Math.max(0, classExams.length - submittedExamCount);
      const overallAvg10 =
        scoresForAvg.length > 0
          ? Number(
              (
                scoresForAvg.reduce((a, b) => a + b, 0) / scoresForAvg.length
              ).toFixed(2)
            )
          : null;

      return {
        student: stu,
        cellsByExamId,
        overallAvg10,
        submittedExamCount,
        missingExamCount,
        allSubmissions: stuSubs.sort(
          (a, b) => toTimestampMs(b.submittedAt) - toTimestampMs(a.submittedAt)
        ),
      };
    });

    const classExamAvg: Record<string, number | null> = {};
    const allClassScores: number[] = [];
    for (const ex of classExams) {
      const colScores: number[] = [];
      for (const row of rows) {
        const cell = row.cellsByExamId[ex.id];
        if (
          cell?.submission &&
          !isOfflineNoScoreSubmission(cell.submission) &&
          cell.score10 !== null
        ) {
          colScores.push(cell.score10);
          allClassScores.push(cell.score10);
        }
      }
      classExamAvg[ex.id] =
        colScores.length > 0
          ? Number(
              (colScores.reduce((a, b) => a + b, 0) / colScores.length).toFixed(
                2
              )
            )
          : null;
    }

    const classOverallAvg10 =
      allClassScores.length > 0
        ? Number(
            (
              allClassScores.reduce((a, b) => a + b, 0) / allClassScores.length
            ).toFixed(2)
          )
        : null;

    return { rows, classExamAvg, classOverallAvg10 };
  }, [activeClass, classRoster, classExams, submissions]);

  const activeClassKpiRows = useMemo(() => {
    if (!activeClass) return [];
    const matchedRoster = findRosterForClassroom(activeClass, teacherRosters);
    return computeClassStudentsKpiRows({
      classroom: activeClass,
      roster: matchedRoster,
      students: classRoster,
      submissions,
      exams,
    });
  }, [activeClass, teacherRosters, classRoster, submissions, exams]);

  const activeClassKpiByStudentId = useMemo(() => {
    const map = new Map<string, (typeof activeClassKpiRows)[number]>();
    activeClassKpiRows.forEach((r) => map.set(r.studentId, r));
    return map;
  }, [activeClassKpiRows]);

  const activeClassKpiSummary = useMemo(() => {
    if (!activeClass || activeClassKpiRows.length === 0) {
      return {
        avgWeeklyXp: 0,
        achievedCount: 0,
        totalCount: 0,
        weeklyTarget: DEFAULT_WEEKLY_XP_TARGET,
        bonusScore: DEFAULT_ATTENDANCE_BONUS_SCORE,
      };
    }
    const weeklyTarget = normalizeClassWeeklyTarget(activeClass.weeklyXpTarget);
    const bonusScore = normalizeAttendanceBonusScore(activeClass.attendanceBonusScore);
    const sumXp = activeClassKpiRows.reduce((s, r) => s + r.weeklyXp, 0);
    const achievedCount = activeClassKpiRows.filter((r) => r.attendanceAchieved).length;
    return {
      avgWeeklyXp: Math.round(sumXp / activeClassKpiRows.length),
      achievedCount,
      totalCount: activeClassKpiRows.length,
      weeklyTarget,
      bonusScore,
    };
  }, [activeClass, activeClassKpiRows]);

  const examsById = useMemo(
    () => new Map<string, Exam>(exams.map((e) => [e.id, e])),
    [exams]
  );

  const longitudinalByStudentId = useMemo(() => {
    const map = new Map<string, StudentLongitudinalAnalysis>();
    for (const row of matrixData.rows) {
      map.set(
        row.student.id,
        analyzeStudentLongitudinalProgress({
          submissions: row.allSubmissions,
          examsById,
          classExamAvg: matrixData.classExamAvg,
        })
      );
    }
    return map;
  }, [matrixData.rows, matrixData.classExamAvg, examsById]);

  const cohortTrendCounts = useMemo(() => {
    let declining = 0;
    let regressed = 0;
    let chronic = 0;
    let improving = 0;
    for (const row of matrixData.rows) {
      const la = longitudinalByStudentId.get(row.student.id);
      if (!la) continue;
      if (la.flags.isDeclining) declining += 1;
      if (la.flags.hasRegressedSkill) regressed += 1;
      if (la.flags.hasChronicMistake) chronic += 1;
      if (la.flags.isImproving) improving += 1;
    }
    return {
      all: matrixData.rows.length,
      declining,
      regressed,
      chronic,
      improving,
    };
  }, [matrixData.rows, longitudinalByStudentId]);

  const filteredMatrixRows = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return matrixData.rows.filter((r) => {
      if (q) {
        const matchedQuery =
          r.student.fullName.toLowerCase().includes(q) ||
          r.student.studentCode.toLowerCase().includes(q);
        if (!matchedQuery) return false;
      }
      if (cohortTrendFilter !== 'all') {
        const la = longitudinalByStudentId.get(r.student.id);
        if (!la) return false;
        if (cohortTrendFilter === 'declining' && !la.flags.isDeclining) return false;
        if (cohortTrendFilter === 'regressed' && !la.flags.hasRegressedSkill) return false;
        if (cohortTrendFilter === 'chronic' && !la.flags.hasChronicMistake) return false;
        if (cohortTrendFilter === 'improving' && !la.flags.isImproving) return false;
      }
      return true;
    });
  }, [matrixData.rows, studentSearch, cohortTrendFilter, longitudinalByStudentId]);

  useEffect(() => {
    if (
      matrixData.rows.length > 0 &&
      (!selectedStudentId ||
        !matrixData.rows.some((r) => r.student.id === selectedStudentId))
    ) {
      setSelectedStudentId(matrixData.rows[0].student.id);
    }
  }, [matrixData.rows, selectedStudentId]);

  const selectedStudentRow = useMemo(
    () =>
      matrixData.rows.find((r) => r.student.id === selectedStudentId) ||
      matrixData.rows[0] ||
      null,
    [matrixData.rows, selectedStudentId]
  );

  // ---------------------------------------------------------------------------
  // 3. INDIVIDUAL INSIGHTS (Student + Exam)
  // ---------------------------------------------------------------------------
  const studentInsightDetail = useMemo(() => {
    if (!selectedStudentRow) return null;
    const rankedRows = [...matrixData.rows]
      .filter((r) => r.overallAvg10 !== null)
      .sort((a, b) => (b.overallAvg10 || 0) - (a.overallAvg10 || 0));
    const rankPos =
      rankedRows.findIndex(
        (r) => r.student.id === selectedStudentRow.student.id
      ) + 1;

    // Breakdown across question types from all submissions
    const typeTotals: Record<
      'mcq' | 'true_false' | 'short_answer' | 'essay',
      { earned: number; max: number; count: number }
    > = {
      mcq: { earned: 0, max: 0, count: 0 },
      true_false: { earned: 0, max: 0, count: 0 },
      short_answer: { earned: 0, max: 0, count: 0 },
      essay: { earned: 0, max: 0, count: 0 },
    };

    let seriousCount = 0;
    let watchCount = 0;
    let perfunctoryCount = 0;
    let totalDuration = 0;
    let totalViolations = 0;

    for (const sub of selectedStudentRow.allSubmissions) {
      const ex = exams.find((e) => e.id === sub.examId);
      const eff = analyzeSubmissionEffort(sub, ex);
      if (eff.level === 'serious') seriousCount++;
      else if (eff.level === 'watch') watchCount++;
      else perfunctoryCount++;

      totalDuration += sub.durationSeconds || 0;
      totalViolations += sub.violationCount || 0;

      for (const ans of sub.answers || []) {
        const bucket = typeTotals[ans.type];
        if (bucket) {
          bucket.earned += Number(ans.score || 0);
          bucket.max += Number(ans.maxScore || 0);
          bucket.count += 1;
        }
      }
    }

    const typeBreakdown = (
      [
        { key: 'mcq', label: 'Trắc nghiệm' },
        { key: 'true_false', label: 'Đúng / Sai' },
        { key: 'short_answer', label: 'Trả lời ngắn' },
        { key: 'essay', label: 'Tự luận' },
      ] as const
    )
      .map((t) => {
        const b = typeTotals[t.key];
        const pct = b.max > 0 ? Math.round((b.earned / b.max) * 100) : null;
        return { ...t, ...b, pct };
      })
      .filter((t) => t.count > 0);

    const weakestType = [...typeBreakdown]
      .filter((t) => t.pct !== null)
      .sort((a, b) => (a.pct || 0) - (b.pct || 0))[0];
    const strongestType = [...typeBreakdown]
      .filter((t) => t.pct !== null)
      .sort((a, b) => (b.pct || 0) - (a.pct || 0))[0];

    const missingExams = classExams.filter(
      (ex) => !selectedStudentRow.cellsByExamId[ex.id]?.submission
    );

    const chronologicalAttempts = [...classExams]
      .reverse()
      .map((ex) => ({
        exam: ex,
        cell: selectedStudentRow.cellsByExamId[ex.id],
        classAvg: matrixData.classExamAvg[ex.id] ?? null,
      }));

    const avgTime =
      selectedStudentRow.allSubmissions.length > 0
        ? Math.round(totalDuration / selectedStudentRow.allSubmissions.length)
        : 0;

    return {
      rankPos: rankPos > 0 ? rankPos : null,
      rankedTotal: rankedRows.length,
      typeBreakdown,
      weakestType,
      strongestType,
      missingExams,
      chronologicalAttempts,
      effortSummary: { seriousCount, watchCount, perfunctoryCount },
      avgTime,
      totalViolations,
    };
  }, [selectedStudentRow, matrixData.rows, matrixData.classExamAvg, exams, classExams]);

  const examInsightDetail = useMemo(() => {
    const targetExam = exams.find((e) => e.id === insightExamId) || exams[0];
    if (!targetExam) return null;

    const exSubs = submissions.filter((s) => s.examId === targetExam.id);
    const targetClasses =
      targetExam.assignedClassIds && targetExam.assignedClassIds.length > 0
        ? classes.filter((c) => targetExam.assignedClassIds!.includes(c.id))
        : classes;

    const missingStudents: Array<{ student: StudentRecord; className: string; classroom: Classroom }> =
      [];
    for (const cls of targetClasses) {
      const roster = canonicalStudentsByClass[cls.id] || [];
      for (const stu of roster) {
        const hasSub = exSubs.some((s) =>
          matchSubmissionToStudent(s, stu, cls)
        );
        if (!hasSub) {
          missingStudents.push({ student: stu, className: cls.name, classroom: cls });
        }
      }
    }

    const tiers = { excellent: 0, good: 0, average: 0, weak: 0 };
    let sum10 = 0;
    let scoredCount = 0;
    let max10 = -Infinity;
    let min10 = Infinity;
    let sumTime = 0;
    let timedCount = 0;

    const questionPerf = new Map<
      string,
      { index: number; prompt: string; wrongOrPartial: number; total: number; type: string }
    >();

    for (const q of targetExam.questions || []) {
      questionPerf.set(q.id, {
        index: q.index,
        prompt: q.prompt,
        wrongOrPartial: 0,
        total: 0,
        type: q.type,
      });
    }

    for (const s of exSubs) {
      if (!isOfflineNoScoreSubmission(s)) {
        const s10 = getSubmissionScore10(s);
        sum10 += s10;
        scoredCount++;
        if (s10 > max10) max10 = s10;
        if (s10 < min10) min10 = s10;
        if (s10 >= 8) tiers.excellent++;
        else if (s10 >= 6.5) tiers.good++;
        else if (s10 >= 5) tiers.average++;
        else tiers.weak++;
      }

      if (!isOfflineCheckedSubmission(s)) {
        sumTime += s.durationSeconds || 0;
        timedCount++;
      }

      for (const ans of s.answers || []) {
        const qp = questionPerf.get(ans.questionId);
        if (qp) {
          qp.total += 1;
          if (!ans.isCorrect && ans.score < ans.maxScore) {
            qp.wrongOrPartial += 1;
          }
        }
      }
    }

    const hardestQuestions = Array.from(questionPerf.values())
      .filter((q) => q.total > 0)
      .map((q) => ({
        ...q,
        errorRate: Math.round((q.wrongOrPartial / q.total) * 100),
      }))
      .sort((a, b) => b.errorRate - a.errorRate)
      .slice(0, 5);

    const weakKnowledge = analyzeCohortWeakKnowledge(targetExam, exSubs);

    return {
      exam: targetExam,
      submissions: exSubs,
      missingStudents,
      tiers,
      avg10: scoredCount > 0 ? Number((sum10 / scoredCount).toFixed(2)) : null,
      max10: max10 > -Infinity ? Number(max10.toFixed(2)) : null,
      min10: min10 < Infinity ? Number(min10.toFixed(2)) : null,
      avgTime: timedCount > 0 ? Math.round(sumTime / timedCount) : 0,
      hardestQuestions,
      weakKnowledge,
    };
  }, [exams, insightExamId, submissions, classes, canonicalStudentsByClass]);

  const cohortWeakSummary = useMemo(
    () => analyzeMultiExamWeakKnowledge(exams, submissions),
    [exams, submissions]
  );

  const handleExportSubmissionStatsCsv = () => {
    downloadCsvRows(
      'thong_ke_nop_bai.csv',
      [
        'Ngày tạo',
        'Tiêu đề đề',
        'Được giao cho học viên',
        'Đã nộp (HS)',
        'Thiếu bài nộp',
        'Chờ AI chấm',
        'Đã trả kết quả',
        'Điểm TB (/10)',
      ],
      examStatsRows.map((r) => [
        r.dateLabel,
        r.exam.title,
        r.assignedCount,
        r.submittedUniqueCount,
        r.missingCount,
        r.pendingCount,
        r.returnedCount,
        r.avg10 !== null ? Number(r.avg10.toFixed(2)) : '',
      ])
    );
  };

  const handleExportSubmissionStatsExcel = () => {
    downloadExcelWorkbook(
      'bao_cao_ket_qua_tong_hop.xls',
      'Báo cáo Thống kê nộp bài & Kiến thức học sinh còn yếu',
      [
        {
          title: '1. Thống kê nộp bài theo từng đề thi',
          headers: [
            'Ngày tạo',
            'Tiêu đề đề',
            'Sĩ số được giao',
            'Đã nộp (HS)',
            'Thiếu bài nộp',
            'Chờ AI chấm',
            'Đã trả kết quả',
            'Điểm TB (/10)',
          ],
          rows: examStatsRows.map((r) => [
            r.dateLabel,
            r.exam.title,
            r.assignedCount,
            r.submittedUniqueCount,
            r.missingCount,
            r.pendingCount,
            r.returnedCount,
            r.avg10 !== null ? Number(r.avg10.toFixed(2)) : '',
          ]),
        },
        {
          title: '2. Những kiến thức học sinh còn yếu (toàn khối)',
          headers: ['Chuyên đề kiến thức', 'Tỉ lệ đạt điểm (%)', 'Tỉ lệ làm đúng (%)', 'Lượt chưa đạt', 'Số lượt trả lời'],
          rows: cohortWeakSummary.weakTopics.map((wt) => [
            wt.topic,
            wt.avgEarnedPct,
            wt.accuracyPct,
            wt.wrongOrPartialCount,
            wt.attemptSamples,
          ]),
        },
      ]
    );
  };

  const handleExportGradebookCsv = () => {
    if (!activeClass) return;
    downloadCsvRows(
      `bang_diem_cot_${activeClass.name.replace(/\s+/g, '_')}.csv`,
      [
        'Mã HS',
        'Họ và tên',
        'Lớp',
        'Số lần làm bài',
        'Điểm TB (/10)',
        'XP Tuần',
        'Trạng thái KPI',
        'Streak (ngày)',
        'Chuyên cần (+đ)',
        ...classExams.map((ex) => ex.title),
      ],
      [
        [
          '',
          'Lớp trung bình',
          activeClass.name,
          '',
          matrixData.classOverallAvg10 !== null
            ? Number(matrixData.classOverallAvg10.toFixed(2))
            : '',
          activeClassKpiSummary.avgWeeklyXp,
          `${activeClassKpiSummary.achievedCount}/${activeClassKpiSummary.totalCount} đạt`,
          '',
          '',
          ...classExams.map((ex) => {
            const v = matrixData.classExamAvg[ex.id];
            return v !== null && v !== undefined ? Number(v.toFixed(2)) : '';
          }),
        ],
        ...filteredMatrixRows.map((row) => {
          const kpi = activeClassKpiByStudentId.get(row.student.id);
          return [
            row.student.studentCode,
            row.student.fullName,
            activeClass.name,
            row.allSubmissions.length,
            row.overallAvg10 !== null ? Number(row.overallAvg10.toFixed(2)) : '',
            kpi ? kpi.weeklyXp : 0,
            kpi
              ? kpi.needsMakeup
                ? `${kpi.kpiStatusLabel} (Cần làm bài bù)`
                : kpi.kpiStatusLabel
              : 'Chưa đạt',
            kpi ? kpi.effectiveStreakCount : 0,
            kpi ? kpi.convertedAttendanceScore : 0,
            ...classExams.map((ex) => {
              const cell = row.cellsByExamId[ex.id];
              if (!cell?.submission) return 'Chưa nộp';
              if (isOfflineNoScoreSubmission(cell.submission)) return 'Đã làm (ngoài HT)';
              if (isOfflineScoredSubmission(cell.submission)) {
                return cell.score10 !== null ? `${Number(cell.score10.toFixed(2))} (ngoài HT)` : 'Đã làm (ngoài HT)';
              }
              if (cell.submission.status === 'pending_essay') return 'Chờ AI chấm';
              return cell.score10 !== null ? Number(cell.score10.toFixed(2)) : '';
            }),
          ];
        }),
      ]
    );
  };

  const handleExportGradebookExcel = () => {
    if (!activeClass) return;
    downloadExcelWorkbook(
      `so_diem_${activeClass.name.replace(/\s+/g, '_')}.xls`,
      `Sổ điểm theo cột — Lớp ${activeClass.name}`,
      [
        {
          title: `Bảng điểm ma trận Lớp ${activeClass.name}`,
          headers: [
            'Mã HS',
            'Họ và tên',
            'Lớp',
            'Số lần làm bài',
            'Điểm TB (/10)',
            'XP Tuần',
            'Trạng thái KPI',
            'Streak (ngày)',
            'Chuyên cần (+đ)',
            ...classExams.map((ex) => ex.title),
          ],
          rows: [
            [
              '—',
              'Lớp trung bình',
              activeClass.name,
              '—',
              matrixData.classOverallAvg10 !== null
                ? Number(matrixData.classOverallAvg10.toFixed(2))
                : '',
              activeClassKpiSummary.avgWeeklyXp,
              `${activeClassKpiSummary.achievedCount}/${activeClassKpiSummary.totalCount} đạt`,
              '—',
              '—',
              ...classExams.map((ex) => {
                const v = matrixData.classExamAvg[ex.id];
                return v !== null && v !== undefined ? Number(v.toFixed(2)) : '';
              }),
            ],
            ...filteredMatrixRows.map((row) => {
              const kpi = activeClassKpiByStudentId.get(row.student.id);
              return [
                row.student.studentCode,
                row.student.fullName,
                activeClass.name,
                row.allSubmissions.length,
                row.overallAvg10 !== null ? Number(row.overallAvg10.toFixed(2)) : '',
                kpi ? kpi.weeklyXp : 0,
                kpi
                  ? kpi.needsMakeup
                    ? `${kpi.kpiStatusLabel} (Cần làm bài bù)`
                    : kpi.kpiStatusLabel
                  : 'Chưa đạt',
                kpi ? kpi.effectiveStreakCount : 0,
                kpi ? kpi.convertedAttendanceScore : 0,
                ...classExams.map((ex) => {
                  const cell = row.cellsByExamId[ex.id];
                  if (!cell?.submission) return 'Chưa nộp';
                  if (isOfflineNoScoreSubmission(cell.submission)) return 'Đã làm (ngoài HT)';
                  if (isOfflineScoredSubmission(cell.submission)) {
                    return cell.score10 !== null ? `${Number(cell.score10.toFixed(2))} (ngoài HT)` : 'Đã làm (ngoài HT)';
                  }
                  if (cell.submission.status === 'pending_essay') return 'Chờ AI chấm';
                  return cell.score10 !== null ? Number(cell.score10.toFixed(2)) : '';
                }),
              ];
            }),
          ],
        },
      ]
    );
  };

  const openStudentInsight = (studentId: string) => {
    setSelectedStudentId(studentId);
    setInsightMode('student');
    setSubTab('insights');
  };

  const openExamInsight = (examId: string) => {
    setInsightExamId(examId);
    setInsightMode('exam');
    setSubTab('insights');
  };

  const handleQuickCheckOffline = async (params: {
    exam: Exam;
    student: StudentRecord;
    classroom: Classroom;
  }) => {
    const key = `${params.exam.id}::${params.student.id}`;
    if (checkingOfflineKey === key) return;
    setOfflineActionError(null);
    setCheckingOfflineKey(key);
    try {
      await recordTeacherOfflineSubmission({
        teacherId,
        exam: params.exam,
        studentName: params.student.fullName,
        studentCode: params.student.studentCode,
        className: params.classroom.name,
        classJoinCode: params.classroom.joinCode,
        parentPhone: params.student.parentPhone,
      });
    } catch (err) {
      setOfflineActionError(
        err instanceof Error
          ? err.message
          : 'Không thể lưu trạng thái đã làm ngoài hệ thống.'
      );
    } finally {
      setCheckingOfflineKey(null);
    }
  };

  const openOfflineEditModal = (sub: Submission, examTitle: string) => {
    const existingScore = isOfflineScoredSubmission(sub)
      ? String(Number(getSubmissionScore10(sub).toFixed(2)))
      : '';
    const rawNote = getOfflineCheckNote(sub);
    const customNote = rawNote.startsWith('GV tích xác nhận đã làm bài ngoài hệ thống')
      ? ''
      : rawNote;
    setEditingOfflineModal({
      submission: sub,
      examTitle,
      studentName: sub.studentName,
      className: sub.className,
      scoreInput: existingScore,
      noteInput: customNote,
      saving: false,
      deleting: false,
      error: '',
    });
  };

  const handleSaveOfflineModal = async () => {
    if (!editingOfflineModal) return;
    const raw = editingOfflineModal.scoreInput.trim().replace(',', '.');
    let parsedScore: number | null = null;
    if (raw !== '') {
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || n > 10) {
        setEditingOfflineModal((prev) =>
          prev ? { ...prev, error: 'Điểm nhập phải là số từ 0 đến 10 (hoặc để trống).' } : null
        );
        return;
      }
      parsedScore = n;
    }

    setEditingOfflineModal((prev) => (prev ? { ...prev, saving: true, error: '' } : null));
    try {
      await updateTeacherOfflineSubmissionScore({
        submissionId: editingOfflineModal.submission.id,
        maxScore: editingOfflineModal.submission.maxScore || 10,
        score10: parsedScore,
        note: editingOfflineModal.noteInput,
      });
      setEditingOfflineModal(null);
    } catch (err) {
      setEditingOfflineModal((prev) =>
        prev
          ? {
              ...prev,
              saving: false,
              error: err instanceof Error ? err.message : 'Lỗi khi cập nhật điểm/ghi chú.',
            }
          : null
      );
    }
  };

  const handleUntickOfflineModal = async () => {
    if (!editingOfflineModal) return;
    setEditingOfflineModal((prev) => (prev ? { ...prev, deleting: true, error: '' } : null));
    try {
      await deleteSubmission(editingOfflineModal.submission.id, teacherId);
      setEditingOfflineModal(null);
    } catch (err) {
      setEditingOfflineModal((prev) =>
        prev
          ? {
              ...prev,
              deleting: false,
              error: err instanceof Error ? err.message : 'Không thể bỏ tích trạng thái này.',
            }
          : null
      );
    }
  };

  return (
    <div className="space-y-6">
      {offlineActionError && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-center justify-between gap-2">
          <span>{offlineActionError}</span>
          <button
            type="button"
            onClick={() => setOfflineActionError(null)}
            className="text-rose-700 hover:text-rose-900 font-bold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}
      {/* Header + Sub-tab Switcher */}
      <header className="bg-white border border-[#DAE5E0] rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F4C3F] flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#C89B2B]" />
              <span>Báo Cáo Nộp Bài · Sổ Điểm Ma Trận &amp; Insights</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0D221D]">
              Thống kê nộp bài &amp; Bảng điểm theo cột
            </h1>
            <p className="text-sm text-[#4A615A] max-w-3xl">
              Theo dõi sĩ số thiếu bài theo từng đề, xem bảng điểm ma trận từng học sinh qua từng cột kiểm tra và mở Insight phân tích chuyên sâu từng cá nhân.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={
                subTab === 'gradebook_matrix'
                  ? handleExportGradebookCsv
                  : handleExportSubmissionStatsCsv
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] hover:bg-[#EFF7F3] text-xs font-semibold text-[#0F4C3F] whitespace-nowrap cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#8A630D]" />
              <span>
                {subTab === 'gradebook_matrix'
                  ? 'Xuất sổ điểm (.csv)'
                  : 'Báo cáo (.csv)'}
              </span>
            </button>

            <button
              type="button"
              onClick={
                subTab === 'gradebook_matrix'
                  ? handleExportGradebookExcel
                  : handleExportSubmissionStatsExcel
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#0F4C3F] bg-[#EFF7F3] hover:bg-[#DCECE4] text-xs font-semibold text-[#0F4C3F] whitespace-nowrap cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0F4C3F]" />
              <span>
                {subTab === 'gradebook_matrix'
                  ? 'Xuất sổ điểm (.xls)'
                  : 'Xuất Excel (.xls)'}
              </span>
            </button>
          </div>
        </div>

        {/* 3 Clear Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EBF1EE]">
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#F2F6F4] border border-[#DAE5E0] gap-1">
            <button
              type="button"
              onClick={() => setSubTab('submissions_stats')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                subTab === 'submissions_stats'
                  ? 'bg-[#0F4C3F] text-white shadow-2xs'
                  : 'text-[#3A524A] hover:text-[#0D221D]'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Thống kê đã nộp ({examStatsRows.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('live_submissions')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                subTab === 'live_submissions'
                  ? 'bg-[#0F4C3F] text-white shadow-2xs'
                  : 'text-[#3A524A] hover:text-[#0D221D]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#C89B2B]" />
              <span>Nhật ký nộp bài trực tiếp ({submissions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('gradebook_matrix')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                subTab === 'gradebook_matrix'
                  ? 'bg-[#0F4C3F] text-white shadow-2xs'
                  : 'text-[#3A524A] hover:text-[#0D221D]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Điểm theo từng cột</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('insights')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                subTab === 'insights'
                  ? 'bg-[#0F4C3F] text-white shadow-2xs'
                  : 'text-[#3A524A] hover:text-[#0D221D]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E5C665]" />
              <span>Insight phân tích riêng</span>
            </button>
          </div>

          {loadingRosters && (
            <span className="text-xs text-[#597169]">
              Đang đồng bộ danh sách lớp...
            </span>
          )}
        </div>
      </header>

      {/* ===================================================================== */}
      {/* TAB 1: THỐNG KÊ ĐÃ NỘP (Inspired by Screenshot 1)                      */}
      {/* ===================================================================== */}
      {subTab === 'live_submissions' && (
        <section className="bg-white border border-[#DAE5E0] rounded-2xl overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-[#EBF1EE] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h2 className="font-serif text-xl font-semibold text-[#0D221D]">
                  Nhật ký nộp bài trực tiếp (Real-time Stream)
                </h2>
              </div>
              <p className="text-xs text-[#597169] mt-0.5">
                Hiển thị thời gian thực điểm số, đề thi và thời điểm nộp bài của học sinh.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[#597169] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={liveSearchQuery}
                  onChange={(e) => setLiveSearchQuery(e.target.value)}
                  placeholder="Tìm học sinh, mã HS, tên đề..."
                  className="pl-9 pr-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-semibold text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] w-60"
                />
              </div>

              <select
                value={liveClassFilter}
                onChange={(e) => setLiveClassFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-semibold text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
              >
                <option value="all">Tất cả lớp ({classes.length})</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {sortedLiveSubmissions.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#597169]">
              Chưa có học sinh nào nộp bài. Dữ liệu sẽ tự động cập nhật ngay khi học sinh nộp bài.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EBF1EE] bg-[#F8FAF9] text-xs font-semibold text-[#4A615A]">
                    <th className="py-3 px-4 whitespace-nowrap">Thời điểm nộp</th>
                    <th className="py-3 px-4 min-w-[200px]">Học sinh</th>
                    <th className="py-3 px-4 whitespace-nowrap">Lớp</th>
                    <th className="py-3 px-4 min-w-[240px]">Đề kiểm tra</th>
                    <th className="py-3 px-4 whitespace-nowrap text-center">Điểm số (/10)</th>
                    <th className="py-3 px-4 whitespace-nowrap text-center">Trạng thái</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F0] text-sm">
                  {sortedLiveSubmissions.map((sub) => {
                    const ex = exams.find((e) => e.id === sub.examId);
                    const s10 = getSubmissionScore10(sub);
                    const avatarStyle = avatarClassForName(sub.studentName);
                    const initials = getInitials(sub.studentName);

                    return (
                      <tr
                        key={sub.id}
                        className="hover:bg-[#EFF7F3]/70 transition-colors"
                      >
                        <td className="py-3.5 px-4 text-xs font-mono font-medium text-[#0F4C3F] whitespace-nowrap">
                          {formatFullDateTime(sub.submittedAt)}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#0D221D]">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 ${avatarStyle}`}>
                              {initials}
                            </div>
                            <div>
                              <div className="font-semibold">{sub.studentName}</div>
                              <div className="text-xs text-[#597169] font-mono">
                                {sub.studentCode || 'Chưa có mã'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-[#3A524A] whitespace-nowrap">
                          {sub.className || 'Chưa rõ'}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#0D221D]">
                          <div className="truncate max-w-[280px]" title={ex?.title || sub.examId}>
                            {ex?.title || `Đề thi (${sub.examId.slice(0, 8)})`}
                          </div>
                          <div className="text-[11px] text-[#597169] font-mono">
                            Mã đề: {(ex as any)?.code || sub.examId.slice(0, 6)} {sub.durationSeconds ? `• ${Math.round(sub.durationSeconds / 60)} phút` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {isOfflineNoScoreSubmission(sub) ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-[#0F4C3F] border border-[#BFD6CC]">
                              Ngoài HT (chưa nhập điểm)
                            </span>
                          ) : (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${
                              s10 >= 8
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : s10 >= 5
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}>
                              {formatScore(s10)} / 10
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {isOfflineCheckedSubmission(sub) ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#0F4C3F] border border-[#BFD6CC] text-xs font-semibold">
                              GV tích đã làm
                            </span>
                          ) : sub.status === 'pending_essay' ? (
                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                              Chờ AI chấm
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                              Đã hoàn tất
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              isOfflineCheckedSubmission(sub)
                                ? openOfflineEditModal(sub, ex?.title || sub.examTitle)
                                : onOpenSubmission(sub.id)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#0F4C3F] bg-[#EFF7F3] hover:bg-[#DCECE4] text-xs font-semibold text-[#0F4C3F] cursor-pointer transition-colors"
                          >
                            <span>{isOfflineCheckedSubmission(sub) ? 'Sửa / Bỏ tích' : 'Chi tiết'}</span>
                            {isOfflineCheckedSubmission(sub) ? (
                              <Edit3 className="w-3.5 h-3.5" />
                            ) : (
                              <ExternalLink className="w-3.5 h-3.5" />
                            )}
                          </button>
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

      {subTab === 'submissions_stats' && (
        <section className="bg-white border border-[#DAE5E0] rounded-2xl overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-[#EBF1EE] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0D221D]">
                Thống kê đã nộp
              </h2>
              <p className="text-xs text-[#597169] mt-0.5">
                Bấm vào bất kỳ hàng đề nào để mở Insight chi tiết câu sai &amp; danh sách học sinh chưa nộp
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-medium text-[#4A615A]">Lớp:</label>
              <select
                value={statsClassFilter}
                onChange={(e) => setStatsClassFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-semibold text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
              >
                <option value="all">Tất cả lớp ({classes.length})</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({canonicalStudentsByClass[c.id]?.length ?? c.studentCount} HS)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {examStatsRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#597169]">
              Chưa có đề kiểm tra nào để thống kê.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EBF1EE] bg-[#F8FAF9] text-xs font-semibold text-[#4A615A]">
                    <th className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSortDateDesc((v) => !v)}
                        className="inline-flex items-center gap-1 hover:text-[#0D221D] cursor-pointer"
                      >
                        <span>Ngày tạo</span>
                        {sortDateDesc ? (
                          <ArrowDown className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUp className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </th>
                    <th className="py-3 px-4 min-w-[230px]">Tiêu đề</th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      Được giao cho học viên
                    </th>
                    <th className="py-3 px-4 min-w-[180px]">Thiếu bài nộp</th>
                    <th className="py-3 px-4 min-w-[175px]">
                      Chờ AI chấm
                    </th>
                    <th className="py-3 px-4 min-w-[155px]">
                      Đã trả kết quả
                    </th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      Điểm TB
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F0] text-sm">
                  {visibleExamStatsRows.map((row) => {
                    const denom = Math.max(1, row.assignedCount);
                    const missingPct = Math.round((row.missingCount / denom) * 100);
                    const pendingPct = Math.round((row.pendingCount / denom) * 100);
                    const returnedPct = Math.round((row.returnedCount / denom) * 100);

                    return (
                      <tr
                        key={row.exam.id}
                        onClick={() => openExamInsight(row.exam.id)}
                        className="hover:bg-[#EFF7F3]/70 transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-4 text-xs text-[#4A615A] whitespace-nowrap tabular-nums">
                          {row.dateLabel}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#0D221D] group-hover:text-[#0F4C3F]">
                          <div className="flex items-center gap-2">
                            <span className="truncate max-w-[300px]" title={row.exam.title}>
                              {row.exam.title}
                            </span>
                            {!row.exam.isPublished && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600">
                                Nháp
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#0D221D] font-medium tabular-nums">
                          {row.assignedCount}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <span className="w-7 text-xs font-semibold text-[#0D221D] tabular-nums">
                              {row.missingCount}
                            </span>
                            <div className="flex-1 h-3 bg-[#F1F5F3] rounded-xs overflow-hidden max-w-[140px]">
                              {row.missingCount > 0 && (
                                <div
                                  className="h-full bg-[#C95B49] transition-all duration-300"
                                  style={{ width: `${Math.max(4, missingPct)}%` }}
                                />
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 text-xs font-semibold text-[#0D221D] tabular-nums">
                              {row.pendingCount}
                            </span>
                            <div className="flex-1 h-3 bg-[#F1F5F3] rounded-xs overflow-hidden max-w-[90px]">
                              {row.pendingCount > 0 && (
                                <div
                                  className="h-full bg-[#D9B44A] transition-all duration-300"
                                  style={{ width: `${Math.max(5, pendingPct)}%` }}
                                />
                              )}
                            </div>
                            {row.pendingCount > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenExam(row.exam.id);
                                }}
                                title="Mở đề thi để bấm AI chấm hàng loạt"
                                className="px-2 py-0.5 rounded-md bg-[#FDF8EB] border border-[#EAD8A6] text-[10px] font-semibold text-[#8A630D] hover:bg-[#FAF1D6] whitespace-nowrap cursor-pointer"
                              >
                                Chấm AI
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <span className="w-7 text-xs font-semibold text-[#0D221D] tabular-nums">
                              {row.returnedCount}
                            </span>
                            <div className="flex-1 h-3 bg-[#F1F5F3] rounded-xs overflow-hidden max-w-[110px]">
                              {row.returnedCount > 0 && (
                                <div
                                  className="h-full bg-[#0F766E] transition-all duration-300"
                                  style={{ width: `${Math.max(5, returnedPct)}%` }}
                                />
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs font-bold tabular-nums text-[#0F4C3F]">
                          {row.avg10 !== null ? formatScore(row.avg10) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {examStatsRows.length > 10 && (
            <div className="px-5 py-3 border-t border-[#EBF1EE] bg-[#FAFCFB]">
              <button
                type="button"
                onClick={() => setShowAllRows((v) => !v)}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
              >
                {showAllRows
                  ? 'Thu gọn danh sách'
                  : `Hiện thêm (${examStatsRows.length - 10} đề nữa)`}
              </button>
            </div>
          )}
        </section>
      )}

      {subTab === 'submissions_stats' && cohortWeakSummary.weakTopics.length > 0 && (
        <section className="bg-white border border-[#DAE5E0] rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#0D221D]">
                Những kiến thức học sinh còn yếu (toàn hệ thống)
              </h2>
              <p className="text-xs text-[#597169] mt-0.5">
                Phân tích tự động từ {submissions.length} bài làm để gợi ý chuyên đề cần ôn tập chung.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportSubmissionStatsExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Xuất báo cáo Excel</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {cohortWeakSummary.weakTopics.slice(0, 6).map((wt) => {
              const barColor =
                wt.avgEarnedPct >= 75
                  ? 'bg-[#0F6D4F]'
                  : wt.avgEarnedPct >= 50
                    ? 'bg-[#C89B2B]'
                    : 'bg-[#DC2626]';
              return (
                <div
                  key={wt.topic}
                  className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#E2EAE6] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0D221D] truncate" title={wt.topic}>
                      {wt.topic}
                    </span>
                    <span className="font-mono font-bold text-[#0F4C3F] tabular-nums shrink-0">
                      {wt.avgEarnedPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E6EEEA] overflow-hidden">
                    <div
                      style={{ width: `${wt.avgEarnedPct}%` }}
                      className={`h-full rounded-full ${barColor}`}
                    />
                  </div>
                  <div className="text-[11px] text-[#597169] tabular-nums">
                    {wt.wrongOrPartialCount}/{wt.attemptSamples} lượt chưa đạt tối đa
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: ĐIỂM THEO TỪNG CỘT / GRADEBOOK MATRIX (Inspired by Screenshot 2) */}
      {/* ===================================================================== */}
      {subTab === 'gradebook_matrix' && (
        <section className="space-y-4">
          {/* Toolbar */}
          <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#4A615A]">Lớp:</span>
              {classes.map((cls) => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setSelectedClassId(cls.id)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    activeClass?.id === cls.id
                      ? 'bg-[#0F4C3F] border-[#0F4C3F] text-white'
                      : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#3A524A] hover:bg-[#EFF7F3]'
                  }`}
                >
                  {cls.name}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#F2F6F4] border border-[#DAE5E0] gap-1 text-xs">
              {(
                [
                  { id: 'score_and_status', label: 'Điểm & Trạng thái' },
                  { id: 'score_only', label: 'Chỉ điểm số' },
                  { id: 'status_only', label: 'Đã nộp / Chưa nộp' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setMatrixDisplayMode(mode.id)}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    matrixDisplayMode === mode.id
                      ? 'bg-white text-[#0F4C3F] shadow-2xs'
                      : 'text-[#597169]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Longitudinal Cohort Filters */}
          {mergeSuccessNotice && (
            <div className="p-3.5 rounded-2xl bg-[#EFF7F3] border border-[#C5DDD3] text-xs text-[#0F4C3F] flex items-center justify-between gap-3">
              <span>{mergeSuccessNotice}</span>
              <button
                type="button"
                onClick={() => setMergeSuccessNotice(null)}
                className="font-semibold hover:underline shrink-0 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}

          {activeClass && (
            <div className="bg-white border border-[#DAE5E0] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-[#3A524A] mr-1">
                  Lọc theo tiến bộ:
                </span>
                {(
                  [
                    {
                      id: 'all' as const,
                      label: `Tất cả (${cohortTrendCounts.all})`,
                      activeCls: 'bg-[#0F4C3F] text-white border-[#0F4C3F]',
                      idleCls: 'bg-[#F8FAF9] text-[#3A524A] border-[#CEDCD6] hover:bg-[#EFF7F3]',
                    },
                    {
                      id: 'declining' as const,
                      label: `Đang tụt phong độ (${cohortTrendCounts.declining})`,
                      activeCls: 'bg-[#B91C1C] text-white border-[#B91C1C]',
                      idleCls:
                        cohortTrendCounts.declining > 0
                          ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] hover:bg-rose-100/70'
                          : 'bg-[#F8FAF9] text-[#698078] border-[#E2EAE6]',
                    },
                    {
                      id: 'regressed' as const,
                      label: `Tái sai kiến thức cũ (${cohortTrendCounts.regressed})`,
                      activeCls: 'bg-[#C2410C] text-white border-[#C2410C]',
                      idleCls:
                        cohortTrendCounts.regressed > 0
                          ? 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74] hover:bg-orange-100/70'
                          : 'bg-[#F8FAF9] text-[#698078] border-[#E2EAE6]',
                    },
                    {
                      id: 'chronic' as const,
                      label: `Lỗi cố hữu ≥ 2 lần (${cohortTrendCounts.chronic})`,
                      activeCls: 'bg-[#7F1D1D] text-white border-[#7F1D1D]',
                      idleCls:
                        cohortTrendCounts.chronic > 0
                          ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A] hover:bg-amber-100/70'
                          : 'bg-[#F8FAF9] text-[#698078] border-[#E2EAE6]',
                    },
                    {
                      id: 'improving' as const,
                      label: `Đang tiến bộ (${cohortTrendCounts.improving})`,
                      activeCls: 'bg-[#0F6D4F] text-white border-[#0F6D4F]',
                      idleCls: 'bg-[#EFF7F3] text-[#0F6D4F] border-[#C5DDD3] hover:bg-[#DCECE4]',
                    },
                  ]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCohortTrendFilter(item.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                      cohortTrendFilter === item.id ? item.activeCls : item.idleCls
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {cohortTrendFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setCohortTrendFilter('all')}
                  className="text-xs font-semibold text-[#0F4C3F] hover:underline cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
          )}

          {/* Sticky-Left Gradebook Matrix Table */}
          {!activeClass ? (
            <div className="bg-white border border-[#DAE5E0] rounded-2xl p-10 text-center text-sm text-[#597169]">
              Chưa có lớp học nào. Hãy tạo lớp học trước để xem sổ điểm theo cột.
            </div>
          ) : (
            <div className="bg-white border border-[#DAE5E0] rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2EAE6] bg-[#FAFCFB]">
                      {/* Sticky Left Search Cell */}
                      <th className="sticky left-0 z-20 bg-[#FAFCFB] min-w-[260px] w-[260px] p-3 border-r border-[#E2EAE6] align-bottom">
                        <div className="relative">
                          <input
                            type="text"
                            value={studentSearch}
                            onChange={(e) => setStudentSearch(e.target.value)}
                            placeholder="Tìm kiếm người học"
                            className="w-full pl-3 pr-8 py-2 rounded-lg border border-[#CEDCD6] bg-white text-xs text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                          />
                          <Search className="w-3.5 h-3.5 text-[#597169] absolute right-2.5 top-1/2 -translate-y-1/2" />
                        </div>
                      </th>

                      {/* Overall Avg Column */}
                      <th className="min-w-[100px] p-3 border-r border-[#E2EAE6] bg-[#EEF0FA]/70 text-center align-top">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-900">
                          Điểm TB
                        </div>
                        <div className="text-[11px] text-indigo-700 mt-1">
                          Tất cả cột
                        </div>
                      </th>

                      <th className="min-w-[175px] p-3 border-r border-[#E2EAE6] bg-[#FDF8EB]/80 text-left align-top">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A630D]">
                          Xu hướng &amp; Cảnh báo
                        </div>
                        <div className="text-[10px] text-[#597169] mt-1">
                          Theo chuỗi thời gian
                        </div>
                      </th>

                      <th className="min-w-[105px] p-3 border-r border-[#E2EAE6] bg-[#FFFBEB]/80 text-center align-top">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#92400E]">
                          XP Tuần
                        </div>
                        <div className="text-[10px] text-[#B45309] mt-1 tabular-nums">
                          KPI {activeClassKpiSummary.weeklyTarget} XP
                        </div>
                      </th>

                      <th className="min-w-[125px] p-3 border-r border-[#E2EAE6] bg-[#FAFCFB] text-center align-top">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C3F]">
                          KPI &amp; Streak
                        </div>
                        <div className="text-[10px] text-[#597169] mt-1">
                          {activeClassKpiSummary.achievedCount}/{activeClassKpiSummary.totalCount} đạt
                        </div>
                      </th>

                      <th className="min-w-[95px] p-3 border-r border-[#E2EAE6] bg-[#EFF7F3]/70 text-center align-top">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C3F]">
                          Chuyên cần
                        </div>
                        <div className="text-[10px] text-[#0F6D4F] mt-1 tabular-nums">
                          +{activeClassKpiSummary.bonusScore}đ
                        </div>
                      </th>

                      {/* One Column Per Exam */}
                      {classExams.map((ex) => (
                        <th
                          key={ex.id}
                          className="min-w-[175px] max-w-[210px] p-3 border-r border-[#EEF3F0] align-top hover:bg-[#EFF7F3]/60 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => openExamInsight(ex.id)}
                            className="text-left w-full group cursor-pointer space-y-1.5"
                            title="Bấm để xem Insight riêng của đề này"
                          >
                            <div className="text-xs font-bold text-[#0D221D] group-hover:text-[#0F4C3F] line-clamp-2 leading-snug">
                              {ex.title}
                            </div>
                            <div className="text-[11px] font-normal text-[#597169]">
                              {formatShortViDate(ex.createdAt || ex.updatedAt)}
                            </div>
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#EEF3F0] text-xs">
                    {/* Summary Row: Lớp trung bình */}
                    <tr className="bg-[#F8FAF9] font-semibold text-[#0D221D] border-b border-[#DCE5E0]">
                      <td className="sticky left-0 z-10 bg-[#F8FAF9] p-3.5 border-r border-[#E2EAE6]">
                        <div className="flex items-center gap-2.5">
                          <Users className="w-4 h-4 text-[#4A615A] shrink-0" />
                          <span>Lớp trung bình</span>
                        </div>
                      </td>
                      <td className="p-3.5 border-r border-[#E2EAE6] bg-[#E8EAF8]/80 text-center font-mono text-sm font-bold text-indigo-950 tabular-nums">
                        {matrixData.classOverallAvg10 !== null
                          ? formatScore(matrixData.classOverallAvg10)
                          : '—'}
                      </td>
                      <td className="p-3.5 border-r border-[#E2EAE6] bg-[#FDF8EB]/50 text-[11px] text-[#597169] tabular-nums">
                        {cohortTrendCounts.declining > 0 || cohortTrendCounts.regressed > 0
                          ? `${cohortTrendCounts.declining} tụt · ${cohortTrendCounts.regressed} tái sai`
                          : 'Theo dõi chuỗi bài'}
                      </td>
                      <td className="p-3.5 border-r border-[#E2EAE6] bg-[#FEF3C7]/45 text-center font-mono text-xs font-bold text-[#92400E] tabular-nums">
                        {activeClassKpiSummary.avgWeeklyXp} XP
                      </td>
                      <td className="p-3.5 border-r border-[#E2EAE6] text-center text-[11px] font-semibold text-[#0F4C3F] tabular-nums">
                        {activeClassKpiSummary.achievedCount}/{activeClassKpiSummary.totalCount} đạt KPI
                      </td>
                      <td className="p-3.5 border-r border-[#E2EAE6] bg-[#EFF7F3]/45 text-center font-mono text-xs font-bold text-[#0F6D4F] tabular-nums">
                        +{activeClassKpiSummary.bonusScore}đ
                      </td>
                      {classExams.map((ex) => {
                        const avgVal = matrixData.classExamAvg[ex.id];
                        return (
                          <td
                            key={ex.id}
                            className="p-3.5 border-r border-[#EEF3F0] text-center font-mono font-bold text-[#0F4C3F] tabular-nums"
                          >
                            {avgVal !== null && avgVal !== undefined
                              ? formatScore(avgVal)
                              : '—'}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Student Rows */}
                    {filteredMatrixRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6 + classExams.length}
                          className="p-8 text-center text-sm text-[#597169]"
                        >
                          Không tìm thấy học sinh phù hợp bộ lọc hiện tại.
                        </td>
                      </tr>
                    ) : (
                      filteredMatrixRows.map((row) => {
                        const isSelected = selectedStudentId === row.student.id;
                        return (
                          <tr
                            key={row.student.id}
                            onClick={() => setSelectedStudentId(row.student.id)}
                            className={`transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#E5E7FA]/65'
                                : 'hover:bg-[#F5F8F6]'
                            }`}
                          >
                            {/* Sticky Student Name + Avatar */}
                            <td
                              className={`sticky left-0 z-10 p-3 border-r border-[#E2EAE6] ${
                                isSelected ? 'bg-[#EAEBF9]' : 'bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`w-8 h-8 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 ${avatarClassForName(
                                      row.student.fullName
                                    )}`}
                                  >
                                    {getInitials(row.student.fullName)}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="font-medium text-[#0D221D] truncate max-w-[160px]">
                                      {row.student.fullName}
                                    </div>
                                    {row.student.studentCode && (
                                      <div className="text-[10px] font-mono text-[#597169]">
                                        {row.student.studentCode}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setMergeSingleError(null);
                                      setMergeModalSource({
                                        studentId: row.student.id,
                                        fullName: row.student.fullName,
                                        studentCode: row.student.studentCode,
                                        email: row.student.email,
                                        submissionCount: row.allSubmissions.length,
                                        submissionIds: row.allSubmissions.map((s) => s.id),
                                      });
                                    }}
                                    title="Gộp vào học sinh có sẵn trong lớp"
                                    className="px-2 py-1 rounded-md border border-[#CEDCD6] bg-white text-[#0F4C3F] hover:bg-[#EFF7F3] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <GitMerge className="w-3 h-3 text-[#8A630D]" />
                                    <span>Gộp</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openStudentInsight(row.student.id);
                                    }}
                                    title="Mở Insight phân tích riêng học sinh này"
                                    className="px-2 py-1 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <MoreHorizontal className="w-3 h-3" />
                                    <span>Insight</span>
                                  </button>
                                </div>
                              </div>
                            </td>

                            {/* Overall Student Average */}
                            <td
                              className={`p-3 border-r border-[#E2EAE6] text-center font-mono text-sm font-bold tabular-nums ${
                                isSelected ? 'bg-[#D9DCF7]' : 'bg-[#F0F2FC]'
                              }`}
                            >
                              {row.overallAvg10 !== null ? (
                                <span
                                  className={
                                    row.overallAvg10 >= 8
                                      ? 'text-emerald-800'
                                      : row.overallAvg10 >= 6.5
                                        ? 'text-sky-800'
                                        : row.overallAvg10 >= 5
                                          ? 'text-amber-800'
                                          : 'text-rose-700'
                                  }
                                >
                                  {formatScore(row.overallAvg10)}
                                </span>
                              ) : (
                                <span className="text-slate-400 font-normal">—</span>
                              )}
                            </td>

                            {/* Longitudinal Trend & Regression Alert Column */}
                            <td className="p-3 border-r border-[#E2EAE6] bg-[#FDF8EB]/25 align-top">
                              {(() => {
                                const la = longitudinalByStudentId.get(row.student.id);
                                if (!la) return <span className="text-slate-400">—</span>;
                                const trendColor =
                                  la.trendStatus === 'improving'
                                    ? 'text-[#0F6D4F]'
                                    : la.trendStatus === 'declining'
                                      ? 'text-[#B91C1C]'
                                      : la.trendStatus === 'stagnant'
                                        ? 'text-[#9A3412]'
                                        : la.trendStatus === 'stable'
                                          ? 'text-sky-800'
                                          : 'text-[#698078]';
                                return (
                                  <div className="space-y-1 text-[11px]">
                                    <div className={`font-bold ${trendColor} tabular-nums`}>
                                      {la.trendLabel}
                                      {la.deltaLatestVsPrior !== null && (
                                        <span className="font-mono ml-1">
                                          ({la.deltaLatestVsPrior >= 0 ? '+' : ''}
                                          {la.deltaLatestVsPrior.toFixed(1)}đ)
                                        </span>
                                      )}
                                    </div>
                                    {la.regressedSkills.length > 0 && (
                                      <div
                                        className="text-[10.5px] font-semibold text-[#C2410C] leading-snug"
                                        title={la.regressedSkills
                                          .map((r) => `${r.skillTag}: ${r.previousExamTitle} -> ${r.latestExamTitle}`)
                                          .join('\n')}
                                      >
                                        Tái sai: {la.regressedSkills[0].skillTag}
                                        {la.regressedSkills.length > 1
                                          ? ` (+${la.regressedSkills.length - 1})`
                                          : ''}
                                      </div>
                                    )}
                                    {la.recurringMistakes.length > 0 && (
                                      <div className="text-[10px] text-[#7F1D1D]">
                                        {la.recurringMistakes.length} lỗi cố hữu ≥ 2 lần
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>

                            {(() => {
                              const kpi = activeClassKpiByStudentId.get(row.student.id);
                              const wXp = kpi?.weeklyXp ?? 0;
                              const tone =
                                kpi?.kpiStatus === 'exceeded'
                                  ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                                  : kpi?.kpiStatus === 'achieved'
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                    : kpi?.kpiStatus === 'close'
                                      ? 'bg-amber-50 border-amber-200 text-[#9A3412]'
                                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]';
                              return (
                                <>
                                  <td className="p-3 border-r border-[#E2EAE6] bg-[#FFFBEB]/40 text-center font-mono font-bold text-[#92400E] tabular-nums whitespace-nowrap">
                                    {wXp.toLocaleString('vi-VN')} XP
                                  </td>
                                  <td className="p-3 border-r border-[#E2EAE6] text-center whitespace-nowrap">
                                    <div className="inline-flex flex-col items-center gap-0.5">
                                      <span
                                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tone}`}
                                      >
                                        {kpi?.kpiStatusLabel ?? 'Chưa đạt'}
                                      </span>
                                      {kpi?.needsMakeup && (
                                        <span className="text-[9px] font-bold text-[#B91C1C]">
                                          Cần làm bài bù
                                        </span>
                                      )}
                                      <span className="text-[10px] text-[#597169] tabular-nums">
                                        {kpi?.effectiveStreakCount ?? 0} ngày streak
                                      </span>
                                    </div>
                                  </td>
                                  <td className="p-3 border-r border-[#E2EAE6] bg-[#EFF7F3]/40 text-center font-mono font-bold tabular-nums whitespace-nowrap">
                                    {kpi?.attendanceAchieved ? (
                                      <span className="text-emerald-700">
                                        +{kpi.convertedAttendanceScore}đ
                                      </span>
                                    ) : (
                                      <span className="text-slate-400 font-normal">0đ</span>
                                    )}
                                  </td>
                                </>
                              );
                            })()}

                            {/* Score / Status per Exam Column */}
                            {classExams.map((ex) => {
                              const cell = row.cellsByExamId[ex.id];
                              const sub = cell?.submission;
                              const checkKey = `${ex.id}::${row.student.id}`;
                              const isChecking = checkingOfflineKey === checkKey;
                              const isOffline = isOfflineCheckedSubmission(sub);
                              const isOfflineNoScore = isOfflineNoScoreSubmission(sub);

                              return (
                                <td
                                  key={ex.id}
                                  className="p-2.5 border-r border-[#EEF3F0] text-center"
                                >
                                  {!sub ? (
                                    <button
                                      type="button"
                                      disabled={isChecking || !activeClass}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (activeClass) {
                                          void handleQuickCheckOffline({
                                            exam: ex,
                                            student: row.student,
                                            classroom: activeClass,
                                          });
                                        }
                                      }}
                                      title="Bấm để tích học sinh đã làm bài ngoài hệ thống"
                                      className="group inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-transparent hover:border-[#BFD6CC] hover:bg-[#EFF7F3] text-[11px] text-slate-400 hover:text-[#0F4C3F] font-medium transition-colors cursor-pointer disabled:opacity-60"
                                    >
                                      {isChecking ? (
                                        <>
                                          <Loader2 className="w-3 h-3 animate-spin text-[#0F4C3F]" />
                                          <span className="text-[#0F4C3F]">Đang lưu...</span>
                                        </>
                                      ) : matrixDisplayMode === 'score_only' ? (
                                        <>
                                          <span className="group-hover:hidden">—</span>
                                          <span className="hidden group-hover:inline-flex items-center gap-1 text-[10px] font-semibold">
                                            <Check className="w-3 h-3" />
                                            Tích
                                          </span>
                                        </>
                                      ) : (
                                        <>
                                          <span className="w-3.5 h-3.5 rounded border border-slate-300 group-hover:border-[#0F4C3F] inline-flex items-center justify-center bg-white">
                                            <Check className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-[#0F4C3F]" />
                                          </span>
                                          <span className="group-hover:hidden">Chưa nộp</span>
                                          <span className="hidden group-hover:inline font-semibold">
                                            Tích đã làm
                                          </span>
                                        </>
                                      )}
                                    </button>
                                  ) : isOffline ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openOfflineEditModal(sub, ex.title);
                                      }}
                                      title={
                                        getOfflineCheckNote(sub) ||
                                        'GV tích đã làm ngoài hệ thống — bấm để nhập điểm, ghi chú hoặc bỏ tích'
                                      }
                                      className="inline-flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-lg bg-[#EFF7F3] border border-[#CFE2D9] hover:bg-[#E1F0E9] transition-colors cursor-pointer"
                                    >
                                      {isOfflineNoScore ? (
                                        <>
                                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F4C3F]">
                                            <Check className="w-3 h-3" />
                                            <span>Đã làm</span>
                                          </span>
                                          {matrixDisplayMode !== 'score_only' && (
                                            <span className="text-[9.5px] font-medium text-[#4A615A]">
                                              Ngoài HT
                                            </span>
                                          )}
                                        </>
                                      ) : (
                                        <>
                                          {matrixDisplayMode !== 'status_only' && (
                                            <span
                                              className={`font-mono text-sm font-bold tabular-nums ${
                                                (cell.score10 || 0) >= 8
                                                  ? 'text-emerald-700'
                                                  : (cell.score10 || 0) >= 6.5
                                                    ? 'text-sky-700'
                                                    : (cell.score10 || 0) >= 5
                                                      ? 'text-amber-700'
                                                      : 'text-rose-700'
                                              }`}
                                            >
                                              {cell.score10 !== null ? formatScore(cell.score10) : '—'}
                                            </span>
                                          )}
                                          {matrixDisplayMode !== 'score_only' && (
                                            <span className="inline-flex items-center gap-0.5 text-[9.5px] font-semibold text-[#0F4C3F]">
                                              <Check className="w-2.5 h-2.5" />
                                              <span>Ngoài HT</span>
                                            </span>
                                          )}
                                        </>
                                      )}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenSubmission(sub.id);
                                      }}
                                      title="Bấm để xem chi tiết bài làm"
                                      className="inline-flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-lg hover:bg-white/90 transition-colors cursor-pointer"
                                    >
                                      {matrixDisplayMode !== 'status_only' && (
                                        <span
                                          className={`font-mono text-sm font-bold tabular-nums ${
                                            sub.status === 'pending_essay'
                                              ? 'text-amber-700'
                                              : (cell.score10 || 0) >= 8
                                                ? 'text-emerald-700'
                                                : (cell.score10 || 0) >= 6.5
                                                  ? 'text-sky-700'
                                                  : (cell.score10 || 0) >= 5
                                                    ? 'text-amber-700'
                                                    : 'text-rose-700'
                                          }`}
                                        >
                                          {cell.score10 !== null
                                            ? formatScore(cell.score10)
                                            : '—'}
                                        </span>
                                      )}
                                      {matrixDisplayMode !== 'score_only' && (
                                        <span
                                          className={`text-[10px] font-medium ${
                                            sub.status === 'pending_essay'
                                              ? 'text-amber-700'
                                              : 'text-[#4A615A]'
                                          }`}
                                        >
                                          {sub.status === 'pending_essay'
                                            ? 'Chờ AI chấm'
                                            : 'Đã nộp bài'}
                                        </span>
                                      )}
                                    </button>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Quick Inline Preview Bar when a Student Row is clicked */}
          {selectedStudentRow && (
            <div className="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-full border text-xs font-bold flex items-center justify-center shrink-0 ${avatarClassForName(
                    selectedStudentRow.student.fullName
                  )}`}
                >
                  {getInitials(selectedStudentRow.student.fullName)}
                </span>
                <div className="min-w-0">
                  <div className="font-serif text-base font-semibold text-[#0D221D]">
                    {selectedStudentRow.student.fullName}
                  </div>
                  <div className="text-xs text-[#4A615A] tabular-nums">
                    Đã nộp{' '}
                    <strong>
                      {selectedStudentRow.submittedExamCount}/{classExams.length}
                    </strong>{' '}
                    cột đề · Điểm trung bình:{' '}
                    <strong className="text-[#0F4C3F]">
                      {selectedStudentRow.overallAvg10 !== null
                        ? `${formatScore(selectedStudentRow.overallAvg10)}/10`
                        : 'Chưa có điểm'}
                    </strong>
                    {(() => {
                      const la = longitudinalByStudentId.get(selectedStudentRow.student.id);
                      if (!la) return null;
                      return (
                        <>
                          {' '}
                          · Xu hướng: <strong>{la.trendLabel}</strong>
                          {la.regressedSkills.length > 0 && (
                            <span className="text-[#C2410C] font-semibold">
                              {' '}
                              · Cảnh báo tái sai: {la.regressedSkills.map((r) => r.skillTag).join(', ')}
                            </span>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openStudentInsight(selectedStudentRow.student.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5C665]" />
                <span>Mở biểu đồ tiến bộ &amp; Insight em này</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: INSIGHT PHÂN TÍCH RIÊNG (Student Deep-Dive & Exam Deep-Dive)   */}
      {/* ===================================================================== */}
      {subTab === 'insights' && (
        <section className="space-y-5">
          {/* Insight Mode Switcher + Target Picker */}
          <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
            <div className="inline-flex p-1 rounded-xl bg-[#F2F6F4] border border-[#DAE5E0] gap-1 self-start">
              <button
                type="button"
                onClick={() => setInsightMode('student')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  insightMode === 'student'
                    ? 'bg-[#0F4C3F] text-white shadow-2xs'
                    : 'text-[#3A524A]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Insight từng Học sinh</span>
              </button>
              <button
                type="button"
                onClick={() => setInsightMode('exam')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  insightMode === 'exam'
                    ? 'bg-[#0F4C3F] text-white shadow-2xs'
                    : 'text-[#3A524A]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Insight từng Đề / Cột bài tập</span>
              </button>
            </div>

            {insightMode === 'student' ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  aria-label="Chọn lớp"
                  className="px-3 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-xs font-semibold text-[#0D221D]"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      Lớp {cls.name}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedStudentRow?.student.id || ''}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  aria-label="Chọn học sinh"
                  className="px-3 py-2 rounded-xl border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0D221D] min-w-[210px]"
                >
                  {matrixData.rows.map((r) => (
                    <option key={r.student.id} value={r.student.id}>
                      {r.student.fullName}
                      {r.student.studentCode ? ` (${r.student.studentCode})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <select
                value={insightExamId}
                onChange={(e) => setInsightExamId(e.target.value)}
                aria-label="Chọn đề kiểm tra"
                className="px-3 py-2 rounded-xl border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0D221D] min-w-[260px]"
              >
                {sortedExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* A. INDIVIDUAL STUDENT INSIGHT */}
          {insightMode === 'student' &&
            selectedStudentRow &&
            studentInsightDetail && (
              <div className="space-y-5">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 space-y-1">
                    <div className="text-xs text-[#597169] font-medium">
                      Điểm trung bình tích luỹ
                    </div>
                    <div className="font-serif text-3xl font-semibold text-[#0F4C3F] tabular-nums">
                      {selectedStudentRow.overallAvg10 !== null
                        ? `${formatScore(selectedStudentRow.overallAvg10)}/10`
                        : '—'}
                    </div>
                    <div className="text-[11px] text-[#4A615A] tabular-nums">
                      Trung bình lớp:{' '}
                      <strong>
                        {matrixData.classOverallAvg10 !== null
                          ? `${formatScore(matrixData.classOverallAvg10)}`
                          : '—'}
                      </strong>
                      {studentInsightDetail.rankPos &&
                        ` · Hạng #${studentInsightDetail.rankPos}/${studentInsightDetail.rankedTotal}`}
                    </div>
                  </div>

                  <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 space-y-1">
                    <div className="text-xs text-[#597169] font-medium">
                      Chuyên cần nộp bài
                    </div>
                    <div className="font-serif text-3xl font-semibold text-[#0D221D] tabular-nums">
                      {selectedStudentRow.submittedExamCount}/{classExams.length}
                    </div>
                    <div className="text-[11px] text-[#4A615A]">
                      {selectedStudentRow.missingExamCount === 0 ? (
                        <span className="text-emerald-700 font-semibold">
                          Đủ 100% bài tập được giao
                        </span>
                      ) : (
                        <span className="text-rose-700 font-semibold">
                          Còn thiếu {selectedStudentRow.missingExamCount} bài chưa nộp
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-white border border-[#DAE5E0] rounded-2xl p-4 space-y-1">
                    <div className="text-xs text-[#597169] font-medium">
                      Thái độ &amp; Tốc độ làm bài
                    </div>
                    <div className="font-serif text-2xl font-semibold text-[#0D221D] tabular-nums">
                      {studentInsightDetail.avgTime > 0
                        ? formatDurationMMSS(studentInsightDetail.avgTime)
                        : '—'}
                    </div>
                    <div className="text-[11px] text-[#4A615A]">
                      Nghiêm túc: <strong>{studentInsightDetail.effortSummary.seriousCount}</strong> · Đối phó:{' '}
                      <strong className={studentInsightDetail.effortSummary.perfunctoryCount > 0 ? 'text-rose-700' : ''}>
                        {studentInsightDetail.effortSummary.perfunctoryCount}
                      </strong>{' '}
                      · Thoát màn hình: <strong>{studentInsightDetail.totalViolations}</strong>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-[#EFF7F3] to-[#FDF8EB] border border-[#C5DDD3] rounded-2xl p-4 space-y-1">
                    <div className="text-xs text-[#0F4C3F] font-bold flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5 text-[#C89B2B]" />
                      <span>Điểm mạnh / Điểm cần bồi dưỡng</span>
                    </div>
                    <div className="text-xs text-[#0D221D] pt-1 space-y-1">
                      <div>
                        Mạnh nhất:{' '}
                        <strong>
                          {studentInsightDetail.strongestType
                            ? `${studentInsightDetail.strongestType.label} (${studentInsightDetail.strongestType.pct}%)`
                            : 'Chưa đủ dữ liệu'}
                        </strong>
                      </div>
                      <div>
                        Cần cải thiện:{' '}
                        <strong className="text-rose-800">
                          {studentInsightDetail.weakestType
                            ? `${studentInsightDetail.weakestType.label} (${studentInsightDetail.weakestType.pct}%)`
                            : 'Chưa đủ dữ liệu'}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Longitudinal Progress Chart, Regression Alerts, Chronic Mistakes & AI Report */}
                {(() => {
                  const activeLongitudinal =
                    longitudinalByStudentId.get(selectedStudentRow.student.id) ||
                    analyzeStudentLongitudinalProgress({
                      submissions: selectedStudentRow.allSubmissions,
                      examsById,
                      classExamAvg: matrixData.classExamAvg,
                    });
                  return (
                    <LongitudinalStudentPanel
                      studentId={selectedStudentRow.student.id}
                      studentName={selectedStudentRow.student.fullName}
                      className={activeClass?.name || ''}
                      overallAvg10={selectedStudentRow.overallAvg10}
                      classOverallAvg10={matrixData.classOverallAvg10}
                      missingExamCount={selectedStudentRow.missingExamCount}
                      analysis={activeLongitudinal}
                      onOpenSubmission={onOpenSubmission}
                      onOpenAiKeySettings={onOpenAiKeySettings}
                    />
                  );
                })()}

                {/* Comparison Column Chart + Question Type Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-lg font-semibold text-[#0D221D]">
                        So sánh từng cột điểm với Trung bình lớp
                      </h3>
                      <div className="flex items-center gap-3 text-[11px] text-[#4A615A]">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#0F4C3F] inline-block" />
                          <span>Điểm em {selectedStudentRow.student.fullName.split(' ').slice(-1)[0]}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#CBD5E1] inline-block" />
                          <span>TB lớp</span>
                        </span>
                      </div>
                    </div>

                    {studentInsightDetail.chronologicalAttempts.length === 0 ? (
                      <div className="text-xs text-[#597169] py-6 text-center">
                        Chưa có bài kiểm tra nào trong lớp này.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {studentInsightDetail.chronologicalAttempts.map(
                          ({ exam, cell, classAvg }) => {
                            const stuPct =
                              cell?.score10 !== null && cell?.score10 !== undefined
                                ? Math.round((cell.score10 / 10) * 100)
                                : 0;
                            const clsPct =
                              classAvg !== null ? Math.round((classAvg / 10) * 100) : 0;
                            return (
                              <div key={exam.id} className="space-y-1">
                                <div className="flex items-center justify-between text-xs gap-2">
                                  <span className="font-medium text-[#0D221D] truncate">
                                    {exam.title}
                                  </span>
                                  <span className="font-mono text-[11px] shrink-0 tabular-nums">
                                    {cell?.submission ? (
                                      isOfflineNoScoreSubmission(cell.submission) ? (
                                        <strong className="text-[#0F4C3F]">Đã làm (ngoài HT)</strong>
                                      ) : (
                                        <strong className="text-[#0F4C3F]">
                                          {formatScore(cell.score10 || 0)}
                                        </strong>
                                      )
                                    ) : (
                                      <span className="text-rose-600">Chưa nộp</span>
                                    )}{' '}
                                    / TB:{' '}
                                    {classAvg !== null ? formatScore(classAvg) : '—'}
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  <div className="w-full h-2.5 rounded-full bg-[#F1F5F3] overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#0F4C3F]"
                                      style={{ width: `${stuPct}%` }}
                                    />
                                  </div>
                                  <div className="w-full h-1.5 rounded-full bg-[#F1F5F3] overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-slate-300"
                                      style={{ width: `${clsPct}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          }
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Skill by Question Type & Missing Exams */}
                  <div className="lg:col-span-5 space-y-5">
                    <div className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-3.5">
                      <h3 className="font-serif text-lg font-semibold text-[#0D221D]">
                        Năng lực theo dạng câu hỏi
                      </h3>
                      {studentInsightDetail.typeBreakdown.length === 0 ? (
                        <p className="text-xs text-[#597169]">
                          Học sinh chưa có dữ liệu trả lời bài thi nào.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {studentInsightDetail.typeBreakdown.map((t) => (
                            <div key={t.key} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-[#0D221D]">
                                  {t.label}{' '}
                                  <span className="text-[#597169] font-normal">
                                    ({t.count} lượt câu)
                                  </span>
                                </span>
                                <span className="font-mono font-bold text-[#0F4C3F] tabular-nums">
                                  {t.pct ?? 0}%
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-[#EEF3F0] overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    (t.pct || 0) >= 75
                                      ? 'bg-emerald-600'
                                      : (t.pct || 0) >= 50
                                        ? 'bg-amber-500'
                                        : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${t.pct ?? 0}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-3">
                      <h3 className="font-serif text-base font-semibold text-[#0D221D] flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#C89B2B]" />
                        <span>
                          Bài tập chưa nộp ({studentInsightDetail.missingExams.length})
                        </span>
                      </h3>
                      {studentInsightDetail.missingExams.length === 0 ? (
                        <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Em đã hoàn thành đầy đủ tất cả bài kiểm tra.</span>
                        </div>
                      ) : (
                        <ul className="space-y-1.5 text-xs">
                          {studentInsightDetail.missingExams.map((ex) => {
                            const checkKey = `${ex.id}::${selectedStudentRow.student.id}`;
                            const isChecking = checkingOfflineKey === checkKey;
                            return (
                              <li
                                key={ex.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-50/70 border border-rose-200/80 text-rose-950"
                              >
                                <div className="min-w-0">
                                  <div className="font-medium truncate">{ex.title}</div>
                                  <div className="text-[11px] text-rose-700">
                                    {formatShortViDate(ex.createdAt || ex.updatedAt)}
                                  </div>
                                </div>
                                {activeClass && (
                                  <button
                                    type="button"
                                    disabled={isChecking}
                                    onClick={() =>
                                      void handleQuickCheckOffline({
                                        exam: ex,
                                        student: selectedStudentRow.student,
                                        classroom: activeClass,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#BFD6CC] text-[#0F4C3F] hover:bg-[#EFF7F3] text-[11px] font-semibold shrink-0 cursor-pointer disabled:opacity-60"
                                  >
                                    {isChecking ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Check className="w-3 h-3" />
                                    )}
                                    <span>Tích đã làm</span>
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

          {/* B. INDIVIDUAL EXAM / ASSIGNMENT COLUMN INSIGHT */}
          {insightMode === 'exam' && examInsightDetail && (
            <div className="space-y-5">
              <div className="bg-white border border-[#DAE5E0] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C3F]">
                    Insight chi tiết đề kiểm tra
                  </div>
                  <h2 className="font-serif text-xl font-semibold text-[#0D221D]">
                    {examInsightDetail.exam.title}
                  </h2>
                  <p className="text-xs text-[#597169]">
                    Mã đề: <span className="font-mono font-bold">{examInsightDetail.exam.examCode}</span> ·{' '}
                    {examInsightDetail.submissions.length} bài đã nộp ·{' '}
                    {examInsightDetail.missingStudents.length} học sinh chưa nộp
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenExam(examInsightDetail.exam.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-xs font-semibold hover:bg-[#0A362C] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#E5C665]" />
                  <span>Mở đề &amp; danh sách bài chấm</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Hardest Questions in Exam */}
                <div className="lg:col-span-7 bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-semibold text-[#0D221D]">
                      Top câu hỏi học sinh sai nhiều nhất
                    </h3>
                    <span className="text-xs text-[#597169] tabular-nums">
                      TB đề: <strong>{examInsightDetail.avg10 ?? '—'}</strong> · Cao nhất:{' '}
                      <strong>{examInsightDetail.max10 ?? '—'}</strong>
                    </span>
                  </div>

                  {examInsightDetail.hardestQuestions.length === 0 ? (
                    <p className="text-xs text-[#597169] py-4">
                      Chưa đủ dữ liệu bài làm để thống kê tỉ lệ sai theo câu.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {examInsightDetail.hardestQuestions.map((hq) => (
                        <div
                          key={hq.index}
                          className="p-3.5 rounded-xl border border-[#E2EAE6] bg-[#F8FAF9] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#0F4C3F]">
                              Câu {hq.index}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-900 font-bold text-[11px] tabular-nums">
                              Sai/chưa đạt: {hq.errorRate}% ({hq.wrongOrPartial}/{hq.total})
                            </span>
                          </div>
                          <p className="text-xs text-[#0D221D] line-clamp-2 leading-relaxed">
                            {hq.prompt}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Missing Students Roster */}
                <div className="lg:col-span-5 bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-semibold text-[#0D221D]">
                      Học sinh thiếu bài nộp ({examInsightDetail.missingStudents.length})
                    </h3>
                    <span className="text-xs text-[#597169] tabular-nums">
                      <Clock className="w-3.5 h-3.5 inline mr-1" />
                      TB {formatDurationMMSS(examInsightDetail.avgTime)}
                    </span>
                  </div>

                  {examInsightDetail.missingStudents.length === 0 ? (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Tất cả học sinh được giao đã nộp bài đầy đủ.</span>
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF3F0] border border-[#E2EAE6] rounded-xl">
                      {examInsightDetail.missingStudents.map(({ student, className, classroom }) => {
                        const checkKey = `${examInsightDetail.exam.id}::${student.id}`;
                        const isChecking = checkingOfflineKey === checkKey;
                        return (
                          <div
                            key={`${classroom.id}_${student.id}`}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-[#FAFCFB]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <XCircle className="w-3.5 h-3.5 text-[#C95B49] shrink-0" />
                              <span className="font-medium text-[#0D221D] truncate">
                                {student.fullName}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">
                                {className}
                              </span>
                              <button
                                type="button"
                                disabled={isChecking}
                                onClick={() =>
                                  void handleQuickCheckOffline({
                                    exam: examInsightDetail.exam,
                                    student,
                                    classroom,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#BFD6CC] bg-[#EFF7F3] hover:bg-[#DCECE4] text-[#0F4C3F] text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                              >
                                {isChecking ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Check className="w-3 h-3" />
                                )}
                                <span>Tích đã làm</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {examInsightDetail.weakKnowledge.weakTopics.length > 0 && (
                <div className="bg-white border border-[#DAE5E0] rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold text-[#0D221D]">
                      Kiến thức &amp; Mức độ học sinh còn yếu trong đề này
                    </h3>
                    <span className="text-xs text-[#597169] tabular-nums">
                      {examInsightDetail.submissions.length} bài đã nộp
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {examInsightDetail.weakKnowledge.weakTopics.slice(0, 6).map((wt) => {
                      const barColor =
                        wt.avgEarnedPct >= 75
                          ? 'bg-[#0F6D4F]'
                          : wt.avgEarnedPct >= 50
                            ? 'bg-[#C89B2B]'
                            : 'bg-[#DC2626]';
                      return (
                        <div
                          key={wt.topic}
                          className="p-3 rounded-xl border border-[#E2EAE6] bg-[#F8FAF9] space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#0D221D] truncate">
                              {wt.topic}
                            </span>
                            <span className="font-mono font-bold tabular-nums shrink-0">
                              {wt.avgEarnedPct}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#E6EEEA] overflow-hidden">
                            <div
                              style={{ width: `${wt.avgEarnedPct}%` }}
                              className={`h-full rounded-full ${barColor}`}
                            />
                          </div>
                          <div className="text-[11px] text-[#597169] tabular-nums">
                            {wt.wrongOrPartialCount}/{wt.attemptSamples} lượt sai/chưa trọn vẹn
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Modal cập nhật điểm / ghi chú hoặc bỏ tích bài làm ngoài hệ thống */}
      {editingOfflineModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => !editingOfflineModal.saving && !editingOfflineModal.deleting && setEditingOfflineModal(null)}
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
                  {editingOfflineModal.studentName}
                </h3>
                <p className="text-xs text-[#597169]">
                  {editingOfflineModal.examTitle} · Lớp {editingOfflineModal.className}
                </p>
              </div>
              <button
                type="button"
                disabled={editingOfflineModal.saving || editingOfflineModal.deleting}
                onClick={() => setEditingOfflineModal(null)}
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
                  value={editingOfflineModal.scoreInput}
                  onChange={(e) =>
                    setEditingOfflineModal((prev) =>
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
                  value={editingOfflineModal.noteInput}
                  onChange={(e) =>
                    setEditingOfflineModal((prev) =>
                      prev ? { ...prev, noteInput: e.target.value } : null
                    )
                  }
                  placeholder="Ví dụ: Nộp bài giấy trên lớp / Làm trên Azota..."
                  className="w-full px-3 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-sm text-[#0D221D] focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>

              {editingOfflineModal.error && (
                <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {editingOfflineModal.error}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF3F0]">
              <button
                type="button"
                disabled={editingOfflineModal.saving || editingOfflineModal.deleting}
                onClick={() => void handleUntickOfflineModal()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-800 cursor-pointer disabled:opacity-60"
              >
                {editingOfflineModal.deleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Bỏ tích (Chưa nộp)</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={editingOfflineModal.saving || editingOfflineModal.deleting}
                  onClick={() => setEditingOfflineModal(null)}
                  className="px-3.5 py-2 rounded-xl border border-[#CEDCD6] bg-white hover:bg-slate-50 text-xs font-semibold text-[#3A524A] cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={editingOfflineModal.saving || editingOfflineModal.deleting}
                  onClick={() => void handleSaveOfflineModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {editingOfflineModal.saving ? (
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

      {activeClass && mergeModalSource && (
        <MergeStudentModal
          classroom={activeClass}
          source={mergeModalSource}
          targets={(canonicalStudentsByClass[activeClass.id] || []).map(
            (stu): MergeTargetCandidate => {
              const row = matrixData.rows.find((r) => r.student.id === stu.id);
              return {
                student: stu,
                submissionCount: row?.allSubmissions.length,
              };
            }
          )}
          merging={mergingSingleStudent}
          error={mergeSingleError}
          onClose={() => !mergingSingleStudent && setMergeModalSource(null)}
          onConfirm={async (targetStudent) => {
            if (!activeClass || !mergeModalSource) return;
            setMergingSingleStudent(true);
            setMergeSingleError(null);
            setMergeSuccessNotice(null);
            try {
              const res = await mergeStudentIntoExisting({
                teacherId,
                classroom: activeClass,
                source: {
                  studentId: mergeModalSource.studentId,
                  fullName: mergeModalSource.fullName,
                  studentCode: mergeModalSource.studentCode,
                  submissionIds: mergeModalSource.submissionIds,
                },
                target: {
                  studentId: targetStudent.id,
                  fullName: targetStudent.fullName,
                  studentCode: targetStudent.studentCode,
                },
              });
              try {
                const freshSnap = await getDocs(
                  query(
                    collection(db, 'classes', activeClass.id, 'students'),
                    where('teacherId', '==', teacherId)
                  )
                );
                const freshList = freshSnap.docs
                  .map((d) => d.data() as StudentRecord)
                  .sort(compareStudentsByCode);
                setStudentsByClass((prev) => ({ ...prev, [activeClass.id]: freshList }));
              } catch {
                // Ignore secondary refresh error
              }
              setMergeModalSource(null);
              setMergeSuccessNotice(
                `Đã gộp "${mergeModalSource.fullName}" vào "${targetStudent.fullName}"` +
                  (targetStudent.studentCode ? ` (${targetStudent.studentCode})` : '') +
                  `: chuyển ${res.migratedSubmissions} bài nộp` +
                  (res.transferredBonusXp > 0 ? ` và +${res.transferredBonusXp} XP` : '') +
                  '.'
              );
            } catch (err) {
              setMergeSingleError(extractFriendlyFirestoreError(err));
            } finally {
              setMergingSingleStudent(false);
            }
          }}
        />
      )}
    </div>
  );
}
