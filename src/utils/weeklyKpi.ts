import type {
  ClassRoster,
  ClassRosterEntry,
  Classroom,
  Exam,
  StudentJournalEntry,
  StudentRecord,
  Submission,
} from '../types';
import {
  buildCanonicalClassReportRows,
  getSubmissionScore10,
  normalizeLabel,
  normalizeStudentNameKey,
  resolveClassForSubmission,
} from './classStats';
import { isExamAssignedToClass } from './examAssignment';
import {
  calculateEntryXp,
  computeStudentProgression,
  type StudentProgressionSummary,
} from './studentGamification';
import { analyzeSubmissionEffort } from './effortAnalysis';
import { summarizeExamResultStats } from './examScoring';

export const DEFAULT_WEEKLY_XP_TARGET = 100;
export const DEFAULT_ATTENDANCE_BONUS_SCORE = 0.5;

export type KpiTierStatus = 'exceeded' | 'achieved' | 'close' | 'behind';

export interface WeekWindow {
  weekKey: string; // YYYY-MM-DD of Monday
  startMs: number;
  endMs: number;
  label: string;
}

export interface StudentWeeklyKpiSummary {
  weekKey: string;
  weekLabel: string;
  prevWeekKey: string;
  weeklyXp: number;
  weeklyExamXp: number;
  weeklyBonusXp: number;
  prevWeekXp: number;
  weeklyTarget: number;
  attendanceBonusScore: number;
  progressPct: number;
  progressBarTone: 'green' | 'orange' | 'red';
  kpiStatus: KpiTierStatus;
  kpiStatusLabel: string;
  attendanceAchieved: boolean;
  convertedAttendanceScore: number;
  /** True when student had activity before this week, missed last week's KPI, and hasn't caught up yet */
  prevWeekMissed: boolean;
  needsMakeup: boolean;
  makeupRemainingXp: number;
  effectiveStreakCount: number;
  rawStreakCount: number;
  streakWasReset: boolean;
  todayCompleted: boolean;
}

export interface MakeupTaskSuggestion {
  id: string;
  kind: 'unattempted_exam' | 'low_score_exam' | 'theory_review' | 'lab_practice';
  title: string;
  subtitle: string;
  rewardHint: string;
  exam?: Exam;
}

export interface ClassStudentKpiRow {
  studentId: string;
  studentName: string;
  studentCode: string;
  classId: string;
  className: string;
  totalXp: number;
  weeklyXp: number;
  prevWeekXp: number;
  weeklyTarget: number;
  attendanceBonusScore: number;
  convertedAttendanceScore: number;
  kpiStatus: KpiTierStatus;
  kpiStatusLabel: string;
  attendanceAchieved: boolean;
  needsMakeup: boolean;
  effectiveStreakCount: number;
  rawStreakCount: number;
  submissionCount: number;
  avgScore10: number | null;
}

export interface PerfectScoreHighlight {
  submissionId: string;
  studentName: string;
  studentCode: string;
  classId: string;
  className: string;
  examTitle: string;
  score10: number;
  submittedAtMs: number;
}

export interface TopWeeklyXpHighlight {
  studentId: string;
  studentName: string;
  studentCode: string;
  classId: string;
  className: string;
  weeklyXp: number;
  weeklyTarget: number;
  totalXp: number;
  kpiStatusLabel: string;
}

export interface LongStreakHighlight {
  studentId: string;
  studentName: string;
  studentCode: string;
  classId: string;
  className: string;
  streakCount: number;
  weeklyXp: number;
}

export interface TeacherRecognitionSummary {
  weekLabel: string;
  perfectScorers: PerfectScoreHighlight[];
  topWeeklyXp: TopWeeklyXpHighlight[];
  longStreaks: LongStreakHighlight[];
}

export function normalizeClassWeeklyTarget(raw?: number | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_WEEKLY_XP_TARGET;
  return Math.max(20, Math.min(2000, Math.round(n)));
}

export function normalizeAttendanceBonusScore(raw?: number | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return DEFAULT_ATTENDANCE_BONUS_SCORE;
  return Math.round(Math.min(10, Math.max(0, n)) * 100) / 100;
}

