import {
  getVietnamDateStr,
  getVietnamDayOfWeek,
  shiftIsoDateStr,
} from './dailyStreak';

export type QuestTab = 'daily' | 'weekly' | 'milestone';

export type QuestActionKey =
  | 'complete_quiz_or_practice'
  | 'complete_3d_lab'
  | 'submit_handwritten_homework'
  | 'reach_streak';

export type QuestTargetRoute = 'practice' | 'exam' | 'lab' | 'theory';

export interface QuestDefinition {
  id: string;
  tab: QuestTab;
  title: string;
  description: string;
  actionKey: QuestActionKey;
  target: number;
  unitLabel: string;
  xpReward: number;
  targetRoute: QuestTargetRoute;
  ctaLabel: string;
}

export interface StudentQuestState {
  dailyKey: string;
  dailyCounts: Partial<Record<QuestActionKey, number>>;
  dailyClaimedIds: string[];
  weeklyKey: string;
  weeklyCounts: Partial<Record<QuestActionKey, number>>;
  weeklyClaimedIds: string[];
  lifetimeCounts: Partial<Record<QuestActionKey, number>>;
  milestoneClaimedIds: string[];
  claimedQuestXpTotal: number;
  claimedQuestXpWeekKey?: string;
  claimedQuestXpThisWeek?: number;
}

export interface QuestProgressView {
  quest: QuestDefinition;
  current: number;
  target: number;
  percent: number;
  isCompleted: boolean;
  isClaimed: boolean;
  canClaim: boolean;
}

export const QUEST_ACTION_LABELS: Record<QuestActionKey, string> = {
  complete_quiz_or_practice: 'Luyện tập / Kiểm tra',
  complete_3d_lab: 'Phòng thí nghiệm 3D',
  submit_handwritten_homework: 'Bài nộp viết tay',
  reach_streak: 'Chuỗi ngày (Streak)',
};

