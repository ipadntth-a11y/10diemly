import type { ClassRoster, Classroom, Exam } from '../types';

export type GradeKey = '10' | '11' | '12';

export const GRADE_LEVEL_OPTIONS: Array<{
  key: GradeKey;
  label: string;
  shortLabel: string;
}> = [
  { key: '10', label: 'Khối 10', shortLabel: 'Lớp 10' },
  { key: '11', label: 'Khối 11', shortLabel: 'Lớp 11' },
  { key: '12', label: 'Khối 12', shortLabel: 'Lớp 12' },
];

function normalizeClassLabel(val: string | undefined | null): string {
  return (val ?? '')
    .trim()
    .toLowerCase()
    .replace(/^lớp\s+/i, '')
    .replace(/\s+/g, ' ');
}

/**
 * Normalizes strings like "Khối 12", "Lớp 10", "11", "Vật lí 12", "10A1", "LY12A1"
 * into canonical grade keys ('10' | '11' | '12').
 * Deliberately ignores auto-generated "D10_..." exam codes (which mean "Điểm 10").
 */
export function normalizeGradeKey(raw: string | undefined | null): GradeKey | null {
  const s = (raw ?? '').trim().toLowerCase();
  if (!s) return null;

  // Ignore auto-generated D10_ prefix or brand name "Điểm 10" (not Grade 10)
  const sanitized = s
    .replace(/\bd10_[a-z0-9_-]*/gi, '')
    .replace(/điểm\s*10|diem\s*10/gi, '')
    .trim();
  if (!sanitized) return null;

  // Direct grade prefix or class name like "khối 10", "lớp 11", "12a1", "12g4", "10c2"
  const direct = sanitized.match(/^(?:kh[ốo]i|l[ớo]p)?\s*(10|11|12)(?:\b|[a-z])/i);
  if (direct) return direct[1] as GradeKey;

  // Subject + grade, e.g. "vật lí 12", "toán 11", "hóa 10"
  const subj = sanitized.match(
    /(?:v[ậa]t\s*l[íiy]|to[áa]n|h[óo]a|sinh|anh|v[ăa]n|khtn|vl|ly)\s*(10|11|12)(?:\b|[a-z])/i
  );
  if (subj) return subj[1] as GradeKey;

  // Class / track code with prefix letters before grade, e.g. "TN12", "K12", "A12", "12TN1", "VL11A1"
  const embedded = sanitized.match(/(?:^|[^0-9])(10|11|12)(?:$|[^0-9])/i);
  if (embedded) return embedded[1] as GradeKey;

  return null;
}

export function formatGradeLabel(gradeKey: GradeKey | string | null | undefined): string {
  const norm = normalizeGradeKey(gradeKey);
  if (norm === '10') return 'Khối 10';
  if (norm === '11') return 'Khối 11';
  if (norm === '12') return 'Khối 12';
  return 'Chưa phân khối';
}

export function inferClassGrade(cls: {
  grade?: string;
  name?: string;
  subject?: string;
}): GradeKey | null {
  return (
    normalizeGradeKey(cls.grade) ||
    normalizeGradeKey(cls.name) ||
    normalizeGradeKey(cls.subject)
  );
}

export function inferRosterGrade(
  roster: Pick<ClassRoster, 'classId' | 'className' | 'subject' | 'joinCode'>,
  classes: Classroom[] = []
): GradeKey | null {
  const matchedClass = classes.find(
    (c) =>
      (roster.classId && c.id === roster.classId) ||
      normalizeClassLabel(c.name) === normalizeClassLabel(roster.className)
  );
  if (matchedClass) {
    const fromClass = inferClassGrade(matchedClass);
    if (fromClass) return fromClass;
  }
  return (
    normalizeGradeKey(roster.className) ||
    normalizeGradeKey(roster.subject) ||
    normalizeGradeKey(roster.joinCode)
  );
}