export function toLocalIsoDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getLocalMondayDate(refDate = new Date()): Date {
  const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  const dow = d.getDay(); // 0=Sun, 1=Mon...6=Sat
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diffToMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getCurrentWeekWindow(now = new Date()): WeekWindow {
  const start = getLocalMondayDate(now);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
  const fmt = (dt: Date) =>
    `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
  return {
    weekKey: toLocalIsoDateStr(start),
    startMs: start.getTime(),
    endMs: end.getTime(),
    label: `${fmt(start)} – ${fmt(end)}`,
  };
}

export function getPreviousWeekWindow(now = new Date()): WeekWindow {
  const curMonday = getLocalMondayDate(now);
  const prevStart = new Date(
    curMonday.getFullYear(),
    curMonday.getMonth(),
    curMonday.getDate() - 7
  );
  prevStart.setHours(0, 0, 0, 0);
  const prevEnd = new Date(
    prevStart.getFullYear(),
    prevStart.getMonth(),
    prevStart.getDate() + 6,
    23,
    59,
    59,
    999
  );
  const fmt = (dt: Date) =>
    `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
  return {
    weekKey: toLocalIsoDateStr(prevStart),
    startMs: prevStart.getTime(),
    endMs: prevEnd.getTime(),
    label: `${fmt(prevStart)} – ${fmt(prevEnd)}`,
  };
}

export function timestampToMillis(ts: unknown): number {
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

export function computeConsecutiveStreakFromIsoDates(
  dates: Iterable<string>,
  now = new Date()
): { streakCount: number; todayCompleted: boolean } {
  const activeDates = new Set<string>();
  for (const d of dates) {
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.trim())) {
      activeDates.add(d.trim());
    }
  }
  const todayIso = toLocalIsoDateStr(now);
  const todayCompleted = activeDates.has(todayIso);

  let streakCount = 0;
  let cursorOffset = todayCompleted ? 0 : 1;
  while (cursorOffset < 365) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - cursorOffset);
    const iso = toLocalIsoDateStr(dt);
    if (activeDates.has(iso)) {
      streakCount += 1;
      cursorOffset += 1;
    } else {
      break;
    }
  }
  return { streakCount, todayCompleted };
}

function resolveProgressBarTone(weeklyXp: number, weeklyTarget: number): 'green' | 'orange' | 'red' {
  const xp = Number(weeklyXp) || 0;
  const target = Number(weeklyTarget) || 1;
  if (xp >= target) return 'green';
  if (xp >= target * 0.6) return 'orange';
  return 'red';
}

export function resolveKpiTier(
  weeklyXp: number,
  weeklyTarget: number
): { status: KpiTierStatus; label: string } {
  const xp = Number(weeklyXp) || 0;
  const target = Number(weeklyTarget) || 1;
  if (xp >= Math.max(target + 50, Math.round(target * 1.25))) {
    return { status: 'exceeded', label: 'Vượt mức' };
  }
  if (xp >= target) {
    return { status: 'achieved', label: 'Đạt' };
  }
  if (xp >= target * 0.6) {
    return { status: 'close', label: 'Sắp đạt' };
  }
  return { status: 'behind', label: 'Chưa đạt' };
}

/**
 * Evaluates weekly XP, attendance bonus conversion, previous-week KPI miss -> streak reset & make-up flags
 * for the Student UI (combining StudentJournalEntry + local/roster weekly bonus XP).
 */
