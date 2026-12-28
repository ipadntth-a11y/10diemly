import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CANONICAL_CURRICULUM_TRACKS,
  getGradeFromTrackId,
} from '../data/curriculumTracks';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CompetencySnapshotDoc,
  CurriculumTrack,
  GradeKey,
  GradeTrackId,
  StudentCompetencyTrack,
  XpProfile,
} from '../types';
import {
  computeCompetencyFlags,
  createInitialCompetencyTrack,
  normalizeLoadedCompetencyTrack,
  resolveXpProfile,
} from '../utils/competencyTrack';

const TRACKS_COLLECTION = 'curriculumTracks';
const SNAPSHOTS_COLLECTION = 'competencySnapshots';
const LOCAL_COMPETENCY_PREFIX = 'diem10_competency_track_v1_';

function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (cleaned || fallback).slice(0, 120);
}

function stripUndefined<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return val;
}

export function buildCompetencySnapshotId(teacherId: string, studentUid: string, grade: GradeKey): string {
  return sanitizeId(`${teacherId}__${studentUid}__${grade}`, 'comp_snap').slice(0, 120);
}

export function loadLocalCompetencyTrack(
  studentKey: string,
  trackId: GradeTrackId
): StudentCompetencyTrack | null {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_COMPETENCY_PREFIX}${studentKey}_${trackId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentCompetencyTrack;
    return parsed && parsed.trackId === trackId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLocalCompetencyTrack(
  studentKey: string,
  track: StudentCompetencyTrack
): void {
  try {
    window.localStorage.setItem(
      `${LOCAL_COMPETENCY_PREFIX}${studentKey}_${track.trackId}`,
      JSON.stringify(track)
    );
  } catch {
    // ignore localStorage quota errors
  }
}

export async function loadCurriculumTrack(trackId: GradeTrackId): Promise<CurriculumTrack> {
  const canonical = CANONICAL_CURRICULUM_TRACKS[trackId];
  const path = `${TRACKS_COLLECTION}/${trackId}`;
  try {
    const snap = await getDoc(doc(db, TRACKS_COLLECTION, trackId));
    if (snap.exists()) {
      const data = snap.data() as CurriculumTrack;
      if (Array.isArray(data.nodes) && data.nodes.length > 0) {
        return {
          ...canonical,
          ...data,
          trackId,
        };
      }
    }
  } catch (err) {
    console.warn('Could not load curriculumTrack from Firestore, using canonical seed:', path, err);
  }
  return canonical;
}

export async function saveCurriculumTrackForTeacher(
  teacherId: string,
  track: CurriculumTrack
): Promise<void> {
  const trackId = sanitizeId(track.trackId, 'VL12_2026_2027') as GradeTrackId;
  const path = `${TRACKS_COLLECTION}/${trackId}`;
  const docRef = doc(db, TRACKS_COLLECTION, trackId);
  const existingSnap = await getDoc(docRef);

  const payload = stripUndefined({
    trackId,
    grade: track.grade,
    academicYear: String(track.academicYear || '2026-2027').slice(0, 30),
    title: String(track.title || '').slice(0, 200),
    diagnosticExamId: sanitizeId(track.diagnosticExamId || `DIAG_${trackId}`, 'DIAG').slice(0, 120),
    diagnosticDurationMinutes: Math.max(5, Math.min(180, Math.round(track.diagnosticDurationMinutes || 20))),
    diagnosticMaxAwayCount: Math.max(1, Math.min(10, Math.round(track.diagnosticMaxAwayCount || 3))),
    expectedNodeOrder: Math.max(1, Math.min(50, Math.round(track.expectedNodeOrder || 1))),
    unlockThresholdPct: Math.max(10, Math.min(100, Math.round(track.unlockThresholdPct || 70))),
    nodes: track.nodes.slice(0, 30).map((n, idx) => ({
      nodeId: sanitizeId(n.nodeId, `N${idx + 1}`).slice(0, 64),
      order: Math.max(1, Math.round(n.order || idx + 1)),
      title: String(n.title || '').slice(0, 160),
      chapter: String(n.chapter || '').slice(0, 80),
      lessonRange: String(n.lessonRange || '').slice(0, 80),
      ...(n.pageRange ? { pageRange: String(n.pageRange).slice(0, 40) } : {}),
      questionTagIds: (n.questionTagIds || []).slice(0, 40).map((t) => String(t).slice(0, 48)),
      unlockThresholdPct: Math.max(10, Math.min(100, Math.round(n.unlockThresholdPct || 70))),
    })),
    teacherId: sanitizeId(teacherId, 'teacher'),
    isPublished: track.isPublished !== false,
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        grade: payload.grade,
        academicYear: payload.academicYear,
        title: payload.title,
        diagnosticExamId: payload.diagnosticExamId,
        diagnosticDurationMinutes: payload.diagnosticDurationMinutes,
        diagnosticMaxAwayCount: payload.diagnosticMaxAwayCount,
        expectedNodeOrder: payload.expectedNodeOrder,
        unlockThresholdPct: payload.unlockThresholdPct,
        nodes: payload.nodes,
        isPublished: payload.isPublished,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(
      err,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function loadStudentCompetencyState(params: {
  studentUid?: string | null;
  studentKey: string;
  track: CurriculumTrack;
  xpProfile: XpProfile;
}): Promise<StudentCompetencyTrack> {
  const { studentUid, studentKey, track, xpProfile } = params;
  const local = loadLocalCompetencyTrack(studentKey, track.trackId);

  if (!studentUid) {
    return local
      ? normalizeLoadedCompetencyTrack(local, track, xpProfile)
      : createInitialCompetencyTrack(track);
  }

  const userPath = `users/${studentUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', studentUid));
    if (snap.exists()) {
      const data = snap.data() as { competencyTrack?: StudentCompetencyTrack };
      if (data.competencyTrack && data.competencyTrack.trackId === track.trackId) {
        const normalized = normalizeLoadedCompetencyTrack(data.competencyTrack, track, xpProfile);
        saveLocalCompetencyTrack(studentKey, normalized);
        return normalized;
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  return local
    ? normalizeLoadedCompetencyTrack(local, track, xpProfile)
    : createInitialCompetencyTrack(track);
}

export async function persistStudentCompetencyState(params: {
  studentUid?: string | null;
  studentKey: string;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  teacherId?: string | null;
  track: CurriculumTrack;
  competencyTrack: StudentCompetencyTrack;
  xpProfile: XpProfile;
}): Promise<StudentCompetencyTrack> {
  const {
    studentUid,
    studentKey,
    studentName,
    studentCode,
    classJoinCode,
    teacherId,
    track,
    competencyTrack,
    xpProfile,
  } = params;

  const cleanXp = resolveXpProfile(xpProfile.totalXp, xpProfile.streakDays);
  const cleanCompetency: StudentCompetencyTrack = stripUndefined({
    trackId: track.trackId,
    diagnosticStatus: competencyTrack.diagnosticStatus,
    diagnosticCompletedAt: competencyTrack.diagnosticCompletedAt || null,
    diagnosticAwayCount: Math.max(
      0,
      Math.min(500, Math.floor(Number(competencyTrack.diagnosticAwayCount) || 0))
    ),
    diagnosticAutoSubmitted: Boolean(competencyTrack.diagnosticAutoSubmitted),
    diagnosticScoreByNode: competencyTrack.diagnosticScoreByNode || {},
    currentNodeId: competencyTrack.currentNodeId || track.nodes[0]?.nodeId || '',
    unlockedNodeIds: Array.from(new Set(competencyTrack.unlockedNodeIds || [])).slice(0, 30),
    masteredNodeIds: Array.from(new Set(competencyTrack.masteredNodeIds || [])).slice(0, 30),
    provisionalNodeIds: Array.from(new Set(competencyTrack.provisionalNodeIds || [])).slice(0, 30),
    remediationQueue: Array.from(new Set(competencyTrack.remediationQueue || [])).slice(0, 80),
    flags: computeCompetencyFlags(competencyTrack, cleanXp, track),
    checkpointScoresByNode: competencyTrack.checkpointScoresByNode || {},
    miniCheckScoresByNode: competencyTrack.miniCheckScoresByNode || {},
  });

  saveLocalCompetencyTrack(studentKey, cleanCompetency);

  if (!studentUid) {
    return cleanCompetency;
  }

  const userPath = `users/${studentUid}`;
  try {
    await updateDoc(doc(db, 'users', studentUid), {
      xpProfile: stripUndefined(cleanXp),
      competencyTrack: stripUndefined(cleanCompetency),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not persist competencyTrack to users profile:', userPath, err);
  }

  const cleanTeacherId = teacherId ? sanitizeId(teacherId, '') : '';
  if (cleanTeacherId) {
    const grade = getGradeFromTrackId(track.trackId);
    const snapId = buildCompetencySnapshotId(cleanTeacherId, studentUid, grade);
    const snapPath = `${SNAPSHOTS_COLLECTION}/${snapId}`;
    const snapRef = doc(db, SNAPSHOTS_COLLECTION, snapId);
    try {
      const existingSnap = await getDoc(snapRef);
      const basePayload = stripUndefined({
        id: snapId,
        teacherId: cleanTeacherId,
        studentUid: sanitizeId(studentUid, studentUid),
        studentName: String(studentName || 'Học sinh').trim().slice(0, 120) || 'Học sinh',
        ...(studentCode ? { studentCode: String(studentCode).trim().slice(0, 40) } : {}),
        ...(classJoinCode ? { classJoinCode: sanitizeId(classJoinCode, '').slice(0, 30) } : {}),
        grade,
        xpProfile: stripUndefined(cleanXp),
        competencyTrack: stripUndefined(cleanCompetency),
        updatedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      if (existingSnap.exists()) {
        await updateDoc(snapRef, {
          studentName: basePayload.studentName,
          ...(basePayload.studentCode !== undefined ? { studentCode: basePayload.studentCode } : {}),
          ...(basePayload.classJoinCode !== undefined
            ? { classJoinCode: basePayload.classJoinCode }
            : {}),
          xpProfile: basePayload.xpProfile,
          competencyTrack: basePayload.competencyTrack,
          updatedAtIso: basePayload.updatedAtIso,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(snapRef, {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, snapPath);
    }
  }

  return cleanCompetency;
}

export function subscribeTeacherCompetencySnapshots(
  teacherId: string,
  onData: (rows: CompetencySnapshotDoc[]) => void
): () => void {
  if (!teacherId) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, SNAPSHOTS_COLLECTION),
    where('teacherId', '==', teacherId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as CompetencySnapshotDoc);
      rows.sort((a, b) => (b.updatedAtIso || '').localeCompare(a.updatedAtIso || ''));
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, SNAPSHOTS_COLLECTION);
    }
  );
}
