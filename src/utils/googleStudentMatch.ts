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

  if (uid) {
    const byUid = entries.find((e) => e.linkedUid === uid);
    if (byUid) return byUid;
  }

  if (emailNorm) {
    const byEmail = entries.find((e) => getRosterEntryEmail(e) === emailNorm);
    if (byEmail) return byEmail;
  }

  if (entryId) {
    const byId = entries.find((e) => e.id === entryId);
    if (byId) return byId;
  }

  if (codeNorm) {
    const byCode = entries.find((e) => normalizeCodeAscii(e.studentCode) === codeNorm);
    if (byCode) return byCode;
  }

  if (nameNorm) {
    const byName = entries.find((e) => normalizeFullNameKey(e.fullName) === nameNorm);
    if (byName) return byName;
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
  const byName = new Map<string, ClassRosterEntry>();

  prevEntries.forEach((e) => {
    if (e.id) byId.set(e.id, e);
    const code = normalizeCodeAscii(e.studentCode);
    if (code) byCode.set(code, e);
    const nameKey = normalizeFullNameKey(e.fullName);
    if (nameKey && !byName.has(nameKey)) byName.set(nameKey, e);
  });

  const matchedPrevIds = new Set<string>();
  const coveredNames = new Set<string>();
  const coveredCodes = new Set<string>();

  const primaryEntries: ClassRosterEntry[] = [...students]
    .sort(compareStudentsByCode)
    .slice(0, 200)
    .map((s) => {
      const code = normalizeCodeAscii(s.studentCode);
      const nameKey = normalizeFullNameKey(s.fullName);
      const prev =
        byId.get(s.id) ||
        (code ? byCode.get(code) : undefined) ||
        (nameKey ? byName.get(nameKey) : undefined);

      if (prev?.id) matchedPrevIds.add(prev.id);
      if (nameKey) coveredNames.add(nameKey);
      if (code) coveredCodes.add(code);

      const resolvedEmail =
        normalizeStudentEmail(s.email) || (prev ? getRosterEntryEmail(prev) : '');
      const resolvedUid = prev?.linkedUid?.trim() || '';

      return {
        id: s.id,
        fullName: clampStr(s.fullName, 120) || 'Học sinh',
        studentCode: code,
        ...(resolvedEmail ? { email: resolvedEmail } : {}),
        ...(resolvedUid ? { linkedUid: resolvedUid } : {}),
        ...(prev?.pinHash ? { pinHash: prev.pinHash } : {}),
        ...(prev?.pinUpdatedAt ? { pinUpdatedAt: prev.pinUpdatedAt } : {}),
        ...(prev?.pinResetRequestedAt ? { pinResetRequestedAt: prev.pinResetRequestedAt } : {}),
      };
    });

  // Preserve self-registered Google students (`gstu_*`) not yet in Teacher's StudentRecord subcollection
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

  // Identify target index: explicit selectedEntry first, else matching name in roster
  let targetIdx = -1;
  if (params.selectedEntry) {
    targetIdx = baseEntries.findIndex((e) => e.id === params.selectedEntry!.id);
    if (targetIdx < 0 && params.selectedEntry.studentCode) {
      const targetCode = normalizeCodeAscii(params.selectedEntry.studentCode);
      targetIdx = baseEntries.findIndex(
        (e) => normalizeCodeAscii(e.studentCode) === targetCode
      );
    }
  }

  const cleanCustomName = clampStr(params.customFullName, 120);
  if (targetIdx < 0 && cleanCustomName) {
    const customNameKey = normalizeFullNameKey(cleanCustomName);
    targetIdx = baseEntries.findIndex(
      (e) => normalizeFullNameKey(e.fullName) === customNameKey
    );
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