export function computeStudentWeeklyKpi(params: {
  entries: StudentJournalEntry[];
  progression: StudentProgressionSummary;
  weeklyTarget?: number | null;
  attendanceBonusScore?: number | null;
  weeklyBonusXp?: number;
  maxTotalXp?: number;
  extraActiveDates?: string[];
  rawStreakCount?: number;
  todayCompleted?: boolean;
  now?: Date;
}): StudentWeeklyKpiSummary {
  const now = params.now ?? new Date();
  const curWeek = getCurrentWeekWindow(now);
  const prevWeek = getPreviousWeekWindow(now);
  const weeklyTarget = normalizeClassWeeklyTarget(params.weeklyTarget);
  const attendanceBonusScore = normalizeAttendanceBonusScore(params.attendanceBonusScore);

  const sorted = [...params.entries].sort(
    (a, b) => (Date.parse(a.submittedAtIso) || 0) - (Date.parse(b.submittedAtIso) || 0)
  );

  let weeklyExamXp = 0;
  let prevWeekXp = 0;
  let hasPriorHistoryBeforeThisWeek = false;
  const dateSet = new Set<string>(params.extraActiveDates || []);

  for (const entry of sorted) {
    const ms = Date.parse(entry.submittedAtIso || '');
    if (!Number.isFinite(ms) || ms <= 0) continue;
    dateSet.add(toLocalIsoDateStr(new Date(ms)));
    const entryXp = params.progression.perEntryXp[entry.submissionId]?.xp ?? calculateEntryXp(entry).xp;

    if (ms >= curWeek.startMs && ms <= curWeek.endMs) {
      weeklyExamXp += entryXp;
    } else if (ms >= prevWeek.startMs && ms <= prevWeek.endMs) {
      prevWeekXp += entryXp;
      hasPriorHistoryBeforeThisWeek = true;
    } else if (ms < prevWeek.startMs) {
      hasPriorHistoryBeforeThisWeek = true;
    }
  }

  for (const dStr of dateSet) {
    const ms = Date.parse(`${dStr}T12:00:00`);
    if (Number.isFinite(ms) && ms < curWeek.startMs) {
      hasPriorHistoryBeforeThisWeek = true;
    }
  }

  const effectiveMaxTotal = Math.max(
    0,
    Math.round(params.maxTotalXp ?? params.progression.totalXp ?? 0),
    weeklyExamXp
  );
  const maxAllowedWeeklyBonus = Math.max(0, effectiveMaxTotal - weeklyExamXp);
  const rawWeeklyBonusXp = Math.max(0, Math.round(params.weeklyBonusXp || 0));
  const weeklyBonusXp = Math.min(rawWeeklyBonusXp, maxAllowedWeeklyBonus);
  const weeklyXp = Math.min(weeklyExamXp + weeklyBonusXp, effectiveMaxTotal);

  const computedStreak = computeConsecutiveStreakFromIsoDates(dateSet, now);
  const rawStreakCount = Math.max(params.rawStreakCount ?? 0, computedStreak.streakCount);
  const todayCompleted = Boolean(params.todayCompleted || computedStreak.todayCompleted);

  // Determine previous week miss: student already existed/was active before this week AND earned < weeklyTarget last week
  const prevWeekMissed = hasPriorHistoryBeforeThisWeek && prevWeekXp < weeklyTarget;
  // Student clears the make-up obligation as soon as this week's XP reaches the target
  const needsMakeup = prevWeekMissed && weeklyXp < weeklyTarget;
  const makeupRemainingXp = needsMakeup ? Math.max(0, weeklyTarget - weeklyXp) : 0;

  // Reset streak to 0 while make-up penalty is active; once caught up this week, resume streak from this week onward
  const effectiveStreakCount = needsMakeup
    ? 0
    : prevWeekMissed
      ? computeConsecutiveStreakFromIsoDates(
          Array.from(dateSet).filter((iso) => iso >= curWeek.weekKey),
          now
        ).streakCount
      : rawStreakCount;

  const attendanceAchieved = weeklyXp >= weeklyTarget;
  const convertedAttendanceScore = attendanceAchieved ? attendanceBonusScore : 0;
  const progressPct = Math.min(100, Math.round((weeklyXp / Math.max(1, weeklyTarget)) * 100));
  const progressBarTone = resolveProgressBarTone(weeklyXp, weeklyTarget);
  const tier = resolveKpiTier(weeklyXp, weeklyTarget);

  return {
    weekKey: curWeek.weekKey,
    weekLabel: curWeek.label,
    prevWeekKey: prevWeek.weekKey,
    weeklyXp,
    weeklyExamXp,
    weeklyBonusXp,
    prevWeekXp,
    weeklyTarget,
    attendanceBonusScore,
    progressPct,
    progressBarTone,
    kpiStatus: tier.status,
    kpiStatusLabel: tier.label,
    attendanceAchieved,
    convertedAttendanceScore,
    prevWeekMissed,
    needsMakeup,
    makeupRemainingXp,
    effectiveStreakCount,
    rawStreakCount,
    streakWasReset: prevWeekMissed,
    todayCompleted,
  };
}

/**
 * Generates actionable make-up assignment tasks for a student needing to recover KPI / XP.
 */
