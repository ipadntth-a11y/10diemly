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

/**
 * Splits a Vietnamese or Latin full name into accent-stripped, lowercase,
 * punctuation-free words sorted A-Z so reversed word orders
 * (e.g. "Minh Kiệt Đoàn" vs "Đoàn Minh Kiệt") produce identical token arrays.
 */
export function normalizeStudentNameTokens(name: string | undefined | null): string[] {
  const stripped = stripVietnameseAccents((name ?? '').trim()).toLowerCase();
  const cleaned = stripped.replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  return cleaned
    .split(' ')
    .filter(Boolean)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export function normalizeStudentNameTokenKey(name: string | undefined | null): string {
  return normalizeStudentNameTokens(name).join(' ');
}

export function isStrictFullNameMatch(
  a: string | undefined | null,
  b: string | undefined | null
): boolean {
  const ka = normalizeFullNameKey(a);
  const kb = normalizeFullNameKey(b);
  return Boolean(ka && kb && ka === kb);
}

export function doStudentNamesMatch(
  a: string | undefined | null,
  b: string | undefined | null,
  options?: { strictOnly?: boolean }
): boolean {
  if (isStrictFullNameMatch(a, b)) return true;
  if (options?.strictOnly) return false;
  const ta = normalizeStudentNameTokenKey(a);
  const tb = normalizeStudentNameTokenKey(b);
  return Boolean(ta && tb && ta === tb);
}

function hasVietnameseDiacritics(val: string | undefined | null): boolean {
  const raw = (val ?? '').trim();
  if (!raw) return false;
  return stripVietnameseAccents(raw) !== raw;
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
  const hasAccents = hasVietnameseDiacritics(entry.fullName) ? 0.5 : 0;
  return codeRank + notGuestId + hasPin + hasUid + hasEmail + hasAccents;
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

export function mergeRosterEntryGamificationFields(
  items: ClassRosterEntry[],
  weeklyKeyHint?: string
): Partial<ClassRosterEntry> {
  let totalXpSnapshot = 0;
  let weeklyXpSnapshot = 0;
  let levelSnapshot = 0;
  let streakSnapshot = 0;
  let equippedFrameId = '';
  let avatarConfig: ClassRosterEntry['avatarConfig'] | undefined;
  const unlockedFrameIds = new Set<string>();
  const unlockedBadgeIds = new Set<string>();
  let doubleXpCards = 0;
  const voucherMap = new Map<string, { code: string; title: string }>();
  let pinnedTitleLabel = '';
  let pinnedTitleTier: 'bronze' | 'silver' | 'gold' | undefined;
  let pinnedCertBadgeLabel = '';
  let pinnedCertBadgeTier: 'bronze' | 'silver' | 'gold' | undefined;
  let pinnedCertBadgeEmoji = '';

  for (const item of items) {
    if (typeof item.totalXpSnapshot === 'number' && item.totalXpSnapshot > totalXpSnapshot) {
      totalXpSnapshot = Math.round(item.totalXpSnapshot);
    }
    if (typeof item.levelSnapshot === 'number' && item.levelSnapshot > levelSnapshot) {
      levelSnapshot = Math.round(item.levelSnapshot);
    }
    if (typeof item.streakSnapshot === 'number' && item.streakSnapshot > streakSnapshot) {
      streakSnapshot = Math.round(item.streakSnapshot);
    }
    const itemWeek = item.weeklyKey || '';
    if (
      typeof item.weeklyXpSnapshot === 'number' &&
      (!weeklyKeyHint || !itemWeek || itemWeek === weeklyKeyHint)
    ) {
      weeklyXpSnapshot = Math.max(weeklyXpSnapshot, Math.round(item.weeklyXpSnapshot));
    }
    if (!equippedFrameId && typeof item.equippedFrameId === 'string' && item.equippedFrameId.trim()) {
      equippedFrameId = item.equippedFrameId.trim();
    }
    if (!avatarConfig && item.avatarConfig && typeof item.avatarConfig === 'object') {
      avatarConfig = item.avatarConfig;
    }
    if (Array.isArray(item.unlockedFrameIds)) {
      item.unlockedFrameIds.forEach((f) => {
        if (typeof f === 'string' && f.trim()) unlockedFrameIds.add(f.trim());
      });
    }
    if (Array.isArray(item.unlockedBadgeIds)) {
      item.unlockedBadgeIds.forEach((b) => {
        if (typeof b === 'string' && b.trim()) unlockedBadgeIds.add(b.trim());
      });
    }
    if (typeof item.doubleXpCards === 'number' && item.doubleXpCards > doubleXpCards) {
      doubleXpCards = Math.round(item.doubleXpCards);
    }
    if (Array.isArray(item.voucherSummaries)) {
      item.voucherSummaries.forEach((v) => {
        if (v && typeof v.code === 'string' && v.code.trim()) {
          voucherMap.set(v.code.trim(), {
            code: v.code.trim().slice(0, 32),
            title: clampStr(v.title || 'Phiếu thưởng', 80),
          });
        }
      });
    }
    if (!pinnedTitleLabel && typeof item.pinnedTitleLabel === 'string' && item.pinnedTitleLabel.trim()) {
      pinnedTitleLabel = clampStr(item.pinnedTitleLabel, 80);
      pinnedTitleTier = item.pinnedTitleTier;
    }
    if (!pinnedCertBadgeLabel && typeof item.pinnedCertBadgeLabel === 'string' && item.pinnedCertBadgeLabel.trim()) {
      pinnedCertBadgeLabel = clampStr(item.pinnedCertBadgeLabel, 80);
      pinnedCertBadgeTier = item.pinnedCertBadgeTier;
      pinnedCertBadgeEmoji = clampStr(item.pinnedCertBadgeEmoji, 8);
    }
  }

  return {
    ...(totalXpSnapshot > 0 ? { totalXpSnapshot } : {}),
    ...(weeklyXpSnapshot > 0 ? { weeklyXpSnapshot } : {}),
    ...(levelSnapshot > 0 ? { levelSnapshot } : {}),
    ...(streakSnapshot > 0 ? { streakSnapshot } : {}),
    ...(equippedFrameId ? { equippedFrameId } : {}),
    ...(avatarConfig ? { avatarConfig } : {}),
    ...(unlockedFrameIds.size > 0 ? { unlockedFrameIds: Array.from(unlockedFrameIds).slice(0, 10) } : {}),
    ...(unlockedBadgeIds.size > 0 ? { unlockedBadgeIds: Array.from(unlockedBadgeIds).slice(0, 15) } : {}),
    ...(doubleXpCards > 0 ? { doubleXpCards } : {}),
    ...(voucherMap.size > 0 ? { voucherSummaries: Array.from(voucherMap.values()).slice(0, 10) } : {}),
    ...(pinnedTitleLabel ? { pinnedTitleLabel } : {}),
    ...(pinnedTitleLabel && pinnedTitleTier ? { pinnedTitleTier } : {}),
    ...(pinnedCertBadgeLabel ? { pinnedCertBadgeLabel } : {}),
    ...(pinnedCertBadgeLabel && pinnedCertBadgeTier ? { pinnedCertBadgeTier } : {}),
    ...(pinnedCertBadgeLabel && pinnedCertBadgeEmoji ? { pinnedCertBadgeEmoji } : {}),
  };
}

export function deduplicateRosterEntriesByName(
  entries: ClassRosterEntry[]
): ClassRosterEntry[] {
  const groups = new Map<string, ClassRosterEntry[]>();
  entries.forEach((entry, idx) => {
    const nameKey = normalizeStudentNameTokenKey(entry.fullName);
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
    const gamificationExtra = mergeRosterEntryGamificationFields(group, resolvedWeeklyKey || undefined);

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
      ...gamificationExtra,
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
    strictNameOnly?: boolean;
  }
): ClassRosterEntry | null {
  const entries = Array.isArray(roster.studentEntries) ? roster.studentEntries : [];
  if (entries.length === 0) return null;

  const emailNorm = normalizeStudentEmail(params.email);
  const uid = (params.uid ?? '').trim();
  const entryId = (params.rosterEntryId ?? '').trim();
  const codeNorm = normalizeCodeAscii(params.studentCode);
  const strictNameNorm = normalizeFullNameKey(params.studentName);
  const tokenNameNorm = normalizeStudentNameTokenKey(params.studentName);

  const upgradeToCanonicalNameMatch = (hit: ClassRosterEntry): ClassRosterEntry => {
    if (rankStudentCodePriority(hit.studentCode) > 1) return hit;
    const hitTokenNorm = normalizeStudentNameTokenKey(hit.fullName) || tokenNameNorm;
    if (!hitTokenNorm) return hit;
    const sameNameMatches = entries.filter(
      (e) => normalizeStudentNameTokenKey(e.fullName) === hitTokenNorm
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

  if (strictNameNorm) {
    const byStrictName = entries.filter(
      (e) => normalizeFullNameKey(e.fullName) === strictNameNorm
    );
    if (byStrictName.length > 0) return pickCanonicalRosterEntry(byStrictName);
  }

  if (!params.strictNameOnly && tokenNameNorm) {
    const byTokenName = entries.filter(
      (e) => normalizeStudentNameTokenKey(e.fullName) === tokenNameNorm
    );
    if (byTokenName.length > 0) return pickCanonicalRosterEntry(byTokenName);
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
    const nameKey = normalizeStudentNameTokenKey(e.fullName);
    if (nameKey) {
      const list = byNameAll.get(nameKey);
      if (list) list.push(e);
      else byNameAll.set(nameKey, [e]);
    }
  });

  // Deduplicate input students by token-set name, keeping highest-priority code (G... first, accented Vietnamese first)
  const sortedStudents = [...students].sort((a, b) => {
    const rankDiff = rankStudentCodePriority(b.studentCode) - rankStudentCodePriority(a.studentCode);
    if (rankDiff !== 0) return rankDiff;
    const accDiff =
      (hasVietnameseDiacritics(b.fullName) ? 1 : 0) -
      (hasVietnameseDiacritics(a.fullName) ? 1 : 0);
    if (accDiff !== 0) return accDiff;
    return compareStudentsByCode(a, b);
  });

  const deduplicatedStudents: StudentRecord[] = [];
  const seenStudentNames = new Set<string>();
  const extraEmailByName = new Map<string, string>();

  for (const s of sortedStudents) {
    const nameKey = normalizeStudentNameTokenKey(s.fullName);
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
      const nameKey = normalizeStudentNameTokenKey(s.fullName);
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

      const gamificationSource = prev ? [prev, ...sameNamePrev] : sameNamePrev;
      const gamificationExtra = mergeRosterEntryGamificationFields(
        gamificationSource,
        resolvedWeeklyKey || undefined
      );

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
        ...gamificationExtra,
      };
    });

  // Preserve self-registered Google students (`gstu_*`) ONLY when their token-set name & code are not already in roster
  const extraGoogleEntries = prevEntries.filter((e) => {
    if (!e.id || !e.id.startsWith('gstu_') || matchedPrevIds.has(e.id)) return false;
    const hasLink = Boolean(e.linkedUid || getRosterEntryEmail(e));
    if (!hasLink) return false;
    const code = normalizeCodeAscii(e.studentCode);
    const nameKey = normalizeStudentNameTokenKey(e.fullName);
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
  const candidateStrictKey = normalizeFullNameKey(
    params.selectedEntry?.fullName || cleanCustomName
  );
  const candidateTokenKey = normalizeStudentNameTokenKey(
    params.selectedEntry?.fullName || cleanCustomName
  );

  // Always check matching-name entries first (strict name, then token-set name) and pick canonical entry (G... first)
  let targetIdx = -1;
  if (candidateStrictKey) {
    let bestScore = -1;
    baseEntries.forEach((e, idx) => {
      if (normalizeFullNameKey(e.fullName) === candidateStrictKey) {
        const s = entryScore(e);
        if (s > bestScore) {
          bestScore = s;
          targetIdx = idx;
        }
      }
    });
  }
  if (targetIdx < 0 && candidateTokenKey) {
    let bestScore = -1;
    baseEntries.forEach((e, idx) => {
      if (normalizeStudentNameTokenKey(e.fullName) === candidateTokenKey) {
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
      ...mergeRosterEntryGamificationFields([entry], entry.weeklyKey),
    };
    return next;
  });

  if (targetIdx >= 0) {
    const target = cleanedEntries[targetIdx];
    const boundEntry: ClassRosterEntry = {
      id: target.id,
      fullName: target.fullName,
      studentCode: target.studentCode || '',
      ...(emailNorm ? { email: emailNorm, linkedEmail: emailNorm } : {}),
      ...(uid ? { linkedUid: uid } : {}),
      ...(target.pinHash ? { pinHash: target.pinHash } : {}),
      ...(target.pinUpdatedAt ? { pinUpdatedAt: target.pinUpdatedAt } : {}),
      ...(target.pinResetRequestedAt ? { pinResetRequestedAt: target.pinResetRequestedAt } : {}),
      ...(Array.isArray(target.activeDates) && target.activeDates.length > 0 ? { activeDates: target.activeDates } : {}),
      ...(target.weeklyKey ? { weeklyKey: target.weeklyKey } : {}),
      ...(typeof target.weeklyBonusXp === 'number' && target.weeklyBonusXp > 0 ? { weeklyBonusXp: target.weeklyBonusXp } : {}),
      ...(typeof target.totalBonusXp === 'number' && target.totalBonusXp > 0 ? { totalBonusXp: target.totalBonusXp } : {}),
      ...mergeRosterEntryGamificationFields([target], target.weeklyKey),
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
    ...(emailNorm ? { email: emailNorm, linkedEmail: emailNorm } : {}),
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
