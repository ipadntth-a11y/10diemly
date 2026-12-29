import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  DirectChatMessage,
  ExamDifficultyRating,
  ExamFeedback,
} from '../types';

export function sanitizeFirestoreKeyPart(raw: string, maxLen = 48): string {
  const cleaned = String(raw || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  return (cleaned || 'student').slice(0, maxLen);
}

export function buildStudentStableKey(params: {
  studentUid?: string | null;
  studentCode?: string | null;
  classJoinCode?: string | null;
  studentName?: string | null;
}): string {
  if (params.studentUid && /^[a-zA-Z0-9_-]{1,100}$/.test(params.studentUid.trim())) {
    return params.studentUid.trim();
  }
  if (params.studentCode && params.studentCode.trim()) {
    return `code_${sanitizeFirestoreKeyPart(params.studentCode, 40)}`;
  }
  const classPart = sanitizeFirestoreKeyPart(params.classJoinCode || 'gen', 16);
  const namePart = sanitizeFirestoreKeyPart(params.studentName || 'student', 40);
  return `cls_${classPart}_${namePart}`.slice(0, 96);
}

export function buildDirectThreadId(teacherId: string, studentId: string): string {
  const t = sanitizeFirestoreKeyPart(teacherId, 60);
  const s = sanitizeFirestoreKeyPart(studentId, 96);
  return `${t}__${s}`.slice(0, 175);
}

function makeDocId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${ts}_${rand}`;
}

function toTimestampMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof val === 'object') {
    const rec = val as { toMillis?: () => number; seconds?: number };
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

export function formatShortVietnameseTime(ts: unknown): string {
  const ms = toTimestampMs(ts);
  if (!ms) return 'Vừa xong';
  const d = new Date(ms);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (sameDay) return `${hh}:${mm}`;
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  return `${hh}:${mm} ${dd}/${mo}`;
}

export function getCreatedAtMs(ts: unknown): number {
  return toTimestampMs(ts);
}

export async function submitExamFeedback(input: {
  teacherId: string;
  studentId: string;
  studentName: string;
  studentCode?: string;
  className: string;
  classJoinCode?: string;
  examId: string;
  examTitle: string;
  submissionId?: string;
  score: number;
  rating: number;
  difficulty: ExamDifficultyRating;
  message?: string;
}): Promise<string> {
  const id = makeDocId('fb');
  const safeTeacherId = String(input.teacherId || '').trim();
  const safeExamId = String(input.examId || '').trim();
  if (!safeTeacherId || !safeExamId) {
    throw new Error('Thiếu thông tin giáo viên hoặc đề thi để gửi đánh giá.');
  }

  const payload: Record<string, unknown> = {
    id,
    teacherId: safeTeacherId,
    studentId: sanitizeFirestoreKeyPart(input.studentId, 110),
    studentName: String(input.studentName || 'Học sinh').trim().slice(0, 120) || 'Học sinh',
    className: String(input.className || 'Tự do').trim().slice(0, 100),
    examId: safeExamId,
    examTitle: String(input.examTitle || 'Đề thi').trim().slice(0, 200) || 'Đề thi',
    score: Number(Math.min(10, Math.max(0, Number(input.score || 0))).toFixed(2)),
    rating: Math.min(5, Math.max(1, Math.round(Number(input.rating || 5)))),
    difficulty: input.difficulty,
    message: String(input.message || '').trim().slice(0, 1000),
    readByTeacher: false,
    createdAt: serverTimestamp(),
  };

  if (input.studentCode?.trim()) {
    payload.studentCode = input.studentCode.trim().slice(0, 40);
  }
  if (input.classJoinCode?.trim()) {
    payload.classJoinCode = input.classJoinCode.trim().slice(0, 30);
  }
  if (input.submissionId?.trim()) {
    payload.submissionId = input.submissionId.trim().slice(0, 128);
  }

  const path = `examFeedbacks/${id}`;
  try {
    await setDoc(doc(db, 'examFeedbacks', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeTeacherExamFeedbacks(
  teacherId: string,
  onData: (rows: ExamFeedback[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!teacherId) return () => {};
  const path = 'examFeedbacks';
  const q = query(
    collection(db, path),
    where('teacherId', '==', teacherId),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ExamFeedback[] = snap.docs.map((d) => ({
        ...(d.data() as ExamFeedback),
        id: d.id,
      }));
      items.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
      onData(items);
    },
    (err) => {
      console.warn('subscribeTeacherExamFeedbacks error:', err);
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  );
}

export async function markExamFeedbackRead(feedbackId: string): Promise<void> {
  if (!feedbackId) return;
  const path = `examFeedbacks/${feedbackId}`;
  try {
    await updateDoc(doc(db, 'examFeedbacks', feedbackId), {
      readByTeacher: true,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function markAllExamFeedbacksRead(items: ExamFeedback[]): Promise<void> {
  const unread = items.filter((f) => !f.readByTeacher);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    unread.slice(0, 100).forEach((f) => {
      batch.update(doc(db, 'examFeedbacks', f.id), { readByTeacher: true });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'examFeedbacks');
  }
}

function sanitizeSafeMediaUrl(raw?: string): string | undefined {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > 1500) return undefined;
  if (/^https?:\/\/\S+$/i.test(trimmed) || /^\/assets\/\S+$/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

export async function sendDirectMessage(input: {
  teacherId: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  studentCode?: string;
  className: string;
  classJoinCode?: string;
  senderRole: 'student' | 'teacher';
  senderName: string;
  content: string;
  examId?: string;
  examTitle?: string;
  submissionId?: string;
  questionId?: string;
  questionIndex?: number;
  questionSnippet?: string;
  questionPrompt?: string;
  questionImageUrl?: string;
  studentAnswer?: string;
  correctAnswer?: string;
  workImageUrl?: string;
  askReason?: string;
}): Promise<string> {
  const trimmed = String(input.content || '').trim().slice(0, 2000);
  if (!trimmed) {
    throw new Error('Vui lòng nhập nội dung tin nhắn.');
  }
  const safeTeacherId = String(input.teacherId || '').trim();
  const safeStudentId = sanitizeFirestoreKeyPart(input.studentId, 110);
  if (!safeTeacherId || !safeStudentId) {
    throw new Error('Thiếu thông tin người gửi hoặc giáo viên.');
  }

  const id = makeDocId('msg');
  const threadId = buildDirectThreadId(safeTeacherId, safeStudentId);

  const payload: Record<string, unknown> = {
    id,
    threadId,
    teacherId: safeTeacherId,
    studentId: safeStudentId,
    studentName: String(input.studentName || 'Học sinh').trim().slice(0, 120) || 'Học sinh',
    className: String(input.className || 'Tự do').trim().slice(0, 100),
    senderRole: input.senderRole,
    senderName: String(input.senderName || (input.senderRole === 'teacher' ? 'Giáo viên' : 'Học sinh'))
      .trim()
      .slice(0, 120),
    content: trimmed,
    readByTeacher: input.senderRole === 'teacher',
    readByStudent: input.senderRole === 'student',
    createdAt: serverTimestamp(),
  };

  if (input.studentUid?.trim()) {
    payload.studentUid = input.studentUid.trim().slice(0, 128);
  }
  if (input.studentCode?.trim()) {
    payload.studentCode = input.studentCode.trim().slice(0, 40);
  }
  if (input.classJoinCode?.trim()) {
    payload.classJoinCode = input.classJoinCode.trim().slice(0, 30);
  }
  if (input.examId?.trim()) {
    payload.examId = input.examId.trim().slice(0, 128);
  }
  if (input.examTitle?.trim()) {
    payload.examTitle = input.examTitle.trim().slice(0, 200);
  }
  if (input.submissionId?.trim()) {
    payload.submissionId = input.submissionId.trim().slice(0, 128);
  }
  if (input.questionId?.trim()) {
    payload.questionId = input.questionId.trim().slice(0, 128);
  }
  if (typeof input.questionIndex === 'number' && Number.isInteger(input.questionIndex) && input.questionIndex >= 1) {
    payload.questionIndex = Math.min(300, input.questionIndex);
  }
  if (input.questionSnippet?.trim()) {
    payload.questionSnippet = input.questionSnippet.trim().slice(0, 300);
  }
  if (input.questionPrompt?.trim()) {
    payload.questionPrompt = input.questionPrompt.trim().slice(0, 2000);
  }
  const safeQuestionImg = sanitizeSafeMediaUrl(input.questionImageUrl);
  if (safeQuestionImg) {
    payload.questionImageUrl = safeQuestionImg;
  }
  if (input.studentAnswer?.trim()) {
    payload.studentAnswer = input.studentAnswer.trim().slice(0, 1000);
  }
  if (input.correctAnswer?.trim()) {
    payload.correctAnswer = input.correctAnswer.trim().slice(0, 1000);
  }
  const safeWorkImg = sanitizeSafeMediaUrl(input.workImageUrl);
  if (safeWorkImg) {
    payload.workImageUrl = safeWorkImg;
  }
  if (input.askReason?.trim()) {
    payload.askReason = input.askReason.trim().slice(0, 100);
  }

  const path = `messages/${id}`;
  try {
    await setDoc(doc(db, 'messages', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeThreadMessages(
  threadId: string,
  onData: (rows: DirectChatMessage[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!threadId) return () => {};
  const path = 'messages';
  const q = query(
    collection(db, path),
    where('threadId', '==', threadId),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: DirectChatMessage[] = snap.docs.map((d) => ({
        ...(d.data() as DirectChatMessage),
        id: d.id,
      }));
      items.sort((a, b) => toTimestampMs(a.createdAt) - toTimestampMs(b.createdAt));
      onData(items);
    },
    (err) => {
      console.warn('subscribeThreadMessages error:', err);
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  );
}

export function subscribeTeacherMessages(
  teacherId: string,
  onData: (rows: DirectChatMessage[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!teacherId) return () => {};
  const path = 'messages';
  const q = query(
    collection(db, path),
    where('teacherId', '==', teacherId),
    limit(300)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: DirectChatMessage[] = snap.docs.map((d) => ({
        ...(d.data() as DirectChatMessage),
        id: d.id,
      }));
      items.sort((a, b) => toTimestampMs(a.createdAt) - toTimestampMs(b.createdAt));
      onData(items);
    },
    (err) => {
      console.warn('subscribeTeacherMessages error:', err);
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  );
}

export async function markMessagesReadByTeacher(
  messages: DirectChatMessage[]
): Promise<void> {
  const unread = messages.filter((m) => m.senderRole === 'student' && !m.readByTeacher);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    unread.slice(0, 100).forEach((m) => {
      batch.update(doc(db, 'messages', m.id), { readByTeacher: true });
    });
    await batch.commit();
  } catch (err) {
    console.warn('markMessagesReadByTeacher warning:', err);
  }
}

export async function markMessagesReadByStudent(
  messages: DirectChatMessage[]
): Promise<void> {
  const unread = messages.filter((m) => m.senderRole === 'teacher' && !m.readByStudent);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    unread.slice(0, 100).forEach((m) => {
      batch.update(doc(db, 'messages', m.id), { readByStudent: true });
    });
    await batch.commit();
  } catch (err) {
    console.warn('markMessagesReadByStudent warning:', err);
  }
}

export interface AiTutorHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export async function askAiTutorChat(input: {
  userMessage: string;
  examTitle?: string;
  subject?: string;
  questionContext?: string;
  wrongQuestionsSummary?: string;
  history: AiTutorHistoryTurn[];
}): Promise<string> {
  const res = await fetch('/api/ai/tutor-chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  let data: { reply?: string; error?: string } = {};
  try {
    data = (await res.json()) as { reply?: string; error?: string };
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      data.error || `Không thể kết nối Trợ lý AI (HTTP ${res.status}).`
    );
  }
  const reply = String(data.reply || '').trim();
  if (!reply) {
    throw new Error('Trợ lý AI chưa trả về câu trả lời. Em thử hỏi lại nhé.');
  }
  return reply;
}