export function buildMakeupTaskSuggestions(params: {
  availableExams: Exam[];
  entries: StudentJournalEntry[];
  activeClassRoster?: ClassRoster | null;
  wrongQuestionsCount?: number;
  limit?: number;
}): MakeupTaskSuggestion[] {
  const tasks: MakeupTaskSuggestion[] = [];
  const bestScoreByExamId = new Map<string, number>();
  params.entries.forEach((e) => {
    const prev = bestScoreByExamId.get(e.examId);
    if (prev === undefined || e.score10 > prev) {
      bestScoreByExamId.set(e.examId, e.score10);
    }
  });

  const openExams = params.availableExams.filter((ex) => {
    if (!ex.isPublished) return false;
    if (params.activeClassRoster) {
      return isExamAssignedToClass(
        ex,
        {
          classId: params.activeClassRoster.classId,
          className: params.activeClassRoster.className,
        },
        { strict: params.activeClassRoster.teacherId !== 'sample_teacher' }
      );
    }
    return true;
  });

  const unattempted = openExams.filter((ex) => !bestScoreByExamId.has(ex.id));
  const lowScored = openExams.filter((ex) => {
    const s = bestScoreByExamId.get(ex.id);
    return s !== undefined && s < 7.5;
  });

  unattempted.slice(0, 2).forEach((ex) => {
    const maxXpEst = Math.max(25, (ex.questionCount || 15) * 5);
    tasks.push({
      id: `makeup_new_${ex.id}`,
      kind: 'unattempted_exam',
      title: `Làm bù đề: ${ex.title}`,
      subtitle: `${ex.questionCount || ex.questions.length} câu · Đạt ≥ 5,0đ để nhận +5 XP/câu đúng`,
      rewardHint: `Tối đa ~${maxXpEst} XP`,
      exam: ex,
    });
  });

  if (tasks.length < 3) {
    lowScored.slice(0, 2).forEach((ex) => {
      const prev = bestScoreByExamId.get(ex.id) ?? 0;
      tasks.push({
        id: `makeup_retry_${ex.id}`,
        kind: 'low_score_exam',
        title: `Làm lại cải thiện điểm: ${ex.title}`,
        subtitle: `Điểm hiện tại ${prev.toFixed(2)}/10 · Làm lại đạt ≥ 5,0đ nhận đủ 100% XP`,
        rewardHint: '+5 XP/câu đúng',
        exam: ex,
      });
    });
  }

  tasks.push({
    id: 'makeup_theory',
    kind: 'theory_review',
    title: 'Ôn luyện lí thuyết trọng tâm',
    subtitle: 'Đánh dấu nắm vững các dạng bài lí thuyết để bù nhanh điểm chuyên cần',
    rewardHint: '+25 XP/dạng · +50 XP/chương',
  });

  tasks.push({
    id: 'makeup_lab',
    kind: 'lab_practice',
    title: 'Thực hành câu hỏi thí nghiệm & mô phỏng',
    subtitle:
      (params.wrongQuestionsCount || 0) > 0
        ? `Kết hợp giải thí nghiệm (+15 XP/câu) và rà soát ${params.wrongQuestionsCount} câu sai`
        : 'Giải nhanh các câu hỏi thực hành thí nghiệm SGK',
    rewardHint: '+15 XP/câu',
  });

  return tasks.slice(0, params.limit ?? 4);
}

/**
 * Computes submission-derived StudentJournalEntry objects cleanly for Teacher analytics.
 */
export function submissionToLiteEntry(sub: Submission, exam?: Exam): StudentJournalEntry {
  const effort = analyzeSubmissionEffort(sub, exam);
  const submittedMs = timestampToMillis(sub.submittedAt) || Date.now();
  const score10 = getSubmissionScore10(sub);
  const stats = exam
    ? summarizeExamResultStats(exam, sub.answers || [], sub.durationSeconds)
    : undefined;

  return {
    submissionId: sub.id,
    examId: sub.examId,
    examCode: exam?.examCode || '',
    examTitle: sub.examTitle,
    subject: exam?.subject || 'Vật lí',
    teacherId: sub.teacherId,
    studentUid: sub.studentUid,
    ...(sub.studentCode ? { studentCode: sub.studentCode } : {}),
    studentName: sub.studentName,
    className: sub.className,
    totalScore: Number(sub.totalScore || 0),
    maxScore: Number(sub.maxScore || 10),
    score10,
    durationSeconds: sub.durationSeconds || 0,
    violationCount: sub.violationCount || 0,
    status: sub.status,
    teacherComment: sub.teacherComment || '',
    effortLevel: effort.level,
    effortRiskScore: effort.riskScore,
    effortReasons: effort.reasons,
    typeStats: [],
    ...(stats
      ? {
          statsSummary: {
            totalQuestions: stats.totalQuestions,
            correctCount: stats.correctCount,
            partialCount: stats.partialCount,
            wrongCount: stats.wrongCount,
            unansweredCount: stats.unansweredCount,
            completionRate: stats.completionRate,
          },
        }
      : {}),
    submittedAtIso: new Date(submittedMs).toISOString(),
  };
}

