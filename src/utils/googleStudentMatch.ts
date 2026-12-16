import type { ClassRoster, ClassRosterEntry, StudentRecord } from '../types';
import { compareStudentsByCode } from './formatters';

function clampStr(val: string | undefined | null, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function stripVietnameseAccents(val: string): string {
  return val
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function normalizeCodeAscii(val: string | undefined | null): string {
  return stripVietnameseAccents(val ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 40);
}

export function normalizeStudentEmail(email: string | undefined | null): string {
  return clampStr(email, 200).toLowerCase();
}

export function normalizeFullNameKey(name: string | undefined | null): string {
  return (name ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getRosterEntryEmail(entry: Pick<ClassRosterEntry, 'email' | 'linkedEmail'>): string {
  return normalizeStudentEmail(entry.email || entry.linkedEmail);
}

/**
 * Ranks student codes so canonical G... codes (e.g. G124, G140) always take priority
 * over other codes (e.g. HS...) and blank/missing codes.
 */
export function rankStudentCodePriority(code: string | undefined | null): number {
  const norm = normalizeCodeAscii(code);
  if (!norm) return 1;
  if (/^G/.test(norm)) return 3;
  return 2;
}

function entryScore(entry: ClassRosterEntry): number {
  const codeRank = rankStudentCodePriority(entry.studentCode) * 100;
  const notGuestId = entry.id && !entry.id.startsWith('gstu_') ? 10 : 0;
  const hasPin = entry.pinHash ? 4 : 0;
  const hasUid = entry.linkedUid ? 2 : 0;
  const hasEmail = getRosterEntryEmail(entry) ? 1 : 0;
  return codeRank + notGuestId + hasPin + hasUid + hasEmail;
}

export function pickCanonicalRosterEntry(entries: ClassRosterEntry[]): ClassRosterEntry | null {
  if (entries.length === 0) return null;
  let best = entries[0];
  let bestScore = entryScore(best);
  for (let i = 1; i < entries.length; i++) {
    const score = entryScore(entries[i]);
    if (score > bestScore) {
      best = entries[i];
      bestScore = score;
    }
  }
  return best;
}

export function deduplicateRosterEntriesByName(
  entries: ClassRosterEntry[]
): ClassRosterEntry[] {
  const groups = new Map<string, ClassRosterEntry[]>();
  entries.forEach((entry, idx) => {
    const nameKey = normalizeFullNameKey(entry.fullName);
    const codeKey = normalizeCodeAscii(entry.studentCode);
    const key = nameKey
      ? `name:${nameKey}`
      : codeKey
        ? `code:${codeKey}`
        : `id:${entry.id || idx}`;
    const list = groups.get(key);
    if (list) list.push(entry);
    else groups.set(key, [entry]);
  });

  const merged: ClassRosterEntry[] = [];
  groups.forEach((group) => {
    const primary = pickCanonicalRosterEntry(group)!;
    let resolvedEmail = getRosterEntryEmail(primary);
    let resolvedUid = primary.linkedUid?.trim() || '';
    let resolvedPinHash = primary.pinHash || '';
    let resolvedPinUpdatedAt = primary.pinUpdatedAt || '';
    let resolvedPinResetAt = primary.pinResetRequestedAt || '';
    let resolvedCode = normalizeCodeAscii(primary.studentCode);
    const activeDatesSet = new Set<string>(
      Array.isArray(primary.activeDates) ? primary.activeDates : []
    );
    let resolvedWeeklyKey = primary.weeklyKey || '';
    let resolvedWeeklyBonusXp = primary.weeklyBonusXp ?? 0;
    let resolvedTotalBonusXp = primary.totalBonusXp ?? 0;

    for (const item of group) {
      if (!resolvedEmail) resolvedEmail = getRosterEntryEmail(item);
      if (!resolvedUid && item.linkedUid?.trim()) resolvedUid = item.linkedUid.trim();
      if (!resolvedPinHash && item.pinHash) {
        resolvedPinHash = item.pinHash;
        resolvedPinUpdatedAt = item.pinUpdatedAt || '';
      }
      if (!resolvedPinResetAt && item.pinResetRequestedAt) {
        resolvedPinResetAt = item.pinResetRequestedAt;
      }
      const itemCode = normalizeCodeAscii(item.studentCode);
      if (rankStudentCodePriority(itemCode) > rankStudentCodePriority(resolvedCode)) {
        resolvedCode = itemCode;
      }
      if (Array.isArray(item.activeDates)) {
        item.activeDates.forEach((d) => {
          if (typeof d === 'string' && d.trim()) activeDatesSet.add(d.trim());
        });
      }
      if (item.weeklyKey && (!resolvedWeeklyKey || item.weeklyKey > resolvedWeeklyKey)) {
        resolvedWeeklyKey = item.weeklyKey;
        resolvedWeeklyBonusXp = item.weeklyBonusXp ?? 0;
      } else if (item.weeklyKey && item.weeklyKey === resolvedWeeklyKey) {
        resolvedWeeklyBonusXp = Math.max(resolvedWeeklyBonusXp, item.weeklyBonusXp ?? 0);
      }
      if (typeof item.totalBonusXp === 'number') {
        resolvedTotalBonusXp = Math.max(resolvedTotalBonusXp, item.totalBonusXp);
      }
    }
    const mergedActiveDates = Array.from(activeDatesSet).sort().slice(-14);

    merged.push({
      id: primary.id,
      fullName: clampStr(primary.fullName, 120) || 'Học sinh',
      studentCode: resolvedCode,
      ...(resolvedEmail ? { email: resolvedEmail } : {}),
      ...(resolvedUid ? { linkedUid: resolvedUid } : {}),
      ...(resolvedPinHash ? { pinHash: resolvedPinHash } : {}),
      ...(resolvedPinUpdatedAt ? { pinUpdatedAt: resolvedPinUpdatedAt } : {}),
      ...(resolvedPinResetAt ? { pinResetRequestedAt: resolvedPinResetAt } : {}),
      ...(mergedActiveDates.length > 0 ? { activeDates: mergedActiveDates } : {}),
      ...(resolvedWeeklyKey ? { weeklyKey: resolvedWeeklyKey } : {}),
      ...(resolvedWeeklyBonusXp > 0 ? { weeklyBonusXp: resolvedWeeklyBonusXp } : {}),
      ...(resolvedTotalBonusXp > 0 ? { totalBonusXp: resolvedTotalBonusXp } : {}),
    });
  });

  return merged.sort(compareStudentsByCode).slice(0, 200);
}

export function findMatchingEntryInRoster(
  roster: Pick<ClassRoster, 'studentEntries'>,
  params: {
    email?: string | null;
    uid?: string | null;
    rosterEntryId?: string | null;
    studentCode?: string | null;
    studentName?: string | null;
  }
): ClassRosterEntry | null {
  const entries = Array.isArray(roster.studentEntries) ? roster.studentEntries : [];
  if (entries.length === 0) return null;

  const emailNorm = normalizeStudentEmail(params.email);
  const uid = (params.uid ?? '').trim();
  const entryId = (params.rosterEntryId ?? '').trim();
  const codeNorm = normalizeCodeAscii(params.studentCode);
  const nameNorm = normalizeFullNameKey(params.studentName);

  const upgradeToCanonicalNameMatch = (hit: ClassRosterEntry): ClassRosterEntry => {
    if (rankStudentCodePriority(hit.studentCode) > 1) return hit;
    const hitNameNorm = normalizeFullNameKey(hit.fullName) || nameNorm;
    if (!hitNameNorm) return hit;
    const sameNameMatches = entries.filter(
      (e) => normalizeFullNameKey(e.fullName) === hitNameNorm
    );
    return pickCanonicalRosterEntry(sameNameMatches) || hit;
  };

  if (uid) {
    const byUid = entries.filter((e) => e.linkedUid === uid);
    if (byUid.length > 0) {
      return upgradeToCanonicalNameMatch(pickCanonicalRosterEntry(byUid)!);
    }
  }

  if (emailNorm) {
    const byEmail = entries.filter((e) => getRosterEntryEmail(e) === emailNorm);
    if (byEmail.length > 0) {
      return upgradeToCanonicalNameMatch(pickCanonicalRosterEntry(byEmail)!);
    }
  }

  if (entryId) {
    const byId = entries.find((e) => e.id === entryId);
    if (byId) return upgradeToCanonicalNameMatch(byId);
  }

  if (codeNorm) {
    const byCode = entries.filter((e) => normalizeCodeAscii(e.studentCode) === codeNorm);
    if (byCode.length > 0) return pickCanonicalRosterEntry(byCode);
  }

  if (nameNorm) {
    const byName = entries.filter((e) => normalizeFullNameKey(e.fullName) === nameNorm);
    if (byName.length > 0) return pickCanonicalRosterEntry(byName);
  }

  return null;
}

export function mergeRosterEntriesPreservingLinks(
  students: StudentRecord[],
  existingEntries?: ClassRosterEntry[]
): ClassRosterEntry[] {
  const prevEntries = Array.isArray(existingEntries) ? existingEntries : [];
  const byId = new Map<string, ClassRosterEntry>();
  const byCode = new Map<string, ClassRosterEntry>();
  const byNameAll = new Map<string, ClassRosterEntry[]>();

  prevEntries.forEach((e) => {
    if (e.id) byId.set(e.id, e);
    const code = normalizeCodeAscii(e.studentCode);
    if (code) {
      const existing = byCode.get(code);
      if (!existing || entryScore(e) > entryScore(existing)) {
        byCode.set(code, e);
      }
    }
    const nameKey = normalizeFullNameKey(e.fullName);
    if (nameKey) {
      const list = byNameAll.get(nameKey);
      if (list) list.push(e);
      else byNameAll.set(nameKey, [e]);
    }
  });

  // Deduplicate input students by normalized name, keeping highest-priority code (G... first)
  const sortedStudents = [...students].sort((a, b) => {
    const rankDiff = rankStudentCodePriority(b.studentCode) - rankStudentCodePriority(a.studentCode);
    if (rankDiff !== 0) return rankDiff;
    return compareStudentsByCode(a, b);
  });

  const deduplicatedStudents: StudentRecord[] = [];
  const seenStudentNames = new Set<string>();
  const extraEmailByName = new Map<string, string>();

  for (const s of sortedStudents) {
    const nameKey = normalizeFullNameKey(s.fullName);
    const sEmail = normalizeStudentEmail(s.email);
    if (nameKey) {
      if (sEmail && !extraEmailByName.has(nameKey)) {
        extraEmailByName.set(nameKey, sEmail);
      }
      if (seenStudentNames.has(nameKey)) continue;
      seenStudentNames.add(nameKey);
    }
    deduplicatedStudents.push(s);
  }

  const matchedPrevIds = new Set<string>();
  const coveredNames = new Set<string>();
  const coveredCodes = new Set<string>();

  const primaryEntries: ClassRosterEntry[] = deduplicatedStudents
    .sort(compareStudentsByCode)
    .slice(0, 200)
    .map((s) => {
      const code = normalizeCodeAscii(s.studentCode);
      const nameKey = normalizeFullNameKey(s.fullName);
      const sameNamePrev = nameKey ? byNameAll.get(nameKey) || [] : [];
      const prev =
        byId.get(s.id) ||
        (code ? byCode.get(code) : undefined) ||
        pickCanonicalRosterEntry(sameNamePrev) ||
        undefined;

      if (prev?.id) matchedPrevIds.add(prev.id);
      sameNamePrev.forEach((p) => {
        if (p.id) matchedPrevIds.add(p.id);
      });
      if (nameKey) coveredNames.add(nameKey);
      if (code) coveredCodes.add(code);

      const fallbackPrevEmail =
        sameNamePrev.map((p) => getRosterEntryEmail(p)).find(Boolean) || '';
      const fallbackPrevUid =
        sameNamePrev.map((p) => p.linkedUid?.trim() || '').find(Boolean) || '';
      const fallbackPrevPin = sameNamePrev.find((p) => Boolean(p.pinHash));

      const resolvedEmail =
        normalizeStudentEmail(s.email) ||
        (nameKey ? extraEmailByName.get(nameKey) || '' : '') ||
        (prev ? getRosterEntryEmail(prev) : '') ||
        fallbackPrevEmail;
      const resolvedUid = prev?.linkedUid?.trim() || fallbackPrevUid || '';
      const pinHash = prev?.pinHash || fallbackPrevPin?.pinHash;
      const pinUpdatedAt = prev?.pinUpdatedAt || fallbackPrevPin?.pinUpdatedAt;
      const pinResetRequestedAt =
        prev?.pinResetRequestedAt || fallbackPrevPin?.pinResetRequestedAt;
      const activeDatesSet = new Set<string>(
        Array.isArray(prev?.activeDates) ? prev!.activeDates! : []
      );
      sameNamePrev.forEach((p) => {
        if (Array.isArray(p.activeDates)) {
          p.activeDates.forEach((d) => {
            if (typeof d === 'string' && d.trim()) activeDatesSet.add(d.trim());
          });
        }
      });
      const mergedActiveDates = Array.from(activeDatesSet).sort().slice(-14);
      let resolvedWeeklyKey = prev?.weeklyKey || '';
      let resolvedWeeklyBonusXp = prev?.weeklyBonusXp ?? 0;
      let resolvedTotalBonusXp = prev?.totalBonusXp ?? 0;
      sameNamePrev.forEach((p) => {
        if (p.weeklyKey && (!resolvedWeeklyKey || p.weeklyKey > resolvedWeeklyKey)) {
          resolvedWeeklyKey = p.weeklyKey;
          resolvedWeeklyBonusXp = p.weeklyBonusXp ?? 0;
        } else if (p.weeklyKey && p.weeklyKey === resolvedWeeklyKey) {
          resolvedWeeklyBonusXp = Math.max(resolvedWeeklyBonusXp, p.weeklyBonusXp ?? 0);
        }
        if (typeof p.totalBonusXp === 'number') {
          resolvedTotalBonusXp = Math.max(resolvedTotalBonusXp, p.totalBonusXp);
        }
      });

      return {
        id: s.id,
        fullName: clampStr(s.fullName, 120) || 'Học sinh',
        studentCode: code,
        ...(resolvedEmail ? { email: resolvedEmail } : {}),
        ...(resolvedUid ? { linkedUid: resolvedUid } : {}),
        ...(pinHash ? { pinHash } : {}),
        ...(pinUpdatedAt ? { pinUpdatedAt } : {}),
        ...(pinResetRequestedAt ? { pinResetRequestedAt } : {}),
        ...(mergedActiveDates.length > 0 ? { activeDates: mergedActiveDates } : {}),
        ...(resolvedWeeklyKey ? { weeklyKey: resolvedWeeklyKey } : {}),
        ...(resolvedWeeklyBonusXp > 0 ? { weeklyBonusXp: resolvedWeeklyBonusXp } : {}),
        ...(resolvedTotalBonusXp > 0 ? { totalBonusXp: resolvedTotalBonusXp } : {}),
      };
    });

  // Preserve self-registered Google students (`gstu_*`) ONLY when their normalized name & code are not already in roster
  const extraGoogleEntries = prevEntries.filter((e) => {
    if (!e.id || !e.id.startsWith('gstu_') || matchedPrevIds.has(e.id)) return false;
    const hasLink = Boolean(e.linkedUid || getRosterEntryEmail(e));
    if (!hasLink) return false;
    const code = normalizeCodeAscii(e.studentCode);
    const nameKey = normalizeFullNameKey(e.fullName);
    if (code && coveredCodes.has(code)) return false;
    if (nameKey && coveredNames.has(nameKey)) return false;
    return true;
  });

  return [...primaryEntries, ...extraGoogleEntries].slice(0, 200);
}

export function applyStudentBindingToEntries(
  existingEntries: ClassRosterEntry[],
  params: {
    uid: string;
    email: string;
    selectedEntry?: ClassRosterEntry | null;
    customFullName?: string;
    newEntryId: string;
  }
): { entries: ClassRosterEntry[]; boundEntry: ClassRosterEntry } {
  const emailNorm = normalizeStudentEmail(params.email);
  const uid = params.uid.trim();
  const baseEntries = Array.isArray(existingEntries) ? [...existingEntries] : [];

  const cleanCustomName = clampStr(params.customFullName, 120);
  const candidateNameKey = normalizeFullNameKey(
    params.selectedEntry?.fullName || cleanCustomName
  );

  // Always check all matching-name entries first and pick the highest-ranked canonical entry (G... > other code > blank)
  let targetIdx = -1;
  if (candidateNameKey) {
    let bestScore = -1;
    baseEntries.forEach((e, idx) => {
      if (normalizeFullNameKey(e.fullName) === candidateNameKey) {
        const s = entryScore(e);
        if (s > bestScore) {
          bestScore = s;
          targetIdx = idx;
        }
      }
    });
  }

  if (targetIdx < 0 && params.selectedEntry) {
    targetIdx = baseEntries.findIndex((e) => e.id === params.selectedEntry!.id);
    if (targetIdx < 0 && params.selectedEntry.studentCode) {
      const targetCode = normalizeCodeAscii(params.selectedEntry.studentCode);
      targetIdx = baseEntries.findIndex(
        (e) => normalizeCodeAscii(e.studentCode) === targetCode
      );
    }
  }

  // Clear previous link from any other row belonging to the same uid/email inside this roster
  const cleanedEntries = baseEntries.map((entry, idx) => {
    if (idx === targetIdx) return entry;
    const sameUid = Boolean(uid && entry.linkedUid === uid);
    const sameEmail = Boolean(emailNorm && getRosterEntryEmail(entry) === emailNorm);
    if (!sameUid && !sameEmail) return entry;
    const next: ClassRosterEntry = {
      id: entry.id,
      fullName: entry.fullName,
      studentCode: entry.studentCode,
      ...(entry.pinHash ? { pinHash: entry.pinHash } : {}),
      ...(entry.pinUpdatedAt ? { pinUpdatedAt: entry.pinUpdatedAt } : {}),
      ...(entry.pinResetRequestedAt ? { pinResetRequestedAt: entry.pinResetRequestedAt } : {}),
      ...(Array.isArray(entry.activeDates) && entry.activeDates.length > 0 ? { activeDates: entry.activeDates } : {}),
      ...(entry.weeklyKey ? { weeklyKey: entry.weeklyKey } : {}),
      ...(typeof entry.weeklyBonusXp === 'number' && entry.weeklyBonusXp > 0 ? { weeklyBonusXp: entry.weeklyBonusXp } : {}),
      ...(typeof entry.totalBonusXp === 'number' && entry.totalBonusXp > 0 ? { totalBonusXp: entry.totalBonusXp } : {}),
    };
    return next;
  });

  if (targetIdx >= 0) {
    const target = cleanedEntries[targetIdx];
    const boundEntry: ClassRosterEntry = {
      id: target.id,
      fullName: target.fullName,
      studentCode: target.studentCode || '',
      ...(emailNorm ? { email: emailNorm } : {}),
      ...(uid ? { linkedUid: uid } : {}),
      ...(target.pinHash ? { pinHash: target.pinHash } : {}),
      ...(target.pinUpdatedAt ? { pinUpdatedAt: target.pinUpdatedAt } : {}),
      ...(target.pinResetRequestedAt ? { pinResetRequestedAt: target.pinResetRequestedAt } : {}),
      ...(Array.isArray(target.activeDates) && target.activeDates.length > 0 ? { activeDates: target.activeDates } : {}),
      ...(target.weeklyKey ? { weeklyKey: target.weeklyKey } : {}),
      ...(typeof target.weeklyBonusXp === 'number' && target.weeklyBonusXp > 0 ? { weeklyBonusXp: target.weeklyBonusXp } : {}),
      ...(typeof target.totalBonusXp === 'number' && target.totalBonusXp > 0 ? { totalBonusXp: target.totalBonusXp } : {}),
    };
    cleanedEntries[targetIdx] = boundEntry;
    return {
      entries: cleanedEntries.slice(0, 200),
      boundEntry,
    };
  }

  const finalName =
    clampStr(params.selectedEntry?.fullName || cleanCustomName, 120) || 'Học sinh';
  const boundEntry: ClassRosterEntry = {
    id: params.selectedEntry?.id || params.newEntryId,
    fullName: finalName,
    studentCode: normalizeCodeAscii(params.selectedEntry?.studentCode || ''),
    ...(emailNorm ? { email: emailNorm } : {}),
    ...(uid ? { linkedUid: uid } : {}),
  };

  if (cleanedEntries.length < 200) {
    cleanedEntries.push(boundEntry);
  }

  return {
    entries: cleanedEntries.slice(0, 200),
    boundEntry,
  };
}
