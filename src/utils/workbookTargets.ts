import type {
  ClassRoster,
  Classroom,
  WorkbookAssignment,
  WorkbookAttemptRecord,
  WorkbookPdfPart,
  WorkbookPdfProgressSummary,
  WorkbookPdfSubmission,
} from '../types';

export interface TargetClassFields {
  targetClasses?: string[];
  targetClassNames?: string[];
  targetClassJoinCodes?: string[];
  classId?: string;
  className?: string;
  classJoinCode?: string;
}

type TargetableEntity = Pick<
  WorkbookPdfPart | WorkbookAssignment,
  'classId' | 'className' | 'classJoinCode' | 'targetClasses' | 'targetClassNames' | 'targetClassJoinCodes'
>;

export function resolveTargetClassIds(
  item: TargetableEntity | null | undefined,
  classes: Classroom[] = []
): string[] {
  if (!item) return [];
  const rawIds: string[] = [];
  if (Array.isArray(item.targetClasses) && item.targetClasses.length > 0) {
    item.targetClasses.forEach((id) => {
      const clean = String(id || '').trim();
      if (clean) rawIds.push(clean);
    });
  }
  if (rawIds.length === 0 && item.classId) {
    rawIds.push(item.classId.trim());
  }
  if (rawIds.length === 0 && item.classJoinCode && classes.length > 0) {
    const codeUpper = item.classJoinCode.trim().toUpperCase();
    const matched = classes.find((c) => c.joinCode.trim().toUpperCase() === codeUpper);
    if (matched) rawIds.push(matched.id);
  }
  // Map any joinCode accidentally stored inside targetClasses back to class.id when known
  const mapped = rawIds.map((id) => {
    if (classes.some((c) => c.id === id)) return id;
    const upper = id.toUpperCase();
    const byJoin = classes.find((c) => c.joinCode.trim().toUpperCase() === upper);
    return byJoin ? byJoin.id : id;
  });
  return Array.from(new Set(mapped.filter(Boolean)));
}

export function resolveTargetClassLabels(
  item: TargetableEntity | null | undefined,
  classes: Classroom[] = []
): string[] {
  if (!item) return [];
  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const joinMap = new Map(classes.map((c) => [c.joinCode.trim().toUpperCase(), c.name]));

  if (Array.isArray(item.targetClassNames) && item.targetClassNames.length > 0) {
    const names = item.targetClassNames.map((n) => String(n || '').trim()).filter(Boolean);
    if (names.length > 0) return Array.from(new Set(names));
  }

  if (Array.isArray(item.targetClasses) && item.targetClasses.length > 0) {
    const resolved = item.targetClasses
      .map((id) => {
        const clean = String(id || '').trim();
        return classMap.get(clean) || joinMap.get(clean.toUpperCase()) || clean;
      })
      .filter(Boolean);
    if (resolved.length > 0) return Array.from(new Set(resolved));
  }

  if (item.className && item.className.trim()) return [item.className.trim()];
  if (item.classId && classMap.has(item.classId)) return [classMap.get(item.classId)!];
  if (item.classJoinCode) {
    const byJoin = joinMap.get(item.classJoinCode.trim().toUpperCase());
    return [byJoin || item.classJoinCode.trim()];
  }
  return [];
}

export function buildTargetClassFields(
  selectedClassIds: string[],
  classes: Classroom[]
): TargetClassFields {
  const uniqueIds = Array.from(
    new Set(selectedClassIds.map((s) => s.trim()).filter(Boolean))
  ).slice(0, 60);

  if (uniqueIds.length === 0) {
    return {};
  }

  const classMap = new Map(classes.map((c) => [c.id, c]));
  const matchedClasses = uniqueIds
    .map((id) => classMap.get(id))
    .filter((c): c is Classroom => Boolean(c));

  const targetClassNames = uniqueIds.map((id) => classMap.get(id)?.name || id);
  const targetClassJoinCodes = Array.from(
    new Set(matchedClasses.map((c) => c.joinCode.trim()).filter(Boolean))
  );

  const primary = matchedClasses[0];
  return {
    targetClasses: uniqueIds,
    targetClassNames,
    ...(targetClassJoinCodes.length > 0 ? { targetClassJoinCodes } : {}),
    ...(primary
      ? {
          classId: primary.id,
          className: primary.name,
          classJoinCode: primary.joinCode,
        }
      : { classId: uniqueIds[0] }),
  };
}