function matchRosterEntryForCanonicalStudent(
  roster: ClassRoster | null | undefined,
  stu: { id: string; fullName: string; studentCode: string }
): ClassRosterEntry | null {
  if (!roster || !Array.isArray(roster.studentEntries)) return null;
  const cleanCode = (stu.studentCode || '').trim().toUpperCase();
  const cleanName = normalizeStudentNameKey(stu.fullName);
  return (
    roster.studentEntries.find((e) => e.id === stu.id) ||
    (cleanCode
      ? roster.studentEntries.find((e) => (e.studentCode || '').trim().toUpperCase() === cleanCode)
      : undefined) ||
    (cleanName
      ? roster.studentEntries.find((e) => normalizeStudentNameKey(e.fullName) === cleanName)
      : undefined) ||
    null
  );
}

/**
 * Computes per-student Weekly XP, KPI status, Streak & Attendance Bonus Score for a Classroom
 * using canonical class roster rows + all submissions + roster-synced daily activity dates/bonus XP.
 */
export function computeClassStudentsKpiRows(params: {
  classroom: Classroom;
  roster?: ClassRoster | null;
  students: StudentRecord[];
  submissions: Submission[];
  exams: Exam[];
  now?: Date;
}): ClassStudentKpiRow[] {
  const now = params.now ?? new Date();
  const curWeek = getCurrentWeekWindow(now);
  const prevWeek = getPreviousWeekWindow(now);
  const weeklyTarget = normalizeClassWeeklyTarget(
    params.classroom.weeklyXpTarget ?? params.roster?.weeklyXpTarget
  );
  const attendanceBonusScore = normalizeAttendanceBonusScore(
    params.classroom.attendanceBonusScore ?? params.roster?.attendanceBonusScore
  );

  const examsById = new Map(params.exams.map((e) => [e.id, e]));
  const subsById = new Map(params.submissions.map((s) => [s.id, s]));

  const reportRows = buildCanonicalClassReportRows(
    params.classroom,
    params.roster ?? null,
    params.students,
    params.submissions
  );

  return reportRows.map((row) => {
    const stuSubs = row.attempts
      .map((a) => subsById.get(a.submissionId))
      .filter((s): s is Submission => Boolean(s));

    const entries = stuSubs.map((s) => submissionToLiteEntry(s, examsById.get(s.examId)));
    const rosterEntry = matchRosterEntryForCanonicalStudent(params.roster, row.student);

    const extraDates = Array.isArray(rosterEntry?.activeDates) ? rosterEntry!.activeDates! : [];
    const rosterWeeklyBonus =
      rosterEntry?.weeklyKey === curWeek.weekKey
        ? Math.max(0, Number(rosterEntry.weeklyBonusXp || 0))
        : 0;
    const rosterTotalBonus = Math.max(0, Number(rosterEntry?.totalBonusXp || 0));

    const progression = computeStudentProgression(
      entries,
      new Set<string>(),
      new Set<string>(),
      undefined,
      0,
      stuSubs
    );

    // If student practiced Theory/Lab synced via totalBonusXp, reflect in totalXp
    const totalXp = Math.max(
      Number(progression.examXp) + Number(rosterTotalBonus),
      Math.round(Number(rosterEntry?.totalXpSnapshot || 0))
    );

    const kpi = computeStudentWeeklyKpi({
      entries,
      progression,
      weeklyTarget,
      attendanceBonusScore,
      weeklyBonusXp: Math.min(rosterWeeklyBonus, rosterTotalBonus),
      maxTotalXp: totalXp,
      extraActiveDates: extraDates,
      now,
    });

    // Also include current-week client weeklyXpSnapshot so teacher table & modal never lag behind student XP,
    // strictly clamped so weeklyXp can NEVER exceed totalXp.
    const rosterWeeklySnapshot =
      rosterEntry?.weeklyKey === curWeek.weekKey
        ? Math.max(0, Math.round(Number(rosterEntry.weeklyXpSnapshot || 0)))
        : 0;
    const rawWeeklyXp = Math.max(Number(kpi.weeklyXp), Number(rosterWeeklySnapshot));
    const resolvedWeeklyXp = Math.min(rawWeeklyXp, totalXp);
    const isKpiMet = Number(resolvedWeeklyXp) >= Number(weeklyTarget);
    const resolvedNeedsMakeup = !isKpiMet && Boolean(kpi.prevWeekMissed);
    const resolvedAttendanceScore = isKpiMet ? attendanceBonusScore : 0;
    const resolvedTier = resolveKpiTier(resolvedWeeklyXp, weeklyTarget);

    // Also evaluate previous week fallback if roster entry tracked prevWeek
    void prevWeek;

    return {
      studentId: row.student.id,
      studentName: row.student.fullName,
      studentCode: row.student.studentCode,
      classId: params.classroom.id,
      className: params.classroom.name,
      totalXp,
      weeklyXp: resolvedWeeklyXp,
      prevWeekXp: kpi.prevWeekXp,
      weeklyTarget,
      attendanceBonusScore,
      convertedAttendanceScore: resolvedAttendanceScore,
      kpiStatus: resolvedTier.status,
      kpiStatusLabel: resolvedTier.label,
      attendanceAchieved: isKpiMet,
      needsMakeup: resolvedNeedsMakeup,
      effectiveStreakCount: kpi.effectiveStreakCount,
      rawStreakCount: kpi.rawStreakCount,
      submissionCount: row.submissionCount,
      avgScore10: row.avgScore10,
    };
  });
}

