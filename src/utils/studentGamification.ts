import { ALL_THEORY_CHAPTERS } from '../data/physicsTheoryCurriculum';
import type { StudentJournalEntry, Submission } from '../types';
import { markStreakActivityToday } from './dailyStreak';

export const MASTERED_THEORY_STORAGE_KEY = 'diem10_theory_mastered_forms_v1';
export const THEORY_UPDATED_EVENT = 'diem10-theory-updated';
export const SOLVED_LAB_STORAGE_KEY = 'diem10_lab_solved_questions_v1';
export const COMPLETED_WORKSHEET_STORAGE_KEY = 'diem10_lab_completed_worksheets_v1';
export const WORKSHEET_XP_REWARD = 30;
export const LAB_UPDATED_EVENT = 'diem10-lab-updated';
export const CONQUERED_QUESTIONS_STORAGE_KEY = 'diem10_conquered_questions_v1';
export const CONQUERED_QUESTIONS_UPDATED_EVENT = 'diem10-conquered-questions-updated';

// Mốc thời gian áp dụng công thức XP mới (chống cày XP ảo).
// Mọi bài nộp trước thời điểm này trên Firestore giữ nguyên mức XP cũ và quy đổi lại cấp độ theo thang 8 cấp mới.
export const XP_V2_CUTOFF_ISO = '2026-12-10T12:17:00.000Z';
const XP_V2_CUTOFF_MS = Date.parse(XP_V2_CUTOFF_ISO);

export interface RankTier {
  level: number;
  title: string;
  minXp: number;
  tagline: string;
  badgeBgClass: string;
  badgeBorderClass: string;
  badgeTextClass: string;
  barColorClass: string;
  accentHex: string;
}

export const STUDENT_RANK_TIERS: RankTier[] = [
  {
    level: 1,
    title: 'Tân Binh Vật Lí',
    minXp: 0,
    tagline: 'Khởi đầu hành trình khám phá quy luật tự nhiên suốt năm học',
    badgeBgClass: 'bg-slate-100',
    badgeBorderClass: 'border-slate-300',
    badgeTextClass: 'text-slate-800',
    barColorClass: 'bg-slate-600',
    accentHex: '#475569',
  },
  {
    level: 2,
    title: 'Học Giả Nhiệt Học',
    minXp: 300,
    tagline: 'Nắm vững nền tảng lí thuyết & quy đổi chuẩn SI',
    badgeBgClass: 'bg-orange-50',
    badgeBorderClass: 'border-orange-300',
    badgeTextClass: 'text-orange-900',
    barColorClass: 'bg-orange-600',
    accentHex: '#EA580C',
  },
  {
    level: 3,
    title: 'Kĩ Sư Khí Động',
    minXp: 800,
    tagline: 'Thành thạo định luật chất khí & rèn luyện đều đặn mỗi tuần',
    badgeBgClass: 'bg-sky-50',
    badgeBorderClass: 'border-sky-300',
    badgeTextClass: 'text-sky-900',
    barColorClass: 'bg-sky-600',
    accentHex: '#0284C7',
  },
  {
    level: 4,
    title: 'Bậc Thầy Điện Từ',
    minXp: 1500,
    tagline: 'Tư duy sắc bén qua nhiều bài kiểm tra đạt điểm từ khá trở lên',
    badgeBgClass: 'bg-indigo-50',
    badgeBorderClass: 'border-indigo-300',
    badgeTextClass: 'text-indigo-900',
    barColorClass: 'bg-indigo-600',
    accentHex: '#4F46E5',
  },
  {
    level: 5,
    title: 'Nhà Vật Lí Hạt Nhân',
    minXp: 2500,
    tagline: 'Bản lĩnh toàn diện từ lí thuyết đến vận dụng giải đề thực chiến',
    badgeBgClass: 'bg-violet-50',
    badgeBorderClass: 'border-violet-300',
    badgeTextClass: 'text-violet-900',
    barColorClass: 'bg-violet-600',
    accentHex: '#7C3AED',
  },
  {
    level: 6,
    title: 'Chuyên Gia Quang Sóng',
    minXp: 4000,
    tagline: 'Kiên trì bền bỉ xuyên suốt học kì với phong độ ổn định',
    badgeBgClass: 'bg-teal-50',
    badgeBorderClass: 'border-teal-300',
    badgeTextClass: 'text-teal-950',
    barColorClass: 'bg-teal-600',
    accentHex: '#0D9488',
  },
  {
    level: 7,
    title: 'Học Bá Điểm 10',
    minXp: 6000,
    tagline: 'Tinh hoa Vật lí THPT, dẫn đầu tinh thần tự học toàn diện',
    badgeBgClass: 'bg-amber-50',
    badgeBorderClass: 'border-amber-400',
    badgeTextClass: 'text-amber-950',
    barColorClass: 'bg-amber-500',
    accentHex: '#D97706',
  },
  {
    level: 8,
    title: 'Kì Tài Vật Lí',
    minXp: 8500,
    tagline: 'Đỉnh cao tri thức trọn năm học — Huyền thoại phòng thi',
    badgeBgClass: 'bg-emerald-50',
    badgeBorderClass: 'border-emerald-500',
    badgeTextClass: 'text-emerald-950',
    barColorClass: 'bg-emerald-600',
    accentHex: '#059669',
  },
];

