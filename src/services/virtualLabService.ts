import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  sanitizeEmbedUrl,
  sanitizeWorksheetQuestions,
} from '../data/physicsLabCurriculum';
import type { LabSourceKind, LabWorksheetQuestion, VirtualLabDoc } from '../types';

function clampStr(val: string | undefined | null, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function makeVirtualLabId(prefix = 'vlab'): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function normalizeDoc(raw: Record<string, unknown>, idFallback: string): VirtualLabDoc {
  const gradeRaw = String(raw.grade || '12');
  const grade: '10' | '11' | '12' =
    gradeRaw === '10' || gradeRaw === '11' ? gradeRaw : '12';
  const sourceRaw = String(raw.sourceKind || 'phet');
  const sourceKind: LabSourceKind =
    sourceRaw === 'html_url' || sourceRaw === 'html_file' || sourceRaw === 'threejs_builtin'
      ? sourceRaw
      : 'phet';

  return {
    id: clampStr(String(raw.id || idFallback), 128) || idFallback,
    teacherId: clampStr(String(raw.teacherId || ''), 128),
    grade,
    chapterId: clampStr(String(raw.chapterId || ''), 80),
    lessonId: clampStr(String(raw.lessonId || ''), 80),
    ...(raw.overrideTargetId
      ? { overrideTargetId: clampStr(String(raw.overrideTargetId), 128) }
      : {}),
    title: clampStr(String(raw.title || 'Thí nghiệm mô phỏng'), 200),
    ...(raw.shortTitle
      ? { shortTitle: clampStr(String(raw.shortTitle), 100) }
      : {}),
    sourceKind,
    ...(raw.embedUrl ? { embedUrl: sanitizeEmbedUrl(String(raw.embedUrl)).slice(0, 1000) } : {}),
    ...(raw.htmlContent ? { htmlContent: String(raw.htmlContent).slice(0, 250000) } : {}),
    ...(raw.builtinSimId ? { builtinSimId: clampStr(String(raw.builtinSimId), 80) } : {}),
    formula: clampStr(String(raw.formula || ''), 300),
    description: clampStr(String(raw.description || ''), 2000),
    xpReward:
      typeof raw.xpReward === 'number' && Number.isFinite(raw.xpReward)
        ? Math.min(Math.max(Math.round(raw.xpReward), 0), 200)
        : 30,
    isPublished: raw.isPublished !== false,
    questions: sanitizeWorksheetQuestions(raw.questions as LabWorksheetQuestion[]),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function subscribeTeacherVirtualLabs(
  teacherId: string,
  onLabs: (labs: VirtualLabDoc[]) => void
): () => void {
  if (!teacherId) {
    onLabs([]);
    return () => {};
  }

  return onSnapshot(
    query(collection(db, 'virtualLabs'), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) =>
        normalizeDoc(d.data() as Record<string, unknown>, d.id)
      );
      rows.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      onLabs(rows);
    },
    (err) => {
      console.warn('Could not subscribe teacher virtualLabs:', err);
      onLabs([]);
    }
  );
}

export async function listPublishedVirtualLabs(): Promise<VirtualLabDoc[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'virtualLabs'), where('isPublished', '==', true))
    );
    const rows = snap.docs.map((d) =>
      normalizeDoc(d.data() as Record<string, unknown>, d.id)
    );
    rows.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    return rows;
  } catch (err) {
    console.warn('Could not load published virtualLabs:', err);
    return [];
  }
}

export function subscribePublishedVirtualLabs(
  onLabs: (labs: VirtualLabDoc[]) => void
): () => void {
  return onSnapshot(
    query(collection(db, 'virtualLabs'), where('isPublished', '==', true)),
    (snap) => {
      const rows = snap.docs.map((d) =>
        normalizeDoc(d.data() as Record<string, unknown>, d.id)
      );
      rows.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      onLabs(rows);
    },
    (err) => {
      console.warn('Could not subscribe published virtualLabs:', err);
      onLabs([]);
    }
  );
}

export interface SaveVirtualLabInput {
  id?: string;
  teacherId: string;
  grade: '10' | '11' | '12';
  chapterId: string;
  lessonId: string;
  overrideTargetId?: string;
  title: string;
  shortTitle?: string;
  sourceKind: LabSourceKind;
  embedUrl?: string;
  htmlContent?: string;
  builtinSimId?: string;
  formula?: string;
  description?: string;
  xpReward?: number;
  isPublished?: boolean;
  questions: LabWorksheetQuestion[];
  isExistingDoc?: boolean;
}

export async function saveVirtualLabDoc(input: SaveVirtualLabInput): Promise<VirtualLabDoc> {
  const id = (input.id ? clampStr(input.id, 128) : makeVirtualLabId('vlab')).replace(
    /[^a-zA-Z0-9_-]/g,
    '_'
  );
  const cleanQuestions = sanitizeWorksheetQuestions(input.questions);
  const embedUrl = input.embedUrl ? sanitizeEmbedUrl(input.embedUrl).slice(0, 1000) : '';
  const htmlContent = input.htmlContent ? input.htmlContent.slice(0, 248000) : '';

  const payload: VirtualLabDoc = {
    id,
    teacherId: clampStr(input.teacherId, 128),
    grade: input.grade,
    chapterId: clampStr(input.chapterId, 80) || 'ch1_nhiet',
    lessonId: clampStr(input.lessonId, 80) || 'ch1_t2_chuyenthe',
    ...(input.overrideTargetId
      ? { overrideTargetId: clampStr(input.overrideTargetId, 128) }
      : {}),
    title: clampStr(input.title, 200) || 'Thí nghiệm mô phỏng Vật lí',
    ...(input.shortTitle
      ? { shortTitle: clampStr(input.shortTitle, 100) }
      : {}),
    sourceKind: input.sourceKind,
    ...(embedUrl ? { embedUrl } : {}),
    ...(htmlContent ? { htmlContent } : {}),
    ...(input.builtinSimId ? { builtinSimId: clampStr(input.builtinSimId, 80) } : {}),
    formula: clampStr(input.formula, 300),
    description: clampStr(input.description, 2000),
    xpReward:
      typeof input.xpReward === 'number' && Number.isFinite(input.xpReward)
        ? Math.min(Math.max(Math.round(input.xpReward), 0), 200)
        : 30,
    isPublished: input.isPublished !== false,
    questions: cleanQuestions,
  };

  try {
    const docRef = doc(db, 'virtualLabs', id);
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
      `virtualLabs/${id}`
    );
  }
}

export async function deleteVirtualLabDoc(labId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'virtualLabs', labId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `virtualLabs/${labId}`);
  }
}
