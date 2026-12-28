import type { Exam } from '../types';

export type ExamRunMode = 'exam' | 'practice';

export const PRACTICE_MODE_BANNER_TEXT =
  'CHẾ ĐỘ LUYỆN TẬP – KHÔNG TÍNH ĐIỂM KIỂM TRA';

export const PRACTICE_XP_PER_CORRECT = 2;
export const PRACTICE_XP_PER_ATTEMPT_CAP = 15;
export const PRACTICE_XP_DAILY_CAP = 60;
export const PRACTICE_MIN_SCORE_FOR_XP = 4.0;
export const PRACTICE_MIN_DURATION_SECONDS_FOR_XP = 15;

export type ExamBlockReason =
  | 'unpublished'
  | 'locked'
  | 'deadline_passed'
  | 'attempts_exhausted'
  | 'wrong_class';

export interface ExamAvailabilityStatus {
  canTakeExam: boolean;
  canPractice: boolean;
  primaryReason: ExamBlockReason | null;
  reasons: ExamBlockReason[];
  badgeLabel: string;
  message: string;
  officialAttemptsUsed: number;
  maxAttempts: number | null;
  deadlineAt: string | null;
  deadlineMs: number | null;
  isDeadlinePassed: boolean;
  isLocked: boolean;
}

export function formatExamDeadlineVi(deadlineAt: string | null | undefined): string {
  if (!deadlineAt) return '';
  const ms = Date.parse(deadlineAt);
  if (!Number.isFinite(ms)) return '';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString('vi-VN');
  }
}

export function getExamAvailabilityStatus(
  exam: Exam,
  options: {
    officialAttemptsUsed?: number;
    isWrongClass?: boolean;
    nowMs?: number;
  } = {}
): ExamAvailabilityStatus {
  const nowMs = options.nowMs ?? Date.now();
  const officialAttemptsUsed = Math.max(
    0,
    Math.floor(options.officialAttemptsUsed ?? 0)
  );
  const maxAttempts =
    typeof exam.maxAttempts === 'number' &&
    Number.isFinite(exam.maxAttempts) &&
    exam.maxAttempts >= 1
      ? Math.floor(exam.maxAttempts)
      : null;

  const deadlineAt =
    typeof exam.deadlineAt === 'string' && exam.deadlineAt.trim()
      ? exam.deadlineAt.trim()
      : null;
  const parsedDeadline = deadlineAt ? Date.parse(deadlineAt) : NaN;
  const deadlineMs = Number.isFinite(parsedDeadline) ? parsedDeadline : null;
  const isDeadlinePassed = deadlineMs !== null && nowMs > deadlineMs;
  const isLocked = Boolean(exam.examLocked);
  const isAttemptsExhausted =
    maxAttempts !== null && officialAttemptsUsed >= maxAttempts;

  const reasons: ExamBlockReason[] = [];
  if (!exam.isPublished) reasons.push('unpublished');
  if (isLocked) reasons.push('locked');
  if (isDeadlinePassed) reasons.push('deadline_passed');
  if (isAttemptsExhausted) reasons.push('attempts_exhausted');
  if (options.isWrongClass) reasons.push('wrong_class');

  const primaryReason = reasons[0] ?? null;
  const totalQuestions = Math.max(
    Array.isArray(exam.questions) ? exam.questions.length : 0,
    exam.questionCount || 0
  );
  const canTakeExam = reasons.length === 0;
  const canPractice = totalQuestions > 0;

  let badgeLabel = 'Đang mở';
  let message =
    maxAttempts !== null
      ? `Chế độ Kiểm tra đang mở (còn ${Math.max(0, maxAttempts - officialAttemptsUsed)}/${maxAttempts} lượt).`
      : 'Chế độ Kiểm tra đang mở.';

  if (primaryReason === 'unpublished') {
    badgeLabel = 'Bản nháp';
    message = 'Đề chưa mở chế độ Kiểm tra chính thức. Bạn vẫn có thể luyện tập toàn bộ câu hỏi.';
  } else if (primaryReason === 'locked') {
    badgeLabel = 'Đã khóa KT';
    message =
      'Giáo viên đã khóa chế độ Kiểm tra cho đề này. Bạn vẫn có thể bấm «Luyện tập đề này» để ôn tập toàn bộ câu hỏi.';
  } else if (primaryReason === 'deadline_passed') {
    badgeLabel = 'Quá hạn';
    message = `Đề đã quá hạn nộp Kiểm tra chính thức (${formatExamDeadlineVi(deadlineAt)}). Bạn vẫn có thể luyện tập toàn bộ câu hỏi.`;
  } else if (primaryReason === 'attempts_exhausted') {
    badgeLabel = `Hết lượt (${officialAttemptsUsed}/${maxAttempts})`;
    message = `Bạn đã dùng hết ${officialAttemptsUsed}/${maxAttempts} lượt Kiểm tra chính thức. Bạn vẫn có thể luyện tập lại toàn bộ câu hỏi.`;
  } else if (primaryReason === 'wrong_class') {
    badgeLabel = 'Ngoài lớp giao';
    message =
      'Đề này không giao Kiểm tra cho lớp của bạn, nhưng bạn vẫn có thể luyện tập để ôn kiến thức.';
  }

  return {
    canTakeExam,
    canPractice,
    primaryReason,
    reasons,
    badgeLabel,
    message,
    officialAttemptsUsed,
    maxAttempts,
    deadlineAt,
    deadlineMs,
    isDeadlinePassed,
    isLocked,
  };
}

