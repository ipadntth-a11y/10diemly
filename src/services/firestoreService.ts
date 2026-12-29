import {
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { PHYSICS_12_QUESTIONS, SEED_CLASSES, SEED_SUBMISSIONS } from '../data/seedData';
import type {
  AppThemeSelection,
  AppThemeSettings,
  ClassRoster,
  ClassRosterEntry,
  Classroom,
  EssayCriterionResult,
  Exam,
  ExamDeliveryConfig,
  ExamQuestion,
  HandwrittenCheck,
  HomeworkSession,
  HomeworkStatus,
  ParentMessage,
  StudentAnswer,
  StudentRecord,
  StudentReviewSummary,
  Submission,
  UserProfile,
} from '../types';
import {
  normalizeStudentNameKey,
  resolveClassForSubmission,
} from '../utils/classStats';
import {
  computeTrueFalseRatio,
  isShortOrFillBlankCorrect,
  normalizeNumericAnswer,
} from '../utils/examScoring';
import { serializeRewardStateSafe } from '../utils/mysteryRewards';
import { recompressDataUrlToBudget } from '../utils/imageUtils';
import { compareStudentsByCode } from '../utils/formatters';
import {
  applyStudentBindingToEntries,
  deduplicateRosterEntriesByName,
  findMatchingEntryInRoster,
  isStrictFullNameMatch,
  mergeRosterEntriesPreservingLinks,
  mergeRosterEntryGamificationFields,
  normalizeFullNameKey,
  normalizeStudentEmail,
  normalizeStudentNameTokenKey,
  pickCanonicalRosterEntry,
  rankStudentCodePriority,
} from '../utils/googleStudentMatch';
import { hashStudentPin, isValidFourDigitPin, normalizeFourDigitPin } from '../utils/studentPin';
import {
  normalizeAttendanceBonusScore,
  normalizeClassWeeklyTarget,
} from '../utils/weeklyKpi';
import {
  fetchStudentJournalDoc,
  loadLocalJournalEntriesForStudent,
  loadLocalSubmissionsForClass,
  loadLocalSubmissionsForStudent,
  resolveStudentKey,
  syncStudentJournalsForTeacher,
} from './studentJournalService';
import {
  isOfflineCheckedSubmission,
  OFFLINE_NO_SCORE_MARKER,
  OFFLINE_SCORED_MARKER,
} from '../utils/offlineCompletion';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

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

function safeCode(val: string | undefined | null, fallback: string, max: number): string {
  const ascii = stripVietnameseAccents(val ?? '');
  const cleaned = ascii.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, max);
  if (cleaned.length >= 3) return cleaned;
  const fb = stripVietnameseAccents(fallback).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, max);
  return fb.length >= 3 ? fb : `${fb}CLS`.slice(0, Math.max(3, max));
}

export function extractFriendlyFirestoreError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  let inner = raw;
  try {
    const parsed = JSON.parse(raw);
    inner = String(parsed?.error || raw);
  } catch {
    inner = raw;
  }
  const lower = inner.toLowerCase();
  if (
    lower.includes('1048576') ||
    lower.includes('exceeds the maximum allowed size') ||
    lower.includes('vượt quá giới hạn 1 mb') ||
    lower.includes('payload') && lower.includes('1 mb')
  ) {
    return 'Dung lượng bài làm vượt quá giới hạn 1 MB của hệ thống (thường do ảnh chụp hoặc nội dung quá lớn). Vui lòng giảm bớt ảnh rồi bấm "Gửi lại bài làm".';
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Tài khoản hoặc thông tin lớp học chưa đủ quyền ghi bài làm lên Firebase. Vui lòng kiểm tra lại lớp đã chọn hoặc đăng nhập lại rồi bấm "Gửi lại bài làm".';
  }
  if (
    lower.includes('unavailable') ||
    lower.includes('offline') ||
    lower.includes('mất kết nối') ||
    lower.includes('hết thời gian chờ') ||
    lower.includes('deadline-exceeded') ||
    lower.includes('network')
  ) {
    return 'Kết nối mạng yếu hoặc mất kết nối tới Firebase nên bài làm chưa được lưu lên máy chủ. Hệ thống đã giữ nguyên đáp án và sẽ tự động thử gửi lại.';
  }
  return inner;
}

export function normalizeStudentCode(val: string | undefined | null): string {
  return stripVietnameseAccents(val ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 40);
}

