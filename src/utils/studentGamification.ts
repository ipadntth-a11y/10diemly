import { ALL_THEORY_CHAPTERS } from '../data/physicsTheoryCurriculum';
import type { StudentJournalEntry, Submission } from '../types';
import { calculateRealStreak, getVietnamDateStr } from './dailyStreak';
export { calculateRealStreak };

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
      window.dispatchEvent(new CustomEvent(CONQUERED_QUESTIONS_UPDATED_EVENT));
    }
  } catch {
    // Ignore storage error
  }
}

export function calculateTheoryXp(
  masteredIds: Set<string>,
  awardedTheoryIds?: Set<string>,
  awardedChapterIds?: Set<string>
): {
  theoryXp: number;
  masteredFormsCount: number;
  totalFormsCount: number;
  completedChaptersCount: number;
  totalChaptersCount: number;
} {
  const effectiveMasteredIds = new Set<string>(masteredIds);
  if (awardedTheoryIds) {
    awardedTheoryIds.forEach((id) => effectiveMasteredIds.add(id));
  }

  let totalFormsCount = 0;
  let masteredFormsCount = 0;
  let completedChaptersCount = 0;

  for (const ch of ALL_THEORY_CHAPTERS) {
    const chFormIds = ch.topics.flatMap((t) => t.forms.map((f) => f.id));
    totalFormsCount += chFormIds.length;
    const chDone = chFormIds.filter((id) => effectiveMasteredIds.has(id)).length;
    masteredFormsCount += chDone;
    const chCompletedByForms = chFormIds.length > 0 && chDone === chFormIds.length;
    const chCompletedByAward = Boolean(awardedChapterIds?.has(ch.id));
    if (chCompletedByForms || chCompletedByAward) {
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

export function getRankForXp(
  totalXp: number,
  grade?: '10' | '11' | '12' | null
): {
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

  const gradeTitleOverrides: Record<'10' | '11' | '12', { titles: string[]; supreme: string }> = {
    '10': {
      titles: [
        'Mầm Non Vật Lí',
        'Thợ Săn Chuyển Động',
        'Kẻ Chinh Phục Gia Tốc',
        'Hiệp Sĩ Newton',
        'Vệ Binh Lực Học',
        'Kỵ Sĩ Công Suất',
        'Chúa Tể Động Lượng',
        'Bậc Thầy Cơ Học',
      ],
      supreme: 'Thống Lĩnh Cơ Học',
    },
    '11': {
      titles: [
        'Tân Binh Dao Động',
        'Người Canh Giữ Chu Kì',
        'Nhạc Trưởng Điều Hòa',
        'Kỵ Sĩ Sóng Xanh',
        'Phù Thủy Giao Thoa',
        'Thợ Săn Điện Tích',
        'Người Điều Khiển Dòng Điện',
        'Pháp Sư Sóng Điện',
      ],
      supreme: 'Thống Lĩnh Sóng Điện',
    },
    '12': {
      titles: [
        'Tân Binh Vật Lí',
        'Kỵ Sĩ Nhiệt Lượng',
        'Pháp Sư Chuyển Thể',
        'Người Thuần Hóa Phân Tử',
        'Thợ Săn Từ Trường',
        'Vệ Binh Điện Từ',
        'Người Giải Mã Hạt Nhân',
        'Bậc Thầy Vật Lí Hiện Đại',
      ],
      supreme: 'Thống Lĩnh Vật Lí Hiện Đại',
    },
  };

  const resolveTierTitle = (idx: number, lvl: number): string => {
    const gradeMeta = grade ? gradeTitleOverrides[grade] : null;
    if (lvl > 24) {
      const stars = lvl - 24;
      const baseSupreme = gradeMeta ? gradeMeta.supreme : 'Huyền Thoại Vật Lí';
      return `${baseSupreme} ${'⭐'.repeat(Math.min(5, stars))}`;
    }
    if (gradeMeta) {
      return gradeMeta.titles[idx] || gradeMeta.titles[7];
    }
    return (baseTiers[idx] || baseTiers[7]).title;
  };

  const tierIdx = Math.min(7, Math.floor((level - 1) / 3));
  const tier = baseTiers[tierIdx] || baseTiers[7];
  const title = resolveTierTitle(tierIdx, level);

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
  const nextTitle = resolveTierTitle(nextTierIdx, nextLevel);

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
  completedWorksheetIds?: Set<string>,
  grade?: '10' | '11' | '12' | null,
  awardedTheoryIds?: Set<string>,
  awardedChapterIds?: Set<string>,
  awardedLabIds?: Set<string>
): StudentProgressionSummary {
  const theoryStats = calculateTheoryXp(masteredIds, awardedTheoryIds, awardedChapterIds);
  const resolvedLabIds = solvedLabIds ?? loadSolvedLabIds();
  const resolvedWorksheetIds = new Set<string>(
    completedWorksheetIds ?? loadCompletedWorksheetIds()
  );
  if (awardedLabIds) {
    awardedLabIds.forEach((id) => {
      if (id) resolvedWorksheetIds.add(id);
    });
  }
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
  const rankInfo = getRankForXp(totalXp, grade);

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
      description: 'Vượt qua kiểm tra nhanh từ 5 dạng lí thuyết trở lên (+25 XP/dạng).',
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

export type EvolutionTier = 'locked' | 'bronze' | 'silver' | 'gold';

export interface KnowledgeTitleSpec {
  id: string;
  order: number;
  grade: '10' | '11' | '12';
  title: string;
  supremeTitle?: string;
  focusDomain: string;
  topicKeywords: string[];
  emoji: string;
}

export interface StudentKnowledgeTitleStatus extends KnowledgeTitleSpec {
  displayTitle: string;
  pct: number;
  tier: EvolutionTier;
  tierLabel: string;
  isSupreme: boolean;
}

export interface GradeKnowledgeSummary {
  grade: '10' | '11' | '12';
  overallPct: number;
  titles: StudentKnowledgeTitleStatus[];
  currentTitle: StudentKnowledgeTitleStatus;
  nextTitle: StudentKnowledgeTitleStatus | null;
  unlockedCount: number;
  goldCount: number;
}

export interface CertificateBadgeStatus {
  id: string;
  domain: string;
  title: string;
  description: string;
  emoji: string;
  pct: number;
  tier: EvolutionTier;
  tierLabel: string;
  progressLabel: string;
  gradientClass: string;
}

export const GRADE_KNOWLEDGE_TITLES: Record<'10' | '11' | '12', KnowledgeTitleSpec[]> = {
  '10': [
    { id: 'k10_1', order: 1, grade: '10', title: 'Mầm Non Vật Lí', focusDomain: 'Đo lường & Sai số', topicKeywords: ['sai số', 'đo lường', 'đơn vị', 'mở đầu'], emoji: '🌱' },
    { id: 'k10_2', order: 2, grade: '10', title: 'Thợ Săn Chuyển Động', focusDomain: 'Động học thẳng', topicKeywords: ['động học', 'vận tốc', 'quãng đường', 'độ dịch chuyển'], emoji: '🏹' },
    { id: 'k10_3', order: 3, grade: '10', title: 'Kẻ Chinh Phục Gia Tốc', focusDomain: 'Biến đổi đều & Rơi tự do', topicKeywords: ['gia tốc', 'rơi tự do', 'ném ngang', 'chuyển động thẳng'], emoji: '⚡' },
    { id: 'k10_4', order: 4, grade: '10', title: 'Hiệp Sĩ Newton', focusDomain: 'Ba định luật Newton', topicKeywords: ['newton', 'định luật', 'quán tính'], emoji: '🛡️' },
    { id: 'k10_5', order: 5, grade: '10', title: 'Vệ Binh Lực Học', focusDomain: 'Tổng hợp lực & Ma sát', topicKeywords: ['động lực học', 'ma sát', 'đàn hồi', 'trọng lực', 'hợp lực'], emoji: '⚔️' },
    { id: 'k10_6', order: 6, grade: '10', title: 'Pháp Sư Moment', focusDomain: 'Moment lực & Cân bằng', topicKeywords: ['momen', 'moment', 'cân bằng', 'ngẫu lực'], emoji: '🔮' },
    { id: 'k10_7', order: 7, grade: '10', title: 'Kỵ Sĩ Công Suất', focusDomain: 'Công cơ học & Hiệu suất', topicKeywords: ['công suất', 'công cơ học', 'hiệu suất'], emoji: '🏇' },
    { id: 'k10_8', order: 8, grade: '10', title: 'Người Giữ Năng Lượng', focusDomain: 'Động năng, Thế năng & Cơ năng', topicKeywords: ['năng lượng', 'động năng', 'thế năng', 'cơ năng'], emoji: '🔋' },
    { id: 'k10_9', order: 9, grade: '10', title: 'Chúa Tể Động Lượng', focusDomain: 'Động lượng & Va chạm', topicKeywords: ['động lượng', 'va chạm', 'xung lượng', 'chuyển động tròn'], emoji: '🌀' },
    {
      id: 'k10_10',
      order: 10,
      grade: '10',
      title: 'Bậc Thầy Cơ Học',
      supremeTitle: 'Thống Lĩnh Cơ Học',
      focusDomain: 'Tổng hợp Cơ học Vật lí 10',
      topicKeywords: ['cơ học', 'động học', 'động lực học', 'năng lượng', 'động lượng'],
      emoji: '👑',
    },
  ],
  '11': [
    { id: 'k11_1', order: 1, grade: '11', title: 'Tân Binh Dao Động', focusDomain: 'Khái niệm dao động cơ', topicKeywords: ['dao động', 'li độ', 'biên độ'], emoji: '🌊' },
    { id: 'k11_2', order: 2, grade: '11', title: 'Người Canh Giữ Chu Kì', focusDomain: 'Chu kì, Tần số & Pha', topicKeywords: ['chu kì', 'tần số', 'pha ban đầu', 'tần số góc'], emoji: '⏱️' },
    { id: 'k11_3', order: 3, grade: '11', title: 'Nhạc Trưởng Điều Hòa', focusDomain: 'Con lắc & Cộng hưởng', topicKeywords: ['điều hòa', 'con lắc', 'tắt dần', 'cộng hưởng'], emoji: '🎼' },
    { id: 'k11_4', order: 4, grade: '11', title: 'Kỵ Sĩ Sóng Xanh', focusDomain: 'Sóng cơ & Bước sóng', topicKeywords: ['sóng', 'bước sóng', 'sóng âm', 'truyền sóng'], emoji: '🐬' },
    { id: 'k11_5', order: 5, grade: '11', title: 'Phù Thủy Giao Thoa', focusDomain: 'Giao thoa sóng & Ánh sáng', topicKeywords: ['giao thoa', 'khe young', 'cực đại', 'cực tiểu'], emoji: '✨' },
    { id: 'k11_6', order: 6, grade: '11', title: 'Bậc Thầy Sóng Dừng', focusDomain: 'Sóng dừng trên dây', topicKeywords: ['sóng dừng', 'nút sóng', 'bụng sóng'], emoji: '🎻' },
    { id: 'k11_7', order: 7, grade: '11', title: 'Thợ Săn Điện Tích', focusDomain: 'Định luật Coulomb', topicKeywords: ['điện tích', 'coulomb', 'tương tác điện'], emoji: '🧲' },
    { id: 'k11_8', order: 8, grade: '11', title: 'Vệ Binh Điện Trường', focusDomain: 'Cường độ điện trường & Tụ điện', topicKeywords: ['điện trường', 'tụ điện', 'điện thế', 'hiệu điện thế'], emoji: '⚡' },
    { id: 'k11_9', order: 9, grade: '11', title: 'Người Điều Khiển Dòng Điện', focusDomain: 'Định luật Ôm & Mạch điện', topicKeywords: ['dòng điện', 'mạch điện', 'điện trở', 'suất điện động', 'ohm'], emoji: '🔌' },
    {
      id: 'k11_10',
      order: 10,
      grade: '11',
      title: 'Pháp Sư Sóng Điện',
      supremeTitle: 'Thống Lĩnh Sóng Điện',
      focusDomain: 'Tổng hợp Dao động · Sóng · Điện',
      topicKeywords: ['dao động', 'sóng', 'điện trường', 'dòng điện'],
      emoji: '👑',
    },
  ],
  '12': [
    { id: 'k12_1', order: 1, grade: '12', title: 'Tân Binh Vật Lí', focusDomain: 'Mô hình động học phân tử', topicKeywords: ['vật lí nhiệt', 'nội năng', 'nguyên lí i'], emoji: '🧭' },
    { id: 'k12_2', order: 2, grade: '12', title: 'Người Giải Mã Nhiệt Độ', focusDomain: 'Thang đo Kelvin & Celsius', topicKeywords: ['nhiệt độ', 'kelvin', 'celsius', 'nhiệt kế'], emoji: '🌡️' },
    { id: 'k12_3', order: 3, grade: '12', title: 'Kỵ Sĩ Nhiệt Lượng', focusDomain: 'Nhiệt dung riêng Q = mcΔT', topicKeywords: ['nhiệt dung riêng', 'nhiệt lượng'], emoji: '🔥' },
    { id: 'k12_4', order: 4, grade: '12', title: 'Pháp Sư Chuyển Thể', focusDomain: 'Nóng chảy & Hóa hơi', topicKeywords: ['chuyển thể', 'nóng chảy', 'hóa hơi', 'ẩn nhiệt'], emoji: '❄️' },
    { id: 'k12_5', order: 5, grade: '12', title: 'Người Thuần Hóa Phân Tử', focusDomain: 'Khí lí tưởng & Phương trình trạng thái', topicKeywords: ['khí lí tưởng', 'boyle', 'charles', 'clapeyron', 'áp suất khí'], emoji: '🫧' },
    { id: 'k12_6', order: 6, grade: '12', title: 'Thợ Săn Từ Trường', focusDomain: 'Từ trường & Lực từ', topicKeywords: ['từ trường', 'cảm ứng từ', 'lực từ', 'lorentz'], emoji: '🧭' },
    { id: 'k12_7', order: 7, grade: '12', title: 'Kẻ Đánh Thức Dòng Điện', focusDomain: 'Từ thông & Cảm ứng điện từ', topicKeywords: ['từ thông', 'cảm ứng', 'faraday', 'lenz'], emoji: '⚡' },
    { id: 'k12_8', order: 8, grade: '12', title: 'Vệ Binh Điện Từ', focusDomain: 'Dòng xoay chiều & Sóng điện từ', topicKeywords: ['xoay chiều', 'máy biến áp', 'sóng điện từ'], emoji: '🛡️' },
    { id: 'k12_9', order: 9, grade: '12', title: 'Người Giải Mã Hạt Nhân', focusDomain: 'Hạt nhân, Phóng xạ & Năng lượng liên kết', topicKeywords: ['hạt nhân', 'phóng xạ', 'bán rã', 'độ hụt khối', 'liên kết'], emoji: '⚛️' },
    {
      id: 'k12_10',
      order: 10,
      grade: '12',
      title: 'Bậc Thầy Vật Lí Hiện Đại',
      supremeTitle: 'Thống Lĩnh Vật Lí Hiện Đại',
      focusDomain: 'Tổng hợp Vật lí 12 & Lượng tử',
      topicKeywords: ['nhiệt', 'khí lí tưởng', 'từ trường', 'hạt nhân', 'lượng tử'],
      emoji: '👑',
    },
  ],
};

export function resolveEvolutionTier(pct: number): {
  tier: EvolutionTier;
  label: string;
} {
  if (pct >= 100) return { tier: 'gold', label: 'Vàng · 100%' };
  if (pct >= 80) return { tier: 'silver', label: 'Bạc · 80%' };
  if (pct >= 60) return { tier: 'bronze', label: 'Đồng · 60%' };
  return { tier: 'locked', label: `Đang tích lũy (${Math.max(0, Math.round(pct))}%)` };
}

export function computeGradeKnowledgeProgress(params: {
  grade: '10' | '11' | '12';
  progression: StudentProgressionSummary;
  entries: StudentJournalEntry[];
  topicStats?: Array<{ topic: string; accuracyPct: number; attemptCount: number }>;
  masteredIds: Set<string>;
}): GradeKnowledgeSummary {
  const { grade, progression, entries, topicStats = [], masteredIds } = params;
  const specs = GRADE_KNOWLEDGE_TITLES[grade];

  // Count mastered theory forms specifically belonging to this grade (falling back cleanly to overall forms)
  const gradeChapters = ALL_THEORY_CHAPTERS.filter((ch) => {
    const id = (ch.id || '').toLowerCase();
    if (grade === '10') return id.startsWith('vl10') || id.includes('10_');
    if (grade === '11') return id.startsWith('vl11') || id.includes('11_');
    return !id.startsWith('vl10') && !id.startsWith('vl11') && !id.includes('10_') && !id.includes('11_');
  });
  const gradeFormIds = gradeChapters.flatMap((ch) =>
    ch.topics.flatMap((t) => t.forms.map((f) => f.id))
  );
  const gradeMasteredCount = gradeFormIds.filter((id) => masteredIds.has(id)).length;
  const theoryRatio =
    gradeFormIds.length > 0
      ? gradeMasteredCount / Math.max(1, Math.min(gradeFormIds.length, 16))
      : progression.masteredFormsCount / Math.max(1, Math.min(progression.totalFormsCount, 20));

  const validEntries = entries.filter((e) => e.effortLevel !== 'perfunctory');
  const avgScore10 =
    validEntries.length > 0
      ? validEntries.reduce((s, e) => s + Number(e.score10 || 0), 0) / validEntries.length
      : 0;
  const bestScore10 =
    validEntries.length > 0
      ? Math.max(...validEntries.map((e) => Number(e.score10 || 0)))
      : 0;

  // Overall grade mastery index (0..1000) driven by XP, theory mastery, conquered questions, labs & exam scores
  const xpFactor = Math.min(420, (progression.totalXp / 3200) * 420);
  const theoryFactor = Math.min(260, Math.max(theoryRatio, progression.masteredFormsCount / 18) * 260);
  const questionFactor = Math.min(200, (progression.conqueredQuestionsCount / 40) * 200);
  const qualityFactor = Math.min(120, ((avgScore10 * 0.6 + bestScore10 * 0.4) / 10) * 120);
  const labBonus = Math.min(80, (progression.solvedLabCount + progression.completedWorksheetCount) * 16);
  const masteryIndex = Math.min(1000, xpFactor + theoryFactor + questionFactor + qualityFactor + labBonus);
  const overallPct = Math.min(100, Math.round((masteryIndex / 1000) * 100));

  const titles: StudentKnowledgeTitleStatus[] = specs.map((spec, idx) => {
    // Check if the student has direct topic accuracy matching this title's domain
    const matchingTopics = topicStats.filter((ts) => {
      const low = ts.topic.toLowerCase();
      return spec.topicKeywords.some((kw) => low.includes(kw));
    });
    const topicAccuracy =
      matchingTopics.length > 0
        ? Math.round(
            matchingTopics.reduce((s, m) => s + m.accuracyPct, 0) / matchingTopics.length
          )
        : null;

    // Sequential threshold across the 10 titles so earlier titles advance Bronze -> Silver -> Gold smoothly
    const windowStart = idx * 65;
    const windowSpan = 260;
    const basePct = Math.max(
      0,
      Math.min(100, Math.round(((masteryIndex - windowStart) / windowSpan) * 100))
    );
    const pct =
      topicAccuracy !== null
        ? Math.min(100, Math.round(basePct * 0.65 + topicAccuracy * 0.35))
        : basePct;

    const { tier, label } = resolveEvolutionTier(pct);
    const isSupreme = idx === 9 && tier === 'gold' && Boolean(spec.supremeTitle);
    const displayTitle = isSupreme && spec.supremeTitle ? spec.supremeTitle : spec.title;

    return {
      ...spec,
      displayTitle,
      pct,
      tier,
      tierLabel: label,
      isSupreme,
    };
  });

  const unlockedList = titles.filter((t) => t.tier !== 'locked');
  const currentTitle =
    unlockedList.length > 0 ? unlockedList[unlockedList.length - 1] : titles[0];
  const nextTitle =
    titles.find((t) => t.order === currentTitle.order + 1) ?? null;

  return {
    grade,
    overallPct,
    titles,
    currentTitle,
    nextTitle,
    unlockedCount: unlockedList.length,
    goldCount: titles.filter((t) => t.tier === 'gold').length,
  };
}

export function computeCertificateBadges(params: {
  progression: StudentProgressionSummary;
  entries: StudentJournalEntry[];
  submissions: Submission[];
  streakCount: number;
}): CertificateBadgeStatus[] {
  const { progression, entries, submissions, streakCount } = params;

  // 1. Đồ thị & Phân tích số liệu (true_false / lab / graph-heavy questions)
  let tfTotal = 0;
  let tfCorrect = 0;
  let calcTotal = 0;
  let calcCorrect = 0;
  submissions.forEach((sub) => {
    (sub.answers || []).forEach((ans) => {
      const ok =
        Boolean(ans.isCorrect) ||
        (Number(ans.maxScore || 0) > 0 && Number(ans.score || 0) >= Number(ans.maxScore) - 0.001);
      if (ans.type === 'true_false') {
        tfTotal += 1;
        if (ok) tfCorrect += 1;
      } else if (ans.type === 'mcq' || ans.type === 'short_answer') {
        calcTotal += 1;
        if (ok) calcCorrect += 1;
      }
    });
  });

  const graphFromLab = (progression.solvedLabCount + progression.completedWorksheetCount) * 18;
  const graphFromTf = tfTotal > 0 ? (tfCorrect / tfTotal) * 70 : Math.min(45, entries.length * 12);
  const graphPct = Math.min(100, Math.round(graphFromLab + graphFromTf));

  const calcAccuracy =
    calcTotal > 0
      ? Math.round((calcCorrect / calcTotal) * 85 + Math.min(15, calcCorrect * 1.2))
      : Math.min(80, Math.round((progression.conqueredQuestionsCount / 25) * 80));
  const calcPct = Math.min(100, Math.max(0, calcAccuracy));

  const labItems = progression.solvedLabCount + progression.completedWorksheetCount;
  const labPct = Math.min(100, Math.round((labItems / 5) * 100));

  const streakPct = Math.min(100, Math.round((streakCount / 7) * 100));

  const theoryPct = Math.min(
    100,
    Math.round(
      (progression.masteredFormsCount / 10) * 80 + progression.completedChaptersCount * 20
    )
  );

  const validEntries = entries.filter((e) => e.effortLevel !== 'perfunctory');
  const seriousZeroViol = validEntries.filter(
    (e) => e.effortLevel === 'serious' && e.violationCount === 0
  ).length;
  const bestScore =
    validEntries.length > 0
      ? Math.max(...validEntries.map((e) => Number(e.score10 || 0)))
      : 0;
  const examPct = Math.min(
    100,
    Math.round(Math.min(50, seriousZeroViol * 15) + (bestScore / 10) * 50)
  );

  const specs = [
    {
      id: 'cert_graph',
      domain: 'Đồ thị & Số liệu',
      title: 'Bậc Thầy Đọc Đồ Thị',
      description: 'Phân tích đồ thị biến thiên, câu Đúng/Sai và đọc số liệu thực nghiệm.',
      emoji: '📈',
      pct: graphPct,
      progressLabel:
        tfTotal > 0
          ? `${tfCorrect}/${tfTotal} ý Đ/S · ${labItems} TN`
          : `${labItems} thí nghiệm · ${graphPct}%`,
      gradientClass: 'bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700',
    },
    {
      id: 'cert_calc',
      domain: 'Tính toán & Chuẩn SI',
      title: 'Kĩ Sư Tính Toán Chính Xác',
      description: 'Thành thạo công thức, quy đổi đơn vị SI và giải nhanh trắc nghiệm / đáp số.',
      emoji: '🧮',
      pct: calcPct,
      progressLabel:
        calcTotal > 0
          ? `${calcCorrect}/${calcTotal} câu đúng`
          : `${progression.conqueredQuestionsCount} câu chinh phục`,
      gradientClass: 'bg-gradient-to-br from-amber-400 via-orange-500 to-red-600',
    },
    {
      id: 'cert_lab',
      domain: 'Thí nghiệm & Mô phỏng 3D',
      title: 'Nhà Thực Nghiệm Tài Ba',
      description: 'Hoàn thành các mô phỏng 3D, thí nghiệm ảo PhET và phiếu đo đạc thực hành.',
      emoji: '🔬',
      pct: labPct,
      progressLabel: `${labItems}/5 bài thực hành`,
      gradientClass: 'bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700',
    },
    {
      id: 'cert_diligence',
      domain: 'Chuyên cần & Bền bỉ',
      title: 'Ngọn Lửa Chuyên Cần',
      description: 'Giữ nhịp ôn luyện mỗi ngày liên tục để tích lũy điểm thưởng chuyên cần.',
      emoji: '🔥',
      pct: streakPct,
      progressLabel: `${streakCount}/7 ngày liên tiếp`,
      gradientClass: 'bg-gradient-to-br from-red-500 via-rose-600 to-amber-600',
    },
    {
      id: 'cert_theory',
      domain: 'Lí thuyết trọng tâm',
      title: 'Học Giả Lí Thuyết Vững Vàng',
      description: 'Hoàn thành kiểm tra nhanh các dạng công thức trọng tâm và trọn chương.',
      emoji: '📘',
      pct: theoryPct,
      progressLabel: `${progression.masteredFormsCount} dạng · ${progression.completedChaptersCount} chương`,
      gradientClass: 'bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-700',
    },
    {
      id: 'cert_exam',
      domain: 'Bản lĩnh Phòng thi',
      title: 'Chiến Binh Điểm Cao Trung Thực',
      description: 'Hoàn thành bài kiểm tra nghiêm túc 0 vi phạm và đạt điểm số bứt phá.',
      emoji: '🏅',
      pct: examPct,
      progressLabel: `${seriousZeroViol} bài nghiêm túc · Max ${bestScore.toFixed(1)}đ`,
      gradientClass: 'bg-gradient-to-br from-yellow-400 via-amber-500 to-orange-600',
    },
  ];

  return specs.map((item) => {
    const { tier, label } = resolveEvolutionTier(item.pct);
    return {
      ...item,
      tier,
      tierLabel: label,
    };
  });
}

export interface StudentTrueXpRecalculation {
  xpLamBai: number;
  xpLiThuyet: number;
  xpThucHanh: number;
  xpLuyenTap: number;
  xpNhiemVu: number;
  xpVideo: number;
  extraXpTotal: number;
  totalXp: number;
  weeklyXp: number;
  weeklyBonusXp: number;
  totalBonusXp: number;
  prevWeekXp: number;
  needsMakeup: boolean;
  prevWeekMissed: boolean;
  activeDates: string[];
  rawStreak: number;
  streak: number;
  cleanTheoryIds: string[];
  cleanChapterIds: string[];
  cleanLabIds: string[];
  cleanSolvedLabIds: string[];
  level: number;
  rankTitle: string;
}

function toIsoDateLocal(d: Date): string {
  return getVietnamDateStr(d);
}

export function recalculateStudentTrueXp(params: {
  entries: StudentJournalEntry[];
  submissions: Submission[];
  awardedTheoryIds?: string[];
  awardedChapterIds?: string[];
  awardedLabIds?: string[];
  solvedLabIds?: string[];
  awardedVideoIds?: string[];
  doubleXpSubmissionIds?: string[];
  theoryAwardedAtById?: Record<string, number>;
  chapterAwardedAtById?: Record<string, number>;
  labAwardedAtById?: Record<string, number>;
  solvedLabAwardedAtById?: Record<string, number>;
  videoAwardedAtById?: Record<string, number>;
  practiceXpTotal?: number;
  practiceXpWeekKey?: string | null;
  practiceXpThisWeek?: number;
  practiceXpDate?: string | null;
  practiceXpToday?: number;
  claimedQuestXpTotal?: number;
  claimedQuestWeekKey?: string | null;
  claimedQuestXpThisWeek?: number;
  videoXpTotal?: number;
  videoXpWeekKey?: string | null;
  videoXpThisWeek?: number;
  grade?: '10' | '11' | '12' | null;
  weeklyTarget?: number;
  existingWeeklyKey?: string;
  existingWeeklyBonusXp?: number;
  currentWeekKey: string;
  currentWeekStartMs: number;
  currentWeekEndMs: number;
  now?: Date;
}): StudentTrueXpRecalculation {
  const now = params.now ?? new Date();
  const weeklyTarget = Math.max(1, Math.round(Number(params.weeklyTarget ?? 100)));
  const prevWeekStartMs = params.currentWeekStartMs - 7 * 24 * 60 * 60 * 1000;
  const prevWeekEndMs = params.currentWeekStartMs - 1;

  const validFormIds = new Set<string>();
  const validChapterIds = new Set<string>();
  ALL_THEORY_CHAPTERS.forEach((ch) => {
    validChapterIds.add(ch.id);
    ch.topics.forEach((t) => {
      t.forms.forEach((f) => validFormIds.add(f.id));
    });
  });

  const cleanTheorySet = new Set<string>();
  (params.awardedTheoryIds || []).forEach((rawId) => {
    const clean = String(rawId || '').trim();
    if (clean && validFormIds.has(clean)) {
      cleanTheorySet.add(clean);
    }
  });

  const cleanChapterSet = new Set<string>();
  ALL_THEORY_CHAPTERS.forEach((ch) => {
    const chFormIds = ch.topics.flatMap((t) => t.forms.map((f) => f.id));
    if (chFormIds.length > 0 && chFormIds.every((id) => cleanTheorySet.has(id))) {
      cleanChapterSet.add(ch.id);
    }
  });
  (params.awardedChapterIds || []).forEach((rawId) => {
    const clean = String(rawId || '').trim();
    if (clean && validChapterIds.has(clean)) {
      cleanChapterSet.add(clean);
    }
  });

  const awardedVideoSet = new Set<string>(
    (params.awardedVideoIds || []).map((x) => String(x || '').trim()).filter(Boolean)
  );

  const cleanLabSet = new Set<string>();
  (params.awardedLabIds || []).forEach((rawId) => {
    const clean = String(rawId || '').trim();
    if (!clean) return;
    // Prevent double-counting video completion when already recorded in awardedVideoIds/videoXpTotal
    if (clean.startsWith('video_') && awardedVideoSet.has(clean.slice(6))) {
      return;
    }
    cleanLabSet.add(clean);
  });

  const cleanSolvedLabSet = new Set<string>();
  (params.solvedLabIds || []).forEach((rawId) => {
    const clean = String(rawId || '').trim();
    if (clean) cleanSolvedLabSet.add(clean);
  });

  const doubleXpSet = new Set<string>(
    (params.doubleXpSubmissionIds || []).map((x) => String(x || '').trim()).filter(Boolean)
  );

  const prog = computeStudentProgression(
    params.entries,
    cleanTheorySet,
    cleanSolvedLabSet,
    undefined,
    0,
    params.submissions,
    doubleXpSet,
    cleanLabSet,
    params.grade,
    cleanTheorySet,
    cleanChapterSet,
    cleanLabSet
  );

  const xpLamBai = Math.max(0, Math.round(prog.examXp));
  const xpLiThuyet = cleanTheorySet.size * 25 + cleanChapterSet.size * 50;
  const xpThucHanh = cleanLabSet.size * WORKSHEET_XP_REWARD + cleanSolvedLabSet.size * 15;
  const xpLuyenTap = Math.max(0, Math.round(Number(params.practiceXpTotal || 0)));
  const xpNhiemVu = Math.max(0, Math.round(Number(params.claimedQuestXpTotal || 0)));
  const xpVideo = Math.max(0, Math.round(Number(params.videoXpTotal || 0)));
  const extraXpTotal = xpLuyenTap + xpNhiemVu + xpVideo;

  const totalXp = Math.max(
    0,
    Math.round(xpLamBai + xpLiThuyet + xpThucHanh + extraXpTotal)
  );
  const totalBonusXp = Math.max(
    0,
    Math.round(xpLiThuyet + xpThucHanh + extraXpTotal)
  );

  const isInCurrentWeek = (ms: number | undefined): boolean =>
    typeof ms === 'number' &&
    Number.isFinite(ms) &&
    ms >= params.currentWeekStartMs &&
    ms <= params.currentWeekEndMs;

  const activeDateSet = new Set<string>();
  const addTimestamp = (ms: number | undefined): void => {
    if (typeof ms === 'number' && Number.isFinite(ms) && ms > 0) {
      activeDateSet.add(toIsoDateLocal(new Date(ms)));
    }
  };
  if (
    typeof params.practiceXpDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(params.practiceXpDate.trim())
  ) {
    activeDateSet.add(params.practiceXpDate.trim());
  }

  let weeklyExamXp = 0;
  let prevWeekXp = 0;
  let hasPriorHistoryBeforeThisWeek = false;
  params.entries.forEach((entry) => {
    const ms = Date.parse(entry.submittedAtIso || '');
    if (!Number.isFinite(ms) || ms <= 0) return;
    addTimestamp(ms);
    const entryXp = prog.perEntryXp[entry.submissionId]?.xp || 0;
    if (isInCurrentWeek(ms)) {
      weeklyExamXp += entryXp;
    } else if (ms >= prevWeekStartMs && ms <= prevWeekEndMs) {
      prevWeekXp += entryXp;
      hasPriorHistoryBeforeThisWeek = true;
    } else if (ms < prevWeekStartMs) {
      hasPriorHistoryBeforeThisWeek = true;
    }
  });
  weeklyExamXp = Math.max(0, Math.round(weeklyExamXp));
  prevWeekXp = Math.max(0, Math.round(prevWeekXp));

  let weeklyTheoryCount = 0;
  cleanTheorySet.forEach((id) => {
    const ts = params.theoryAwardedAtById?.[id];
    addTimestamp(ts);
    if (typeof ts === 'number' && Number.isFinite(ts) && ts < params.currentWeekStartMs) {
      hasPriorHistoryBeforeThisWeek = true;
    }
    if (isInCurrentWeek(ts)) {
      weeklyTheoryCount += 1;
    } else if (typeof ts === 'number' && ts >= prevWeekStartMs && ts <= prevWeekEndMs) {
      prevWeekXp += 25;
    }
  });

  let weeklyChapterCount = 0;
  cleanChapterSet.forEach((id) => {
    const ts = params.chapterAwardedAtById?.[id];
    addTimestamp(ts);
    if (typeof ts === 'number' && Number.isFinite(ts) && ts < params.currentWeekStartMs) {
      hasPriorHistoryBeforeThisWeek = true;
    }
    if (isInCurrentWeek(ts)) {
      weeklyChapterCount += 1;
    } else if (typeof ts === 'number' && ts >= prevWeekStartMs && ts <= prevWeekEndMs) {
      prevWeekXp += 50;
    }
  });

  let weeklyLabCount = 0;
  cleanLabSet.forEach((id) => {
    const ts = params.labAwardedAtById?.[id];
    addTimestamp(ts);
    if (typeof ts === 'number' && Number.isFinite(ts) && ts < params.currentWeekStartMs) {
      hasPriorHistoryBeforeThisWeek = true;
    }
    if (isInCurrentWeek(ts)) {
      weeklyLabCount += 1;
    } else if (typeof ts === 'number' && ts >= prevWeekStartMs && ts <= prevWeekEndMs) {
      prevWeekXp += WORKSHEET_XP_REWARD;
    }
  });

  let weeklySolvedLabCount = 0;
  cleanSolvedLabSet.forEach((id) => {
    const ts = params.solvedLabAwardedAtById?.[id];
    addTimestamp(ts);
    if (typeof ts === 'number' && Number.isFinite(ts) && ts < params.currentWeekStartMs) {
      hasPriorHistoryBeforeThisWeek = true;
    }
    if (isInCurrentWeek(ts)) {
      weeklySolvedLabCount += 1;
    } else if (typeof ts === 'number' && ts >= prevWeekStartMs && ts <= prevWeekEndMs) {
      prevWeekXp += 15;
    }
  });

  awardedVideoSet.forEach((id) => {
    const ts = params.videoAwardedAtById?.[id];
    addTimestamp(ts);
    if (typeof ts === 'number' && Number.isFinite(ts) && ts < params.currentWeekStartMs) {
      hasPriorHistoryBeforeThisWeek = true;
    }
  });

  const weeklyPracticeXp =
    params.practiceXpWeekKey === params.currentWeekKey
      ? Math.min(xpLuyenTap, Math.max(0, Math.round(params.practiceXpThisWeek || 0)))
      : !params.practiceXpWeekKey &&
          typeof params.practiceXpDate === 'string' &&
          params.practiceXpDate.trim() >= params.currentWeekKey
        ? Math.min(xpLuyenTap, Math.max(0, Math.round(params.practiceXpToday || 0)))
        : 0;

  const weeklyQuestXp =
    params.claimedQuestWeekKey === params.currentWeekKey
      ? Math.min(xpNhiemVu, Math.max(0, Math.round(params.claimedQuestXpThisWeek || 0)))
      : 0;

  const weeklyVideoXp =
    params.videoXpWeekKey === params.currentWeekKey
      ? Math.min(xpVideo, Math.max(0, Math.round(params.videoXpThisWeek || 0)))
      : 0;

  const rawWeeklyBonusXp =
    weeklyTheoryCount * 25 +
    weeklyChapterCount * 50 +
    weeklyLabCount * WORKSHEET_XP_REWARD +
    weeklySolvedLabCount * 15 +
    weeklyPracticeXp +
    weeklyQuestXp +
    weeklyVideoXp;
  const weeklyBonusXp = Math.min(totalBonusXp, Math.max(0, Math.round(rawWeeklyBonusXp)));
  const weeklyXp = Math.min(Math.max(0, Math.round(weeklyExamXp + weeklyBonusXp)), totalXp);

  const activeDates = Array.from(activeDateSet).sort().slice(-60);
  const rawStreak = calculateRealStreak(activeDates, now);
  const prevWeekMissed = hasPriorHistoryBeforeThisWeek && prevWeekXp < weeklyTarget;
  const needsMakeup = prevWeekMissed && weeklyXp < weeklyTarget;
  const streak = rawStreak;

  const rank = getRankForXp(totalXp, params.grade).currentRank;

  return {
    xpLamBai,
    xpLiThuyet,
    xpThucHanh,
    xpLuyenTap,
    xpNhiemVu,
    xpVideo,
    extraXpTotal,
    totalXp,
    weeklyXp,
    weeklyBonusXp,
    totalBonusXp,
    prevWeekXp,
    needsMakeup,
    prevWeekMissed,
    activeDates,
    rawStreak,
    streak,
    cleanTheoryIds: Array.from(cleanTheorySet),
    cleanChapterIds: Array.from(cleanChapterSet),
    cleanLabIds: Array.from(cleanLabSet),
    cleanSolvedLabIds: Array.from(cleanSolvedLabSet),
    level: rank.level,
    rankTitle: rank.title,
  };
}