export function hasAnyTargetClass(item: TargetableEntity | null | undefined): boolean {
  if (!item) return false;
  if (Array.isArray(item.targetClasses) && item.targetClasses.length > 0) return true;
  if (Array.isArray(item.targetClassJoinCodes) && item.targetClassJoinCodes.length > 0) return true;
  return Boolean(item.classId || item.classJoinCode);
}

/**
 * Checks whether a student with optional classJoinCode / classId should see an assignment or PDF part.
 * Supports multi-class `targetClasses` & `targetClassJoinCodes` plus legacy single `classId`/`classJoinCode`.
 */
export function matchesStudentTargetClasses(
  item: TargetableEntity,
  classJoinCode?: string,
  classId?: string
): boolean {
  const normalizedJoin = (classJoinCode || '').trim().toUpperCase();
  const normalizedClassId = (classId || '').trim();

  if (!hasAnyTargetClass(item)) {
    // Public/link-only items are only shown in catalog when student has no bound class
    return !normalizedJoin && !normalizedClassId;
  }

  if (!normalizedJoin && !normalizedClassId) {
    return false;
  }

  const targetIds = Array.isArray(item.targetClasses)
    ? item.targetClasses.map((id) => String(id || '').trim()).filter(Boolean)
    : [];
  const targetJoins = Array.isArray(item.targetClassJoinCodes)
    ? item.targetClassJoinCodes.map((c) => String(c || '').trim().toUpperCase()).filter(Boolean)
    : [];

  if (normalizedClassId) {
    if (item.classId && item.classId.trim() === normalizedClassId) return true;
    if (targetIds.includes(normalizedClassId)) return true;
  }

  if (normalizedJoin) {
    if (item.classJoinCode && item.classJoinCode.trim().toUpperCase() === normalizedJoin) return true;
    if (targetJoins.includes(normalizedJoin)) return true;
    if (targetIds.some((id) => id.toUpperCase() === normalizedJoin)) return true;
  }

  return false;
}

export function resolveTargetRosters(
  item: TargetableEntity | null | undefined,
  rosters: ClassRoster[]
): ClassRoster[] {
  if (!item || !hasAnyTargetClass(item)) return [];
  const targetIds = new Set(
    [
      ...(Array.isArray(item.targetClasses) ? item.targetClasses : []),
      ...(item.classId ? [item.classId] : []),
    ]
      .map((s) => String(s || '').trim())
      .filter(Boolean)
  );
  const targetJoins = new Set(
    [
      ...(Array.isArray(item.targetClassJoinCodes) ? item.targetClassJoinCodes : []),
      ...(item.classJoinCode ? [item.classJoinCode] : []),
    ]
      .map((s) => String(s || '').trim().toUpperCase())
      .filter(Boolean)
  );
  const targetIdUpper = new Set(Array.from(targetIds).map((id) => id.toUpperCase()));

  return rosters.filter((r) => {
    const rId = String(r.classId || '').trim();
    const rJoin = String(r.joinCode || '').trim().toUpperCase();
    return (
      (rId && targetIds.has(rId)) ||
      (rJoin && (targetJoins.has(rJoin) || targetIdUpper.has(rJoin)))
    );
  });
}

/**
 * Normalizes attempt history for a student submission or progress summary,
 * synthesizing Attempt #1 gracefully from legacy records created before attempt tracking.
 */