export function normalizeJoinCode(val: string | undefined | null): string {
  return stripVietnameseAccents(val ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
}

export function normalizeExamCode(val: string | undefined | null): string {
  return stripVietnameseAccents(val ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 30);
}

function buildStudentCodeDocId(teacherId: string, normalizedCode: string): string {
  return `${teacherId}_${normalizedCode}`;
}

async function syncSingleClassRoster(
  cls: Classroom,
  students: StudentRecord[]
): Promise<void> {
  const joinCode = normalizeJoinCode(cls.joinCode);
  if (joinCode.length < 3) return;
  const rosterRef = doc(db, 'classRosters', joinCode);
  const weeklyXpTarget = normalizeClassWeeklyTarget(cls.weeklyXpTarget);
  const attendanceBonusScore = normalizeAttendanceBonusScore(cls.attendanceBonusScore);
  try {
    const existingSnap = await getDoc(rosterRef);
    const existingData = existingSnap.exists() ? (existingSnap.data() as ClassRoster) : null;
    const existingEntries = existingData ? existingData.studentEntries : [];
    const studentEntries = mergeRosterEntriesPreservingLinks(students, existingEntries);
    const nextClassName = clampStr(cls.name, 100) || 'Lớp';
    const nextSubject = clampStr(cls.subject, 80) || 'Vật lí';
    if (existingSnap.exists() && existingData) {
      const unchanged =
        existingData.className === nextClassName &&
        existingData.subject === nextSubject &&
        normalizeClassWeeklyTarget(existingData.weeklyXpTarget) === weeklyXpTarget &&
        normalizeAttendanceBonusScore(existingData.attendanceBonusScore) === attendanceBonusScore &&
        JSON.stringify(existingEntries || []) === JSON.stringify(studentEntries);
      if (unchanged) return;

      await updateDoc(rosterRef, {
        className: nextClassName,
        subject: nextSubject,
        weeklyXpTarget,
        attendanceBonusScore,
        studentEntries,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(rosterRef, {
        id: joinCode,
        teacherId: cls.teacherId,
        classId: cls.id,
        className: clampStr(cls.name, 100) || 'Lớp',
        subject: clampStr(cls.subject, 80) || 'Vật lí',
        joinCode,
        weeklyXpTarget,
        attendanceBonusScore,
        studentEntries,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn(`Could not sync classRoster ${joinCode}:`, err);
  }
}

async function syncClassRosterByClassId(classId: string, teacherId: string): Promise<void> {
  try {
    const clsSnap = await getDoc(doc(db, 'classes', classId));
    if (!clsSnap.exists()) return;
    const cls = clsSnap.data() as Classroom;
    const stuSnap = await getDocs(
      query(collection(db, 'classes', classId, 'students'), where('teacherId', '==', teacherId))
    );
    const students = stuSnap.docs.map((d) => d.data() as StudentRecord);
    await syncSingleClassRoster(cls, students);
  } catch (err) {
    console.warn(`Could not sync classRoster for class ${classId}:`, err);
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const userPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }
}

export async function ensureStudentProfile(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const existing = await getUserProfile(user.uid);
  if (existing) {
    return existing;
  }

  const newProfile: UserProfile = {
    uid: user.uid,
    email: clampStr(user.email || 'hocsinh@diem10.edu.vn', 200),
    displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Học sinh', 120),
    role: 'student',
    seeded: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(userRef, newProfile);
    return newProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, userPath);
  }
}

export async function saveStudentGamificationToProfile(
  uid: string,
  gamificationJson: string
): Promise<void> {
  if (!uid) return;
  const userPath = `users/${uid}`;
  try {
    const safeJson = serializeRewardStateSafe(gamificationJson, 15800);
    await updateDoc(doc(db, 'users', uid), {
      gamificationJson: safeJson,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not sync student gamification profile:', userPath, err);
  }
}

export async function saveStudentAvatarConfigToProfile(
  uid: string,
  avatarConfig: {
    skin: string;
    hair: string;
    outfit: string;
    eyes: string;
    accessory: string;
    frameId?: string | null;
  },
  gamificationJson?: string
): Promise<void> {
  if (!uid) return;
  const userPath = `users/${uid}`;
  const cleanPayload = {
    skin: clampStr(avatarConfig.skin || '#FAD4B8', 16),
    hair: clampStr(avatarConfig.hair || 'hair_undercut', 40),
    outfit: clampStr(avatarConfig.outfit || 'outfit_christmas_sweater', 40),
    eyes: clampStr(avatarConfig.eyes || 'eyes_round', 40),
    accessory: clampStr(avatarConfig.accessory || 'acc_none', 40),
    frameId: clampStr(avatarConfig.frameId || '', 64),
  };
  try {
    await updateDoc(doc(db, 'users', uid), {
      avatarConfig: cleanPayload,
      ...(gamificationJson
        ? { gamificationJson: serializeRewardStateSafe(gamificationJson, 15800) }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }
}

export async function awardLabIdToUserProfile(
  uid: string,
  labId: string,
  gamificationJson?: string,
  options?: { throwOnError?: boolean }
): Promise<void> {
  const cleanLabId = (labId || '').trim().slice(0, 128);
  if (!uid || !cleanLabId) return;
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      awardedLabIds: arrayUnion(cleanLabId),
      ...(gamificationJson
        ? { gamificationJson: serializeRewardStateSafe(gamificationJson, 15800) }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not append awardedLabId to user profile:', userPath, err);
    if (options?.throwOnError) {
      throw err;
    }
  }
}

export async function fetchStudentUserProfileForTeacher(
  uid: string
): Promise<UserProfile | null> {
  const cleanUid = (uid || '').trim();
  if (!cleanUid) return null;
  try {
    const snap = await getDoc(doc(db, 'users', cleanUid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch {
    return null;
  }
}

export async function saveTeacherAiKeysToProfile(
  uid: string,
  keys: { aiGeminiKey: string; aiGroqKey: string }
): Promise<void> {
  if (!uid) return;
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      aiGeminiKey: clampStr(keys.aiGeminiKey, 1500),
      aiGroqKey: clampStr(keys.aiGroqKey, 1500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }
}

export async function ensureTeacherProfileAndSeed(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let profile = await getUserProfile(user.uid);

  if (!profile) {
    const newProfile: UserProfile = {
      uid: user.uid,
      email: clampStr(user.email || 'giaovien@diem10.edu.vn', 200),
      displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Giáo viên', 120),
      role: 'teacher',
      seeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, newProfile);
      profile = { ...newProfile, seeded: false };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
  } else if (profile.role !== 'teacher') {
    try {
      await updateDoc(userRef, {
        role: 'teacher',
        updatedAt: serverTimestamp(),
      });
      profile.role = 'teacher';
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  }

  // Always verify that the teacher has classroom data when logging into teacher portal
  let hasClasses = false;
  try {
    const clsSnap = await getDocs(
      query(collection(db, 'classes'), where('teacherId', '==', user.uid))
    );
    hasClasses = !clsSnap.empty;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'classes');
  }

  if (!profile.seeded || !hasClasses) {
    await seedDemoDataForTeacher(user.uid);
    if (!profile.seeded) {
      try {
        await updateDoc(userRef, {
          seeded: true,
          updatedAt: serverTimestamp(),
        });
        profile.seeded = true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    }
  } else {
    await ensureStudentCodesSynced(user.uid);
  }

  return profile;
}

export async function ensureStudentCodesSynced(teacherId: string): Promise<void> {
  const sessionKey = `student_codes_synced_${teacherId}`;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage?.getItem(sessionKey) === '1') {
      return;
    }
  } catch {
    // Ignore storage read error
  }

  try {
    const existingCodesSnap = await getDocs(
      query(collection(db, 'studentCodes'), where('teacherId', '==', teacherId))
    );
    const existingIds = new Set(existingCodesSnap.docs.map((d) => d.id));

    const classesSnap = await getDocs(
      query(collection(db, 'classes'), where('teacherId', '==', teacherId))
    );
    if (classesSnap.empty) return;

    const batch = writeBatch(db);
    let writes = 0;

    for (const clsDoc of classesSnap.docs) {
      const cls = clsDoc.data() as Classroom;
      const stuSnap = await getDocs(
        query(collection(db, 'classes', cls.id, 'students'), where('teacherId', '==', teacherId))
      );
      const classStudents = stuSnap.docs.map((d) => d.data() as StudentRecord);
      classStudents.forEach((stu) => {
        const code = normalizeStudentCode(stu.studentCode);
        if (!code) return;
        const docId = buildStudentCodeDocId(teacherId, code);
        if (!existingIds.has(docId)) {
          existingIds.add(docId);
          batch.set(doc(db, 'studentCodes', docId), {
            id: docId,
            teacherId,
            classId: cls.id,
            className: clampStr(cls.name, 100) || 'Lớp',
            studentCode: code,
            studentName: clampStr(stu.fullName, 120) || 'Học sinh',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          writes++;
        }
      });
      await syncSingleClassRoster(cls, classStudents);
    }

    if (writes > 0) {
      await batch.commit();
    }

    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage?.setItem(sessionKey, '1');
      }
    } catch {
      // Ignore storage write error
    }
  } catch (err) {
    console.warn('Could not sync studentCodes index:', err);
  }
}

export async function seedDemoDataForTeacher(teacherId: string): Promise<void> {
  const batch = writeBatch(db);
  const uidPrefix = teacherId.slice(0, 8).replace(/[^a-zA-Z0-9_-]/g, '');
  let batch1Writes = 0;

  // Check existing classes/exams so we only create missing seed docs (preserving existing createdAt rules)
  const existingClassIds = new Set<string>();
  try {
    const clsSnap = await getDocs(
      query(collection(db, 'classes'), where('teacherId', '==', teacherId))
    );
    clsSnap.docs.forEach((d) => existingClassIds.add(d.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'classes');
  }

  const seededClassIds: string[] = [];
  for (const clsTemplate of SEED_CLASSES) {
    const classId = `${clsTemplate.idSuffix}_${uidPrefix}`;
    if (!existingClassIds.has(classId)) {
      const classRef = doc(db, 'classes', classId);
      batch.set(classRef, {
        id: classId,
        teacherId,
        name: clsTemplate.name,
        subject: clsTemplate.subject,
        grade: clsTemplate.grade,
        academicYear: clsTemplate.academicYear,
        joinCode: `${clsTemplate.joinCode}_${uidPrefix.slice(0, 4).toUpperCase()}`,
        studentCount: clsTemplate.students.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch1Writes++;
      seededClassIds.push(classId);
    }
  }

  const seedExamTemplates = [
    { suffix: '05', title: 'Đề ôn số 5 — Vật lí 12 (Ôn tập chương)', code: `VL12CH1_05` },
    { suffix: '06', title: 'Đề ôn số 6 — Vật lí 12 (Ôn tập học kỳ)', code: `VL12HK1_06` },
    { suffix: '07', title: 'Đề ôn số 7 — Vật lí 12 (Ôn thi TNPT)', code: `TNPT12_07` },
    { suffix: '08', title: 'ĐỀ ÔN SỐ 8_HK1 VL12', code: `VL12HK108` },
  ];

  for (const tpl of seedExamTemplates) {
    const examId = `exam_vl12_${tpl.suffix}_${uidPrefix}`;
    const examRef = doc(db, 'exams', examId);
    let examExists = false;
    try {
      const examSnap = await getDoc(examRef);
      examExists = examSnap.exists();
    } catch {
      examExists = false;
    }

    if (!examExists) {
      batch.set(examRef, {
        id: examId,
        teacherId,
        title: tpl.title,
        subject: 'Vật lí',
        examCode: tpl.code,
        durationMinutes: 45,
        isPublished: true,
        questionCount: PHYSICS_12_QUESTIONS.length,
        questions: PHYSICS_12_QUESTIONS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch1Writes++;
    }
  }

  if (batch1Writes > 0) {
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed/classes_and_exam');
    }
  }

  // Query existing studentCodes & submissions/messages so we never overwrite immutable createdAt/submittedAt
  const existingCodeIds = new Set<string>();
  try {
    const codesSnap = await getDocs(
      query(collection(db, 'studentCodes'), where('teacherId', '==', teacherId))
    );
    codesSnap.docs.forEach((d) => existingCodeIds.add(d.id));
  } catch {
    // Fallback safely
  }

  // Write subcollection students & submissions in a second batch (after parent docs exist)
  const batch2 = writeBatch(db);
  let batch2Writes = 0;

  for (const clsTemplate of SEED_CLASSES) {
    const classId = `${clsTemplate.idSuffix}_${uidPrefix}`;
    if (!seededClassIds.includes(classId)) continue;
    clsTemplate.students.forEach((stu, idx) => {
      const stuId = `stu_${clsTemplate.idSuffix}_${idx + 1}_${uidPrefix}`;
      const stuRef = doc(db, 'classes', classId, 'students', stuId);
      batch2.set(stuRef, {
        id: stuId,
        classId,
        teacherId,
        fullName: stu.fullName,
        studentCode: stu.studentCode,
        parentPhone: stu.parentPhone,
        parentName: stu.parentName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch2Writes++;

      const normCode = normalizeStudentCode(stu.studentCode);
      if (normCode) {
        const codeDocId = buildStudentCodeDocId(teacherId, normCode);
        const codeRef = doc(db, 'studentCodes', codeDocId);
        if (existingCodeIds.has(codeDocId)) {
          batch2.update(codeRef, {
            classId,
            className: clsTemplate.name,
            studentName: stu.fullName,
            updatedAt: serverTimestamp(),
          });
        } else {
          existingCodeIds.add(codeDocId);
          batch2.set(codeRef, {
            id: codeDocId,
            teacherId,
            classId,
            className: clsTemplate.name,
            studentCode: normCode,
            studentName: stu.fullName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        batch2Writes++;
      }
    });
  }

  const firstExamId = `exam_vl12_05_${uidPrefix}`;
  const firstExamTitle = 'Đề ôn số 5 — Vật lí 12 (Ôn tập chương)';
  let primaryExamExists = false;
  try {
    primaryExamExists = (await getDoc(doc(db, 'exams', firstExamId))).exists();
  } catch {
    primaryExamExists = false;
  }

  if (primaryExamExists) {
    for (const sub of SEED_SUBMISSIONS) {
      const subId = `${sub.idSuffix}_${uidPrefix}`;
      const subRef = doc(db, 'submissions', subId);
      let subExists = false;
      try {
        subExists = (await getDoc(subRef)).exists();
      } catch {
        subExists = false;
      }
      if (subExists) continue;

      const totalScore = Number(
        sub.answers.reduce((sum, a) => sum + a.score, 0).toFixed(2)
      );
      batch2.set(subRef, {
        id: subId,
        examId: firstExamId,
        examTitle: firstExamTitle,
        teacherId,
        studentUid: teacherId,
        studentName: sub.studentName,
        className: sub.className,
        durationSeconds: sub.durationSeconds,
        violationCount: sub.violationCount,
        status: 'graded',
        totalScore,
        maxScore: 10,
        teacherComment: sub.teacherComment,
        aiAnalysis: '',
        parentPhone: sub.parentPhone,
        answers: sub.answers,
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch2Writes++;
    }

    const sampleMsgId = `msg_thu_${uidPrefix}`;
    const msgRef = doc(db, 'parentMessages', sampleMsgId);
    let msgExists = false;
    try {
      msgExists = (await getDoc(msgRef)).exists();
    } catch {
      msgExists = false;
    }
    if (!msgExists) {
      batch2.set(msgRef, {
        id: sampleMsgId,
        teacherId,
        submissionId: `sub_thu_${uidPrefix}`,
        studentName: 'Ngô Thị Minh Thư',
        className: '12A1',
        examTitle: firstExamTitle,
        parentPhone: '0908123456',
        content: `Kính gửi phụ huynh em Ngô Thị Minh Thư,\nKết quả bài "${firstExamTitle}" của em đạt 7/10 điểm. Em nắm chắc phần nhiệt học, cần chú ý thêm bài tập đổi đơn vị phần từ trường.\nTrân trọng.`,
        status: 'sent',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch2Writes++;
    }
  }

  if (batch2Writes > 0) {
    try {
      await batch2.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed/students_and_submissions');
    }
  }

  for (const clsTemplate of SEED_CLASSES) {
    const classId = `${clsTemplate.idSuffix}_${uidPrefix}`;
    await syncClassRosterByClassId(classId, teacherId);
  }
}

export function subscribeTeacherWorkspace(
  teacherId: string,
  onClasses: (items: Classroom[]) => void,
  onExams: (items: Exam[]) => void,
  onSubmissions: (items: Submission[]) => void,
  onMessages: (items: ParentMessage[]) => void
): () => void {
  let latestExams: Exam[] = [];
  let latestSubs: Submission[] = [];
  let examsReady = false;
  let subsReady = false;
  let journalSyncTimer: number | null = null;

  const scheduleJournalSync = () => {
    if (!examsReady || !subsReady) return;
    if (journalSyncTimer !== null) {
      window.clearTimeout(journalSyncTimer);
    }
    journalSyncTimer = window.setTimeout(() => {
      void syncStudentJournalsForTeacher(teacherId, latestSubs, latestExams);
    }, 600);
  };

  const unsubClasses = onSnapshot(
    query(collection(db, 'classes'), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Classroom);
      rows.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      onClasses(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
  );

  const unsubExams = onSnapshot(
    query(collection(db, 'exams'), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) => hydrateExam(d.data() as Exam));
      latestExams = rows;
      examsReady = true;
      onExams(rows);
      scheduleJournalSync();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'exams')
  );

  const unsubSubs = onSnapshot(
    query(collection(db, 'submissions'), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Submission);
      latestSubs = rows;
      subsReady = true;
      onSubmissions(rows);
      scheduleJournalSync();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'submissions')
  );

  const unsubMsgs = onSnapshot(
    query(collection(db, 'parentMessages'), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as ParentMessage);
      onMessages(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'parentMessages')
  );

  return () => {
    if (journalSyncTimer !== null) {
      window.clearTimeout(journalSyncTimer);
    }
    unsubClasses();
    unsubExams();
    unsubSubs();
    unsubMsgs();
  };
}

export function subscribeClassStudents(
  classId: string,
  teacherId: string,
  onStudents: (items: StudentRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `classes/${classId}/students`;
  return onSnapshot(
    query(collection(db, 'classes', classId, 'students'), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as StudentRecord);
      rows.sort(compareStudentsByCode);
      onStudents(rows);
    },
    (err) => {
      console.warn(`Firestore listener warning on ${path}:`, err);
      onError?.(err);
    }
  );
}

export async function createClassroom(
  teacherId: string,
  input: {
    name: string;
    subject: string;
    grade: string;
    academicYear: string;
    joinCode?: string;
    weeklyXpTarget?: number;
    attendanceBonusScore?: number;
  }
): Promise<string> {
  if (!teacherId) {
    throw new Error('Không xác định được tài khoản giáo viên.');
  }
  const id = makeSafeId('cls');
  let joinCode = '';
  if (input.joinCode && input.joinCode.trim().length > 0) {
    const normalized = normalizeJoinCode(input.joinCode);
    if (normalized.length < 3 || normalized.length > 20 || !/^[A-Z0-9_-]{3,20}$/.test(normalized)) {
      throw new Error(
        'Mã lớp phải dài từ 3 đến 20 ký tự, chỉ gồm chữ cái không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).'
      );
    }
    try {
      const existingRoster = await getDoc(doc(db, 'classRosters', normalized));
      if (existingRoster.exists()) {
        throw new Error(`Mã lớp "${normalized}" đã tồn tại. Vui lòng chọn mã lớp khác.`);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('đã tồn tại')) {
        throw err;
      }
    }
    joinCode = normalized;
  } else {
    const randSuffix = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');
    const namePrefix = stripVietnameseAccents(input.name)
      .replace(/\s+/g, '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .toUpperCase()
      .slice(0, 14);
    const rawJoin = namePrefix ? `${namePrefix}_${randSuffix}` : `CLS_${randSuffix}`;
    joinCode = safeCode(rawJoin, `CLS_${randSuffix}`, 20);
  }

  const path = `classes/${id}`;
  const newClass: Classroom = {
    id,
    teacherId,
    name: clampStr(input.name, 100) || 'Lớp mới',
    subject: clampStr(input.subject, 80) || 'Vật lí',
    grade: clampStr(input.grade, 30),
    academicYear: clampStr(input.academicYear, 30) || '2025–2026',
    joinCode,
    studentCount: 0,
    weeklyXpTarget: normalizeClassWeeklyTarget(input.weeklyXpTarget),
    attendanceBonusScore: normalizeAttendanceBonusScore(input.attendanceBonusScore),
  };
  try {
    await setDoc(doc(db, 'classes', id), {
      ...newClass,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await syncSingleClassRoster(newClass, []);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateClassroom(
  classId: string,
  teacherId: string,
  patch: {
    name?: string;
    subject?: string;
    grade?: string;
    academicYear?: string;
    joinCode?: string;
    weeklyXpTarget?: number;
    attendanceBonusScore?: number;
  }
): Promise<void> {
  const path = `classes/${classId}`;
  const clsSnap = await getDoc(doc(db, 'classes', classId));
  if (!clsSnap.exists()) {
    throw new Error('Không tìm thấy lớp học cần chỉnh sửa.');
  }
  const existingCls = clsSnap.data() as Classroom;
  if (existingCls.teacherId !== teacherId) {
    throw new Error('Bạn không có quyền chỉnh sửa lớp học này.');
  }

  const oldJoinCode = normalizeJoinCode(existingCls.joinCode);
  let nextJoinCode = oldJoinCode;
  if (patch.joinCode !== undefined) {
    nextJoinCode = normalizeJoinCode(patch.joinCode);
    if (
      nextJoinCode.length < 3 ||
      nextJoinCode.length > 20 ||
      !/^[A-Z0-9_-]{3,20}$/.test(nextJoinCode)
    ) {
      throw new Error(
        'Mã lớp phải dài từ 3 đến 20 ký tự, chỉ gồm chữ cái không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).'
      );
    }
    if (nextJoinCode !== oldJoinCode) {
      try {
        const collisionSnap = await getDoc(doc(db, 'classRosters', nextJoinCode));
        if (collisionSnap.exists()) {
          const collisionData = collisionSnap.data() as ClassRoster;
          if (collisionData.classId !== classId) {
            throw new Error(
              `Mã lớp "${nextJoinCode}" đang được dùng cho lớp ${collisionData.className || 'khác'}. Vui lòng chọn mã lớp khác.`
            );
          }
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('đang được dùng')) {
          throw err;
        }
      }
    }
  }

  const nextName =
    patch.name !== undefined
      ? clampStr(patch.name, 100) || existingCls.name
      : existingCls.name;
  const nextSubject =
    patch.subject !== undefined
      ? clampStr(patch.subject, 80) || existingCls.subject
      : existingCls.subject;
  const nextGrade =
    patch.grade !== undefined ? clampStr(patch.grade, 30) : existingCls.grade;
  const nextAcademicYear =
    patch.academicYear !== undefined
      ? clampStr(patch.academicYear, 30) || existingCls.academicYear
      : existingCls.academicYear;
  const nextWeeklyXpTarget =
    patch.weeklyXpTarget !== undefined
      ? normalizeClassWeeklyTarget(patch.weeklyXpTarget)
      : normalizeClassWeeklyTarget(existingCls.weeklyXpTarget);
  const nextAttendanceBonusScore =
    patch.attendanceBonusScore !== undefined
      ? normalizeAttendanceBonusScore(patch.attendanceBonusScore)
      : normalizeAttendanceBonusScore(existingCls.attendanceBonusScore);

  try {
    await updateDoc(doc(db, 'classes', classId), {
      name: nextName,
      subject: nextSubject,
      grade: nextGrade,
      academicYear: nextAcademicYear,
      joinCode: nextJoinCode,
      weeklyXpTarget: nextWeeklyXpTarget,
      attendanceBonusScore: nextAttendanceBonusScore,
      updatedAt: serverTimestamp(),
    });

    const updatedCls: Classroom = {
      ...existingCls,
      name: nextName,
      subject: nextSubject,
      grade: nextGrade,
      academicYear: nextAcademicYear,
      joinCode: nextJoinCode,
      weeklyXpTarget: nextWeeklyXpTarget,
      attendanceBonusScore: nextAttendanceBonusScore,
    };

    const stuSnap = await getDocs(
      query(collection(db, 'classes', classId, 'students'), where('teacherId', '==', teacherId))
    );
    const students = stuSnap.docs.map((d) => d.data() as StudentRecord);

    if (nextJoinCode !== oldJoinCode) {
      await syncSingleClassRoster(updatedCls, students);
      if (oldJoinCode.length >= 3) {
        try {
          await deleteDoc(doc(db, 'classRosters', oldJoinCode));
        } catch {
          // Ignore if old roster did not exist
        }
      }
    } else {
      await syncSingleClassRoster(updatedCls, students);
    }

    if (nextName !== existingCls.name) {
      try {
        const codesSnap = await getDocs(
          query(
            collection(db, 'studentCodes'),
            where('teacherId', '==', teacherId),
            where('classId', '==', classId)
          )
        );
        if (!codesSnap.empty) {
          const codeBatch = writeBatch(db);
          codesSnap.docs.forEach((d) => {
            codeBatch.update(d.ref, {
              className: nextName,
              updatedAt: serverTimestamp(),
            });
          });
          await codeBatch.commit();
        }
      } catch (syncErr) {
        console.warn('Could not update className in studentCodes:', syncErr);
      }

      try {
        const examsSnap = await getDocs(
          query(collection(db, 'exams'), where('teacherId', '==', teacherId))
        );
        const affectedExams = examsSnap.docs.filter((d) => {
          const ex = d.data() as Exam;
          return Array.isArray(ex.assignedClassIds) && ex.assignedClassIds.includes(classId);
        });
        if (affectedExams.length > 0) {
          const clsSnapAll = await getDocs(
            query(collection(db, 'classes'), where('teacherId', '==', teacherId))
          );
          const classNameById = new Map<string, string>(
            clsSnapAll.docs.map((d) => [d.id, (d.data() as Classroom).name])
          );
          classNameById.set(classId, nextName);
          const examBatch = writeBatch(db);
          affectedExams.forEach((d) => {
            const ex = d.data() as Exam;
            const ids = ex.assignedClassIds || [];
            examBatch.update(d.ref, {
              assignedClassNames: ids.map((id) => clampStr(classNameById.get(id) || id, 100)),
              updatedAt: serverTimestamp(),
            });
          });
          await examBatch.commit();
        }
      } catch (examSyncErr) {
        console.warn('Could not update assignedClassNames in exams:', examSyncErr);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

function normalizeClassLabel(val: string | undefined | null): string {
  return (val ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

async function commitDeletesInChunks(refs: DocumentReference[]): Promise<void> {
  if (refs.length === 0) return;
  const seen = new Set<string>();
  const uniqueRefs = refs.filter((ref) => {
    if (seen.has(ref.path)) return false;
    seen.add(ref.path);
    return true;
  });
  for (let i = 0; i < uniqueRefs.length; i += 350) {
    const batch = writeBatch(db);
    uniqueRefs.slice(i, i + 350).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

export async function deleteClassroom(
  classId: string,
  teacherId?: string
): Promise<{
  deletedSubmissions: number;
  deletedHomeworkSessions: number;
  deletedChecks: number;
}> {
  const path = `classes/${classId}`;
  try {
    let joinCodeToDelete = '';
    let clsName = '';
    try {
      const clsSnap = await getDoc(doc(db, 'classes', classId));
      if (clsSnap.exists()) {
        const clsData = clsSnap.data() as Classroom;
        joinCodeToDelete = normalizeJoinCode(clsData.joinCode);
        clsName = (clsData.name || '').trim();
      }
    } catch {
      // Ignore pre-read issues
    }

    const normTargetName = normalizeClassLabel(clsName);
    let deletedSubmissions = 0;
    let deletedHomeworkSessions = 0;
    let deletedChecks = 0;
    let otherHasSameJoin = false;

    if (teacherId) {
      let remainingClasses: Classroom[] = [];
      try {
        const allClsSnap = await getDocs(
          query(collection(db, 'classes'), where('teacherId', '==', teacherId))
        );
        remainingClasses = allClsSnap.docs
          .map((d) => d.data() as Classroom)
          .filter((c) => c.id !== classId);
      } catch {
        remainingClasses = [];
      }

      const otherHasSameName = Boolean(
        normTargetName &&
          remainingClasses.some((c) => normalizeClassLabel(c.name) === normTargetName)
      );
      otherHasSameJoin = Boolean(
        joinCodeToDelete.length >= 3 &&
          remainingClasses.some((c) => normalizeJoinCode(c.joinCode) === joinCodeToDelete)
      );

      // 1. Delete students in subcollection + linked studentCodes (must run before deleting classes/{classId})
      try {
        const stuDeleteRefs: DocumentReference[] = [];
        const stuSnap = await getDocs(
          query(collection(db, 'classes', classId, 'students'), where('teacherId', '==', teacherId))
        );
        stuSnap.docs.forEach((d) => {
          stuDeleteRefs.push(d.ref);
          const stu = d.data() as StudentRecord;
          const normCode = normalizeStudentCode(stu.studentCode);
          if (normCode) {
            stuDeleteRefs.push(doc(db, 'studentCodes', buildStudentCodeDocId(teacherId, normCode)));
          }
        });
        try {
          const codesSnap = await getDocs(
            query(collection(db, 'studentCodes'), where('teacherId', '==', teacherId))
          );
          codesSnap.docs.forEach((d) => {
            const sc = d.data() as { classId?: string };
            if (sc.classId === classId) {
              stuDeleteRefs.push(d.ref);
            }
          });
        } catch {
          // Ignore secondary index lookup errors
        }
        await commitDeletesInChunks(stuDeleteRefs);
      } catch (cleanupErr) {
        console.warn('Could not clean up student docs while deleting class:', cleanupErr);
      }

      // 2. Delete homeworkSessions belonging to this class
      const deletedSessionIds: string[] = [];
      try {
        const hwSnap = await getDocs(
          query(collection(db, 'homeworkSessions'), where('teacherId', '==', teacherId))
        );
        const hwRefs: DocumentReference[] = [];
        hwSnap.docs.forEach((d) => {
          const item = d.data() as HomeworkSession;
          if (item.classId === classId) {
            hwRefs.push(d.ref);
            deletedSessionIds.push(item.id || d.id);
          }
        });
        await commitDeletesInChunks(hwRefs);
        deletedHomeworkSessions = hwRefs.length;
      } catch (hwErr) {
        console.warn('Could not clean up homeworkSessions while deleting class:', hwErr);
      }

      // 3. Delete handwrittenChecks belonging to this class
      const deletedCheckIds: string[] = [];
      try {
        const chkSnap = await getDocs(
          query(collection(db, 'handwrittenChecks'), where('teacherId', '==', teacherId))
        );
        const chkRefs: DocumentReference[] = [];
        chkSnap.docs.forEach((d) => {
          const item = d.data() as HandwrittenCheck;
          const matchById = item.classId === classId;
          const matchByName =
            !item.classId &&
            Boolean(normTargetName) &&
            !otherHasSameName &&
            normalizeClassLabel(item.className) === normTargetName;
          if (matchById || matchByName) {
            chkRefs.push(d.ref);
            deletedCheckIds.push(item.id || d.id);
          }
        });
        await commitDeletesInChunks(chkRefs);
        deletedChecks = chkRefs.length;
      } catch (chkErr) {
        console.warn('Could not clean up handwrittenChecks while deleting class:', chkErr);
      }

      // 4. Delete submissions belonging to this class
      let allSubs: Submission[] = [];
      const deletedSubIds = new Set<string>();
      try {
        const subsSnap = await getDocs(
          query(collection(db, 'submissions'), where('teacherId', '==', teacherId))
        );
        allSubs = subsSnap.docs.map((d) => d.data() as Submission);
        const subRefs: DocumentReference[] = [];
        subsSnap.docs.forEach((d) => {
          const sub = d.data() as Submission;
          const matchByJoin =
            joinCodeToDelete.length >= 3 &&
            !otherHasSameJoin &&
            normalizeJoinCode(sub.classJoinCode) === joinCodeToDelete;
          const matchByName =
            Boolean(normTargetName) &&
            !otherHasSameName &&
            normalizeClassLabel(sub.className) === normTargetName;
          if (matchByJoin || matchByName) {
            subRefs.push(d.ref);
            deletedSubIds.add(sub.id || d.id);
          }
        });
        await commitDeletesInChunks(subRefs);
        deletedSubmissions = subRefs.length;
      } catch (subErr) {
        console.warn('Could not clean up submissions while deleting class:', subErr);
      }

      // 5. Delete parentMessages linked to deleted submissions, checks, homework sessions, or className
      try {
        const msgSnap = await getDocs(
          query(collection(db, 'parentMessages'), where('teacherId', '==', teacherId))
        );
        const checkIdSet = new Set(deletedCheckIds);
        const msgRefs: DocumentReference[] = [];
        msgSnap.docs.forEach((d) => {
          const msg = d.data() as ParentMessage;
          const refId = String(msg.submissionId || '');
          const linkedToSub = deletedSubIds.has(refId);
          const linkedToCheck = checkIdSet.has(refId);
          const linkedToHw = deletedSessionIds.some((sid) => refId.startsWith(`hw_${sid}_`));
          const linkedByClass =
            Boolean(normTargetName) &&
            !otherHasSameName &&
            normalizeClassLabel(msg.className) === normTargetName;
          if (linkedToSub || linkedToCheck || linkedToHw || linkedByClass) {
            msgRefs.push(d.ref);
          }
        });
        await commitDeletesInChunks(msgRefs);
      } catch (msgErr) {
        console.warn('Could not clean up parentMessages while deleting class:', msgErr);
      }

      // 6. Remove deleted class from exams.assignedClassIds / assignedClassNames & sync studentJournals
      let latestExams: Exam[] = [];
      try {
        const examsSnap = await getDocs(
          query(collection(db, 'exams'), where('teacherId', '==', teacherId))
        );
        const classNameById = new Map<string, string>(
          remainingClasses.map((c) => [c.id, c.name])
        );
        const examUpdates: Array<{
          ref: DocumentReference;
          assignedClassIds: string[];
          assignedClassNames: string[];
        }> = [];

        latestExams = examsSnap.docs.map((d) => {
          const ex = d.data() as Exam;
          const prevIds = Array.isArray(ex.assignedClassIds) ? ex.assignedClassIds : [];
          const prevNames = Array.isArray(ex.assignedClassNames) ? ex.assignedClassNames : [];
          const hasId = prevIds.includes(classId);
          const hasName =
            Boolean(normTargetName) &&
            !otherHasSameName &&
            prevNames.some((n) => normalizeClassLabel(n) === normTargetName);

          if (!hasId && !hasName) return ex;

          const nextIds = prevIds.filter((id) => id !== classId);
          const nextNames =
            nextIds.length > 0
              ? nextIds.map((id) => clampStr(classNameById.get(id) || id, 100))
              : prevNames.filter((n) => normalizeClassLabel(n) !== normTargetName);

          examUpdates.push({
            ref: d.ref,
            assignedClassIds: nextIds,
            assignedClassNames: nextNames,
          });
          return {
            ...ex,
            assignedClassIds: nextIds,
            assignedClassNames: nextNames,
          };
        });

        for (let i = 0; i < examUpdates.length; i += 350) {
          const batch = writeBatch(db);
          examUpdates.slice(i, i + 350).forEach((u) => {
            batch.update(u.ref, {
              assignedClassIds: u.assignedClassIds,
              assignedClassNames: u.assignedClassNames,
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        }
      } catch (examSyncErr) {
        console.warn('Could not clean up exam class assignments:', examSyncErr);
      }

      if (deletedSubIds.size > 0) {
        const remainingSubs = allSubs.filter((s) => !deletedSubIds.has(s.id));
        await syncStudentJournalsForTeacher(teacherId, remainingSubs, latestExams, {
          force: true,
        });
      }
    }

    await deleteDoc(doc(db, 'classes', classId));
    if (joinCodeToDelete.length >= 3 && !otherHasSameJoin) {
      try {
        await deleteDoc(doc(db, 'classRosters', joinCodeToDelete));
      } catch {
        // Ignore if roster doc wasn't created yet
      }
    }

    return {
      deletedSubmissions,
      deletedHomeworkSessions,
      deletedChecks,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteOrphanedClassData(input: {
  teacherId: string;
  classes: Classroom[];
  targetClassLabels?: string[];
  includeUnassigned?: boolean;
}): Promise<{
  deletedSubmissions: number;
  deletedMessages: number;
  deletedHomeworkSessions: number;
  deletedChecks: number;
}> {
  const { teacherId, classes } = input;
  const existingClassIds = new Set(classes.map((c) => c.id));
  const normTargets = new Set(
    (input.targetClassLabels || [])
      .filter((lbl) => lbl !== '__unassigned__')
      .map((lbl) => normalizeClassLabel(lbl))
      .filter(Boolean)
  );
  const targetUnassigned = Boolean(
    input.includeUnassigned || (input.targetClassLabels || []).includes('__unassigned__')
  );
  const hasSpecificTargets = normTargets.size > 0 || targetUnassigned;

  try {
    const [subsSnap, hwSnap, chkSnap, msgSnap, examsSnap] = await Promise.all([
      getDocs(query(collection(db, 'submissions'), where('teacherId', '==', teacherId))),
      getDocs(query(collection(db, 'homeworkSessions'), where('teacherId', '==', teacherId))),
      getDocs(query(collection(db, 'handwrittenChecks'), where('teacherId', '==', teacherId))),
      getDocs(query(collection(db, 'parentMessages'), where('teacherId', '==', teacherId))),
      getDocs(query(collection(db, 'exams'), where('teacherId', '==', teacherId))),
    ]);

    const allSubs = subsSnap.docs.map((d) => d.data() as Submission);
    const allExams = examsSnap.docs.map((d) => d.data() as Exam);

    // 1. Identify orphaned submissions
    const orphanSubIds = new Set<string>();
    const orphanSubRefs: DocumentReference[] = [];
    const orphanedClassLabelsFound = new Set<string>();

    subsSnap.docs.forEach((d) => {
      const sub = d.data() as Submission;
      if (resolveClassForSubmission(sub, classes)) return;

      const normName = normalizeClassLabel(sub.className);
      if (hasSpecificTargets) {
        const matchesNamed = Boolean(normName && normTargets.has(normName));
        const matchesUnassigned = !normName && targetUnassigned;
        if (!matchesNamed && !matchesUnassigned) return;
      } else {
        if (!normName && !input.includeUnassigned) return;
      }

      orphanSubRefs.push(d.ref);
      orphanSubIds.add(sub.id || d.id);
      if (normName) orphanedClassLabelsFound.add(normName);
    });

    // 2. Identify orphaned homeworkSessions
    const orphanSessionIds: string[] = [];
    const orphanHwRefs: DocumentReference[] = [];
    hwSnap.docs.forEach((d) => {
      const item = d.data() as HomeworkSession;
      if (existingClassIds.has(item.classId)) return;
      const normName = normalizeClassLabel(item.className);
      if (hasSpecificTargets) {
        const matchesNamed = Boolean(normName && normTargets.has(normName));
        if (!matchesNamed) return;
      }
      orphanHwRefs.push(d.ref);
      orphanSessionIds.push(item.id || d.id);
    });

    // 3. Identify orphaned handwrittenChecks
    const orphanCheckIds = new Set<string>();
    const orphanChkRefs: DocumentReference[] = [];
    chkSnap.docs.forEach((d) => {
      const item = d.data() as HandwrittenCheck;
      if (item.classId && existingClassIds.has(item.classId)) return;
      const normName = normalizeClassLabel(item.className);
      if (classes.some((c) => normName && normalizeClassLabel(c.name) === normName)) return;

      if (hasSpecificTargets) {
        const matchesNamed = Boolean(normName && normTargets.has(normName));
        const matchesUnassigned = !normName && targetUnassigned;
        if (!matchesNamed && !matchesUnassigned) return;
      } else if (!item.classId && !normName) {
        return;
      }

      orphanChkRefs.push(d.ref);
      orphanCheckIds.add(item.id || d.id);
    });

    // 4. Identify orphaned parentMessages linked to removed subs/sessions/checks or deleted class names
    const orphanMsgRefs: DocumentReference[] = [];
    const activeClassNames = new Set(classes.map((c) => normalizeClassLabel(c.name)));
    msgSnap.docs.forEach((d) => {
      const msg = d.data() as ParentMessage;
      const refId = String(msg.submissionId || '');
      const normMsgClass = normalizeClassLabel(msg.className);
      const linkedToDeleted =
        orphanSubIds.has(refId) ||
        orphanCheckIds.has(refId) ||
        orphanSessionIds.some((sid) => refId.startsWith(`hw_${sid}_`));
      const matchedDeletedClassName =
        Boolean(normMsgClass) &&
        !activeClassNames.has(normMsgClass) &&
        (hasSpecificTargets
          ? normTargets.has(normMsgClass)
          : orphanedClassLabelsFound.has(normMsgClass) || !hasSpecificTargets);

      if (linkedToDeleted || matchedDeletedClassName) {
        orphanMsgRefs.push(d.ref);
      }
    });

    await commitDeletesInChunks([
      ...orphanMsgRefs,
      ...orphanSubRefs,
      ...orphanHwRefs,
      ...orphanChkRefs,
    ]);

    // 5. Full cleanup also purges orphaned studentCodes & exam assignedClassIds pointing to deleted classes
    if (!hasSpecificTargets) {
      try {
        const codesSnap = await getDocs(
          query(collection(db, 'studentCodes'), where('teacherId', '==', teacherId))
        );
        const strayCodeRefs = codesSnap.docs
          .filter((d) => {
            const cid = String((d.data() as { classId?: string }).classId || '');
            return cid && !existingClassIds.has(cid);
          })
          .map((d) => d.ref);
        await commitDeletesInChunks(strayCodeRefs);
      } catch {
        // Ignore optional stray index cleanup error
      }

      try {
        const classNameById = new Map<string, string>(classes.map((c) => [c.id, c.name]));
        const examBatch = writeBatch(db);
        let examUpdateCount = 0;
        examsSnap.docs.forEach((d) => {
          const ex = d.data() as Exam;
          const prevIds = Array.isArray(ex.assignedClassIds) ? ex.assignedClassIds : [];
          const nextIds = prevIds.filter((id) => existingClassIds.has(id));
          if (nextIds.length !== prevIds.length) {
            examBatch.update(d.ref, {
              assignedClassIds: nextIds,
              assignedClassNames: nextIds.map((id) => clampStr(classNameById.get(id) || id, 100)),
              updatedAt: serverTimestamp(),
            });
            examUpdateCount++;
          }
        });
        if (examUpdateCount > 0) {
          await examBatch.commit();
        }
      } catch {
        // Ignore optional exam assignment cleanup error
      }
    }

    if (orphanSubIds.size > 0) {
      const remainingSubs = allSubs.filter((s) => !orphanSubIds.has(s.id));
      await syncStudentJournalsForTeacher(teacherId, remainingSubs, allExams, {
        force: true,
      });
    }

    return {
      deletedSubmissions: orphanSubRefs.length,
      deletedMessages: orphanMsgRefs.length,
      deletedHomeworkSessions: orphanHwRefs.length,
      deletedChecks: orphanChkRefs.length,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'submissions/orphanCleanup');
  }
}

export async function addStudentsToClass(
  classId: string,
  teacherId: string,
  currentCount: number,
  students: {
    fullName: string;
    studentCode?: string;
    parentPhone?: string;
    parentName?: string;
    email?: string;
  }[],
  className = ''
): Promise<void> {
  const rawValid = students.filter((s) => s.fullName.trim().length > 0);
  if (rawValid.length === 0) return;

  // Deduplicate incoming rows by normalized name, preferring G... code and merging non-empty metadata
  const dedupedByName = new Map<
    string,
    {
      fullName: string;
      studentCode: string;
      parentPhone: string;
      parentName: string;
      email: string;
    }
  >();
  for (const stu of rawValid.slice(0, 200)) {
    const cleanName = clampStr(stu.fullName, 120);
    const nameKey = normalizeStudentNameTokenKey(cleanName);
    const normCode = normalizeStudentCode(stu.studentCode);
    const cleanPhone = clampStr(stu.parentPhone || '', 30);
    const cleanParent = clampStr(stu.parentName || '', 120);
    const normEmail = normalizeStudentEmail(stu.email);
    const prev = dedupedByName.get(nameKey);
    if (!prev) {
      dedupedByName.set(nameKey, {
        fullName: cleanName,
        studentCode: normCode,
        parentPhone: cleanPhone,
        parentName: cleanParent,
        email: normEmail,
      });
    } else {
      if (rankStudentCodePriority(normCode) > rankStudentCodePriority(prev.studentCode)) {
        prev.studentCode = normCode;
        prev.fullName = cleanName;
      }
      if (!prev.parentPhone && cleanPhone) prev.parentPhone = cleanPhone;
      if (!prev.parentName && cleanParent) prev.parentName = cleanParent;
      if (!prev.email && normEmail) prev.email = normEmail;
    }
  }
  const valid = Array.from(dedupedByName.values());

  let resolvedClassName = className;
  if (!resolvedClassName) {
    try {
      const clsSnap = await getDoc(doc(db, 'classes', classId));
      if (clsSnap.exists()) {
        resolvedClassName = (clsSnap.data() as Classroom).name;
      }
    } catch {
      resolvedClassName = 'Lớp';
    }
  }

  // Load existing students in this class to update instead of creating duplicate profiles
  const existingStudents: StudentRecord[] = [];
  try {
    const stuSnap = await getDocs(
      query(collection(db, 'classes', classId, 'students'), where('teacherId', '==', teacherId))
    );
    stuSnap.docs.forEach((d) => existingStudents.push(d.data() as StudentRecord));
  } catch {
    // Proceed cleanly
  }

  const existingByCode = new Map<string, StudentRecord>();
  const existingByName = new Map<string, StudentRecord>();
  const sortedExisting = [...existingStudents].sort((a, b) => {
    const rankDiff = rankStudentCodePriority(b.studentCode) - rankStudentCodePriority(a.studentCode);
    if (rankDiff !== 0) return rankDiff;
    return compareStudentsByCode(a, b);
  });
  for (const s of sortedExisting) {
    const c = normalizeStudentCode(s.studentCode);
    const n = normalizeStudentNameTokenKey(s.fullName);
    if (c && !existingByCode.has(c)) existingByCode.set(c, s);
    if (n && !existingByName.has(n)) existingByName.set(n, s);
  }

  // Check existing studentCodes so existing index docs are updated (preserving createdAt)
  const existingCodeIds = new Set<string>();
  try {
    const existingCodesSnap = await getDocs(
      query(collection(db, 'studentCodes'), where('teacherId', '==', teacherId))
    );
    existingCodesSnap.docs.forEach((d) => existingCodeIds.add(d.id));
  } catch {
    // Proceed even if list fails
  }

  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  const writtenInBatchCodes = new Set<string>();
  let createdNewCount = 0;

  valid.forEach((stu) => {
    const normCode = normalizeStudentCode(stu.studentCode);
    const nameKey = normalizeStudentNameTokenKey(stu.fullName);
    const normEmail = normalizeStudentEmail(stu.email);

    const existingMatch =
      (normCode ? existingByCode.get(normCode) : undefined) ||
      (nameKey ? existingByName.get(nameKey) : undefined);

    let effectiveCode = normCode;
    let effectiveName = stu.fullName;

    if (existingMatch) {
      const existingCode = normalizeStudentCode(existingMatch.studentCode);
      effectiveCode =
        rankStudentCodePriority(normCode) > rankStudentCodePriority(existingCode)
          ? normCode
          : existingCode || normCode;
      effectiveName = clampStr(stu.fullName || existingMatch.fullName, 120);
      const mergedPhone = clampStr(stu.parentPhone || existingMatch.parentPhone || '', 30);
      const mergedParentName = clampStr(stu.parentName || existingMatch.parentName || '', 120);
      const mergedEmail = normEmail || normalizeStudentEmail(existingMatch.email);

      const stuRef = doc(db, 'classes', classId, 'students', existingMatch.id);
      ops.push((b) =>
        b.update(stuRef, {
          fullName: effectiveName,
          studentCode: effectiveCode,
          parentPhone: mergedPhone,
          parentName: mergedParentName,
          ...(mergedEmail ? { email: mergedEmail } : {}),
          updatedAt: serverTimestamp(),
        })
      );

      if (effectiveCode) existingByCode.set(effectiveCode, { ...existingMatch, studentCode: effectiveCode, fullName: effectiveName });
      if (nameKey) existingByName.set(nameKey, { ...existingMatch, studentCode: effectiveCode, fullName: effectiveName });
    } else {
      const id = makeSafeId('stu');
      const ref = doc(db, 'classes', classId, 'students', id);
      const createdRec: StudentRecord = {
        id,
        classId,
        teacherId,
        fullName: effectiveName,
        studentCode: effectiveCode,
        parentPhone: stu.parentPhone,
        parentName: stu.parentName,
        ...(normEmail ? { email: normEmail } : {}),
      };
      ops.push((b) =>
        b.set(ref, {
          ...createdRec,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      createdNewCount++;
      if (effectiveCode) existingByCode.set(effectiveCode, createdRec);
      if (nameKey) existingByName.set(nameKey, createdRec);
    }

    if (effectiveCode) {
      const codeDocId = buildStudentCodeDocId(teacherId, effectiveCode);
      if (!writtenInBatchCodes.has(codeDocId)) {
        writtenInBatchCodes.add(codeDocId);
        const codeRef = doc(db, 'studentCodes', codeDocId);
        if (existingCodeIds.has(codeDocId)) {
          ops.push((b) =>
            b.update(codeRef, {
              classId,
              className: clampStr(resolvedClassName, 100) || 'Lớp',
              studentName: effectiveName,
              updatedAt: serverTimestamp(),
            })
          );
        } else {
          existingCodeIds.add(codeDocId);
          ops.push((b) =>
            b.set(codeRef, {
              id: codeDocId,
              teacherId,
              classId,
              className: clampStr(resolvedClassName, 100) || 'Lớp',
              studentCode: effectiveCode,
              studentName: effectiveName,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
      }
    }
  });

  const baseCount = existingStudents.length > 0 ? existingStudents.length : currentCount;
  const nextCount = Math.min(1000, baseCount + createdNewCount);
  ops.push((b) =>
    b.update(doc(db, 'classes', classId), {
      studentCount: nextCount,
      updatedAt: serverTimestamp(),
    })
  );

  try {
    for (let i = 0; i < ops.length; i += 350) {
      const batch = writeBatch(db);
      ops.slice(i, i + 350).forEach((applyOp) => applyOp(batch));
      await batch.commit();
    }
    await syncClassRosterByClassId(classId, teacherId);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/students`);
  }
}

export async function updateStudentRecord(
  classId: string,
  studentId: string,
  patch: {
    fullName: string;
    studentCode: string;
    parentPhone: string;
    parentName: string;
    email?: string;
  },
  meta?: { teacherId?: string; className?: string; previousCode?: string }
): Promise<void> {
  const path = `classes/${classId}/students/${studentId}`;
  const normCode = normalizeStudentCode(patch.studentCode);
  const normEmail = normalizeStudentEmail(patch.email);
  try {
    await updateDoc(doc(db, 'classes', classId, 'students', studentId), {
      fullName: clampStr(patch.fullName, 120),
      studentCode: normCode || clampStr(patch.studentCode, 40),
      parentPhone: clampStr(patch.parentPhone, 30),
      parentName: clampStr(patch.parentName, 120),
      ...(patch.email !== undefined ? { email: normEmail } : {}),
      updatedAt: serverTimestamp(),
    });

    if (meta?.teacherId) {
      const prevNorm = normalizeStudentCode(meta.previousCode);
      if (prevNorm && prevNorm !== normCode) {
        try {
          await deleteDoc(doc(db, 'studentCodes', buildStudentCodeDocId(meta.teacherId, prevNorm)));
        } catch {
          // Ignore missing old code doc
        }
      }
      if (normCode) {
        const codeDocId = buildStudentCodeDocId(meta.teacherId, normCode);
        const existingCodeSnap = await getDoc(doc(db, 'studentCodes', codeDocId));
        if (existingCodeSnap.exists()) {
          await updateDoc(doc(db, 'studentCodes', codeDocId), {
            classId,
            className: clampStr(meta.className || 'Lớp', 100),
            studentName: clampStr(patch.fullName, 120),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'studentCodes', codeDocId), {
            id: codeDocId,
            teacherId: meta.teacherId,
            classId,
            className: clampStr(meta.className || 'Lớp', 100),
            studentCode: normCode,
            studentName: clampStr(patch.fullName, 120),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await syncClassRosterByClassId(classId, meta.teacherId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteStudentRecord(
  classId: string,
  studentId: string,
  currentCount: number,
  meta?: { teacherId?: string; studentCode?: string }
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'classes', classId, 'students', studentId));
  batch.update(doc(db, 'classes', classId), {
    studentCount: Math.max(0, currentCount - 1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    const normCode = normalizeStudentCode(meta?.studentCode);
    if (meta?.teacherId && normCode) {
      try {
        await deleteDoc(doc(db, 'studentCodes', buildStudentCodeDocId(meta.teacherId, normCode)));
      } catch {
        // Ignore if index doc doesn't exist
      }
    }
    if (meta?.teacherId) {
      await syncClassRosterByClassId(classId, meta.teacherId);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/students/${studentId}`);
  }
}

export function hydrateExam(raw: Exam): Exam {
  const firstCfg = raw.questions?.[0]?.deliveryConfig;
  const totalCount = Array.isArray(raw.questions) ? raw.questions.length : raw.questionCount || 0;
  const shuffleQuestions =
    typeof raw.shuffleQuestions === 'boolean'
      ? raw.shuffleQuestions
      : Boolean(firstCfg?.shuffleQuestions);
  const shuffleOptions =
    typeof raw.shuffleOptions === 'boolean'
      ? raw.shuffleOptions
      : Boolean(firstCfg?.shuffleOptions);
  const rawLimit =
    typeof raw.activeQuestionCount === 'number'
      ? raw.activeQuestionCount
      : firstCfg?.activeQuestionCount;
  const activeQuestionCount =
    typeof rawLimit === 'number' &&
    Number.isFinite(rawLimit) &&
    rawLimit >= 1 &&
    totalCount > 0 &&
    rawLimit < totalCount
      ? Math.round(rawLimit)
      : undefined;

  const examLocked =
    typeof raw.examLocked === 'boolean'
      ? raw.examLocked
      : Boolean(firstCfg?.examLocked);
  const rawMaxAttempts =
    typeof raw.maxAttempts === 'number'
      ? raw.maxAttempts
      : firstCfg?.maxAttempts;
  const maxAttempts =
    typeof rawMaxAttempts === 'number' &&
    Number.isFinite(rawMaxAttempts) &&
    rawMaxAttempts >= 1
      ? Math.min(99, Math.floor(rawMaxAttempts))
      : undefined;
  const rawDeadline =
    typeof raw.deadlineAt === 'string' && raw.deadlineAt.trim()
      ? raw.deadlineAt.trim()
      : typeof firstCfg?.deadlineAt === 'string' && firstCfg.deadlineAt.trim()
        ? firstCfg.deadlineAt.trim()
        : undefined;
  const deadlineAt =
    rawDeadline && Number.isFinite(Date.parse(rawDeadline)) ? rawDeadline : undefined;

  const cleanGrade = clampStr(raw.grade, 30);
  const cleanTopic = clampStr(raw.topic, 160);
  const cleanCategory = clampStr(raw.category, 160);
  return {
    ...raw,
    ...(cleanGrade ? { grade: cleanGrade } : {}),
    ...(cleanTopic ? { topic: cleanTopic } : {}),
    ...(cleanCategory ? { category: cleanCategory } : {}),
    ...(typeof raw.isPinned === 'boolean' ? { isPinned: raw.isPinned } : {}),
    shuffleQuestions,
    shuffleOptions,
    ...(activeQuestionCount ? { activeQuestionCount } : {}),
    ...(examLocked ? { examLocked: true } : {}),
    ...(maxAttempts ? { maxAttempts } : {}),
    ...(deadlineAt ? { deadlineAt } : {}),
  };
}

function buildSanitizedDeliveryConfig(
  cfg: ExamDeliveryConfig | undefined,
  questionCount: number
): ExamDeliveryConfig | undefined {
  if (!cfg) return undefined;
  const next: ExamDeliveryConfig = {};
  if (cfg.shuffleQuestions) next.shuffleQuestions = true;
  if (cfg.shuffleOptions) next.shuffleOptions = true;
  if (
    typeof cfg.activeQuestionCount === 'number' &&
    Number.isFinite(cfg.activeQuestionCount) &&
    cfg.activeQuestionCount >= 1 &&
    cfg.activeQuestionCount < questionCount
  ) {
    next.activeQuestionCount = Math.round(cfg.activeQuestionCount);
  }
  if (cfg.examLocked) next.examLocked = true;
  if (
    typeof cfg.maxAttempts === 'number' &&
    Number.isFinite(cfg.maxAttempts) &&
    cfg.maxAttempts >= 1
  ) {
    next.maxAttempts = Math.min(99, Math.floor(cfg.maxAttempts));
  }
  if (
    typeof cfg.deadlineAt === 'string' &&
    cfg.deadlineAt.trim() &&
    Number.isFinite(Date.parse(cfg.deadlineAt.trim()))
  ) {
    next.deadlineAt = new Date(Date.parse(cfg.deadlineAt.trim())).toISOString();
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

export function sanitizeExamQuestions(
  rawQuestions: ExamQuestion[],
  overrideDeliveryConfig?: ExamDeliveryConfig | null
): ExamQuestion[] {
  const usedIds = new Set<string>();
  const sliced = rawQuestions.slice(0, 100);
  const existingCfg =
    overrideDeliveryConfig === undefined
      ? rawQuestions[0]?.deliveryConfig
      : overrideDeliveryConfig || undefined;
  const normalizedCfg = buildSanitizedDeliveryConfig(existingCfg, sliced.length);

  return sliced.map((q, idx) => {
    let candidateId = (q.id || `q${idx + 1}`).trim() || `q${idx + 1}`;
    if (usedIds.has(candidateId)) {
      candidateId = makeSafeId('q');
    }
    usedIds.add(candidateId);

    const clean: ExamQuestion = {
      id: candidateId,
      index: idx + 1,
      type:
        q.type === 'true_false' ||
        q.type === 'short_answer' ||
        q.type === 'essay'
          ? q.type
          : 'mcq',
      prompt: clampStr(q.prompt || `Câu ${idx + 1}`, 4000),
      maxScore: Math.max(0.05, Number(q.maxScore || 0.25)),
      explanation: clampStr(q.explanation || '', 4000),
    };
    if (idx === 0 && normalizedCfg) {
      clean.deliveryConfig = normalizedCfg;
    }
    if (Array.isArray(q.imageUrls) && q.imageUrls.length > 0) {
      clean.imageUrls = q.imageUrls
        .filter((u) => typeof u === 'string' && u.length > 0)
        .slice(0, 5);
    }
    if (Array.isArray(q.explanationImageUrls) && q.explanationImageUrls.length > 0) {
      clean.explanationImageUrls = q.explanationImageUrls
        .filter((u) => typeof u === 'string' && u.length > 0)
        .slice(0, 4);
    }
    const cleanTopic = clampStr(q.topic, 160);
    if (cleanTopic) {
      clean.topic = cleanTopic;
    }
    const cleanSkillTag = clampStr(q.skillTag, 120);
    if (cleanSkillTag) {
      clean.skillTag = cleanSkillTag;
    }
    if (
      q.cognitiveLevel === 'nhan_biet' ||
      q.cognitiveLevel === 'thong_hieu' ||
      q.cognitiveLevel === 'van_dung' ||
      q.cognitiveLevel === 'van_dung_cao' ||
      q.cognitiveLevel === 'chua_xac_dinh'
    ) {
      clean.cognitiveLevel = q.cognitiveLevel;
    }
    if (
      q.questionFormat === 'mcq' ||
      q.questionFormat === 'true_false' ||
      q.questionFormat === 'short_answer' ||
      q.questionFormat === 'fill_blank' ||
      q.questionFormat === 'essay'
    ) {
      clean.questionFormat = q.questionFormat;
    }
    if (clean.type === 'mcq') {
      clean.options =
        Array.isArray(q.options) && q.options.length > 0
          ? q.options.slice(0, 4).map((o) => String(o ?? ''))
          : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'];
      clean.correctOption =
        typeof q.correctOption === 'number' && q.correctOption >= 0 && q.correctOption < 4
          ? q.correctOption
          : 0;
    } else if (clean.type === 'true_false') {
      clean.statements =
        Array.isArray(q.statements) && q.statements.length > 0
          ? q.statements.slice(0, 4).map((s) => ({
              text: String(s?.text ?? ''),
              isTrue: Boolean(s?.isTrue),
            }))
          : [];
    } else {
      clean.correctAnswer = clampStr(q.correctAnswer || '', 2000);
    }
    return clean;
  });
}

export async function createExam(
  teacherId: string,
  input: {
    title: string;
    subject: string;
    grade?: string;
    topic?: string;
    category?: string;
    examCode?: string;
    durationMinutes: number;
    isPublished: boolean;
    isPinned?: boolean;
    questions: ExamQuestion[];
    assignedClassIds?: string[];
    assignedClassNames?: string[];
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
    activeQuestionCount?: number;
    examLocked?: boolean;
    maxAttempts?: number;
    deadlineAt?: string;
  }
): Promise<string> {
  const id = makeSafeId('exam');
  let examCode = '';
  if (input.examCode && input.examCode.trim().length > 0) {
    const normalized = normalizeExamCode(input.examCode);
    if (
      normalized.length < 3 ||
      normalized.length > 30 ||
      !/^[A-Z0-9_-]{3,30}$/.test(normalized)
    ) {
      throw new Error(
        'Mã đề phải dài từ 3 đến 30 ký tự, chỉ gồm chữ cái không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).'
      );
    }
    examCode = normalized;
  } else {
    examCode = safeCode(
      `D10_${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      'D10_EXAM',
      30
    );
  }

  const cleanExamGrade = clampStr(input.grade, 30);
  const cleanExamTopic = clampStr(input.topic, 160);
  const cleanExamCategory = clampStr(input.category, 160);
  const questions = sanitizeExamQuestions(input.questions, {
    shuffleQuestions: input.shuffleQuestions,
    shuffleOptions: input.shuffleOptions,
    activeQuestionCount: input.activeQuestionCount,
    examLocked: input.examLocked,
    maxAttempts: input.maxAttempts,
    deadlineAt: input.deadlineAt,
  });
  const cleanClassIds = Array.from(
    new Set((input.assignedClassIds || []).map((v) => clampStr(v, 128)).filter(Boolean))
  ).slice(0, 100);
  const cleanClassNames = (input.assignedClassNames || [])
    .map((v) => clampStr(v, 100))
    .filter(Boolean)
    .slice(0, 100);

  try {
    await setDoc(doc(db, 'exams', id), {
      id,
      teacherId,
      title: clampStr(input.title, 200) || 'Đề kiểm tra mới',
      subject: clampStr(input.subject, 80) || 'Vật lí',
      ...(cleanExamGrade ? { grade: cleanExamGrade } : {}),
      ...(cleanExamTopic ? { topic: cleanExamTopic } : {}),
      ...(cleanExamCategory ? { category: cleanExamCategory } : {}),
      ...(typeof input.isPinned === 'boolean' ? { isPinned: input.isPinned } : {}),
      examCode,
      durationMinutes: Math.min(Math.max(Math.round(input.durationMinutes || 45), 1), 300),
      isPublished: Boolean(input.isPublished),
      questionCount: questions.length,
      questions,
      assignedClassIds: cleanClassIds,
      assignedClassNames: cleanClassNames,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `exams/${id}`);
  }
}

export async function updateExam(
  examId: string,
  patch: {
    title?: string;
    subject?: string;
    grade?: string;
    topic?: string;
    category?: string;
    examCode?: string;
    durationMinutes?: number;
    isPublished?: boolean;
    isPinned?: boolean;
    questions?: ExamQuestion[];
    assignedClassIds?: string[];
    assignedClassNames?: string[];
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
    activeQuestionCount?: number | null;
    examLocked?: boolean;
    maxAttempts?: number | null;
    deadlineAt?: string | null;
  }
): Promise<void> {
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  const hasDeliveryPatch =
    patch.shuffleQuestions !== undefined ||
    patch.shuffleOptions !== undefined ||
    patch.activeQuestionCount !== undefined ||
    patch.examLocked !== undefined ||
    patch.maxAttempts !== undefined ||
    patch.deadlineAt !== undefined;

  if (patch.questions !== undefined) {
    const existingCfg = patch.questions[0]?.deliveryConfig || {};
    const nextCfg: ExamDeliveryConfig = hasDeliveryPatch
      ? {
          shuffleQuestions:
            patch.shuffleQuestions !== undefined
              ? patch.shuffleQuestions
              : existingCfg.shuffleQuestions,
          shuffleOptions:
            patch.shuffleOptions !== undefined
              ? patch.shuffleOptions
              : existingCfg.shuffleOptions,
          activeQuestionCount:
            patch.activeQuestionCount === null
              ? undefined
              : patch.activeQuestionCount !== undefined
                ? patch.activeQuestionCount
                : existingCfg.activeQuestionCount,
          examLocked:
            patch.examLocked !== undefined
              ? patch.examLocked
              : existingCfg.examLocked,
          maxAttempts:
            patch.maxAttempts === null
              ? undefined
              : patch.maxAttempts !== undefined
                ? patch.maxAttempts
                : existingCfg.maxAttempts,
          deadlineAt:
            patch.deadlineAt === null
              ? undefined
              : patch.deadlineAt !== undefined
                ? patch.deadlineAt
                : existingCfg.deadlineAt,
        }
      : existingCfg;
    const questions = sanitizeExamQuestions(patch.questions, nextCfg);
    if (questions.length === 0) {
      throw new Error('Đề thi phải có ít nhất 1 câu hỏi.');
    }
    updatePayload.questions = questions;
    updatePayload.questionCount = questions.length;
  } else if (hasDeliveryPatch) {
    const snap = await getDoc(doc(db, 'exams', examId));
    if (snap.exists()) {
      const existing = hydrateExam(snap.data() as Exam);
      const nextCfg: ExamDeliveryConfig = {
        shuffleQuestions:
          patch.shuffleQuestions !== undefined
            ? patch.shuffleQuestions
            : existing.shuffleQuestions,
        shuffleOptions:
          patch.shuffleOptions !== undefined
            ? patch.shuffleOptions
            : existing.shuffleOptions,
        activeQuestionCount:
          patch.activeQuestionCount === null
            ? undefined
            : patch.activeQuestionCount !== undefined
              ? patch.activeQuestionCount
              : existing.activeQuestionCount,
        examLocked:
          patch.examLocked !== undefined
            ? patch.examLocked
            : existing.examLocked,
        maxAttempts:
          patch.maxAttempts === null
            ? undefined
            : patch.maxAttempts !== undefined
              ? patch.maxAttempts
              : existing.maxAttempts,
        deadlineAt:
          patch.deadlineAt === null
            ? undefined
            : patch.deadlineAt !== undefined
              ? patch.deadlineAt
              : existing.deadlineAt,
      };
      updatePayload.questions = sanitizeExamQuestions(existing.questions, nextCfg);
    }
  }

  if (patch.title !== undefined) {
    updatePayload.title = clampStr(patch.title, 200) || 'Đề kiểm tra';
  }
  if (patch.subject !== undefined) {
    updatePayload.subject = clampStr(patch.subject, 80) || 'Vật lí';
  }
  if (patch.grade !== undefined) {
    updatePayload.grade = clampStr(patch.grade, 30);
  }
  if (patch.topic !== undefined) {
    updatePayload.topic = clampStr(patch.topic, 160);
  }
  if (patch.category !== undefined) {
    updatePayload.category = clampStr(patch.category, 160);
  }
  if (patch.isPublished !== undefined) {
    updatePayload.isPublished = Boolean(patch.isPublished);
  }
  if (patch.isPinned !== undefined) {
    updatePayload.isPinned = Boolean(patch.isPinned);
  }
  if (patch.examCode !== undefined) {
    const normalizedCode = normalizeExamCode(patch.examCode);
    if (
      normalizedCode.length < 3 ||
      normalizedCode.length > 30 ||
      !/^[A-Z0-9_-]{3,30}$/.test(normalizedCode)
    ) {
      throw new Error(
        'Mã đề phải dài từ 3 đến 30 ký tự, chỉ gồm chữ cái không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).'
      );
    }
    updatePayload.examCode = normalizedCode;
  }
  if (patch.durationMinutes !== undefined) {
    updatePayload.durationMinutes = Math.min(
      Math.max(Math.round(patch.durationMinutes || 45), 1),
      300
    );
  }
  if (patch.assignedClassIds !== undefined) {
    const cleanIds = Array.from(
      new Set(patch.assignedClassIds.map((v) => clampStr(v, 128)).filter(Boolean))
    ).slice(0, 100);
    updatePayload.assignedClassIds = cleanIds;
    updatePayload.assignedClassNames = (patch.assignedClassNames || [])
      .map((v) => clampStr(v, 100))
      .filter(Boolean)
      .slice(0, 100);
  }

  try {
    await updateDoc(doc(db, 'exams', examId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `exams/${examId}`);
  }
}

export function normalizeShortNumeric(val: string): string {
  return normalizeNumericAnswer(val);
}

export function computeExamMaxScore(questions: ExamQuestion[]): number {
  const sum = questions.reduce((acc, q) => acc + Number(q.maxScore || 0), 0);
  return Number(Math.min(100, Math.max(0.1, sum)).toFixed(2));
}

function timestampLikeToMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof ts === 'object') {
    const obj = ts as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === 'function') {
      try {
        return obj.toMillis();
      } catch {
        return 0;
      }
    }
    if (typeof obj.seconds === 'number') {
      return obj.seconds * 1000;
    }
  }
  return 0;
}

export function rescoreSubmissionAgainstExam(
  sub: Submission,
  updatedQuestions: ExamQuestion[]
): {
  answers: StudentAnswer[];
  totalScore: number;
  maxScore: number;
  changed: boolean;
} {
  const cleanQuestions = sanitizeExamQuestions(updatedQuestions);
  const examMaxScore = computeExamMaxScore(cleanQuestions);
  const ansByQId = new Map<string, StudentAnswer>(
    sub.answers.map((a) => [a.questionId, a])
  );
  const nextAnswers: StudentAnswer[] = [];

  for (const q of cleanQuestions) {
    const ans = ansByQId.get(q.id);
    if (!ans) {
      nextAnswers.push({
        questionId: q.id,
        type: q.type,
        timeSpentSeconds: 0,
        score: 0,
        maxScore: q.maxScore,
        isCorrect: false,
      });
      continue;
    }

    if (q.type === 'mcq') {
      const picked = ans.selectedOption ?? null;
      const isRight = picked !== null && picked === q.correctOption;
      nextAnswers.push({
        ...ans,
        type: 'mcq',
        maxScore: q.maxScore,
        score: isRight ? q.maxScore : 0,
        isCorrect: isRight,
      });
    } else if (q.type === 'true_false') {
      const picks = ans.statementAnswers || [null, null, null, null];
      const statements = q.statements || [];
      let rightCount = 0;
      statements.forEach((st, idx) => {
        if (picks[idx] === st.isTrue) rightCount++;
      });
      const ratio = computeTrueFalseRatio(rightCount, statements.length);
      const score = Number((q.maxScore * ratio).toFixed(2));
      nextAnswers.push({
        ...ans,
        type: 'true_false',
        maxScore: q.maxScore,
        score,
        isCorrect: statements.length > 0 && rightCount === statements.length,
      });
    } else if (q.type === 'short_answer') {
      const hasLongAiReview =
        Boolean(ans.aiFeedback) &&
        ((ans.textAnswer || '').trim().length > 25 || Boolean(ans.imageDataUrl));
      if (hasLongAiReview) {
        const prevMax = Number(ans.maxScore || 0);
        const rawScore = Number(ans.score || 0);
        const scaledScore =
          prevMax > 0 && Math.abs(prevMax - q.maxScore) > 0.001
            ? Number(((rawScore / prevMax) * q.maxScore).toFixed(2))
            : rawScore;
        const cappedScore = Number(
          Math.min(Math.max(0, scaledScore), q.maxScore).toFixed(2)
        );
        nextAnswers.push({
          ...ans,
          type: 'short_answer',
          maxScore: q.maxScore,
          score: cappedScore,
          isCorrect: q.maxScore > 0 && cappedScore >= q.maxScore,
        });
      } else {
        const isExact = isShortOrFillBlankCorrect(
          ans.textAnswer || '',
          q.correctAnswer || '',
          q.questionFormat
        );
        nextAnswers.push({
          ...ans,
          type: 'short_answer',
          maxScore: q.maxScore,
          score: isExact ? q.maxScore : 0,
          isCorrect: isExact,
        });
      }
    } else {
      const prevMax = Number(ans.maxScore || 0);
      const rawScore = Number(ans.score || 0);
      const scaleRatio =
        prevMax > 0 && Math.abs(prevMax - q.maxScore) > 0.001
          ? q.maxScore / prevMax
          : 1;
      const scaledScore =
        scaleRatio !== 1 ? Number((rawScore * scaleRatio).toFixed(2)) : rawScore;
      const cappedScore = Number(
        Math.min(Math.max(0, scaledScore), q.maxScore).toFixed(2)
      );
      const scaledBreakdown: EssayCriterionResult[] | undefined =
        ans.aiBreakdown && ans.aiBreakdown.length > 0 && scaleRatio !== 1
          ? ans.aiBreakdown.map((b) => ({
              ...b,
              score: Number(
                Math.min(Math.max(0, Number(b.score || 0) * scaleRatio), q.maxScore).toFixed(2)
              ),
              maxScore: Number((Number(b.maxScore || 0) * scaleRatio).toFixed(2)),
            }))
          : ans.aiBreakdown;
      nextAnswers.push({
        ...ans,
        type: 'essay',
        maxScore: q.maxScore,
        score: cappedScore,
        isCorrect: q.maxScore > 0 && cappedScore >= q.maxScore,
        ...(scaledBreakdown !== undefined ? { aiBreakdown: scaledBreakdown } : {}),
      });
    }
  }

  const totalScore = Number(
    Math.min(
      100,
      Math.max(
        0,
        nextAnswers.reduce((acc, a) => acc + Number(a.score || 0), 0)
      )
    ).toFixed(2)
  );

  const answersChanged =
    nextAnswers.length !== sub.answers.length ||
    nextAnswers.some((na, idx) => {
      const oa = sub.answers[idx];
      if (!oa || oa.questionId !== na.questionId) return true;
      return (
        oa.type !== na.type ||
        Math.abs(Number(oa.score || 0) - Number(na.score || 0)) > 0.001 ||
        Math.abs(Number(oa.maxScore || 0) - Number(na.maxScore || 0)) > 0.001 ||
        Boolean(oa.isCorrect) !== Boolean(na.isCorrect)
      );
    });

  const changed =
    answersChanged ||
    Math.abs(Number(sub.totalScore || 0) - totalScore) > 0.001 ||
    Math.abs(Number(sub.maxScore || 0) - examMaxScore) > 0.001;

  return {
    answers: nextAnswers,
    totalScore,
    maxScore: examMaxScore,
    changed,
  };
}

export function isSubmissionOutOfSyncWithExam(
  sub: Submission,
  exam: Pick<Exam, 'questions' | 'updatedAt' | 'activeQuestionCount'> | ExamQuestion[]
): boolean {
  if (isOfflineCheckedSubmission(sub)) {
    return false;
  }
  const questions = Array.isArray(exam) ? exam : exam.questions;
  const examUpdatedAt = Array.isArray(exam) ? undefined : exam.updatedAt;
  const activeLimit = Array.isArray(exam) ? undefined : exam.activeQuestionCount;
  const cleanQuestions = sanitizeExamQuestions(questions);
  const isPartialBankDelivery =
    typeof activeLimit === 'number' &&
    activeLimit >= 1 &&
    activeLimit < cleanQuestions.length;

  const ansByQId = new Map<string, StudentAnswer>(
    sub.answers.map((a) => [a.questionId, a])
  );

  if (isPartialBankDelivery) {
    const qMap = new Map(cleanQuestions.map((q) => [q.id, q]));
    for (const ans of sub.answers) {
      const q = qMap.get(ans.questionId);
      if (!q) return true;
      if (ans.type !== q.type) return true;
      if (Math.abs(Number(ans.maxScore || 0) - Number(q.maxScore || 0)) > 0.01) {
        return true;
      }
    }
  } else {
    const examMaxScore = computeExamMaxScore(cleanQuestions);
    if (Math.abs(Number(sub.maxScore || 0) - examMaxScore) > 0.01) {
      return true;
    }
    if (cleanQuestions.length !== sub.answers.length) {
      return true;
    }
    for (const q of cleanQuestions) {
      const ans = ansByQId.get(q.id);
      if (!ans) return true;
      if (ans.type !== q.type) return true;
      if (Math.abs(Number(ans.maxScore || 0) - Number(q.maxScore || 0)) > 0.01) {
        return true;
      }
    }
  }

  const examUpdatedMs = timestampLikeToMs(examUpdatedAt);
  const subUpdatedMs = Math.max(
    timestampLikeToMs(sub.updatedAt),
    timestampLikeToMs(sub.submittedAt)
  );
  if (examUpdatedMs > 0 && subUpdatedMs > 0 && examUpdatedMs - subUpdatedMs > 5000) {
    return rescoreSubmissionAgainstExam(sub, cleanQuestions).changed;
  }

  return false;
}

export async function regradeExamSubmissions(
  submissionsToRegrade: Submission[],
  updatedQuestions: ExamQuestion[]
): Promise<number> {
  let updatedCount = 0;

  for (const sub of submissionsToRegrade) {
    if (isOfflineCheckedSubmission(sub)) continue;
    const rescored = rescoreSubmissionAgainstExam(sub, updatedQuestions);
    const fittedAnswers = await fitSubmissionAnswersToBudget(rescored.answers);
    try {
      await updateDoc(doc(db, 'submissions', sub.id), {
        totalScore: rescored.totalScore,
        maxScore: rescored.maxScore,
        answers: fittedAnswers,
        updatedAt: serverTimestamp(),
      });
      updatedCount++;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `submissions/${sub.id}`);
    }
  }

  return updatedCount;
}

export async function toggleExamPublish(examId: string, isPublished: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'exams', examId), {
      isPublished,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `exams/${examId}`);
  }
}

export async function toggleExamPin(examId: string, isPinned: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'exams', examId), {
      isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `exams/${examId}`);
  }
}

export async function deleteExam(examId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'exams', examId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `exams/${examId}`);
  }
}

export async function lookupStudentByCode(
  rawCode: string,
  candidateTeacherIds: string[]
): Promise<{
  studentCode: string;
  studentName: string;
  classId?: string;
  className: string;
  teacherId: string;
} | null> {
  const code = normalizeStudentCode(rawCode);
  if (!code) return null;

  const uniqueTeachers = Array.from(
    new Set(candidateTeacherIds.filter((id) => id && id !== 'sample_teacher'))
  );

  for (const teacherId of uniqueTeachers) {
    try {
      const snap = await getDoc(
        doc(db, 'studentCodes', buildStudentCodeDocId(teacherId, code))
      );
      if (snap.exists()) {
        const data = snap.data() as {
          studentCode: string;
          studentName: string;
          classId?: string;
          className: string;
          teacherId: string;
        };
        return {
          studentCode: data.studentCode,
          studentName: data.studentName,
          classId: data.classId,
          className: data.className,
          teacherId: data.teacherId,
        };
      }
    } catch {
      // Ignore permission or network miss for a single teacher candidate
    }
  }

  // Fallback to built-in sample roster (HS1201..HS1209)
  for (const cls of SEED_CLASSES) {
    const hit = cls.students.find(
      (s) => normalizeStudentCode(s.studentCode) === code
    );
    if (hit) {
      return {
        studentCode: normalizeStudentCode(hit.studentCode),
        studentName: hit.fullName,
        classId: cls.idSuffix,
        className: cls.name,
        teacherId: 'sample_teacher',
      };
    }
  }

  return null;
}

function buildSampleFallbackRosters(): ClassRoster[] {
  return SEED_CLASSES.map((sampleHit) => ({
    id: sampleHit.joinCode,
    teacherId: 'sample_teacher',
    classId: sampleHit.idSuffix,
    className: sampleHit.name,
    subject: sampleHit.subject,
    joinCode: sampleHit.joinCode,
    studentEntries: [...sampleHit.students]
      .sort(compareStudentsByCode)
      .map((s, idx) => ({
        id: `sample_${sampleHit.idSuffix}_${idx + 1}`,
        fullName: s.fullName,
        studentCode: normalizeStudentCode(s.studentCode),
      })),
  }));
}

export async function listOpenClassRosters(): Promise<ClassRoster[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'classRosters'), where('joinCode', '>=', ''), limit(100))
    );
    const rows = snap.docs.map((d) => {
      const data = d.data() as ClassRoster;
      return {
        ...data,
        studentEntries: Array.isArray(data.studentEntries)
          ? [...data.studentEntries].sort(compareStudentsByCode)
          : [],
      };
    });
    if (rows.length > 0) {
      rows.sort((a, b) => a.className.localeCompare(b.className, 'vi'));
      return rows;
    }
  } catch (err) {
    console.warn('Could not list open classRosters:', err);
  }
  return buildSampleFallbackRosters();
}

export async function lookupClassRosterByJoinCode(
  rawJoinCode: string
): Promise<ClassRoster | null> {
  const code = normalizeJoinCode(rawJoinCode);
  if (code.length < 3) return null;

  try {
    const snap = await getDoc(doc(db, 'classRosters', code));
    if (snap.exists()) {
      const data = snap.data() as ClassRoster;
      return {
        ...data,
        studentEntries: Array.isArray(data.studentEntries)
          ? [...data.studentEntries].sort(compareStudentsByCode)
          : [],
      };
    }
  } catch {
    // Fallback below for built-in sample classes
  }

  const sampleHit = SEED_CLASSES.find(
    (c) => normalizeJoinCode(c.joinCode) === code
  );
  if (sampleHit) {
    return {
      id: sampleHit.joinCode,
      teacherId: 'sample_teacher',
      classId: sampleHit.idSuffix,
      className: sampleHit.name,
      subject: sampleHit.subject,
      joinCode: sampleHit.joinCode,
      studentEntries: [...sampleHit.students]
        .sort(compareStudentsByCode)
        .map((s, idx) => ({
          id: `sample_${sampleHit.idSuffix}_${idx + 1}`,
          fullName: s.fullName,
          studentCode: normalizeStudentCode(s.studentCode),
        })),
    };
  }

  return null;
}

export interface GoogleStudentClassMatchResult {
  matched: boolean;
  source?: 'users' | 'classRosters';
  roster: ClassRoster | null;
  entry: ClassRosterEntry | null;
  studentName: string;
  studentCode: string;
  openRosters: ClassRoster[];
  profile: UserProfile | null;
}

export async function resolveGoogleStudentClassMatch(
  user: User
): Promise<GoogleStudentClassMatchResult> {
  const emailNorm = normalizeStudentEmail(user.email);
  let profile: UserProfile | null = null;
  try {
    profile = await ensureStudentProfile(user);
  } catch {
    try {
      profile = await getUserProfile(user.uid);
    } catch {
      profile = null;
    }
  }

  const openRosters = await listOpenClassRosters();

  const healRosterAndProfileBinding = async (
    roster: ClassRoster,
    entryHit: ClassRosterEntry
  ): Promise<{ roster: ClassRoster; entry: ClassRosterEntry }> => {
    let resolvedRoster = roster;
    let resolvedEntry = entryHit;
    const joinCode = normalizeJoinCode(roster.joinCode);
    const entryEmail = normalizeStudentEmail(entryHit.email || entryHit.linkedEmail);
    const needsRosterHeal =
      roster.teacherId !== 'sample_teacher' &&
      joinCode.length >= 3 &&
      (entryHit.linkedUid !== user.uid || (emailNorm && entryEmail !== emailNorm));

    if (needsRosterHeal) {
      try {
        const applied = applyStudentBindingToEntries(roster.studentEntries || [], {
          uid: user.uid,
          email: emailNorm || entryEmail || 'hocsinh@diem10.edu.vn',
          selectedEntry: entryHit,
          customFullName: entryHit.fullName,
          newEntryId: entryHit.id,
        });
        await updateDoc(doc(db, 'classRosters', joinCode), {
          studentEntries: applied.entries,
          updatedAt: serverTimestamp(),
        });
        resolvedEntry = applied.boundEntry;
        resolvedRoster = {
          ...roster,
          studentEntries: [...applied.entries].sort(compareStudentsByCode),
        };
      } catch (healErr) {
        console.warn('Could not self-heal classRosters canonical binding:', healErr);
      }
    }

    const resolvedName =
      resolvedEntry.fullName || profile?.boundStudentName || user.displayName || 'Học sinh';
    const resolvedCode = normalizeStudentCode(
      resolvedEntry.studentCode || profile?.boundStudentCode
    );

    if (
      profile &&
      (profile.boundClassJoinCode !== resolvedRoster.joinCode ||
        profile.boundStudentName !== resolvedName ||
        normalizeStudentCode(profile.boundStudentCode) !== resolvedCode ||
        profile.boundRosterEntryId !== resolvedEntry.id)
    ) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: clampStr(resolvedName, 120),
          boundClassJoinCode: resolvedRoster.joinCode,
          boundClassId: resolvedRoster.classId,
          boundClassName: clampStr(resolvedRoster.className, 100),
          boundTeacherId: resolvedRoster.teacherId,
          boundStudentName: clampStr(resolvedName, 120),
          boundStudentCode: resolvedCode,
          boundRosterEntryId: resolvedEntry.id,
          updatedAt: serverTimestamp(),
        });
      } catch (syncErr) {
        console.warn('Could not backfill users profile binding:', syncErr);
      }
    }

    return { roster: resolvedRoster, entry: resolvedEntry };
  };

  // Priority 1: Scan all open classRosters for direct email or linkedUid match (upgrading duplicates to G...)
  for (const roster of openRosters) {
    const entryHit = findMatchingEntryInRoster(roster, {
      email: emailNorm,
      uid: user.uid,
    });
    if (entryHit) {
      const healed = await healRosterAndProfileBinding(roster, entryHit);
      const resolvedName =
        healed.entry.fullName || profile?.boundStudentName || user.displayName || 'Học sinh';
      const resolvedCode = normalizeStudentCode(
        healed.entry.studentCode || profile?.boundStudentCode
      );
      return {
        matched: true,
        source: 'classRosters',
        roster: healed.roster,
        entry: healed.entry,
        studentName: resolvedName,
        studentCode: resolvedCode,
        openRosters: openRosters.map((r) =>
          normalizeJoinCode(r.joinCode) === normalizeJoinCode(healed.roster.joinCode)
            ? healed.roster
            : r
        ),
        profile,
      };
    }
  }

  // Priority 2: Match saved binding in users/{uid} (auto-linking canonical name/code entry in roster)
  if (profile?.boundClassJoinCode) {
    const joinCode = normalizeJoinCode(profile.boundClassJoinCode);
    const targetRoster =
      openRosters.find((r) => normalizeJoinCode(r.joinCode) === joinCode) ||
      (await lookupClassRosterByJoinCode(joinCode));

    if (targetRoster) {
      const entryHit = findMatchingEntryInRoster(targetRoster, {
        email: emailNorm,
        uid: user.uid,
        rosterEntryId: profile.boundRosterEntryId,
        studentCode: profile.boundStudentCode,
        studentName: profile.boundStudentName,
      });

      if (entryHit) {
        const healed = await healRosterAndProfileBinding(targetRoster, entryHit);
        const resolvedName =
          healed.entry.fullName || profile.boundStudentName || user.displayName || 'Học sinh';
        const resolvedCode = normalizeStudentCode(
          healed.entry.studentCode || profile.boundStudentCode
        );
        return {
          matched: true,
          source: 'users',
          roster: healed.roster,
          entry: healed.entry,
          studentName: resolvedName,
          studentCode: resolvedCode,
          openRosters: openRosters.map((r) =>
            normalizeJoinCode(r.joinCode) === normalizeJoinCode(healed.roster.joinCode)
              ? healed.roster
              : r
          ),
          profile,
        };
      }

      if ((targetRoster.studentEntries || []).length > 0) {
        return {
          matched: false,
          roster: targetRoster,
          entry: null,
          studentName: user.displayName || profile.boundStudentName || '',
          studentCode: '',
          openRosters,
          profile,
        };
      }

      const resolvedName = profile.boundStudentName || user.displayName || 'Học sinh';
      const resolvedCode = normalizeStudentCode(profile.boundStudentCode);
      const fallbackEntry: ClassRosterEntry | null = profile.boundStudentName
        ? {
            id: profile.boundRosterEntryId || makeSafeId('gstu'),
            fullName: resolvedName,
            studentCode: resolvedCode,
            ...(emailNorm ? { email: emailNorm } : {}),
            linkedUid: user.uid,
          }
        : null;

      return {
        matched: true,
        source: 'users',
        roster: targetRoster,
        entry: fallbackEntry,
        studentName: resolvedName,
        studentCode: resolvedCode,
        openRosters,
        profile,
      };
    }
  }

  // Priority 3: If single open roster AND user.displayName strictly matches a single unlinked entry, auto-link cleanly;
  // otherwise force mandatory roster selection dialog so student picks their canonical (G124...) student row.
  if (openRosters.length === 1 && user.displayName?.trim()) {
    const singleRoster = openRosters[0];
    const strictMatches = (singleRoster.studentEntries || []).filter((e) =>
      isStrictFullNameMatch(e.fullName, user.displayName)
    );
    if (strictMatches.length === 1) {
      const candidate = strictMatches[0];
      const alreadyBoundToOther =
        Boolean(candidate.linkedUid && candidate.linkedUid !== user.uid) ||
        Boolean(
          emailNorm &&
            normalizeStudentEmail(candidate.email || candidate.linkedEmail) &&
            normalizeStudentEmail(candidate.email || candidate.linkedEmail) !== emailNorm
        );
      if (!alreadyBoundToOther) {
        const healed = await healRosterAndProfileBinding(singleRoster, candidate);
        return {
          matched: true,
          source: 'classRosters',
          roster: healed.roster,
          entry: healed.entry,
          studentName: healed.entry.fullName,
          studentCode: normalizeStudentCode(healed.entry.studentCode),
          openRosters: openRosters.map((r) =>
            normalizeJoinCode(r.joinCode) === normalizeJoinCode(healed.roster.joinCode)
              ? healed.roster
              : r
          ),
          profile,
        };
      }
    }
  }

  return {
    matched: false,
    roster: null,
    entry: null,
    studentName: user.displayName || '',
    studentCode: '',
    openRosters,
    profile,
  };
}

export async function bindGoogleStudentToClass(params: {
  user: User;
  roster: ClassRoster;
  selectedEntry?: ClassRosterEntry | null;
  customFullName?: string;
}): Promise<{
  roster: ClassRoster;
  entry: ClassRosterEntry;
}> {
  const { user, roster, selectedEntry, customFullName } = params;
  const studentEmail = normalizeStudentEmail(user.email || 'hocsinh@diem10.edu.vn');
  const candidateName = clampStr(
    selectedEntry?.fullName || customFullName || user.displayName,
    120
  );
  if (!candidateName) {
    throw new Error('Vui lòng chọn hoặc nhập họ và tên của bạn.');
  }

  const newEntryId = makeSafeId('gstu');
  let finalRoster: ClassRoster = roster;
  let finalEntry: ClassRosterEntry;

  // 1. Save binding permanently into classRosters/{joinCode} if backed by Firestore
  const joinCode = normalizeJoinCode(roster.joinCode);
  const rosterRef = doc(db, 'classRosters', joinCode);
  let persistedInRoster = false;

  if (roster.teacherId !== 'sample_teacher' && joinCode.length >= 3) {
    try {
      const freshSnap = await getDoc(rosterRef);
      if (freshSnap.exists()) {
        const freshData = freshSnap.data() as ClassRoster;
        const applied = applyStudentBindingToEntries(freshData.studentEntries || [], {
          uid: user.uid,
          email: studentEmail,
          selectedEntry,
          customFullName: candidateName,
          newEntryId,
        });
        await updateDoc(rosterRef, {
          studentEntries: applied.entries,
          updatedAt: serverTimestamp(),
        });
        finalEntry = applied.boundEntry;
        finalRoster = {
          ...freshData,
          studentEntries: [...applied.entries].sort(compareStudentsByCode),
        };
        persistedInRoster = true;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classRosters/${joinCode}`);
    }
  }

  if (!persistedInRoster) {
    const applied = applyStudentBindingToEntries(roster.studentEntries || [], {
      uid: user.uid,
      email: studentEmail,
      selectedEntry,
      customFullName: candidateName,
      newEntryId,
    });
    finalEntry = applied.boundEntry;
    finalRoster = {
      ...roster,
      studentEntries: [...applied.entries].sort(compareStudentsByCode),
    };
  }

  // 1.5. Automatically migrate orphan submissions belonging to user.uid or studentEmail to finalEntry.id
  try {
    const subsSnap = await getDocs(
      query(collection(db, 'submissions'), where('teacherId', '==', roster.teacherId))
    );
    const batch = writeBatch(db);
    let countMigrated = 0;
    subsSnap.docs.forEach((d) => {
      const sub = d.data() as Submission;
      if (sub.studentUid === user.uid) {
        if (sub.studentUid !== finalEntry!.id) {
          batch.update(d.ref, {
            studentUid: finalEntry!.id,
            className: roster.className,
            studentName: finalEntry!.fullName,
            updatedAt: serverTimestamp(),
          });
          countMigrated++;
        }
      }
    });
    if (countMigrated > 0) {
      await batch.commit();
    }
  } catch (migErr) {
    console.warn('Could not migrate orphan submissions on bind:', migErr);
  }

  // 2. Save permanent binding into users/{user.uid}
  await ensureStudentProfile(user);
  const safeStudentCode = normalizeStudentCode(finalEntry!.studentCode);
  const safeRosterId = (roster.classId || joinCode).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safeTeacherId = roster.teacherId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safeEntryId = finalEntry!.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);

  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: clampStr(finalEntry!.fullName, 120),
      boundClassJoinCode: joinCode,
      boundClassId: safeRosterId,
      boundClassName: clampStr(roster.className, 100) || 'Lớp',
      boundTeacherId: safeTeacherId,
      boundStudentName: clampStr(finalEntry!.fullName, 120),
      boundStudentCode: safeStudentCode,
      boundRosterEntryId: safeEntryId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
  }

  return {
    roster: finalRoster,
    entry: finalEntry!,
  };
}

export async function unlinkStudentFromRoster(
  _teacherId: string,
  joinCode: string,
  entryId: string
): Promise<void> {
  const normJoinCode = normalizeJoinCode(joinCode);
  const rosterRef = doc(db, 'classRosters', normJoinCode);
  try {
    const snap = await getDoc(rosterRef);
    if (!snap.exists()) return;
    const roster = snap.data() as ClassRoster;
    const entries = (roster.studentEntries || []).map((e) => {
      if (e.id === entryId) {
        const next = { ...e };
        delete next.linkedUid;
        delete next.linkedEmail;
        return next;
      }
      return e;
    });
    await updateDoc(rosterRef, {
      studentEntries: entries,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `classRosters/${normJoinCode}`);
  }
}

export async function listPublishedExams(): Promise<Exam[]> {
  try {
    const snap = await getDocs(query(collection(db, 'exams'), where('isPublished', '==', true)));
    return snap.docs.map((d) => hydrateExam(d.data() as Exam));
  } catch (err) {
    try {
      const allSnap = await getDocs(collection(db, 'exams'));
      return allSnap.docs.map((d) => hydrateExam(d.data() as Exam));
    } catch {
      handleFirestoreError(err, OperationType.LIST, 'exams');
    }
  }
}

function sanitizeSubmissionImageUrls(
  urls?: string[] | null,
  maxCount: number = 40
): string[] {
  if (!Array.isArray(urls) || urls.length === 0) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of urls) {
    const clean = String(raw || '').trim();
    if (!clean || !/^https?:\/\//i.test(clean) || clean.length > 1000) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= maxCount) break;
  }
  return out;
}

export async function fitSubmissionAnswersToBudget(
  rawAnswers: StudentAnswer[]
): Promise<StudentAnswer[]> {
  const sliced = rawAnswers.slice(0, 100);
  const imgIndices = sliced
    .map((a, idx) => (a.imageDataUrl && /^data:/i.test(a.imageDataUrl) ? idx : -1))
    .filter((idx) => idx >= 0);

  const TOTAL_IMAGE_CHAR_BUDGET = 400000; // ~300 KB total across essay photos in 1 doc
  const currentTotalChars = imgIndices.reduce(
    (sum, idx) => sum + (sliced[idx].imageDataUrl?.length || 0),
    0
  );

  const perImageBudget =
    currentTotalChars > TOTAL_IMAGE_CHAR_BUDGET
      ? Math.max(45000, Math.floor(TOTAL_IMAGE_CHAR_BUDGET / Math.max(1, imgIndices.length)))
      : 132000; // Strictly < 100 KB binary JPEG per photo

  return Promise.all(
    sliced.map(async (a) => {
      let nextImage = a.imageDataUrl;
      if (nextImage && /^data:/i.test(nextImage) && nextImage.length > perImageBudget) {
        nextImage = await recompressDataUrlToBudget(nextImage, perImageBudget);
      }

      const cleaned: StudentAnswer = {
        ...a,
        ...(a.textAnswer !== undefined ? { textAnswer: a.textAnswer.slice(0, 6000) } : {}),
        ...(a.recognizedText !== undefined
          ? { recognizedText: a.recognizedText.slice(0, 4000) }
          : {}),
        ...(a.aiFeedback !== undefined ? { aiFeedback: a.aiFeedback.slice(0, 2000) } : {}),
      };
      if (nextImage && (/^https?:\/\//i.test(nextImage) || nextImage.length <= 140000)) {
        cleaned.imageDataUrl = nextImage;
      } else {
        delete cleaned.imageDataUrl;
      }
      return cleaned;
    })
  );
}

function estimatePayloadUtf8Bytes(obj: unknown): number {
  try {
    const json = JSON.stringify(obj);
    return new TextEncoder().encode(json).length;
  } catch {
    return 0;
  }
}

async function withFirestoreTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string
): Promise<T> {
  let timerId: number | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timerId = window.setTimeout(() => {
          reject(new Error(timeoutMessage));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
  }
}

export async function submitStudentExam(input: {
  submissionId?: string;
  exam: Exam;
  studentUid: string;
  studentCode?: string;
  classJoinCode?: string;
  studentName: string;
  className: string;
  durationSeconds: number;
  violationCount: number;
  answers: StudentAnswer[];
  submissionImageUrls?: string[];
}): Promise<Submission> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'Thiết bị đang mất kết nối mạng (offline). Đáp án của bạn vẫn được giữ nguyên và đã lưu tạm trên máy.'
    );
  }

  const rawProvidedId = String(input.submissionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  const id = rawProvidedId.length >= 6 ? rawProvidedId : makeSafeId('sub');
  const maxScore = Number(
    input.exam.questions.reduce((acc, q) => acc + q.maxScore, 0).toFixed(2)
  );
  const totalScore = Number(
    input.answers.reduce((acc, a) => acc + a.score, 0).toFixed(2)
  );
  const sanitizedAnswers = await fitSubmissionAnswersToBudget(input.answers);
  const hasUngradedLongText = sanitizedAnswers.some(
    (a) =>
      ((a.type === 'essay' &&
        ((a.textAnswer ?? '').trim().length > 0 || Boolean(a.imageDataUrl))) ||
        (a.type === 'short_answer' &&
          ((a.textAnswer ?? '').trim().length > 25 || Boolean(a.imageDataUrl)))) &&
      a.score === 0 &&
      !a.aiFeedback
  );

  const normCode = normalizeStudentCode(input.studentCode);
  const normJoinCode = normalizeJoinCode(input.classJoinCode);

  const resolvedUid =
    normCode && input.studentUid.startsWith('code_')
      ? `code_${normCode}`
      : input.studentUid;

  const cleanImageUrls = sanitizeSubmissionImageUrls(input.submissionImageUrls, 40);

  const payload = {
    id,
    examId: input.exam.id,
    examTitle: clampStr(input.exam.title, 200),
    teacherId: input.exam.teacherId,
    studentUid: resolvedUid,
    ...(normCode ? { studentCode: normCode } : {}),
    ...(normJoinCode.length >= 3 ? { classJoinCode: normJoinCode } : {}),
    studentName: clampStr(input.studentName, 120) || 'Học sinh',
    className: clampStr(input.className, 80),
    durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
    violationCount: Math.max(0, Math.round(input.violationCount)),
    status: hasUngradedLongText ? ('pending_essay' as const) : ('graded' as const),
    totalScore,
    maxScore: maxScore > 0 ? maxScore : 10,
    teacherComment: '',
    aiAnalysis: '',
    parentPhone: '',
    answers: sanitizedAnswers,
    ...(cleanImageUrls.length > 0 ? { submissionImageUrls: cleanImageUrls } : {}),
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // Firestore document limit is 1 MiB (1,048,576 bytes); keep clear safety headroom for server field overhead
  const estimatedBytes = estimatePayloadUtf8Bytes(payload);
  if (estimatedBytes > 960_000) {
    throw new Error(
      `Dung lượng bài làm (${Math.round(estimatedBytes / 1024)} KB) vượt quá giới hạn 1 MB của Firebase. Vui lòng xóa bớt hoặc giảm kích thước ảnh chụp rồi bấm "Gửi lại bài làm".`
    );
  }

  try {
    await withFirestoreTimeout(
      setDoc(doc(db, 'submissions', id), payload),
      22_000,
      'Hết thời gian chờ khi lưu bài lên Firebase do mạng yếu (offline/timeout).'
    );
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `submissions/${id}`);
  }
}

export async function updateSubmissionGrading(
  submissionId: string,
  patch: {
    totalScore: number;
    maxScore?: number;
    teacherComment: string;
    aiAnalysis: string;
    status: 'graded' | 'pending_essay';
    answers: StudentAnswer[];
    parentPhone: string;
    submissionImageUrls?: string[];
  }
): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    const fittedAnswers = await fitSubmissionAnswersToBudget(patch.answers);
    const updatePayload: Record<string, unknown> = {
      totalScore: Number(Math.max(0, Math.min(100, patch.totalScore)).toFixed(2)),
      teacherComment: clampStr(patch.teacherComment, 2000),
      aiAnalysis: clampStr(patch.aiAnalysis, 4000),
      status: patch.status,
      answers: fittedAnswers,
      parentPhone: clampStr(patch.parentPhone, 30),
      updatedAt: serverTimestamp(),
    };
    if (patch.maxScore !== undefined && Number(patch.maxScore) > 0) {
      updatePayload.maxScore = Number(
        Math.min(100, Math.max(0.1, Number(patch.maxScore))).toFixed(2)
      );
    }
    if (patch.submissionImageUrls !== undefined) {
      const cleanUrls = sanitizeSubmissionImageUrls(patch.submissionImageUrls, 40);
      if (cleanUrls.length > 0) {
        updatePayload.submissionImageUrls = cleanUrls;
      }
    }
    await updateDoc(doc(db, 'submissions', submissionId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function recordTeacherOfflineSubmission(input: {
  teacherId: string;
  exam: Pick<Exam, 'id' | 'title' | 'teacherId' | 'questions'>;
  studentName: string;
  studentCode?: string;
  className: string;
  classJoinCode?: string;
  parentPhone?: string;
  score10?: number | null;
  note?: string;
}): Promise<Submission> {
  const id = makeSafeId('sub_off');
  const rawMax = Array.isArray(input.exam.questions)
    ? input.exam.questions.reduce((acc, q) => acc + (Number(q.maxScore) || 0), 0)
    : 10;
  const maxScore = rawMax > 0 && rawMax <= 100 ? Number(rawMax.toFixed(2)) : 10;

  const hasScore = typeof input.score10 === 'number' && Number.isFinite(input.score10);
  const clampedScore10 = hasScore ? Math.max(0, Math.min(10, Number(input.score10))) : 0;
  const totalScore = hasScore
    ? Number(Math.max(0, Math.min(100, (clampedScore10 / 10) * maxScore)).toFixed(2))
    : 0;
  const aiAnalysis = hasScore ? OFFLINE_SCORED_MARKER : OFFLINE_NO_SCORE_MARKER;
  const cleanNote = clampStr(input.note, 2000);
  const teacherComment =
    cleanNote ||
    (hasScore
      ? 'GV tích xác nhận đã làm bài ngoài hệ thống (có nhập điểm)'
      : 'GV tích xác nhận đã làm bài ngoài hệ thống');

  const normCode = normalizeStudentCode(input.studentCode);
  const normJoinCode = normalizeJoinCode(input.classJoinCode);

  const payload = {
    id,
    examId: input.exam.id,
    examTitle: clampStr(input.exam.title, 200) || 'Đề kiểm tra',
    teacherId: input.teacherId,
    studentUid: input.teacherId,
    ...(normCode ? { studentCode: normCode } : {}),
    ...(normJoinCode.length >= 3 ? { classJoinCode: normJoinCode } : {}),
    studentName: clampStr(input.studentName, 120) || 'Học sinh',
    className: clampStr(input.className, 80),
    durationSeconds: 0,
    violationCount: 0,
    status: 'graded' as const,
    totalScore,
    maxScore,
    teacherComment,
    aiAnalysis,
    parentPhone: clampStr(input.parentPhone, 30),
    answers: [] as StudentAnswer[],
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'submissions', id), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `submissions/${id}`);
  }
}

export async function updateTeacherOfflineSubmissionScore(input: {
  submissionId: string;
  maxScore: number;
  score10?: number | null;
  note?: string;
}): Promise<void> {
  const path = `submissions/${input.submissionId}`;
  const safeMaxScore =
    Number.isFinite(input.maxScore) && input.maxScore > 0 && input.maxScore <= 100
      ? Number(input.maxScore.toFixed(2))
      : 10;
  const hasScore = typeof input.score10 === 'number' && Number.isFinite(input.score10);
  const clampedScore10 = hasScore ? Math.max(0, Math.min(10, Number(input.score10))) : 0;
  const totalScore = hasScore
    ? Number(Math.max(0, Math.min(100, (clampedScore10 / 10) * safeMaxScore)).toFixed(2))
    : 0;
  const aiAnalysis = hasScore ? OFFLINE_SCORED_MARKER : OFFLINE_NO_SCORE_MARKER;
  const cleanNote = clampStr(input.note, 2000);
  const teacherComment =
    cleanNote ||
    (hasScore
      ? 'GV tích xác nhận đã làm bài ngoài hệ thống (có nhập điểm)'
      : 'GV tích xác nhận đã làm bài ngoài hệ thống');

  try {
    await updateDoc(doc(db, 'submissions', input.submissionId), {
      totalScore,
      aiAnalysis,
      teacherComment,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSubmission(
  submissionId: string,
  teacherId?: string
): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    if (teacherId) {
      try {
        const msgSnap = await getDocs(
          query(
            collection(db, 'parentMessages'),
            where('teacherId', '==', teacherId),
            where('submissionId', '==', submissionId)
          )
        );
        if (!msgSnap.empty) {
          const msgBatch = writeBatch(db);
          msgSnap.docs.forEach((d) => msgBatch.delete(d.ref));
          await msgBatch.commit();
        }
      } catch (msgErr) {
        console.warn('Could not clean up parentMessages for deleted submission:', msgErr);
      }
    }
    await deleteDoc(doc(db, 'submissions', submissionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteSubmissionsBulk(
  submissionIds: string[],
  teacherId?: string
): Promise<number> {
  const uniqueIds = Array.from(new Set(submissionIds.filter(Boolean)));
  if (uniqueIds.length === 0) return 0;

  try {
    if (teacherId) {
      try {
        const msgSnap = await getDocs(
          query(collection(db, 'parentMessages'), where('teacherId', '==', teacherId))
        );
        const targetSet = new Set(uniqueIds);
        const linkedMsgs = msgSnap.docs.filter((d) =>
          targetSet.has(String((d.data() as ParentMessage).submissionId || ''))
        );
        for (let i = 0; i < linkedMsgs.length; i += 400) {
          const batch = writeBatch(db);
          linkedMsgs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      } catch (msgErr) {
        console.warn('Could not clean up parentMessages in bulk delete:', msgErr);
      }
    }

    for (let i = 0; i < uniqueIds.length; i += 400) {
      const batch = writeBatch(db);
      uniqueIds.slice(i, i + 400).forEach((id) => {
        batch.delete(doc(db, 'submissions', id));
      });
      await batch.commit();
    }
    return uniqueIds.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'submissions/bulk');
  }
}

export async function saveParentMessage(input: {
  teacherId: string;
  submissionId: string;
  studentName: string;
  className: string;
  examTitle: string;
  parentPhone: string;
  content: string;
  status: 'draft' | 'sent';
}): Promise<string> {
  const id = makeSafeId('msg');
  try {
    await setDoc(doc(db, 'parentMessages', id), {
      id,
      teacherId: input.teacherId,
      submissionId: clampStr(input.submissionId, 128),
      studentName: clampStr(input.studentName, 120),
      className: clampStr(input.className, 80),
      examTitle: clampStr(input.examTitle, 200),
      parentPhone: clampStr(input.parentPhone, 30),
      content: clampStr(input.content, 2000),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `parentMessages/${id}`);
  }
}

export async function updateParentMessageStatus(
  messageId: string,
  patch: { status?: 'draft' | 'sent'; content?: string; parentPhone?: string }
): Promise<void> {
  const path = `parentMessages/${messageId}`;
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status) updatePayload.status = patch.status;
  if (patch.content !== undefined) updatePayload.content = clampStr(patch.content, 2000);
  if (patch.parentPhone !== undefined) updatePayload.parentPhone = clampStr(patch.parentPhone, 30);

  try {
    await updateDoc(doc(db, 'parentMessages', messageId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteParentMessage(messageId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'parentMessages', messageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `parentMessages/${messageId}`);
  }
}

export async function upsertParentMessageByRef(input: {
  teacherId: string;
  refId: string;
  studentName: string;
  className: string;
  examTitle: string;
  parentPhone: string;
  content: string;
  existingMessages?: ParentMessage[];
}): Promise<string> {
  const safeRef = input.refId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const hit = input.existingMessages?.find((m) => m.submissionId === safeRef);
  if (hit) {
    await updateParentMessageStatus(hit.id, {
      content: input.content,
      parentPhone: input.parentPhone,
    });
    return hit.id;
  }
  return saveParentMessage({
    teacherId: input.teacherId,
    submissionId: safeRef,
    studentName: input.studentName,
    className: input.className,
    examTitle: input.examTitle,
    parentPhone: input.parentPhone,
    content: input.content,
    status: 'draft',
  });
}

// ==========================================
// Homework Check-in Sessions (STT Grid & Multi-Session Matrix)
// ==========================================

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof (ts as { seconds?: number }).seconds === 'number') {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return 0;
}

export function subscribeHomeworkSessions(
  teacherId: string,
  onSessions: (items: HomeworkSession[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'homeworkSessions';
  return onSnapshot(
    query(collection(db, path), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as HomeworkSession);
      rows.sort((a, b) => {
        const dateCmp = (b.dateLabel || '').localeCompare(a.dateLabel || '');
        if (dateCmp !== 0) return dateCmp;
        return toMillis(b.createdAt) - toMillis(a.createdAt);
      });
      onSessions(rows);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createHomeworkSession(input: {
  teacherId: string;
  classId: string;
  className: string;
  title: string;
  dateLabel: string;
  statuses?: Record<string, HomeworkStatus>;
}): Promise<HomeworkSession> {
  const id = makeSafeId('hw');
  const cleanStatuses: Record<string, HomeworkStatus> = {};
  if (input.statuses) {
    Object.entries(input.statuses)
      .slice(0, 200)
      .forEach(([k, v]) => {
        if (v === 'submitted' || v === 'missing' || v === 'incomplete') {
          cleanStatuses[clampStr(k, 128)] = v;
        }
      });
  }

  const payload = {
    id,
    teacherId: input.teacherId,
    classId: clampStr(input.classId, 128),
    className: clampStr(input.className, 100) || 'Lớp học',
    title: clampStr(input.title, 160) || 'Kiểm tra bài tập',
    dateLabel: clampStr(input.dateLabel, 30) || new Date().toISOString().slice(0, 10),
    statuses: cleanStatuses,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'homeworkSessions', id), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `homeworkSessions/${id}`);
  }
}

export async function updateHomeworkSessionStatuses(
  sessionId: string,
  statuses: Record<string, HomeworkStatus>
): Promise<void> {
  const cleanStatuses: Record<string, HomeworkStatus> = {};
  Object.entries(statuses)
    .slice(0, 200)
    .forEach(([k, v]) => {
      if (k && (v === 'submitted' || v === 'missing' || v === 'incomplete')) {
        cleanStatuses[clampStr(k, 128)] = v;
      }
    });

  try {
    await updateDoc(doc(db, 'homeworkSessions', sessionId), {
      statuses: cleanStatuses,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `homeworkSessions/${sessionId}`);
  }
}

export async function updateHomeworkSessionMeta(
  sessionId: string,
  patch: { title?: string; dateLabel?: string; className?: string }
): Promise<void> {
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.title !== undefined) updatePayload.title = clampStr(patch.title, 160);
  if (patch.dateLabel !== undefined) updatePayload.dateLabel = clampStr(patch.dateLabel, 30);
  if (patch.className !== undefined) updatePayload.className = clampStr(patch.className, 100);

  try {
    await updateDoc(doc(db, 'homeworkSessions', sessionId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `homeworkSessions/${sessionId}`);
  }
}

export async function deleteHomeworkSession(sessionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'homeworkSessions', sessionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `homeworkSessions/${sessionId}`);
  }
}

// ==========================================
// Handwritten Oral/Quiz AI Checks
// ==========================================

export function subscribeHandwrittenChecks(
  teacherId: string,
  onChecks: (items: HandwrittenCheck[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'handwrittenChecks';
  return onSnapshot(
    query(collection(db, path), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as HandwrittenCheck);
      rows.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onChecks(rows);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function saveHandwrittenCheck(input: {
  teacherId: string;
  classId?: string;
  className?: string;
  studentId?: string;
  studentName: string;
  studentCode?: string;
  promptText?: string;
  score: number;
  maxScore: number;
  recognizedText: string;
  strengths?: string;
  mistakes?: string;
  teacherComment: string;
  breakdown: EssayCriterionResult[];
  submissionImageUrls?: string[];
}): Promise<HandwrittenCheck> {
  const id = makeSafeId('chk');
  const maxScore = Math.min(Math.max(Number(input.maxScore || 10), 0.25), 100);
  const score = Number(Math.min(Math.max(Number(input.score || 0), 0), maxScore).toFixed(2));
  const cleanBreakdown = (input.breakdown || []).slice(0, 12).map((b) => ({
    criterion: clampStr(b.criterion, 300),
    score: Number(Number(b.score || 0).toFixed(2)),
    maxScore: Number(Number(b.maxScore || 0).toFixed(2)),
    met: Boolean(b.met),
  }));
  const cleanImageUrls = sanitizeSubmissionImageUrls(input.submissionImageUrls, 20);

  const payload = {
    id,
    teacherId: input.teacherId,
    classId: clampStr(input.classId, 128),
    className: clampStr(input.className, 100),
    studentId: clampStr(input.studentId, 128),
    studentName: clampStr(input.studentName, 120) || 'Học sinh',
    studentCode: clampStr(input.studentCode, 40),
    promptText: clampStr(input.promptText, 1000),
    score,
    maxScore,
    recognizedText: clampStr(input.recognizedText, 4000),
    strengths: clampStr(input.strengths, 1000),
    mistakes: clampStr(input.mistakes, 1000),
    teacherComment: clampStr(input.teacherComment, 1000),
    breakdown: cleanBreakdown,
    ...(cleanImageUrls.length > 0 ? { submissionImageUrls: cleanImageUrls } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'handwrittenChecks', id), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `handwrittenChecks/${id}`);
  }
}

export async function updateHandwrittenCheck(
  checkId: string,
  patch: { score?: number; teacherComment?: string; submissionImageUrls?: string[] }
): Promise<void> {
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.score !== undefined) {
    updatePayload.score = Number(Math.min(Math.max(Number(patch.score || 0), 0), 100).toFixed(2));
  }
  if (patch.teacherComment !== undefined) {
    updatePayload.teacherComment = clampStr(patch.teacherComment, 1000);
  }
  if (patch.submissionImageUrls !== undefined) {
    const cleanUrls = sanitizeSubmissionImageUrls(patch.submissionImageUrls, 20);
    if (cleanUrls.length > 0) {
      updatePayload.submissionImageUrls = cleanUrls;
    }
  }
  try {
    await updateDoc(doc(db, 'handwrittenChecks', checkId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `handwrittenChecks/${checkId}`);
  }
}

export async function deleteHandwrittenCheck(checkId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'handwrittenChecks', checkId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `handwrittenChecks/${checkId}`);
  }
}

// ==========================================
// Student 4-Digit PIN Management & Submission Lookup
// ==========================================

function rosterEntryMatchIndex(
  entries: ClassRosterEntry[],
  params: {
    entryId?: string | null;
    studentCode?: string | null;
    studentName?: string | null;
  }
): number {
  if (!Array.isArray(entries) || entries.length === 0) return -1;
  const cleanId = (params.entryId ?? '').trim();
  const normCode = normalizeStudentCode(params.studentCode);
  const strictName = normalizeFullNameKey(params.studentName);
  const tokenName = normalizeStudentNameTokenKey(params.studentName);

  const pickBestIndex = (indices: number[]): number => {
    if (indices.length === 0) return -1;
    let bestIdx = indices[0];
    let bestRank = rankStudentCodePriority(entries[bestIdx].studentCode);
    for (let i = 1; i < indices.length; i++) {
      const idx = indices[i];
      const rank = rankStudentCodePriority(entries[idx].studentCode);
      if (
        rank > bestRank ||
        (rank === bestRank &&
          entries[bestIdx].id?.startsWith('gstu_') &&
          !entries[idx].id?.startsWith('gstu_'))
      ) {
        bestIdx = idx;
        bestRank = rank;
      }
    }
    return bestIdx;
  };

  if (cleanId) {
    const byId = entries.findIndex((e) => e.id === cleanId);
    if (byId >= 0) {
      if (rankStudentCodePriority(entries[byId].studentCode) > 1) return byId;
      const hitName = normalizeStudentNameTokenKey(entries[byId].fullName) || tokenName;
      if (hitName) {
        const sameNameIndices = entries
          .map((e, i) => (normalizeStudentNameTokenKey(e.fullName) === hitName ? i : -1))
          .filter((i) => i >= 0);
        if (sameNameIndices.length > 0) return pickBestIndex(sameNameIndices);
      }
      return byId;
    }
  }
  if (normCode) {
    const byCodeIndices = entries
      .map((e, i) => (normalizeStudentCode(e.studentCode) === normCode ? i : -1))
      .filter((i) => i >= 0);
    if (byCodeIndices.length > 0) return pickBestIndex(byCodeIndices);
  }
  if (strictName) {
    const byStrictIndices = entries
      .map((e, i) => (normalizeFullNameKey(e.fullName) === strictName ? i : -1))
      .filter((i) => i >= 0);
    if (byStrictIndices.length > 0) return pickBestIndex(byStrictIndices);
  }
  if (tokenName) {
    const byNameIndices = entries
      .map((e, i) => (normalizeStudentNameTokenKey(e.fullName) === tokenName ? i : -1))
      .filter((i) => i >= 0);
    if (byNameIndices.length > 0) return pickBestIndex(byNameIndices);
  }
  return -1;
}

export function subscribeTeacherClassRosters(
  teacherId: string,
  onRosters: (rosters: ClassRoster[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'classRosters';
  return onSnapshot(
    query(collection(db, path), where('teacherId', '==', teacherId)),
    (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data() as ClassRoster;
        return {
          ...data,
          studentEntries: Array.isArray(data.studentEntries)
            ? [...data.studentEntries].sort(compareStudentsByCode)
            : [],
        };
      });
      rows.sort((a, b) => a.className.localeCompare(b.className, 'vi'));
      onRosters(rows);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('Could not subscribe teacher classRosters:', err);
    }
  );
}

export async function lookupClassRosterForStudent(params: {
  joinCode?: string;
  classId?: string;
  teacherId?: string;
  studentCode?: string;
  studentName?: string;
}): Promise<{ roster: ClassRoster; entry: ClassRosterEntry | null } | null> {
  const normJoin = normalizeJoinCode(params.joinCode);
  if (normJoin.length >= 3) {
    const byJoin = await lookupClassRosterByJoinCode(normJoin);
    if (byJoin) {
      const entry = findMatchingEntryInRoster(byJoin, {
        studentCode: params.studentCode,
        studentName: params.studentName,
      });
      return { roster: byJoin, entry };
    }
  }

  const openRosters = await listOpenClassRosters();
  for (const roster of openRosters) {
    if (params.teacherId && roster.teacherId !== params.teacherId) continue;
    if (params.classId && roster.classId !== params.classId) continue;
    const entry = findMatchingEntryInRoster(roster, {
      studentCode: params.studentCode,
      studentName: params.studentName,
    });
    if (entry || (params.classId && roster.classId === params.classId)) {
      return { roster, entry };
    }
  }

  if (params.studentCode) {
    for (const roster of openRosters) {
      const entry = findMatchingEntryInRoster(roster, {
        studentCode: params.studentCode,
      });
      if (entry) return { roster, entry };
    }
  }

  return null;
}

export async function saveFirstTimeStudentPinInRoster(params: {
  joinCode: string;
  entryId?: string;
  studentCode?: string;
  studentName: string;
  pin: string;
}): Promise<{
  roster: ClassRoster | null;
  entry: ClassRosterEntry | null;
  alreadyHadPin: boolean;
}> {
  const cleanPin = normalizeFourDigitPin(params.pin);
  if (!isValidFourDigitPin(cleanPin)) {
    throw new Error('Mã PIN phải gồm đúng 4 chữ số (ví dụ: 1234).');
  }

  const joinCode = normalizeJoinCode(params.joinCode);
  if (joinCode.length < 3) {
    return { roster: null, entry: null, alreadyHadPin: false };
  }

  const rosterRef = doc(db, 'classRosters', joinCode);
  const snap = await getDoc(rosterRef);
  if (!snap.exists()) {
    return { roster: null, entry: null, alreadyHadPin: false };
  }

  const freshData = snap.data() as ClassRoster;
  const entries = Array.isArray(freshData.studentEntries)
    ? [...freshData.studentEntries]
    : [];
  const idx = rosterEntryMatchIndex(entries, {
    entryId: params.entryId,
    studentCode: params.studentCode,
    studentName: params.studentName,
  });
  if (idx < 0) {
    return { roster: freshData, entry: null, alreadyHadPin: false };
  }

  const target = entries[idx];
  if (target.pinHash) {
    return { roster: freshData, entry: target, alreadyHadPin: true };
  }

  const pinHash = await hashStudentPin(cleanPin, `${joinCode}:${target.id}`);
  const nowIso = new Date().toISOString();
  const nextEntry: ClassRosterEntry = {
    ...target,
    id: target.id,
    fullName: target.fullName,
    studentCode: target.studentCode || '',
    pinHash,
    pinUpdatedAt: nowIso,
  };
  delete nextEntry.pinResetRequestedAt;
  entries[idx] = nextEntry;

  try {
    await updateDoc(rosterRef, {
      studentEntries: entries,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `classRosters/${joinCode}`);
  }

  return {
    roster: {
      ...freshData,
      studentEntries: [...entries].sort(compareStudentsByCode),
    },
    entry: nextEntry,
    alreadyHadPin: false,
  };
}

export async function requestStudentPinResetInRoster(params: {
  joinCode: string;
  entryId?: string;
  studentCode?: string;
  studentName: string;
}): Promise<ClassRoster | null> {
  const joinCode = normalizeJoinCode(params.joinCode);
  if (joinCode.length < 3) {
    throw new Error('Không tìm thấy mã lớp để gửi yêu cầu đặt lại PIN.');
  }

  const rosterRef = doc(db, 'classRosters', joinCode);
  const snap = await getDoc(rosterRef);
  if (!snap.exists()) {
    throw new Error('Lớp học mẫu không lưu yêu cầu lên máy chủ giáo viên.');
  }

  const freshData = snap.data() as ClassRoster;
  const entries = Array.isArray(freshData.studentEntries)
    ? [...freshData.studentEntries]
    : [];
  const idx = rosterEntryMatchIndex(entries, {
    entryId: params.entryId,
    studentCode: params.studentCode,
    studentName: params.studentName,
  });
  if (idx < 0) {
    throw new Error('Không tìm thấy hồ sơ học sinh trong danh sách lớp.');
  }

  const target = entries[idx];
  const nextEntry: ClassRosterEntry = {
    ...target,
    id: target.id,
    fullName: target.fullName,
    studentCode: target.studentCode || '',
    pinResetRequestedAt: new Date().toISOString(),
  };
  entries[idx] = nextEntry;

  try {
    await updateDoc(rosterRef, {
      studentEntries: entries,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `classRosters/${joinCode}`);
  }

  return {
    ...freshData,
    studentEntries: [...entries].sort(compareStudentsByCode),
  };
}

export async function teacherUpdateStudentPinInRoster(params: {
  joinCode: string;
  entryId?: string;
  studentCode?: string;
  studentName: string;
  action: 'clear' | 'set';
  newPin?: string;
}): Promise<ClassRoster | null> {
  const joinCode = normalizeJoinCode(params.joinCode);
  if (joinCode.length < 3) {
    throw new Error('Thiếu mã lớp hợp lệ.');
  }

  let nextPinHash: string | undefined;
  if (params.action === 'set') {
    const cleanPin = normalizeFourDigitPin(params.newPin || '');
    if (!isValidFourDigitPin(cleanPin)) {
      throw new Error('Mã PIN mới phải gồm đúng 4 chữ số (ví dụ: 1234).');
    }
  }

  const rosterRef = doc(db, 'classRosters', joinCode);
  const snap = await getDoc(rosterRef);
  if (!snap.exists()) {
    throw new Error('Không tìm thấy bảng danh sách lớp trên máy chủ.');
  }

  const freshData = snap.data() as ClassRoster;
  const entries = Array.isArray(freshData.studentEntries)
    ? [...freshData.studentEntries]
    : [];
  const idx = rosterEntryMatchIndex(entries, {
    entryId: params.entryId,
    studentCode: params.studentCode,
    studentName: params.studentName,
  });
  if (idx < 0) {
    throw new Error('Không tìm thấy học sinh trong danh sách lớp.');
  }

  const target = entries[idx];
  const nowIso = new Date().toISOString();
  if (params.action === 'set') {
    nextPinHash = await hashStudentPin(
      normalizeFourDigitPin(params.newPin || ''),
      `${joinCode}:${target.id}`
    );
  }

  const nextEntry: ClassRosterEntry = {
    ...target,
    id: target.id,
    fullName: target.fullName,
    studentCode: target.studentCode || '',
  };
  delete nextEntry.pinHash;
  delete nextEntry.pinUpdatedAt;
  delete nextEntry.pinResetRequestedAt;
  if (params.action === 'set' && nextPinHash) {
    nextEntry.pinHash = nextPinHash;
    nextEntry.pinUpdatedAt = nowIso;
  }
  entries[idx] = nextEntry;

  try {
    await updateDoc(rosterRef, {
      studentEntries: entries,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `classRosters/${joinCode}`);
  }

  return {
    ...freshData,
    studentEntries: [...entries].sort(compareStudentsByCode),
  };
}

export async function syncStudentActivityToRoster(params: {
  joinCode: string;
  entryId?: string;
  studentCode?: string;
  studentName: string;
  activeDates: string[];
  weeklyKey: string;
  weeklyBonusXp: number;
  totalBonusXp: number;
  totalXpSnapshot?: number;
  weeklyXpSnapshot?: number;
  levelSnapshot?: number;
  streakSnapshot?: number;
  lastActiveDate?: string | null;
  equippedFrameId?: string | null;
  avatarConfig?: {
    skin: string;
    hair: string;
    outfit: string;
    eyes: string;
    accessory: string;
    frameId?: string | null;
  } | null;
  unlockedFrameIds?: string[];
  unlockedBadgeIds?: string[];
  doubleXpCards?: number;
  voucherSummaries?: Array<{ code: string; title: string }>;
  pinnedTitleLabel?: string | null;
  pinnedTitleTier?: 'bronze' | 'silver' | 'gold' | null;
  pinnedCertBadgeLabel?: string | null;
  pinnedCertBadgeTier?: 'bronze' | 'silver' | 'gold' | null;
  pinnedCertBadgeEmoji?: string | null;
  awardedTheoryIds?: string[];
  awardedChapterIds?: string[];
  awardedLabIds?: string[];
  solvedLabIds?: string[];
  practiceXpTotal?: number;
  practiceXpWeekKey?: string | null;
  practiceXpThisWeek?: number;
  claimedQuestXpTotal?: number;
  claimedQuestWeekKey?: string | null;
  claimedQuestXpThisWeek?: number;
  videoXpTotal?: number;
  videoXpWeekKey?: string | null;
  videoXpThisWeek?: number;
  awardedVideoIds?: string[];
  doubleXpSubmissionIds?: string[];
  clientXpResetEpoch?: number;
}): Promise<void> {
  const joinCode = normalizeJoinCode(params.joinCode);
  if (joinCode.length < 3 || !params.studentName.trim()) return;
  const rosterRef = doc(db, 'classRosters', joinCode);
  try {
    const snap = await getDoc(rosterRef);
    if (!snap.exists()) return;
    const freshData = snap.data() as ClassRoster;
    const entries = Array.isArray(freshData.studentEntries)
      ? [...freshData.studentEntries]
      : [];
    const idx = rosterEntryMatchIndex(entries, {
      entryId: params.entryId,
      studentCode: params.studentCode,
      studentName: params.studentName,
    });
    if (idx < 0) return;
    const target = entries[idx];

    // If teacher recently re-baselined XP on Firestore and this student's client hasn't synced yet,
    // ignore stale XP snapshots until the client completes alignment.
    if (Number(target.xpResetEpoch || 0) > Number(params.clientXpResetEpoch || 0)) {
      return;
    }

    const dateSet = new Set<string>();
    params.activeDates.forEach((d) => {
      if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
        dateSet.add(d);
      }
    });
    const mergedDates = Array.from(dateSet).sort().slice(-60);

    const nextTotalBonus = Math.max(0, Math.round(params.totalBonusXp));
    const nextWeeklyBonus = Math.min(
      Math.max(0, Math.round(params.weeklyBonusXp)),
      nextTotalBonus
    );

    const nextTotalXpSnapshot =
      typeof params.totalXpSnapshot === 'number'
        ? Math.max(0, Math.round(params.totalXpSnapshot))
        : target.totalXpSnapshot;
    const rawNextWeeklyXpSnapshot =
      typeof params.weeklyXpSnapshot === 'number'
        ? Math.max(0, Math.round(params.weeklyXpSnapshot))
        : target.weeklyKey === params.weeklyKey
          ? target.weeklyXpSnapshot
          : undefined;
    const nextWeeklyXpSnapshot =
      typeof rawNextWeeklyXpSnapshot === 'number'
        ? typeof nextTotalXpSnapshot === 'number'
          ? Math.min(Math.max(0, rawNextWeeklyXpSnapshot), nextTotalXpSnapshot)
          : Math.max(0, rawNextWeeklyXpSnapshot)
        : undefined;
    const nextLevelSnapshot =
      typeof params.levelSnapshot === 'number'
        ? Math.max(1, Math.round(params.levelSnapshot))
        : target.levelSnapshot;
    const nextStreakSnapshot =
      typeof params.streakSnapshot === 'number'
        ? Math.max(0, Math.round(params.streakSnapshot))
        : target.streakSnapshot;
    const rawLastActiveDate =
      typeof params.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.lastActiveDate.trim())
        ? params.lastActiveDate.trim()
        : undefined;
    const latestFromDates = mergedDates.length > 0 ? mergedDates[mergedDates.length - 1] : undefined;
    const nextLastActiveDate =
      rawLastActiveDate && target.lastActiveDate
        ? rawLastActiveDate >= target.lastActiveDate
          ? rawLastActiveDate
          : target.lastActiveDate
        : rawLastActiveDate || target.lastActiveDate || latestFromDates;

    const nextEquippedFrameId =
      params.equippedFrameId !== undefined
        ? (params.equippedFrameId || '').trim() || undefined
        : target.equippedFrameId;

    const nextAvatarConfig =
      params.avatarConfig !== undefined
        ? params.avatarConfig
          ? {
              skin: clampStr(params.avatarConfig.skin || '#FAD4B8', 16),
              hair: clampStr(params.avatarConfig.hair || 'hair_undercut', 40),
              outfit: clampStr(params.avatarConfig.outfit || 'outfit_christmas_sweater', 40),
              eyes: clampStr(params.avatarConfig.eyes || 'eyes_round', 40),
              accessory: clampStr(params.avatarConfig.accessory || 'acc_none', 40),
              ...(params.avatarConfig.frameId
                ? { frameId: clampStr(params.avatarConfig.frameId, 64) }
                : {}),
            }
          : undefined
        : target.avatarConfig;

    const nextUnlockedFrameIds = Array.isArray(params.unlockedFrameIds)
      ? Array.from(new Set(params.unlockedFrameIds.filter(Boolean))).slice(0, 10)
      : target.unlockedFrameIds;

    const nextUnlockedBadgeIds = Array.isArray(params.unlockedBadgeIds)
      ? Array.from(new Set(params.unlockedBadgeIds.filter(Boolean))).slice(0, 15)
      : target.unlockedBadgeIds;

    const nextDoubleXpCards =
      typeof params.doubleXpCards === 'number'
        ? Math.max(0, Math.round(params.doubleXpCards))
        : target.doubleXpCards;

    const nextVoucherSummaries = Array.isArray(params.voucherSummaries)
      ? params.voucherSummaries
          .filter((v) => v && v.code)
          .slice(0, 10)
          .map((v) => ({
            code: String(v.code).trim().slice(0, 32),
            title: clampStr(v.title || 'Phiếu thưởng', 80),
          }))
      : target.voucherSummaries;

    const nextPinnedTitleLabel =
      params.pinnedTitleLabel !== undefined
        ? clampStr(params.pinnedTitleLabel || '', 80) || undefined
        : target.pinnedTitleLabel;
    const nextPinnedTitleTier =
      params.pinnedTitleTier !== undefined
        ? params.pinnedTitleTier || undefined
        : target.pinnedTitleTier;
    const nextPinnedCertBadgeLabel =
      params.pinnedCertBadgeLabel !== undefined
        ? clampStr(params.pinnedCertBadgeLabel || '', 80) || undefined
        : target.pinnedCertBadgeLabel;
    const nextPinnedCertBadgeTier =
      params.pinnedCertBadgeTier !== undefined
        ? params.pinnedCertBadgeTier || undefined
        : target.pinnedCertBadgeTier;
    const nextPinnedCertBadgeEmoji =
      params.pinnedCertBadgeEmoji !== undefined
        ? clampStr(params.pinnedCertBadgeEmoji || '', 8) || undefined
        : target.pinnedCertBadgeEmoji;

    const nextAwardedTheoryIds = Array.isArray(params.awardedTheoryIds)
      ? Array.from(new Set(params.awardedTheoryIds.filter(Boolean))).slice(0, 150)
      : target.awardedTheoryIds;
    const nextAwardedChapterIds = Array.isArray(params.awardedChapterIds)
      ? Array.from(new Set(params.awardedChapterIds.filter(Boolean))).slice(0, 50)
      : target.awardedChapterIds;
    const nextAwardedLabIds = Array.isArray(params.awardedLabIds)
      ? Array.from(new Set(params.awardedLabIds.filter(Boolean))).slice(0, 150)
      : target.awardedLabIds;
    const nextSolvedLabIds = Array.isArray(params.solvedLabIds)
      ? Array.from(new Set(params.solvedLabIds.filter(Boolean))).slice(0, 100)
      : target.solvedLabIds;
    const nextPracticeXpTotal =
      typeof params.practiceXpTotal === 'number'
        ? Math.max(0, Math.round(params.practiceXpTotal))
        : target.practiceXpTotal;
    const nextPracticeXpWeekKey =
      params.practiceXpWeekKey !== undefined
        ? (params.practiceXpWeekKey || '').trim() || undefined
        : target.practiceXpWeekKey;
    const nextPracticeXpThisWeek =
      typeof params.practiceXpThisWeek === 'number'
        ? Math.max(0, Math.round(params.practiceXpThisWeek))
        : target.practiceXpThisWeek;
    const nextClaimedQuestXpTotal =
      typeof params.claimedQuestXpTotal === 'number'
        ? Math.max(0, Math.round(params.claimedQuestXpTotal))
        : target.claimedQuestXpTotal;
    const nextClaimedQuestWeekKey =
      params.claimedQuestWeekKey !== undefined
        ? (params.claimedQuestWeekKey || '').trim() || undefined
        : target.claimedQuestWeekKey;
    const nextClaimedQuestXpThisWeek =
      typeof params.claimedQuestXpThisWeek === 'number'
        ? Math.max(0, Math.round(params.claimedQuestXpThisWeek))
        : target.claimedQuestXpThisWeek;
    const nextVideoXpTotal =
      typeof params.videoXpTotal === 'number'
        ? Math.max(0, Math.round(params.videoXpTotal))
        : target.videoXpTotal;
    const nextVideoXpWeekKey =
      params.videoXpWeekKey !== undefined
        ? (params.videoXpWeekKey || '').trim() || undefined
        : target.videoXpWeekKey;
    const nextVideoXpThisWeek =
      typeof params.videoXpThisWeek === 'number'
        ? Math.max(0, Math.round(params.videoXpThisWeek))
        : target.videoXpThisWeek;
    const nextAwardedVideoIds = Array.isArray(params.awardedVideoIds)
      ? Array.from(new Set(params.awardedVideoIds.filter(Boolean))).slice(0, 100)
      : target.awardedVideoIds;
    const nextDoubleXpSubmissionIds = Array.isArray(params.doubleXpSubmissionIds)
      ? Array.from(new Set(params.doubleXpSubmissionIds.filter(Boolean))).slice(-100)
      : target.doubleXpSubmissionIds;

    const prevDigest = JSON.stringify({
      d: target.activeDates || [],
      wk: target.weeklyKey || '',
      wb: Number(target.weeklyBonusXp || 0),
      tb: Number(target.totalBonusXp || 0),
      tx: target.totalXpSnapshot ?? null,
      wx: target.weeklyXpSnapshot ?? null,
      lv: target.levelSnapshot ?? null,
      st: target.streakSnapshot ?? null,
      lad: target.lastActiveDate || '',
      ef: target.equippedFrameId || '',
      av: target.avatarConfig || null,
      uf: target.unlockedFrameIds || [],
      ub: target.unlockedBadgeIds || [],
      dx: target.doubleXpCards ?? null,
      vs: target.voucherSummaries || [],
      pt: target.pinnedTitleLabel || '',
      ptt: target.pinnedTitleTier || '',
      pb: target.pinnedCertBadgeLabel || '',
      pbt: target.pinnedCertBadgeTier || '',
      pbe: target.pinnedCertBadgeEmoji || '',
      at: target.awardedTheoryIds || [],
      ac: target.awardedChapterIds || [],
      al: target.awardedLabIds || [],
      sl: target.solvedLabIds || [],
      pxt: target.practiceXpTotal ?? null,
      pxw: target.practiceXpWeekKey || '',
      pxtw: target.practiceXpThisWeek ?? null,
      qxt: target.claimedQuestXpTotal ?? null,
      qxw: target.claimedQuestWeekKey || '',
      qxtw: target.claimedQuestXpThisWeek ?? null,
      vxt: target.videoXpTotal ?? null,
      vxw: target.videoXpWeekKey || '',
      vxtw: target.videoXpThisWeek ?? null,
      avi: target.awardedVideoIds || [],
      dxs: target.doubleXpSubmissionIds || [],
    });

    const nextDigest = JSON.stringify({
      d: mergedDates,
      wk: params.weeklyKey,
      wb: nextWeeklyBonus,
      tb: nextTotalBonus,
      tx: nextTotalXpSnapshot ?? null,
      wx: nextWeeklyXpSnapshot ?? null,
      lv: nextLevelSnapshot ?? null,
      st: nextStreakSnapshot ?? null,
      lad: nextLastActiveDate || '',
      ef: nextEquippedFrameId || '',
      av: nextAvatarConfig || null,
      uf: nextUnlockedFrameIds || [],
      ub: nextUnlockedBadgeIds || [],
      dx: nextDoubleXpCards ?? null,
      vs: nextVoucherSummaries || [],
      pt: nextPinnedTitleLabel || '',
      ptt: nextPinnedTitleTier || '',
      pb: nextPinnedCertBadgeLabel || '',
      pbt: nextPinnedCertBadgeTier || '',
      pbe: nextPinnedCertBadgeEmoji || '',
      at: nextAwardedTheoryIds || [],
      ac: nextAwardedChapterIds || [],
      al: nextAwardedLabIds || [],
      sl: nextSolvedLabIds || [],
      pxt: nextPracticeXpTotal ?? null,
      pxw: nextPracticeXpWeekKey || '',
      pxtw: nextPracticeXpThisWeek ?? null,
      qxt: nextClaimedQuestXpTotal ?? null,
      qxw: nextClaimedQuestWeekKey || '',
      qxtw: nextClaimedQuestXpThisWeek ?? null,
      vxt: nextVideoXpTotal ?? null,
      vxw: nextVideoXpWeekKey || '',
      vxtw: nextVideoXpThisWeek ?? null,
      avi: nextAwardedVideoIds || [],
      dxs: nextDoubleXpSubmissionIds || [],
    });

    if (prevDigest === nextDigest) {
      return;
    }

    const nextEntry: ClassRosterEntry = {
      ...target,
      ...(mergedDates.length > 0 ? { activeDates: mergedDates } : {}),
      weeklyKey: params.weeklyKey,
      ...(nextWeeklyBonus > 0 ? { weeklyBonusXp: nextWeeklyBonus } : {}),
      ...(nextTotalBonus > 0 ? { totalBonusXp: nextTotalBonus } : {}),
      ...(typeof nextTotalXpSnapshot === 'number' && nextTotalXpSnapshot > 0
        ? { totalXpSnapshot: nextTotalXpSnapshot }
        : {}),
      ...(typeof nextWeeklyXpSnapshot === 'number' && nextWeeklyXpSnapshot > 0
        ? { weeklyXpSnapshot: nextWeeklyXpSnapshot }
        : {}),
      ...(typeof nextLevelSnapshot === 'number' && nextLevelSnapshot > 0
        ? { levelSnapshot: nextLevelSnapshot }
        : {}),
      ...(typeof nextStreakSnapshot === 'number' && nextStreakSnapshot > 0
        ? { streakSnapshot: nextStreakSnapshot }
        : {}),
      ...(nextLastActiveDate ? { lastActiveDate: nextLastActiveDate } : {}),
      ...(nextEquippedFrameId ? { equippedFrameId: nextEquippedFrameId } : {}),
      ...(nextAvatarConfig ? { avatarConfig: nextAvatarConfig } : {}),
      ...(nextUnlockedFrameIds && nextUnlockedFrameIds.length > 0
        ? { unlockedFrameIds: nextUnlockedFrameIds }
        : {}),
      ...(nextUnlockedBadgeIds && nextUnlockedBadgeIds.length > 0
        ? { unlockedBadgeIds: nextUnlockedBadgeIds }
        : {}),
      ...(typeof nextDoubleXpCards === 'number' && nextDoubleXpCards > 0
        ? { doubleXpCards: nextDoubleXpCards }
        : {}),
      ...(nextVoucherSummaries && nextVoucherSummaries.length > 0
        ? { voucherSummaries: nextVoucherSummaries }
        : {}),
      ...(nextPinnedTitleLabel ? { pinnedTitleLabel: nextPinnedTitleLabel } : {}),
      ...(nextPinnedTitleLabel && nextPinnedTitleTier
        ? { pinnedTitleTier: nextPinnedTitleTier }
        : {}),
      ...(nextPinnedCertBadgeLabel ? { pinnedCertBadgeLabel: nextPinnedCertBadgeLabel } : {}),
      ...(nextPinnedCertBadgeLabel && nextPinnedCertBadgeTier
        ? { pinnedCertBadgeTier: nextPinnedCertBadgeTier }
        : {}),
      ...(nextPinnedCertBadgeLabel && nextPinnedCertBadgeEmoji
        ? { pinnedCertBadgeEmoji: nextPinnedCertBadgeEmoji }
        : {}),
      ...(nextAwardedTheoryIds && nextAwardedTheoryIds.length > 0
        ? { awardedTheoryIds: nextAwardedTheoryIds }
        : {}),
      ...(nextAwardedChapterIds && nextAwardedChapterIds.length > 0
        ? { awardedChapterIds: nextAwardedChapterIds }
        : {}),
      ...(nextAwardedLabIds && nextAwardedLabIds.length > 0
        ? { awardedLabIds: nextAwardedLabIds }
        : {}),
      ...(nextSolvedLabIds && nextSolvedLabIds.length > 0
        ? { solvedLabIds: nextSolvedLabIds }
        : {}),
      ...(typeof nextPracticeXpTotal === 'number'
        ? { practiceXpTotal: nextPracticeXpTotal }
        : {}),
      ...(nextPracticeXpWeekKey ? { practiceXpWeekKey: nextPracticeXpWeekKey } : {}),
      ...(typeof nextPracticeXpThisWeek === 'number'
        ? { practiceXpThisWeek: nextPracticeXpThisWeek }
        : {}),
      ...(typeof nextClaimedQuestXpTotal === 'number'
        ? { claimedQuestXpTotal: nextClaimedQuestXpTotal }
        : {}),
      ...(nextClaimedQuestWeekKey ? { claimedQuestWeekKey: nextClaimedQuestWeekKey } : {}),
      ...(typeof nextClaimedQuestXpThisWeek === 'number'
        ? { claimedQuestXpThisWeek: nextClaimedQuestXpThisWeek }
        : {}),
      ...(typeof nextVideoXpTotal === 'number'
        ? { videoXpTotal: nextVideoXpTotal }
        : {}),
      ...(nextVideoXpWeekKey ? { videoXpWeekKey: nextVideoXpWeekKey } : {}),
      ...(typeof nextVideoXpThisWeek === 'number'
        ? { videoXpThisWeek: nextVideoXpThisWeek }
        : {}),
      ...(nextAwardedVideoIds && nextAwardedVideoIds.length > 0
        ? { awardedVideoIds: nextAwardedVideoIds }
        : {}),
      ...(nextDoubleXpSubmissionIds && nextDoubleXpSubmissionIds.length > 0
        ? { doubleXpSubmissionIds: nextDoubleXpSubmissionIds }
        : {}),
    };
    if (mergedDates.length === 0) delete nextEntry.activeDates;
    if (nextWeeklyBonus === 0) delete nextEntry.weeklyBonusXp;
    if (nextTotalBonus === 0) delete nextEntry.totalBonusXp;
    if (!nextTotalXpSnapshot) delete nextEntry.totalXpSnapshot;
    if (!nextWeeklyXpSnapshot) delete nextEntry.weeklyXpSnapshot;
    if (!nextStreakSnapshot) delete nextEntry.streakSnapshot;
    if (!nextLastActiveDate) delete nextEntry.lastActiveDate;
    if (!nextEquippedFrameId) delete nextEntry.equippedFrameId;
    if (!nextUnlockedFrameIds || nextUnlockedFrameIds.length === 0) delete nextEntry.unlockedFrameIds;
    if (!nextUnlockedBadgeIds || nextUnlockedBadgeIds.length === 0) delete nextEntry.unlockedBadgeIds;
    if (!nextDoubleXpCards) delete nextEntry.doubleXpCards;
    if (!nextVoucherSummaries || nextVoucherSummaries.length === 0) delete nextEntry.voucherSummaries;
    if (!nextAwardedTheoryIds || nextAwardedTheoryIds.length === 0) delete nextEntry.awardedTheoryIds;
    if (!nextAwardedChapterIds || nextAwardedChapterIds.length === 0) delete nextEntry.awardedChapterIds;
    if (!nextAwardedLabIds || nextAwardedLabIds.length === 0) delete nextEntry.awardedLabIds;
    if (!nextSolvedLabIds || nextSolvedLabIds.length === 0) delete nextEntry.solvedLabIds;
    if (!nextAwardedVideoIds || nextAwardedVideoIds.length === 0) delete nextEntry.awardedVideoIds;
    if (!nextDoubleXpSubmissionIds || nextDoubleXpSubmissionIds.length === 0) {
      delete nextEntry.doubleXpSubmissionIds;
    }
    if (!nextPinnedTitleLabel) {
      delete nextEntry.pinnedTitleLabel;
      delete nextEntry.pinnedTitleTier;
    }
    if (!nextPinnedCertBadgeLabel) {
      delete nextEntry.pinnedCertBadgeLabel;
      delete nextEntry.pinnedCertBadgeTier;
      delete nextEntry.pinnedCertBadgeEmoji;
    }

    entries[idx] = nextEntry;
    await updateDoc(rosterRef, {
      studentEntries: entries,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn(`Could not sync student activity to roster ${joinCode}:`, err);
  }
}

export async function syncTeacherClassSnapshotsToRoster(params: {
  joinCode: string;
  weeklyKey: string;
  snapshots: Array<{
    studentId: string;
    studentCode: string;
    studentName: string;
    totalXp: number;
    weeklyXp: number;
    weeklyBonusXp?: number;
    totalBonusXp?: number;
    level: number;
    streak: number;
    activeDates?: string[];
    lastActiveDate?: string;
  }>;
}): Promise<void> {
  const joinCode = normalizeJoinCode(params.joinCode);
  if (joinCode.length < 3 || params.snapshots.length === 0) return;
  const rosterRef = doc(db, 'classRosters', joinCode);
  try {
    const snap = await getDoc(rosterRef);
    if (!snap.exists()) return;
    const freshData = snap.data() as ClassRoster;
    const entries = Array.isArray(freshData.studentEntries)
      ? [...freshData.studentEntries]
      : [];
    let changed = false;

    for (const item of params.snapshots) {
      const idx = rosterEntryMatchIndex(entries, {
        entryId: item.studentId,
        studentCode: item.studentCode,
        studentName: item.studentName,
      });
      if (idx < 0) continue;
      const cur = entries[idx];
      // Preserve existing student-synced XP snapshots if extra XP sources haven't been synced onto this roster entry yet
      const hasSyncedExtraXp =
        Boolean(cur.xpResetEpoch) ||
        cur.practiceXpTotal !== undefined ||
        cur.claimedQuestXpTotal !== undefined ||
        cur.videoXpTotal !== undefined ||
        cur.doubleXpSubmissionIds !== undefined;
      const computedTotal = Math.max(0, Math.round(item.totalXp));
      const existingTotal = Math.max(0, Math.round(Number(cur.totalXpSnapshot || 0)));
      const nextTotal =
        !hasSyncedExtraXp && existingTotal > computedTotal ? existingTotal : computedTotal;
      const nextTotalBonus =
        typeof item.totalBonusXp === 'number'
          ? Math.min(
              Math.max(0, Math.round(item.totalBonusXp), !hasSyncedExtraXp ? Math.round(Number(cur.totalBonusXp || 0)) : 0),
              nextTotal
            )
          : Math.min(Math.max(0, Math.round(Number(cur.totalBonusXp || 0))), nextTotal);
      const nextWeeklyBonus =
        typeof item.weeklyBonusXp === 'number'
          ? Math.min(Math.max(0, Math.round(item.weeklyBonusXp)), nextTotalBonus)
          : cur.weeklyKey === params.weeklyKey
            ? Math.min(Math.max(0, Math.round(Number(cur.weeklyBonusXp || 0))), nextTotalBonus)
            : 0;
      const computedWeekly = Math.min(Math.max(0, Math.round(item.weeklyXp)), nextTotal);
      const existingWeekly =
        cur.weeklyKey === params.weeklyKey
          ? Math.min(Math.max(0, Math.round(Number(cur.weeklyXpSnapshot || 0))), nextTotal)
          : 0;
      const nextWeekly =
        !hasSyncedExtraXp && existingWeekly > computedWeekly ? existingWeekly : computedWeekly;
      const nextLevel =
        nextTotal > computedTotal
          ? Math.max(1, Math.round(Number(cur.levelSnapshot || item.level)), Math.round(item.level))
          : Math.max(1, Math.round(item.level));
      const nextStreak = Math.max(0, Math.round(item.streak));
      const nextActiveDates = Array.isArray(item.activeDates)
        ? Array.from(new Set(item.activeDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))))
            .sort()
            .slice(-60)
        : cur.activeDates || [];

      const nextLastActiveDate =
        typeof item.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.lastActiveDate.trim())
          ? item.lastActiveDate.trim()
          : nextActiveDates.length > 0
            ? nextActiveDates[nextActiveDates.length - 1]
            : cur.lastActiveDate;

      const sameWeek = cur.weeklyKey === params.weeklyKey;
      const prevDatesStr = (cur.activeDates || []).join(',');
      const nextDatesStr = nextActiveDates.join(',');

      if (
        (cur.totalXpSnapshot ?? 0) !== nextTotal ||
        !sameWeek ||
        (cur.weeklyXpSnapshot ?? 0) !== nextWeekly ||
        (cur.totalBonusXp ?? 0) !== nextTotalBonus ||
        (cur.weeklyBonusXp ?? 0) !== nextWeeklyBonus ||
        (cur.levelSnapshot ?? 1) !== nextLevel ||
        (cur.streakSnapshot ?? 0) !== nextStreak ||
        (cur.lastActiveDate || '') !== (nextLastActiveDate || '') ||
        prevDatesStr !== nextDatesStr
      ) {
        const nextEntry: ClassRosterEntry = {
          ...cur,
          weeklyKey: params.weeklyKey,
          levelSnapshot: nextLevel,
        };
        if (nextTotal > 0) nextEntry.totalXpSnapshot = nextTotal;
        else delete nextEntry.totalXpSnapshot;

        if (nextWeekly > 0) nextEntry.weeklyXpSnapshot = nextWeekly;
        else delete nextEntry.weeklyXpSnapshot;

        if (nextTotalBonus > 0) nextEntry.totalBonusXp = nextTotalBonus;
        else delete nextEntry.totalBonusXp;

        if (nextWeeklyBonus > 0) nextEntry.weeklyBonusXp = nextWeeklyBonus;
        else delete nextEntry.weeklyBonusXp;

        if (nextStreak > 0) nextEntry.streakSnapshot = nextStreak;
        else delete nextEntry.streakSnapshot;

        if (nextLastActiveDate) nextEntry.lastActiveDate = nextLastActiveDate;
        else delete nextEntry.lastActiveDate;

        if (nextActiveDates.length > 0) nextEntry.activeDates = nextActiveDates;
        else delete nextEntry.activeDates;

        entries[idx] = nextEntry;
        changed = true;
      }
    }

    if (changed) {
      await updateDoc(rosterRef, {
        studentEntries: entries,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn(`Could not sync teacher XP snapshots to roster ${joinCode}:`, err);
  }
}

export async function teacherRecalculateClassRosterXp(params: {
  joinCode: string;
  weeklyKey: string;
  updates: Array<{
    entryId: string;
    studentCode: string;
    studentName: string;
    totalXp: number;
    weeklyXp: number;
    weeklyBonusXp: number;
    totalBonusXp: number;
    level: number;
    streak?: number;
    activeDates?: string[];
    cleanTheoryIds: string[];
    cleanChapterIds: string[];
    cleanLabIds: string[];
    cleanSolvedLabIds: string[];
    practiceXpTotal?: number;
    practiceXpWeekKey?: string;
    practiceXpThisWeek?: number;
    claimedQuestXpTotal?: number;
    claimedQuestWeekKey?: string;
    claimedQuestXpThisWeek?: number;
    videoXpTotal?: number;
    videoXpWeekKey?: string;
    videoXpThisWeek?: number;
    awardedVideoIds?: string[];
    doubleXpSubmissionIds?: string[];
  }>;
}): Promise<{ updatedCount: number; resetEpoch: number }> {
  const joinCode = normalizeJoinCode(params.joinCode);
  if (joinCode.length < 3) {
    return { updatedCount: 0, resetEpoch: 0 };
  }
  const rosterPath = `classRosters/${joinCode}`;
  const rosterRef = doc(db, 'classRosters', joinCode);
  const resetEpoch = Date.now();
  try {
    const snap = await getDoc(rosterRef);
    if (!snap.exists()) {
      return { updatedCount: 0, resetEpoch };
    }
    const freshData = snap.data() as ClassRoster;
    const entries = Array.isArray(freshData.studentEntries)
      ? [...freshData.studentEntries]
      : [];
    let updatedCount = 0;

    for (const item of params.updates) {
      const idx = rosterEntryMatchIndex(entries, {
        entryId: item.entryId,
        studentCode: item.studentCode,
        studentName: item.studentName,
      });
      if (idx < 0) continue;
      const cur = entries[idx];
      const nextTotalXp = Math.max(0, Math.round(item.totalXp));
      const nextTotalBonus = Math.min(Math.max(0, Math.round(item.totalBonusXp)), nextTotalXp);
      const nextWeeklyBonus = Math.min(Math.max(0, Math.round(item.weeklyBonusXp)), nextTotalBonus);
      const nextWeeklyXp = Math.min(Math.max(0, Math.round(item.weeklyXp)), nextTotalXp);
      const nextLevel = Math.max(1, Math.round(item.level));
      const nextStreak =
        typeof item.streak === 'number' ? Math.max(0, Math.round(item.streak)) : 0;
      const nextActiveDates = Array.isArray(item.activeDates)
        ? Array.from(new Set(item.activeDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))))
            .sort()
            .slice(-60)
        : [];

      const nextEntry: ClassRosterEntry = {
        ...cur,
        weeklyKey: params.weeklyKey,
        levelSnapshot: nextLevel,
        xpResetEpoch: resetEpoch,
      };

      if (nextTotalXp > 0) nextEntry.totalXpSnapshot = nextTotalXp;
      else delete nextEntry.totalXpSnapshot;

      if (nextWeeklyXp > 0) nextEntry.weeklyXpSnapshot = nextWeeklyXp;
      else delete nextEntry.weeklyXpSnapshot;

      if (nextWeeklyBonus > 0) nextEntry.weeklyBonusXp = nextWeeklyBonus;
      else delete nextEntry.weeklyBonusXp;

      if (nextTotalBonus > 0) nextEntry.totalBonusXp = nextTotalBonus;
      else delete nextEntry.totalBonusXp;

      if (nextStreak > 0) nextEntry.streakSnapshot = nextStreak;
      else delete nextEntry.streakSnapshot;

      if (nextActiveDates.length > 0) {
        nextEntry.activeDates = nextActiveDates;
        nextEntry.lastActiveDate = nextActiveDates[nextActiveDates.length - 1];
      } else {
        delete nextEntry.activeDates;
        delete nextEntry.lastActiveDate;
      }

      if (item.cleanTheoryIds.length > 0) {
        nextEntry.awardedTheoryIds = item.cleanTheoryIds.slice(0, 150);
      } else {
        delete nextEntry.awardedTheoryIds;
      }

      if (item.cleanChapterIds.length > 0) {
        nextEntry.awardedChapterIds = item.cleanChapterIds.slice(0, 50);
      } else {
        delete nextEntry.awardedChapterIds;
      }

      if (item.cleanLabIds.length > 0) {
        nextEntry.awardedLabIds = item.cleanLabIds.slice(0, 150);
      } else {
        delete nextEntry.awardedLabIds;
      }

      if (item.cleanSolvedLabIds.length > 0) {
        nextEntry.solvedLabIds = item.cleanSolvedLabIds.slice(0, 100);
      } else {
        delete nextEntry.solvedLabIds;
      }

      if (typeof item.practiceXpTotal === 'number') {
        nextEntry.practiceXpTotal = Math.max(0, Math.round(item.practiceXpTotal));
      }
      if (item.practiceXpWeekKey) {
        nextEntry.practiceXpWeekKey = item.practiceXpWeekKey;
      }
      if (typeof item.practiceXpThisWeek === 'number') {
        nextEntry.practiceXpThisWeek = Math.max(0, Math.round(item.practiceXpThisWeek));
      }
      if (typeof item.claimedQuestXpTotal === 'number') {
        nextEntry.claimedQuestXpTotal = Math.max(0, Math.round(item.claimedQuestXpTotal));
      }
      if (item.claimedQuestWeekKey) {
        nextEntry.claimedQuestWeekKey = item.claimedQuestWeekKey;
      }
      if (typeof item.claimedQuestXpThisWeek === 'number') {
        nextEntry.claimedQuestXpThisWeek = Math.max(0, Math.round(item.claimedQuestXpThisWeek));
      }
      if (typeof item.videoXpTotal === 'number') {
        nextEntry.videoXpTotal = Math.max(0, Math.round(item.videoXpTotal));
      }
      if (item.videoXpWeekKey) {
        nextEntry.videoXpWeekKey = item.videoXpWeekKey;
      }
      if (typeof item.videoXpThisWeek === 'number') {
        nextEntry.videoXpThisWeek = Math.max(0, Math.round(item.videoXpThisWeek));
      }
      if (Array.isArray(item.awardedVideoIds) && item.awardedVideoIds.length > 0) {
        nextEntry.awardedVideoIds = item.awardedVideoIds.slice(0, 100);
      }
      if (Array.isArray(item.doubleXpSubmissionIds) && item.doubleXpSubmissionIds.length > 0) {
        nextEntry.doubleXpSubmissionIds = item.doubleXpSubmissionIds.slice(-100);
      }

      entries[idx] = nextEntry;
      updatedCount += 1;
    }

    await updateDoc(rosterRef, {
      studentEntries: entries,
      updatedAt: serverTimestamp(),
    });
    return { updatedCount, resetEpoch };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, rosterPath);
  }
}

function sanitizeSubmissionForStudentLookup(sub: Submission): Submission {
  return {
    ...sub,
    parentPhone: '',
  };
}

function isBetterSubmissionCandidate(
  incomingSub: Submission,
  existingSub: Submission
): boolean {
  const existingHasAi =
    existingSub.status === 'graded' ||
    Boolean(existingSub.aiAnalysis) ||
    Boolean(existingSub.teacherComment) ||
    (existingSub.answers || []).some((a) => Boolean(a.aiFeedback));
  const incomingHasAi =
    incomingSub.status === 'graded' ||
    Boolean(incomingSub.aiAnalysis) ||
    Boolean(incomingSub.teacherComment) ||
    (incomingSub.answers || []).some((a) => Boolean(a.aiFeedback));

  if (incomingHasAi && !existingHasAi) return true;
  if (!incomingHasAi && existingHasAi) return false;
  return toMillis(incomingSub.updatedAt) >= toMillis(existingSub.updatedAt);
}

export async function fetchSubmissionsForRosterStudent(params: {
  roster: ClassRoster;
  entry: ClassRosterEntry;
}): Promise<{
  submissions: Submission[];
  journalReviewsBySubId: Map<string, StudentReviewSummary>;
}> {
  const { roster, entry } = params;
  const cleanStuId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
  const normCode = normalizeStudentCode(entry.studentCode);
  const clsUid = `cls_${roster.joinCode}_${cleanStuId}`;
  const codeUid = normCode ? `code_${normCode}` : '';

  const candidateUids = Array.from(
    new Set([clsUid, codeUid, entry.linkedUid?.trim() || ''].filter(Boolean))
  );

  const merged = new Map<string, Submission>();

  // 1. Local cache for immediate same-device AI feedback
  const localSubs = loadLocalSubmissionsForStudent({
    studentCode: normCode || undefined,
    studentUid: clsUid,
    studentName: entry.fullName,
    className: roster.className,
  });
  localSubs.forEach((s) => {
    merged.set(s.id, sanitizeSubmissionForStudentLookup(s));
  });

  // 2. Cloud Firestore queries (if real teacher class)
  if (roster.teacherId && roster.teacherId !== 'sample_teacher') {
    const cloudMatches: Submission[] = [];
    await Promise.all(
      candidateUids.map(async (uid) => {
        try {
          const snap = await getDocs(
            query(
              collection(db, 'submissions'),
              where('teacherId', '==', roster.teacherId),
              where('studentUid', '==', uid)
            )
          );
          snap.docs.forEach((d) => cloudMatches.push(d.data() as Submission));
        } catch (err) {
          console.warn('Could not query student submissions by uid:', uid, err);
        }
      })
    );

    // Also check by exact studentName + className within this teacher
    try {
      const nameSnap = await getDocs(
        query(
          collection(db, 'submissions'),
          where('teacherId', '==', roster.teacherId),
          where('studentName', '==', entry.fullName)
        )
      );
      const targetClassKey = normalizeFullNameKey(roster.className);
      nameSnap.docs.forEach((d) => {
        const sub = d.data() as Submission;
        const sameClass = normalizeFullNameKey(sub.className) === targetClassKey;
        const sameJoin =
          sub.classJoinCode &&
          normalizeJoinCode(sub.classJoinCode) === normalizeJoinCode(roster.joinCode);
        const sameCode =
          normCode && sub.studentCode && normalizeStudentCode(sub.studentCode) === normCode;
        if (sameClass || sameJoin || sameCode) {
          cloudMatches.push(sub);
        }
      });
    } catch (err) {
      console.warn('Could not query student submissions by name:', err);
    }

    cloudMatches.forEach((rawSub) => {
      const cleanSub = sanitizeSubmissionForStudentLookup(rawSub);
      const prev = merged.get(cleanSub.id);
      if (!prev) {
        merged.set(cleanSub.id, cleanSub);
      } else if (isBetterSubmissionCandidate(cleanSub, prev)) {
        // Merge teacherComment / aiAnalysis from cloud if present
        merged.set(cleanSub.id, {
          ...cleanSub,
          teacherComment: cleanSub.teacherComment || prev.teacherComment || '',
          aiAnalysis: cleanSub.aiAnalysis || prev.aiAnalysis || '',
        });
      } else {
        merged.set(cleanSub.id, {
          ...prev,
          teacherComment: cleanSub.teacherComment || prev.teacherComment || '',
          aiAnalysis: cleanSub.aiAnalysis || prev.aiAnalysis || '',
        });
      }
    });
  }

  // 3. Collect overall AI review summaries from local journal & Firestore StudentJournal
  const journalReviewsBySubId = new Map<string, StudentReviewSummary>();
  const localJournal = loadLocalJournalEntriesForStudent({
    studentCode: normCode || undefined,
    studentUid: clsUid,
    studentName: entry.fullName,
    className: roster.className,
  });
  localJournal.forEach((j) => {
    if (j.aiReview) {
      journalReviewsBySubId.set(j.submissionId, j.aiReview);
    }
  });

  if (roster.teacherId && roster.teacherId !== 'sample_teacher') {
    const studentKeys = Array.from(
      new Set([
        resolveStudentKey({
          studentCode: normCode || undefined,
          studentUid: clsUid,
          studentName: entry.fullName,
          className: roster.className,
        }),
        clsUid,
        ...(codeUid ? [codeUid] : []),
      ])
    );
    await Promise.all(
      studentKeys.map(async (sKey) => {
        const journal = await fetchStudentJournalDoc(roster.teacherId, sKey);
        if (!journal) return;
        (journal.entries || []).forEach((e) => {
          if (e.aiReview && !journalReviewsBySubId.has(e.submissionId)) {
            journalReviewsBySubId.set(e.submissionId, e.aiReview);
          }
          // Backfill teacherComment if submission didn't have it yet
          const sub = merged.get(e.submissionId);
          if (sub && !sub.teacherComment && e.teacherComment) {
            merged.set(e.submissionId, { ...sub, teacherComment: e.teacherComment });
          }
        });
      })
    );
  }

  const sortedSubmissions = Array.from(merged.values()).sort(
    (a, b) => toMillis(b.submittedAt) - toMillis(a.submittedAt)
  );

  return {
    submissions: sortedSubmissions,
    journalReviewsBySubId,
  };
}

export interface ClassBreakthroughLeaderEntry {
  studentKey: string;
  studentName: string;
  studentCode?: string;
  attemptsCount: number;
  firstScore10: number;
  latestScore10: number;
  bestScore10: number;
  avgScore10: number;
  improvementDelta10: number;
  conqueredQuestions: number;
  breakthroughScore: number;
}

const classLeaderboardCache = new Map<
  string,
  { fetchedAt: number; entries: ClassBreakthroughLeaderEntry[] }
>();

export async function fetchClassBreakthroughLeaderboard(
  roster: ClassRoster,
  forceRefresh = false
): Promise<ClassBreakthroughLeaderEntry[]> {
  const joinCode = normalizeJoinCode(roster.joinCode);
  const cacheKey = `${roster.teacherId}_${joinCode || normalizeFullNameKey(roster.className)}`;
  const cached = classLeaderboardCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < 60_000) {
    return cached.entries;
  }

  const targetClassKey = normalizeFullNameKey(roster.className);
  const byId = new Map<string, Submission>();

  const acceptSubmission = (sub: Submission) => {
    if (!sub || !sub.id) return;
    const subJoin = sub.classJoinCode ? normalizeJoinCode(sub.classJoinCode) : '';
    const subClassKey = normalizeFullNameKey(sub.className);
    const sameJoin = Boolean(joinCode && subJoin && subJoin === joinCode);
    const sameClass = Boolean(targetClassKey && subClassKey === targetClassKey);
    if (!sameJoin && !sameClass) return;

    const clean = sanitizeSubmissionForStudentLookup(sub);
    const prev = byId.get(clean.id);
    if (!prev || toMillis(clean.updatedAt) >= toMillis(prev.updatedAt)) {
      byId.set(clean.id, clean);
    }
  };

  // Include same-device local submissions for immediate reflection
  loadLocalSubmissionsForClass({
    className: roster.className,
    classJoinCode: joinCode,
  }).forEach(acceptSubmission);

  if (roster.teacherId && roster.teacherId !== 'sample_teacher') {
    let loadedViaRangeQuery = false;
    try {
      const snap = await getDocs(
        query(
          collection(db, 'submissions'),
          where('teacherId', '==', roster.teacherId),
          where('studentName', '>=', ''),
          limit(250)
        )
      );
      snap.docs.forEach((d) => acceptSubmission(d.data() as Submission));
      loadedViaRangeQuery = true;
    } catch {
      // Fall back to equality queries per roster student (does not require composite index)
    }

    if (!loadedViaRangeQuery && Array.isArray(roster.studentEntries) && roster.studentEntries.length > 0) {
      const entries = roster.studentEntries.slice(0, 60);
      const chunkSize = 15;
      for (let i = 0; i < entries.length; i += chunkSize) {
        const chunk = entries.slice(i, i + chunkSize);
        await Promise.all(
          chunk.map(async (stu) => {
            try {
              const snap = await getDocs(
                query(
                  collection(db, 'submissions'),
                  where('teacherId', '==', roster.teacherId),
                  where('studentName', '==', stu.fullName)
                )
              );
              snap.docs.forEach((d) => acceptSubmission(d.data() as Submission));
            } catch {
              // Skip individual read error cleanly
            }
          })
        );
      }
    }
  }

  // Group submissions by student within the class
  const grouped = new Map<
    string,
    {
      studentKey: string;
      studentName: string;
      studentCode?: string;
      subs: Submission[];
    }
  >();

  byId.forEach((sub) => {
    const cleanName = (sub.studentName || '').trim();
    if (!cleanName || cleanName === 'Học sinh tự luyện') return;
    const normCode = normalizeStudentCode(sub.studentCode);
    const nameKey = normalizeStudentNameTokenKey(cleanName);
    const key = nameKey ? `name_${nameKey}` : normCode ? `code_${normCode}` : `sub_${sub.id}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.subs.push(sub);
      if (rankStudentCodePriority(normCode) > rankStudentCodePriority(existing.studentCode)) {
        existing.studentCode = normCode;
      }
    } else {
      grouped.set(key, {
        studentKey: key,
        studentName: cleanName,
        ...(normCode ? { studentCode: normCode } : {}),
        subs: [sub],
      });
    }
  });

  const leaderboard: ClassBreakthroughLeaderEntry[] = [];
  grouped.forEach((group) => {
    const chronological = [...group.subs].sort(
      (a, b) => toMillis(a.submittedAt) - toMillis(b.submittedAt)
    );
    const scores10 = chronological.map((s) => {
      const maxS = Number(s.maxScore || 0);
      const totS = Number(s.totalScore || 0);
      return maxS > 0 ? Number(((totS / maxS) * 10).toFixed(2)) : 0;
    });
    const firstScore10 = scores10[0] ?? 0;
    const latestScore10 = scores10[scores10.length - 1] ?? 0;
    const bestScore10 = scores10.length > 0 ? Math.max(...scores10) : 0;
    const avgScore10 =
      scores10.length > 0
        ? Number((scores10.reduce((sum, v) => sum + v, 0) / scores10.length).toFixed(2))
        : 0;
    const improvementDelta10 =
      scores10.length >= 2
        ? Number(Math.max(latestScore10 - firstScore10, bestScore10 - firstScore10).toFixed(2))
        : 0;

    const conqueredSet = new Set<string>();
    chronological.forEach((sub) => {
      (sub.answers || []).forEach((ans) => {
        if (ans.isCorrect || (ans.maxScore > 0 && ans.score >= ans.maxScore - 0.001)) {
          conqueredSet.add(`${sub.examId}_${ans.questionId}`);
        }
      });
    });

    const positiveClimb = Math.max(0, improvementDelta10);
    const breakthroughScore = Number(
      (
        positiveClimb * 12 +
        latestScore10 * 3.5 +
        bestScore10 * 2.5 +
        Math.min(chronological.length, 6) * 1.5
      ).toFixed(2)
    );

    leaderboard.push({
      studentKey: group.studentKey,
      studentName: group.studentName,
      studentCode: group.studentCode,
      attemptsCount: chronological.length,
      firstScore10,
      latestScore10,
      bestScore10,
      avgScore10,
      improvementDelta10,
      conqueredQuestions: conqueredSet.size,
      breakthroughScore,
    });
  });

  leaderboard.sort((a, b) => {
    if (b.breakthroughScore !== a.breakthroughScore) {
      return b.breakthroughScore - a.breakthroughScore;
    }
    if (b.bestScore10 !== a.bestScore10) {
      return b.bestScore10 - a.bestScore10;
    }
    return b.attemptsCount - a.attemptsCount;
  });

  classLeaderboardCache.set(cacheKey, {
    fetchedAt: Date.now(),
    entries: leaderboard,
  });

  return leaderboard;
}

export interface DuplicateMergePreview {
  duplicateNameGroups: number;
  redundantRecordCount: number;
  mismatchedSubmissionCount: number;
  missingStudentRecordCount: number;
  hasIssues: boolean;
  sampleDuplicateNames: string[];
}

export interface MergeDuplicatesResult {
  mergedGroups: number;
  removedDuplicateStudents: number;
  removedDuplicateRosterEntries: number;
  migratedSubmissions: number;
  createdMissingStudents: number;
}

function submissionNeedsCanonicalSync(
  sub: Submission,
  primary: {
    id: string;
    fullName: string;
    studentCode: string;
    linkedUid?: string;
  },
  classroom: Classroom
): boolean {
  const normJoin = normalizeJoinCode(classroom.joinCode);
  const targetCode = normalizeStudentCode(primary.studentCode);
  const curCode = normalizeStudentCode(sub.studentCode);
  const targetName = clampStr(primary.fullName, 120) || sub.studentName;
  const targetClassName = clampStr(classroom.name, 80) || sub.className;
  const cleanPrimaryId = primary.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'stu';
  const fallbackUid = targetCode
    ? `code_${targetCode}`
    : normJoin.length >= 3
      ? `cls_${normJoin}_${cleanPrimaryId}`
      : cleanPrimaryId;
  const targetStudentUid = (
    primary.linkedUid?.trim() ||
    (!sub.studentUid ||
    sub.studentUid.startsWith('cls_') ||
    sub.studentUid.startsWith('code_') ||
    sub.studentUid === 'guest'
      ? fallbackUid
      : sub.studentUid)
  )
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);

  if (curCode !== targetCode) return true;
  if (sub.studentName !== targetName) return true;
  if (sub.className !== targetClassName) return true;
  if (normJoin.length >= 3 && normalizeJoinCode(sub.classJoinCode) !== normJoin) return true;
  if (sub.studentUid !== targetStudentUid) return true;
  return false;
}

export function inspectClassDuplicates(params: {
  classroom: Classroom;
  roster?: ClassRoster | null;
  students: StudentRecord[];
  submissions: Submission[];
}): DuplicateMergePreview {
  const { classroom, roster, students, submissions } = params;

  type GroupAccumulator = {
    nameKey: string;
    studentDocs: StudentRecord[];
    rosterEntries: ClassRosterEntry[];
  };

  const groups = new Map<string, GroupAccumulator>();
  const ensureGroup = (key: string): GroupAccumulator => {
    let g = groups.get(key);
    if (!g) {
      g = { nameKey: key, studentDocs: [], rosterEntries: [] };
      groups.set(key, g);
    }
    return g;
  };

  students.forEach((stu, idx) => {
    const nameKey = normalizeStudentNameKey(stu.fullName);
    const codeKey = normalizeStudentCode(stu.studentCode);
    const key = nameKey ? `name:${nameKey}` : codeKey ? `code:${codeKey}` : `stu:${stu.id || idx}`;
    ensureGroup(key).studentDocs.push(stu);
  });

  (roster?.studentEntries || []).forEach((entry, idx) => {
    const nameKey = normalizeStudentNameKey(entry.fullName);
    const codeKey = normalizeStudentCode(entry.studentCode);
    const key = nameKey ? `name:${nameKey}` : codeKey ? `code:${codeKey}` : `ros:${entry.id || idx}`;
    ensureGroup(key).rosterEntries.push(entry);
  });

  let duplicateNameGroups = 0;
  let redundantRecordCount = 0;
  let missingStudentRecordCount = 0;
  const sampleDuplicateNames: string[] = [];

  const canonicalByGroup: Array<{
    primary: { id: string; fullName: string; studentCode: string; linkedUid?: string };
    codes: Set<string>;
    nameKeys: Set<string>;
  }> = [];

  groups.forEach((g) => {
    const extraStu = Math.max(0, g.studentDocs.length - 1);
    const extraRos = Math.max(0, g.rosterEntries.length - 1);
    if (extraStu > 0 || extraRos > 0) {
      duplicateNameGroups++;
      redundantRecordCount += Math.max(extraStu, extraRos);
      const displayLabel =
        g.studentDocs[0]?.fullName || g.rosterEntries[0]?.fullName || '';
      if (displayLabel && sampleDuplicateNames.length < 4) {
        sampleDuplicateNames.push(displayLabel);
      }
    }
    if (g.studentDocs.length === 0 && g.rosterEntries.length > 0) {
      missingStudentRecordCount++;
    }

    const sortedStu = [...g.studentDocs].sort((a, b) => {
      const rankDiff = rankStudentCodePriority(b.studentCode) - rankStudentCodePriority(a.studentCode);
      if (rankDiff !== 0) return rankDiff;
      return compareStudentsByCode(a, b);
    });
    const bestRos = pickCanonicalRosterEntry(g.rosterEntries);
    const primaryStu = sortedStu[0];
    const stuCode = normalizeStudentCode(primaryStu?.studentCode);
    const rosCode = normalizeStudentCode(bestRos?.studentCode);
    const primaryCode =
      rankStudentCodePriority(rosCode) > rankStudentCodePriority(stuCode)
        ? rosCode
        : stuCode || rosCode;

    const primaryName =
      clampStr(primaryStu?.fullName || bestRos?.fullName, 120) || 'Học sinh';
    const primaryId = primaryStu?.id || bestRos?.id || 'stu';
    const linkedUid =
      bestRos?.linkedUid?.trim() ||
      g.rosterEntries.map((r) => r.linkedUid?.trim() || '').find(Boolean);

    const codes = new Set<string>();
    const nameKeys = new Set<string>();
    g.studentDocs.forEach((s) => {
      const c = normalizeStudentCode(s.studentCode);
      const n = normalizeStudentNameKey(s.fullName);
      if (c) codes.add(c);
      if (n) nameKeys.add(n);
    });
    g.rosterEntries.forEach((r) => {
      const c = normalizeStudentCode(r.studentCode);
      const n = normalizeStudentNameKey(r.fullName);
      if (c) codes.add(c);
      if (n) nameKeys.add(n);
    });

    canonicalByGroup.push({
      primary: {
        id: primaryId,
        fullName: primaryName,
        studentCode: primaryCode,
        ...(linkedUid ? { linkedUid } : {}),
      },
      codes,
      nameKeys,
    });
  });

  // Check submissions in this class for unlinked / stale-code / blank-code submissions
  let mismatchedSubmissionCount = 0;
  const classSubs = submissions.filter((sub) => {
    const resolved = resolveClassForSubmission(sub, [classroom]);
    return (
      Boolean(resolved && resolved.id === classroom.id) ||
      normalizeClassLabel(sub.className) === normalizeClassLabel(classroom.name)
    );
  });

  for (const sub of classSubs) {
    const subNameKey = normalizeStudentNameKey(sub.studentName);
    const subCode = normalizeStudentCode(sub.studentCode);
    const matchedGroup = canonicalByGroup.find(
      (grp) =>
        (subNameKey && grp.nameKeys.has(subNameKey)) ||
        (subCode && grp.codes.has(subCode))
    );
    if (matchedGroup && submissionNeedsCanonicalSync(sub, matchedGroup.primary, classroom)) {
      mismatchedSubmissionCount++;
    }
  }

  return {
    duplicateNameGroups,
    redundantRecordCount,
    mismatchedSubmissionCount,
    missingStudentRecordCount,
    hasIssues:
      duplicateNameGroups > 0 ||
      redundantRecordCount > 0 ||
      mismatchedSubmissionCount > 0 ||
      missingStudentRecordCount > 0,
    sampleDuplicateNames,
  };
}

export async function mergeDuplicateStudentsInClass(params: {
  teacherId: string;
  classroom: Classroom;
  roster?: ClassRoster | null;
}): Promise<MergeDuplicatesResult> {
  const { teacherId, classroom, roster } = params;
  const classId = classroom.id;
  const normJoinCode = normalizeJoinCode(classroom.joinCode);

  const [stuSnap, freshRosterSnap, codesSnap, subsSnap, examsSnap] = await Promise.all([
    getDocs(query(collection(db, 'classes', classId, 'students'), where('teacherId', '==', teacherId))),
    normJoinCode.length >= 3
      ? getDoc(doc(db, 'classRosters', normJoinCode))
      : Promise.resolve(null),
    getDocs(query(collection(db, 'studentCodes'), where('teacherId', '==', teacherId))),
    getDocs(query(collection(db, 'submissions'), where('teacherId', '==', teacherId))),
    getDocs(query(collection(db, 'exams'), where('teacherId', '==', teacherId))),
  ]);

  const studentDocs = stuSnap.docs.map((d) => d.data() as StudentRecord);
  const freshRoster =
    freshRosterSnap && freshRosterSnap.exists()
      ? (freshRosterSnap.data() as ClassRoster)
      : roster || null;
  const rosterEntries = Array.isArray(freshRoster?.studentEntries)
    ? freshRoster!.studentEntries
    : [];
  const allTeacherSubs = subsSnap.docs.map((d) => d.data() as Submission);
  const allExams = examsSnap.docs.map((d) => hydrateExam(d.data() as Exam));

  const existingCodeDocs = new Set(codesSnap.docs.map((d) => d.id));
  const codeRefsByCode = new Map<string, DocumentReference>();
  codesSnap.docs.forEach((d) => {
    const data = d.data() as { studentCode?: string; classId?: string };
    if (data.classId === classId && data.studentCode) {
      codeRefsByCode.set(normalizeStudentCode(data.studentCode), d.ref);
    }
  });

  type MergeGroup = {
    key: string;
    studentDocs: StudentRecord[];
    rosterEntries: ClassRosterEntry[];
  };

  const groups = new Map<string, MergeGroup>();
  const ensureGroup = (key: string): MergeGroup => {
    let g = groups.get(key);
    if (!g) {
      g = { key, studentDocs: [], rosterEntries: [] };
      groups.set(key, g);
    }
    return g;
  };

  studentDocs.forEach((s, idx) => {
    const nameKey = normalizeStudentNameKey(s.fullName);
    const codeKey = normalizeStudentCode(s.studentCode);
    const key = nameKey ? `name:${nameKey}` : codeKey ? `code:${codeKey}` : `stu:${s.id || idx}`;
    ensureGroup(key).studentDocs.push(s);
  });

  rosterEntries.forEach((r, idx) => {
    const nameKey = normalizeStudentNameKey(r.fullName);
    const codeKey = normalizeStudentCode(r.studentCode);
    const key = nameKey ? `name:${nameKey}` : codeKey ? `code:${codeKey}` : `ros:${r.id || idx}`;
    ensureGroup(key).rosterEntries.push(r);
  });

  const writeOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  const deleteRefs: DocumentReference[] = [];
  const canonicalRosterEntries: ClassRosterEntry[] = [];
  const primaryRecordsForSubs: Array<{
    primary: { id: string; fullName: string; studentCode: string; linkedUid?: string };
    nameKeys: Set<string>;
    codes: Set<string>;
  }> = [];

  let mergedGroups = 0;
  let removedDuplicateStudents = 0;
  let createdMissingStudents = 0;
  const keptStudentCodes = new Set<string>();

  groups.forEach((g) => {
    const sortedStu = [...g.studentDocs].sort((a, b) => {
      const rankDiff = rankStudentCodePriority(b.studentCode) - rankStudentCodePriority(a.studentCode);
      if (rankDiff !== 0) return rankDiff;
      return compareStudentsByCode(a, b);
    });
    const bestRos = pickCanonicalRosterEntry(g.rosterEntries);

    const primaryStu = sortedStu[0];
    const stuCode = normalizeStudentCode(primaryStu?.studentCode);
    const rosCode = normalizeStudentCode(bestRos?.studentCode);
    const primaryCode =
      rankStudentCodePriority(rosCode) > rankStudentCodePriority(stuCode)
        ? rosCode
        : stuCode || rosCode;

    const primaryName =
      clampStr(primaryStu?.fullName || bestRos?.fullName, 120) || 'Học sinh';
    const primaryId = (primaryStu?.id || bestRos?.id || makeSafeId('stu'))
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 128);

    const mergedPhone =
      clampStr(
        sortedStu.map((s) => s.parentPhone).find((v) => Boolean(v && v.trim())) || '',
        30
      );
    const mergedParentName =
      clampStr(
        sortedStu.map((s) => s.parentName).find((v) => Boolean(v && v.trim())) || '',
        120
      );
    const mergedEmail =
      sortedStu.map((s) => normalizeStudentEmail(s.email)).find(Boolean) ||
      g.rosterEntries
        .map((r) => normalizeStudentEmail(r.email || r.linkedEmail))
        .find(Boolean) ||
      '';
    const mergedLinkedUid =
      g.rosterEntries.map((r) => r.linkedUid?.trim() || '').find(Boolean) || '';
    const pinHolder = g.rosterEntries.find((r) => Boolean(r.pinHash));
    const pinResetHolder = g.rosterEntries.find((r) => Boolean(r.pinResetRequestedAt));
    const activeDatesSet = new Set<string>();
    let resolvedWeeklyKey = '';
    let resolvedWeeklyBonusXp = 0;
    let resolvedTotalBonusXp = 0;
    g.rosterEntries.forEach((r) => {
      if (Array.isArray(r.activeDates)) {
        r.activeDates.forEach((d) => {
          if (typeof d === 'string' && d.trim()) activeDatesSet.add(d.trim());
        });
      }
      if (r.weeklyKey && (!resolvedWeeklyKey || r.weeklyKey > resolvedWeeklyKey)) {
        resolvedWeeklyKey = r.weeklyKey;
        resolvedWeeklyBonusXp = r.weeklyBonusXp ?? 0;
      } else if (r.weeklyKey && r.weeklyKey === resolvedWeeklyKey) {
        resolvedWeeklyBonusXp = Math.max(resolvedWeeklyBonusXp, r.weeklyBonusXp ?? 0);
      }
      if (typeof r.totalBonusXp === 'number') {
        resolvedTotalBonusXp = Math.max(resolvedTotalBonusXp, r.totalBonusXp);
      }
    });
    const mergedActiveDates = Array.from(activeDatesSet).sort().slice(-14);

    if (sortedStu.length > 1 || g.rosterEntries.length > 1) {
      mergedGroups++;
    }

    if (primaryStu) {
      const needsStuUpdate =
        primaryStu.fullName !== primaryName ||
        normalizeStudentCode(primaryStu.studentCode) !== primaryCode ||
        (primaryStu.parentPhone || '') !== mergedPhone ||
        (primaryStu.parentName || '') !== mergedParentName ||
        normalizeStudentEmail(primaryStu.email) !== mergedEmail;
      if (needsStuUpdate) {
        const stuRef = doc(db, 'classes', classId, 'students', primaryStu.id);
        writeOps.push((b) =>
          b.update(stuRef, {
            fullName: primaryName,
            studentCode: primaryCode,
            parentPhone: mergedPhone,
            parentName: mergedParentName,
            ...(mergedEmail ? { email: mergedEmail } : {}),
            updatedAt: serverTimestamp(),
          })
        );
      }

      // Delete duplicate StudentRecord docs
      for (let i = 1; i < sortedStu.length; i++) {
        deleteRefs.push(doc(db, 'classes', classId, 'students', sortedStu[i].id));
        removedDuplicateStudents++;
      }
    } else {
      // Primary existed only in classRosters -> materialize canonical StudentRecord doc
      const stuRef = doc(db, 'classes', classId, 'students', primaryId);
      writeOps.push((b) =>
        b.set(stuRef, {
          id: primaryId,
          classId,
          teacherId,
          fullName: primaryName,
          studentCode: primaryCode,
          parentPhone: mergedPhone,
          parentName: mergedParentName,
          ...(mergedEmail ? { email: mergedEmail } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      createdMissingStudents++;
    }

    // Track non-primary studentCodes in this group for cleanup
    const allGroupCodes = new Set<string>();
    const allGroupNames = new Set<string>();
    g.studentDocs.forEach((s) => {
      const c = normalizeStudentCode(s.studentCode);
      const n = normalizeStudentNameKey(s.fullName);
      if (c) allGroupCodes.add(c);
      if (n) allGroupNames.add(n);
    });
    g.rosterEntries.forEach((r) => {
      const c = normalizeStudentCode(r.studentCode);
      const n = normalizeStudentNameKey(r.fullName);
      if (c) allGroupCodes.add(c);
      if (n) allGroupNames.add(n);
    });

    if (primaryCode) {
      keptStudentCodes.add(primaryCode);
      const codeDocId = buildStudentCodeDocId(teacherId, primaryCode);
      const codeRef = doc(db, 'studentCodes', codeDocId);
      if (existingCodeDocs.has(codeDocId)) {
        writeOps.push((b) =>
          b.update(codeRef, {
            classId,
            className: clampStr(classroom.name, 100) || 'Lớp',
            studentName: primaryName,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        existingCodeDocs.add(codeDocId);
        writeOps.push((b) =>
          b.set(codeRef, {
            id: codeDocId,
            teacherId,
            classId,
            className: clampStr(classroom.name, 100) || 'Lớp',
            studentCode: primaryCode,
            studentName: primaryName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }

    allGroupCodes.forEach((c) => {
      if (c !== primaryCode && !keptStudentCodes.has(c)) {
        const ref = codeRefsByCode.get(c);
        if (ref) deleteRefs.push(ref);
      }
    });

    canonicalRosterEntries.push({
      id: primaryId,
      fullName: primaryName,
      studentCode: primaryCode,
      ...(mergedEmail ? { email: mergedEmail } : {}),
      ...(mergedLinkedUid ? { linkedUid: mergedLinkedUid } : {}),
      ...(pinHolder?.pinHash ? { pinHash: pinHolder.pinHash } : {}),
      ...(pinHolder?.pinUpdatedAt ? { pinUpdatedAt: pinHolder.pinUpdatedAt } : {}),
      ...(pinResetHolder?.pinResetRequestedAt
        ? { pinResetRequestedAt: pinResetHolder.pinResetRequestedAt }
        : {}),
      ...(mergedActiveDates.length > 0 ? { activeDates: mergedActiveDates } : {}),
      ...(resolvedWeeklyKey ? { weeklyKey: resolvedWeeklyKey } : {}),
      ...(resolvedWeeklyBonusXp > 0 ? { weeklyBonusXp: resolvedWeeklyBonusXp } : {}),
      ...(resolvedTotalBonusXp > 0 ? { totalBonusXp: resolvedTotalBonusXp } : {}),
      ...mergeRosterEntryGamificationFields(g.rosterEntries, resolvedWeeklyKey || undefined),
    });

    primaryRecordsForSubs.push({
      primary: {
        id: primaryId,
        fullName: primaryName,
        studentCode: primaryCode,
        ...(mergedLinkedUid ? { linkedUid: mergedLinkedUid } : {}),
      },
      nameKeys: allGroupNames,
      codes: allGroupCodes,
    });
  });

  // Ensure kept studentCodes aren't accidentally scheduled for deletion if shared across groups
  const safeDeleteRefs = deleteRefs.filter((ref) => {
    if (!ref.path.startsWith('studentCodes/')) return true;
    const codeSuffix = ref.id.startsWith(`${teacherId}_`)
      ? ref.id.slice(teacherId.length + 1)
      : '';
    return !keptStudentCodes.has(codeSuffix);
  });

  // Migrate submissions belonging to this class onto primary canonical student records
  let migratedSubmissions = 0;
  const updatedSubsForJournal: Submission[] = allTeacherSubs.map((sub) => {
    const resolved = resolveClassForSubmission(sub, [classroom]);
    const inClass =
      Boolean(resolved && resolved.id === classId) ||
      normalizeClassLabel(sub.className) === normalizeClassLabel(classroom.name);
    if (!inClass) return sub;

    const subNameKey = normalizeStudentNameKey(sub.studentName);
    const subCode = normalizeStudentCode(sub.studentCode);
    const matchedGroup = primaryRecordsForSubs.find(
      (grp) =>
        (subNameKey && grp.nameKeys.has(subNameKey)) ||
        (subCode && grp.codes.has(subCode))
    );
    if (!matchedGroup) return sub;

    const { primary } = matchedGroup;
    if (!submissionNeedsCanonicalSync(sub, primary, classroom)) {
      return sub;
    }

    const targetCode = normalizeStudentCode(primary.studentCode);
    const targetName = clampStr(primary.fullName, 120) || sub.studentName;
    const targetClassName = clampStr(classroom.name, 80) || sub.className;
    const cleanPrimaryId = primary.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'stu';
    const fallbackUid = targetCode
      ? `code_${targetCode}`
      : normJoinCode.length >= 3
        ? `cls_${normJoinCode}_${cleanPrimaryId}`
        : cleanPrimaryId;
    const targetStudentUid = (
      primary.linkedUid?.trim() ||
      (!sub.studentUid ||
      sub.studentUid.startsWith('cls_') ||
      sub.studentUid.startsWith('code_') ||
      sub.studentUid === 'guest'
        ? fallbackUid
        : sub.studentUid)
    )
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 128);

    const subRef = doc(db, 'submissions', sub.id);
    const updatePayload: Record<string, unknown> = {
      studentName: targetName,
      className: targetClassName,
      studentUid: targetStudentUid,
      updatedAt: serverTimestamp(),
    };
    if (normJoinCode.length >= 3) {
      updatePayload.classJoinCode = normJoinCode;
    }
    if (targetCode) {
      updatePayload.studentCode = targetCode;
    } else if (sub.studentCode) {
      updatePayload.studentCode = deleteField();
    }

    writeOps.push((b) => b.update(subRef, updatePayload));
    migratedSubmissions++;

    return {
      ...sub,
      studentName: targetName,
      className: targetClassName,
      studentUid: targetStudentUid,
      ...(normJoinCode.length >= 3 ? { classJoinCode: normJoinCode } : {}),
      studentCode: targetCode || undefined,
    };
  });

  // Update deduplicated classRosters and accurate studentCount
  const dedupedRosterEntries = deduplicateRosterEntriesByName(canonicalRosterEntries);
  const removedDuplicateRosterEntries = Math.max(
    0,
    rosterEntries.length - dedupedRosterEntries.length
  );

  writeOps.push((b) =>
    b.update(doc(db, 'classes', classId), {
      studentCount: dedupedRosterEntries.length,
      updatedAt: serverTimestamp(),
    })
  );

  if (normJoinCode.length >= 3) {
    const rosterRef = doc(db, 'classRosters', normJoinCode);
    if (freshRosterSnap && freshRosterSnap.exists()) {
      writeOps.push((b) =>
        b.update(rosterRef, {
          className: clampStr(classroom.name, 100) || 'Lớp',
          subject: clampStr(classroom.subject, 80) || 'Vật lí',
          studentEntries: dedupedRosterEntries,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      writeOps.push((b) =>
        b.set(rosterRef, {
          id: normJoinCode,
          teacherId,
          classId,
          className: clampStr(classroom.name, 100) || 'Lớp',
          subject: clampStr(classroom.subject, 80) || 'Vật lí',
          joinCode: normJoinCode,
          studentEntries: dedupedRosterEntries,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
  }

  try {
    for (let i = 0; i < writeOps.length; i += 350) {
      const batch = writeBatch(db);
      writeOps.slice(i, i + 350).forEach((applyOp) => applyOp(batch));
      await batch.commit();
    }

    await commitDeletesInChunks(safeDeleteRefs);

    if (migratedSubmissions > 0) {
      await syncStudentJournalsForTeacher(teacherId, updatedSubsForJournal, allExams, {
        force: true,
      });
    }

    // Clear leaderboard cache for this class
    classLeaderboardCache.clear();

    return {
      mergedGroups,
      removedDuplicateStudents,
      removedDuplicateRosterEntries,
      migratedSubmissions,
      createdMissingStudents,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/mergeDuplicates`);
  }
}

export interface MergeSingleStudentParams {
  teacherId: string;
  classroom: Classroom;
  source: {
    studentId?: string;
    fullName: string;
    studentCode?: string;
    submissionIds?: string[];
  };
  target: {
    studentId?: string;
    fullName: string;
    studentCode?: string;
  };
}

export interface MergeSingleStudentResult {
  migratedSubmissions: number;
  removedSourceStudentDoc: boolean;
  removedSourceRosterEntry: boolean;
  transferredBonusXp: number;
}

/**
 * Merges a single misaligned student record (or unlinked submitter) into an existing
 * canonical student in the same class, migrating submissions, XP bonus, active dates,
 * and email/PIN/Google binding, then deleting the redundant source record/entry.
 */
export async function mergeStudentIntoExisting(
  params: MergeSingleStudentParams
): Promise<MergeSingleStudentResult> {
  const { teacherId, classroom, source, target } = params;
  const classId = classroom.id;
  const normJoinCode = normalizeJoinCode(classroom.joinCode);

  const [stuSnap, freshRosterSnap, codesSnap, subsSnap, examsSnap] = await Promise.all([
    getDocs(
      query(collection(db, 'classes', classId, 'students'), where('teacherId', '==', teacherId))
    ),
    normJoinCode.length >= 3
      ? getDoc(doc(db, 'classRosters', normJoinCode))
      : Promise.resolve(null),
    getDocs(query(collection(db, 'studentCodes'), where('teacherId', '==', teacherId))),
    getDocs(query(collection(db, 'submissions'), where('teacherId', '==', teacherId))),
    getDocs(query(collection(db, 'exams'), where('teacherId', '==', teacherId))),
  ]);

  const studentDocs = stuSnap.docs.map((d) => d.data() as StudentRecord);
  const freshRoster =
    freshRosterSnap && freshRosterSnap.exists()
      ? (freshRosterSnap.data() as ClassRoster)
      : null;
  const rosterEntries = Array.isArray(freshRoster?.studentEntries)
    ? [...freshRoster!.studentEntries]
    : [];
  const allTeacherSubs = subsSnap.docs.map((d) => d.data() as Submission);
  const allExams = examsSnap.docs.map((d) => hydrateExam(d.data() as Exam));

  const targetCodeReq = normalizeStudentCode(target.studentCode);
  const targetStrictName = normalizeFullNameKey(target.fullName);
  const targetTokenName = normalizeStudentNameTokenKey(target.fullName);

  const sourceCodeReq = normalizeStudentCode(source.studentCode);
  const sourceStrictName = normalizeFullNameKey(source.fullName);
  const sourceTokenName = normalizeStudentNameTokenKey(source.fullName);
  const sourceRealId =
    source.studentId &&
    !source.studentId.startsWith('extra_') &&
    !source.studentId.startsWith('roster_')
      ? source.studentId
      : '';
  const targetRealId =
    target.studentId &&
    !target.studentId.startsWith('extra_') &&
    !target.studentId.startsWith('roster_')
      ? target.studentId
      : '';

  // 1. Find target doc and target roster entry
  const targetStuDoc =
    (targetRealId ? studentDocs.find((s) => s.id === targetRealId) : undefined) ||
    (targetCodeReq
      ? studentDocs.find((s) => normalizeStudentCode(s.studentCode) === targetCodeReq)
      : undefined) ||
    (targetStrictName
      ? studentDocs.find((s) => normalizeFullNameKey(s.fullName) === targetStrictName)
      : undefined) ||
    (targetTokenName
      ? studentDocs.find(
          (s) =>
            normalizeStudentNameTokenKey(s.fullName) === targetTokenName &&
            s.id !== sourceRealId
        )
      : undefined) ||
    null;

  const targetRosterEntry =
    (target.studentId
      ? rosterEntries.find((e) => e.id === target.studentId)
      : undefined) ||
    (targetCodeReq
      ? rosterEntries.find((e) => normalizeStudentCode(e.studentCode) === targetCodeReq)
      : undefined) ||
    (targetStrictName
      ? rosterEntries.find((e) => normalizeFullNameKey(e.fullName) === targetStrictName)
      : undefined) ||
    (targetTokenName
      ? rosterEntries.find(
          (e) =>
            normalizeStudentNameTokenKey(e.fullName) === targetTokenName &&
            e.id !== source.studentId
        )
      : undefined) ||
    null;

  const canonicalId = (targetStuDoc?.id || targetRosterEntry?.id || target.studentId || makeSafeId('stu'))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  const canonicalName =
    clampStr(targetRosterEntry?.fullName || targetStuDoc?.fullName || target.fullName, 120) ||
    'Học sinh';
  const canonicalCode = normalizeStudentCode(
    targetRosterEntry?.studentCode || targetStuDoc?.studentCode || target.studentCode
  );

  // 2. Identify source studentDocs & source rosterEntries (strictly excluding target)
  const sourceStuDocs = studentDocs.filter((s) => {
    if (targetStuDoc && s.id === targetStuDoc.id) return false;
    if (sourceRealId && s.id === sourceRealId) return true;
    if (sourceStrictName && normalizeFullNameKey(s.fullName) === sourceStrictName) {
      return normalizeFullNameKey(s.fullName) !== targetStrictName;
    }
    if (
      sourceCodeReq &&
      sourceCodeReq !== canonicalCode &&
      normalizeStudentCode(s.studentCode) === sourceCodeReq
    ) {
      return true;
    }
    return false;
  });

  const sourceRosterEntries = rosterEntries.filter((e) => {
    if (targetRosterEntry && e.id === targetRosterEntry.id) return false;
    if (source.studentId && e.id === source.studentId) return true;
    if (sourceStrictName && normalizeFullNameKey(e.fullName) === sourceStrictName) {
      return normalizeFullNameKey(e.fullName) !== targetStrictName;
    }
    if (
      sourceCodeReq &&
      sourceCodeReq !== canonicalCode &&
      normalizeStudentCode(e.studentCode) === sourceCodeReq
    ) {
      return true;
    }
    return false;
  });

  const sourceRosterIds = new Set(sourceRosterEntries.map((e) => e.id));

  // 3. Merge metadata & XP onto target
  const mergedPhone = clampStr(
    targetStuDoc?.parentPhone ||
      sourceStuDocs.map((s) => s.parentPhone).find((v) => Boolean(v && v.trim())) ||
      '',
    30
  );
  const mergedParentName = clampStr(
    targetStuDoc?.parentName ||
      sourceStuDocs.map((s) => s.parentName).find((v) => Boolean(v && v.trim())) ||
      '',
    120
  );
  const mergedEmail =
    normalizeStudentEmail(
      targetRosterEntry?.email || targetRosterEntry?.linkedEmail || targetStuDoc?.email
    ) ||
    sourceRosterEntries
      .map((r) => normalizeStudentEmail(r.email || r.linkedEmail))
      .find(Boolean) ||
    sourceStuDocs.map((s) => normalizeStudentEmail(s.email)).find(Boolean) ||
    '';
  const mergedLinkedUid =
    targetRosterEntry?.linkedUid?.trim() ||
    sourceRosterEntries.map((r) => r.linkedUid?.trim() || '').find(Boolean) ||
    '';
  const pinHolder = targetRosterEntry?.pinHash
    ? targetRosterEntry
    : sourceRosterEntries.find((r) => Boolean(r.pinHash));
  const pinResetHolder = targetRosterEntry?.pinResetRequestedAt
    ? targetRosterEntry
    : sourceRosterEntries.find((r) => Boolean(r.pinResetRequestedAt));

  const activeDatesSet = new Set<string>(
    Array.isArray(targetRosterEntry?.activeDates) ? targetRosterEntry!.activeDates! : []
  );
  let resolvedWeeklyKey = targetRosterEntry?.weeklyKey || '';
  let resolvedWeeklyBonusXp = Math.max(0, Number(targetRosterEntry?.weeklyBonusXp || 0));
  let resolvedTotalBonusXp = Math.max(0, Number(targetRosterEntry?.totalBonusXp || 0));
  let transferredBonusXp = 0;

  sourceRosterEntries.forEach((r) => {
    if (Array.isArray(r.activeDates)) {
      r.activeDates.forEach((d) => {
        if (typeof d === 'string' && d.trim()) activeDatesSet.add(d.trim());
      });
    }
    const srcWeekly = Math.max(0, Number(r.weeklyBonusXp || 0));
    if (r.weeklyKey && (!resolvedWeeklyKey || r.weeklyKey > resolvedWeeklyKey)) {
      resolvedWeeklyKey = r.weeklyKey;
      resolvedWeeklyBonusXp = resolvedWeeklyBonusXp + srcWeekly;
      transferredBonusXp += srcWeekly;
    } else if (r.weeklyKey && r.weeklyKey === resolvedWeeklyKey && srcWeekly > 0) {
      resolvedWeeklyBonusXp += srcWeekly;
      transferredBonusXp += srcWeekly;
    }
    const srcTotal = Math.max(0, Number(r.totalBonusXp || 0));
    if (srcTotal > 0) {
      resolvedTotalBonusXp += srcTotal;
      if (!r.weeklyKey || r.weeklyKey !== resolvedWeeklyKey) {
        transferredBonusXp += srcTotal;
      }
    }
  });
  const mergedActiveDates = Array.from(activeDatesSet).sort().slice(-14);

  const writeOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  const deleteRefs: DocumentReference[] = [];

  // 4. Update or create target StudentRecord, delete source StudentRecord docs
  if (targetStuDoc) {
    const stuRef = doc(db, 'classes', classId, 'students', targetStuDoc.id);
    writeOps.push((b) =>
      b.update(stuRef, {
        fullName: canonicalName,
        studentCode: canonicalCode,
        parentPhone: mergedPhone,
        parentName: mergedParentName,
        ...(mergedEmail ? { email: mergedEmail } : {}),
        updatedAt: serverTimestamp(),
      })
    );
  } else {
    const stuRef = doc(db, 'classes', classId, 'students', canonicalId);
    writeOps.push((b) =>
      b.set(stuRef, {
        id: canonicalId,
        classId,
        teacherId,
        fullName: canonicalName,
        studentCode: canonicalCode,
        parentPhone: mergedPhone,
        parentName: mergedParentName,
        ...(mergedEmail ? { email: mergedEmail } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  }

  sourceStuDocs.forEach((s) => {
    deleteRefs.push(doc(db, 'classes', classId, 'students', s.id));
  });

  // 5. Update studentCodes index
  const existingCodeDocIds = new Set(codesSnap.docs.map((d) => d.id));
  if (canonicalCode) {
    const targetCodeDocId = buildStudentCodeDocId(teacherId, canonicalCode);
    const targetCodeRef = doc(db, 'studentCodes', targetCodeDocId);
    if (existingCodeDocIds.has(targetCodeDocId)) {
      writeOps.push((b) =>
        b.update(targetCodeRef, {
          classId,
          className: clampStr(classroom.name, 100) || 'Lớp',
          studentName: canonicalName,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      writeOps.push((b) =>
        b.set(targetCodeRef, {
          id: targetCodeDocId,
          teacherId,
          classId,
          className: clampStr(classroom.name, 100) || 'Lớp',
          studentCode: canonicalCode,
          studentName: canonicalName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
  }

  const obsoleteCodes = new Set<string>();
  if (sourceCodeReq && sourceCodeReq !== canonicalCode) obsoleteCodes.add(sourceCodeReq);
  sourceStuDocs.forEach((s) => {
    const c = normalizeStudentCode(s.studentCode);
    if (c && c !== canonicalCode) obsoleteCodes.add(c);
  });
  sourceRosterEntries.forEach((r) => {
    const c = normalizeStudentCode(r.studentCode);
    if (c && c !== canonicalCode) obsoleteCodes.add(c);
  });
  codesSnap.docs.forEach((d) => {
    const data = d.data() as { studentCode?: string; classId?: string };
    if (data.classId === classId && data.studentCode) {
      const c = normalizeStudentCode(data.studentCode);
      if (obsoleteCodes.has(c)) {
        deleteRefs.push(d.ref);
      }
    }
  });

  // 6. Rebuild classRosters studentEntries (remove source entries, upsert merged target entry)
  const gamificationMergeSource = [
    ...(targetRosterEntry ? [targetRosterEntry] : []),
    ...sourceRosterEntries,
  ];
  const mergedTargetEntry: ClassRosterEntry = {
    id: targetRosterEntry?.id || canonicalId,
    fullName: canonicalName,
    studentCode: canonicalCode,
    ...(mergedEmail ? { email: mergedEmail } : {}),
    ...(mergedLinkedUid ? { linkedUid: mergedLinkedUid } : {}),
    ...(pinHolder?.pinHash ? { pinHash: pinHolder.pinHash } : {}),
    ...(pinHolder?.pinUpdatedAt ? { pinUpdatedAt: pinHolder.pinUpdatedAt } : {}),
    ...(pinResetHolder?.pinResetRequestedAt
      ? { pinResetRequestedAt: pinResetHolder.pinResetRequestedAt }
      : {}),
    ...(mergedActiveDates.length > 0 ? { activeDates: mergedActiveDates } : {}),
    ...(resolvedWeeklyKey ? { weeklyKey: resolvedWeeklyKey } : {}),
    ...(resolvedWeeklyBonusXp > 0 ? { weeklyBonusXp: resolvedWeeklyBonusXp } : {}),
    ...(resolvedTotalBonusXp > 0 ? { totalBonusXp: resolvedTotalBonusXp } : {}),
    ...mergeRosterEntryGamificationFields(gamificationMergeSource, resolvedWeeklyKey || undefined),
  };

  let replacedTargetInRoster = false;
  const nextEntriesRaw: ClassRosterEntry[] = [];
  for (const entry of rosterEntries) {
    if (sourceRosterIds.has(entry.id)) continue;
    if (targetRosterEntry && entry.id === targetRosterEntry.id) {
      nextEntriesRaw.push(mergedTargetEntry);
      replacedTargetInRoster = true;
    } else {
      nextEntriesRaw.push(entry);
    }
  }
  if (!replacedTargetInRoster) {
    nextEntriesRaw.push(mergedTargetEntry);
  }
  const nextRosterEntries = nextEntriesRaw.sort(compareStudentsByCode).slice(0, 200);

  if (normJoinCode.length >= 3) {
    const rosterRef = doc(db, 'classRosters', normJoinCode);
    if (freshRosterSnap && freshRosterSnap.exists()) {
      writeOps.push((b) =>
        b.update(rosterRef, {
          className: clampStr(classroom.name, 100) || 'Lớp',
          subject: clampStr(classroom.subject, 80) || 'Vật lí',
          studentEntries: nextRosterEntries,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      writeOps.push((b) =>
        b.set(rosterRef, {
          id: normJoinCode,
          teacherId,
          classId,
          className: clampStr(classroom.name, 100) || 'Lớp',
          subject: clampStr(classroom.subject, 80) || 'Vật lí',
          joinCode: normJoinCode,
          studentEntries: nextRosterEntries,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
  }

  // Update accurate studentCount on classes/{classId}
  const remainingStuCount = Math.max(
    studentDocs.filter((s) => !sourceStuDocs.some((src) => src.id === s.id)).length +
      (targetStuDoc ? 0 : 1),
    nextRosterEntries.length
  );
  writeOps.push((b) =>
    b.update(doc(db, 'classes', classId), {
      studentCount: remainingStuCount,
      updatedAt: serverTimestamp(),
    })
  );

  // 7. Migrate all matching submissions belonging to source onto canonical target
  const explicitSubIds = new Set(source.submissionIds || []);
  const primaryForSync = {
    id: canonicalId,
    fullName: canonicalName,
    studentCode: canonicalCode,
    ...(mergedLinkedUid ? { linkedUid: mergedLinkedUid } : {}),
  };

  let migratedSubmissions = 0;
  const updatedSubsForJournal: Submission[] = allTeacherSubs.map((sub) => {
    const resolved = resolveClassForSubmission(sub, [classroom]);
    const inClass =
      Boolean(resolved && resolved.id === classId) ||
      normalizeClassLabel(sub.className) === normalizeClassLabel(classroom.name);
    if (!inClass) return sub;

    const subStrictName = normalizeFullNameKey(sub.studentName);
    const subTokenName = normalizeStudentNameTokenKey(sub.studentName);
    const subCode = normalizeStudentCode(sub.studentCode);

    const matchesSource =
      explicitSubIds.has(sub.id) ||
      (sourceStrictName && subStrictName === sourceStrictName) ||
      (sourceCodeReq && sourceCodeReq !== canonicalCode && subCode === sourceCodeReq) ||
      (sourceTokenName &&
        subTokenName === sourceTokenName &&
        subStrictName !== targetStrictName);

    if (!matchesSource) return sub;
    if (!submissionNeedsCanonicalSync(sub, primaryForSync, classroom)) {
      return sub;
    }

    const targetClassName = clampStr(classroom.name, 80) || sub.className;
    const cleanPrimaryId = canonicalId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'stu';
    const fallbackUid = canonicalCode
      ? `code_${canonicalCode}`
      : normJoinCode.length >= 3
        ? `cls_${normJoinCode}_${cleanPrimaryId}`
        : cleanPrimaryId;
    const targetStudentUid = (
      mergedLinkedUid ||
      (!sub.studentUid ||
      sub.studentUid.startsWith('cls_') ||
      sub.studentUid.startsWith('code_') ||
      sub.studentUid === 'guest'
        ? fallbackUid
        : sub.studentUid)
    )
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 128);

    const subRef = doc(db, 'submissions', sub.id);
    const updatePayload: Record<string, unknown> = {
      studentName: canonicalName,
      className: targetClassName,
      studentUid: targetStudentUid,
      updatedAt: serverTimestamp(),
    };
    if (normJoinCode.length >= 3) {
      updatePayload.classJoinCode = normJoinCode;
    }
    if (canonicalCode) {
      updatePayload.studentCode = canonicalCode;
    } else if (sub.studentCode) {
      updatePayload.studentCode = deleteField();
    }

    writeOps.push((b) => b.update(subRef, updatePayload));
    migratedSubmissions++;

    return {
      ...sub,
      studentName: canonicalName,
      className: targetClassName,
      studentUid: targetStudentUid,
      ...(normJoinCode.length >= 3 ? { classJoinCode: normJoinCode } : {}),
      studentCode: canonicalCode || undefined,
    };
  });

  try {
    for (let i = 0; i < writeOps.length; i += 350) {
      const batch = writeBatch(db);
      writeOps.slice(i, i + 350).forEach((applyOp) => applyOp(batch));
      await batch.commit();
    }

    await commitDeletesInChunks(deleteRefs);

    if (migratedSubmissions > 0 || sourceRosterEntries.length > 0) {
      await syncStudentJournalsForTeacher(teacherId, updatedSubsForJournal, allExams, {
        force: true,
      });
    }

    classLeaderboardCache.clear();

    return {
      migratedSubmissions,
      removedSourceStudentDoc: sourceStuDocs.length > 0,
      removedSourceRosterEntry: sourceRosterEntries.length > 0,
      transferredBonusXp,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/mergeStudent`);
  }
}

function normalizeAppThemeSelection(val: unknown): AppThemeSelection {
  if (
    val === 'auto' ||
    val === 'default' ||
    val === 'christmas' ||
    val === 'tet' ||
    val === 'exam'
  ) {
    return val;
  }
  return 'auto';
}

function toTimestampMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (val instanceof Date) return val.getTime();
  return 0;
}

export function subscribeTeacherAppTheme(
  teacherId: string,
  onTheme: (settings: AppThemeSettings | null) => void
): () => void {
  if (!teacherId) {
    onTheme(null);
    return () => {};
  }
  const ref = doc(db, 'appThemes', teacherId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onTheme(null);
        return;
      }
      const data = snap.data() as Partial<AppThemeSettings>;
      onTheme({
        id: data.id || snap.id,
        teacherId: data.teacherId || teacherId,
        themeSelection: normalizeAppThemeSelection(data.themeSelection),
        particlesEnabled: data.particlesEnabled !== false,
        examTargetDate: typeof data.examTargetDate === 'string' ? data.examTargetDate : '',
        examLabel: typeof data.examLabel === 'string' ? data.examLabel : '',
        isPublic: data.isPublic !== false,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      });
    },
    (err) => {
      console.warn('subscribeTeacherAppTheme warning:', err);
      onTheme(null);
    }
  );
}

export function subscribePublicAppThemeFallback(
  onTheme: (settings: AppThemeSettings | null) => void
): () => void {
  const q = query(collection(db, 'appThemes'), where('isPublic', '==', true), limit(10));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onTheme(null);
        return;
      }
      const docs = snap.docs.map((d) => {
        const data = d.data() as Partial<AppThemeSettings>;
        return {
          id: data.id || d.id,
          teacherId: data.teacherId || d.id,
          themeSelection: normalizeAppThemeSelection(data.themeSelection),
          particlesEnabled: data.particlesEnabled !== false,
          examTargetDate: typeof data.examTargetDate === 'string' ? data.examTargetDate : '',
          examLabel: typeof data.examLabel === 'string' ? data.examLabel : '',
          isPublic: data.isPublic !== false,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        } as AppThemeSettings;
      });
      docs.sort((a, b) => toTimestampMillis(b.updatedAt) - toTimestampMillis(a.updatedAt));
      onTheme(docs[0] || null);
    },
    (err) => {
      console.warn('subscribePublicAppThemeFallback warning:', err);
      onTheme(null);
    }
  );
}

export async function saveTeacherAppTheme(params: {
  teacherId: string;
  themeSelection: AppThemeSelection;
  particlesEnabled: boolean;
  examTargetDate?: string;
  examLabel?: string;
}): Promise<AppThemeSettings> {
  const cleanTeacherId = clampStr(params.teacherId, 128);
  const path = `appThemes/${cleanTeacherId}`;
  const ref = doc(db, 'appThemes', cleanTeacherId);
  const cleanExamDate =
    params.examTargetDate && /^\d{4}-\d{2}-\d{2}$/.test(params.examTargetDate.trim())
      ? params.examTargetDate.trim()
      : '';
  const cleanExamLabel = clampStr(params.examLabel, 80);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        themeSelection: params.themeSelection,
        particlesEnabled: Boolean(params.particlesEnabled),
        examTargetDate: cleanExamDate,
        examLabel: cleanExamLabel,
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanTeacherId,
        teacherId: cleanTeacherId,
        themeSelection: params.themeSelection,
        particlesEnabled: Boolean(params.particlesEnabled),
        examTargetDate: cleanExamDate,
        examLabel: cleanExamLabel,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: cleanTeacherId,
      teacherId: cleanTeacherId,
      themeSelection: params.themeSelection,
      particlesEnabled: Boolean(params.particlesEnabled),
      examTargetDate: cleanExamDate,
      examLabel: cleanExamLabel,
      isPublic: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}