export interface PracticeXpCalcResult {
  rawXp: number;
  cappedByAttempt: number;
  xpToAward: number;
  dailyRemainingBefore: number;
  dailyRemainingAfter: number;
  blockedReason: 'too_fast' | 'low_score' | 'no_correct' | 'daily_cap' | null;
}

export function computeCappedPracticeXp(params: {
  correctCount: number;
  totalQuestions: number;
  score10: number;
  dailyPracticeXpUsed: number;
  durationSeconds?: number;
}): PracticeXpCalcResult {
  const safeCorrect = Math.max(0, Math.floor(params.correctCount || 0));
  const safeTotal = Math.max(0, Math.floor(params.totalQuestions || 0));
  const safeScore = Number.isFinite(params.score10) ? params.score10 : 0;
  const used = Math.max(0, Math.round(params.dailyPracticeXpUsed || 0));
  const dailyRemainingBefore = Math.max(0, PRACTICE_XP_DAILY_CAP - used);

  if (
    typeof params.durationSeconds === 'number' &&
    params.durationSeconds < PRACTICE_MIN_DURATION_SECONDS_FOR_XP &&
    safeTotal >= 3
  ) {
    return {
      rawXp: 0,
      cappedByAttempt: 0,
      xpToAward: 0,
      dailyRemainingBefore,
      dailyRemainingAfter: dailyRemainingBefore,
      blockedReason: 'too_fast',
    };
  }

  if (safeCorrect <= 0) {
    return {
      rawXp: 0,
      cappedByAttempt: 0,
      xpToAward: 0,
      dailyRemainingBefore,
      dailyRemainingAfter: dailyRemainingBefore,
      blockedReason: 'no_correct',
    };
  }

  if (safeScore < PRACTICE_MIN_SCORE_FOR_XP) {
    return {
      rawXp: 0,
      cappedByAttempt: 0,
      xpToAward: 0,
      dailyRemainingBefore,
      dailyRemainingAfter: dailyRemainingBefore,
      blockedReason: 'low_score',
    };
  }

  const rawXp = safeCorrect * PRACTICE_XP_PER_CORRECT;
  const cappedByAttempt = Math.min(rawXp, PRACTICE_XP_PER_ATTEMPT_CAP);
  if (dailyRemainingBefore <= 0) {
    return {
      rawXp,
      cappedByAttempt,
      xpToAward: 0,
      dailyRemainingBefore: 0,
      dailyRemainingAfter: 0,
      blockedReason: 'daily_cap',
    };
  }

  const xpToAward = Math.min(cappedByAttempt, dailyRemainingBefore);
  return {
    rawXp,
    cappedByAttempt,
    xpToAward,
    dailyRemainingBefore,
    dailyRemainingAfter: Math.max(0, dailyRemainingBefore - xpToAward),
    blockedReason: null,
  };
}

export type ExamOpenMode = 'exam_and_practice' | 'practice_only' | 'draft';

export function resolveExamOpenMode(exam: {
  isPublished?: boolean;
  examLocked?: boolean;
}): ExamOpenMode {
  if (!exam.isPublished) return 'draft';
  if (exam.examLocked) return 'practice_only';
  return 'exam_and_practice';
}

export function examOpenModeToFlags(mode: ExamOpenMode): {
  isPublished: boolean;
  examLocked: boolean;
} {
  if (mode === 'draft') {
    return { isPublished: false, examLocked: false };
  }
  if (mode === 'practice_only') {
    return { isPublished: true, examLocked: true };
  }
  return { isPublished: true, examLocked: false };
}

export function toVietnamDatetimeLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date(ms));
    const map: Record<string, string> = {};
    parts.forEach((p) => {
      if (p.type !== 'literal') map[p.type] = p.value;
    });
    const hh = map.hour === '24' ? '00' : map.hour;
    return `${map.year}-${map.month}-${map.day}T${hh}:${map.minute}`;
  } catch {
    return '';
  }
}

export function parseVietnamDatetimeLocalInput(value: string): {
  iso: string | null;
  error: string | null;
} {
  const trimmed = value.trim();
  if (!trimmed) return { iso: null, error: null };
  const candidate = trimmed.includes('+') ? trimmed : `${trimmed}:00+07:00`;
  const ms = Date.parse(candidate);
  if (!Number.isFinite(ms)) {
    return { iso: null, error: 'Hạn nộp bài chưa đúng định dạng ngày/giờ.' };
  }
  return { iso: new Date(ms).toISOString(), error: null };
}

export function parseMaxAttemptsInput(value: string): {
  maxAttempts: number | null;
  error: string | null;
} {
  const trimmed = value.trim();
  if (!trimmed) return { maxAttempts: null, error: null };
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 99 || !Number.isInteger(parsed)) {
    return {
      maxAttempts: null,
      error: 'Số lượt làm Kiểm tra tối đa phải là số nguyên từ 1 đến 99.',
    };
  }
  return { maxAttempts: parsed, error: null };
}

