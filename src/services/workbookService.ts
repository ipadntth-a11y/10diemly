import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  buildDefaultVatLi12Chuong3WorkbookBook,
  CHAPTER3_PDF_URL,
  CHAPTER3_TOTAL_PAGES,
  countAnsweredWorkbookQuestions,
  DEFAULT_WORKBOOK_BOOK_ID,
  VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS,
} from '../data/vatLi12Chuong3WorkbookSample';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  StudentWorkbookDoc,
  WorkbookAnswerRecord,
  WorkbookAssignment,
  WorkbookAssignmentMode,
  WorkbookAttemptRecord,
  WorkbookBook,
  WorkbookModeHistoryEntry,
  WorkbookPdfPart,
  WorkbookPdfPartAttemptMode,
  WorkbookPdfProgressSummary,
  WorkbookPdfSubmission,
  WorkbookPdfSubmissionStatus,
  WorkbookProgressSummary,
  WorkbookQuestion,
  WorkbookQuestionOutcomeSummary,
} from '../types';
import {
  buildDefaultAssignmentPolicy,
  computeModeScoresSummary,
  computeWorkbookSummary,
} from '../utils/workbookGrading';
import {
  matchesStudentTargetClasses,
  resolveNormalizedAttempts,
} from '../utils/workbookTargets';

const BOOKS_COLLECTION = 'workbookBooks';
const ASSIGNMENTS_COLLECTION = 'workbookAssignments';
const PROGRESS_COLLECTION = 'workbookProgress';
const PDF_PARTS_COLLECTION = 'workbookPdfParts';
const PDF_PROGRESS_COLLECTION = 'workbookPdfProgress';

function sanitizeId(raw: string, fallback: string = 'item'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (cleaned || fallback).slice(0, 120);
}

/**
 * Strips `undefined` keys recursively so Firestore setDoc never rejects undefined properties.
 */
function stripUndefined<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(val as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    });
    return out as T;
  }
  return val;
}

function isCanonicalChapter3BookId(bookId?: string | null): boolean {
  if (!bookId) return false;
  return bookId === DEFAULT_WORKBOOK_BOOK_ID || bookId.startsWith(`${DEFAULT_WORKBOOK_BOOK_ID}_`);
}

function isPendingOrEmptyAnswerKey(answerKey: WorkbookQuestion['answerKey']): boolean {
  if (Array.isArray(answerKey)) return answerKey.length === 0;
  const s = String(answerKey ?? '').trim();
  return !s || s.toUpperCase() === 'PENDING';
}

export function upgradeCanonicalChapter3Book(book: WorkbookBook): WorkbookBook {
  if (!isCanonicalChapter3BookId(book.id)) {
    return book;
  }

  const existingById = new Map<string, WorkbookQuestion>();
  (book.questions || []).forEach((q) => {
    if (q && q.id) existingById.set(q.id, q);
  });

  const merged: WorkbookQuestion[] = [];
  const canonicalIds = new Set<string>();

  for (const canonical of VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS) {
    canonicalIds.add(canonical.id);
    const existing = existingById.get(canonical.id);
    if (!existing) {
      merged.push(canonical);
      continue;
    }
    const useCanonicalKey = isPendingOrEmptyAnswerKey(existing.answerKey);
    merged.push({
      ...canonical,
      ...existing,
      answerKey: useCanonicalKey ? canonical.answerKey : existing.answerKey,
      tolerance:
        typeof existing.tolerance === 'number' && Number.isFinite(existing.tolerance)
          ? existing.tolerance
          : canonical.tolerance,
      unit: existing.unit && existing.unit.trim() ? existing.unit : canonical.unit,
      explanation:
        existing.explanation && existing.explanation.trim()
          ? existing.explanation
          : canonical.explanation,
    });
  }

  // Keep any teacher-added custom questions not in the canonical bank
  (book.questions || []).forEach((q) => {
    if (q && q.id && !canonicalIds.has(q.id)) {
      merged.push(q);
    }
  });

  return {
    ...book,
    pdfUrl: book.pdfUrl || CHAPTER3_PDF_URL,
    totalPages: Math.max(book.totalPages || 0, CHAPTER3_TOTAL_PAGES),
    questions: merged,
    questionCount: merged.length,
  };
}