/**
 * Aggregates Teacher Overview Recognition Board:
 * (a) Students with recent 10/10 scores
 * (b) Top students with highest Weekly XP
 * (c) Students maintaining Streak >= 5 days
 */
export function computeTeacherRecognitionSummary(params: {
  classes: Classroom[];
  rosters: ClassRoster[];
  exams: Exam[];
  submissions: Submission[];
  classIdFilter?: string;
  now?: Date;
}): TeacherRecognitionSummary {
  const now = params.now ?? new Date();
  const curWeek = getCurrentWeekWindow(now);
  const targetClasses = params.classIdFilter && params.classIdFilter !== 'all'
    ? params.classes.filter((c) => c.id === params.classIdFilter)
    : params.classes;

  // Build rows per class using roster entries as canonical students (so Overview doesn't need per-class subcollection reads)
  const allKpiRows: ClassStudentKpiRow[] = [];
  targetClasses.forEach((cls) => {
    const roster =
      params.rosters.find(
        (r) =>
          r.classId === cls.id ||
          r.joinCode.trim().toUpperCase() === cls.joinCode.trim().toUpperCase()
      ) || null;
    const rosterAsStudents: StudentRecord[] = (roster?.studentEntries || []).map((e) => ({
      id: e.id,
      classId: cls.id,
      teacherId: cls.teacherId,
      fullName: e.fullName,
      studentCode: e.studentCode || '',
      parentPhone: '',
      parentName: '',
      email: e.email || e.linkedEmail,
    }));
    const rows = computeClassStudentsKpiRows({
      classroom: cls,
      roster,
      students: rosterAsStudents,
      submissions: params.submissions,
      exams: params.exams,
      now,
    });
    allKpiRows.push(...rows);
  });

  // (a) Recent 10.0 scorers (last 14 days preferred, or overall recent)
  const examsById = new Map(params.exams.map((e) => [e.id, e]));
  const fourteenDaysAgoMs = now.getTime() - 14 * 24 * 60 * 60 * 1000;
  const perfectCandidates = params.submissions
    .filter((sub) => {
      if (sub.status === 'pending_essay') return false;
      const s10 = getSubmissionScore10(sub);
      if (s10 < 9.95) return false;
      if (params.classIdFilter && params.classIdFilter !== 'all') {
        const resolved = resolveClassForSubmission(sub, params.classes);
        const targetCls = params.classes.find((c) => c.id === params.classIdFilter);
        if (!targetCls) return false;
        const matches =
          resolved?.id === targetCls.id ||
          normalizeLabel(sub.className) === normalizeLabel(targetCls.name);
        if (!matches) return false;
      }
      return true;
    })
    .map((sub): PerfectScoreHighlight => {
      const resolvedCls = resolveClassForSubmission(sub, params.classes);
      const ex = examsById.get(sub.examId);
      return {
        submissionId: sub.id,
        studentName: sub.studentName,
        studentCode: sub.studentCode || '',
        classId: resolvedCls?.id || '',
        className: resolvedCls?.name || sub.className || '',
        examTitle: sub.examTitle || ex?.title || 'Đề kiểm tra',
        score10: getSubmissionScore10(sub),
        submittedAtMs: timestampToMillis(sub.submittedAt),
      };
    })
    .sort((a, b) => b.submittedAtMs - a.submittedAtMs);

  const recentPerfect = perfectCandidates.filter((p) => p.submittedAtMs >= fourteenDaysAgoMs);
  const perfectSource = recentPerfect.length > 0 ? recentPerfect : perfectCandidates;
  const seenPerfect = new Set<string>();
  const perfectScorers: PerfectScoreHighlight[] = [];
  for (const item of perfectSource) {
    const dedupeKey = `${normalizeLabel(item.className)}::${normalizeStudentNameKey(item.studentName)}::${item.examTitle}`;
    if (seenPerfect.has(dedupeKey)) continue;
    seenPerfect.add(dedupeKey);
    perfectScorers.push(item);
    if (perfectScorers.length >= 12) break;
  }

  // (b) Top Weekly XP students
  const topWeeklyXp: TopWeeklyXpHighlight[] = allKpiRows
    .filter((r) => r.weeklyXp > 0)
    .sort((a, b) => {
      if (b.weeklyXp !== a.weeklyXp) return b.weeklyXp - a.weeklyXp;
      return b.totalXp - a.totalXp;
    })
    .slice(0, 8)
    .map((r) => ({
      studentId: r.studentId,
      studentName: r.studentName,
      studentCode: r.studentCode,
      classId: r.classId,
      className: r.className,
      weeklyXp: r.weeklyXp,
      weeklyTarget: r.weeklyTarget,
      totalXp: r.totalXp,
      kpiStatusLabel: r.kpiStatusLabel,
    }));

  // (c) Students with Streak >= 5 days
  const longStreaks: LongStreakHighlight[] = allKpiRows
    .filter((r) => r.effectiveStreakCount >= 5)
    .sort((a, b) => {
      if (b.effectiveStreakCount !== a.effectiveStreakCount) {
        return b.effectiveStreakCount - a.effectiveStreakCount;
      }
      return b.weeklyXp - a.weeklyXp;
    })
    .slice(0, 12)
    .map((r) => ({
      studentId: r.studentId,
      studentName: r.studentName,
      studentCode: r.studentCode,
      classId: r.classId,
      className: r.className,
      streakCount: r.effectiveStreakCount,
      weeklyXp: r.weeklyXp,
    }));

  return {
    weekLabel: curWeek.label,
    perfectScorers,
    topWeeklyXp,
    longStreaks,
  };
}