export const SYSTEM_QUEST_DEFINITIONS: QuestDefinition[] = [
  // Hằng ngày — reset 0h giờ Việt Nam (Asia/Ho_Chi_Minh)
  {
    id: 'daily_practice_1',
    tab: 'daily',
    title: 'Khởi động kiến thức mỗi ngày',
    description: 'Hoàn thành 1 bài luyện tập hoặc kiểm tra (trắc nghiệm / lý thuyết / luyện đề).',
    actionKey: 'complete_quiz_or_practice',
    target: 1,
    unitLabel: 'bài',
    xpReward: 25,
    targetRoute: 'practice',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'daily_lab_1',
    tab: 'daily',
    title: 'Nhà thực nghiệm 3D',
    description: 'Hoàn thành 1 thử thách hoặc bài thực hành trong Phòng thí nghiệm 3D.',
    actionKey: 'complete_3d_lab',
    target: 1,
    unitLabel: 'lượt',
    xpReward: 35,
    targetRoute: 'lab',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'daily_handwritten_1',
    tab: 'daily',
    title: 'Nộp bài tự luận viết tay',
    description: 'Nộp 1 bài kiểm tra có câu tự luận hoặc ảnh chụp bài làm viết tay.',
    actionKey: 'submit_handwritten_homework',
    target: 1,
    unitLabel: 'bài',
    xpReward: 35,
    targetRoute: 'exam',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'daily_streak_1',
    tab: 'daily',
    title: 'Giữ lửa chuỗi học tập hôm nay',
    description: 'Duy trì ít nhất 1 hoạt động nhận XP trong ngày để giữ chuỗi Streak.',
    actionKey: 'reach_streak',
    target: 1,
    unitLabel: 'ngày',
    xpReward: 20,
    targetRoute: 'practice',
    ctaLabel: 'Làm ngay',
  },

  // Hằng tuần — reset Thứ 2 0h giờ Việt Nam
  {
    id: 'weekly_practice_5',
    tab: 'weekly',
    title: 'Bứt phá luyện đề tuần này',
    description: 'Hoàn thành tổng cộng 5 lượt luyện tập, kiểm tra hoặc quiz lý thuyết trong tuần.',
    actionKey: 'complete_quiz_or_practice',
    target: 5,
    unitLabel: 'bài',
    xpReward: 80,
    targetRoute: 'practice',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'weekly_lab_3',
    tab: 'weekly',
    title: 'Chinh phục 3 thí nghiệm 3D',
    description: 'Hoàn thành 3 thử thách hoặc câu hỏi thực hành tại Phòng thí nghiệm 3D trong tuần.',
    actionKey: 'complete_3d_lab',
    target: 3,
    unitLabel: 'lượt',
    xpReward: 90,
    targetRoute: 'lab',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'weekly_handwritten_2',
    tab: 'weekly',
    title: 'Rèn kỹ năng trình bày tự luận',
    description: 'Nộp 2 bài tập viết tay / tự luận chụp ảnh trong tuần để nhận phản hồi.',
    actionKey: 'submit_handwritten_homework',
    target: 2,
    unitLabel: 'bài',
    xpReward: 100,
    targetRoute: 'exam',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'weekly_streak_5',
    tab: 'weekly',
    title: 'Chiến binh chuyên cần 5 ngày',
    description: 'Đạt chuỗi 5 ngày học tập liên tiếp (tính theo múi giờ Việt Nam).',
    actionKey: 'reach_streak',
    target: 5,
    unitLabel: 'ngày',
    xpReward: 120,
    targetRoute: 'practice',
    ctaLabel: 'Làm ngay',
  },

  // Cột mốc — tích lũy lâu dài
  {
    id: 'mile_practice_20',
    tab: 'milestone',
    title: 'Bền bỉ luyện đề (20 lượt)',
    description: 'Tích lũy hoàn thành 20 lượt bài luyện tập, kiểm tra hoặc quiz lý thuyết.',
    actionKey: 'complete_quiz_or_practice',
    target: 20,
    unitLabel: 'bài',
    xpReward: 180,
    targetRoute: 'practice',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'mile_lab_10',
    tab: 'milestone',
    title: 'Kỹ sư Phòng thí nghiệm 3D',
    description: 'Tích lũy hoàn thành 10 lượt thử thách trong Phòng thí nghiệm 3D.',
    actionKey: 'complete_3d_lab',
    target: 10,
    unitLabel: 'lượt',
    xpReward: 220,
    targetRoute: 'lab',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'mile_handwritten_10',
    tab: 'milestone',
    title: 'Bậc thầy tự luận viết tay',
    description: 'Tích lũy nộp 10 bài kiểm tra / bài tập tự luận viết tay.',
    actionKey: 'submit_handwritten_homework',
    target: 10,
    unitLabel: 'bài',
    xpReward: 240,
    targetRoute: 'exam',
    ctaLabel: 'Làm ngay',
  },
  {
    id: 'mile_streak_14',
    tab: 'milestone',
    title: 'Huyền thoại giữ lửa 14 ngày',
    description: 'Đạt chuỗi 14 ngày liên tiếp có hoạt động học tập nhận XP.',
    actionKey: 'reach_streak',
    target: 14,
    unitLabel: 'ngày',
    xpReward: 300,
    targetRoute: 'practice',
    ctaLabel: 'Làm ngay',
  },
];

const VALID_ACTION_KEYS: QuestActionKey[] = [
  'complete_quiz_or_practice',
  'complete_3d_lab',
  'submit_handwritten_homework',
  'reach_streak',
];

/** Returns Monday YYYY-MM-DD in Asia/Ho_Chi_Minh for the week containing `now`. */
export function getVietnamWeekStartDateStr(now: Date = new Date()): string {
  const todayIso = getVietnamDateStr(now);
  const dow = getVietnamDayOfWeek(todayIso); // 0=Sun, 1=Mon, ..., 6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  return shiftIsoDateStr(todayIso, offsetToMonday);
}

export function createEmptyQuestState(now: Date = new Date()): StudentQuestState {
  return {
    dailyKey: getVietnamDateStr(now),
    dailyCounts: {},
    dailyClaimedIds: [],
    weeklyKey: getVietnamWeekStartDateStr(now),
    weeklyCounts: {},
    weeklyClaimedIds: [],
    lifetimeCounts: {},
    milestoneClaimedIds: [],
    claimedQuestXpTotal: 0,
    claimedQuestXpWeekKey: getVietnamWeekStartDateStr(now),
    claimedQuestXpThisWeek: 0,
  };
}

function sanitizeCountMap(
  raw: unknown
): Partial<Record<QuestActionKey, number>> {
  const out: Partial<Record<QuestActionKey, number>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const rec = raw as Record<string, unknown>;
  for (const key of VALID_ACTION_KEYS) {
    const val = rec[key];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      out[key] = Math.min(99999, Math.floor(val));
    }
  }
  return out;
}

function sanitizeIdList(raw: unknown, maxLen = 60): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(raw.filter((x): x is string => typeof x === 'string' && x.trim().length > 0))
  ).slice(0, maxLen);
}

