import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  PhysicsLifeVideo,
  PhysicsLifeVideoSourceKind,
  VideoQuizQuestion,
} from '../types';
import { sanitizeVideoHttpUrl } from '../utils/physicsLifeLocalVideos';
import { sanitizeVideoQuizList } from '../utils/videoQuizQuestions';

function clampStr(val: string | undefined | null, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function makePhysicsLifeVideoId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `plv_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function sanitizeVideoQuizQuestions(
  raw: unknown,
  maxCount = 10,
  maxDurationSec = 36000
): VideoQuizQuestion[] {
  return sanitizeVideoQuizList(raw, maxCount, maxDurationSec);
}

function normalizeVideoDoc(
  raw: Record<string, unknown>,
  idFallback: string
): PhysicsLifeVideo {
  const gradeRaw = String(raw.grade || '12');
  const grade: '10' | '11' | '12' =
    gradeRaw === '10' || gradeRaw === '11' ? gradeRaw : '12';
  const sourceRaw = String(raw.sourceKind || 'youtube');
  const sourceKind: PhysicsLifeVideoSourceKind =
    sourceRaw === 'direct_url' || sourceRaw === 'uploaded_file'
      ? sourceRaw
      : 'youtube';
  const videoUrlRaw = String(raw.videoUrl || '');
  const safeUrl =
    sourceKind === 'uploaded_file'
      ? clampStr(videoUrlRaw, 1000)
      : sanitizeVideoHttpUrl(videoUrlRaw).slice(0, 1000);

  return {
    id: clampStr(String(raw.id || idFallback), 128) || idFallback,
    teacherId: clampStr(String(raw.teacherId || ''), 128),
    grade,
    title: clampStr(String(raw.title || 'Video Vật lí & Đời sống'), 200),
    topic: clampStr(String(raw.topic || 'Đời sống'), 120),
    description: clampStr(String(raw.description || ''), 1200),
    sourceKind,
    videoUrl: safeUrl,
    durationSec:
      typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec)
        ? Math.max(0, Math.min(36000, Math.round(raw.durationSec)))
        : 0,
    xpReward:
      typeof raw.xpReward === 'number' && Number.isFinite(raw.xpReward)
        ? Math.max(0, Math.min(200, Math.round(raw.xpReward)))
        : 25,
    isPublished: raw.isPublished === true,
    questions: sanitizeVideoQuizQuestions(
      raw.questions,
      10,
      typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec) && raw.durationSec > 0
        ? raw.durationSec
        : 36000
    ),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function getTimeSortValue(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis?: unknown }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function subscribeTeacherPhysicsLifeVideos(
  teacherId: string,
  onVideos: (videos: PhysicsLifeVideo[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!teacherId) {
    onVideos([]);
    return () => {};
  }

  return onSnapshot(
    query(
      collection(db, 'physicsLifeVideos'),
      where('teacherId', '==', teacherId),
      limit(120)
    ),
    (snap) => {
      const rows = snap.docs.map((d) =>
        normalizeVideoDoc(d.data() as Record<string, unknown>, d.id)
      );
      rows.sort((a, b) => getTimeSortValue(b.createdAt) - getTimeSortValue(a.createdAt));
      onVideos(rows);
    },
    (err) => {
      console.warn('Could not subscribe teacher physicsLifeVideos:', err);
      onError?.(err);
      onVideos([]);
    }
  );
}

export function subscribePublishedPhysicsLifeVideos(
  onVideos: (videos: PhysicsLifeVideo[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    query(
      collection(db, 'physicsLifeVideos'),
      where('isPublished', '==', true),
      limit(120)
    ),
    (snap) => {
      const rows = snap.docs.map((d) =>
        normalizeVideoDoc(d.data() as Record<string, unknown>, d.id)
      );
      rows.sort((a, b) => getTimeSortValue(b.createdAt) - getTimeSortValue(a.createdAt));
      onVideos(rows);
    },
    (err) => {
      console.warn('Could not subscribe published physicsLifeVideos:', err);
      onError?.(err);
      onVideos([]);
    }
  );
}

export interface SavePhysicsLifeVideoInput {
  id?: string;
  teacherId: string;
  grade: '10' | '11' | '12';
  title: string;
  topic?: string;
  description?: string;
  sourceKind: PhysicsLifeVideoSourceKind;
  videoUrl: string;
  durationSec?: number;
  xpReward?: number;
  isPublished: boolean;
  questions: VideoQuizQuestion[];
  isExistingDoc?: boolean;
}

export async function savePhysicsLifeVideo(
  input: SavePhysicsLifeVideoInput
): Promise<PhysicsLifeVideo> {
  const id = (input.id ? clampStr(input.id, 128) : makePhysicsLifeVideoId()).replace(
    /[^a-zA-Z0-9_-]/g,
    '_'
  );
  const safeUrl =
    input.sourceKind === 'uploaded_file'
      ? clampStr(input.videoUrl || `local://${id}`, 1000)
      : sanitizeVideoHttpUrl(input.videoUrl).slice(0, 1000);

  const safeDuration =
    typeof input.durationSec === 'number' && Number.isFinite(input.durationSec)
      ? Math.max(0, Math.min(36000, Math.round(input.durationSec)))
      : 0;

  const payload: PhysicsLifeVideo = {
    id,
    teacherId: clampStr(input.teacherId, 128),
    grade: input.grade,
    title: clampStr(input.title, 200) || 'Video Vật lí & Đời sống',
    topic: clampStr(input.topic || 'Đời sống', 120),
    description: clampStr(input.description || '', 1200),
    sourceKind: input.sourceKind,
    videoUrl: safeUrl,
    durationSec: safeDuration,
    xpReward:
      typeof input.xpReward === 'number' && Number.isFinite(input.xpReward)
        ? Math.max(0, Math.min(200, Math.round(input.xpReward)))
        : 25,
    isPublished: Boolean(input.isPublished),
    questions: sanitizeVideoQuizQuestions(
      input.questions,
      10,
      safeDuration > 0 ? safeDuration : 36000
    ),
  };

  try {
    const docRef = doc(db, 'physicsLifeVideos', id);
    if (input.isExistingDoc) {
      await setDoc(
        docRef,
        {
          ...payload,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (err) {
    handleFirestoreError(
      err,
      input.isExistingDoc ? OperationType.UPDATE : OperationType.CREATE,
      `physicsLifeVideos/${id}`
    );
  }
}

export async function togglePublishPhysicsLifeVideo(
  video: PhysicsLifeVideo,
  nextPublished: boolean
): Promise<void> {
  await savePhysicsLifeVideo({
    id: video.id,
    teacherId: video.teacherId,
    grade: video.grade,
    title: video.title,
    topic: video.topic,
    description: video.description,
    sourceKind: video.sourceKind,
    videoUrl: video.videoUrl,
    durationSec: video.durationSec,
    xpReward: video.xpReward,
    isPublished: nextPublished,
    questions: video.questions,
    isExistingDoc: true,
  });
}

export async function deletePhysicsLifeVideo(videoId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'physicsLifeVideos', videoId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `physicsLifeVideos/${videoId}`);
  }
}
