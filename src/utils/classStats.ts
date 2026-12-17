import type { ClassRoster, Classroom, StudentRecord, Submission } from '../types';
import { compareStudentsByCode } from './formatters';
import {
  deduplicateRosterEntriesByName,
  normalizeStudentEmail,
  normalizeStudentNameTokenKey,
  rankStudentCodePriority,
} from './googleStudentMatch';

export interface ClassScoreStat {
  key: string;
  className: string;
  classroomId?: string;
  joinCode?: string;
  rosterCount: number;
  submissionCount: number;
  uniqueStudentCount: number;
  avgScore10: number;
  avgRawScore: number;
  avgMaxScore: number;
  hasUniformMaxScore: boolean;
  avgPercent: number;
  highest10: number;
  lowest10: number;
  highestStudentName: string;
  lowestStudentName: string;
  passCount: number;
  passRate: number;
  avgDurationSeconds: number;
  pendingEssayCount: number;
  tiers: {
    excellent: number; // >= 8.0
    good: number;      // 6.5 - 7.99
    average: number;   // 5.0 - 6.49
    weak: number;      // < 5.0
  };
}

export function normalizeLabel(val: string | undefined | null): string {
  return (val ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizeStudentNameKey(val: string | undefined | null): string {
  return normalizeStudentNameTokenKey(val);
}

function normalizeCode(val: string | undefined | null): string {
  return (val ?? '').trim().toUpperCase();
}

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

export function findRosterForClassroom(
  classroom: Classroom,
  rosters?: ClassRoster[]
): ClassRoster | undefined {
  if (!rosters || rosters.length === 0) return undefined;
  const joinNorm = normalizeCode(classroom.joinCode);
  const nameNorm = normalizeLabel(classroom.name);
  return (
    rosters.find((r) => r.classId === classroom.id) ||
    (joinNorm ? rosters.find((r) => normalizeCode(r.joinCode) === joinNorm) : undefined) ||
    (nameNorm ? rosters.find((r) => normalizeLabel(r.className) === nameNorm) : undefined)
  );
}

/**
 * Builds the single canonical deduplicated student list for a class,
 * anchored to `classRosters` entries first (preferring G... student codes),
 * enriched with parentPhone/parentName/email from StudentRecord docs.
 */
export function canonicalRosterBaseline(
  classroom: Classroom,
  roster?: ClassRoster | null,
  fallbackStudents: StudentRecord[] = []
): StudentRecord[] {
  const byNameFallback = new Map<string, StudentRecord>();
  const byCodeFallback = new Map<string, StudentRecord>();

  const sortedFallback = [...fallbackStudents].sort((a, b) => {
    const rankDiff = rankStudentCodePriority(b.studentCode) - rankStudentCodePriority(a.studentCode);
    if (rankDiff !== 0) return rankDiff;
    return compareStudentsByCode(a, b);
  });

  for (const stu of sortedFallback) {
    const nameKey = normalizeStudentNameKey(stu.fullName);
    const codeKey = normalizeCode(stu.studentCode);
    if (nameKey) {
      const prev = byNameFallback.get(nameKey);
      if (!prev) {
        byNameFallback.set(nameKey, { ...stu });
      } else {
        if (!prev.parentPhone && stu.parentPhone) prev.parentPhone = stu.parentPhone;
        if (!prev.parentName && stu.parentName) prev.parentName = stu.parentName;
        if (!prev.email && stu.email) prev.email = stu.email;
      }
    }
    if (codeKey && !byCodeFallback.has(codeKey)) {
      byCodeFallback.set(codeKey, stu);
    }
  }

  const rawEntries = Array.isArray(roster?.studentEntries) ? roster!.studentEntries : [];
  if (rawEntries.length > 0) {
    const dedupedEntries = deduplicateRosterEntriesByName(rawEntries);
    return dedupedEntries.map((entry) => {
      const nameKey = normalizeStudentNameKey(entry.fullName);
      const codeKey = normalizeCode(entry.studentCode);
      const fb =
        (nameKey ? byNameFallback.get(nameKey) : undefined) ||
        (codeKey ? byCodeFallback.get(codeKey) : undefined);

      return {
        id: entry.id || fb?.id || `roster_${codeKey || nameKey}`,
        classId: classroom.id,
        teacherId: classroom.teacherId,
        fullName: entry.fullName.trim() || fb?.fullName || 'Học sinh',
        studentCode: normalizeCode(entry.studentCode || fb?.studentCode),
        parentPhone: fb?.parentPhone || '',
        parentName: fb?.parentName || '',
        email: normalizeStudentEmail(entry.email || entry.linkedEmail || fb?.email) || undefined,
      };
    });
  }

  return Array.from(byNameFallback.values()).sort(compareStudentsByCode);
}

export function canonicalStudentIdentityKey(params: {
  studentName?: string | null;
  studentCode?: string | null;
  className?: string | null;
  includeClass?: boolean;
  fallbackId?: string;
}): string {
  const nameKey = normalizeStudentNameKey(params.studentName);
  const codeKey = normalizeCode(params.studentCode);
  const clsKey = params.includeClass ? normalizeLabel(params.className) : '';
  const core = nameKey
    ? `name:${nameKey}`
    : codeKey
      ? `code:${codeKey}`
      : `id:${params.fallbackId || 'unknown'}`;
  return clsKey ? `${clsKey}::${core}` : core;
}

export function resolveClassForSubmission(
  sub: Submission,
  classes: Classroom[]
): Classroom | undefined {
  const joinCode = normalizeCode(sub.classJoinCode);
  if (joinCode) {
    const byJoin = classes.find((c) => normalizeCode(c.joinCode) === joinCode);
    if (byJoin) return byJoin;
  }
  const normName = normalizeLabel(sub.className);
  if (normName) {
    const byName = classes.find((c) => normalizeLabel(c.name) === normName);
    if (byName) return byName;
  }
  return undefined;
}

export function getSubmissionScore10(sub: Submission): number {
  if (!sub.maxScore || sub.maxScore <= 0) return 0;
  return (sub.totalScore / sub.maxScore) * 10;
}

export function computeClassScoreStats(
  submissions: Submission[],
  classes: Classroom[],
  options?: { includeEmptyClasses?: boolean; rosters?: ClassRoster[] }
): ClassScoreStat[] {
  const includeEmpty = options?.includeEmptyClasses ?? true;
  const groups = new Map<
    string,
    {
      key: string;
      className: string;
      classroom?: Classroom;
      subs: Submission[];
    }
  >();

  if (includeEmpty) {
    for (const cls of classes) {
      const key = `cls:${cls.id}`;
      groups.set(key, {
        key,
        className: cls.name.trim() || 'Lớp',
        classroom: cls,
        subs: [],
      });
    }
  }

  for (const sub of submissions) {
    const matched = resolveClassForSubmission(sub, classes);
    const trimmedName = (sub.className ?? '').trim();
    const key = matched
      ? `cls:${matched.id}`
      : trimmedName
        ? `name:${normalizeLabel(trimmedName)}`
        : 'unassigned';

    let entry = groups.get(key);
    if (!entry) {
      entry = {
        key,
        className: matched ? matched.name : trimmedName || 'Chưa ghi lớp',
        classroom: matched,
        subs: [],
      };
      groups.set(key, entry);
    }
    entry.subs.push(sub);
  }

  const results: ClassScoreStat[] = [];

  for (const entry of groups.values()) {
    const { subs, classroom } = entry;
    const submissionCount = subs.length;
    const matchedRoster = classroom
      ? findRosterForClassroom(classroom, options?.rosters)
      : undefined;
    const rosterCount =
      matchedRoster && Array.isArray(matchedRoster.studentEntries)
        ? deduplicateRosterEntriesByName(matchedRoster.studentEntries).length
        : classroom?.studentCount ?? 0;

    if (submissionCount === 0) {
      results.push({
        key: entry.key,
        className: entry.className,
        classroomId: classroom?.id,
        joinCode: classroom?.joinCode,
        rosterCount,
        submissionCount: 0,
        uniqueStudentCount: 0,
        avgScore10: 0,
        avgRawScore: 0,
        avgMaxScore: 10,
        hasUniformMaxScore: true,
        avgPercent: 0,
        highest10: 0,
        lowest10: 0,
        highestStudentName: '',
        lowestStudentName: '',
        passCount: 0,
        passRate: 0,
        avgDurationSeconds: 0,
        pendingEssayCount: 0,
        tiers: { excellent: 0, good: 0, average: 0, weak: 0 },
      });
      continue;
    }

    const uniqueStudents = new Set<string>();
    let sum10 = 0;
    let sumRaw = 0;
    let sumMax = 0;
    let sumDuration = 0;
    let passCount = 0;
    let scoredCount = 0;
    let pendingEssayCount = 0;
    let highest10 = -Infinity;
    let lowest10 = Infinity;
    let highestStudentName = '';
    let lowestStudentName = '';
    const maxScoreValues = new Set<number>();
    const tiers = { excellent: 0, good: 0, average: 0, weak: 0 };

    for (const s of subs) {
      const stuKey = canonicalStudentIdentityKey({
        studentName: s.studentName,
        studentCode: s.studentCode,
        fallbackId: s.id,
      });
      uniqueStudents.add(stuKey);

      const isOfflineNoScore = String(s.aiAnalysis || '').startsWith(
        '[OFFLINE_CHECK_NO_SCORE]'
      );
      if (isOfflineNoScore) {
        continue;
      }

      scoredCount++;
      const s10 = getSubmissionScore10(s);
      sum10 += s10;
      sumRaw += s.totalScore;
      sumMax += s.maxScore;
      maxScoreValues.add(Number(s.maxScore || 0));
      sumDuration += s.durationSeconds || 0;

      if (s10 >= 5) passCount++;
      if (s.status === 'pending_essay') pendingEssayCount++;

      if (s10 > highest10) {
        highest10 = s10;
        highestStudentName = s.studentName;
      }
      if (s10 < lowest10) {
        lowest10 = s10;
        lowestStudentName = s.studentName;
      }

      if (s10 >= 8) tiers.excellent++;
      else if (s10 >= 6.5) tiers.good++;
      else if (s10 >= 5) tiers.average++;
      else tiers.weak++;
    }

    const avgScore10 = scoredCount > 0 ? Number((sum10 / scoredCount).toFixed(2)) : 0;
    const avgRawScore = scoredCount > 0 ? Number((sumRaw / scoredCount).toFixed(2)) : 0;
    const avgMaxScore = scoredCount > 0 ? Number((sumMax / scoredCount).toFixed(2)) : 10;

    results.push({
      key: entry.key,
      className: entry.className,
      classroomId: classroom?.id,
      joinCode: classroom?.joinCode,
      rosterCount,
      submissionCount,
      uniqueStudentCount: uniqueStudents.size,
      avgScore10,
      avgRawScore,
      avgMaxScore,
      hasUniformMaxScore: maxScoreValues.size <= 1,
      avgPercent: Math.round(avgScore10 * 10),
      highest10: Number((highest10 === -Infinity ? 0 : highest10).toFixed(2)),
      lowest10: Number((lowest10 === Infinity ? 0 : lowest10).toFixed(2)),
      highestStudentName,
      lowestStudentName,
      passCount,
      passRate: scoredCount > 0 ? Math.round((passCount / scoredCount) * 100) : 0,
      avgDurationSeconds: scoredCount > 0 ? Math.round(sumDuration / scoredCount) : 0,
      pendingEssayCount,
      tiers,
    });
  }

  return results.sort((a, b) => {
    if (a.submissionCount > 0 && b.submissionCount === 0) return -1;
    if (a.submissionCount === 0 && b.submissionCount > 0) return 1;
    if (b.avgScore10 !== a.avgScore10) return b.avgScore10 - a.avgScore10;
    if (b.submissionCount !== a.submissionCount) return b.submissionCount - a.submissionCount;
    return a.className.localeCompare(b.className, 'vi');
  });
}

export interface StudentSubmissionScoreItem {
  submissionId: string;
  examId: string;
  examTitle: string;
  score10: number;
  rawScore: number;
  maxScore: number;
  submittedAt: unknown;
}

export function doesSubmissionMatchStudentInClass(
  sub: Submission,
  student: Pick<StudentRecord, 'fullName' | 'studentCode'>,
  classroom: Classroom
): boolean {
  const resolved = resolveClassForSubmission(sub, [classroom]);
  const sameClass =
    Boolean(resolved && resolved.id === classroom.id) ||
    normalizeLabel(sub.className) === normalizeLabel(classroom.name);
  if (!sameClass) return false;

  const stuName = normalizeStudentNameKey(student.fullName);
  const subName = normalizeStudentNameKey(sub.studentName);
  if (stuName && subName && stuName === subName) {
    return true;
  }

  const stuCode = normalizeCode(student.studentCode);
  const subCode = normalizeCode(sub.studentCode);
  if (stuCode && subCode && stuCode === subCode) {
    return true;
  }

  return false;
}

export function computeStudentPerformanceInClass(
  student: StudentRecord,
  classroom: Classroom,
  submissions: Submission[]
): {
  submissionCount: number;
  avgScore10: number | null;
  latestScore10: number | null;
  latestSubmissionId: string | null;
  attempts: StudentSubmissionScoreItem[];
} {
  const matchedSubs = submissions
    .filter((sub) => doesSubmissionMatchStudentInClass(sub, student, classroom))
    .sort((a, b) => toTimestampMs(b.submittedAt) - toTimestampMs(a.submittedAt));

  if (matchedSubs.length === 0) {
    return {
      submissionCount: 0,
      avgScore10: null,
      latestScore10: null,
      latestSubmissionId: null,
      attempts: [],
    };
  }

  const attempts: StudentSubmissionScoreItem[] = matchedSubs.map((sub) => ({
    submissionId: sub.id,
    examId: sub.examId,
    examTitle: sub.examTitle,
    score10: Number(getSubmissionScore10(sub).toFixed(2)),
    rawScore: sub.totalScore,
    maxScore: sub.maxScore,
    submittedAt: sub.submittedAt,
  }));

  const avg =
    attempts.reduce((sum, item) => sum + item.score10, 0) / attempts.length;

  return {
    submissionCount: matchedSubs.length,
    avgScore10: Number(avg.toFixed(2)),
    latestScore10: attempts[0].score10,
    latestSubmissionId: matchedSubs[0].id,
    attempts,
  };
}

export interface CanonicalClassStudentReportRow {
  student: StudentRecord;
  className: string;
  submissionCount: number;
  avgScore10: number | null;
  highestScore10: number | null;
  latestScore10: number | null;
  attempts: StudentSubmissionScoreItem[];
}

/**
 * Produces 1 consolidated report row per student in a class using `classRosters`
 * as the canonical student list and grouping all matching (className + normalized studentName)
 * submissions regardless of G.../HS.../blank/Google code.
 */
export function buildCanonicalClassReportRows(
  classroom: Classroom,
  roster: ClassRoster | null | undefined,
  fallbackStudents: StudentRecord[],
  submissions: Submission[]
): CanonicalClassStudentReportRow[] {
  const canonicalStudents = canonicalRosterBaseline(classroom, roster, fallbackStudents);
  const coveredNameKeys = new Set(
    canonicalStudents.map((s) => normalizeStudentNameKey(s.fullName)).filter(Boolean)
  );
  const coveredCodes = new Set(
    canonicalStudents.map((s) => normalizeCode(s.studentCode)).filter(Boolean)
  );

  // Merge any extra non-roster submitters in this class by normalized name
  const extraByName = new Map<string, StudentRecord>();
  for (const sub of submissions) {
    const resolved = resolveClassForSubmission(sub, [classroom]);
    const sameClass =
      Boolean(resolved && resolved.id === classroom.id) ||
      normalizeLabel(sub.className) === normalizeLabel(classroom.name);
    if (!sameClass) continue;

    const nameKey = normalizeStudentNameKey(sub.studentName);
    const codeKey = normalizeCode(sub.studentCode);
    if ((nameKey && coveredNameKeys.has(nameKey)) || (codeKey && coveredCodes.has(codeKey))) {
      continue;
    }

    const bucketKey = nameKey || (codeKey ? `code:${codeKey}` : `sub:${sub.id}`);
    const existingExtra = extraByName.get(bucketKey);
    if (!existingExtra) {
      extraByName.set(bucketKey, {
        id: `extra_${sub.id}`,
        classId: classroom.id,
        teacherId: classroom.teacherId,
        fullName: sub.studentName.trim() || 'Học sinh',
        studentCode: codeKey,
        parentPhone: sub.parentPhone || '',
        parentName: '',
      });
    } else if (
      rankStudentCodePriority(codeKey) > rankStudentCodePriority(existingExtra.studentCode)
    ) {
      existingExtra.studentCode = codeKey;
    }
  }

  const allStudents = [...canonicalStudents, ...Array.from(extraByName.values())].sort(
    compareStudentsByCode
  );

  return allStudents.map((stu) => {
    const perf = computeStudentPerformanceInClass(stu, classroom, submissions);
    const highestScore10 =
      perf.attempts.length > 0
        ? Number(Math.max(...perf.attempts.map((a) => a.score10)).toFixed(2))
        : null;
    return {
      student: stu,
      className: classroom.name,
      submissionCount: perf.submissionCount,
      avgScore10: perf.avgScore10,
      highestScore10,
      latestScore10: perf.latestScore10,
      attempts: perf.attempts,
    };
  });
}

export function exportClassStatsCsv(stats: ClassScoreStat[], filePrefix: string): void {
  const header =
    'Lớp,Sĩ số,Số bài nộp,HS đã làm,Điểm TB (thang 10),Cao nhất (/10),Thấp nhất (/10),Tỉ lệ đạt >=5 (%),Giỏi (>=8),Khá (6.5-7.9),Trung bình (5-6.4),Yếu (<5),Thời gian TB (giây)\n';
  const rows = stats
    .map((st) =>
      [
        `"${st.className.replace(/"/g, '""')}"`,
        st.rosterCount || '',
        st.submissionCount,
        st.uniqueStudentCount,
        st.submissionCount > 0 ? st.avgScore10.toFixed(2) : '',
        st.submissionCount > 0 ? st.highest10.toFixed(2) : '',
        st.submissionCount > 0 ? st.lowest10.toFixed(2) : '',
        st.submissionCount > 0 ? st.passRate : '',
        st.tiers.excellent,
        st.tiers.good,
        st.tiers.average,
        st.tiers.weak,
        st.avgDurationSeconds,
      ].join(',')
    )
    .join('\n');

  const blob = new Blob(['\uFEFF' + header + rows], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filePrefix}_thong_ke_theo_lop.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
