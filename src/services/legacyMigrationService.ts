import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import legacyAppletConfig from '../../firebase-applet-config.json';
import { db } from '../firebase';
import type {
  ClassRoster,
  Classroom,
  Exam,
  ParentMessage,
  ReferenceMaterial,
  StudentJournal,
  StudentRecord,
  Submission,
  UserProfile,
} from '../types';
import {
  fitSubmissionAnswersToBudget,
  normalizeExamCode,
  normalizeJoinCode,
  normalizeStudentCode,
  sanitizeExamQuestions,
} from './firestoreService';
import { sanitizeReferenceItem } from './referenceBankService';

const LEGACY_APP_NAME = 'legacy_migration_source';
const LEGACY_PROJECT_ID = 'gen-lang-client-0217845610';
const LEGACY_DATABASE_ID = 'ai-studio-d8caac75-85a6-4f3d-a4ba-61536d119d05';

export interface LegacyMigrationResult {
  legacyEmail: string;
  counts: {
    users: number;
    classes: number;
    students: number;
    classRosters: number;
    exams: number;
    referenceMaterials: number;
    submissions: number;
    studentJournals: number;
    parentMessages: number;
  };
  warnings: string[];
}

function getOrCreateLegacyApp(): FirebaseApp {
  const existing = getApps().find((a) => a.name === LEGACY_APP_NAME);
  if (existing) return existing;
  return initializeApp(
    {
      apiKey: legacyAppletConfig.apiKey,
      authDomain: legacyAppletConfig.authDomain,
      projectId: LEGACY_PROJECT_ID,
      storageBucket: legacyAppletConfig.storageBucket,
      messagingSenderId: legacyAppletConfig.messagingSenderId,
      appId: legacyAppletConfig.appId,
    },
    LEGACY_APP_NAME
  );
}

function clampStr(val: unknown, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

async function readCollectionWithFallback<T>(
  legacyDb: Firestore,
  collectionName: string,
  legacyUid: string,
  extraQueries: Array<() => ReturnType<typeof query>> = []
): Promise<Array<{ id: string; data: T }>> {
  const collected = new Map<string, T>();

  // 1. Try unfiltered list first in case rules allow full read
  try {
    const fullSnap = await getDocs(collection(legacyDb, collectionName));
    fullSnap.docs.forEach((d) => collected.set(d.id, d.data() as T));
    if (collected.size > 0) {
      return Array.from(collected.entries()).map(([id, data]) => ({ id, data }));
    }
  } catch {
    // Expected when security rules require teacherId filter
  }

  // 2. Try teacherId-scoped query (required by hardened Firestore rules)
  try {
    const ownedSnap = await getDocs(
      query(collection(legacyDb, collectionName), where('teacherId', '==', legacyUid))
    );
    ownedSnap.docs.forEach((d) => collected.set(d.id, d.data() as T));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Quota') || msg.includes('quota')) {
      throw err;
    }
  }

  // 3. Optional extra queries (e.g., isPublished == true, isActiveForAi == true)
  for (const makeQuery of extraQueries) {
    try {
      const snap = await getDocs(makeQuery());
      snap.docs.forEach((d) => {
        if (!collected.has(d.id)) {
          collected.set(d.id, d.data() as T);
        }
      });
    } catch {
      // Ignore optional query misses
    }
  }

  return Array.from(collected.entries()).map(([id, data]) => ({ id, data }));
}

