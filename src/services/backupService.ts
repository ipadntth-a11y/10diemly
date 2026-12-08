import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  ClassRoster,
  Classroom,
  Exam,
  ExamQuestion,
  ParentMessage,
  ReferenceMaterial,
  ReferenceQuestionItem,
  StudentAnswer,
  StudentRecord,
  Submission,
} from '../types';
import {
  fitSubmissionAnswersToBudget,
  normalizeExamCode,
  normalizeJoinCode,
  normalizeStudentCode,
  sanitizeExamQuestions,
} from './firestoreService';
import { sanitizeReferenceItem } from './referenceBankService';
import {
  mergeRosterEntriesPreservingLinks,
  normalizeStudentEmail,
} from '../utils/googleStudentMatch';
import { compareStudentsByCode } from '../utils/formatters';
import { syncStudentJournalsForTeacher } from './studentJournalService';

export interface BackupStudentItem {
  id: string;
  fullName: string;
  studentCode: string;
  parentPhone: string;
  parentName: string;
  email?: string;
}

export interface BackupClassItem {
  id: string;
  name: string;
  subject: string;
  grade: string;
  academicYear: string;
  joinCode: string;
  students: BackupStudentItem[];
}

export interface BackupExamItem {
  id: string;
  title: string;
  subject: string;
  examCode: string;
  durationMinutes: number;
  isPublished: boolean;
  questions: ExamQuestion[];
  assignedClassIds?: string[];
  assignedClassNames?: string[];
}

export interface BackupSubmissionItem {
  id: string;
  examId: string;
  examTitle: string;
  studentCode?: string;
  classJoinCode?: string;
  studentName: string;
  className: string;
  durationSeconds: number;
  violationCount: number;
  status: 'graded' | 'pending_essay';
  totalScore: number;
  maxScore: number;
  teacherComment: string;
  aiAnalysis: string;
  parentPhone: string;
  answers: StudentAnswer[];
}

export interface BackupReferenceItem {
  id: string;
  title: string;
  subject: string;
  topic: string;
  grade: string;
  sourceFileName: string;
  knowledgeSummary: string;
  items: ReferenceQuestionItem[];
  isActiveForAi: boolean;
}

export interface BackupParentMessageItem {
  id: string;
  submissionId: string;
  studentName: string;
  className: string;
  examTitle: string;
  parentPhone: string;
  content: string;
  status: 'draft' | 'sent';
}

export interface TeacherBackupFile {
  schemaVersion: 1;
  app: '10diemly';
  exportedAt: string;
  sourceTeacherId: string;
  sourceTeacherEmail?: string;
  classes: BackupClassItem[];
  exams: BackupExamItem[];
  submissions?: BackupSubmissionItem[];
  referenceMaterials?: BackupReferenceItem[];
  parentMessages?: BackupParentMessageItem[];
}

export interface BackupSummary {
  exportedAt?: string;
  sourceTeacherEmail?: string;
  classCount: number;
  studentCount: number;
  examCount: number;
  submissionCount: number;
  referenceCount: number;
  messageCount: number;
}

export interface ImportBackupOptions {
  includeClasses?: boolean;
  includeExams?: boolean;
  includeSubmissions?: boolean;
  includeReferences?: boolean;
  includeMessages?: boolean;
  onProgress?: (label: string) => void;
}

export interface ImportBackupResult {
  classesCount: number;
  studentsCount: number;
  examsCount: number;
  submissionsCount: number;
  referencesCount: number;
  messagesCount: number;
  skippedCount: number;
  warnings: string[];
}

function clampStr(val: string | undefined | null, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function sanitizeSafeId(raw: string | undefined | null, prefix: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  if (cleaned.length >= 1) return cleaned;
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.slice(0, 128);
}

function makeFreshId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function isPermissionDeniedError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes('permission-denied') || msg.includes('missing or insufficient permissions');
}

function normalizeCleanJoinCode(raw: string | undefined | null, fallbackPrefix = 'CLS'): string {
  const norm = normalizeJoinCode(raw);
  if (norm.length >= 3 && /^[A-Z0-9_-]{3,20}$/.test(norm)) {
    return norm;
  }
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');
  const cleanPrefix = normalizeJoinCode(fallbackPrefix).slice(0, 12) || 'CLS';
  return `${cleanPrefix}_${suffix}`.slice(0, 20);
}