export function inferExamGrade(
  exam: Pick<
    Exam,
    'grade' | 'title' | 'subject' | 'topic' | 'examCode' | 'assignedClassIds' | 'assignedClassNames'
  >,
  classes: Classroom[] = []
): GradeKey | null {
  // 1. Explicit exam.grade field takes precedence
  const explicit = normalizeGradeKey(exam.grade);
  if (explicit) return explicit;

  // 2. If assigned classes all belong to one grade, infer that grade
  const ids = Array.isArray(exam.assignedClassIds) ? exam.assignedClassIds : [];
  const names = Array.isArray(exam.assignedClassNames) ? exam.assignedClassNames : [];
  const classGrades = new Set<GradeKey>();
  const byId = new Map(classes.map((c) => [c.id, c]));
  ids.forEach((id) => {
    const cls = byId.get(id);
    const g = cls ? inferClassGrade(cls) : null;
    if (g) classGrades.add(g);
  });
  names.forEach((n) => {
    const g = normalizeGradeKey(n);
    if (g) classGrades.add(g);
  });
  if (classGrades.size === 1) {
    return Array.from(classGrades)[0];
  }

  // 3. Infer from subject / title / topic / examCode
  const fromSubject = normalizeGradeKey(exam.subject);
  if (fromSubject) return fromSubject;

  const titleAndTopic = `${exam.title || ''} ${exam.topic || ''}`;
  const explicitCue = titleAndTopic.match(
    /(?:kh[ốo]i|l[ớo]p|v[ậa]t\s*l[íiy]|chương\s*trình|vl|hk\s*[12]?|gk\s*[12]?|ck\s*[12]?)\s*(10|11|12)\b/i
  );
  if (explicitCue) return explicitCue[1] as GradeKey;

  const fromCode = normalizeGradeKey(exam.examCode);
  if (fromCode) return fromCode;

  // Avoid matching "10 câu", "10 phút", "10 điểm"
  const looseMatch = titleAndTopic.match(
    /\b(10|11|12)\b(?!\s*(?:câu|phút|điểm|đ|%|lần|bài|chương|tiết))/i
  );
  if (looseMatch) return looseMatch[1] as GradeKey;

  return null;
}

export function isExamRestrictedToClasses(
  exam: Pick<Exam, 'assignedClassIds' | 'assignedClassNames'>
): boolean {
  return (
    (Array.isArray(exam.assignedClassIds) && exam.assignedClassIds.length > 0) ||
    (Array.isArray(exam.assignedClassNames) && exam.assignedClassNames.length > 0)
  );
}

export function resolveAssignedClassLabels(
  exam: Pick<Exam, 'assignedClassIds' | 'assignedClassNames'>,
  classes: Classroom[] = []
): string[] {
  const ids = Array.isArray(exam.assignedClassIds) ? exam.assignedClassIds : [];
  const names = Array.isArray(exam.assignedClassNames) ? exam.assignedClassNames : [];
  if (ids.length === 0 && names.length === 0) return [];

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const resolved = ids.map((id, idx) => classMap.get(id) || names[idx] || id).filter(Boolean);
  if (resolved.length > 0) {
    return Array.from(new Set(resolved));
  }
  return Array.from(new Set(names.filter(Boolean)));
}

/**
 * Checks if an exam is assigned to the target class.
 * When `strict: true` (default for students), exams with NO assigned classes are NOT visible.
 */
export function isExamAssignedToClass(
  exam: Pick<Exam, 'assignedClassIds' | 'assignedClassNames'>,
  target: { classId?: string; className?: string },
  options: { strict?: boolean } = {}
): boolean {
  const strict = options.strict ?? false;
  if (!isExamRestrictedToClasses(exam)) {
    return !strict;
  }

  const ids = Array.isArray(exam.assignedClassIds) ? exam.assignedClassIds : [];
  const names = Array.isArray(exam.assignedClassNames) ? exam.assignedClassNames : [];

  if (target.classId && ids.includes(target.classId)) {
    return true;
  }

  const targetKey = normalizeClassLabel(target.className);
  if (targetKey && names.some((n) => normalizeClassLabel(n) === targetKey)) {
    return true;
  }

  return false;
}

export function examMatchesGradeFilter(
  exam: Pick<
    Exam,
    'grade' | 'title' | 'subject' | 'topic' | 'examCode' | 'assignedClassIds' | 'assignedClassNames'
  >,
  gradeFilter: GradeKey | 'all' | 'unclassified',
  classes: Classroom[] = []
): boolean {
  if (gradeFilter === 'all') return true;
  const inferred = inferExamGrade(exam, classes);
  if (gradeFilter === 'unclassified') return inferred === null;
  return inferred === gradeFilter;
}