export async function migrateLegacyProjectToDefault(params: {
  targetTeacherId: string;
  targetTeacherEmail?: string;
  onProgress?: (message: string) => void;
}): Promise<LegacyMigrationResult> {
  const { targetTeacherId, targetTeacherEmail, onProgress } = params;
  if (!targetTeacherId) {
    throw new Error('Bạn cần đăng nhập tài khoản Giáo viên trên dự án diem10-ly trước.');
  }

  onProgress?.('Đang khởi tạo kết nối tới dự án cũ (gen-lang-client-0217845610)...');
  const legacyApp = getOrCreateLegacyApp();
  const legacyAuth = getAuth(legacyApp);
  const legacyDb = getFirestore(legacyApp, LEGACY_DATABASE_ID);

  let legacyUser = legacyAuth.currentUser;
  if (!legacyUser) {
    onProgress?.('Vui lòng chọn đúng tài khoản Google đã lưu dữ liệu ở bản cũ...');
    const provider = new GoogleAuthProvider();
    const customParams: Record<string, string> = { prompt: 'select_account' };
    if (targetTeacherEmail?.trim()) {
      customParams.login_hint = targetTeacherEmail.trim();
    }
    provider.setCustomParameters(customParams);
    const cred = await signInWithPopup(legacyAuth, provider);
    legacyUser = cred.user;
  }

  const legacyUid = legacyUser.uid;
  const legacyEmail = legacyUser.email || targetTeacherEmail || '';
  const warnings: string[] = [];

  // 1. Read all requested collections from legacy database
  onProgress?.('Đang đọc tài liệu từ users, classes, classRosters, exams...');

  let legacyProfile: UserProfile | null = null;
  try {
    const userSnap = await getDoc(doc(legacyDb, 'users', legacyUid));
    if (userSnap.exists()) {
      legacyProfile = userSnap.data() as UserProfile;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('quota')) {
      throw new Error(
        'Dự án cũ (ai-studio-d8caac75-85a6-4f3d-a4ba-61536d119d05) đang hết lượt đọc miễn phí trong ngày (Quota limit exceeded). Hãy thử lại sau khi quota đặt lại hoặc nâng cấp DB cũ.'
      );
    }
    warnings.push(`Không đọc được hồ sơ users cũ: ${msg}`);
  }

  const [
    legacyClasses,
    legacyRosters,
    legacyExams,
    legacyRefs,
    legacySubs,
    legacyJournals,
    legacyMsgs,
  ] = await Promise.all([
    readCollectionWithFallback<Classroom>(legacyDb, 'classes', legacyUid),
    readCollectionWithFallback<ClassRoster>(legacyDb, 'classRosters', legacyUid),
    readCollectionWithFallback<Exam>(legacyDb, 'exams', legacyUid, [
      () => query(collection(legacyDb, 'exams'), where('isPublished', '==', true)),
    ]),
    readCollectionWithFallback<ReferenceMaterial>(legacyDb, 'referenceMaterials', legacyUid, [
      () => query(collection(legacyDb, 'referenceMaterials'), where('isActiveForAi', '==', true)),
    ]),
    readCollectionWithFallback<Submission>(legacyDb, 'submissions', legacyUid),
    readCollectionWithFallback<StudentJournal>(legacyDb, 'studentJournals', legacyUid),
    readCollectionWithFallback<ParentMessage>(legacyDb, 'parentMessages', legacyUid),
  ]);

  // Also read subcollection students for each legacy class
  onProgress?.(`Đang đọc danh sách học sinh của ${legacyClasses.length} lớp học cũ...`);
  const studentsByClassId = new Map<string, Array<{ id: string; data: StudentRecord }>>();
  for (const clsItem of legacyClasses) {
    try {
      const stuSnap = await getDocs(
        query(
          collection(legacyDb, 'classes', clsItem.id, 'students'),
          where('teacherId', '==', legacyUid)
        )
      );
      studentsByClassId.set(
        clsItem.id,
        stuSnap.docs.map((d) => ({ id: d.id, data: d.data() as StudentRecord }))
      );
    } catch {
      try {
        const stuSnapAll = await getDocs(collection(legacyDb, 'classes', clsItem.id, 'students'));
        studentsByClassId.set(
          clsItem.id,
          stuSnapAll.docs.map((d) => ({ id: d.id, data: d.data() as StudentRecord }))
        );
      } catch {
        studentsByClassId.set(clsItem.id, []);
      }
    }
  }

  // Filter classRosters owned by this teacher (if unfiltered list returned others)
  const ownedRosters = legacyRosters.filter(
    (r) => !r.data.teacherId || r.data.teacherId === legacyUid
  );
  const ownedExams = legacyExams.filter(
    (e) => !e.data.teacherId || e.data.teacherId === legacyUid
  );
  const ownedRefs = legacyRefs.filter(
    (m) => !m.data.teacherId || m.data.teacherId === legacyUid
  );

  // Check existing docs in target (default) diem10-ly DB
  onProgress?.('Đang kiểm tra dữ liệu hiện có trên dự án diem10-ly...');
  const [
    targetClassesSnap,
    targetExamsSnap,
    targetSubsSnap,
    targetRefsSnap,
    targetJournalsSnap,
    targetMsgsSnap,
    targetCodesSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, 'classes'), where('teacherId', '==', targetTeacherId))),
    getDocs(query(collection(db, 'exams'), where('teacherId', '==', targetTeacherId))),
    getDocs(query(collection(db, 'submissions'), where('teacherId', '==', targetTeacherId))),
    getDocs(query(collection(db, 'referenceMaterials'), where('teacherId', '==', targetTeacherId))),
    getDocs(query(collection(db, 'studentJournals'), where('teacherId', '==', targetTeacherId))),
    getDocs(query(collection(db, 'parentMessages'), where('teacherId', '==', targetTeacherId))),
    getDocs(query(collection(db, 'studentCodes'), where('teacherId', '==', targetTeacherId))),
  ]);

  const existingClassIds = new Set(targetClassesSnap.docs.map((d) => d.id));
  const existingExamIds = new Set(targetExamsSnap.docs.map((d) => d.id));
  const existingSubIds = new Set(targetSubsSnap.docs.map((d) => d.id));
  const existingRefIds = new Set(targetRefsSnap.docs.map((d) => d.id));
  const existingJournalIds = new Set(targetJournalsSnap.docs.map((d) => d.id));
  const existingMsgIds = new Set(targetMsgsSnap.docs.map((d) => d.id));
  const existingCodeIds = new Set(targetCodesSnap.docs.map((d) => d.id));

  const counts = {
    users: 0,
    classes: 0,
    students: 0,
    classRosters: 0,
    exams: 0,
    referenceMaterials: 0,
    submissions: 0,
    studentJournals: 0,
    parentMessages: 0,
  };

  // 2. Write users profile (preserve displayName/role on current diem10-ly UID)
  if (legacyProfile) {
    try {
      const targetUserRef = doc(db, 'users', targetTeacherId);
      const targetUserSnap = await getDoc(targetUserRef);
      if (targetUserSnap.exists()) {
        await updateDoc(targetUserRef, {
          displayName: clampStr(legacyProfile.displayName, 120) || 'Giáo viên',
          role: 'teacher',
          seeded: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(targetUserRef, {
          uid: targetTeacherId,
          email: clampStr(legacyProfile.email || legacyEmail || 'giaovien@diem10.edu.vn', 200),
          displayName: clampStr(legacyProfile.displayName, 120) || 'Giáo viên',
          role: 'teacher',
          seeded: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      counts.users++;
    } catch (err) {
      warnings.push(
        `Không thể ghi hồ sơ users: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  // 3. Write classes FIRST (keeping exact Document IDs)
  onProgress?.(`Đang chuyển ${legacyClasses.length} lớp học sang diem10-ly...`);
  for (const { id: docId, data: cls } of legacyClasses) {
    try {
      const joinCode = normalizeJoinCode(cls.joinCode) || `CLS_${docId.slice(0, 6).toUpperCase()}`;
      const clsRef = doc(db, 'classes', docId);
      if (existingClassIds.has(docId)) {
        await updateDoc(clsRef, {
          name: clampStr(cls.name, 100) || 'Lớp',
          subject: clampStr(cls.subject, 80) || 'Vật lí',
          grade: clampStr(cls.grade, 30),
          academicYear: clampStr(cls.academicYear, 30) || '2025–2026',
          joinCode,
          studentCount: Math.min(1000, Math.max(0, Math.round(Number(cls.studentCount || 0)))),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(clsRef, {
          id: docId,
          teacherId: targetTeacherId,
          name: clampStr(cls.name, 100) || 'Lớp',
          subject: clampStr(cls.subject, 80) || 'Vật lí',
          grade: clampStr(cls.grade, 30),
          academicYear: clampStr(cls.academicYear, 30) || '2025–2026',
          joinCode,
          studentCount: Math.min(1000, Math.max(0, Math.round(Number(cls.studentCount || 0)))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingClassIds.add(docId);
      }
      counts.classes++;
    } catch (err) {
      warnings.push(
        `Lỗi ghi lớp ${cls.name || docId}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  // 4. Write students subcollections & studentCodes
  onProgress?.('Đang chuyển danh sách học sinh của từng lớp...');
  for (const { id: classId, data: cls } of legacyClasses) {
    const stuList = studentsByClassId.get(classId) || [];
    if (stuList.length === 0) continue;

    let existingStuIds = new Set<string>();
    try {
      const snap = await getDocs(
        query(collection(db, 'classes', classId, 'students'), where('teacherId', '==', targetTeacherId))
      );
      existingStuIds = new Set(snap.docs.map((d) => d.id));
    } catch {
      // Empty fallback
    }

    let batch = writeBatch(db);
    let ops = 0;

    for (const { id: stuId, data: stu } of stuList) {
      const stuRef = doc(db, 'classes', classId, 'students', stuId);
      const normCode = normalizeStudentCode(stu.studentCode);
      const fullName = clampStr(stu.fullName, 120) || 'Học sinh';
      const studentCode = normCode || clampStr(stu.studentCode, 40);
      const parentPhone = clampStr(stu.parentPhone, 30);
      const parentName = clampStr(stu.parentName, 120);

      if (existingStuIds.has(stuId)) {
        batch.update(stuRef, {
          fullName,
          studentCode,
          parentPhone,
          parentName,
          updatedAt: serverTimestamp(),
        });
      } else {
        existingStuIds.add(stuId);
        batch.set(stuRef, {
          id: stuId,
          classId,
          teacherId: targetTeacherId,
          fullName,
          studentCode,
          parentPhone,
          parentName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      ops++;
      counts.students++;

      if (normCode) {
        const codeDocId = `${targetTeacherId}_${normCode}`;
        const codeRef = doc(db, 'studentCodes', codeDocId);
        if (existingCodeIds.has(codeDocId)) {
          batch.update(codeRef, {
            classId,
            className: clampStr(cls.name, 100) || 'Lớp',
            studentName: fullName,
            updatedAt: serverTimestamp(),
          });
        } else {
          existingCodeIds.add(codeDocId);
          batch.set(codeRef, {
            id: codeDocId,
            teacherId: targetTeacherId,
            classId,
            className: clampStr(cls.name, 100) || 'Lớp',
            studentCode: normCode,
            studentName: fullName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        ops++;
      }

      if (ops >= 340) {
        await batch.commit();
        batch = writeBatch(db);
        ops = 0;
      }
    }

    if (ops > 0) {
      await batch.commit();
    }
  }

  // 5. Write classRosters (keeping exact Document ID)
  onProgress?.(`Đang chuyển ${ownedRosters.length} bảng mã lớp (classRosters)...`);
  for (const { id: docId, data: roster } of ownedRosters) {
    try {
      const rosterRef = doc(db, 'classRosters', docId);
      const existingSnap = await getDoc(rosterRef);
      const entries = Array.isArray(roster.studentEntries)
        ? roster.studentEntries.slice(0, 200)
        : [];
      if (existingSnap.exists()) {
        await updateDoc(rosterRef, {
          className: clampStr(roster.className, 100) || 'Lớp',
          subject: clampStr(roster.subject, 80) || 'Vật lí',
          studentEntries: entries,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(rosterRef, {
          id: docId,
          teacherId: targetTeacherId,
          classId: clampStr(roster.classId, 128),
          className: clampStr(roster.className, 100) || 'Lớp',
          subject: clampStr(roster.subject, 80) || 'Vật lí',
          joinCode: normalizeJoinCode(roster.joinCode || docId),
          studentEntries: entries,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      counts.classRosters++;
    } catch (err) {
      warnings.push(
        `Lỗi ghi classRoster ${docId}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  // 6. Write exams (keeping exact Document ID)
  onProgress?.(`Đang chuyển ${ownedExams.length} đề thi sang diem10-ly...`);
  for (const { id: docId, data: ex } of ownedExams) {
    try {
      const questions = sanitizeExamQuestions(Array.isArray(ex.questions) ? ex.questions : []);
      if (questions.length === 0) continue;
      const examRef = doc(db, 'exams', docId);
      const payloadCommon = {
        title: clampStr(ex.title, 200) || 'Đề kiểm tra',
        subject: clampStr(ex.subject, 80) || 'Vật lí',
        examCode: normalizeExamCode(ex.examCode) || `D10_${docId.slice(0, 6).toUpperCase()}`,
        durationMinutes: Math.min(Math.max(Math.round(Number(ex.durationMinutes || 45)), 1), 300),
        isPublished: Boolean(ex.isPublished),
        questionCount: questions.length,
        questions,
        assignedClassIds: Array.isArray(ex.assignedClassIds)
          ? ex.assignedClassIds.slice(0, 100)
          : [],
        assignedClassNames: Array.isArray(ex.assignedClassNames)
          ? ex.assignedClassNames.slice(0, 100)
          : [],
      };
      if (existingExamIds.has(docId)) {
        await updateDoc(examRef, {
          ...payloadCommon,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(examRef, {
          id: docId,
          teacherId: targetTeacherId,
          ...payloadCommon,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingExamIds.add(docId);
      }
      counts.exams++;
    } catch (err) {
      warnings.push(
        `Lỗi ghi đề ${ex.title || docId}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  // 7. Write submissions (keeping exact Document ID)
  onProgress?.(`Đang chuyển ${legacySubs.length} bài đã nộp sang diem10-ly...`);
  for (const { id: docId, data: sub } of legacySubs) {
    try {
      const subRef = doc(db, 'submissions', docId);
      const fittedAnswers = await fitSubmissionAnswersToBudget(
        Array.isArray(sub.answers) ? sub.answers : []
      );
      const totalScore = Number(Math.min(100, Math.max(0, Number(sub.totalScore || 0))).toFixed(2));
      const maxScore = Number(Math.min(100, Math.max(0.1, Number(sub.maxScore || 10))).toFixed(2));
      const status = sub.status === 'pending_essay' ? 'pending_essay' : 'graded';
      const teacherComment = clampStr(sub.teacherComment, 2000);
      const aiAnalysis = clampStr(sub.aiAnalysis, 4000);
      const parentPhone = clampStr(sub.parentPhone, 30);

      if (existingSubIds.has(docId)) {
        await updateDoc(subRef, {
          totalScore,
          maxScore,
          teacherComment,
          aiAnalysis,
          status,
          answers: fittedAnswers,
          parentPhone,
          updatedAt: serverTimestamp(),
        });
      } else {
        const normStuCode = normalizeStudentCode(sub.studentCode);
        const normJoinCode = normalizeJoinCode(sub.classJoinCode);
        await setDoc(subRef, {
          id: docId,
          examId: clampStr(sub.examId, 128),
          examTitle: clampStr(sub.examTitle, 200) || 'Đề kiểm tra',
          teacherId: targetTeacherId,
          studentUid: targetTeacherId,
          ...(normStuCode ? { studentCode: normStuCode } : {}),
          ...(normJoinCode.length >= 3 ? { classJoinCode: normJoinCode } : {}),
          studentName: clampStr(sub.studentName, 120) || 'Học sinh',
          className: clampStr(sub.className, 80),
          durationSeconds: Math.min(36000, Math.max(0, Math.round(Number(sub.durationSeconds || 0)))),
          violationCount: Math.min(500, Math.max(0, Math.round(Number(sub.violationCount || 0)))),
          status,
          totalScore,
          maxScore,
          teacherComment,
          aiAnalysis,
          parentPhone,
          answers: fittedAnswers,
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingSubIds.add(docId);
      }
      counts.submissions++;
    } catch (err) {
      warnings.push(
        `Lỗi ghi bài nộp ${sub.studentName || docId}: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  }

  // 8. Write referenceMaterials (keeping exact Document ID)
  onProgress?.(`Đang chuyển ${ownedRefs.length} học liệu chuẩn AI...`);
  for (const { id: docId, data: mat } of ownedRefs) {
    try {
      const cleanItems = (Array.isArray(mat.items) ? mat.items : [])
        .slice(0, 80)
        .map((it, idx) => sanitizeReferenceItem(it, idx));
      const matRef = doc(db, 'referenceMaterials', docId);
      const common = {
        title: clampStr(mat.title, 200) || 'Tài liệu chuẩn AI',
        subject: clampStr(mat.subject, 80) || 'Vật lí',
        topic: clampStr(mat.topic, 160),
        grade: clampStr(mat.grade, 40) || 'THPT',
        sourceFileName: clampStr(mat.sourceFileName, 200),
        knowledgeSummary: clampStr(mat.knowledgeSummary, 8000),
        items: cleanItems,
        itemCount: cleanItems.length,
        isActiveForAi: Boolean(mat.isActiveForAi),
      };
      if (existingRefIds.has(docId)) {
        await updateDoc(matRef, {
          ...common,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(matRef, {
          id: docId,
          teacherId: targetTeacherId,
          ...common,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingRefIds.add(docId);
      }
      counts.referenceMaterials++;
    } catch (err) {
      warnings.push(
        `Lỗi ghi referenceMaterial ${mat.title || docId}: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  }

  // 9. Write studentJournals (keeping exact Document ID)
  onProgress?.(`Đang chuyển ${legacyJournals.length} nhật ký học sinh (studentJournals)...`);
  for (const { id: docId, data: j } of legacyJournals) {
    try {
      const jRef = doc(db, 'studentJournals', docId);
      const entries = (Array.isArray(j.entries) ? j.entries : []).slice(0, 60).map((e) => ({
        ...e,
        teacherId: targetTeacherId,
      }));
      const normCode = normalizeStudentCode(j.studentCode);
      if (existingJournalIds.has(docId)) {
        await updateDoc(jRef, {
          studentName: clampStr(j.studentName, 120) || 'Học sinh',
          className: clampStr(j.className, 80),
          ...(normCode ? { studentCode: normCode } : {}),
          entries,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(jRef, {
          id: docId,
          teacherId: targetTeacherId,
          studentKey: clampStr(j.studentKey, 128) || docId,
          studentName: clampStr(j.studentName, 120) || 'Học sinh',
          className: clampStr(j.className, 80),
          ...(normCode ? { studentCode: normCode } : {}),
          entries,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingJournalIds.add(docId);
      }
      counts.studentJournals++;
    } catch (err) {
      warnings.push(
        `Lỗi ghi studentJournal ${docId}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  // 10. Bonus: preserve parentMessages if any
  for (const { id: docId, data: msg } of legacyMsgs) {
    try {
      const msgRef = doc(db, 'parentMessages', docId);
      const content = clampStr(msg.content, 2000);
      if (!content) continue;
      if (existingMsgIds.has(docId)) {
        await updateDoc(msgRef, {
          parentPhone: clampStr(msg.parentPhone, 30),
          content,
          status: msg.status === 'sent' ? 'sent' : 'draft',
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(msgRef, {
          id: docId,
          teacherId: targetTeacherId,
          submissionId: clampStr(msg.submissionId, 128),
          studentName: clampStr(msg.studentName, 120) || 'Học sinh',
          className: clampStr(msg.className, 80),
          examTitle: clampStr(msg.examTitle, 200) || 'Đề kiểm tra',
          parentPhone: clampStr(msg.parentPhone, 30),
          content,
          status: msg.status === 'sent' ? 'sent' : 'draft',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingMsgIds.add(docId);
      }
      counts.parentMessages++;
    } catch {
      // Optional bonus collection
    }
  }

  // Ensure default app reference stays intact
  void getApp();

  return {
    legacyEmail,
    counts,
    warnings,
  };
}