export async function syncDefaultChapter3BookWithOfficialKeys(
  teacherId: string
): Promise<WorkbookBook> {
  const bookId = sanitizeId(
    `${DEFAULT_WORKBOOK_BOOK_ID}_${teacherId.slice(0, 10)}`,
    DEFAULT_WORKBOOK_BOOK_ID
  );
  const path = `${BOOKS_COLLECTION}/${bookId}`;
  try {
    const ref = doc(db, BOOKS_COLLECTION, bookId);
    const snap = await getDoc(ref);
    const baseBook = snap.exists()
      ? upgradeCanonicalChapter3Book({ ...(snap.data() as WorkbookBook), id: bookId, teacherId })
      : { ...buildDefaultVatLi12Chuong3WorkbookBook(teacherId), id: bookId, teacherId };

    const questions = (baseBook.questions || []).slice(0, 500);
    const payload = stripUndefined({
      ...baseBook,
      id: bookId,
      teacherId,
      pdfUrl: baseBook.pdfUrl || CHAPTER3_PDF_URL,
      totalPages: Math.max(baseBook.totalPages || 0, CHAPTER3_TOTAL_PAGES),
      questions,
      questionCount: questions.length,
      isPublished: true,
      createdAt: snap.exists() ? snap.data().createdAt || serverTimestamp() : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
    return { ...baseBook, id: bookId, teacherId, questions, questionCount: questions.length };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function ensureSampleWorkbookBookForTeacher(teacherId: string): Promise<WorkbookBook> {
  const bookId = sanitizeId(`${DEFAULT_WORKBOOK_BOOK_ID}_${teacherId.slice(0, 10)}`, DEFAULT_WORKBOOK_BOOK_ID);
  const path = `${BOOKS_COLLECTION}/${bookId}`;
  try {
    const ref = doc(db, BOOKS_COLLECTION, bookId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = { ...(snap.data() as WorkbookBook), id: bookId };
      const stats = countAnsweredWorkbookQuestions(existing.questions || []);
      const needsSync =
        (existing.questions?.length || 0) < VAT_LI_12_CHUONG_3_SAMPLE_QUESTIONS.length ||
        stats.pendingCount > 0;
      if (needsSync) {
        return await syncDefaultChapter3BookWithOfficialKeys(teacherId);
      }
      return upgradeCanonicalChapter3Book(existing);
    }
    const sample = buildDefaultVatLi12Chuong3WorkbookBook(teacherId);
    const payload = stripUndefined({
      ...sample,
      id: bookId,
      teacherId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
    return { ...sample, id: bookId, teacherId };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeTeacherWorkbookBooks(
  teacherId: string,
  callback: (books: WorkbookBook[]) => void
): () => void {
  const q = query(
    collection(db, BOOKS_COLLECTION),
    where('teacherId', '==', teacherId),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) =>
        upgradeCanonicalChapter3Book({ ...(d.data() as WorkbookBook), id: d.id })
      );
      callback(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, BOOKS_COLLECTION);
    }
  );
}

export async function saveWorkbookBook(book: WorkbookBook): Promise<string> {
  const bookId = sanitizeId(book.id, `WB_${Date.now()}`);
  const path = `${BOOKS_COLLECTION}/${bookId}`;
  try {
    const ref = doc(db, BOOKS_COLLECTION, bookId);
    const snap = await getDoc(ref);
    const questions = (book.questions || []).slice(0, 500);
    const payload = stripUndefined({
      id: bookId,
      teacherId: book.teacherId,
      title: book.title.trim().slice(0, 220),
      grade: book.grade.trim().slice(0, 20) || '12',
      semester: book.semester.trim().slice(0, 20) || 'HK2',
      chapter: book.chapter.trim().slice(0, 120) || 'Chương 3 · Từ trường',
      ...(book.sourceFileName ? { sourceFileName: book.sourceFileName.slice(0, 180) } : {}),
      ...(book.pdfUrl ? { pdfUrl: book.pdfUrl.slice(0, 400) } : {}),
      ...(typeof book.totalPages === 'number' && book.totalPages >= 1
        ? { totalPages: Math.floor(book.totalPages) }
        : {}),
      questions,
      questionCount: questions.length,
      isPublished: Boolean(book.isPublished),
      createdAt: snap.exists() ? snap.data().createdAt || serverTimestamp() : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
    return bookId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listPublishedWorkbookBooks(): Promise<WorkbookBook[]> {
  try {
    const q = query(
      collection(db, BOOKS_COLLECTION),
      where('isPublished', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      upgradeCanonicalChapter3Book({ ...(d.data() as WorkbookBook), id: d.id })
    );
  } catch (err) {
    console.warn('Could not load published workbook books, falling back to local sample:', err);
    return [buildDefaultVatLi12Chuong3WorkbookBook('system_sample')];
  }
}

export async function getWorkbookBookById(bookId: string): Promise<WorkbookBook | null> {
  const normalized = sanitizeId(bookId, '');
  if (!normalized) return null;
  if (normalized === DEFAULT_WORKBOOK_BOOK_ID) {
    // Check Firestore first, otherwise return canonical built-in VL12_C3 sample
    try {
      const snap = await getDoc(doc(db, BOOKS_COLLECTION, normalized));
      if (snap.exists()) {
        return upgradeCanonicalChapter3Book({ ...(snap.data() as WorkbookBook), id: snap.id });
      }
    } catch {
      // fall back cleanly to built-in sample
    }
    return buildDefaultVatLi12Chuong3WorkbookBook('system_sample');
  }
  try {
    const snap = await getDoc(doc(db, BOOKS_COLLECTION, normalized));
    if (snap.exists()) {
      return upgradeCanonicalChapter3Book({ ...(snap.data() as WorkbookBook), id: snap.id });
    }
    if (normalized.startsWith(`${DEFAULT_WORKBOOK_BOOK_ID}_`)) {
      return buildDefaultVatLi12Chuong3WorkbookBook('system_sample');
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `${BOOKS_COLLECTION}/${normalized}`);
  }
}

export function subscribeTeacherWorkbookAssignments(
  teacherId: string,
  callback: (rows: WorkbookAssignment[]) => void
): () => void {
  const q = query(
    collection(db, ASSIGNMENTS_COLLECTION),
    where('teacherId', '==', teacherId),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as WorkbookAssignment), id: d.id }));
      rows.sort((a, b) => {
        const aSec = (a.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
        const bSec = (b.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
        return bSec - aSec;
      });
      callback(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, ASSIGNMENTS_COLLECTION);
    }
  );
}

export async function saveWorkbookAssignment(assignment: WorkbookAssignment): Promise<string> {
  const assignId = sanitizeId(assignment.id, `assign_${Date.now()}`);
  const uniqueAssignmentId = sanitizeId(
    assignment.assignmentId || assignId,
    assignId
  );
  const path = `${ASSIGNMENTS_COLLECTION}/${assignId}`;
  const mode: WorkbookAssignmentMode =
    assignment.mode === 'assessment' ? 'assessment' : 'practice';
  const normalizedPolicy = buildDefaultAssignmentPolicy(mode, assignment.policy);
  const resolvedDueAt = (assignment.dueAt || assignment.deadlineAtIso || '').trim().slice(0, 64);
  try {
    const ref = doc(db, ASSIGNMENTS_COLLECTION, assignId);
    const snap = await getDoc(ref);
    const payload = stripUndefined({
      id: assignId,
      assignmentId: uniqueAssignmentId,
      teacherId: assignment.teacherId,
      bookId: sanitizeId(assignment.bookId, DEFAULT_WORKBOOK_BOOK_ID),
      title: assignment.title.trim().slice(0, 220),
      grade: assignment.grade.trim().slice(0, 20) || '12',
      chapter: assignment.chapter.trim().slice(0, 120) || 'Chương 3 · Từ trường',
      mode,
      policy: normalizedPolicy,
      ...(assignment.classId ? { classId: assignment.classId.slice(0, 128) } : {}),
      ...(assignment.className ? { className: assignment.className.slice(0, 120) } : {}),
      ...(assignment.classJoinCode ? { classJoinCode: assignment.classJoinCode.slice(0, 30) } : {}),
      ...(assignment.targetClasses && assignment.targetClasses.length > 0
        ? {
            targetClasses: Array.from(
              new Set(assignment.targetClasses.map((s) => s.trim().slice(0, 128)).filter(Boolean))
            ).slice(0, 60),
          }
        : {}),
      ...(assignment.targetClassNames && assignment.targetClassNames.length > 0
        ? {
            targetClassNames: Array.from(
              new Set(assignment.targetClassNames.map((s) => s.trim().slice(0, 120)).filter(Boolean))
            ).slice(0, 60),
          }
        : {}),
      ...(assignment.targetClassJoinCodes && assignment.targetClassJoinCodes.length > 0
        ? {
            targetClassJoinCodes: Array.from(
              new Set(
                assignment.targetClassJoinCodes.map((s) => s.trim().slice(0, 30)).filter(Boolean)
              )
            ).slice(0, 60),
          }
        : {}),
      ...(typeof assignment.fromPage === 'number' && assignment.fromPage > 0
        ? { fromPage: Math.floor(assignment.fromPage) }
        : {}),
      ...(typeof assignment.toPage === 'number' && assignment.toPage > 0
        ? { toPage: Math.floor(assignment.toPage) }
        : {}),
      ...(assignment.lessons && assignment.lessons.length > 0
        ? { lessons: assignment.lessons.slice(0, 50) }
        : {}),
      ...(assignment.questionTypes && assignment.questionTypes.length > 0
        ? { questionTypes: assignment.questionTypes.slice(0, 3) }
        : {}),
      ...(assignment.fromCode ? { fromCode: assignment.fromCode.slice(0, 60) } : {}),
      ...(assignment.toCode ? { toCode: assignment.toCode.slice(0, 60) } : {}),
      questionIds: (assignment.questionIds || []).slice(0, 500),
      ...(resolvedDueAt ? { dueAt: resolvedDueAt, deadlineAtIso: resolvedDueAt } : {}),
      ...(assignment.note ? { note: assignment.note.slice(0, 600) } : {}),
      isPublished: Boolean(assignment.isPublished),
      createdAt: snap.exists() ? snap.data().createdAt || serverTimestamp() : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
    return assignId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteWorkbookAssignment(assignId: string): Promise<void> {
  const id = sanitizeId(assignId, '');
  if (!id) return;
  try {
    await deleteDoc(doc(db, ASSIGNMENTS_COLLECTION, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${ASSIGNMENTS_COLLECTION}/${id}`);
  }
}

export async function getWorkbookAssignmentById(
  assignId: string
): Promise<WorkbookAssignment | null> {
  const id = sanitizeId(assignId, '');
  if (!id) return null;
  try {
    const snap = await getDoc(doc(db, ASSIGNMENTS_COLLECTION, id));
    if (!snap.exists()) return null;
    return { ...(snap.data() as WorkbookAssignment), id: snap.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `${ASSIGNMENTS_COLLECTION}/${id}`);
  }
}

export async function listPublishedWorkbookAssignments(
  classJoinCode?: string,
  classId?: string
): Promise<WorkbookAssignment[]> {
  try {
    const q = query(
      collection(db, ASSIGNMENTS_COLLECTION),
      where('isPublished', '==', true),
      limit(120)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => {
      const data = d.data() as WorkbookAssignment;
      return { ...data, id: d.id, assignmentId: data.assignmentId || d.id };
    });
    // Strict class isolation: supports multi-class targetClasses + legacy single classId/classJoinCode
    return rows.filter((a) => matchesStudentTargetClasses(a, classJoinCode, classId));
  } catch (err) {
    console.warn('Could not load published workbook assignments:', err);
    return [];
  }
}

export async function loadStudentWorkbook(
  studentId: string,
  bookId: string
): Promise<StudentWorkbookDoc | null> {
  const uid = sanitizeId(studentId, '');
  const wid = sanitizeId(bookId, DEFAULT_WORKBOOK_BOOK_ID);
  if (!uid || !wid) return null;
  const path = `users/${uid}/workbooks/${wid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'workbooks', wid));
    if (!snap.exists()) return null;
    return { ...(snap.data() as StudentWorkbookDoc), id: snap.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

function buildOutcomeSummaryMap(
  answers: Record<string, WorkbookAnswerRecord>
): Record<string, WorkbookQuestionOutcomeSummary> {
  const outcomes: Record<string, WorkbookQuestionOutcomeSummary> = {};
  Object.entries(answers || {}).forEach(([qId, rec]) => {
    outcomes[qId] = {
      isCorrect: Boolean(rec.isCorrect),
      earnedPoints: Number(rec.earnedPoints) || 0,
      maxPoints: Number(rec.maxPoints) || 0,
      ...(rec.needsTeacherReview ? { needsTeacherReview: true } : {}),
      updatedAtIso: rec.updatedAtIso || new Date().toISOString(),
    };
  });
  return outcomes;
}

export async function saveStudentWorkbookProgress(params: {
  studentId: string;
  teacherId?: string;
  bookId: string;
  assignmentId?: string;
  bookQuestions: WorkbookQuestion[];
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  mode?: WorkbookAssignmentMode;
  answers: Record<string, WorkbookAnswerRecord>;
  answersByMode?: {
    practice: Record<string, WorkbookAnswerRecord>;
    assessment: Record<string, WorkbookAnswerRecord>;
  };
  historyEvents?: WorkbookModeHistoryEntry[];
  submittedAssessmentQuestionIds?: string[];
  submittedAssignIds: string[];
  inProgressAssignIds: string[];
  unansweredQuestionIds?: string[];
  wrongQuestionIds?: string[];
  conductLevel?: 'good' | 'slow_weak' | 'poor_conduct';
  conductReasons?: string[];
  awayCount?: number;
}): Promise<StudentWorkbookDoc> {
  const uid = sanitizeId(params.studentId, '');
  const wid = sanitizeId(params.bookId, DEFAULT_WORKBOOK_BOOK_ID);
  const path = `users/${uid}/workbooks/${wid}`;
  const activeMode: WorkbookAssignmentMode =
    params.mode === 'assessment' ? 'assessment' : 'practice';

  try {
    const wbRef = doc(db, 'users', uid, 'workbooks', wid);
    const existingSnap = await getDoc(wbRef);
    const existingDoc = existingSnap.exists()
      ? (existingSnap.data() as StudentWorkbookDoc)
      : null;

    // Never allow practice saves to overwrite existing assessment answers (or vice-versa)
    const existingPracticeAnswers =
      existingDoc?.answersByMode?.practice || existingDoc?.answers || {};
    const existingAssessmentAnswers = existingDoc?.answersByMode?.assessment || {};

    const mergedAnswersByMode = {
      practice:
        activeMode === 'practice'
          ? params.answersByMode?.practice || params.answers
          : existingPracticeAnswers,
      assessment:
        activeMode === 'assessment'
          ? params.answersByMode?.assessment || params.answers
          : existingAssessmentAnswers,
    };

    const existingPracticeHistory = existingDoc?.historyByMode?.practice || [];
    const existingAssessmentHistory = existingDoc?.historyByMode?.assessment || [];
    const appendedEvents = (params.historyEvents || []).slice(-40);
    const mergedHistoryByMode = {
      practice:
        activeMode === 'practice'
          ? [...existingPracticeHistory, ...appendedEvents].slice(-200)
          : existingPracticeHistory.slice(-200),
      assessment:
        activeMode === 'assessment'
          ? [...existingAssessmentHistory, ...appendedEvents].slice(-200)
          : existingAssessmentHistory.slice(-200),
    };

    // Cumulative `answers` combines both modes while keeping per-mode maps authoritative
    const combinedAnswers: Record<string, WorkbookAnswerRecord> = {
      ...(existingDoc?.answers || {}),
      ...params.answers,
    };
    const summary = computeWorkbookSummary(params.bookQuestions, combinedAnswers);
    const modeScores = computeModeScoresSummary(
      params.bookQuestions,
      mergedAnswersByMode,
      undefined,
      params.submittedAssessmentQuestionIds
        ? new Set(params.submittedAssessmentQuestionIds)
        : undefined
    );

    const payload = stripUndefined({
      id: wid,
      studentId: uid,
      ...(params.teacherId ? { teacherId: sanitizeId(params.teacherId, '') } : {}),
      bookId: wid,
      studentName: (params.studentName || 'Học sinh').trim().slice(0, 120),
      ...(params.studentCode ? { studentCode: params.studentCode.trim().slice(0, 40) } : {}),
      ...(params.classJoinCode ? { classJoinCode: params.classJoinCode.trim().slice(0, 30) } : {}),
      answers: combinedAnswers,
      answersByMode: mergedAnswersByMode,
      historyByMode: mergedHistoryByMode,
      practiceScorePct: modeScores.practiceScorePct,
      assessmentScorePct: modeScores.assessmentScorePct,
      practiceAnsweredCount: modeScores.practiceAnsweredCount,
      assessmentAnsweredCount: modeScores.assessmentAnsweredCount,
      submittedAssignIds: Array.from(new Set(params.submittedAssignIds)).slice(0, 100),
      inProgressAssignIds: Array.from(new Set(params.inProgressAssignIds)).slice(0, 100),
      totalAnswered: summary.totalAnswered,
      totalCorrect: summary.totalCorrect,
      totalEarnedPoints: summary.totalEarnedPoints,
      totalPossiblePoints: summary.totalPossiblePoints,
      createdAt: existingDoc?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(wbRef, payload);

    // Mirror compact non-PII summary into workbookProgress for teacher dashboard queries
    const resolvedTeacherId = params.teacherId ? sanitizeId(params.teacherId, '') : '';
    if (resolvedTeacherId) {
      const progressId = sanitizeId(`${uid}__${wid}`, `${uid}_${wid}`);
      const progRef = doc(db, PROGRESS_COLLECTION, progressId);
      const progSnap = await getDoc(progRef);
      const questionOutcomes = buildOutcomeSummaryMap(combinedAnswers);
      const questionOutcomesByMode = {
        practice: buildOutcomeSummaryMap(mergedAnswersByMode.practice),
        assessment: buildOutcomeSummaryMap(mergedAnswersByMode.assessment),
      };
      const autoUnanswered =
        params.unansweredQuestionIds ||
        params.bookQuestions
          .filter((q) => !combinedAnswers[q.id])
          .map((q) => q.id);
      const autoWrong =
        params.wrongQuestionIds ||
        Object.entries(combinedAnswers)
          .filter(([, rec]) => !rec.isCorrect && !rec.needsTeacherReview)
          .map(([qId]) => qId);

      const progPayload = stripUndefined({
        id: progressId,
        teacherId: resolvedTeacherId,
        bookId: wid,
        ...(params.assignmentId ? { assignmentId: sanitizeId(params.assignmentId, '') } : {}),
        studentUid: uid,
        studentName: (params.studentName || 'Học sinh').trim().slice(0, 120),
        ...(params.studentCode ? { studentCode: params.studentCode.trim().slice(0, 40) } : {}),
        ...(params.classJoinCode ? { classJoinCode: params.classJoinCode.trim().slice(0, 30) } : {}),
        submittedAssignIds: Array.from(new Set(params.submittedAssignIds)).slice(0, 100),
        inProgressAssignIds: Array.from(new Set(params.inProgressAssignIds)).slice(0, 100),
        questionOutcomes,
        questionOutcomesByMode,
        practiceScorePct: modeScores.practiceScorePct,
        assessmentScorePct: modeScores.assessmentScorePct,
        practiceAnsweredCount: modeScores.practiceAnsweredCount,
        assessmentAnsweredCount: modeScores.assessmentAnsweredCount,
        totalAnswered: summary.totalAnswered,
        totalCorrect: summary.totalCorrect,
        totalEarnedPoints: summary.totalEarnedPoints,
        totalPossiblePoints: summary.totalPossiblePoints,
        unansweredQuestionIds: autoUnanswered.slice(0, 500),
        wrongQuestionIds: autoWrong.slice(0, 500),
        ...(params.conductLevel ? { conductLevel: params.conductLevel } : {}),
        ...(params.conductReasons && params.conductReasons.length > 0
          ? { conductReasons: params.conductReasons.slice(0, 20) }
          : {}),
        ...(typeof params.awayCount === 'number'
          ? { awayCount: Math.max(0, Math.min(500, Math.floor(params.awayCount))) }
          : {}),
        createdAt: progSnap.exists()
          ? progSnap.data().createdAt || serverTimestamp()
          : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(progRef, progPayload);
    }

    return {
      id: wid,
      studentId: uid,
      ...(params.teacherId ? { teacherId: params.teacherId } : {}),
      bookId: wid,
      studentName: params.studentName,
      studentCode: params.studentCode,
      classJoinCode: params.classJoinCode,
      answers: combinedAnswers,
      answersByMode: mergedAnswersByMode,
      historyByMode: mergedHistoryByMode,
      practiceScorePct: modeScores.practiceScorePct,
      assessmentScorePct: modeScores.assessmentScorePct,
      practiceAnsweredCount: modeScores.practiceAnsweredCount,
      assessmentAnsweredCount: modeScores.assessmentAnsweredCount,
      submittedAssignIds: params.submittedAssignIds,
      inProgressAssignIds: params.inProgressAssignIds,
      totalAnswered: summary.totalAnswered,
      totalCorrect: summary.totalCorrect,
      totalEarnedPoints: summary.totalEarnedPoints,
      totalPossiblePoints: summary.totalPossiblePoints,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeTeacherWorkbookProgress(
  teacherId: string,
  callback: (rows: WorkbookProgressSummary[]) => void
): () => void {
  const q = query(
    collection(db, PROGRESS_COLLECTION),
    where('teacherId', '==', teacherId),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as WorkbookProgressSummary), id: d.id }));
      callback(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, PROGRESS_COLLECTION);
    }
  );
}

export async function getStudentWorkbookForTeacher(
  studentUid: string,
  bookId: string
): Promise<StudentWorkbookDoc | null> {
  return loadStudentWorkbook(studentUid, bookId);
}

// =========================================================================
// TIER 2: INDEPENDENT PDF PARTS & PER-PART SUBMISSIONS
// =========================================================================

export function subscribeTeacherWorkbookPdfParts(
  teacherId: string,
  callback: (parts: WorkbookPdfPart[]) => void
): () => void {
  const q = query(
    collection(db, PDF_PARTS_COLLECTION),
    where('teacherId', '==', teacherId),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({
        ...(d.data() as WorkbookPdfPart),
        partId: (d.data() as WorkbookPdfPart).partId || d.id,
      }));
      rows.sort((a, b) => {
        const aSec = (a.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
        const bSec = (b.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
        return bSec - aSec;
      });
      callback(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, PDF_PARTS_COLLECTION);
    }
  );
}

export async function saveWorkbookPdfPart(part: WorkbookPdfPart): Promise<string> {
  const partId = sanitizeId(part.partId, `part_${Date.now().toString(36)}`);
  const path = `${PDF_PARTS_COLLECTION}/${partId}`;
  const mode: WorkbookAssignmentMode = part.mode === 'assessment' ? 'assessment' : 'practice';
  const attemptMode: WorkbookPdfPartAttemptMode =
    part.attemptMode === 'once' ? 'once' : 'unlimited';
  const resolvedAssignId = sanitizeId(
    part.assignId || `assign_${partId}_${Date.now().toString(36)}`,
    `assign_${partId}`
  );
  const resolvedDueAt = (part.dueAt || part.deadlineAtIso || '').trim().slice(0, 64);

  // Keep Firestore document cleanly under 1MB even if DOCX contained several images
  const safeImagesMap: Record<string, string> = {};
  let totalImgBytes = 0;
  if (part.questionImagesMap) {
    Object.entries(part.questionImagesMap).forEach(([code, url]) => {
      if (!url || typeof url !== 'string') return;
      if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/assets/')) {
        safeImagesMap[code.slice(0, 48)] = url.slice(0, 1000);
      } else if (url.startsWith('data:image/') && totalImgBytes + url.length < 480000) {
        safeImagesMap[code.slice(0, 48)] = url;
        totalImgBytes += url.length;
      }
    });
  }

  const compactExtractedQuestions = (part.extractedQuestions || []).slice(0, 200).map((q) => {
    const { images: _ignoredImgs, image: _ignoredImg, imageUrl, ...rest } = q;
    return stripUndefined({
      ...rest,
      ...(imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('/assets/'))
        ? { imageUrl: imageUrl.slice(0, 1000) }
        : {}),
    });
  });

  try {
    const ref = doc(db, PDF_PARTS_COLLECTION, partId);
    const snap = await getDoc(ref);
    const existingRevision = snap.exists() ? Number(snap.data().revision || 0) : 0;
    const requestedRevision = Number(part.revision || 0);
    const nextRevision =
      requestedRevision > existingRevision
        ? Math.floor(requestedRevision)
        : Math.max(0, Math.floor(existingRevision)) + 1;
    const publishedAtIso = new Date().toISOString();
    const publishedSnapshot = {
      revision: nextRevision,
      publishedAtIso,
      assignId: resolvedAssignId,
      title: part.title.trim().slice(0, 220),
      questionCount: compactExtractedQuestions.length,
      pinCount: part.pins ? part.pins.length : 0,
    };

    const payload = stripUndefined({
      partId,
      teacherId: part.teacherId,
      ...(part.bookId ? { bookId: sanitizeId(part.bookId, DEFAULT_WORKBOOK_BOOK_ID) } : {}),
      assignId: resolvedAssignId,
      revision: nextRevision,
      publishedSnapshot,
      grade: (part.grade || '12').trim().slice(0, 20) || '12',
      semester: (part.semester || 'HK2').trim().slice(0, 20) || 'HK2',
      chapter: (part.chapter || 'Chương 3 · Từ trường').trim().slice(0, 120),
      title: part.title.trim().slice(0, 220),
      pdfUrl: (part.pdfUrl || 'docx://extracted').trim().slice(0, 1000),
      totalPages: Math.max(1, Math.min(1000, Math.floor(Number(part.totalPages) || 1))),
      mode,
      attemptMode,
      ...(part.sourceFileType ? { sourceFileType: part.sourceFileType } : {}),
      ...(Object.keys(safeImagesMap).length > 0 ? { questionImagesMap: safeImagesMap } : {}),
      ...(compactExtractedQuestions.length > 0
        ? { extractedQuestions: compactExtractedQuestions }
        : {}),
      ...(part.linkedQuestionIds && part.linkedQuestionIds.length > 0
        ? {
            linkedQuestionIds: Array.from(
              new Set(part.linkedQuestionIds.map((id) => id.trim()).filter(Boolean))
            ).slice(0, 500),
          }
        : {}),
      ...(part.pins && part.pins.length > 0
        ? { pins: part.pins.slice(0, 500) }
        : {}),
      ...(part.answerKey && Object.keys(part.answerKey).length > 0
        ? { answerKey: part.answerKey }
        : {}),
      ...(part.pdfMeta
        ? {
            pdfMeta: stripUndefined({
              fileName: part.pdfMeta.fileName?.slice(0, 220),
              pdfUrl: part.pdfMeta.pdfUrl?.slice(0, 1000),
              totalPages: Math.max(
                1,
                Math.min(1000, Math.floor(Number(part.pdfMeta.totalPages) || 1))
              ),
              pageAspectRatio: part.pdfMeta.pageAspectRatio,
            }),
          }
        : {}),
      ...(part.classId ? { classId: part.classId.slice(0, 128) } : {}),
      ...(part.className ? { className: part.className.slice(0, 120) } : {}),
      ...(part.classJoinCode ? { classJoinCode: part.classJoinCode.slice(0, 30) } : {}),
      ...(part.targetClasses && part.targetClasses.length > 0
        ? {
            targetClasses: Array.from(
              new Set(part.targetClasses.map((s) => s.trim().slice(0, 128)).filter(Boolean))
            ).slice(0, 60),
          }
        : {}),
      ...(part.targetClassNames && part.targetClassNames.length > 0
        ? {
            targetClassNames: Array.from(
              new Set(part.targetClassNames.map((s) => s.trim().slice(0, 120)).filter(Boolean))
            ).slice(0, 60),
          }
        : {}),
      ...(part.targetClassJoinCodes && part.targetClassJoinCodes.length > 0
        ? {
            targetClassJoinCodes: Array.from(
              new Set(part.targetClassJoinCodes.map((s) => s.trim().slice(0, 30)).filter(Boolean))
            ).slice(0, 60),
          }
        : {}),
      ...(resolvedDueAt ? { dueAt: resolvedDueAt, deadlineAtIso: resolvedDueAt } : {}),
      ...(part.note ? { note: part.note.slice(0, 600) } : {}),
      isPublished: Boolean(part.isPublished),
      createdAt: snap.exists() ? snap.data().createdAt || serverTimestamp() : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
    return partId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteWorkbookPdfPart(partId: string): Promise<void> {
  const id = sanitizeId(partId, '');
  if (!id) return;
  try {
    await deleteDoc(doc(db, PDF_PARTS_COLLECTION, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${PDF_PARTS_COLLECTION}/${id}`);
  }
}

export async function getWorkbookPdfPartById(partId: string): Promise<WorkbookPdfPart | null> {
  const id = sanitizeId(partId, '');
  if (!id) return null;
  try {
    const snap = await getDoc(doc(db, PDF_PARTS_COLLECTION, id));
    if (!snap.exists()) return null;
    const data = snap.data() as WorkbookPdfPart;
    return { ...data, partId: data.partId || snap.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `${PDF_PARTS_COLLECTION}/${id}`);
  }
}

export async function listPublishedWorkbookPdfParts(
  classJoinCode?: string,
  classId?: string
): Promise<WorkbookPdfPart[]> {
  try {
    const q = query(
      collection(db, PDF_PARTS_COLLECTION),
      where('isPublished', '==', true),
      limit(120)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => {
      const data = d.data() as WorkbookPdfPart;
      return { ...data, partId: data.partId || d.id };
    });
    return rows.filter((p) => matchesStudentTargetClasses(p, classJoinCode, classId));
  } catch (err) {
    console.warn('Could not load published workbook PDF parts:', err);
    return [];
  }
}

export async function loadStudentPdfSubmission(
  studentId: string,
  partId: string
): Promise<WorkbookPdfSubmission | null> {
  const uid = sanitizeId(studentId, '');
  const pId = sanitizeId(partId, '');
  if (!uid || !pId) return null;
  const path = `users/${uid}/pdfSubmissions/${pId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'pdfSubmissions', pId));
    if (!snap.exists()) return null;
    const data = snap.data() as WorkbookPdfSubmission;
    return { ...data, partId: data.partId || snap.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function listStudentPdfSubmissions(
  studentId: string
): Promise<WorkbookPdfSubmission[]> {
  const uid = sanitizeId(studentId, '');
  if (!uid) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'pdfSubmissions'), limit(120))
    );
    return snap.docs.map((d) => {
      const data = d.data() as WorkbookPdfSubmission;
      return { ...data, partId: data.partId || d.id };
    });
  } catch (err) {
    console.warn('Could not list student PDF submissions:', err);
    return [];
  }
}

export async function saveStudentPdfSubmission(params: {
  studentId: string;
  part: WorkbookPdfPart;
  studentName: string;
  studentCode?: string;
  classJoinCode?: string;
  status: WorkbookPdfSubmissionStatus;
  score?: number;
  possiblePoints?: number;
  accuracyPct?: number;
  correctCount?: number;
  answeredCount?: number;
  totalQuestions?: number;
  unansweredQuestionIds?: string[];
  wrongQuestionIds?: string[];
  conductLevel?: 'good' | 'slow_weak' | 'poor_conduct';
  conductReasons?: string[];
  awayCount?: number;
  answers?: Record<string, WorkbookAnswerRecord>;
  textNote?: string;
  workImageUrls?: string[];
  submittedAtIso?: string;
}): Promise<WorkbookPdfSubmission> {
  const uid = sanitizeId(params.studentId, '');
  const pId = sanitizeId(params.part.partId, '');
  const teacherId = sanitizeId(params.part.teacherId, '');
  const assignmentId = sanitizeId(params.part.assignId || pId, pId);
  const path = `users/${uid}/pdfSubmissions/${pId}`;

  try {
    const subRef = doc(db, 'users', uid, 'pdfSubmissions', pId);
    const existingSnap = await getDoc(subRef);
    const existingDoc = existingSnap.exists()
      ? (existingSnap.data() as WorkbookPdfSubmission)
      : null;

    if (
      existingDoc &&
      existingDoc.attemptMode === 'once' &&
      existingDoc.status === 'submitted'
    ) {
      throw new Error('Phần bài này đã nộp ở chế độ 1 lượt nên đã khóa chỉnh sửa.');
    }

    const workImages = (params.workImageUrls || []).filter(Boolean).slice(0, 20);
    const nowIso = params.submittedAtIso || new Date().toISOString();
    const submittedAtIso =
      params.status === 'submitted' ? nowIso : existingDoc?.submittedAtIso;

    const priorAttempts = resolveNormalizedAttempts(existingDoc);
    let nextAttempts: WorkbookAttemptRecord[] = priorAttempts;
    if (params.status === 'submitted') {
      const safeTotalQ =
        typeof params.totalQuestions === 'number' && Number.isFinite(params.totalQuestions)
          ? Math.max(0, Math.floor(params.totalQuestions))
          : 0;
      const safeCorrect =
        typeof params.correctCount === 'number' && Number.isFinite(params.correctCount)
          ? Math.max(0, Math.floor(params.correctCount))
          : 0;
      const safeAccuracy =
        typeof params.accuracyPct === 'number' && Number.isFinite(params.accuracyPct)
          ? Math.max(0, Math.min(100, Math.round(params.accuracyPct * 10) / 10))
          : safeTotalQ > 0
            ? Math.round((safeCorrect / safeTotalQ) * 1000) / 10
            : 0;
      const nextNum =
        priorAttempts.length > 0
          ? priorAttempts[priorAttempts.length - 1].attemptNumber + 1
          : 1;
      const newAttempt: WorkbookAttemptRecord = stripUndefined({
        attemptNumber: nextNum,
        correctCount: safeCorrect,
        totalQuestions: safeTotalQ,
        accuracyRate: safeAccuracy,
        submittedAtIso: nowIso,
        ...(typeof params.awayCount === 'number' && params.awayCount >= 0
          ? { awayCount: Math.max(0, Math.min(500, Math.floor(params.awayCount))) }
          : {}),
        status: 'submitted' as const,
      });
      // Keep first attempt + most recent 29 attempts if someone submits > 30 times
      nextAttempts =
        priorAttempts.length >= 30
          ? [priorAttempts[0], ...priorAttempts.slice(-28), newAttempt]
          : [...priorAttempts, newAttempt];
    }

    const attemptCount = nextAttempts.length;
    const firstAttemptAccuracyPct =
      nextAttempts.length > 0 ? nextAttempts[0].accuracyRate : undefined;
    const latestAttemptAccuracyPct =
      nextAttempts.length > 0
        ? nextAttempts[nextAttempts.length - 1].accuracyRate
        : undefined;

    const payload = stripUndefined({
      partId: pId,
      teacherId,
      studentId: uid,
      studentName: (params.studentName || 'Học sinh').trim().slice(0, 120),
      ...(params.studentCode ? { studentCode: params.studentCode.trim().slice(0, 40) } : {}),
      ...(params.classJoinCode ? { classJoinCode: params.classJoinCode.trim().slice(0, 30) } : {}),
      partTitle: params.part.title.trim().slice(0, 220),
      assignmentId,
      mode: params.part.mode,
      attemptMode: params.part.attemptMode,
      status: params.status,
      ...(typeof params.score === 'number' && Number.isFinite(params.score)
        ? { score: Math.max(0, Math.round(params.score * 100) / 100) }
        : {}),
      ...(typeof params.possiblePoints === 'number' && Number.isFinite(params.possiblePoints)
        ? { possiblePoints: Math.max(0, Math.round(params.possiblePoints * 100) / 100) }
        : {}),
      ...(typeof params.accuracyPct === 'number' && Number.isFinite(params.accuracyPct)
        ? { accuracyPct: Math.max(0, Math.min(100, Math.round(params.accuracyPct * 10) / 10)) }
        : {}),
      ...(typeof params.correctCount === 'number' && Number.isFinite(params.correctCount)
        ? { correctCount: Math.max(0, Math.floor(params.correctCount)) }
        : {}),
      ...(typeof params.answeredCount === 'number' && Number.isFinite(params.answeredCount)
        ? { answeredCount: Math.max(0, Math.floor(params.answeredCount)) }
        : {}),
      ...(typeof params.totalQuestions === 'number' && Number.isFinite(params.totalQuestions)
        ? { totalQuestions: Math.max(0, Math.floor(params.totalQuestions)) }
        : {}),
      ...(params.unansweredQuestionIds
        ? { unansweredQuestionIds: params.unansweredQuestionIds.slice(0, 500) }
        : {}),
      ...(params.wrongQuestionIds
        ? { wrongQuestionIds: params.wrongQuestionIds.slice(0, 500) }
        : {}),
      ...(params.conductLevel ? { conductLevel: params.conductLevel } : {}),
      ...(params.conductReasons && params.conductReasons.length > 0
        ? { conductReasons: params.conductReasons.slice(0, 20) }
        : {}),
      ...(typeof params.awayCount === 'number'
        ? { awayCount: Math.max(0, Math.min(500, Math.floor(params.awayCount))) }
        : {}),
      ...(params.answers ? { answers: params.answers } : {}),
      ...(params.textNote && params.textNote.trim()
        ? { textNote: params.textNote.trim().slice(0, 4000) }
        : {}),
      ...(workImages.length > 0 ? { workImageUrls: workImages } : {}),
      ...(typeof existingDoc?.teacherScore === 'number'
        ? { teacherScore: existingDoc.teacherScore }
        : {}),
      ...(existingDoc?.teacherFeedback ? { teacherFeedback: existingDoc.teacherFeedback } : {}),
      ...(submittedAtIso ? { submittedAtIso } : {}),
      ...(nextAttempts.length > 0 ? { attempts: nextAttempts } : {}),
      attemptCount,
      ...(typeof firstAttemptAccuracyPct === 'number' ? { firstAttemptAccuracyPct } : {}),
      ...(typeof latestAttemptAccuracyPct === 'number' ? { latestAttemptAccuracyPct } : {}),
      createdAt: existingDoc?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(subRef, payload);

    // Mirror compact summary into workbookPdfProgress for teacher dashboard grouping by partId
    if (teacherId) {
      const progressId = sanitizeId(`${uid}__${pId}`, `${uid}_${pId}`);
      const progRef = doc(db, PDF_PROGRESS_COLLECTION, progressId);
      const progSnap = await getDoc(progRef);
      const progPayload = stripUndefined({
        id: progressId,
        partId: pId,
        teacherId,
        studentUid: uid,
        studentName: (params.studentName || 'Học sinh').trim().slice(0, 120),
        ...(params.studentCode ? { studentCode: params.studentCode.trim().slice(0, 40) } : {}),
        ...(params.classJoinCode ? { classJoinCode: params.classJoinCode.trim().slice(0, 30) } : {}),
        partTitle: params.part.title.trim().slice(0, 220),
        assignmentId,
        mode: params.part.mode,
        attemptMode: params.part.attemptMode,
        status: params.status,
        ...(typeof params.score === 'number' && Number.isFinite(params.score)
          ? { score: Math.max(0, Math.round(params.score * 100) / 100) }
          : {}),
        ...(typeof params.possiblePoints === 'number' && Number.isFinite(params.possiblePoints)
          ? { possiblePoints: Math.max(0, Math.round(params.possiblePoints * 100) / 100) }
          : {}),
        ...(typeof params.accuracyPct === 'number' && Number.isFinite(params.accuracyPct)
          ? { accuracyPct: Math.max(0, Math.min(100, Math.round(params.accuracyPct * 10) / 10)) }
          : {}),
        ...(typeof params.correctCount === 'number' && Number.isFinite(params.correctCount)
          ? { correctCount: Math.max(0, Math.floor(params.correctCount)) }
          : {}),
        ...(typeof params.answeredCount === 'number' && Number.isFinite(params.answeredCount)
          ? { answeredCount: Math.max(0, Math.floor(params.answeredCount)) }
          : {}),
        ...(typeof params.totalQuestions === 'number' && Number.isFinite(params.totalQuestions)
          ? { totalQuestions: Math.max(0, Math.floor(params.totalQuestions)) }
          : {}),
        ...(params.unansweredQuestionIds
          ? { unansweredQuestionIds: params.unansweredQuestionIds.slice(0, 500) }
          : {}),
        ...(params.wrongQuestionIds
          ? { wrongQuestionIds: params.wrongQuestionIds.slice(0, 500) }
          : {}),
        ...(params.conductLevel ? { conductLevel: params.conductLevel } : {}),
        ...(params.conductReasons && params.conductReasons.length > 0
          ? { conductReasons: params.conductReasons.slice(0, 20) }
          : {}),
        ...(typeof params.awayCount === 'number'
          ? { awayCount: Math.max(0, Math.min(500, Math.floor(params.awayCount))) }
          : {}),
        workImageCount: workImages.length,
        ...(workImages.length > 0 ? { workImageUrls: workImages } : {}),
        ...(params.textNote && params.textNote.trim()
          ? { textNote: params.textNote.trim().slice(0, 4000) }
          : {}),
        ...(typeof existingDoc?.teacherScore === 'number'
          ? { teacherScore: existingDoc.teacherScore }
          : {}),
        ...(existingDoc?.teacherFeedback ? { teacherFeedback: existingDoc.teacherFeedback } : {}),
        ...(submittedAtIso ? { submittedAtIso } : {}),
        ...(nextAttempts.length > 0 ? { attempts: nextAttempts } : {}),
        attemptCount,
        ...(typeof firstAttemptAccuracyPct === 'number' ? { firstAttemptAccuracyPct } : {}),
        ...(typeof latestAttemptAccuracyPct === 'number' ? { latestAttemptAccuracyPct } : {}),
        createdAt: progSnap.exists()
          ? progSnap.data().createdAt || serverTimestamp()
          : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(progRef, progPayload);
    }

    return {
      partId: pId,
      teacherId,
      studentId: uid,
      studentName: params.studentName,
      studentCode: params.studentCode,
      classJoinCode: params.classJoinCode,
      partTitle: params.part.title,
      assignmentId,
      mode: params.part.mode,
      attemptMode: params.part.attemptMode,
      status: params.status,
      score: params.score,
      possiblePoints: params.possiblePoints,
      accuracyPct: params.accuracyPct,
      correctCount: params.correctCount,
      answeredCount: params.answeredCount,
      totalQuestions: params.totalQuestions,
      unansweredQuestionIds: params.unansweredQuestionIds,
      wrongQuestionIds: params.wrongQuestionIds,
      conductLevel: params.conductLevel,
      conductReasons: params.conductReasons,
      awayCount: params.awayCount,
      answers: params.answers,
      textNote: params.textNote,
      workImageUrls: workImages,
      teacherScore: existingDoc?.teacherScore,
      teacherFeedback: existingDoc?.teacherFeedback,
      submittedAtIso,
      attempts: nextAttempts,
      attemptCount,
      firstAttemptAccuracyPct,
      latestAttemptAccuracyPct,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeTeacherWorkbookPdfProgress(
  teacherId: string,
  callback: (rows: WorkbookPdfProgressSummary[]) => void
): () => void {
  const q = query(
    collection(db, PDF_PROGRESS_COLLECTION),
    where('teacherId', '==', teacherId),
    limit(400)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({
        ...(d.data() as WorkbookPdfProgressSummary),
        id: d.id,
      }));
      callback(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, PDF_PROGRESS_COLLECTION);
    }
  );
}

export async function gradeStudentPdfSubmission(params: {
  studentUid: string;
  partId: string;
  teacherScore?: number;
  teacherFeedback?: string;
}): Promise<void> {
  const uid = sanitizeId(params.studentUid, '');
  const pId = sanitizeId(params.partId, '');
  if (!uid || !pId) return;
  const subPath = `users/${uid}/pdfSubmissions/${pId}`;
  try {
    const subRef = doc(db, 'users', uid, 'pdfSubmissions', pId);
    const subSnap = await getDoc(subRef);
    const patch = stripUndefined({
      ...(typeof params.teacherScore === 'number' && Number.isFinite(params.teacherScore)
        ? { teacherScore: Math.max(0, Math.min(100, Math.round(params.teacherScore * 100) / 100)) }
        : {}),
      ...(typeof params.teacherFeedback === 'string'
        ? { teacherFeedback: params.teacherFeedback.trim().slice(0, 2000) }
        : {}),
      updatedAt: serverTimestamp(),
    });
    if (subSnap.exists()) {
      await setDoc(subRef, patch, { merge: true });
    }
    const progressId = sanitizeId(`${uid}__${pId}`, `${uid}_${pId}`);
    const progRef = doc(db, PDF_PROGRESS_COLLECTION, progressId);
    const progSnap = await getDoc(progRef);
    if (progSnap.exists()) {
      await setDoc(progRef, patch, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, subPath);
  }
}
