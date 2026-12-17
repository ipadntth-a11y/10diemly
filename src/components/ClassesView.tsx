import {
  AlertTriangle,
  Check,
  Copy,
  Edit3,
  FileSpreadsheet,
  GitMerge,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addStudentsToClass,
  createClassroom,
  deleteClassroom,
  deleteOrphanedClassData,
  deleteStudentRecord,
  extractFriendlyFirestoreError,
  inspectClassDuplicates,
  mergeDuplicateStudentsInClass,
  mergeStudentIntoExisting,
  normalizeJoinCode,
  seedDemoDataForTeacher,
  subscribeClassStudents,
  subscribeTeacherClassRosters,
  teacherUpdateStudentPinInRoster,
  updateClassroom,
  updateStudentRecord,
} from '../services/firestoreService';
import type {
  ClassRoster,
  ClassRosterEntry,
  Classroom,
  Exam,
  StudentRecord,
  Submission,
} from '../types';
import {
  buildCanonicalClassReportRows,
  computeClassScoreStats,
  computeStudentPerformanceInClass,
} from '../utils/classStats';
import { analyzeSubmissionEffort } from '../utils/effortAnalysis';
import { downloadExcelWorkbook } from '../utils/exportReports';
import { compareStudentsByCode, formatScore } from '../utils/formatters';
import { findMatchingEntryInRoster } from '../utils/googleStudentMatch';
import { isValidFourDigitPin, normalizeFourDigitPin } from '../utils/studentPin';
import {
  computeClassStudentsKpiRows,
  DEFAULT_ATTENDANCE_BONUS_SCORE,
  DEFAULT_WEEKLY_XP_TARGET,
  getCurrentWeekWindow,
  normalizeAttendanceBonusScore,
  normalizeClassWeeklyTarget,
} from '../utils/weeklyKpi';
import {
  MergeStudentModal,
  type MergeSourceCandidate,
  type MergeTargetCandidate,
} from './MergeStudentModal';

interface ClassesViewProps {
  teacherId: string;
  classes: Classroom[];
  submissions?: Submission[];
  exams?: Exam[];
  onOpenSubmission?: (submissionId: string) => void;
  openCreateModalSignal?: number;
  onConsumeCreateSignal?: () => void;
}