/**
 * Formats a clean, warm Vietnamese praise message ready to paste into Zalo class groups.
 */
export function formatZaloPraiseMessage(
  summary: TeacherRecognitionSummary,
  classNameLabel?: string
): string {
  const scopeText = classNameLabel && classNameLabel !== 'all'
    ? `LỚP ${classNameLabel.toUpperCase()}`
    : 'CÁC LỚP VẬT LÍ';

  const lines: string[] = [
    `🌟 BẢNG VINH DANH & GHI NHẬN THÀNH TÍCH ${scopeText} (Tuần ${summary.weekLabel}) 🌟`,
    `Thầy/Cô biểu dương tinh thần tự học và bứt phá của các em trên hệ thống Điểm 10:`,
    '',
  ];

  if (summary.perfectScorers.length > 0) {
    lines.push('💯 GƯƠNG MẶT ĐẠT ĐIỂM 10 XUẤT SẮC:');
    summary.perfectScorers.slice(0, 8).forEach((p, idx) => {
      const clsPart = p.className ? ` (${p.className})` : '';
      lines.push(`  ${idx + 1}. ${p.studentName}${clsPart} — ${p.examTitle}`);
    });
    lines.push('');
  }

  if (summary.topWeeklyXp.length > 0) {
    lines.push('🏆 TOP BỨT PHÁ KINH NGHIỆM (XP TUẦN CAO NHẤT):');
    summary.topWeeklyXp.slice(0, 5).forEach((t, idx) => {
      const clsPart = t.className ? ` (${t.className})` : '';
      lines.push(
        `  ${idx + 1}. ${t.studentName}${clsPart}: ${t.weeklyXp.toLocaleString('vi-VN')} XP (${t.kpiStatusLabel})`
      );
    });
    lines.push('');
  }

  if (summary.longStreaks.length > 0) {
    lines.push('🔥 CHIẾN BINH CHUYÊN CẦN (CHUỖI ÔN TẬP ≥ 5 NGÀY LIÊN TIẾP):');
    summary.longStreaks.slice(0, 8).forEach((s) => {
      const clsPart = s.className ? ` (${s.className})` : '';
      lines.push(`  • ${s.studentName}${clsPart}: chuỗi ${s.streakCount} ngày liên tục`);
    });
    lines.push('');
  }

  if (
    summary.perfectScorers.length === 0 &&
    summary.topWeeklyXp.length === 0 &&
    summary.longStreaks.length === 0
  ) {
    lines.push('Tuần mới đã bắt đầu! Các em hãy vào Điểm 10 làm bài và ôn tập để hoàn thành KPI tuần nhé!');
  } else {
    lines.push('👏 Cả lớp cùng chúc mừng các bạn và tiếp tục duy trì chuỗi ôn tập để đạt đủ KPI tuần nhé!');
  }

  return lines.join('\n');
}