function normalizeCleanExamCode(raw: string | undefined | null): string {
  const norm = normalizeExamCode(raw);
  if (norm.length >= 3 && /^[A-Z0-9_-]{3,30}$/.test(norm)) {
    return norm;
  }
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, 'X');
  return `D10_${suffix}`.slice(0, 30);
}

export async function exportTeacherBackupJson(params: {
  teacherId: string;
  teacherEmail?: string;
  classes: Classroom[];
  exams: Exam[];
  submissions: Submission[];
  referenceMaterials: ReferenceMaterial[];
  parentMessages: ParentMessage[];
}): Promise<BackupSummary> {
  const { teacherId, teacherEmail, classes, exams, submissions, referenceMaterials, parentMessages } =
    params;

  const exportedClasses: BackupClassItem[] = await Promise.all(
    classes.map(async (cls) => {
      let students: BackupStudentItem[] = [];
      try {
        const stuSnap = await getDocs(
          query(collection(db, 'classes', cls.id, 'students'), where('teacherId', '==', teacherId))
        );
        students = stuSnap.docs.map((d) => {
          const s = d.data() as StudentRecord;
          return {
            id: s.id,
            fullName: s.fullName || 'Học sinh',
            studentCode: s.studentCode || '',
            parentPhone: s.parentPhone || '',
            parentName: s.parentName || '',
            ...(s.email ? { email: s.email } : {}),
          };
        });
      } catch {
        // Fallback to public classRosters if subcollection read hits temporary issues
        const code = normalizeJoinCode(cls.joinCode);
        if (code.length >= 3) {
          try {
            const rosterSnap = await getDoc(doc(db, 'classRosters', code));
            if (rosterSnap.exists()) {
              const roster = rosterSnap.data() as ClassRoster;
              students = (roster.studentEntries || []).map((e) => ({
                id: e.id,
                fullName: e.fullName || 'Học sinh',
                studentCode: e.studentCode || '',
                parentPhone: '',
                parentName: '',
                ...(e.email || e.linkedEmail ? { email: e.email || e.linkedEmail } : {}),
              }));
            }
          } catch {
            // Keep empty list if unavailable
          }
        }
      }

      students.sort(compareStudentsByCode);

      return {
        id: cls.id,
        name: cls.name,
        subject: cls.subject,
        grade: cls.grade || '',
        academicYear: cls.academicYear || '2025–2026',
        joinCode: cls.joinCode,
        students,
      };
    })
  );

  const exportedExams: BackupExamItem[] = exams.map((ex) => ({
    id: ex.id,
    title: ex.title,
    subject: ex.subject,
    examCode: ex.examCode,
    durationMinutes: Number(ex.durationMinutes || 45),
    isPublished: Boolean(ex.isPublished),
    questions: ex.questions || [],
    ...(Array.isArray(ex.assignedClassIds) ? { assignedClassIds: ex.assignedClassIds } : {}),
    ...(Array.isArray(ex.assignedClassNames)
      ? { assignedClassNames: ex.assignedClassNames }
      : {}),
  }));

  const exportedSubmissions: BackupSubmissionItem[] = submissions.map((sub) => ({
    id: sub.id,
    examId: sub.examId,
    examTitle: sub.examTitle,
    ...(sub.studentCode ? { studentCode: sub.studentCode } : {}),
    ...(sub.classJoinCode ? { classJoinCode: sub.classJoinCode } : {}),
    studentName: sub.studentName,
    className: sub.className || '',
    durationSeconds: Math.max(0, Math.round(Number(sub.durationSeconds || 0))),
    violationCount: Math.max(0, Math.round(Number(sub.violationCount || 0))),
    status: sub.status === 'pending_essay' ? 'pending_essay' : 'graded',
    totalScore: Number(Number(sub.totalScore || 0).toFixed(2)),
    maxScore: Number(Number(sub.maxScore || 10).toFixed(2)),
    teacherComment: sub.teacherComment || '',
    aiAnalysis: sub.aiAnalysis || '',
    parentPhone: sub.parentPhone || '',
    answers: sub.answers || [],
  }));

  const exportedRefs: BackupReferenceItem[] = referenceMaterials.map((mat) => ({
    id: mat.id,
    title: mat.title,
    subject: mat.subject,
    topic: mat.topic || '',
    grade: mat.grade || '',
    sourceFileName: mat.sourceFileName || '',
    knowledgeSummary: mat.knowledgeSummary || '',
    items: mat.items || [],
    isActiveForAi: Boolean(mat.isActiveForAi),
  }));

  const exportedMessages: BackupParentMessageItem[] = parentMessages.map((msg) => ({
    id: msg.id,
    submissionId: msg.submissionId || '',
    studentName: msg.studentName,
    className: msg.className || '',
    examTitle: msg.examTitle || '',
    parentPhone: msg.parentPhone || '',
    content: msg.content,
    status: msg.status === 'sent' ? 'sent' : 'draft',
  }));

  const backup: TeacherBackupFile = {
    schemaVersion: 1,
    app: '10diemly',
    exportedAt: new Date().toISOString(),
    sourceTeacherId: teacherId,
    ...(teacherEmail ? { sourceTeacherEmail: teacherEmail } : {}),
    classes: exportedClasses,
    exams: exportedExams,
    submissions: exportedSubmissions,
    referenceMaterials: exportedRefs,
    parentMessages: exportedMessages,
  };

  const jsonString = JSON.stringify(backup, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-') +
    '_' +
    [String(now.getHours()).padStart(2, '0'), String(now.getMinutes()).padStart(2, '0')].join('');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `10diemly-backup-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  const studentCount = exportedClasses.reduce((sum, c) => sum + c.students.length, 0);
  return {
    exportedAt: backup.exportedAt,
    sourceTeacherEmail: teacherEmail,
    classCount: exportedClasses.length,
    studentCount,
    examCount: exportedExams.length,
    submissionCount: exportedSubmissions.length,
    referenceCount: exportedRefs.length,
    messageCount: exportedMessages.length,
  };
}

export async function parseBackupJsonFile(
  file: File
): Promise<{ payload: TeacherBackupFile; summary: BackupSummary }> {
  const text = await file.text();
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('File không đúng định dạng JSON hợp lệ.');
  }

  if (!raw || typeof raw !== 'object') {
    throw new Error('Nội dung file sao lưu không hợp lệ.');
  }

  const obj = raw as Record<string, unknown>;
  const classes = Array.isArray(obj.classes) ? (obj.classes as BackupClassItem[]) : [];
  const exams = Array.isArray(obj.exams) ? (obj.exams as BackupExamItem[]) : [];
  const submissions = Array.isArray(obj.submissions)
    ? (obj.submissions as BackupSubmissionItem[])
    : [];
  const referenceMaterials = Array.isArray(obj.referenceMaterials)
    ? (obj.referenceMaterials as BackupReferenceItem[])
    : [];
  const parentMessages = Array.isArray(obj.parentMessages)
    ? (obj.parentMessages as BackupParentMessageItem[])
    : [];

  if (
    classes.length === 0 &&
    exams.length === 0 &&
    submissions.length === 0 &&
    referenceMaterials.length === 0 &&
    parentMessages.length === 0
  ) {
    throw new Error('File sao lưu không chứa lớp học, đề thi hoặc dữ liệu nào để khôi phục.');
  }

  const payload: TeacherBackupFile = {
    schemaVersion: 1,
    app: '10diemly',
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    sourceTeacherId: typeof obj.sourceTeacherId === 'string' ? obj.sourceTeacherId : '',
    sourceTeacherEmail:
      typeof obj.sourceTeacherEmail === 'string' ? obj.sourceTeacherEmail : undefined,
    classes,
    exams,
    submissions,
    referenceMaterials,
    parentMessages,
  };

  const studentCount = classes.reduce(
    (sum, c) => sum + (Array.isArray(c.students) ? c.students.length : 0),
    0
  );

  return {
    payload,
    summary: {
      exportedAt: payload.exportedAt,
      sourceTeacherEmail: payload.sourceTeacherEmail,
      classCount: classes.length,
      studentCount,
      examCount: exams.length,
      submissionCount: submissions.length,
      referenceCount: referenceMaterials.length,
      messageCount: parentMessages.length,
    },
  };
}

export async function importTeacherBackupJson(
  teacherId: string,
  payload: TeacherBackupFile,
  options: ImportBackupOptions = {}
): Promise<ImportBackupResult> {
  if (!teacherId) {
    throw new Error('Không xác định được tài khoản giáo viên đang đăng nhập.');
  }

  const includeClasses = options.includeClasses ?? true;
  const includeExams = options.includeExams ?? true;
  const includeSubmissions = options.includeSubmissions ?? true;
  const includeReferences = options.includeReferences ?? true;
  const includeMessages = options.includeMessages ?? true;
  const report = options.onProgress;

  const warnings: string[] = [];
  let classesCount = 0;
  let studentsCount = 0;
  let examsCount = 0;
  let submissionsCount = 0;
  let referencesCount = 0;
  let messagesCount = 0;
  let skippedCount = 0;

  const classIdMap = new Map<string, string>();
  const classNameByTargetId = new Map<string, string>();
  const joinCodeMap = new Map<string, string>();
  const examIdMap = new Map<string, string>();

  // 1. Pre-load existing teacher collections once so updates preserve immutable createdAt fields
  report?.('Đang kiểm tra dữ liệu hiện có trên hệ thống...');

  const [existingClassesSnap, existingExamsSnap, existingCodesSnap] = await Promise.all([
    getDocs(query(collection(db, 'classes'), where('teacherId', '==', teacherId))),
    getDocs(query(collection(db, 'exams'), where('teacherId', '==', teacherId))),
    getDocs(query(collection(db, 'studentCodes'), where('teacherId', '==', teacherId))),
  ]);

  const existingClassMap = new Map<string, Classroom>();
  existingClassesSnap.docs.forEach((d) => existingClassMap.set(d.id, d.data() as Classroom));
  const existingExamIds = new Set(existingExamsSnap.docs.map((d) => d.id));
  const existingCodeIds = new Set(existingCodesSnap.docs.map((d) => d.id));

  // 2. Restore Classes (must commit BEFORE students and classRosters because rules check parent class ownership)
  if (includeClasses && Array.isArray(payload.classes) && payload.classes.length > 0) {
    report?.(`Đang khôi phục ${payload.classes.length} lớp học và danh sách học sinh...`);

    const usedJoinCodesThisRun = new Set<string>();
    const pendingStudentSyncs: Array<{
      cls: Classroom;
      students: BackupStudentItem[];
    }> = [];

    for (const rawCls of payload.classes) {
      const origId = String(rawCls.id || '');
      let targetClassId = sanitizeSafeId(origId, 'cls');
      const clsName = clampStr(rawCls.name, 100) || 'Lớp khôi phục';
      const clsSubject = clampStr(rawCls.subject, 80) || 'Vật lí';
      const clsGrade = clampStr(rawCls.grade, 30);
      const clsYear = clampStr(rawCls.academicYear, 30) || '2025–2026';

      let targetJoinCode = normalizeCleanJoinCode(rawCls.joinCode, clsName);
      if (usedJoinCodesThisRun.has(targetJoinCode)) {
        targetJoinCode = normalizeCleanJoinCode(
          `${targetJoinCode.slice(0, 14)}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`
        );
      }

      // Check classRoster joinCode ownership before saving class so joinCode stays consistent
      try {
        const rosterSnap = await getDoc(doc(db, 'classRosters', targetJoinCode));
        if (rosterSnap.exists()) {
          const existingRoster = rosterSnap.data() as ClassRoster;
          if (
            existingRoster.teacherId !== teacherId ||
            (existingClassMap.has(targetClassId) && existingRoster.classId !== targetClassId)
          ) {
            targetJoinCode = normalizeCleanJoinCode(
              `${targetJoinCode.slice(0, 14)}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`
            );
          }
        }
      } catch {
        // Proceed with candidate joinCode
      }
      usedJoinCodesThisRun.add(targetJoinCode);

      const studentsList = Array.isArray(rawCls.students)
        ? rawCls.students.filter((s) => clampStr(s?.fullName, 120).length > 0).slice(0, 200)
        : [];
      const studentCount = Math.min(1000, Math.max(0, studentsList.length));

      const writeClassDoc = async (idToUse: string, isUpdate: boolean) => {
        const ref = doc(db, 'classes', idToUse);
        if (isUpdate) {
          await updateDoc(ref, {
            name: clsName,
            subject: clsSubject,
            grade: clsGrade,
            academicYear: clsYear,
            joinCode: targetJoinCode,
            studentCount,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: idToUse,
            teacherId,
            name: clsName,
            subject: clsSubject,
            grade: clsGrade,
            academicYear: clsYear,
            joinCode: targetJoinCode,
            studentCount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      };

      try {
        if (existingClassMap.has(targetClassId)) {
          await writeClassDoc(targetClassId, true);
        } else {
          try {
            await writeClassDoc(targetClassId, false);
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              targetClassId = makeFreshId('cls');
              await writeClassDoc(targetClassId, false);
            } else {
              throw err;
            }
          }
        }

        const finalCls: Classroom = {
          id: targetClassId,
          teacherId,
          name: clsName,
          subject: clsSubject,
          grade: clsGrade,
          academicYear: clsYear,
          joinCode: targetJoinCode,
          studentCount,
        };
        existingClassMap.set(targetClassId, finalCls);
        if (origId) classIdMap.set(origId, targetClassId);
        classIdMap.set(targetClassId, targetClassId);
        classNameByTargetId.set(targetClassId, clsName);
        if (rawCls.joinCode) {
          joinCodeMap.set(normalizeJoinCode(rawCls.joinCode), targetJoinCode);
        }
        classesCount++;
        pendingStudentSyncs.push({ cls: finalCls, students: studentsList });
      } catch (err) {
        skippedCount++;
        warnings.push(
          `Không thể khôi phục lớp "${clsName}": ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }

    // 2b. Restore Students, studentCodes, and classRosters (classes now exist in Firestore)
    for (const { cls, students } of pendingStudentSyncs) {
      let existingStuIds = new Set<string>();
      try {
        const stuSnap = await getDocs(
          query(collection(db, 'classes', cls.id, 'students'), where('teacherId', '==', teacherId))
        );
        existingStuIds = new Set(stuSnap.docs.map((d) => d.id));
      } catch {
        // Empty set fallback
      }

      const restoredStudentRecords: StudentRecord[] = [];
      let batch = writeBatch(db);
      let opsInBatch = 0;

      const flushBatch = async () => {
        if (opsInBatch > 0) {
          await batch.commit();
          batch = writeBatch(db);
          opsInBatch = 0;
        }
      };

      const usedStuIds = new Set<string>();

      for (let i = 0; i < students.length; i++) {
        const stu = students[i];
        let stuId = sanitizeSafeId(stu.id, `stu_${i + 1}`);
        if (usedStuIds.has(stuId)) {
          stuId = makeFreshId('stu');
        }
        usedStuIds.add(stuId);

        const fullName = clampStr(stu.fullName, 120) || `Học sinh ${i + 1}`;
        const normCode = normalizeStudentCode(stu.studentCode);
        const studentCodeValue = normCode || clampStr(stu.studentCode || '', 40);
        const parentPhone = clampStr(stu.parentPhone || '', 30);
        const parentName = clampStr(stu.parentName || '', 120);
        const emailNorm = normalizeStudentEmail(stu.email);

        const stuRef = doc(db, 'classes', cls.id, 'students', stuId);
        if (existingStuIds.has(stuId)) {
          batch.update(stuRef, {
            fullName,
            studentCode: studentCodeValue,
            parentPhone,
            parentName,
            ...(emailNorm ? { email: emailNorm } : {}),
            updatedAt: serverTimestamp(),
          });
        } else {
          existingStuIds.add(stuId);
          batch.set(stuRef, {
            id: stuId,
            classId: cls.id,
            teacherId,
            fullName,
            studentCode: studentCodeValue,
            parentPhone,
            parentName,
            ...(emailNorm ? { email: emailNorm } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        opsInBatch++;
        studentsCount++;

        restoredStudentRecords.push({
          id: stuId,
          classId: cls.id,
          teacherId,
          fullName,
          studentCode: normCode,
          parentPhone,
          parentName,
          ...(emailNorm ? { email: emailNorm } : {}),
        });

        if (normCode) {
          const codeDocId = `${teacherId}_${normCode}`;
          const codeRef = doc(db, 'studentCodes', codeDocId);
          if (existingCodeIds.has(codeDocId)) {
            batch.update(codeRef, {
              classId: cls.id,
              className: cls.name,
              studentName: fullName,
              updatedAt: serverTimestamp(),
            });
          } else {
            existingCodeIds.add(codeDocId);
            batch.set(codeRef, {
              id: codeDocId,
              teacherId,
              classId: cls.id,
              className: cls.name,
              studentCode: normCode,
              studentName: fullName,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          opsInBatch++;
        }

        if (opsInBatch >= 340) {
          await flushBatch();
        }
      }

      await flushBatch();

      // Update studentCount if existing + new > list length
      try {
        const finalCount = Math.min(1000, existingStuIds.size);
        if (finalCount !== cls.studentCount) {
          await updateDoc(doc(db, 'classes', cls.id), {
            studentCount: finalCount,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-critical count update
      }

      // Sync non-PII classRoster document (preserving Google student links)
      try {
        const rosterRef = doc(db, 'classRosters', cls.joinCode);
        const existingRosterSnap = await getDoc(rosterRef);
        if (existingRosterSnap.exists()) {
          const existingRoster = existingRosterSnap.data() as ClassRoster;
          if (existingRoster.teacherId === teacherId && existingRoster.classId === cls.id) {
            const mergedEntries = mergeRosterEntriesPreservingLinks(
              restoredStudentRecords,
              existingRoster.studentEntries
            );
            await updateDoc(rosterRef, {
              className: cls.name,
              subject: cls.subject,
              studentEntries: mergedEntries,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          const mergedEntries = mergeRosterEntriesPreservingLinks(restoredStudentRecords, []);
          await setDoc(rosterRef, {
            id: cls.joinCode,
            teacherId,
            classId: cls.id,
            className: cls.name,
            subject: cls.subject,
            joinCode: cls.joinCode,
            studentEntries: mergedEntries,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        warnings.push(
          `Không thể đồng bộ bảng tra cứu mã lớp "${cls.joinCode}": ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    }
  }

  // 3. Restore Exams
  if (includeExams && Array.isArray(payload.exams) && payload.exams.length > 0) {
    report?.(`Đang khôi phục ${payload.exams.length} đề kiểm tra...`);

    for (const rawEx of payload.exams) {
      const origExamId = String(rawEx.id || '');
      let targetExamId = sanitizeSafeId(origExamId, 'exam');
      const questions = sanitizeExamQuestions(Array.isArray(rawEx.questions) ? rawEx.questions : []);
      if (questions.length === 0) {
        skippedCount++;
        warnings.push(`Bỏ qua đề "${rawEx.title || origExamId}" vì không có câu hỏi hợp lệ.`);
        continue;
      }

      const title = clampStr(rawEx.title, 200) || 'Đề kiểm tra khôi phục';
      const subject = clampStr(rawEx.subject, 80) || 'Vật lí';
      const examCode = normalizeCleanExamCode(rawEx.examCode);
      const durationMinutes = Math.min(Math.max(Math.round(Number(rawEx.durationMinutes || 45)), 1), 300);
      const isPublished = Boolean(rawEx.isPublished);

      const rawAssignedIds = Array.isArray(rawEx.assignedClassIds) ? rawEx.assignedClassIds : [];
      const mappedAssignedIds = Array.from(
        new Set(
          rawAssignedIds
            .map((cid) => classIdMap.get(String(cid)) || clampStr(String(cid), 128))
            .filter(Boolean)
        )
      ).slice(0, 100);

      const rawAssignedNames = Array.isArray(rawEx.assignedClassNames)
        ? rawEx.assignedClassNames.map((n) => clampStr(String(n), 100))
        : [];
      const mappedAssignedNames = mappedAssignedIds
        .map(
          (cid, idx) =>
            classNameByTargetId.get(cid) ||
            existingClassMap.get(cid)?.name ||
            rawAssignedNames[idx] ||
            ''
        )
        .filter(Boolean)
        .slice(0, 100);

      const writeExamDoc = async (idToUse: string, isUpdate: boolean) => {
        const ref = doc(db, 'exams', idToUse);
        if (isUpdate) {
          await updateDoc(ref, {
            title,
            subject,
            examCode,
            durationMinutes,
            isPublished,
            questionCount: questions.length,
            questions,
            assignedClassIds: mappedAssignedIds,
            assignedClassNames: mappedAssignedNames,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: idToUse,
            teacherId,
            title,
            subject,
            examCode,
            durationMinutes,
            isPublished,
            questionCount: questions.length,
            questions,
            assignedClassIds: mappedAssignedIds,
            assignedClassNames: mappedAssignedNames,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      };

      try {
        if (existingExamIds.has(targetExamId)) {
          await writeExamDoc(targetExamId, true);
        } else {
          try {
            await writeExamDoc(targetExamId, false);
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              targetExamId = makeFreshId('exam');
              await writeExamDoc(targetExamId, false);
            } else {
              throw err;
            }
          }
          existingExamIds.add(targetExamId);
        }

        if (origExamId) examIdMap.set(origExamId, targetExamId);
        examIdMap.set(targetExamId, targetExamId);
        examsCount++;
      } catch (err) {
        skippedCount++;
        warnings.push(
          `Không thể khôi phục đề "${title}": ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }

  // 4. Restore Submissions (after Exams exist in Firestore)
  if (
    includeSubmissions &&
    Array.isArray(payload.submissions) &&
    payload.submissions.length > 0
  ) {
    report?.(`Đang khôi phục ${payload.submissions.length} bài làm của học sinh...`);

    const existingSubsSnap = await getDocs(
      query(collection(db, 'submissions'), where('teacherId', '==', teacherId))
    );
    const existingSubIds = new Set(existingSubsSnap.docs.map((d) => d.id));

    for (const rawSub of payload.submissions) {
      const mappedExamId =
        examIdMap.get(String(rawSub.examId || '')) ||
        sanitizeSafeId(rawSub.examId, 'exam');

      if (!existingExamIds.has(mappedExamId)) {
        skippedCount++;
        warnings.push(
          `Bỏ qua bài làm của "${rawSub.studentName || 'Học sinh'}" vì đề thi liên kết không có trong bản khôi phục hoặc tài khoản hiện tại.`
        );
        continue;
      }

      let targetSubId = sanitizeSafeId(rawSub.id, 'sub');
      const fittedAnswers = await fitSubmissionAnswersToBudget(
        Array.isArray(rawSub.answers) ? rawSub.answers : []
      );

      const totalScore = Number(
        Math.min(100, Math.max(0, Number(rawSub.totalScore || 0))).toFixed(2)
      );
      const maxScore = Number(
        Math.min(100, Math.max(0.1, Number(rawSub.maxScore || 10))).toFixed(2)
      );
      const status = rawSub.status === 'pending_essay' ? 'pending_essay' : 'graded';
      const teacherComment = clampStr(rawSub.teacherComment, 2000);
      const aiAnalysis = clampStr(rawSub.aiAnalysis, 4000);
      const parentPhone = clampStr(rawSub.parentPhone, 30);

      const writeSubDoc = async (idToUse: string, isUpdate: boolean) => {
        const ref = doc(db, 'submissions', idToUse);
        if (isUpdate) {
          await updateDoc(ref, {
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
          const normStudentCode = normalizeStudentCode(rawSub.studentCode);
          const mappedJoinCode = rawSub.classJoinCode
            ? joinCodeMap.get(normalizeJoinCode(rawSub.classJoinCode)) ||
              normalizeJoinCode(rawSub.classJoinCode)
            : '';

          await setDoc(ref, {
            id: idToUse,
            examId: mappedExamId,
            examTitle: clampStr(rawSub.examTitle, 200) || 'Đề kiểm tra',
            teacherId,
            studentUid: teacherId,
            ...(normStudentCode ? { studentCode: normStudentCode } : {}),
            ...(mappedJoinCode.length >= 3 ? { classJoinCode: mappedJoinCode } : {}),
            studentName: clampStr(rawSub.studentName, 120) || 'Học sinh',
            className: clampStr(rawSub.className, 80),
            durationSeconds: Math.min(36000, Math.max(0, Math.round(Number(rawSub.durationSeconds || 0)))),
            violationCount: Math.min(500, Math.max(0, Math.round(Number(rawSub.violationCount || 0)))),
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
        }
      };

      try {
        if (existingSubIds.has(targetSubId)) {
          await writeSubDoc(targetSubId, true);
        } else {
          try {
            await writeSubDoc(targetSubId, false);
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              targetSubId = makeFreshId('sub');
              await writeSubDoc(targetSubId, false);
            } else {
              throw err;
            }
          }
          existingSubIds.add(targetSubId);
        }
        submissionsCount++;
      } catch (err) {
        skippedCount++;
        warnings.push(
          `Không thể khôi phục bài của "${rawSub.studentName || targetSubId}": ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    }
  }

  // 5. Restore ReferenceMaterials (if selected & present)
  if (
    includeReferences &&
    Array.isArray(payload.referenceMaterials) &&
    payload.referenceMaterials.length > 0
  ) {
    report?.(`Đang khôi phục ${payload.referenceMaterials.length} tài liệu Kho chuẩn AI...`);

    const existingRefsSnap = await getDocs(
      query(collection(db, 'referenceMaterials'), where('teacherId', '==', teacherId))
    );
    const existingRefIds = new Set(existingRefsSnap.docs.map((d) => d.id));

    for (const rawMat of payload.referenceMaterials) {
      let targetMatId = sanitizeSafeId(rawMat.id, 'ref');
      const cleanItems = (Array.isArray(rawMat.items) ? rawMat.items : [])
        .slice(0, 80)
        .map((it, idx) => sanitizeReferenceItem(it, idx));

      const title = clampStr(rawMat.title, 200) || 'Tài liệu chuẩn AI';
      const subject = clampStr(rawMat.subject, 80) || 'Vật lí';
      const topic = clampStr(rawMat.topic, 160);
      const grade = clampStr(rawMat.grade, 40) || 'THPT';
      const sourceFileName = clampStr(rawMat.sourceFileName, 200);
      const knowledgeSummary = clampStr(rawMat.knowledgeSummary, 8000);
      const isActiveForAi = Boolean(rawMat.isActiveForAi);

      const writeRefDoc = async (idToUse: string, isUpdate: boolean) => {
        const ref = doc(db, 'referenceMaterials', idToUse);
        if (isUpdate) {
          await updateDoc(ref, {
            title,
            subject,
            topic,
            grade,
            sourceFileName,
            knowledgeSummary,
            items: cleanItems,
            itemCount: cleanItems.length,
            isActiveForAi,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: idToUse,
            teacherId,
            title,
            subject,
            topic,
            grade,
            sourceFileName,
            knowledgeSummary,
            items: cleanItems,
            itemCount: cleanItems.length,
            isActiveForAi,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      };

      try {
        if (existingRefIds.has(targetMatId)) {
          await writeRefDoc(targetMatId, true);
        } else {
          try {
            await writeRefDoc(targetMatId, false);
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              targetMatId = makeFreshId('ref');
              await writeRefDoc(targetMatId, false);
            } else {
              throw err;
            }
          }
          existingRefIds.add(targetMatId);
        }
        referencesCount++;
      } catch (err) {
        skippedCount++;
        warnings.push(
          `Không thể khôi phục tài liệu "${title}": ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    }
  }

  // 6. Restore ParentMessages (if selected & present)
  if (
    includeMessages &&
    Array.isArray(payload.parentMessages) &&
    payload.parentMessages.length > 0
  ) {
    report?.(`Đang khôi phục ${payload.parentMessages.length} tin nhắn phụ huynh...`);

    const existingMsgsSnap = await getDocs(
      query(collection(db, 'parentMessages'), where('teacherId', '==', teacherId))
    );
    const existingMsgIds = new Set(existingMsgsSnap.docs.map((d) => d.id));

    for (const rawMsg of payload.parentMessages) {
      let targetMsgId = sanitizeSafeId(rawMsg.id, 'msg');
      const content = clampStr(rawMsg.content, 2000);
      if (!content) continue;

      const writeMsgDoc = async (idToUse: string, isUpdate: boolean) => {
        const ref = doc(db, 'parentMessages', idToUse);
        if (isUpdate) {
          await updateDoc(ref, {
            parentPhone: clampStr(rawMsg.parentPhone, 30),
            content,
            status: rawMsg.status === 'sent' ? 'sent' : 'draft',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: idToUse,
            teacherId,
            submissionId: clampStr(rawMsg.submissionId, 128),
            studentName: clampStr(rawMsg.studentName, 120) || 'Học sinh',
            className: clampStr(rawMsg.className, 80),
            examTitle: clampStr(rawMsg.examTitle, 200) || 'Đề kiểm tra',
            parentPhone: clampStr(rawMsg.parentPhone, 30),
            content,
            status: rawMsg.status === 'sent' ? 'sent' : 'draft',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      };

      try {
        if (existingMsgIds.has(targetMsgId)) {
          await writeMsgDoc(targetMsgId, true);
        } else {
          try {
            await writeMsgDoc(targetMsgId, false);
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              targetMsgId = makeFreshId('msg');
              await writeMsgDoc(targetMsgId, false);
            } else {
              throw err;
            }
          }
          existingMsgIds.add(targetMsgId);
        }
        messagesCount++;
      } catch (err) {
        skippedCount++;
        warnings.push(
          `Không thể khôi phục tin nhắn của "${rawMsg.studentName}": ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    }
  }

  // 7. Re-sync StudentJournals if submissions were restored
  if (submissionsCount > 0) {
    try {
      const [latestSubsSnap, latestExamsSnap] = await Promise.all([
        getDocs(query(collection(db, 'submissions'), where('teacherId', '==', teacherId))),
        getDocs(query(collection(db, 'exams'), where('teacherId', '==', teacherId))),
      ]);
      await syncStudentJournalsForTeacher(
        teacherId,
        latestSubsSnap.docs.map((d) => d.data() as Submission),
        latestExamsSnap.docs.map((d) => d.data() as Exam),
        { force: true }
      );
    } catch {
      // Journal sync will also refresh automatically from workspace listener
    }
  }

  return {
    classesCount,
    studentsCount,
    examsCount,
    submissionsCount,
    referencesCount,
    messagesCount,
    skippedCount,
    warnings,
  };
}