export function sanitizeQuestState(
  raw: unknown,
  now: Date = new Date()
): StudentQuestState {
  const todayKey = getVietnamDateStr(now);
  const weekKey = getVietnamWeekStartDateStr(now);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createEmptyQuestState(now);
  }
  const rec = raw as Partial<StudentQuestState>;
  const rawDailyKey = typeof rec.dailyKey === 'string' ? rec.dailyKey.trim() : '';
  const rawWeeklyKey = typeof rec.weeklyKey === 'string' ? rec.weeklyKey.trim() : '';

  const dailyCurrent = rawDailyKey === todayKey;
  const weeklyCurrent = rawWeeklyKey === weekKey;

  const claimedQuestXpTotal =
    typeof rec.claimedQuestXpTotal === 'number' && Number.isFinite(rec.claimedQuestXpTotal)
      ? Math.max(0, Math.round(rec.claimedQuestXpTotal))
      : 0;
  const rawQuestWeekKey =
    typeof rec.claimedQuestXpWeekKey === 'string' ? rec.claimedQuestXpWeekKey.trim() : '';
  const questWeekCurrent = rawQuestWeekKey === weekKey || (!rawQuestWeekKey && weeklyCurrent);
  const claimedQuestXpThisWeek = questWeekCurrent
    ? Math.min(
        claimedQuestXpTotal,
        typeof rec.claimedQuestXpThisWeek === 'number' && Number.isFinite(rec.claimedQuestXpThisWeek)
          ? Math.max(0, Math.round(rec.claimedQuestXpThisWeek))
          : 0
      )
    : 0;

  return {
    dailyKey: todayKey,
    dailyCounts: dailyCurrent ? sanitizeCountMap(rec.dailyCounts) : {},
    dailyClaimedIds: dailyCurrent ? sanitizeIdList(rec.dailyClaimedIds, 30) : [],
    weeklyKey: weekKey,
    weeklyCounts: weeklyCurrent ? sanitizeCountMap(rec.weeklyCounts) : {},
    weeklyClaimedIds: weeklyCurrent ? sanitizeIdList(rec.weeklyClaimedIds, 30) : [],
    lifetimeCounts: sanitizeCountMap(rec.lifetimeCounts),
    milestoneClaimedIds: sanitizeIdList(rec.milestoneClaimedIds, 60),
    claimedQuestXpTotal,
    claimedQuestXpWeekKey: weekKey,
    claimedQuestXpThisWeek,
  };
}

function maxMergeCountMap(
  a: Partial<Record<QuestActionKey, number>>,
  b: Partial<Record<QuestActionKey, number>>
): Partial<Record<QuestActionKey, number>> {
  const out: Partial<Record<QuestActionKey, number>> = {};
  for (const key of VALID_ACTION_KEYS) {
    const m = Math.max(a[key] || 0, b[key] || 0);
    if (m > 0) out[key] = m;
  }
  return out;
}

export function mergeQuestStates(
  localRaw: unknown,
  cloudRaw: unknown,
  now: Date = new Date()
): StudentQuestState {
  const local = sanitizeQuestState(localRaw, now);
  const cloud = sanitizeQuestState(cloudRaw, now);
  const todayKey = getVietnamDateStr(now);
  const weekKey = getVietnamWeekStartDateStr(now);

  return {
    dailyKey: todayKey,
    dailyCounts: maxMergeCountMap(local.dailyCounts, cloud.dailyCounts),
    dailyClaimedIds: Array.from(
      new Set([...local.dailyClaimedIds, ...cloud.dailyClaimedIds])
    ),
    weeklyKey: weekKey,
    weeklyCounts: maxMergeCountMap(local.weeklyCounts, cloud.weeklyCounts),
    weeklyClaimedIds: Array.from(
      new Set([...local.weeklyClaimedIds, ...cloud.weeklyClaimedIds])
    ),
    lifetimeCounts: maxMergeCountMap(local.lifetimeCounts, cloud.lifetimeCounts),
    milestoneClaimedIds: Array.from(
      new Set([...local.milestoneClaimedIds, ...cloud.milestoneClaimedIds])
    ),
    claimedQuestXpTotal: Math.max(
      local.claimedQuestXpTotal,
      cloud.claimedQuestXpTotal
    ),
    claimedQuestXpWeekKey: weekKey,
    claimedQuestXpThisWeek: Math.max(
      local.claimedQuestXpThisWeek || 0,
      cloud.claimedQuestXpThisWeek || 0
    ),
  };
}