const WEEKLY_BONUS_LEDGER_KEY = 'diem10_weekly_bonus_ledger_v1';

interface WeeklyBonusLedgerEntry {
  lastTotalBonusXp: number;
  byWeek: Record<string, number>;
}

/**
 * Tracks incremental Theory + Lab XP earned during the current Mon-Sun week
 * in localStorage, and merges with any server-synced roster weeklyBonusXp.
 */
export function syncAndReadWeeklyBonusXp(
  studentKey: string,
  currentTotalBonusXp: number,
  rosterEntry?: ClassRosterEntry | null,
  now = new Date()
): { weekKey: string; weeklyBonusXp: number; totalBonusXp: number } {
  const curWeek = getCurrentWeekWindow(now);
  const safeTotal = Math.max(0, Math.round(currentTotalBonusXp));
  const safeKey = (studentKey || 'guest').trim() || 'guest';

  let localWeekXp = 0;
  try {
    const raw = localStorage.getItem(WEEKLY_BONUS_LEDGER_KEY);
    const all: Record<string, WeeklyBonusLedgerEntry> = raw ? JSON.parse(raw) : {};
    const entry = all[safeKey];

    if (!entry) {
      all[safeKey] = {
        lastTotalBonusXp: safeTotal,
        byWeek: {},
      };
      localStorage.setItem(WEEKLY_BONUS_LEDGER_KEY, JSON.stringify(all));
      localWeekXp = 0;
    } else {
      const byWeek = { ...(entry.byWeek || {}) };
      const prevTotal = Math.max(0, Math.round(entry.lastTotalBonusXp || 0));
      if (safeTotal > prevTotal) {
        const delta = safeTotal - prevTotal;
        byWeek[curWeek.weekKey] = Math.max(0, Math.round((byWeek[curWeek.weekKey] || 0) + delta));
        all[safeKey] = {
          lastTotalBonusXp: safeTotal,
          byWeek,
        };
        localStorage.setItem(WEEKLY_BONUS_LEDGER_KEY, JSON.stringify(all));
      } else if (safeTotal < prevTotal) {
        all[safeKey] = {
          lastTotalBonusXp: safeTotal,
          byWeek,
        };
        localStorage.setItem(WEEKLY_BONUS_LEDGER_KEY, JSON.stringify(all));
      }
      localWeekXp = Math.max(0, Math.round(byWeek[curWeek.weekKey] || 0));
    }
  } catch {
    localWeekXp = 0;
  }

  const rosterWeekXp =
    rosterEntry?.weeklyKey === curWeek.weekKey
      ? Math.max(0, Math.round(Number(rosterEntry.weeklyBonusXp || 0)))
      : 0;
  const mergedTotalBonus = Math.max(
    safeTotal,
    Math.round(Number(rosterEntry?.totalBonusXp || 0))
  );
  const boundedWeeklyBonus = Math.min(
    Math.max(0, Math.max(localWeekXp, rosterWeekXp)),
    safeTotal
  );

  return {
    weekKey: curWeek.weekKey,
    weeklyBonusXp: boundedWeeklyBonus,
    totalBonusXp: mergedTotalBonus,
  };
}