export interface StudentHonorBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
  toneClass: string;
}

export interface EntryXpBreakdown {
  xp: number;
  reasons: string[];
  isLegacy?: boolean;
  isRedoReduced?: boolean;
  isDoubleXp?: boolean;
}

export interface CalculateEntryXpOptions {
  submission?: Submission;
  priorBestScore10?: number;
  doubleXpApplied?: boolean;
}

export interface StudentProgressionSummary {
  totalXp: number;
  theoryXp: number;
  labXp: number;
  examXp: number;
  solvedLabCount: number;
  completedWorksheetCount: number;
  conqueredQuestionsCount: number;
  masteredFormsCount: number;
  totalFormsCount: number;
  completedChaptersCount: number;
  totalChaptersCount: number;
  currentRank: RankTier;
  nextRank: RankTier | null;
  xpIntoLevel: number;
  xpNeededForNext: number;
  levelProgressPct: number;
  badges: StudentHonorBadge[];
  unlockedBadgesCount: number;
  perEntryXp: Record<string, EntryXpBreakdown>;
}

export function loadMasteredFormIds(): Set<string> {
  try {
    const raw = localStorage.getItem(MASTERED_THEORY_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

export function saveMasteredFormIds(ids: Set<string>): void {
  try {
    localStorage.setItem(MASTERED_THEORY_STORAGE_KEY, JSON.stringify(Array.from(ids)));
    if (ids.size > 0) {
      markStreakActivityToday();
    }
    window.dispatchEvent(new CustomEvent(THEORY_UPDATED_EVENT));
  } catch {
    // Ignore storage error
  }
}

export function loadSolvedLabIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SOLVED_LAB_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

export function saveSolvedLabIds(ids: Set<string>): void {
  try {
    localStorage.setItem(SOLVED_LAB_STORAGE_KEY, JSON.stringify(Array.from(ids)));
    if (ids.size > 0) {
      markStreakActivityToday();
    }
    window.dispatchEvent(new CustomEvent(LAB_UPDATED_EVENT));
  } catch {
    // Ignore storage error
  }
}

export function loadCompletedWorksheetIds(): Set<string> {
  try {
    const raw = localStorage.getItem(COMPLETED_WORKSHEET_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

export function saveCompletedWorksheetIds(ids: Set<string>): void {
  try {
    localStorage.setItem(COMPLETED_WORKSHEET_STORAGE_KEY, JSON.stringify(Array.from(ids)));
    if (ids.size > 0) {
      markStreakActivityToday();
    }
    window.dispatchEvent(new CustomEvent(LAB_UPDATED_EVENT));
  } catch {
    // Ignore storage error
  }
}

export function loadConqueredQuestionKeys(): Set<string> {
  try {
    const raw = localStorage.getItem(CONQUERED_QUESTIONS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

export function recordConqueredQuestions(keys: string[]): void {
  if (!Array.isArray(keys) || keys.length === 0) return;
  try {
    const existing = loadConqueredQuestionKeys();
    let changed = false;
    for (const k of keys) {
      const clean = String(k || '').trim();
      if (clean && !existing.has(clean)) {
        existing.add(clean);
        changed = true;
      }
    }
    if (changed) {
      localStorage.setItem(
        CONQUERED_QUESTIONS_STORAGE_KEY,
        JSON.stringify(Array.from(existing).slice(-800))
      );
      markStreakActivityToday();
      window.dispatchEvent(new CustomEvent(CONQUERED_QUESTIONS_UPDATED_EVENT));
    }
  } catch {
    // Ignore storage error
  }
}

export function calculateTheoryXp(masteredIds: Set<string>): {
  theoryXp: number;
  masteredFormsCount: number;
  totalFormsCount: number;
  completedChaptersCount: number;
  totalChaptersCount: number;
} {
  let totalFormsCount = 0;
  let masteredFormsCount = 0;
  let completedChaptersCount = 0;

  for (const ch of ALL_THEORY_CHAPTERS) {
    const chFormIds = ch.topics.flatMap((t) => t.forms.map((f) => f.id));
    totalFormsCount += chFormIds.length;
    const chDone = chFormIds.filter((id) => masteredIds.has(id)).length;
    masteredFormsCount += chDone;
    if (chFormIds.length > 0 && chDone === chFormIds.length) {
      completedChaptersCount += 1;
    }
  }

  const theoryXp = masteredFormsCount * 25 + completedChaptersCount * 50;
  return {
    theoryXp,
    masteredFormsCount,
    totalFormsCount,
    completedChaptersCount,
    totalChaptersCount: ALL_THEORY_CHAPTERS.length,
  };
}

export function calculateLegacyEntryXp(entry: StudentJournalEntry): EntryXpBreakdown {
  if (entry.effortLevel === 'perfunctory') {
    return {
      xp: 0,
      reasons: ['Lượt làm nhanh giúp bạn làm quen đề — dành thêm thời gian suy nghĩ để tích luỹ XP nhé'],
      isLegacy: true,
    };
  }

  let xp = 20;
  const reasons: string[] = ['+20 XP hoàn thành bài (tích luỹ trước cập nhật)'];

  if (entry.score10 >= 9.0) {
    xp += 80;
    reasons.push('+80 XP điểm Xuất sắc (≥ 9,0)');
  } else if (entry.score10 >= 8.0) {
    xp += 60;
    reasons.push('+60 XP điểm Giỏi (≥ 8,0)');
  } else if (entry.score10 >= 6.5) {
    xp += 40;
    reasons.push('+40 XP điểm Khá (≥ 6,5)');
  } else if (entry.score10 >= 5.0) {
    xp += 20;
    reasons.push('+20 XP điểm Đạt (≥ 5,0)');
  }

  if (entry.effortLevel === 'serious') {
    xp += 25;
    reasons.push('+25 XP thái độ Nghiêm túc');
  }

  const hasTeacherComment = (entry.teacherComment || '').trim().length > 0;
  const hasAiReview = Boolean(entry.aiReview?.overallComment?.trim());
  if (hasTeacherComment || (hasAiReview && entry.score10 >= 6.5)) {
    xp += 20;
    reasons.push(
      hasTeacherComment ? '+20 XP có đánh giá của Giáo viên' : '+20 XP có nhận xét tích cực từ AI'
    );
  }

  if (entry.violationCount === 0 && entry.score10 >= 8.0) {
    xp += 15;
    reasons.push('+15 XP trung thực & không thoát màn hình');
  }

  return { xp, reasons, isLegacy: true };
}

function resolveCorrectQuestionCount(
  entry: StudentJournalEntry,
  submission?: Submission
): number {
  if (submission && Array.isArray(submission.answers) && submission.answers.length > 0) {
    return submission.answers.reduce((count, ans) => {
      const ok =
        Boolean(ans.isCorrect) ||
        (Number(ans.maxScore || 0) > 0 && Number(ans.score || 0) >= Number(ans.maxScore) - 0.001);
      return count + (ok ? 1 : 0);
    }, 0);
  }
  if (entry.statsSummary && typeof entry.statsSummary.correctCount === 'number') {
    return Math.max(0, Math.round(entry.statsSummary.correctCount));
  }
  if (Array.isArray(entry.typeStats) && entry.typeStats.length > 0) {
    const estimated = entry.typeStats.reduce((sum, ts) => {
      if (!ts.max || ts.max <= 0 || !ts.count) return sum;
      const ratio = Math.max(0, Math.min(1, ts.earned / ts.max));
      return sum + Math.round(ratio * ts.count);
    }, 0);
    return Math.max(0, estimated);
  }
  return 0;
}

export function calculateEntryXp(
  entry: StudentJournalEntry,
  options?: CalculateEntryXpOptions
): EntryXpBreakdown {
  const submittedMs = Date.parse(entry.submittedAtIso || '');
  if (Number.isFinite(submittedMs) && submittedMs > 0 && submittedMs < XP_V2_CUTOFF_MS) {
    return calculateLegacyEntryXp(entry);
  }

  if (entry.effortLevel === 'perfunctory') {
    return {
      xp: 0,
      reasons: [
        'Lượt làm quá nhanh chưa đủ điều kiện tích luỹ XP — hãy đọc kĩ đề và đạt từ 5,0 điểm trở lên nhé',
      ],
    };
  }

  if (Number(entry.score10 || 0) < 5.0) {
    return {
      xp: 0,
      reasons: [
        `Chưa cộng XP: cần đạt tối thiểu 5,0 điểm (bài này đạt ${Number(entry.score10 || 0).toFixed(2)}/10)`,
      ],
    };
  }

  const correctCount = resolveCorrectQuestionCount(entry, options?.submission);
  let xp = correctCount * 5;
  const reasons: string[] = [
    correctCount > 0
      ? `+${xp} XP (${correctCount} câu đúng × 5 XP)`
      : '0 XP (chưa có câu đạt điểm tối đa)',
  ];

  let isRedoReduced = false;
  if (typeof options?.priorBestScore10 === 'number' && options.priorBestScore10 >= 8.0) {
    isRedoReduced = true;
    if (xp > 0) {
      xp = Math.max(1, Math.round(xp * 0.2));
      reasons.push('Làm lại đề đã đạt ≥ 8,0 điểm: chỉ nhận 20% XP');
    } else {
      reasons.push('Đề đã từng đạt ≥ 8,0 điểm (giới hạn 20% XP khi làm lại)');
    }
  }

  const doubleApplied = Boolean(options?.doubleXpApplied || entry.xpMultiplier === 2);
  let isDoubleXp = false;
  if (doubleApplied && xp > 0) {
    isDoubleXp = true;
    xp = xp * 2;
    reasons.push('Áp dụng Thẻ nhân đôi XP bài kế tiếp (×2 XP)');
  }

  return {
    xp,
    reasons,
    isRedoReduced,
    isDoubleXp,
  };
}

export function getPriorBestScoreForExam(
  entries: StudentJournalEntry[],
  examId: string,
  excludeSubmissionId?: string
): number | undefined {
  let best: number | undefined;
  for (const e of entries) {
    if (e.examId !== examId) continue;
    if (excludeSubmissionId && e.submissionId === excludeSubmissionId) continue;
    const s = Number(e.score10 || 0);
    if (best === undefined || s > best) {
      best = s;
    }
  }
  return best;
}

export function getXpForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let k = 2; k <= level; k++) {
    total += 100 + (k - 2) * 50;
  }
  return total;
}

export function getRankForXp(totalXp: number): {
  currentRank: RankTier;
  nextRank: RankTier | null;
  xpIntoLevel: number;
  xpNeededForNext: number;
  levelProgressPct: number;
} {
  let level = 1;
  while (true) {
    const nextXp = getXpForLevel(level + 1);
    if (totalXp >= nextXp) {
      level += 1;
    } else {
      break;
    }
  }

  const currentLevelStartXp = getXpForLevel(level);
  const nextLevelStartXp = getXpForLevel(level + 1);
  const span = nextLevelStartXp - currentLevelStartXp;
  const xpIntoLevel = totalXp - currentLevelStartXp;
  const xpNeededForNext = Math.max(0, nextLevelStartXp - totalXp);
  const levelProgressPct =
    span > 0 ? Math.min(100, Math.max(4, Math.round((xpIntoLevel / span) * 100))) : 100;

  const baseTiers = [
    {
      title: 'Tân Binh Vật Lí',
      tagline: 'Khởi đầu hành trình khám phá quy luật tự nhiên suốt năm học',
      badgeBgClass: 'bg-slate-100',
      badgeBorderClass: 'border-slate-300',
      badgeTextClass: 'text-slate-800',
      barColorClass: 'bg-slate-600',
      accentHex: '#475569',
    },
    {
      title: 'Học Giả Nhiệt Học',
      tagline: 'Nắm vững nền tảng lí thuyết & quy đổi chuẩn SI',
      badgeBgClass: 'bg-orange-50',
      badgeBorderClass: 'border-orange-300',
      badgeTextClass: 'text-orange-900',
      barColorClass: 'bg-orange-600',
      accentHex: '#EA580C',
    },
    {
      title: 'Kĩ Sư Khí Động',
      tagline: 'Thành thạo định luật chất khí & rèn luyện đều đặn mỗi tuần',
      badgeBgClass: 'bg-sky-50',
      badgeBorderClass: 'border-sky-300',
      badgeTextClass: 'text-sky-900',
      barColorClass: 'bg-sky-600',
      accentHex: '#0284C7',
    },
    {
      title: 'Bậc Thầy Điện Từ',
      tagline: 'Tư duy sắc bén qua nhiều bài kiểm tra đạt điểm từ khá trở lên',
      badgeBgClass: 'bg-indigo-50',
      badgeBorderClass: 'border-indigo-300',
      badgeTextClass: 'text-indigo-900',
      barColorClass: 'bg-indigo-600',
      accentHex: '#4F46E5',
    },
    {
      title: 'Nhà Vật Lí Hạt Nhân',
      tagline: 'Bản lĩnh toàn diện từ lí thuyết đến vận dụng giải đề thực chiến',
      badgeBgClass: 'bg-violet-50',
      badgeBorderClass: 'border-violet-300',
      badgeTextClass: 'text-violet-900',
      barColorClass: 'bg-violet-600',
      accentHex: '#7C3AED',
    },
    {
      title: 'Chuyên Gia Quang Sóng',
      tagline: 'Kiên trì bền bỉ xuyên suốt học kì với phong độ ổn định',
      badgeBgClass: 'bg-teal-50',
      badgeBorderClass: 'border-teal-300',
      badgeTextClass: 'text-teal-950',
      barColorClass: 'bg-teal-600',
      accentHex: '#0D9488',
    },
    {
      title: 'Học Bá Điểm 10',
      tagline: 'Tinh hoa Vật lí THPT, dẫn đầu tinh thần tự học toàn diện',
      badgeBgClass: 'bg-amber-50',
      badgeBorderClass: 'border-amber-400',
      badgeTextClass: 'text-amber-950',
      barColorClass: 'bg-amber-500',
      accentHex: '#D97706',
    },
    {
      title: 'Kì Tài Vật Lí',
      tagline: 'Đỉnh cao tri thức trọn năm học — Huyền thoại phòng thi',
      badgeBgClass: 'bg-emerald-50',
      badgeBorderClass: 'border-emerald-500',
      badgeTextClass: 'text-emerald-950',
      barColorClass: 'bg-emerald-600',
      accentHex: '#059669',
    },
  ];

  const tierIdx = Math.min(7, Math.floor((level - 1) / 3));
  const tier = baseTiers[tierIdx] || baseTiers[7];
  let title = tier.title;
  if (level > 24) {
    const stars = level - 24;
    title = `Huyền Thoại Vật Lí ${'⭐'.repeat(Math.min(5, stars))}`;
  }

  const currentRank: RankTier = {
    level,
    title,
    minXp: currentLevelStartXp,
    tagline: tier.tagline,
    badgeBgClass: tier.badgeBgClass,
    badgeBorderClass: tier.badgeBorderClass,
    badgeTextClass: tier.badgeTextClass,
    barColorClass: tier.barColorClass,
    accentHex: tier.accentHex,
  };

  const nextLevel = level + 1;
  const nextLevelXp = getXpForLevel(nextLevel);
  const nextTierIdx = Math.min(7, Math.floor((nextLevel - 1) / 3));
  const nextTier = baseTiers[nextTierIdx] || baseTiers[7];
  const nextTitle =
    nextLevel > 24 ? `Huyền Thoại Vật Lí ⭐` : nextTier.title;

  const nextRank: RankTier = {
    level: nextLevel,
    title: nextTitle,
    minXp: nextLevelXp,
    tagline: nextTier.tagline,
    badgeBgClass: nextTier.badgeBgClass,
    badgeBorderClass: nextTier.badgeBorderClass,
    badgeTextClass: nextTier.badgeTextClass,
    barColorClass: nextTier.barColorClass,
    accentHex: nextTier.accentHex,
  };

  return {
    currentRank,
    nextRank,
    xpIntoLevel,
    xpNeededForNext,
    levelProgressPct,
  };
}

function readAppliedDoubleXpIdsFromStorage(): Set<string> {
  try {
    const collected = new Set<string>();
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith('diem10_mystery_rewards_v1_')) continue;
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { doubleXpSubmissionIds?: unknown };
      if (Array.isArray(parsed?.doubleXpSubmissionIds)) {
        parsed.doubleXpSubmissionIds.forEach((id) => {
          if (typeof id === 'string' && id) collected.add(id);
        });
      }
    }
    return collected;
  } catch {
    return new Set();
  }
}

export function computeStudentProgression(
  entries: StudentJournalEntry[],
  masteredIds: Set<string>,
  solvedLabIds?: Set<string>,
  conqueredQuestionKeys?: Set<string>,
  streakCount = 0,
  submissions?: Submission[],
  doubleXpSubmissionIds?: Set<string>,
  completedWorksheetIds?: Set<string>
): StudentProgressionSummary {
  const theoryStats = calculateTheoryXp(masteredIds);
  const resolvedLabIds = solvedLabIds ?? loadSolvedLabIds();
  const resolvedWorksheetIds = completedWorksheetIds ?? loadCompletedWorksheetIds();
  const solvedLabCount = resolvedLabIds.size;
  const completedWorksheetCount = resolvedWorksheetIds.size;
  const labXp = solvedLabCount * 15 + completedWorksheetCount * WORKSHEET_XP_REWARD;

  const uniqueConqueredSet = new Set<string>(
    conqueredQuestionKeys ?? loadConqueredQuestionKeys()
  );
  resolvedLabIds.forEach((labId) => uniqueConqueredSet.add(`lab_${labId}`));
  resolvedWorksheetIds.forEach((wsId) => uniqueConqueredSet.add(`ws_${wsId}`));
  const submissionById = new Map<string, Submission>();
  if (Array.isArray(submissions)) {
    submissions.forEach((sub) => {
      submissionById.set(sub.id, sub);
      (sub.answers || []).forEach((ans) => {
        if (ans.isCorrect || (ans.maxScore > 0 && ans.score >= ans.maxScore - 0.001)) {
          uniqueConqueredSet.add(`q_${sub.examId}_${ans.questionId}`);
        }
      });
    });
  }
  const conqueredQuestionsCount = uniqueConqueredSet.size;

  const doubleXpSet = doubleXpSubmissionIds ?? readAppliedDoubleXpIdsFromStorage();
  const chronological = [...entries].sort(
    (a, b) => (Date.parse(a.submittedAtIso) || 0) - (Date.parse(b.submittedAtIso) || 0)
  );
  const priorBestByExamId = new Map<string, number>();

  const perEntryXp: Record<string, EntryXpBreakdown> = {};
  let examXp = 0;
  let highScore9Count = 0;
  let seriousZeroViolCount = 0;
  let praisedCount = 0;

  for (const entry of chronological) {
    const priorBest = priorBestByExamId.get(entry.examId);
    const res = calculateEntryXp(entry, {
      submission: submissionById.get(entry.submissionId),
      priorBestScore10: priorBest,
      doubleXpApplied: entry.xpMultiplier === 2 || doubleXpSet.has(entry.submissionId),
    });
    perEntryXp[entry.submissionId] = res;
    examXp += res.xp;

    const s10 = Number(entry.score10 || 0);
    if (priorBest === undefined || s10 > priorBest) {
      priorBestByExamId.set(entry.examId, s10);
    }

    if (entry.score10 >= 9.0 && entry.effortLevel !== 'perfunctory') {
      highScore9Count += 1;
    }
    if (entry.effortLevel === 'serious' && entry.violationCount === 0) {
      seriousZeroViolCount += 1;
    }
    if (
      (entry.teacherComment || '').trim().length > 0 ||
      (Boolean(entry.aiReview?.overallComment) && entry.score10 >= 8.0)
    ) {
      praisedCount += 1;
    }
  }

  const totalXp = theoryStats.theoryXp + labXp + examXp;
  const rankInfo = getRankForXp(totalXp);

  const badges: StudentHonorBadge[] = [
    {
      id: 'streak_3_days',
      title: 'Chuỗi Ôn Tập Bền Bỉ',
      description: 'Duy trì ôn luyện hoặc làm bài tối thiểu 3 ngày liên tiếp (mỗi 5 ngày nhận Hộp quà bí ẩn).',
      unlocked: streakCount >= 3,
      progressLabel: `${Math.min(streakCount, 3)}/3 ngày`,
      toneClass: 'bg-orange-50 border-orange-300 text-orange-950',
    },
    {
      id: 'conquered_20_questions',
      title: 'Chinh Phục 20+ Câu Hỏi',
      description: 'Giải đúng và chinh phục từ 20 câu hỏi trắc nghiệm, luyện tập hoặc thực hành.',
      unlocked: conqueredQuestionsCount >= 20,
      progressLabel: `${Math.min(conqueredQuestionsCount, 20)}/20 câu`,
      toneClass: 'bg-violet-50 border-violet-300 text-violet-950',
    },
    {
      id: 'theory_scholar',
      title: 'Chinh Phục Lí Thuyết',
      description: 'Đánh dấu nắm vững từ 5 dạng lí thuyết trở lên (+25 XP/dạng).',
      unlocked: theoryStats.masteredFormsCount >= 5,
      progressLabel: `${Math.min(theoryStats.masteredFormsCount, 5)}/5 dạng`,
      toneClass: 'bg-amber-50 border-amber-300 text-amber-950',
    },
    {
      id: 'chapter_master',
      title: 'Thông Thạo Toàn Chương',
      description: 'Hoàn thành trọn vẹn tất cả dạng của ít nhất 1 Chương lí thuyết (+50 XP thưởng).',
      unlocked: theoryStats.completedChaptersCount >= 1,
      progressLabel: `${theoryStats.completedChaptersCount}/${theoryStats.totalChaptersCount} chương`,
      toneClass: 'bg-emerald-50 border-emerald-300 text-emerald-950',
    },
    {
      id: 'lab_experimenter',
      title: 'Nhà Thực Hành Thí Nghiệm',
      description: 'Hoàn thành từ 3 thí nghiệm ảo / câu hỏi thực hành (+30 XP/phiếu PhET).',
      unlocked: solvedLabCount + completedWorksheetCount >= 3,
      progressLabel: `${Math.min(solvedLabCount + completedWorksheetCount, 3)}/3 mục`,
      toneClass: 'bg-teal-50 border-teal-300 text-teal-950',
    },
    {
      id: 'score_9_plus',
      title: 'Ngôi Sao Điểm 9+',
      description: 'Đạt ít nhất 1 bài kiểm tra nghiêm túc từ 9,0/10 trở lên.',
      unlocked: highScore9Count >= 1,
      progressLabel: highScore9Count >= 1 ? 'Đã đạt' : 'Chưa đạt',
      toneClass: 'bg-sky-50 border-sky-300 text-sky-950',
    },
    {
      id: 'serious_warrior',
      title: 'Chiến Binh Nghiêm Túc',
      description: 'Hoàn thành 3 bài kiểm tra ở trạng thái Nghiêm túc & 0 lần thoát màn hình.',
      unlocked: seriousZeroViolCount >= 3,
      progressLabel: `${Math.min(seriousZeroViolCount, 3)}/3 bài`,
      toneClass: 'bg-indigo-50 border-indigo-300 text-indigo-950',
    },
    {
      id: 'teacher_praise',
      title: 'Được Thầy Cô Khen Ngợi',
      description: 'Nhận nhận xét của Giáo viên hoặc đánh giá xuất sắc từ AI trên bài làm.',
      unlocked: praisedCount >= 1,
      progressLabel: praisedCount >= 1 ? `${praisedCount} bài` : 'Chờ đánh giá',
      toneClass: 'bg-violet-50 border-violet-300 text-violet-950',
    },
    {
      id: 'all_rounder_500',
      title: 'Bứt Phá Toàn Diện',
      description: 'Tích lũy từ 500 XP trở lên kết hợp lí thuyết, thực hành và làm bài.',
      unlocked: totalXp >= 500,
      progressLabel: `${Math.min(totalXp, 500)}/500 XP`,
      toneClass: 'bg-orange-50 border-orange-300 text-orange-950',
    },
  ];

  return {
    totalXp,
    theoryXp: theoryStats.theoryXp,
    labXp,
    examXp,
    solvedLabCount,
    completedWorksheetCount,
    conqueredQuestionsCount,
    masteredFormsCount: theoryStats.masteredFormsCount,
    totalFormsCount: theoryStats.totalFormsCount,
    completedChaptersCount: theoryStats.completedChaptersCount,
    totalChaptersCount: theoryStats.totalChaptersCount,
    ...rankInfo,
    badges,
    unlockedBadgesCount: badges.filter((b) => b.unlocked).length,
    perEntryXp,
  };
}