export function ClassesView({
  teacherId,
  classes,
  submissions = [],
  exams = [],
  onOpenSubmission,
  openCreateModalSignal = 0,
  onConsumeCreateSignal,
}: ClassesViewProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [classStatsExamId, setClassStatsExamId] = useState<string>('all');
  const [scoreDisplayMode, setScoreDisplayMode] = useState<'both' | 'avg' | 'per_exam'>('both');
  const [expandedStudentIds, setExpandedStudentIds] = useState<Record<string, boolean>>({});
  const pendingClassIdRef = useRef<string | null>(null);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [studentSortBy, setStudentSortBy] = useState<'code' | 'name'>('code');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [pageNotice, setPageNotice] = useState<string | null>(null);
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);
  const [deletingClassId, setDeletingClassId] = useState<string | null>(null);
  const [confirmCleanOrphans, setConfirmCleanOrphans] = useState(false);
  const [cleaningOrphans, setCleaningOrphans] = useState(false);
  const [confirmMergeDuplicates, setConfirmMergeDuplicates] = useState(false);
  const [mergingDuplicates, setMergingDuplicates] = useState(false);

  // Create class modal
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [className, setClassName] = useState('');
  const [classJoinCode, setClassJoinCode] = useState('');
  const [classSubject, setClassSubject] = useState('Vật lí 12');
  const [classGrade, setClassGrade] = useState('Khối 12');
  const [createWeeklyXpTarget, setCreateWeeklyXpTarget] = useState(
    String(DEFAULT_WEEKLY_XP_TARGET)
  );
  const [createAttendanceBonus, setCreateAttendanceBonus] = useState(
    String(DEFAULT_ATTENDANCE_BONUS_SCORE)
  );
  const [creatingClass, setCreatingClass] = useState(false);
  const [createClassError, setCreateClassError] = useState<string | null>(null);
  const [seedingSample, setSeedingSample] = useState(false);

  // Edit class / joinCode modal
  const [editingClass, setEditingClass] = useState<Classroom | null>(null);
  const [editClassName, setEditClassName] = useState('');
  const [editClassJoinCode, setEditClassJoinCode] = useState('');
  const [editClassSubject, setEditClassSubject] = useState('');
  const [editClassGrade, setEditClassGrade] = useState('');
  const [editClassYear, setEditClassYear] = useState('');
  const [editWeeklyXpTarget, setEditWeeklyXpTarget] = useState(
    String(DEFAULT_WEEKLY_XP_TARGET)
  );
  const [editAttendanceBonus, setEditAttendanceBonus] = useState(
    String(DEFAULT_ATTENDANCE_BONUS_SCORE)
  );
  const [savingClassEdit, setSavingClassEdit] = useState(false);
  const [editClassError, setEditClassError] = useState<string | null>(null);

  // Inline quick KPI settings for selected class
  const [quickWeeklyXpTarget, setQuickWeeklyXpTarget] = useState(
    String(DEFAULT_WEEKLY_XP_TARGET)
  );
  const [quickAttendanceBonus, setQuickAttendanceBonus] = useState(
    String(DEFAULT_ATTENDANCE_BONUS_SCORE)
  );
  const [savingQuickKpi, setSavingQuickKpi] = useState(false);

  // Bulk import / add student modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [singleName, setSingleName] = useState('');
  const [singlePhone, setSinglePhone] = useState('');
  const [singleCode, setSingleCode] = useState('');
  const [singleEmail, setSingleEmail] = useState('');
  const [savingStudents, setSavingStudents] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Inline edit student
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editParentName, setEditParentName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Student 4-digit PIN management (forgot PIN requests & teacher reset)
  const [teacherRosters, setTeacherRosters] = useState<ClassRoster[]>([]);
  const [pinModalTarget, setPinModalTarget] = useState<{
    joinCode: string;
    className: string;
    entryId?: string;
    studentName: string;
    studentCode: string;
    hasPin: boolean;
    resetRequestedAt?: string;
  } | null>(null);
  const [teacherNewPinInput, setTeacherNewPinInput] = useState('');
  const [savingPinAction, setSavingPinAction] = useState(false);
  const [pinActionError, setPinActionError] = useState<string | null>(null);

  // Manual merge single student into existing canonical student
  const [mergeModalSource, setMergeModalSource] = useState<MergeSourceCandidate | null>(null);
  const [mergingSingleStudent, setMergingSingleStudent] = useState(false);
  const [mergeSingleError, setMergeSingleError] = useState<string | null>(null);

  useEffect(() => {
    if (openCreateModalSignal > 0) {
      setCreateClassError(null);
      setShowCreateClass(true);
      onConsumeCreateSignal?.();
    }
  }, [openCreateModalSignal, onConsumeCreateSignal]);

  useEffect(() => {
    if (pendingClassIdRef.current && classes.some((c) => c.id === pendingClassIdRef.current)) {
      setSelectedClassId(pendingClassIdRef.current);
      pendingClassIdRef.current = null;
      return;
    }

    if (!selectedClassId && classes.length > 0) {
      setSelectedClassId(classes[0].id);
    } else if (
      selectedClassId &&
      selectedClassId !== pendingClassIdRef.current &&
      !classes.some((c) => c.id === selectedClassId)
    ) {
      setSelectedClassId(classes[0]?.id || '');
    }
  }, [classes, selectedClassId]);

  useEffect(() => {
    if (!selectedClassId) {
      setStudents([]);
      return;
    }
    return subscribeClassStudents(selectedClassId, teacherId, setStudents);
  }, [selectedClassId, teacherId]);

  useEffect(() => {
    if (!teacherId) return;
    return subscribeTeacherClassRosters(teacherId, setTeacherRosters);
  }, [teacherId]);

  const pinResetRequests = useMemo(() => {
    const list: Array<{
      roster: ClassRoster;
      entry: ClassRosterEntry;
    }> = [];
    teacherRosters.forEach((roster) => {
      (roster.studentEntries || []).forEach((entry) => {
        if (entry.pinResetRequestedAt) {
          list.push({ roster, entry });
        }
      });
    });
    return list.sort((a, b) =>
      (b.entry.pinResetRequestedAt || '').localeCompare(a.entry.pinResetRequestedAt || '')
    );
  }, [teacherRosters]);

  const activeClass = classes.find((c) => c.id === selectedClassId) || null;
  const activeRoster = useMemo(
    () =>
      activeClass
        ? teacherRosters.find(
            (r) =>
              r.classId === activeClass.id ||
              normalizeJoinCode(r.joinCode) === normalizeJoinCode(activeClass.joinCode)
          ) || null
        : null,
    [activeClass, teacherRosters]
  );

  const duplicatePreview = useMemo(
    () =>
      activeClass
        ? inspectClassDuplicates({
            classroom: activeClass,
            roster: activeRoster,
            students,
            submissions,
          })
        : null,
    [activeClass, activeRoster, students, submissions]
  );

  useEffect(() => {
    setConfirmMergeDuplicates(false);
  }, [selectedClassId]);

  useEffect(() => {
    if (!activeClass) return;
    setQuickWeeklyXpTarget(String(normalizeClassWeeklyTarget(activeClass.weeklyXpTarget)));
    setQuickAttendanceBonus(
      String(normalizeAttendanceBonusScore(activeClass.attendanceBonusScore))
    );
  }, [activeClass]);

  const classKpiRows = useMemo(() => {
    if (!activeClass) return [];
    return computeClassStudentsKpiRows({
      classroom: activeClass,
      roster: activeRoster,
      students,
      submissions,
      exams,
    });
  }, [activeClass, activeRoster, students, submissions, exams]);

  const classKpiByStudentId = useMemo(() => {
    const map = new Map<string, (typeof classKpiRows)[number]>();
    classKpiRows.forEach((row) => {
      map.set(row.studentId, row);
    });
    return map;
  }, [classKpiRows]);

  const classCanonicalReportRows = useMemo(() => {
    if (!activeClass) return [];
    return buildCanonicalClassReportRows(activeClass, activeRoster, students, submissions);
  }, [activeClass, activeRoster, students, submissions]);

  const extraUnlinkedSubmitters = useMemo(() => {
    return classCanonicalReportRows.filter((r) => r.student.id.startsWith('extra_'));
  }, [classCanonicalReportRows]);

  const mergeTargetCandidates = useMemo<MergeTargetCandidate[]>(() => {
    if (!activeClass) return [];
    const baseline =
      students.length > 0
        ? students
        : classCanonicalReportRows
            .filter((r) => !r.student.id.startsWith('extra_'))
            .map((r) => r.student);
    return baseline.map((stu) => ({
      student: stu,
      submissionCount: computeStudentPerformanceInClass(stu, activeClass, submissions)
        .submissionCount,
    }));
  }, [activeClass, classCanonicalReportRows, students, submissions]);

  const handleQuickClearPin = async (
    joinCode: string,
    classNameLabel: string,
    entry: Pick<ClassRosterEntry, 'id' | 'studentCode' | 'fullName'>
  ) => {
    setSavingPinAction(true);
    setPageError(null);
    setPinActionError(null);
    try {
      await teacherUpdateStudentPinInRoster({
        joinCode,
        entryId: entry.id,
        studentCode: entry.studentCode,
        studentName: entry.fullName,
        action: 'clear',
      });
      setPageNotice(
        `Đã xoá mã PIN của em ${entry.fullName} (Lớp ${classNameLabel}). Học sinh có thể đặt mã PIN 4 số mới ở lần nộp bài tiếp theo.`
      );
      setPinModalTarget(null);
    } catch (err) {
      const msg = extractFriendlyFirestoreError(err);
      setPinActionError(msg);
      setPageError(msg);
    } finally {
      setSavingPinAction(false);
    }
  };

  const handleTeacherSetNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinModalTarget) return;
    const cleanPin = normalizeFourDigitPin(teacherNewPinInput);
    if (!isValidFourDigitPin(cleanPin)) {
      setPinActionError('Vui lòng nhập đủ 4 chữ số (ví dụ: 1234).');
      return;
    }
    setSavingPinAction(true);
    setPinActionError(null);
    try {
      await teacherUpdateStudentPinInRoster({
        joinCode: pinModalTarget.joinCode,
        entryId: pinModalTarget.entryId,
        studentCode: pinModalTarget.studentCode,
        studentName: pinModalTarget.studentName,
        action: 'set',
        newPin: cleanPin,
      });
      setPageNotice(
        `Đã đặt mã PIN mới (${cleanPin}) cho em ${pinModalTarget.studentName} (Lớp ${pinModalTarget.className}).`
      );
      setTeacherNewPinInput('');
      setPinModalTarget(null);
    } catch (err) {
      setPinActionError(extractFriendlyFirestoreError(err));
    } finally {
      setSavingPinAction(false);
    }
  };

  const filteredStudents = [...students]
    .filter((s) => {
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.parentPhone.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) =>
      studentSortBy === 'code'
        ? compareStudentsByCode(a, b)
        : a.fullName.localeCompare(b.fullName, 'vi')
    );

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) {
      setCreateClassError('Vui lòng nhập tên lớp học.');
      return;
    }
    setCreatingClass(true);
    setCreateClassError(null);
    setPageError(null);
    try {
      const id = await createClassroom(teacherId, {
        name: className.trim(),
        subject: classSubject.trim() || 'Vật lí',
        grade: classGrade.trim() || 'Khối 12',
        academicYear: '2025–2026',
        weeklyXpTarget: normalizeClassWeeklyTarget(Number(createWeeklyXpTarget)),
        attendanceBonusScore: normalizeAttendanceBonusScore(Number(createAttendanceBonus)),
        ...(classJoinCode.trim() ? { joinCode: classJoinCode.trim() } : {}),
      });
      pendingClassIdRef.current = id;
      setSelectedClassId(id);
      setClassName('');
      setClassJoinCode('');
      setCreateWeeklyXpTarget(String(DEFAULT_WEEKLY_XP_TARGET));
      setCreateAttendanceBonus(String(DEFAULT_ATTENDANCE_BONUS_SCORE));
      setShowCreateClass(false);
    } catch (err) {
      setCreateClassError(extractFriendlyFirestoreError(err));
    } finally {
      setCreatingClass(false);
    }
  };

  const openEditClassModal = (cls: Classroom) => {
    setEditClassError(null);
    setEditingClass(cls);
    setEditClassName(cls.name);
    setEditClassJoinCode(cls.joinCode);
    setEditClassSubject(cls.subject);
    setEditClassGrade(cls.grade || '');
    setEditClassYear(cls.academicYear || '2025–2026');
    setEditWeeklyXpTarget(String(normalizeClassWeeklyTarget(cls.weeklyXpTarget)));
    setEditAttendanceBonus(String(normalizeAttendanceBonusScore(cls.attendanceBonusScore)));
  };

  const handleSaveClassEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    if (!editClassName.trim()) {
      setEditClassError('Vui lòng nhập tên lớp học.');
      return;
    }
    const cleanCode = normalizeJoinCode(editClassJoinCode);
    if (cleanCode.length < 3 || cleanCode.length > 20) {
      setEditClassError(
        'Mã lớp phải dài từ 3 đến 20 ký tự, chỉ gồm chữ không dấu, số, dấu gạch dưới (_) hoặc gạch ngang (-).'
      );
      return;
    }

    setSavingClassEdit(true);
    setEditClassError(null);
    try {
      await updateClassroom(editingClass.id, teacherId, {
        name: editClassName.trim(),
        joinCode: cleanCode,
        subject: editClassSubject.trim() || editingClass.subject,
        grade: editClassGrade.trim(),
        academicYear: editClassYear.trim() || editingClass.academicYear,
        weeklyXpTarget: normalizeClassWeeklyTarget(Number(editWeeklyXpTarget)),
        attendanceBonusScore: normalizeAttendanceBonusScore(Number(editAttendanceBonus)),
      });
      setEditingClass(null);
    } catch (err) {
      setEditClassError(extractFriendlyFirestoreError(err));
    } finally {
      setSavingClassEdit(false);
    }
  };

  const handleSaveQuickKpi = async (
    targetOverride?: number,
    bonusOverride?: number
  ) => {
    if (!activeClass) return;
    const nextTarget = normalizeClassWeeklyTarget(
      targetOverride ?? Number(quickWeeklyXpTarget)
    );
    const nextBonus = normalizeAttendanceBonusScore(
      bonusOverride ?? Number(quickAttendanceBonus)
    );
    setQuickWeeklyXpTarget(String(nextTarget));
    setQuickAttendanceBonus(String(nextBonus));
    setSavingQuickKpi(true);
    setPageError(null);
    try {
      await updateClassroom(activeClass.id, teacherId, {
        weeklyXpTarget: nextTarget,
        attendanceBonusScore: nextBonus,
      });
      setPageNotice(
        `Đã lưu KPI Tuần Lớp ${activeClass.name}: tối thiểu ${nextTarget} XP/tuần · Thưởng chuyên cần +${nextBonus}đ.`
      );
    } catch (err) {
      setPageError(extractFriendlyFirestoreError(err));
    } finally {
      setSavingQuickKpi(false);
    }
  };

  const handleAddSingleOrBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass) return;
    setImportError(null);

    const entries: {
      fullName: string;
      studentCode?: string;
      parentPhone?: string;
      parentName?: string;
      email?: string;
    }[] = [];

    if (singleName.trim()) {
      entries.push({
        fullName: singleName.trim(),
        studentCode: singleCode.trim(),
        parentPhone: singlePhone.trim(),
        parentName: `Phụ huynh em ${singleName.trim().split(' ').slice(-1)[0]}`,
        ...(singleEmail.trim() ? { email: singleEmail.trim() } : {}),
      });
    }

    if (bulkText.trim()) {
      const lines = bulkText.split(/\r?\n/);
      for (const line of lines) {
        const clean = line.trim();
        if (!clean) continue;
        const parts = clean.split(/[,\t;]+/).map((p) => p.trim());
        if (parts[0]) {
          entries.push({
            fullName: parts[0],
            parentPhone: parts[1] || '',
            studentCode: parts[2] || '',
            ...(parts[3] ? { email: parts[3] } : {}),
            parentName: `Phụ huynh em ${parts[0].split(' ').slice(-1)[0]}`,
          });
        }
      }
    }

    if (entries.length === 0) {
      setImportError('Vui lòng nhập ít nhất 1 học sinh trước khi lưu.');
      return;
    }

    setSavingStudents(true);
    try {
      await addStudentsToClass(
        activeClass.id,
        teacherId,
        students.length,
        entries,
        activeClass.name
      );
      setSingleName('');
      setSinglePhone('');
      setSingleCode('');
      setSingleEmail('');
      setBulkText('');
      setShowImportModal(false);
    } catch (err) {
      setImportError(extractFriendlyFirestoreError(err));
    } finally {
      setSavingStudents(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !editingStudent || !editName.trim()) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      await updateStudentRecord(
        activeClass.id,
        editingStudent.id,
        {
          fullName: editName.trim(),
          studentCode: editCode.trim(),
          parentPhone: editPhone.trim(),
          parentName: editParentName.trim(),
          email: editEmail.trim(),
        },
        {
          teacherId,
          className: activeClass.name,
          previousCode: editingStudent.studentCode,
        }
      );
      setEditingStudent(null);
    } catch (err) {
      setEditError(extractFriendlyFirestoreError(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteClass = async (cls: Classroom) => {
    setPageError(null);
    setPageNotice(null);
    setDeletingClassId(cls.id);
    try {
      if (selectedClassId === cls.id) {
        pendingClassIdRef.current = null;
        setSelectedClassId('');
      }
      const res = await deleteClassroom(cls.id, teacherId);
      setConfirmDeleteClassId(null);
      setPageNotice(
        `Đã xoá Lớp ${cls.name} cùng ${res.deletedSubmissions} bài nộp, ${res.deletedHomeworkSessions} buổi BTVN và dữ liệu liên quan.`
      );
    } catch (err) {
      setPageError(extractFriendlyFirestoreError(err));
    } finally {
      setDeletingClassId(null);
    }
  };

  const handleCleanupOrphansInClassesView = async () => {
    setPageError(null);
    setPageNotice(null);
    setCleaningOrphans(true);
    try {
      const res = await deleteOrphanedClassData({
        teacherId,
        classes,
      });
      setConfirmCleanOrphans(false);
      setPageNotice(
        `Đã dọn sạch ${res.deletedSubmissions} bài nộp, ${res.deletedHomeworkSessions} buổi BTVN và ${res.deletedMessages} tin nhắn phụ huynh của các lớp đã xoá.`
      );
    } catch (err) {
      setPageError(extractFriendlyFirestoreError(err));
    } finally {
      setCleaningOrphans(false);
    }
  };

  const handleDeleteStudent = async (stu: StudentRecord) => {
    if (!activeClass) return;
    setPageError(null);
    try {
      await deleteStudentRecord(activeClass.id, stu.id, students.length, {
        teacherId,
        studentCode: stu.studentCode,
      });
    } catch (err) {
      setPageError(extractFriendlyFirestoreError(err));
    }
  };

  const handleMergeDuplicatesInActiveClass = async () => {
    if (!activeClass) return;
    setPageError(null);
    setPageNotice(null);
    setMergingDuplicates(true);
    try {
      const res = await mergeDuplicateStudentsInClass({
        teacherId,
        classroom: activeClass,
        roster: activeRoster,
      });
      setConfirmMergeDuplicates(false);
      const removedTotal = Math.max(
        res.removedDuplicateStudents,
        res.removedDuplicateRosterEntries
      );
      if (
        removedTotal === 0 &&
        res.migratedSubmissions === 0 &&
        res.createdMissingStudents === 0
      ) {
        setPageNotice(
          `Danh sách Lớp ${activeClass.name} đã sạch trùng tên và đồng bộ bài nộp theo mã chính.`
        );
      } else {
        setPageNotice(
          `Đã gộp ${removedTotal} hồ sơ trùng tên, đồng bộ ${res.createdMissingStudents} hồ sơ từ sổ lớp và chuyển ${res.migratedSubmissions} bài nộp về bản ghi chính.`
        );
      }
    } catch (err) {
      setPageError(extractFriendlyFirestoreError(err));
    } finally {
      setMergingDuplicates(false);
    }
  };

  const handleConfirmSingleStudentMerge = async (targetStudent: StudentRecord) => {
    if (!activeClass || !mergeModalSource) return;
    setMergingSingleStudent(true);
    setMergeSingleError(null);
    setPageError(null);
    setPageNotice(null);
    try {
      const res = await mergeStudentIntoExisting({
        teacherId,
        classroom: activeClass,
        source: {
          studentId: mergeModalSource.studentId,
          fullName: mergeModalSource.fullName,
          studentCode: mergeModalSource.studentCode,
          submissionIds: mergeModalSource.submissionIds,
        },
        target: {
          studentId: targetStudent.id,
          fullName: targetStudent.fullName,
          studentCode: targetStudent.studentCode,
        },
      });
      setMergeModalSource(null);
      setPageNotice(
        `Đã gộp "${mergeModalSource.fullName}" vào "${targetStudent.fullName}"` +
          (targetStudent.studentCode ? ` (${targetStudent.studentCode})` : '') +
          `: chuyển ${res.migratedSubmissions} bài nộp` +
          (res.transferredBonusXp > 0 ? ` và +${res.transferredBonusXp} XP` : '') +
          '.'
      );
    } catch (err) {
      setMergeSingleError(extractFriendlyFirestoreError(err));
    } finally {
      setMergingSingleStudent(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-[0.12em] text-[#8A630D] uppercase">
            Quản lý lớp học
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#0D221D] mt-1">
            Lớp &amp; học sinh
          </h1>
          <p className="text-sm text-[#4A615A] mt-1">
            Tạo lớp, nhập danh sách học sinh và cập nhật số điện thoại phụ huynh.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateClassError(null);
            setShowCreateClass(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F4C3F] border border-[#C89B2B]/40 text-white text-sm font-medium hover:bg-[#0A362C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#E5C665]" />
          <span>Tạo lớp mới</span>
        </button>
      </div>

      {pageError && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-center justify-between gap-3">
          <span>{pageError}</span>
          <button
            type="button"
            onClick={() => setPageError(null)}
            className="text-[#B91C1C] hover:underline shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {pageNotice && (
        <div className="p-3.5 rounded-xl bg-[#EFF7F3] border border-[#C5DDD3] text-xs text-[#0F4C3F] flex items-center justify-between gap-3">
          <span>{pageNotice}</span>
          <button
            type="button"
            onClick={() => setPageNotice(null)}
            className="font-semibold hover:underline shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {(() => {
        const orphanedStats = computeClassScoreStats(submissions, classes, {
          includeEmptyClasses: false,
          rosters: teacherRosters,
        }).filter((r) => !r.classroomId && r.submissionCount > 0 && r.key !== 'unassigned');
        if (orphanedStats.length === 0) return null;
        const totalOrphanSubs = orphanedStats.reduce((sum, r) => sum + r.submissionCount, 0);
        return (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2]/80 border border-[#FECACA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#991B1B]">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">
                  Còn {totalOrphanSubs} bài nộp từ lớp đã xoá trước đây:
                </span>{' '}
                <span>
                  {orphanedStats
                    .map((s) => `Lớp ${s.className} (${s.submissionCount} bài)`)
                    .join(', ')}
                  .
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {confirmCleanOrphans ? (
                <div className="inline-flex items-center gap-2 bg-white border border-[#FCA5A5] rounded-lg px-2.5 py-1 text-xs">
                  <button
                    type="button"
                    disabled={cleaningOrphans}
                    onClick={() => void handleCleanupOrphansInClassesView()}
                    className="font-semibold text-[#B91C1C] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    {cleaningOrphans && <Loader2 className="w-3 h-3 animate-spin" />}
                    <span>
                      {cleaningOrphans
                        ? 'Đang dọn...'
                        : `Xác nhận xoá (${totalOrphanSubs} bài)`}
                    </span>
                  </button>
                  <span className="text-[#FCA5A5]">|</span>
                  <button
                    type="button"
                    disabled={cleaningOrphans}
                    onClick={() => setConfirmCleanOrphans(false)}
                    className="font-medium text-[#4A615A] hover:text-[#0D221D] cursor-pointer"
                  >
                    Huỷ
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCleanOrphans(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Dọn sạch dữ liệu lớp đã xoá</span>
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* PIN reset requests alert from students */}
      {pinResetRequests.length > 0 && (
        <section
          aria-label="Yêu cầu đặt lại mã PIN từ học sinh"
          className="p-4 rounded-2xl bg-[#FDF8EB] border border-[#EAD8A6] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#7A580B]">
              <KeyRound className="w-4 h-4 text-[#B45309] shrink-0" />
              <span className="tabular-nums">
                Có {pinResetRequests.length} học sinh báo quên mã PIN — cần đặt lại
              </span>
            </div>
            <span className="text-[11px] text-[#8A630D]">
              Xoá PIN cũ để HS tự đặt lại khi nộp bài, hoặc cấp PIN 4 số mới trực tiếp.
            </span>
          </div>

          <div className="space-y-2">
            {pinResetRequests.map(({ roster, entry }) => (
              <div
                key={`${roster.joinCode}_${entry.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-white border border-[#EAD8A6]/80 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-[#0D221D]">
                    {entry.fullName}{' '}
                    <span className="font-normal text-[#597169]">
                      · Lớp {roster.className}
                      {entry.studentCode ? ` · Mã HS: ${entry.studentCode}` : ''}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8A630D]">
                    Yêu cầu lúc:{' '}
                    {entry.pinResetRequestedAt
                      ? new Date(entry.pinResetRequestedAt).toLocaleString('vi-VN')
                      : 'Vừa xong'}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={savingPinAction}
                    onClick={() =>
                      void handleQuickClearPin(roster.joinCode, roster.className, entry)
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-[#0F4C3F] font-semibold hover:bg-[#EFF7F3] cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    Xoá PIN (HS tự đặt lại)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPinActionError(null);
                      setTeacherNewPinInput('');
                      setPinModalTarget({
                        joinCode: roster.joinCode,
                        className: roster.className,
                        entryId: entry.id,
                        studentName: entry.fullName,
                        studentCode: entry.studentCode || '',
                        hasPin: Boolean(entry.pinHash),
                        resetRequestedAt: entry.pinResetRequestedAt,
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0F4C3F] text-white font-semibold hover:bg-[#0A362C] cursor-pointer whitespace-nowrap"
                  >
                    Đặt PIN mới (4 số)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Class tabs */}
      {classes.length === 0 ? (
        <div className="bg-white border border-[#DAE5E0] rounded-2xl p-10 text-center space-y-3">
          <Users className="w-8 h-8 text-[#698078] mx-auto" />
          <h2 className="font-serif text-xl font-semibold text-[#0D221D]">
            Chưa có lớp học nào
          </h2>
          <p className="text-sm text-[#4A615A] max-w-md mx-auto">
            Tạo lớp học đầu tiên để bắt đầu quản lý danh sách học sinh và giao đề kiểm tra.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setCreateClassError(null);
                setShowCreateClass(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-medium hover:bg-[#0A362C] cursor-pointer"
            >
              Tạo lớp đầu tiên
            </button>
            <button
              type="button"
              disabled={seedingSample}
              onClick={async () => {
                setSeedingSample(true);
                setPageError(null);
                try {
                  await seedDemoDataForTeacher(teacherId);
                } catch (err) {
                  setPageError(extractFriendlyFirestoreError(err));
                } finally {
                  setSeedingSample(false);
                }
              }}
              className="px-4 py-2 rounded-xl border border-[#CEDCD6] bg-white text-[#0D221D] text-sm font-medium hover:bg-[#F8FAF9] disabled:opacity-60 cursor-pointer"
            >
              {seedingSample ? 'Đang tạo dữ liệu lớp...' : 'Khởi tạo dữ liệu lớp mẫu'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {classes.map((cls) => {
            const isSelected = cls.id === selectedClassId;
            return (
              <div
                key={cls.id}
                onClick={() => setSelectedClassId(cls.id)}
                className={`rounded-2xl p-5 border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-br from-white to-[#EFF7F3] border-[#0F4C3F] ring-1 ring-[#C89B2B]/50'
                    : 'bg-white border-[#DAE5E0] hover:border-[#A8C1B6]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#0D221D]">
                      Lớp {cls.name}
                    </h3>
                    <p className="text-xs text-[#597169] mt-0.5">
                      {cls.subject} · {cls.grade || 'THPT'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditClassModal(cls);
                      }}
                      title="Sửa tên lớp & mã lớp"
                      className="p-1.5 rounded-lg text-[#4A615A] hover:text-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteClassId((prev) => (prev === cls.id ? null : cls.id));
                      }}
                      title="Xoá lớp & toàn bộ dữ liệu lớp"
                      className="p-1.5 rounded-lg text-[#698078] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {confirmDeleteClassId === cls.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-3 p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2 text-xs"
                  >
                    <p className="text-[#991B1B] font-medium leading-snug">
                      Xoá lớp sẽ xoá toàn bộ học sinh, bài đã nộp và thống kê điểm của lớp này.
                    </p>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={deletingClassId === cls.id}
                        onClick={() => setConfirmDeleteClassId(null)}
                        className="px-2.5 py-1 rounded-lg border border-[#DAE5E0] bg-white text-[#4A615A] hover:text-[#0D221D] cursor-pointer"
                      >
                        Huỷ
                      </button>
                      <button
                        type="button"
                        disabled={deletingClassId === cls.id}
                        onClick={() => void handleDeleteClass(cls)}
                        className="px-2.5 py-1 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold inline-flex items-center gap-1 disabled:opacity-60 cursor-pointer"
                      >
                        {deletingClassId === cls.id && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>{deletingClassId === cls.id ? 'Đang xoá...' : 'Xoá hẳn'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-[#EBF1EE] flex items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <div className="text-[#3A524A] font-medium tabular-nums">
                      {isSelected ? students.length : cls.studentCount} học sinh
                    </div>
                    {(() => {
                      const clsRoster = teacherRosters.find(
                        (r) =>
                          r.classId === cls.id ||
                          normalizeJoinCode(r.joinCode) === normalizeJoinCode(cls.joinCode)
                      );
                      const pendingCount = (clsRoster?.studentEntries || []).filter((e) =>
                        Boolean(e.pinResetRequestedAt)
                      ).length;
                      if (pendingCount === 0) return null;
                      return (
                        <div className="text-[11px] font-semibold text-[#B45309] tabular-nums">
                          {pendingCount} HS yêu cầu đặt lại PIN
                        </div>
                      );
                    })()}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyCode(cls.joinCode);
                    }}
                    className="inline-flex items-center gap-1.5 text-[#0F4C3F] font-mono font-medium hover:text-[#8A630D] cursor-pointer"
                  >
                    {copiedCode === cls.joinCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#0F6D4F]" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#8A630D]" />
                        <span>Mã: {cls.joinCode}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Class Roster */}
      {activeClass && (
        <section className="bg-white border border-[#DAE5E0] rounded-2xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0D221D]">
                Danh sách học sinh — Lớp {activeClass.name}
              </h2>
              <div className="text-xs text-[#597169] mt-1 flex flex-wrap items-center gap-2">
                <span>
                  {students.length} học sinh · Môn {activeClass.subject} · Năm học{' '}
                  {activeClass.academicYear}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeClass.joinCode)}
                  className="inline-flex items-center gap-1 font-mono font-semibold text-[#0F4C3F] hover:underline cursor-pointer"
                >
                  {copiedCode === activeClass.joinCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#0F6D4F]" />
                      <span>Đã chép mã {activeClass.joinCode}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#8A630D]" />
                      <span>Mã lớp: {activeClass.joinCode}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditClassModal(activeClass)}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border border-[#CEDCD6] bg-white text-[11px] font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] cursor-pointer"
                  title="Chỉnh sửa tên lớp, môn học hoặc mã lớp"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Sửa mã lớp</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyCode(
                      `${window.location.origin}/?classCode=${encodeURIComponent(activeClass.joinCode)}`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border border-[#EAD8A6] bg-[#FDF8EB] text-[11px] font-semibold text-[#7A580B] hover:bg-[#F9EED2] cursor-pointer"
                  title="Chép đường dẫn để học sinh bấm vào, chọn tên mình và làm bài"
                >
                  <Link2 className="w-3 h-3" />
                  <span>
                    {copiedCode?.includes(`classCode=${encodeURIComponent(activeClass.joinCode)}`)
                      ? 'Đã chép link vào lớp'
                      : 'Chép link vào lớp cho HS'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#698078] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm tên, mã HS, SĐT..."
                  className="pl-9 pr-3.5 py-2 rounded-xl border border-[#CEDCD6] bg-[#F8FAF9] text-sm text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] w-56"
                />
              </div>
              <button
                type="button"
                disabled={mergingDuplicates}
                onClick={() => setConfirmMergeDuplicates((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  duplicatePreview?.hasIssues
                    ? 'bg-[#FDF8EB] border-[#D9A73A] text-[#7A580B] hover:bg-[#F9EED2]'
                    : 'bg-white border-[#CEDCD6] text-[#0F4C3F] hover:bg-[#EFF7F3]'
                }`}
                title="Gom bài nộp và xoá các dòng trùng tên trắng mã về bản ghi chính (ưu tiên mã G...)"
              >
                <GitMerge className="w-4 h-4 shrink-0" />
                <span>Gộp dữ liệu trùng tên</span>
                {duplicatePreview &&
                  (duplicatePreview.redundantRecordCount > 0 ||
                    duplicatePreview.mismatchedSubmissionCount > 0) && (
                    <span className="font-mono text-xs font-bold tabular-nums">
                      ({duplicatePreview.redundantRecordCount + duplicatePreview.mismatchedSubmissionCount})
                    </span>
                  )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportError(null);
                  setShowImportModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-medium hover:bg-[#0A362C] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#E5C665]" />
                <span>Thêm / Nhập danh sách</span>
              </button>
            </div>
          </div>

          {(confirmMergeDuplicates || duplicatePreview?.hasIssues) && (
            <div
              className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                confirmMergeDuplicates
                  ? 'bg-[#FDF8EB] border-[#D9A73A] text-[#664809]'
                  : 'bg-[#FFFBEB] border-[#EAD8A6] text-[#7A580B]'
              }`}
            >
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {duplicatePreview?.hasIssues ? (
                    <>
                      Phát hiện dữ liệu có thể gộp về hồ sơ chính:{' '}
                      <span className="tabular-nums">
                        {duplicatePreview.duplicateNameGroups} nhóm trùng tên (
                        {duplicatePreview.redundantRecordCount} dòng dư) ·{' '}
                        {duplicatePreview.mismatchedSubmissionCount} bài nộp chưa đồng bộ mã chính
                        {duplicatePreview.missingStudentRecordCount > 0
                          ? ` · ${duplicatePreview.missingStudentRecordCount} hồ sơ từ sổ lớp`
                          : ''}
                      </span>
                      .
                    </>
                  ) : (
                    <span>
                      Xác nhận chạy rà soát &amp; gộp dữ liệu trùng tên cho Lớp {activeClass.name}?
                    </span>
                  )}
                </div>
                {duplicatePreview?.sampleDuplicateNames &&
                  duplicatePreview.sampleDuplicateNames.length > 0 && (
                    <div className="text-[11px] text-[#8A630D]">
                      Ví dụ: {duplicatePreview.sampleDuplicateNames.join(', ')}. Thao tác sẽ chuyển toàn bộ bài nộp sang mã chính (ưu tiên mã G...) và xoá dòng trắng mã lặp.
                    </div>
                  )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {confirmMergeDuplicates ? (
                  <>
                    <button
                      type="button"
                      disabled={mergingDuplicates}
                      onClick={() => void handleMergeDuplicatesInActiveClass()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F4C3F] hover:bg-[#0A362C] text-white font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {mergingDuplicates && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>
                        {mergingDuplicates ? 'Đang gộp...' : 'Xác nhận gộp ngay'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={mergingDuplicates}
                      onClick={() => setConfirmMergeDuplicates(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#CEDCD6] bg-white text-[#4A615A] hover:text-[#0D221D] font-medium whitespace-nowrap cursor-pointer"
                    >
                      Huỷ
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={mergingDuplicates}
                    onClick={() => setConfirmMergeDuplicates(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    <span>Gộp ngay về mã chính</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Class Score Summary Strip */}
          {(() => {
            const examFilteredSubs =
              classStatsExamId === 'all'
                ? submissions
                : submissions.filter((s) => s.examId === classStatsExamId);
            const clsStat = computeClassScoreStats(examFilteredSubs, [activeClass], {
              includeEmptyClasses: true,
              rosters: teacherRosters,
            })[0];

            const handleExportActiveClassExcel = () => {
              const reportRows = buildCanonicalClassReportRows(
                activeClass,
                activeRoster,
                students,
                examFilteredSubs
              );
              const selectedExamLabel =
                classStatsExamId === 'all'
                  ? 'Tất cả các đề'
                  : exams.find((ex) => ex.id === classStatsExamId)?.title || 'Đề đã chọn';
              downloadExcelWorkbook(
                `bang_diem_lop_${activeClass.name}`,
                `Bảng điểm tổng hợp Lớp ${activeClass.name} (${selectedExamLabel})`,
                [
                  {
                    title: `Tổng hợp theo danh sách chuẩn (${reportRows.length} học sinh)`,
                    headers: [
                      'STT',
                      'Mã HS',
                      'Họ và tên',
                      'Lớp',
                      'Số lần làm bài',
                      'Điểm TB (/10)',
                      'Cao nhất (/10)',
                      'Gần nhất (/10)',
                      'XP Tuần',
                      'Mục tiêu KPI Tuần',
                      'Trạng thái KPI',
                      'Streak (ngày)',
                      'Điểm chuyên cần (+đ)',
                      'SĐT phụ huynh',
                      'Chi tiết các bài làm',
                    ],
                    rows: reportRows.map((row, rIdx) => {
                      const kpiRow = classKpiByStudentId.get(row.student.id);
                      return [
                        rIdx + 1,
                        row.student.studentCode || '',
                        row.student.fullName,
                        row.className,
                        row.submissionCount,
                        row.avgScore10 !== null ? Number(row.avgScore10.toFixed(2)) : '',
                        row.highestScore10 !== null ? Number(row.highestScore10.toFixed(2)) : '',
                        row.latestScore10 !== null ? Number(row.latestScore10.toFixed(2)) : '',
                        kpiRow ? kpiRow.weeklyXp : 0,
                        kpiRow ? kpiRow.weeklyTarget : normalizeClassWeeklyTarget(activeClass.weeklyXpTarget),
                        kpiRow
                          ? kpiRow.needsMakeup
                            ? `${kpiRow.kpiStatusLabel} (Cần làm bài bù)`
                            : kpiRow.kpiStatusLabel
                          : 'Chưa đạt',
                        kpiRow ? kpiRow.effectiveStreakCount : 0,
                        kpiRow ? kpiRow.convertedAttendanceScore : 0,
                        row.student.parentPhone || '',
                        row.attempts
                          .map((a) => `${a.examTitle}: ${a.score10.toFixed(2)}/10`)
                          .join(' | '),
                      ];
                    }),
                  },
                ]
              );
            };

            return (
              <div className="p-4 rounded-2xl bg-[#F8FAF9] border border-[#E6EEEA] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C3F]">
                    Thống kê điểm lớp {activeClass.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className="inline-flex p-0.5 rounded-lg bg-[#E6EEEA] text-[11px] font-medium"
                      role="group"
                      aria-label="Kiểu hiển thị kết quả làm bài"
                    >
                      {(
                        [
                          { id: 'both', label: 'TB & Từng đề' },
                          { id: 'avg', label: 'Chỉ Điểm TB' },
                          { id: 'per_exam', label: 'Theo từng đề' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setScoreDisplayMode(opt.id)}
                          className={`px-2.5 py-1 rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                            scoreDisplayMode === opt.id
                              ? 'bg-white text-[#0F4C3F] font-semibold shadow-xs'
                              : 'text-[#4A615A] hover:text-[#0D221D]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {exams.length > 0 && (
                      <select
                        value={classStatsExamId}
                        onChange={(e) => setClassStatsExamId(e.target.value)}
                        className="px-3 py-1 rounded-lg border border-[#CEDCD6] bg-white text-xs font-medium text-[#0D221D] focus:outline-none focus:border-[#0F4C3F] max-w-[230px]"
                      >
                        <option value="all">Tất cả các đề</option>
                        {exams.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.title}
                          </option>
                        ))}
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={handleExportActiveClassExcel}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] whitespace-nowrap cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#0F4C3F]" />
                      <span>Xuất bảng điểm (.xls)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-[#DAE5E0]">
                    <div className="text-[#597169]">Số bài đã nộp</div>
                    <div className="font-serif text-xl font-semibold text-[#0D221D] mt-0.5 tabular-nums">
                      {clsStat?.submissionCount || 0} bài
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#EAD8A6]">
                    <div className="text-[#8A630D]">Điểm TB (thang 10)</div>
                    <div className="font-serif text-xl font-semibold text-[#0A362C] mt-0.5 tabular-nums">
                      {clsStat && clsStat.submissionCount > 0
                        ? `${clsStat.avgScore10.toFixed(2)}/10`
                        : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#DAE5E0]">
                    <div className="text-[#597169]">Tỉ lệ đạt (≥ 5,0)</div>
                    <div className="font-serif text-xl font-semibold text-[#0F6D4F] mt-0.5 tabular-nums">
                      {clsStat && clsStat.submissionCount > 0
                        ? `${clsStat.passRate}%`
                        : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#DAE5E0]">
                    <div className="text-[#597169]">Đạt KPI Tuần ({getCurrentWeekWindow().label})</div>
                    <div className="font-serif text-xl font-semibold text-[#0F4C3F] mt-0.5 tabular-nums">
                      {classKpiRows.filter((r) => r.attendanceAchieved).length}/{classKpiRows.length} HS
                    </div>
                  </div>
                </div>

                {/* Per-Class Weekly KPI & Attendance Bonus Quick Settings */}
                <div className="p-3.5 rounded-xl bg-white border border-[#DAE5E0] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[#0D221D]">
                      Cài đặt KPI XP Tuần &amp; Điểm chuyên cần — Lớp {activeClass.name}
                    </div>
                    <div className="text-[11px] text-[#597169]">
                      HS đạt đủ XP tối thiểu trong tuần (T2–CN) tự động nhận trạng thái &ldquo;Đạt chuyên cần&rdquo; và cộng điểm thưởng; thiếu KPI tuần trước sẽ reset Streak và nhắc làm bài bù.
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={savingQuickKpi}
                      onClick={() => void handleSaveQuickKpi(100, Number(quickAttendanceBonus) || 0.5)}
                      className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        Number(quickWeeklyXpTarget) === 100
                          ? 'bg-[#EFF7F3] border-[#0F4C3F] text-[#0F4C3F]'
                          : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#4A615A]'
                      }`}
                    >
                      100 XP (Thường)
                    </button>
                    <button
                      type="button"
                      disabled={savingQuickKpi}
                      onClick={() => void handleSaveQuickKpi(150, Number(quickAttendanceBonus) || 0.5)}
                      className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        Number(quickWeeklyXpTarget) === 150
                          ? 'bg-[#FDF8EB] border-[#C89B2B] text-[#7A580B]'
                          : 'bg-[#F8FAF9] border-[#CEDCD6] text-[#4A615A]'
                      }`}
                    >
                      150 XP (Ôn thi)
                    </button>
                    <label className="inline-flex items-center gap-1.5 text-[#3A524A] font-medium">
                      <span>KPI:</span>
                      <input
                        type="number"
                        min={20}
                        max={2000}
                        step={10}
                        value={quickWeeklyXpTarget}
                        onChange={(e) => setQuickWeeklyXpTarget(e.target.value)}
                        className="w-20 px-2 py-1 rounded-lg border border-[#CEDCD6] font-mono text-xs text-[#0D221D] tabular-nums"
                      />
                      <span>XP</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[#3A524A] font-medium">
                      <span>Thưởng:</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.1}
                        value={quickAttendanceBonus}
                        onChange={(e) => setQuickAttendanceBonus(e.target.value)}
                        className="w-16 px-2 py-1 rounded-lg border border-[#CEDCD6] font-mono text-xs text-[#0D221D] tabular-nums"
                      />
                      <span>đ</span>
                    </label>
                    <button
                      type="button"
                      disabled={savingQuickKpi}
                      onClick={() => void handleSaveQuickKpi()}
                      className="px-3 py-1.5 rounded-lg bg-[#0F4C3F] hover:bg-[#0A362C] text-white font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {savingQuickKpi ? 'Đang lưu...' : 'Lưu KPI lớp'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {extraUnlinkedSubmitters.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-[#FDF8EB] border border-[#EAD8A6] space-y-2 text-xs">
              <div className="font-semibold text-[#664809]">
                Phát hiện {extraUnlinkedSubmitters.length} học sinh đã nộp bài nhưng chưa khớp danh sách Lớp {activeClass.name}:
              </div>
              <div className="flex flex-wrap gap-2">
                {extraUnlinkedSubmitters.map((row) => (
                  <div
                    key={row.student.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E5D39E]"
                  >
                    <span className="font-semibold text-[#0D221D]">{row.student.fullName}</span>
                    {row.student.studentCode && (
                      <span className="font-mono text-[11px] text-[#597169]">
                        ({row.student.studentCode})
                      </span>
                    )}
                    <span className="text-[#597169] tabular-nums">
                      · {row.submissionCount} bài
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMergeSingleError(null);
                        setMergeModalSource({
                          studentId: row.student.id,
                          fullName: row.student.fullName,
                          studentCode: row.student.studentCode,
                          submissionCount: row.submissionCount,
                          submissionIds: row.attempts.map((a) => a.submissionId),
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#0F4C3F] hover:bg-[#0A362C] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <GitMerge className="w-3 h-3 text-[#E5C665]" />
                      <span>Gộp vào HS có sẵn</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredStudents.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#597169]">
              {students.length === 0
                ? 'Lớp chưa có học sinh nào. Nhấn "Thêm / Nhập danh sách" để nhập nhanh.'
                : 'Không tìm thấy học sinh khớp từ khoá.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EBF1EE] text-xs font-semibold text-[#597169] uppercase tracking-wider">
                    <th className="py-3 pr-4">STT</th>
                    <th className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => setStudentSortBy('name')}
                        className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer hover:text-[#0F4C3F] ${
                          studentSortBy === 'name' ? 'text-[#0F4C3F]' : ''
                        }`}
                        title="Sắp xếp theo họ và tên"
                      >
                        <span>Họ và tên</span>
                        {studentSortBy === 'name' && <span aria-hidden="true">↑</span>}
                      </button>
                    </th>
                    <th className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => setStudentSortBy('code')}
                        className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer hover:text-[#0F4C3F] ${
                          studentSortBy === 'code' ? 'text-[#0F4C3F]' : ''
                        }`}
                        title="Sắp xếp theo mã học sinh"
                      >
                        <span>Mã HS</span>
                        {studentSortBy === 'code' && <span aria-hidden="true">↑</span>}
                      </button>
                    </th>
                    <th className="py-3 pr-4">Kết quả làm bài</th>
                    <th className="py-3 pr-4 whitespace-nowrap">XP Tuần</th>
                    <th className="py-3 pr-4 whitespace-nowrap">Trạng thái KPI</th>
                    <th className="py-3 pr-4 whitespace-nowrap">Chuyên cần</th>
                    <th className="py-3 pr-4">Phụ huynh</th>
                    <th className="py-3 pr-4">SĐT phụ huynh</th>
                    <th className="py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF3F0] text-sm">
                  {(() => {
                    const examFilteredSubs =
                      classStatsExamId === 'all'
                        ? submissions
                        : submissions.filter((s) => s.examId === classStatsExamId);
                    const examsById = new Map(exams.map((e) => [e.id, e]));
                    const subsById = new Map(examFilteredSubs.map((s) => [s.id, s]));

                    return filteredStudents.map((stu, idx) => {
                      const perf = computeStudentPerformanceInClass(
                        stu,
                        activeClass,
                        examFilteredSubs
                      );
                      const isExpanded = Boolean(expandedStudentIds[stu.id]);
                      const examIdCounts = new Map<string, number>();
                      perf.attempts.forEach((a) => {
                        examIdCounts.set(a.examId, (examIdCounts.get(a.examId) || 0) + 1);
                      });
                      const examAttemptOrdinal = new Map<string, number>();
                      const maxVisible = scoreDisplayMode === 'per_exam' ? 5 : 3;
                      const visibleAttempts = isExpanded
                        ? perf.attempts
                        : perf.attempts.slice(0, maxVisible);
                      const hiddenCount = perf.attempts.length - visibleAttempts.length;

                      const latestSub = perf.latestSubmissionId
                        ? subsById.get(perf.latestSubmissionId)
                        : undefined;
                      const latestEffort = latestSub
                        ? analyzeSubmissionEffort(latestSub, examsById.get(latestSub.examId))
                        : null;

                      const scoreToneClass = (score10: number) =>
                        score10 >= 6.5
                          ? 'bg-[#EFF7F3] border-[#C5DDD3] text-[#0F4C3F]'
                          : score10 >= 5
                            ? 'bg-[#FDF8EB] border-[#EAD8A6] text-[#8A630D]'
                            : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]';

                      const matchedRosterEntry = activeRoster
                        ? findMatchingEntryInRoster(activeRoster, {
                            rosterEntryId: stu.id,
                            studentCode: stu.studentCode,
                            studentName: stu.fullName,
                          })
                        : null;

                      return (
                        <tr key={stu.id} className="hover:bg-[#F8FAF9] transition-colors align-top">
                          <td className="py-3 pr-4 text-[#597169] tabular-nums">{idx + 1}</td>
                          <td className="py-3 pr-4 font-medium text-[#0D221D]">
                            <div>{stu.fullName}</div>
                            {stu.email && (
                              <div className="text-[11px] font-normal text-[#597169] truncate max-w-[220px]">
                                {stu.email}
                              </div>
                            )}
                            {matchedRosterEntry?.pinResetRequestedAt ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (!activeRoster) return;
                                  setPinActionError(null);
                                  setTeacherNewPinInput('');
                                  setPinModalTarget({
                                    joinCode: activeRoster.joinCode,
                                    className: activeClass.name,
                                    entryId: matchedRosterEntry.id,
                                    studentName: stu.fullName,
                                    studentCode: stu.studentCode || '',
                                    hasPin: Boolean(matchedRosterEntry.pinHash),
                                    resetRequestedAt: matchedRosterEntry.pinResetRequestedAt,
                                  });
                                }}
                                className="mt-0.5 text-[11px] font-semibold text-[#B45309] hover:underline cursor-pointer text-left"
                              >
                                Quên mã PIN — bấm để đặt lại
                              </button>
                            ) : matchedRosterEntry?.pinHash ? (
                              <div className="mt-0.5 text-[11px] font-normal text-[#0F6D4F]">
                                Đã đặt mã PIN 4 số
                              </div>
                            ) : null}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-[#4A615A]">
                            {stu.studentCode || '—'}
                          </td>
                          <td className="py-3 pr-4 text-xs tabular-nums min-w-[230px]">
                            {perf.submissionCount > 0 && perf.avgScore10 !== null ? (
                              <div className="space-y-1.5">
                                {scoreDisplayMode !== 'per_exam' && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`px-2 py-0.5 rounded-md font-semibold border ${scoreToneClass(
                                        perf.avgScore10
                                      )}`}
                                    >
                                      {perf.submissionCount > 1
                                        ? `Điểm TB: ${perf.avgScore10.toFixed(2)}/10`
                                        : classStatsExamId !== 'all'
                                          ? `Điểm đề: ${perf.avgScore10.toFixed(2)}/10`
                                          : `Điểm: ${perf.avgScore10.toFixed(2)}/10`}
                                    </span>

                                    {latestEffort && latestEffort.level !== 'serious' && (
                                      <span
                                        title={latestEffort.reasons.join(' • ')}
                                        className={`px-2 py-0.5 rounded-md border font-semibold ${
                                          latestEffort.level === 'perfunctory'
                                            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                                            : 'bg-[#FDF8EB] border-[#EAD8A6] text-[#8A630D]'
                                        }`}
                                      >
                                        {latestEffort.level === 'perfunctory' ? 'Đối phó' : 'Lưu ý'}
                                      </span>
                                    )}

                                    <span className="text-[#597169]">
                                      ({perf.submissionCount} bài)
                                    </span>

                                    {scoreDisplayMode === 'avg' &&
                                      onOpenSubmission &&
                                      perf.latestSubmissionId && (
                                        <button
                                          type="button"
                                          onClick={() => onOpenSubmission(perf.latestSubmissionId!)}
                                          className="text-[#0F4C3F] font-semibold hover:underline cursor-pointer"
                                        >
                                          Xem gần nhất
                                        </button>
                                      )}
                                  </div>
                                )}

                                {scoreDisplayMode !== 'avg' && (
                                  <div className="space-y-1">
                                    {visibleAttempts.map((att) => {
                                      const exObj = examsById.get(att.examId);
                                      const totalSameExam = examIdCounts.get(att.examId) || 1;
                                      const prevOrd = examAttemptOrdinal.get(att.examId) || 0;
                                      const curOrd = prevOrd + 1;
                                      examAttemptOrdinal.set(att.examId, curOrd);

                                      const subObj = subsById.get(att.submissionId);
                                      const eff = subObj
                                        ? analyzeSubmissionEffort(subObj, exObj)
                                        : null;
                                      const examLabel =
                                        att.examTitle?.trim() || exObj?.title || 'Đề kiểm tra';
                                      const duplicateSuffix =
                                        totalSameExam > 1 ? ` (lần ${totalSameExam - curOrd + 1})` : '';
                                      const showRaw =
                                        att.maxScore > 0 && Math.abs(att.maxScore - 10) > 0.01;

                                      return (
                                        <div
                                          key={att.submissionId}
                                          className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-[#F8FAF9] border border-[#E6EEEA]"
                                        >
                                          <button
                                            type="button"
                                            disabled={!onOpenSubmission}
                                            onClick={() => onOpenSubmission?.(att.submissionId)}
                                            title={`${examLabel}${duplicateSuffix}${
                                              exObj?.examCode ? ` · Mã ${exObj.examCode}` : ''
                                            } — Bấm để xem chi tiết bài làm`}
                                            className="text-left text-[#3A524A] hover:text-[#0F4C3F] hover:underline truncate max-w-[180px] cursor-pointer disabled:cursor-default"
                                          >
                                            {examLabel}
                                            {duplicateSuffix}
                                          </button>

                                          <div className="flex items-center gap-1.5 shrink-0">
                                            {eff && eff.level !== 'serious' && (
                                              <span
                                                title={eff.reasons.join(' • ')}
                                                className={`text-[10px] font-semibold ${
                                                  eff.level === 'perfunctory'
                                                    ? 'text-[#B91C1C]'
                                                    : 'text-[#8A630D]'
                                                }`}
                                              >
                                                {eff.level === 'perfunctory' ? 'Đối phó' : 'Lưu ý'}
                                              </span>
                                            )}
                                            <button
                                              type="button"
                                              disabled={!onOpenSubmission}
                                              onClick={() => onOpenSubmission?.(att.submissionId)}
                                              className={`font-mono font-semibold cursor-pointer disabled:cursor-default ${
                                                att.score10 >= 6.5
                                                  ? 'text-[#0F4C3F]'
                                                  : att.score10 >= 5
                                                    ? 'text-[#8A630D]'
                                                    : 'text-[#B91C1C]'
                                              }`}
                                            >
                                              {att.score10.toFixed(2)}/10
                                            </button>
                                            {showRaw && (
                                              <span className="text-[10px] text-[#6E857D]">
                                                ({formatScore(att.rawScore)}/{formatScore(att.maxScore)})
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}

                                    {hiddenCount > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedStudentIds((prev) => ({
                                            ...prev,
                                            [stu.id]: true,
                                          }))
                                        }
                                        className="text-[11px] font-semibold text-[#0F4C3F] hover:underline cursor-pointer"
                                      >
                                        + Xem thêm {hiddenCount} bài nữa
                                      </button>
                                    )}
                                    {isExpanded && perf.attempts.length > maxVisible && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedStudentIds((prev) => ({
                                            ...prev,
                                            [stu.id]: false,
                                          }))
                                        }
                                        className="text-[11px] text-[#597169] hover:underline cursor-pointer"
                                      >
                                        Thu gọn
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-[#8DA29B]">Chưa nộp bài</span>
                            )}
                          </td>
                          {(() => {
                            const kpiRow = classKpiByStudentId.get(stu.id);
                            const wXp = kpiRow?.weeklyXp ?? 0;
                            const wTarget =
                              kpiRow?.weeklyTarget ??
                              normalizeClassWeeklyTarget(activeClass.weeklyXpTarget);
                            const bonus = kpiRow?.convertedAttendanceScore ?? 0;
                            const statusLabel = kpiRow?.kpiStatusLabel ?? 'Chưa đạt';
                            const statusTone =
                              kpiRow?.kpiStatus === 'exceeded'
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                                : kpiRow?.kpiStatus === 'achieved'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : kpiRow?.kpiStatus === 'close'
                                    ? 'bg-amber-50 border-amber-200 text-[#9A3412]'
                                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]';

                            return (
                              <>
                                <td className="py-3 pr-4 text-xs tabular-nums whitespace-nowrap">
                                  <div className="font-mono font-bold text-[#0D221D]">
                                    {wXp.toLocaleString('vi-VN')} / {wTarget.toLocaleString('vi-VN')} XP
                                  </div>
                                  <div className="text-[11px] text-[#597169]">
                                    Tổng {(kpiRow?.totalXp ?? 0).toLocaleString('vi-VN')} XP
                                  </div>
                                </td>
                                <td className="py-3 pr-4 text-xs whitespace-nowrap">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span
                                      className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusTone}`}
                                    >
                                      {statusLabel}
                                    </span>
                                    {kpiRow?.needsMakeup && (
                                      <span className="px-2 py-0.5 rounded-md bg-[#FEF2F2] border border-[#FCA5A5] text-[10px] font-bold text-[#B91C1C]">
                                        Cần làm bài bù
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-[#597169] mt-0.5 tabular-nums">
                                    Streak: {kpiRow?.effectiveStreakCount ?? 0} ngày
                                  </div>
                                </td>
                                <td className="py-3 pr-4 text-xs whitespace-nowrap tabular-nums">
                                  {kpiRow?.attendanceAchieved ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">
                                      +{bonus}đ · Đạt
                                    </span>
                                  ) : (
                                    <span className="text-[#8DA29B] font-medium">0đ</span>
                                  )}
                                </td>
                              </>
                            );
                          })()}
                      <td className="py-3 pr-4 text-[#3A524A]">
                        {stu.parentName || '—'}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs tabular-nums">
                        {stu.parentPhone ? (
                          <span className="text-[#0D221D]">{stu.parentPhone}</span>
                        ) : (
                          <span className="text-[#8DA29B]">chưa có SĐT</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {activeRoster && matchedRosterEntry && (
                            <button
                              type="button"
                              onClick={() => {
                                setPinActionError(null);
                                setTeacherNewPinInput('');
                                setPinModalTarget({
                                  joinCode: activeRoster.joinCode,
                                  className: activeClass.name,
                                  entryId: matchedRosterEntry.id,
                                  studentName: stu.fullName,
                                  studentCode: stu.studentCode || '',
                                  hasPin: Boolean(matchedRosterEntry.pinHash),
                                  resetRequestedAt: matchedRosterEntry.pinResetRequestedAt,
                                });
                              }}
                              title="Quản lý / Đặt lại mã PIN 4 số"
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                matchedRosterEntry.pinResetRequestedAt
                                  ? 'text-[#B45309] bg-[#FDF8EB] hover:bg-[#F9EED2]'
                                  : 'text-[#4A615A] hover:text-[#0F4C3F] hover:bg-[#EFF7F3]'
                              }`}
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setMergeSingleError(null);
                              setMergeModalSource({
                                studentId: stu.id,
                                fullName: stu.fullName,
                                studentCode: stu.studentCode,
                                email: stu.email,
                                submissionCount: perf.submissionCount,
                                submissionIds: perf.attempts.map((a) => a.submissionId),
                              });
                            }}
                            title="Gộp học sinh này vào một học sinh có sẵn trong lớp"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#CEDCD6] bg-white text-xs font-semibold text-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors cursor-pointer"
                          >
                            <GitMerge className="w-3.5 h-3.5 text-[#8A630D]" />
                            <span>Gộp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditError(null);
                              setEditingStudent(stu);
                              setEditName(stu.fullName);
                              setEditCode(stu.studentCode);
                              setEditPhone(stu.parentPhone);
                              setEditParentName(stu.parentName);
                              setEditEmail(stu.email || '');
                            }}
                            title="Sửa thông tin"
                            className="p-1.5 rounded-lg text-[#4A615A] hover:text-[#0F4C3F] hover:bg-[#EFF7F3] transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(stu)}
                            title="Xoá học sinh"
                            className="p-1.5 rounded-lg text-[#4A615A] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Modal: Create Class */}
      {showCreateClass && (
        <div className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DAE5E0] max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#0D221D]">
                Tạo lớp học mới
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateClass(false)}
                className="p-1.5 rounded-lg text-[#597169] hover:bg-[#EFF7F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateClass} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1.5">
                    Tên lớp *
                  </label>
                  <input
                    type="text"
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="Ví dụ: 12A3"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1.5">
                    Mã lớp (tuỳ chọn)
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={classJoinCode}
                    onChange={(e) => setClassJoinCode(e.target.value.toUpperCase())}
                    placeholder="Để trống sẽ tự tạo"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CEDCD6] text-sm font-mono uppercase focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1.5">
                    Môn học
                  </label>
                  <input
                    type="text"
                    value={classSubject}
                    onChange={(e) => setClassSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1.5">
                    Khối
                  </label>
                  <input
                    type="text"
                    value={classGrade}
                    onChange={(e) => setClassGrade(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1.5">
                    Mục tiêu KPI tuần (XP)
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={2000}
                    step={10}
                    value={createWeeklyXpTarget}
                    onChange={(e) => setCreateWeeklyXpTarget(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CEDCD6] text-sm font-mono focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1.5">
                    Thưởng chuyên cần (+đ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={createAttendanceBonus}
                    onChange={(e) => setCreateAttendanceBonus(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CEDCD6] text-sm font-mono focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
              </div>

              {createClassError && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {createClassError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateClass(false)}
                  className="px-4 py-2 rounded-xl border border-[#CEDCD6] text-sm font-medium text-[#3A524A] hover:bg-[#F8FAF9] cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={creatingClass}
                  className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-medium hover:bg-[#0A362C] disabled:opacity-60 cursor-pointer"
                >
                  {creatingClass ? 'Đang tạo...' : 'Tạo lớp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Import / Add Students */}
      {showImportModal && activeClass && (
        <div className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DAE5E0] max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#0D221D]">
                Thêm học sinh vào lớp {activeClass.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 rounded-lg text-[#597169] hover:bg-[#EFF7F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSingleOrBulk} className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#DAE5E0] space-y-3">
                <div className="text-xs font-semibold text-[#0D221D]">
                  Thêm nhanh 1 học sinh
                </div>
                <input
                  type="text"
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  placeholder="Họ và tên (ví dụ: Nguyễn Văn An)"
                  className="w-full px-3 py-2 rounded-lg border border-[#CEDCD6] bg-white text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={singlePhone}
                    onChange={(e) => setSinglePhone(e.target.value)}
                    placeholder="SĐT phụ huynh"
                    className="w-full px-3 py-2 rounded-lg border border-[#CEDCD6] bg-white text-sm focus:outline-none focus:border-[#0F4C3F]"
                  />
                  <input
                    type="text"
                    value={singleCode}
                    onChange={(e) => setSingleCode(e.target.value)}
                    placeholder="Mã HS (tuỳ chọn)"
                    className="w-full px-3 py-2 rounded-lg border border-[#CEDCD6] bg-white text-sm focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <input
                  type="email"
                  value={singleEmail}
                  onChange={(e) => setSingleEmail(e.target.value)}
                  placeholder="Email Google HS (tuỳ chọn — tự nhận diện khi đăng nhập)"
                  className="w-full px-3 py-2 rounded-lg border border-[#CEDCD6] bg-white text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D221D] mb-1.5">
                  Hoặc dán danh sách nhiều học sinh (mỗi dòng 1 em: Họ tên, SĐT, Mã HS, Email Google)
                </label>
                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'Trần Minh Khang, 0901234567, HS1210, khang@gmail.com\nLê Ngọc Hân, 0912345678, HS1211'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CEDCD6] text-sm font-mono focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>

              {importError && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {importError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#CEDCD6] text-sm font-medium text-[#3A524A] hover:bg-[#F8FAF9] cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={savingStudents}
                  className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-medium hover:bg-[#0A362C] disabled:opacity-60 cursor-pointer"
                >
                  {savingStudents ? 'Đang lưu...' : 'Lưu vào lớp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Student */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DAE5E0] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#0D221D]">
                Cập nhật thông tin học sinh
              </h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-lg text-[#597169] hover:bg-[#EFF7F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  Họ và tên
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  Mã học sinh
                </label>
                <input
                  type="text"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  Tên phụ huynh
                </label>
                <input
                  type="text"
                  value={editParentName}
                  onChange={(e) => setEditParentName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  SĐT phụ huynh
                </label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="09xxxxxxxx"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  Email Google (tự động vào lớp khi đăng nhập)
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="hocsinh@gmail.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>

              {editError && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 rounded-xl border border-[#CEDCD6] text-sm font-medium text-[#3A524A] hover:bg-[#F8FAF9] cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-medium hover:bg-[#0A362C] disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Class & Join Code */}
      {editingClass && (
        <div className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DAE5E0] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.08em] text-[#8A630D] uppercase">
                  Thông tin lớp học
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#0D221D]">
                  Chỉnh sửa lớp &amp; mã lớp
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingClass(null)}
                className="p-1.5 rounded-lg text-[#597169] hover:bg-[#EFF7F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveClassEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  Tên lớp *
                </label>
                <input
                  type="text"
                  required
                  value={editClassName}
                  onChange={(e) => setEditClassName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  Mã lớp (3–20 ký tự không dấu) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  value={editClassJoinCode}
                  onChange={(e) => setEditClassJoinCode(e.target.value.toUpperCase())}
                  placeholder="VD: LY12A1"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#EAD8A6] bg-[#FDF8EB] font-mono text-sm font-semibold uppercase text-[#8A630D] focus:outline-none focus:border-[#0F4C3F]"
                />
                <p className="text-[11px] text-[#597169] mt-1">
                  Mã sau chuẩn hoá:{' '}
                  <strong className="font-mono text-[#0F4C3F]">
                    {normalizeJoinCode(editClassJoinCode) || '—'}
                  </strong>
                  . Học sinh sẽ vào lớp bằng mã mới này.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1">
                    Môn học
                  </label>
                  <input
                    type="text"
                    value={editClassSubject}
                    onChange={(e) => setEditClassSubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1">
                    Khối
                  </label>
                  <input
                    type="text"
                    value={editClassGrade}
                    onChange={(e) => setEditClassGrade(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3A524A] mb-1">
                  Năm học
                </label>
                <input
                  type="text"
                  value={editClassYear}
                  onChange={(e) => setEditClassYear(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm focus:outline-none focus:border-[#0F4C3F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1">
                    Mục tiêu KPI tuần (XP)
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={2000}
                    step={10}
                    value={editWeeklyXpTarget}
                    onChange={(e) => setEditWeeklyXpTarget(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm font-mono focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A524A] mb-1">
                    Thưởng chuyên cần (+đ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={editAttendanceBonus}
                    onChange={(e) => setEditAttendanceBonus(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#CEDCD6] text-sm font-mono focus:outline-none focus:border-[#0F4C3F]"
                  />
                </div>
              </div>

              {editClassError && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {editClassError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 rounded-xl border border-[#CEDCD6] text-sm font-medium text-[#3A524A] hover:bg-[#F8FAF9] cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={savingClassEdit}
                  className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white text-sm font-semibold hover:bg-[#0A362C] disabled:opacity-60 cursor-pointer"
                >
                  {savingClassEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reset or set student 4-digit PIN */}
      {pinModalTarget && (
        <div className="fixed inset-0 z-50 bg-[#082B23]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DAE5E0] max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#0D221D]">
                  Đặt lại Mã PIN 4 số
                </h3>
                <p className="text-xs text-[#597169] mt-0.5">
                  Học sinh: <strong className="text-[#0D221D]">{pinModalTarget.studentName}</strong> · Lớp{' '}
                  <strong>{pinModalTarget.className}</strong>
                  {pinModalTarget.studentCode ? ` · Mã HS: ${pinModalTarget.studentCode}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPinModalTarget(null)}
                className="p-1 rounded-lg text-[#698078] hover:text-[#0D221D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {pinModalTarget.resetRequestedAt && (
              <div className="p-3 rounded-xl bg-[#FDF8EB] border border-[#EAD8A6] text-xs text-[#7A580B]">
                Học sinh đã gửi yêu cầu đặt lại PIN lúc{' '}
                {new Date(pinModalTarget.resetRequestedAt).toLocaleString('vi-VN')}.
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#E6EEEA] space-y-2 text-xs">
              <div className="font-semibold text-[#0D221D]">
                Cách 1: Xoá mã PIN để học sinh tự đặt lại
              </div>
              <p className="text-[#597169]">
                Học sinh sẽ được yêu cầu đặt lại mã PIN 4 số mới ở lần nộp bài tiếp theo.
              </p>
              <button
                type="button"
                disabled={savingPinAction || (!pinModalTarget.hasPin && !pinModalTarget.resetRequestedAt)}
                onClick={() =>
                  void handleQuickClearPin(pinModalTarget.joinCode, pinModalTarget.className, {
                    id: pinModalTarget.entryId || '',
                    studentCode: pinModalTarget.studentCode,
                    fullName: pinModalTarget.studentName,
                  })
                }
                className="px-3.5 py-2 rounded-xl border border-[#CEDCD6] bg-white text-[#0F4C3F] font-semibold hover:bg-[#EFF7F3] cursor-pointer disabled:opacity-50"
              >
                {savingPinAction ? 'Đang xử lý...' : 'Xoá PIN hiện tại'}
              </button>
            </div>

            <form
              onSubmit={handleTeacherSetNewPin}
              className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#E6EEEA] space-y-3 text-xs"
            >
              <div className="font-semibold text-[#0D221D]">
                Cách 2: Giáo viên cấp mã PIN 4 số mới ngay
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={teacherNewPinInput}
                onChange={(e) => {
                  setTeacherNewPinInput(normalizeFourDigitPin(e.target.value));
                  if (pinActionError) setPinActionError(null);
                }}
                placeholder="Nhập 4 chữ số mới (VD: 1234)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CEDCD6] bg-white font-mono text-base tracking-[0.3em] text-[#0D221D] tabular-nums focus:outline-none focus:border-[#0F4C3F]"
              />
              {pinActionError && (
                <div className="text-xs font-medium text-[#B91C1C]">
                  {pinActionError}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPinModalTarget(null)}
                  className="px-3.5 py-2 rounded-xl border border-[#CEDCD6] bg-white text-[#3A524A] font-medium hover:bg-[#F8FAF9] cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={savingPinAction}
                  className="px-4 py-2 rounded-xl bg-[#0F4C3F] text-white font-semibold hover:bg-[#0A362C] disabled:opacity-60 cursor-pointer"
                >
                  {savingPinAction ? 'Đang lưu...' : 'Lưu mã PIN mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeClass && mergeModalSource && (
        <MergeStudentModal
          classroom={activeClass}
          source={mergeModalSource}
          targets={mergeTargetCandidates}
          merging={mergingSingleStudent}
          error={mergeSingleError}
          onClose={() => !mergingSingleStudent && setMergeModalSource(null)}
          onConfirm={handleConfirmSingleStudentMerge}
        />
      )}
    </div>
  );
}