export function incrementQuestActionInState(
  prevRaw: StudentQuestState | undefined | null,
  actionKey: QuestActionKey,
  delta = 1,
  now: Date = new Date()
): StudentQuestState {
  const base = sanitizeQuestState(prevRaw, now);
  const safeDelta = Math.max(0, Math.floor(delta));
  if (safeDelta <= 0) return base;

  return {
    ...base,
    dailyCounts: {
      ...base.dailyCounts,
      [actionKey]: (base.dailyCounts[actionKey] || 0) + safeDelta,
    },
    weeklyCounts: {
      ...base.weeklyCounts,
      [actionKey]: (base.weeklyCounts[actionKey] || 0) + safeDelta,
    },
    lifetimeCounts: {
      ...base.lifetimeCounts,
      [actionKey]: (base.lifetimeCounts[actionKey] || 0) + safeDelta,
    },
  };
}

export function evaluateSystemQuests(params: {
  questState: StudentQuestState | undefined | null;
  currentStreak: number;
  todayCompleted?: boolean;
  tab?: QuestTab;
  now?: Date;
}): QuestProgressView[] {
  const now = params.now ?? new Date();
  const state = sanitizeQuestState(params.questState, now);
  const safeStreak = Math.max(0, Math.floor(params.currentStreak || 0));
  const bestReachStreak = Math.max(
    safeStreak,
    state.lifetimeCounts.reach_streak || 0
  );

  const defs = params.tab
    ? SYSTEM_QUEST_DEFINITIONS.filter((q) => q.tab === params.tab)
    : SYSTEM_QUEST_DEFINITIONS;

  return defs.map((quest) => {
    let rawCurrent = 0;
    let isClaimed = false;

    if (quest.tab === 'daily') {
      isClaimed = state.dailyClaimedIds.includes(quest.id);
      if (quest.actionKey === 'reach_streak') {
        rawCurrent = params.todayCompleted ? Math.max(1, safeStreak) : 0;
      } else {
        rawCurrent = state.dailyCounts[quest.actionKey] || 0;
      }
    } else if (quest.tab === 'weekly') {
      isClaimed = state.weeklyClaimedIds.includes(quest.id);
      if (quest.actionKey === 'reach_streak') {
        rawCurrent = Math.max(safeStreak, state.weeklyCounts.reach_streak || 0);
      } else {
        rawCurrent = state.weeklyCounts[quest.actionKey] || 0;
      }
    } else {
      isClaimed = state.milestoneClaimedIds.includes(quest.id);
      if (quest.actionKey === 'reach_streak') {
        rawCurrent = bestReachStreak;
      } else {
        rawCurrent = state.lifetimeCounts[quest.actionKey] || 0;
      }
    }

    const current = Math.min(quest.target, Math.max(0, rawCurrent));
    const percent =
      quest.target > 0 ? Math.min(100, Math.round((current / quest.target) * 100)) : 0;
    const isCompleted = current >= quest.target;
    const canClaim = isCompleted && !isClaimed;

    return {
      quest,
      current,
      target: quest.target,
      percent,
      isCompleted,
      isClaimed,
      canClaim,
    };
  });
}

export function countClaimableQuests(params: {
  questState: StudentQuestState | undefined | null;
  currentStreak: number;
  todayCompleted?: boolean;
  now?: Date;
}): number {
  return evaluateSystemQuests(params).filter((item) => item.canClaim).length;
}

export function getQuestResetCountdownLabel(
  tab: QuestTab,
  now: Date = new Date()
): string {
  if (tab === 'milestone') {
    return 'Tích lũy trọn đời · Nhận thưởng 1 lần mỗi cột mốc';
  }
  const todayIso = getVietnamDateStr(now);
  let targetIso: string;
  if (tab === 'daily') {
    targetIso = shiftIsoDateStr(todayIso, 1);
  } else {
    const mondayIso = getVietnamWeekStartDateStr(now);
    targetIso = shiftIsoDateStr(mondayIso, 7);
  }
  const targetMs = Date.parse(`${targetIso}T00:00:00.000+07:00`);
  const diffMs = Math.max(0, targetMs - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (tab === 'daily') {
    return `Làm mới sau ${hours}g ${minutes}p (0h giờ Việt Nam)`;
  }
  return `Làm mới sau ${days} ngày ${hours}g ${minutes}p (Thứ 2, 0h giờ VN)`;
}