export function resolveNormalizedAttempts(
  rec:
    | Pick<
        WorkbookPdfSubmission | WorkbookPdfProgressSummary,
        | 'attempts'
        | 'status'
        | 'correctCount'
        | 'totalQuestions'
        | 'accuracyPct'
        | 'submittedAtIso'
        | 'awayCount'
      >
    | null
    | undefined
): WorkbookAttemptRecord[] {
  if (!rec) return [];
  if (Array.isArray(rec.attempts) && rec.attempts.length > 0) {
    return [...rec.attempts]
      .map((a, idx) => ({
        attemptNumber:
          typeof a.attemptNumber === 'number' && Number.isFinite(a.attemptNumber) && a.attemptNumber > 0
            ? Math.floor(a.attemptNumber)
            : idx + 1,
        correctCount: Math.max(0, Math.floor(Number(a.correctCount) || 0)),
        totalQuestions: Math.max(0, Math.floor(Number(a.totalQuestions) || 0)),
        accuracyRate: Math.max(0, Math.min(100, Math.round((Number(a.accuracyRate) || 0) * 10) / 10)),
        submittedAtIso: a.submittedAtIso || rec.submittedAtIso || new Date().toISOString(),
        ...(typeof a.awayCount === 'number' && a.awayCount >= 0
          ? { awayCount: Math.floor(a.awayCount) }
          : {}),
        ...(a.status ? { status: a.status } : {}),
      }))
      .sort((a, b) => a.attemptNumber - b.attemptNumber);
  }

  if (rec.status === 'submitted') {
    const total = Math.max(0, Math.floor(Number(rec.totalQuestions) || 0));
    const correct = Math.max(0, Math.floor(Number(rec.correctCount) || 0));
    const accuracy =
      typeof rec.accuracyPct === 'number' && Number.isFinite(rec.accuracyPct)
        ? Math.max(0, Math.min(100, Math.round(rec.accuracyPct * 10) / 10))
        : total > 0
          ? Math.round((correct / total) * 1000) / 10
          : 0;
    return [
      {
        attemptNumber: 1,
        correctCount: correct,
        totalQuestions: total,
        accuracyRate: accuracy,
        submittedAtIso: rec.submittedAtIso || new Date().toISOString(),
        ...(typeof rec.awayCount === 'number' && rec.awayCount >= 0
          ? { awayCount: Math.floor(rec.awayCount) }
          : {}),
        status: 'submitted',
      },
    ];
  }

  return [];
}

export function computeAttemptSummaryStats(
  rows: Array<
    Pick<
      WorkbookPdfProgressSummary,
      | 'attempts'
      | 'attemptCount'
      | 'firstAttemptAccuracyPct'
      | 'latestAttemptAccuracyPct'
      | 'status'
      | 'correctCount'
      | 'totalQuestions'
      | 'accuracyPct'
      | 'submittedAtIso'
      | 'awayCount'
    >
  >
): {
  totalAttempts: number;
  avgFirstAttemptPct: number | null;
  avgLatestAttemptPct: number | null;
  deltaPct: number | null;
} {
  let totalAttempts = 0;
  let firstSum = 0;
  let firstCount = 0;
  let latestSum = 0;
  let latestCount = 0;

  rows.forEach((row) => {
    const attempts = resolveNormalizedAttempts(row);
    const count = attempts.length > 0 ? attempts.length : row.attemptCount || 0;
    totalAttempts += count;

    const first =
      attempts.length > 0
        ? attempts[0].accuracyRate
        : typeof row.firstAttemptAccuracyPct === 'number'
          ? row.firstAttemptAccuracyPct
          : row.status === 'submitted' && typeof row.accuracyPct === 'number'
            ? row.accuracyPct
            : null;

    const latest =
      attempts.length > 0
        ? attempts[attempts.length - 1].accuracyRate
        : typeof row.latestAttemptAccuracyPct === 'number'
          ? row.latestAttemptAccuracyPct
          : row.status === 'submitted' && typeof row.accuracyPct === 'number'
            ? row.accuracyPct
            : null;

    if (typeof first === 'number' && Number.isFinite(first)) {
      firstSum += first;
      firstCount += 1;
    }
    if (typeof latest === 'number' && Number.isFinite(latest)) {
      latestSum += latest;
      latestCount += 1;
    }
  });

  const avgFirstAttemptPct =
    firstCount > 0 ? Math.round((firstSum / firstCount) * 10) / 10 : null;
  const avgLatestAttemptPct =
    latestCount > 0 ? Math.round((latestSum / latestCount) * 10) / 10 : null;
  const deltaPct =
    avgFirstAttemptPct !== null && avgLatestAttemptPct !== null
      ? Math.round((avgLatestAttemptPct - avgFirstAttemptPct) * 10) / 10
      : null;

  return { totalAttempts, avgFirstAttemptPct, avgLatestAttemptPct, deltaPct };
}
