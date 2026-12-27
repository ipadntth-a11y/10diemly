import type { ChristmasArtworkId } from '../components/ChristmasBadgeArtwork';
import {
  sanitizeAvatarConfig,
  type StudentAvatarConfig,
} from './studentAvatar';
import {
  computeNextStreak,
  getVietnamDateStr,
  isValidIsoDateStr,
  markStreakActivityToday,
} from './dailyStreak';
import {
  computeCappedPracticeXp,
  PRACTICE_XP_DAILY_CAP,
  PRACTICE_XP_PER_ATTEMPT_CAP,
  type PracticeXpCalcResult,
} from './examMode';
import {
  createEmptyQuestState,
  evaluateSystemQuests,
  getVietnamWeekStartDateStr,
  incrementQuestActionInState,
  mergeQuestStates,
  sanitizeQuestState,
  SYSTEM_QUEST_DEFINITIONS,
  type QuestActionKey,
  type QuestDefinition,
  type StudentQuestState,
} from './systemQuests';
import {
  COMPLETED_WORKSHEET_STORAGE_KEY,
  loadCompletedWorksheetIds,
  loadMasteredFormIds,
  loadSolvedLabIds,
  saveCompletedWorksheetIds,
  saveMasteredFormIds,
  saveSolvedLabIds,
  STUDENT_RANK_TIERS,
  WORKSHEET_XP_REWARD,
} from './studentGamification';

export const MYSTERY_REWARDS_UPDATED_EVENT = 'diem10-mystery-rewards-updated';
const STORAGE_PREFIX = 'diem10_mystery_rewards_v1_';

export type MysteryRewardType =
  | 'double_xp_card'
  | 'name_frame'
  | 'diligence_voucher';

export interface NameFrameMeta {
  id: string;
  name: string;
  subtitle: string;
  containerClass: string;
  avatarRingClass: string;
  pillTextClass: string;
  accentHex: string;
  shortTag: string;
  artworkId: ChristmasArtworkId;
  tetCardBgUrl: string;
  tetBannerUrl: string;
  tetBannerTextClass: string;
}

export const TET_REWARD_CARD_ASSETS = {
  crimsonTicket: '/assets/aistudio/tet_frames/card_crimson_ticket.png',
  indigoBulb: '/assets/aistudio/tet_frames/card_indigo_bulb.png',
  tealShield: '/assets/aistudio/tet_frames/card_teal_shield.png',
  amberMedal: '/assets/aistudio/tet_frames/card_amber_medal.png',
} as const;

export const SPECIAL_NAME_FRAMES: NameFrameMeta[] = [
  {
    id: 'frame_photon_gold',
    name: 'Khung Quang Tử Vàng',
    subtitle: 'Viền ánh kim rực rỡ dành cho học sinh bứt phá năng lượng',
    containerClass:
      'bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7] to-[#FFEDD5] border-2 border-[#F59E0B] shadow-[0_8px_22px_-10px_rgba(245,158,11,0.55)]',
    avatarRingClass: 'ring-4 ring-amber-400 ring-offset-2 ring-offset-amber-50 shadow-[0_0_18px_rgba(245,158,11,0.7)]',
    pillTextClass: 'text-[#B45309]',
    accentHex: '#D97706',
    shortTag: 'Quang Tử',
    artworkId: 'gift_double_xp',
    tetCardBgUrl: TET_REWARD_CARD_ASSETS.amberMedal,
    tetBannerUrl: '/assets/aistudio/tet_frames/banner_gold_laurel.png',
    tetBannerTextClass: 'text-[#5B3606]',
  },
  {
    id: 'frame_plasma_violet',
    name: 'Khung Plasma Lượng Tử',
    subtitle: 'Hào quang tím lượng tử tôn vinh tư duy Vật lí sắc bén',
    containerClass:
      'bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#E0E7FF] border-2 border-[#7C3AED] shadow-[0_8px_22px_-10px_rgba(124,58,237,0.5)]',
    avatarRingClass: 'ring-4 ring-violet-500 ring-offset-2 ring-offset-violet-50 shadow-[0_0_18px_rgba(124,58,237,0.7)]',
    pillTextClass: 'text-[#5B21B6]',
    accentHex: '#6D28D9',
    shortTag: 'Plasma',
    artworkId: 'gift_ai_hint',
    tetCardBgUrl: TET_REWARD_CARD_ASSETS.indigoBulb,
    tetBannerUrl: '/assets/aistudio/tet_frames/banner_violet_dao.png',
    tetBannerTextClass: 'text-[#2E1A66]',
  },
  {
    id: 'frame_aurora_cyan',
    name: 'Khung Cực Quang Từ Trường',
    subtitle: 'Sắc xanh cực quang mát lành biểu tượng của sự bền bỉ',
    containerClass:
      'bg-gradient-to-r from-[#ECFEFF] via-[#E0F2FE] to-[#CCFBF1] border-2 border-[#0284C7] shadow-[0_8px_22px_-10px_rgba(2,132,199,0.45)]',
    avatarRingClass: 'ring-4 ring-cyan-400 ring-offset-2 ring-offset-cyan-50 shadow-[0_0_18px_rgba(6,182,212,0.7)]',
    pillTextClass: 'text-[#0369A1]',
    accentHex: '#0284C7',
    shortTag: 'Cực Quang',
    artworkId: 'gift_streak_shield',
    tetCardBgUrl: TET_REWARD_CARD_ASSETS.tealShield,
    tetBannerUrl: '/assets/aistudio/tet_frames/banner_teal_lantern.png',
    tetBannerTextClass: 'text-[#0E4A52]',
  },
  {
    id: 'frame_supernova_rose',
    name: 'Khung Siêu Tân Tinh',
    subtitle: 'Năng lượng bùng nổ của những chiến binh luyện đề xuất sắc',
    containerClass:
      'bg-gradient-to-r from-[#FFF7ED] via-[#FFE4E6] to-[#FEF3C7] border-2 border-[#EA580C] shadow-[0_8px_22px_-10px_rgba(234,88,12,0.45)]',
    avatarRingClass: 'ring-4 ring-orange-500 ring-offset-2 ring-offset-orange-50 shadow-[0_0_18px_rgba(234,88,12,0.7)]',
    pillTextClass: 'text-[#C2410C]',
    accentHex: '#EA580C',
    shortTag: 'Tân Tinh',
    artworkId: 'gift_voucher_bonus',
    tetCardBgUrl: TET_REWARD_CARD_ASSETS.crimsonTicket,
    tetBannerUrl: '/assets/aistudio/tet_frames/banner_crimson_mai.png',
    tetBannerTextClass: 'text-[#69100C]',
  },
];

export interface DiligenceVoucherItem {
  id: string;
  code: string;
  title: string;
  reason: string;
  issuedAtIso: string;
  note: string;
}

export interface PendingMysteryBox {
  id: string;
  milestoneKey: string;
  triggerType: 'level_up' | 'streak_5';
  title: string;
  subtitle: string;
  createdAtIso: string;
}

export interface MysteryBoxOpenHistoryItem {
  id: string;
  rewardType: MysteryRewardType;
  rewardTitle: string;
  rewardDetail: string;
  milestoneTitle: string;
  frameId?: string;
  voucherCode?: string;
  openedAtIso: string;
}

export interface StudentRewardState {
  doubleXpCards: number;
  doubleXpArmed: boolean;
  doubleXpSubmissionIds: string[];
  unlockedFrameIds: string[];
  equippedFrameId: string | null;
  vouchers: DiligenceVoucherItem[];
  pendingBoxes: PendingMysteryBox[];
  triggeredMilestones: string[];
  highestKnownLevel: number;
  hydratedOnce: boolean;
  history: MysteryBoxOpenHistoryItem[];
  pinnedTitleId?: string | null;
  pinnedCertBadgeId?: string | null;
  awardedTheoryIds: string[];
  awardedChapterIds: string[];
  awardedLabIds: string[];
  solvedLabIds?: string[];
  theoryAwardedAtById?: Record<string, number>;
  chapterAwardedAtById?: Record<string, number>;
  labAwardedAtById?: Record<string, number>;
  solvedLabAwardedAtById?: Record<string, number>;
  xpResetEpoch?: number;
  avatarConfig?: StudentAvatarConfig | null;
  streak?: number;
  lastActiveDate?: string | null;
  practiceXpDate?: string | null;
  practiceXpToday?: number;
  practiceXpTotal?: number;
  practiceXpWeekKey?: string | null;
  practiceXpThisWeek?: number;
  awardedVideoIds?: string[];
  videoAwardedAtById?: Record<string, number>;
  videoXpTotal?: number;
  videoXpWeekKey?: string | null;
  videoXpThisWeek?: number;
  quests?: StudentQuestState;
}

export function createEmptyRewardState(): StudentRewardState {
  const weekKey = getVietnamWeekStartDateStr();
  return {
    doubleXpCards: 0,
    doubleXpArmed: false,
    doubleXpSubmissionIds: [],
    unlockedFrameIds: [],
    equippedFrameId: null,
    vouchers: [],
    pendingBoxes: [],
    triggeredMilestones: [],
    highestKnownLevel: 1,
    hydratedOnce: false,
    history: [],
    pinnedTitleId: null,
    pinnedCertBadgeId: null,
    awardedTheoryIds: [],
    awardedChapterIds: [],
    awardedLabIds: [],
    solvedLabIds: [],
    xpResetEpoch: 0,
    avatarConfig: null,
    streak: 0,
    lastActiveDate: null,
    practiceXpDate: null,
    practiceXpToday: 0,
    practiceXpTotal: 0,
    practiceXpWeekKey: weekKey,
    practiceXpThisWeek: 0,
    awardedVideoIds: [],
    videoAwardedAtById: {},
    videoXpTotal: 0,
    videoXpWeekKey: weekKey,
    videoXpThisWeek: 0,
    quests: createEmptyQuestState(),
  };
}

function getStorageKey(studentKey: string): string {
  const clean = (studentKey || 'guest')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 96);
  return `${STORAGE_PREFIX}${clean || 'guest'}`;
}

export function getNameFrameMeta(frameId: string | null | undefined): NameFrameMeta | null {
  if (!frameId) return null;
  return SPECIAL_NAME_FRAMES.find((f) => f.id === frameId) ?? null;
}

function sanitizeRewardState(raw: unknown): StudentRewardState {
  const base = createEmptyRewardState();
  if (!raw || typeof raw !== 'object') return base;
  const rec = raw as Partial<StudentRewardState>;

  const validFrameSet = new Set(SPECIAL_NAME_FRAMES.map((f) => f.id));
  const unlockedFrameIds = Array.isArray(rec.unlockedFrameIds)
    ? Array.from(
        new Set(
          rec.unlockedFrameIds.filter(
            (x): x is string => typeof x === 'string' && validFrameSet.has(x)
          )
        )
      )
    : [];

  const equippedFrameId =
    typeof rec.equippedFrameId === 'string' && unlockedFrameIds.includes(rec.equippedFrameId)
      ? rec.equippedFrameId
      : null;

  const doubleXpCards =
    typeof rec.doubleXpCards === 'number' && Number.isFinite(rec.doubleXpCards)
      ? Math.max(0, Math.min(99, Math.floor(rec.doubleXpCards)))
      : 0;

  const currentWeekKey = getVietnamWeekStartDateStr();
  const practiceXpDate = isValidIsoDateStr(rec.practiceXpDate)
    ? rec.practiceXpDate.trim()
    : null;
  const practiceXpToday =
    typeof rec.practiceXpToday === 'number' && Number.isFinite(rec.practiceXpToday)
      ? Math.max(0, Math.min(PRACTICE_XP_DAILY_CAP, Math.round(rec.practiceXpToday)))
      : 0;
  const practiceXpTotal =
    typeof rec.practiceXpTotal === 'number' && Number.isFinite(rec.practiceXpTotal)
      ? Math.max(0, Math.round(rec.practiceXpTotal))
      : 0;
  const rawPracticeWeekKey =
    typeof rec.practiceXpWeekKey === 'string' && isValidIsoDateStr(rec.practiceXpWeekKey)
      ? rec.practiceXpWeekKey.trim()
      : '';
  const practiceXpThisWeek =
    rawPracticeWeekKey === currentWeekKey
      ? Math.min(
          practiceXpTotal,
          typeof rec.practiceXpThisWeek === 'number' && Number.isFinite(rec.practiceXpThisWeek)
            ? Math.max(0, Math.round(rec.practiceXpThisWeek))
            : 0
        )
      : !rawPracticeWeekKey && practiceXpDate && practiceXpDate >= currentWeekKey
        ? Math.min(practiceXpTotal, practiceXpToday)
        : 0;

  const videoXpTotal =
    typeof rec.videoXpTotal === 'number' && Number.isFinite(rec.videoXpTotal)
      ? Math.max(0, Math.round(rec.videoXpTotal))
      : 0;
  const rawVideoWeekKey =
    typeof rec.videoXpWeekKey === 'string' && isValidIsoDateStr(rec.videoXpWeekKey)
      ? rec.videoXpWeekKey.trim()
      : '';
  const videoXpThisWeek =
    rawVideoWeekKey === currentWeekKey &&
    typeof rec.videoXpThisWeek === 'number' &&
    Number.isFinite(rec.videoXpThisWeek)
      ? Math.min(videoXpTotal, Math.max(0, Math.round(rec.videoXpThisWeek)))
      : 0;

  return {
    doubleXpCards,
    doubleXpArmed: doubleXpCards > 0 && Boolean(rec.doubleXpArmed),
    doubleXpSubmissionIds: Array.isArray(rec.doubleXpSubmissionIds)
      ? Array.from(
          new Set(
            rec.doubleXpSubmissionIds.filter(
              (x): x is string => typeof x === 'string' && x.length > 0
            )
          )
        ).slice(-120)
      : [],
    unlockedFrameIds,
    equippedFrameId,
    vouchers: Array.isArray(rec.vouchers)
      ? rec.vouchers
          .filter(
            (v): v is DiligenceVoucherItem =>
              Boolean(v && typeof v === 'object' && typeof v.id === 'string' && typeof v.code === 'string')
          )
          .slice(0, 40)
      : [],
    pendingBoxes: Array.isArray(rec.pendingBoxes)
      ? rec.pendingBoxes
          .filter(
            (b): b is PendingMysteryBox =>
              Boolean(b && typeof b === 'object' && typeof b.id === 'string' && typeof b.milestoneKey === 'string')
          )
          .slice(0, 16)
      : [],
    triggeredMilestones: Array.isArray(rec.triggeredMilestones)
      ? Array.from(
          new Set(
            rec.triggeredMilestones.filter(
              (m): m is string => typeof m === 'string' && m.length > 0
            )
          )
        ).slice(-60)
      : [],
    highestKnownLevel:
      typeof rec.highestKnownLevel === 'number' && Number.isFinite(rec.highestKnownLevel)
        ? Math.max(1, Math.min(STUDENT_RANK_TIERS.length, Math.floor(rec.highestKnownLevel)))
        : 1,
    hydratedOnce: Boolean(rec.hydratedOnce),
    history: Array.isArray(rec.history)
      ? rec.history
          .filter(
            (h): h is MysteryBoxOpenHistoryItem =>
              Boolean(h && typeof h === 'object' && typeof h.id === 'string')
          )
          .slice(0, 30)
      : [],
    pinnedTitleId:
      typeof rec.pinnedTitleId === 'string' && rec.pinnedTitleId.trim()
        ? rec.pinnedTitleId.trim().slice(0, 64)
        : null,
    pinnedCertBadgeId:
      typeof rec.pinnedCertBadgeId === 'string' && rec.pinnedCertBadgeId.trim()
        ? rec.pinnedCertBadgeId.trim().slice(0, 64)
        : null,
    awardedTheoryIds: Array.isArray(rec.awardedTheoryIds)
      ? Array.from(
          new Set(
            rec.awardedTheoryIds.filter(
              (x): x is string => typeof x === 'string' && x.trim().length > 0
            )
          )
        ).slice(0, 150)
      : [],
    awardedChapterIds: Array.isArray(rec.awardedChapterIds)
      ? Array.from(
          new Set(
            rec.awardedChapterIds.filter(
              (x): x is string => typeof x === 'string' && x.trim().length > 0
            )
          )
        ).slice(0, 50)
      : [],
    awardedLabIds: Array.isArray(rec.awardedLabIds)
      ? Array.from(
          new Set(
            rec.awardedLabIds.filter(
              (x): x is string => typeof x === 'string' && x.trim().length > 0
            )
          )
        ).slice(0, 200)
      : [],
    solvedLabIds: Array.isArray(rec.solvedLabIds)
      ? Array.from(
          new Set(
            rec.solvedLabIds.filter(
              (x): x is string => typeof x === 'string' && x.trim().length > 0
            )
          )
        ).slice(0, 200)
      : [],
    theoryAwardedAtById: sanitizeTimestampMap(rec.theoryAwardedAtById, 150),
    chapterAwardedAtById: sanitizeTimestampMap(rec.chapterAwardedAtById, 50),
    labAwardedAtById: sanitizeTimestampMap(rec.labAwardedAtById, 200),
    solvedLabAwardedAtById: sanitizeTimestampMap(rec.solvedLabAwardedAtById, 200),
    xpResetEpoch:
      typeof rec.xpResetEpoch === 'number' && Number.isFinite(rec.xpResetEpoch)
        ? Math.max(0, Math.floor(rec.xpResetEpoch))
        : 0,
    avatarConfig: sanitizeAvatarConfig(rec.avatarConfig),
    streak:
      typeof rec.streak === 'number' && Number.isFinite(rec.streak)
        ? Math.max(0, Math.floor(rec.streak))
        : 0,
    lastActiveDate: isValidIsoDateStr(rec.lastActiveDate) ? rec.lastActiveDate.trim() : null,
    practiceXpDate,
    practiceXpToday,
    practiceXpTotal,
    practiceXpWeekKey: currentWeekKey,
    practiceXpThisWeek,
    awardedVideoIds: Array.isArray(rec.awardedVideoIds)
      ? Array.from(
          new Set(
            rec.awardedVideoIds.filter(
              (x): x is string => typeof x === 'string' && x.trim().length > 0
            )
          )
        ).slice(0, 200)
      : [],
    videoAwardedAtById: sanitizeTimestampMap(rec.videoAwardedAtById, 200),
    videoXpTotal,
    videoXpWeekKey: currentWeekKey,
    videoXpThisWeek,
    quests: sanitizeQuestState(rec.quests),
  };
}

function sanitizeTimestampMap(raw: unknown, maxEntries: number): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>);
  const out: Record<string, number> = {};
  let count = 0;
  for (const [key, val] of entries) {
    if (count >= maxEntries) break;
    const cleanKey = key.trim();
    if (!cleanKey) continue;
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      out[cleanKey] = Math.floor(val);
      count += 1;
    }
  }
  return out;
}

function mergeTimestampMaps(
  a?: Record<string, number>,
  b?: Record<string, number>,
  maxEntries = 150
): Record<string, number> {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  const out: Record<string, number> = {};
  let count = 0;
  for (const k of keys) {
    if (count >= maxEntries) break;
    const va = a?.[k];
    const vb = b?.[k];
    if (va && vb) out[k] = Math.min(va, vb);
    else if (va) out[k] = va;
    else if (vb) out[k] = vb;
    count += 1;
  }
  return out;
}

export function loadStudentRewardState(studentKey: string): StudentRewardState {
  try {
    const raw = window.localStorage.getItem(getStorageKey(studentKey));
    if (!raw) return createEmptyRewardState();
    return sanitizeRewardState(JSON.parse(raw));
  } catch {
    return createEmptyRewardState();
  }
}

export function saveStudentRewardState(
  studentKey: string,
  state: StudentRewardState
): StudentRewardState {
  const clean = sanitizeRewardState(state);
  try {
    window.localStorage.setItem(getStorageKey(studentKey), JSON.stringify(clean));
    window.dispatchEvent(
      new CustomEvent(MYSTERY_REWARDS_UPDATED_EVENT, { detail: { studentKey } })
    );
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}

/**
 * Serializes StudentRewardState into valid JSON strictly within maxLen bytes
 * (Firestore rule limit: 16,000 chars) without ever cutting JSON mid-string or
 * losing XP totals / earned activity IDs.
 */
export function serializeRewardStateSafe(
  stateOrJson: StudentRewardState | string,
  maxLen = 15800
): string {
  if (typeof stateOrJson === 'string') {
    if (stateOrJson.length <= maxLen) {
      try {
        JSON.parse(stateOrJson);
        return stateOrJson;
      } catch {
        // Fall through to re-sanitize if possible
      }
    }
    try {
      const parsed = sanitizeRewardState(JSON.parse(stateOrJson));
      return serializeRewardStateSafe(parsed, maxLen);
    } catch {
      return JSON.stringify(createEmptyRewardState());
    }
  }

  let candidate: StudentRewardState = sanitizeRewardState(stateOrJson);
  let encoded = JSON.stringify(candidate);
  if (encoded.length <= maxLen) return encoded;

  // Step 1: Trim verbose history & voucher notes (zero impact on XP)
  candidate = {
    ...candidate,
    history: candidate.history.slice(0, 10).map((h) => ({
      ...h,
      rewardDetail: (h.rewardDetail || '').slice(0, 120),
    })),
    vouchers: candidate.vouchers.slice(0, 20).map((v) => ({
      ...v,
      note: (v.note || '').slice(0, 80),
    })),
    triggeredMilestones: candidate.triggeredMilestones.slice(-30),
  };
  encoded = JSON.stringify(candidate);
  if (encoded.length <= maxLen) return encoded;

  // Step 2: Drop old timestamp entries older than 21 days (keeps all XP IDs intact!)
  const pruneOldTimestamps = (map?: Record<string, number>): Record<string, number> => {
    if (!map) return {};
    const cutoff = Date.now() - 21 * 24 * 60 * 60 * 1000;
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(map)) {
      if (v >= cutoff) out[k] = v;
    }
    return out;
  };
  candidate = {
    ...candidate,
    history: candidate.history.slice(0, 5),
    theoryAwardedAtById: pruneOldTimestamps(candidate.theoryAwardedAtById),
    chapterAwardedAtById: pruneOldTimestamps(candidate.chapterAwardedAtById),
    labAwardedAtById: pruneOldTimestamps(candidate.labAwardedAtById),
    solvedLabAwardedAtById: pruneOldTimestamps(candidate.solvedLabAwardedAtById),
    videoAwardedAtById: pruneOldTimestamps(candidate.videoAwardedAtById),
  };
  encoded = JSON.stringify(candidate);
  if (encoded.length <= maxLen) return encoded;

  // Step 3: Last-resort compacting of history/vouchers while preserving 100% of XP totals & awarded IDs
  candidate = {
    ...candidate,
    history: [],
    vouchers: candidate.vouchers.slice(0, 8),
    pendingBoxes: candidate.pendingBoxes.slice(0, 6),
    doubleXpSubmissionIds: candidate.doubleXpSubmissionIds.slice(-60),
  };
  encoded = JSON.stringify(candidate);
  return encoded;
}

export function mergeCloudRewardState(
  studentKey: string,
  cloudJson: string | undefined | null
): StudentRewardState {
  const local = loadStudentRewardState(studentKey);
  if (!cloudJson) return local;
  try {
    const cloud = sanitizeRewardState(JSON.parse(cloudJson));
    const mergedMilestones = Array.from(
      new Set([...local.triggeredMilestones, ...cloud.triggeredMilestones])
    );
    const openedMilestoneKeys = new Set(
      [...local.history, ...cloud.history].map((h) => h.milestoneTitle)
    );
    const boxMap = new Map<string, PendingMysteryBox>();
    [...cloud.pendingBoxes, ...local.pendingBoxes].forEach((b) => {
      if (!openedMilestoneKeys.has(b.title)) {
        boxMap.set(b.milestoneKey, b);
      }
    });

    const voucherMap = new Map<string, DiligenceVoucherItem>();
    [...cloud.vouchers, ...local.vouchers].forEach((v) => voucherMap.set(v.id, v));

    const historyMap = new Map<string, MysteryBoxOpenHistoryItem>();
    [...cloud.history, ...local.history].forEach((h) => historyMap.set(h.id, h));

    const unlockedFrameIds = Array.from(
      new Set([...cloud.unlockedFrameIds, ...local.unlockedFrameIds])
    );
    const equippedFrameId =
      local.equippedFrameId && unlockedFrameIds.includes(local.equippedFrameId)
        ? local.equippedFrameId
        : cloud.equippedFrameId && unlockedFrameIds.includes(cloud.equippedFrameId)
          ? cloud.equippedFrameId
          : null;

    const localEpoch = Number(local.xpResetEpoch || 0);
    const cloudEpoch = Number(cloud.xpResetEpoch || 0);
    const effectiveEpoch = Math.max(localEpoch, cloudEpoch);

    const awardedTheoryIds =
      cloudEpoch > localEpoch
        ? [...(cloud.awardedTheoryIds || [])]
        : localEpoch > cloudEpoch
          ? [...(local.awardedTheoryIds || [])]
          : Array.from(
              new Set([...(cloud.awardedTheoryIds || []), ...(local.awardedTheoryIds || [])])
            );

    const awardedChapterIds =
      cloudEpoch > localEpoch
        ? [...(cloud.awardedChapterIds || [])]
        : localEpoch > cloudEpoch
          ? [...(local.awardedChapterIds || [])]
          : Array.from(
              new Set([...(cloud.awardedChapterIds || []), ...(local.awardedChapterIds || [])])
            );

    const awardedLabIds =
      cloudEpoch > localEpoch
        ? [...(cloud.awardedLabIds || [])]
        : localEpoch > cloudEpoch
          ? [...(local.awardedLabIds || [])]
          : Array.from(
              new Set([...(cloud.awardedLabIds || []), ...(local.awardedLabIds || [])])
            );

    const solvedLabIds =
      cloudEpoch > localEpoch
        ? [...(cloud.solvedLabIds || [])]
        : localEpoch > cloudEpoch
          ? [...(local.solvedLabIds || [])]
          : Array.from(
              new Set([...(cloud.solvedLabIds || []), ...(local.solvedLabIds || [])])
            );

    if (awardedTheoryIds.length > 0) {
      const currentMastered = loadMasteredFormIds();
      let changed = false;
      awardedTheoryIds.forEach((id) => {
        if (!currentMastered.has(id)) {
          currentMastered.add(id);
          changed = true;
        }
      });
      if (changed) {
        saveMasteredFormIds(currentMastered);
      }
    }

    if (awardedLabIds.length > 0) {
      const currentCompleted = loadCompletedWorksheetIds();
      let changed = false;
      awardedLabIds.forEach((id) => {
        if (!currentCompleted.has(id)) {
          currentCompleted.add(id);
          changed = true;
        }
      });
      if (changed) {
        saveCompletedWorksheetIds(currentCompleted);
      }
    }

    if (solvedLabIds.length > 0) {
      const currentSolved = loadSolvedLabIds();
      let changed = false;
      solvedLabIds.forEach((id) => {
        if (!currentSolved.has(id)) {
          currentSolved.add(id);
          changed = true;
        }
      });
      if (changed) {
        saveSolvedLabIds(currentSolved);
      }
    }

    const weekKey = getVietnamWeekStartDateStr();
    const localVideoWeekXp =
      local.videoXpWeekKey === weekKey ? Math.max(0, Math.round(local.videoXpThisWeek || 0)) : 0;
    const cloudVideoWeekXp =
      cloud.videoXpWeekKey === weekKey ? Math.max(0, Math.round(cloud.videoXpThisWeek || 0)) : 0;
    const mergedVideoXpTotal = Math.max(
      Math.max(0, Math.round(local.videoXpTotal || 0)),
      Math.max(0, Math.round(cloud.videoXpTotal || 0))
    );

    const merged: StudentRewardState = {
      doubleXpCards: Math.max(local.doubleXpCards, cloud.doubleXpCards),
      doubleXpArmed: local.doubleXpArmed || cloud.doubleXpArmed,
      doubleXpSubmissionIds: Array.from(
        new Set([...cloud.doubleXpSubmissionIds, ...local.doubleXpSubmissionIds])
      ),
      unlockedFrameIds,
      equippedFrameId,
      vouchers: Array.from(voucherMap.values()).sort(
        (a, b) => (Date.parse(b.issuedAtIso) || 0) - (Date.parse(a.issuedAtIso) || 0)
      ),
      pendingBoxes: Array.from(boxMap.values()),
      triggeredMilestones: mergedMilestones,
      highestKnownLevel: Math.max(local.highestKnownLevel, cloud.highestKnownLevel),
      hydratedOnce: local.hydratedOnce || cloud.hydratedOnce,
      history: Array.from(historyMap.values())
        .sort((a, b) => (Date.parse(b.openedAtIso) || 0) - (Date.parse(a.openedAtIso) || 0))
        .slice(0, 30),
      pinnedTitleId: local.pinnedTitleId || cloud.pinnedTitleId || null,
      pinnedCertBadgeId: local.pinnedCertBadgeId || cloud.pinnedCertBadgeId || null,
      awardedTheoryIds,
      awardedChapterIds,
      awardedLabIds,
      solvedLabIds,
      theoryAwardedAtById: mergeTimestampMaps(local.theoryAwardedAtById, cloud.theoryAwardedAtById, 150),
      chapterAwardedAtById: mergeTimestampMaps(local.chapterAwardedAtById, cloud.chapterAwardedAtById, 50),
      labAwardedAtById: mergeTimestampMaps(local.labAwardedAtById, cloud.labAwardedAtById, 200),
      solvedLabAwardedAtById: mergeTimestampMaps(
        local.solvedLabAwardedAtById,
        cloud.solvedLabAwardedAtById,
        200
      ),
      xpResetEpoch: effectiveEpoch,
      avatarConfig: local.avatarConfig || cloud.avatarConfig || null,
      ...mergeStreakState(local, cloud),
      ...mergePracticeXpState(local, cloud),
      awardedVideoIds: Array.from(
        new Set([...(cloud.awardedVideoIds || []), ...(local.awardedVideoIds || [])])
      ).slice(0, 200),
      videoAwardedAtById: mergeTimestampMaps(local.videoAwardedAtById, cloud.videoAwardedAtById, 200),
      videoXpTotal: mergedVideoXpTotal,
      videoXpWeekKey: weekKey,
      videoXpThisWeek: Math.min(mergedVideoXpTotal, Math.max(localVideoWeekXp, cloudVideoWeekXp)),
      quests: mergeQuestStates(local.quests, cloud.quests),
    };
    return saveStudentRewardState(studentKey, merged);
  } catch {
    return local;
  }
}

function mergeStreakState(
  local: StudentRewardState,
  cloud: StudentRewardState
): { streak: number; lastActiveDate: string | null } {
  const lDate = isValidIsoDateStr(local.lastActiveDate) ? local.lastActiveDate.trim() : '';
  const cDate = isValidIsoDateStr(cloud.lastActiveDate) ? cloud.lastActiveDate.trim() : '';
  const lStreak = Math.max(0, Math.floor(local.streak || 0));
  const cStreak = Math.max(0, Math.floor(cloud.streak || 0));

  if (lDate && cDate) {
    if (lDate > cDate) return { streak: lStreak, lastActiveDate: lDate };
    if (cDate > lDate) return { streak: cStreak, lastActiveDate: cDate };
    return { streak: Math.max(lStreak, cStreak), lastActiveDate: lDate };
  }
  if (lDate) return { streak: lStreak, lastActiveDate: lDate };
  if (cDate) return { streak: cStreak, lastActiveDate: cDate };
  return { streak: Math.max(lStreak, cStreak), lastActiveDate: null };
}

export interface AwardXpParams {
  studentKey: string;
  amount: number;
  source?: string;
  now?: Date;
  state?: StudentRewardState;
}

export interface AwardXpResult {
  state: StudentRewardState;
  xpAwarded: number;
  streak: number;
  lastActiveDate: string | null;
  streakUpdated: boolean;
}

/**
 * Unified XP award entry point. Whenever a student earns XP > 0 from any action
 * (exam, practice, theory quiz, lab challenge, handwritten submission, daily reward, etc.),
 * streak and lastActiveDate are updated atomically in Vietnam timezone (Asia/Ho_Chi_Minh).
 */
export function awardXP(params: AwardXpParams): AwardXpResult {
  const base = params.state ? sanitizeRewardState(params.state) : loadStudentRewardState(params.studentKey);
  const xpAwarded = Math.max(0, Math.round(Number(params.amount) || 0));
  if (xpAwarded <= 0) {
    return {
      state: base,
      xpAwarded: 0,
      streak: Math.max(0, Math.floor(base.streak || 0)),
      lastActiveDate: isValidIsoDateStr(base.lastActiveDate) ? base.lastActiveDate.trim() : null,
      streakUpdated: false,
    };
  }

  const now = params.now ?? new Date();
  const nextStreakOutcome = computeNextStreak(base.streak, base.lastActiveDate, now);
  const updated = saveStudentRewardState(params.studentKey, {
    ...base,
    streak: nextStreakOutcome.streak,
    lastActiveDate: nextStreakOutcome.lastActiveDate,
  });
  markStreakActivityToday(now);

  return {
    state: updated,
    xpAwarded,
    streak: nextStreakOutcome.streak,
    lastActiveDate: nextStreakOutcome.lastActiveDate,
    streakUpdated: nextStreakOutcome.changed,
  };
}

export const addXP = awardXP;
export const awardXPAndUpdateStreak = awardXP;

export function recordQuestAction(params: {
  studentKey: string;
  actionKey: QuestActionKey;
  delta?: number;
  now?: Date;
  state?: StudentRewardState;
}): StudentRewardState {
  const now = params.now ?? new Date();
  const base = params.state
    ? sanitizeRewardState(params.state)
    : loadStudentRewardState(params.studentKey);
  const nextQuests = incrementQuestActionInState(
    base.quests,
    params.actionKey,
    params.delta ?? 1,
    now
  );
  return saveStudentRewardState(params.studentKey, {
    ...base,
    quests: nextQuests,
  });
}

export interface ClaimQuestRewardResult {
  success: boolean;
  quest: QuestDefinition | null;
  xpAwarded: number;
  state: StudentRewardState;
  streak: number;
  lastActiveDate: string | null;
  streakUpdated: boolean;
}

/**
 * Claims a completed system quest reward and ALWAYS routes the XP payout
 * through the unified awardXPAndUpdateStreak function to maintain streak
 * in Asia/Ho_Chi_Minh timezone.
 */
export function claimSystemQuestReward(params: {
  studentKey: string;
  questId: string;
  currentStreak: number;
  todayCompleted?: boolean;
  now?: Date;
  state?: StudentRewardState;
}): ClaimQuestRewardResult {
  const now = params.now ?? new Date();
  const base = params.state
    ? sanitizeRewardState(params.state)
    : loadStudentRewardState(params.studentKey);
  const questState = sanitizeQuestState(base.quests, now);

  const views = evaluateSystemQuests({
    questState,
    currentStreak: params.currentStreak,
    todayCompleted: params.todayCompleted,
    now,
  });
  const target = views.find((v) => v.quest.id === params.questId);
  if (!target || !target.canClaim) {
    return {
      success: false,
      quest: target?.quest ?? SYSTEM_QUEST_DEFINITIONS.find((q) => q.id === params.questId) ?? null,
      xpAwarded: 0,
      state: base,
      streak: Math.max(0, Math.floor(base.streak || 0)),
      lastActiveDate: isValidIsoDateStr(base.lastActiveDate) ? base.lastActiveDate.trim() : null,
      streakUpdated: false,
    };
  }

  const q = target.quest;
  const nextQuestState: StudentQuestState = {
    ...questState,
    dailyClaimedIds:
      q.tab === 'daily'
        ? Array.from(new Set([...questState.dailyClaimedIds, q.id]))
        : questState.dailyClaimedIds,
    weeklyClaimedIds:
      q.tab === 'weekly'
        ? Array.from(new Set([...questState.weeklyClaimedIds, q.id]))
        : questState.weeklyClaimedIds,
    milestoneClaimedIds:
      q.tab === 'milestone'
        ? Array.from(new Set([...questState.milestoneClaimedIds, q.id]))
        : questState.milestoneClaimedIds,
    claimedQuestXpTotal: questState.claimedQuestXpTotal + q.xpReward,
    claimedQuestXpWeekKey: getVietnamWeekStartDateStr(now),
    claimedQuestXpThisWeek: (questState.claimedQuestXpThisWeek || 0) + q.xpReward,
  };

  const awarded = awardXPAndUpdateStreak({
    studentKey: params.studentKey,
    amount: q.xpReward,
    source: `quest_${q.tab}_${q.id}`,
    now,
    state: {
      ...base,
      quests: nextQuestState,
    },
  });

  return {
    success: true,
    quest: q,
    xpAwarded: awarded.xpAwarded,
    state: awarded.state,
    streak: awarded.streak,
    lastActiveDate: awarded.lastActiveDate,
    streakUpdated: awarded.streakUpdated,
  };
}

function mergePracticeXpState(
  local: StudentRewardState,
  cloud: StudentRewardState
): {
  practiceXpDate: string | null;
  practiceXpToday: number;
  practiceXpTotal: number;
  practiceXpWeekKey: string;
  practiceXpThisWeek: number;
} {
  const weekKey = getVietnamWeekStartDateStr();
  const lDate = isValidIsoDateStr(local.practiceXpDate) ? local.practiceXpDate.trim() : '';
  const cDate = isValidIsoDateStr(cloud.practiceXpDate) ? cloud.practiceXpDate.trim() : '';
  const lToday = Math.max(0, Math.round(local.practiceXpToday || 0));
  const cToday = Math.max(0, Math.round(cloud.practiceXpToday || 0));
  const practiceXpTotal = Math.max(
    Math.max(0, Math.round(local.practiceXpTotal || 0)),
    Math.max(0, Math.round(cloud.practiceXpTotal || 0))
  );
  const lWeekXp =
    local.practiceXpWeekKey === weekKey ? Math.max(0, Math.round(local.practiceXpThisWeek || 0)) : 0;
  const cWeekXp =
    cloud.practiceXpWeekKey === weekKey ? Math.max(0, Math.round(cloud.practiceXpThisWeek || 0)) : 0;
  const practiceXpThisWeek = Math.min(practiceXpTotal, Math.max(lWeekXp, cWeekXp));

  if (lDate && cDate) {
    if (lDate > cDate) {
      return {
        practiceXpDate: lDate,
        practiceXpToday: lToday,
        practiceXpTotal,
        practiceXpWeekKey: weekKey,
        practiceXpThisWeek,
      };
    }
    if (cDate > lDate) {
      return {
        practiceXpDate: cDate,
        practiceXpToday: cToday,
        practiceXpTotal,
        practiceXpWeekKey: weekKey,
        practiceXpThisWeek,
      };
    }
    return {
      practiceXpDate: lDate,
      practiceXpToday: Math.min(PRACTICE_XP_DAILY_CAP, Math.max(lToday, cToday)),
      practiceXpTotal,
      practiceXpWeekKey: weekKey,
      practiceXpThisWeek,
    };
  }
  if (lDate) {
    return {
      practiceXpDate: lDate,
      practiceXpToday: lToday,
      practiceXpTotal,
      practiceXpWeekKey: weekKey,
      practiceXpThisWeek,
    };
  }
  if (cDate) {
    return {
      practiceXpDate: cDate,
      practiceXpToday: cToday,
      practiceXpTotal,
      practiceXpWeekKey: weekKey,
      practiceXpThisWeek,
    };
  }
  return {
    practiceXpDate: null,
    practiceXpToday: 0,
    practiceXpTotal,
    practiceXpWeekKey: weekKey,
    practiceXpThisWeek,
  };
}

export interface AwardPracticeXpParams {
  studentKey: string;
  correctCount: number;
  totalQuestions: number;
  score10: number;
  durationSeconds?: number;
  source?: string;
  now?: Date;
  state?: StudentRewardState;
}

export interface AwardPracticeXpResult {
  state: StudentRewardState;
  xpAwarded: number;
  practiceXpToday: number;
  practiceXpTotal: number;
  dailyCap: number;
  attemptCap: number;
  calc: PracticeXpCalcResult;
  streak: number;
  lastActiveDate: string | null;
  streakUpdated: boolean;
}

/**
 * Awards capped practice XP (per-attempt and per Vietnam day) without touching
 * official exam scores/reports. Still routes through unified awardXP so the
 * student's daily streak in Asia/Ho_Chi_Minh is kept intact.
 */
export function awardPracticeXP(params: AwardPracticeXpParams): AwardPracticeXpResult {
  const now = params.now ?? new Date();
  const todayVn = getVietnamDateStr(now);
  const base = params.state
    ? sanitizeRewardState(params.state)
    : loadStudentRewardState(params.studentKey);

  const weekKey = getVietnamWeekStartDateStr(now);
  const usedToday = base.practiceXpDate === todayVn ? Math.max(0, Math.round(base.practiceXpToday || 0)) : 0;
  const usedThisWeek =
    base.practiceXpWeekKey === weekKey ? Math.max(0, Math.round(base.practiceXpThisWeek || 0)) : 0;
  const calc = computeCappedPracticeXp({
    correctCount: params.correctCount,
    totalQuestions: params.totalQuestions,
    score10: params.score10,
    dailyPracticeXpUsed: usedToday,
    durationSeconds: params.durationSeconds,
  });

  const nextToday = Math.min(PRACTICE_XP_DAILY_CAP, usedToday + calc.xpToAward);
  const nextTotal = Math.max(0, Math.round(base.practiceXpTotal || 0)) + calc.xpToAward;
  const nextThisWeek = Math.min(nextTotal, usedThisWeek + calc.xpToAward);

  const draftState: StudentRewardState = {
    ...base,
    practiceXpDate: todayVn,
    practiceXpToday: nextToday,
    practiceXpTotal: nextTotal,
    practiceXpWeekKey: weekKey,
    practiceXpThisWeek: nextThisWeek,
    quests: incrementQuestActionInState(
      base.quests,
      'complete_quiz_or_practice',
      1,
      now
    ),
  };

  if (calc.xpToAward > 0) {
    const xpRes = awardXPAndUpdateStreak({
      studentKey: params.studentKey,
      amount: calc.xpToAward,
      source: params.source || 'practice_exam',
      now,
      state: draftState,
    });
    return {
      state: xpRes.state,
      xpAwarded: xpRes.xpAwarded,
      practiceXpToday: nextToday,
      practiceXpTotal: nextTotal,
      dailyCap: PRACTICE_XP_DAILY_CAP,
      attemptCap: PRACTICE_XP_PER_ATTEMPT_CAP,
      calc,
      streak: xpRes.streak,
      lastActiveDate: xpRes.lastActiveDate,
      streakUpdated: xpRes.streakUpdated,
    };
  }

  return {
    state: draftState,
    xpAwarded: 0,
    practiceXpToday: usedToday,
    practiceXpTotal: Math.max(0, Math.round(base.practiceXpTotal || 0)),
    dailyCap: PRACTICE_XP_DAILY_CAP,
    attemptCap: PRACTICE_XP_PER_ATTEMPT_CAP,
    calc,
    streak: Math.max(0, Math.floor(base.streak || 0)),
    lastActiveDate: isValidIsoDateStr(base.lastActiveDate) ? base.lastActiveDate.trim() : null,
    streakUpdated: false,
  };
}

export function evaluateRewardMilestones(params: {
  studentKey: string;
  currentLevel: number;
  streakCount: number;
}): { state: StudentRewardState; newBoxesAdded: number } {
  const { studentKey, currentLevel, streakCount } = params;
  const prev = loadStudentRewardState(studentKey);
  const next: StudentRewardState = {
    ...prev,
    pendingBoxes: [...prev.pendingBoxes],
    triggeredMilestones: [...prev.triggeredMilestones],
  };

  const milestoneSet = new Set(next.triggeredMilestones);
  const queuedKeys = new Set(next.pendingBoxes.map((b) => b.milestoneKey));
  let newBoxesAdded = 0;

  if (!next.hydratedOnce) {
    next.hydratedOnce = true;
    next.highestKnownLevel = Math.max(1, currentLevel);
    for (let lvl = 2; lvl <= currentLevel; lvl += 1) {
      milestoneSet.add(`level_${lvl}`);
    }
  } else if (currentLevel > next.highestKnownLevel) {
    for (let lvl = next.highestKnownLevel + 1; lvl <= currentLevel; lvl += 1) {
      const mKey = `level_${lvl}`;
      if (!milestoneSet.has(mKey) && !queuedKeys.has(mKey)) {
        const tier = STUDENT_RANK_TIERS.find((t) => t.level === lvl);
        next.pendingBoxes.push({
          id: `box_${mKey}_${Date.now().toString(36)}`,
          milestoneKey: mKey,
          triggerType: 'level_up',
          title: `Thăng cấp mới: Cấp ${lvl}!`,
          subtitle: tier
            ? `Chúc mừng bạn đạt danh hiệu «${tier.title}» (${tier.minXp.toLocaleString('vi-VN')} XP)`
            : `Chúc mừng bạn vượt mốc Cấp ${lvl}`,
          createdAtIso: new Date().toISOString(),
        });
        milestoneSet.add(mKey);
        queuedKeys.add(mKey);
        newBoxesAdded += 1;
      }
    }
    next.highestKnownLevel = currentLevel;
  }

  if (streakCount >= 5) {
    const milestoneDay = Math.floor(streakCount / 5) * 5;
    const sKey = `streak_${milestoneDay}`;
    if (!milestoneSet.has(sKey) && !queuedKeys.has(sKey)) {
      next.pendingBoxes.push({
        id: `box_${sKey}_${Date.now().toString(36)}`,
        milestoneKey: sKey,
        triggerType: 'streak_5',
        title: `Chuỗi ${milestoneDay} ngày luyện tập liên tiếp!`,
        subtitle: `Phần thưởng ghi nhận tinh thần bền bỉ ${streakCount} ngày không gián đoạn`,
        createdAtIso: new Date().toISOString(),
      });
      milestoneSet.add(sKey);
      queuedKeys.add(sKey);
      newBoxesAdded += 1;
    }
  }

  next.triggeredMilestones = Array.from(milestoneSet);

  if (
    newBoxesAdded > 0 ||
    !prev.hydratedOnce ||
    next.highestKnownLevel !== prev.highestKnownLevel
  ) {
    const saved = saveStudentRewardState(studentKey, next);
    return { state: saved, newBoxesAdded };
  }
  return { state: prev, newBoxesAdded: 0 };
}

export interface OpenedBoxOutcome {
  state: StudentRewardState;
  rewardType: MysteryRewardType;
  rewardTitle: string;
  rewardDescription: string;
  frameMeta?: NameFrameMeta;
  voucher?: DiligenceVoucherItem;
  milestoneTitle: string;
}

export function openPendingMysteryBox(
  studentKey: string,
  boxId: string
): OpenedBoxOutcome | null {
  const prev = loadStudentRewardState(studentKey);
  const targetBox = prev.pendingBoxes.find((b) => b.id === boxId);
  if (!targetBox) return null;

  const remainingBoxes = prev.pendingBoxes.filter((b) => b.id !== boxId);
  const unownedFrames = SPECIAL_NAME_FRAMES.filter(
    (f) => !prev.unlockedFrameIds.includes(f.id)
  );

  const roll = Math.random();
  let chosenType: MysteryRewardType;
  if (unownedFrames.length > 0) {
    if (roll < 0.38) {
      chosenType = 'double_xp_card';
    } else if (roll < 0.72) {
      chosenType = 'name_frame';
    } else {
      chosenType = 'diligence_voucher';
    }
  } else {
    chosenType = roll < 0.56 ? 'double_xp_card' : 'diligence_voucher';
  }

  const nowIso = new Date().toISOString();
  const nextState: StudentRewardState = {
    ...prev,
    pendingBoxes: remainingBoxes,
    unlockedFrameIds: [...prev.unlockedFrameIds],
    vouchers: [...prev.vouchers],
    history: [...prev.history],
  };

  let rewardTitle = '';
  let rewardDescription = '';
  let frameMeta: NameFrameMeta | undefined;
  let voucher: DiligenceVoucherItem | undefined;

  if (chosenType === 'double_xp_card') {
    nextState.doubleXpCards = Math.min(99, nextState.doubleXpCards + 1);
    nextState.doubleXpArmed = true;
    rewardTitle = 'Thẻ nhân đôi XP bài kế tiếp (×2 XP)';
    rewardDescription =
      'Khi kích hoạt, bài làm tiếp theo đạt từ 5,0 điểm trở lên sẽ được nhân đôi toàn bộ XP nhận được.';
  } else if (chosenType === 'name_frame' && unownedFrames.length > 0) {
    const picked = unownedFrames[Math.floor(Math.random() * unownedFrames.length)];
    frameMeta = picked;
    nextState.unlockedFrameIds.push(picked.id);
    if (!nextState.equippedFrameId) {
      nextState.equippedFrameId = picked.id;
    }
    rewardTitle = `Huy hiệu khung tên: ${picked.name}`;
    rewardDescription = picked.subtitle;
  } else {
    chosenType = 'diligence_voucher';
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const code = `VL-CC-${randomDigits}`;
    voucher = {
      id: `vch_${Date.now().toString(36)}_${randomDigits}`,
      code,
      title: 'Phiếu thưởng chuyên cần từ Giáo viên',
      reason: targetBox.title,
      issuedAtIso: nowIso,
      note: 'Ghi nhận tinh thần tự học Vật lí nghiêm túc. Xuất trình mã phiếu cho giáo viên để nhận điểm cộng chuyên cần hoặc quà lớp.',
    };
    nextState.vouchers.unshift(voucher);
    rewardTitle = `Phiếu thưởng chuyên cần (${code})`;
    rewardDescription = voucher.note;
  }

  nextState.history.unshift({
    id: `hist_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    rewardType: chosenType,
    rewardTitle,
    rewardDetail: rewardDescription,
    milestoneTitle: targetBox.title,
    ...(frameMeta ? { frameId: frameMeta.id } : {}),
    ...(voucher ? { voucherCode: voucher.code } : {}),
    openedAtIso: nowIso,
  });
  nextState.history = nextState.history.slice(0, 30);

  const saved = saveStudentRewardState(studentKey, nextState);
  return {
    state: saved,
    rewardType: chosenType,
    rewardTitle,
    rewardDescription,
    frameMeta,
    voucher,
    milestoneTitle: targetBox.title,
  };
}

export function toggleDoubleXpArmed(
  studentKey: string,
  armed: boolean
): StudentRewardState {
  const prev = loadStudentRewardState(studentKey);
  if (prev.doubleXpCards <= 0) {
    return saveStudentRewardState(studentKey, { ...prev, doubleXpArmed: false });
  }
  return saveStudentRewardState(studentKey, { ...prev, doubleXpArmed: armed });
}

export function equipStudentNameFrame(
  studentKey: string,
  frameId: string | null
): StudentRewardState {
  const prev = loadStudentRewardState(studentKey);
  const nextFrameId =
    frameId && prev.unlockedFrameIds.includes(frameId) ? frameId : null;
  return saveStudentRewardState(studentKey, {
    ...prev,
    equippedFrameId: nextFrameId,
  });
}

export function saveStudentAvatarPreference(
  studentKey: string,
  avatarConfig: StudentAvatarConfig
): StudentRewardState {
  const prev = loadStudentRewardState(studentKey);
  const cleanAvatar = sanitizeAvatarConfig(avatarConfig);
  const requestedFrame = cleanAvatar?.frameId || null;
  const nextFrameId =
    requestedFrame && prev.unlockedFrameIds.includes(requestedFrame)
      ? requestedFrame
      : requestedFrame === null
        ? prev.equippedFrameId
        : prev.equippedFrameId;
  return saveStudentRewardState(studentKey, {
    ...prev,
    equippedFrameId:
      avatarConfig.frameId !== undefined
        ? requestedFrame && prev.unlockedFrameIds.includes(requestedFrame)
          ? requestedFrame
          : null
        : nextFrameId,
    avatarConfig: cleanAvatar,
  });
}

export function consumeDoubleXpCardForSubmission(
  studentKey: string,
  submissionId: string
): StudentRewardState {
  const prev = loadStudentRewardState(studentKey);
  if (prev.doubleXpCards <= 0) return prev;
  if (prev.doubleXpSubmissionIds.includes(submissionId)) return prev;
  return saveStudentRewardState(studentKey, {
    ...prev,
    doubleXpCards: Math.max(0, prev.doubleXpCards - 1),
    doubleXpArmed: false,
    doubleXpSubmissionIds: [...prev.doubleXpSubmissionIds, submissionId].slice(-120),
  });
}

export function pinStudentDisplayShowcase(
  studentKey: string,
  patch: {
    pinnedTitleId?: string | null;
    pinnedCertBadgeId?: string | null;
  }
): StudentRewardState {
  const prev = loadStudentRewardState(studentKey);
  return saveStudentRewardState(studentKey, {
    ...prev,
    ...(patch.pinnedTitleId !== undefined ? { pinnedTitleId: patch.pinnedTitleId } : {}),
    ...(patch.pinnedCertBadgeId !== undefined
      ? { pinnedCertBadgeId: patch.pinnedCertBadgeId }
      : {}),
  });
}

export interface AwardTheoryQuizResult {
  state: StudentRewardState;
  xpGained: number;
  theoryAwardedNow: boolean;
  chapterAwardedNow: boolean;
}

export function awardTheoryQuizCompletion(params: {
  studentKey: string;
  theoryId: string;
  chapterId: string;
  chapterFormIds: string[];
}): AwardTheoryQuizResult {
  const { studentKey, theoryId, chapterId, chapterFormIds } = params;
  const prev = loadStudentRewardState(studentKey);

  const nextMastered = loadMasteredFormIds();
  nextMastered.add(theoryId);
  saveMasteredFormIds(nextMastered);

  const awardedTheorySet = new Set(prev.awardedTheoryIds || []);
  const awardedChapterSet = new Set(prev.awardedChapterIds || []);

  const nowMs = Date.now();
  const nextTheoryTimes: Record<string, number> = { ...(prev.theoryAwardedAtById || {}) };
  const nextChapterTimes: Record<string, number> = { ...(prev.chapterAwardedAtById || {}) };

  let xpGained = 0;
  let theoryAwardedNow = false;
  let chapterAwardedNow = false;

  if (!awardedTheorySet.has(theoryId)) {
    awardedTheorySet.add(theoryId);
    nextTheoryTimes[theoryId] = nowMs;
    xpGained += 25;
    theoryAwardedNow = true;
  }

  const isChapterDone =
    chapterFormIds.length > 0 &&
    chapterFormIds.every((id) => nextMastered.has(id) || awardedTheorySet.has(id));
  if (isChapterDone && !awardedChapterSet.has(chapterId)) {
    awardedChapterSet.add(chapterId);
    nextChapterTimes[chapterId] = nowMs;
    xpGained += 50;
    chapterAwardedNow = true;
  }

  const draftState: StudentRewardState = {
    ...prev,
    awardedTheoryIds: Array.from(awardedTheorySet),
    awardedChapterIds: Array.from(awardedChapterSet),
    theoryAwardedAtById: nextTheoryTimes,
    chapterAwardedAtById: nextChapterTimes,
    quests: incrementQuestActionInState(
      prev.quests,
      'complete_quiz_or_practice',
      1,
      new Date(nowMs)
    ),
  };

  const nextState =
    xpGained > 0
      ? awardXPAndUpdateStreak({
          studentKey,
          amount: xpGained,
          source: 'theory_quiz',
          now: new Date(nowMs),
          state: draftState,
        }).state
      : saveStudentRewardState(studentKey, draftState);

  return {
    state: nextState,
    xpGained,
    theoryAwardedNow,
    chapterAwardedNow,
  };
}

export interface AwardLabChallengeResult {
  state: StudentRewardState;
  xpGained: number;
  awardedNow: boolean;
}

export function awardLabChallengeCompletion(params: {
  studentKey: string;
  labId: string;
  xpReward?: number;
}): AwardLabChallengeResult {
  const { studentKey, labId, xpReward = WORKSHEET_XP_REWARD } = params;
  const prev = loadStudentRewardState(studentKey);
  const nextCompleted = loadCompletedWorksheetIds();
  if (!nextCompleted.has(labId)) {
    nextCompleted.add(labId);
    saveCompletedWorksheetIds(nextCompleted);
  }

  const awardedLabSet = new Set(prev.awardedLabIds || []);
  const nextLabTimes: Record<string, number> = { ...(prev.labAwardedAtById || {}) };
  const nowMs = Date.now();
  let xpGained = 0;
  let awardedNow = false;
  if (!awardedLabSet.has(labId)) {
    awardedLabSet.add(labId);
    nextLabTimes[labId] = nowMs;
    xpGained = Math.max(0, Math.round(xpReward || WORKSHEET_XP_REWARD));
    awardedNow = true;
  }

  const draftState: StudentRewardState = {
    ...prev,
    awardedLabIds: Array.from(awardedLabSet),
    labAwardedAtById: nextLabTimes,
    quests: incrementQuestActionInState(
      prev.quests,
      'complete_3d_lab',
      1,
      new Date(nowMs)
    ),
  };

  const nextState =
    xpGained > 0
      ? awardXPAndUpdateStreak({
          studentKey,
          amount: xpGained,
          source: 'lab_challenge',
          now: new Date(nowMs),
          state: draftState,
        }).state
      : saveStudentRewardState(studentKey, draftState);

  return {
    state: nextState,
    xpGained,
    awardedNow,
  };
}

export function awardLabBankQuestionCompletion(params: {
  studentKey: string;
  questionId: string;
  xpReward?: number;
}): AwardLabChallengeResult {
  const { studentKey, questionId, xpReward = 15 } = params;
  const cleanId = (questionId || '').trim();
  const prev = loadStudentRewardState(studentKey);
  const nextSolved = loadSolvedLabIds();
  if (cleanId && !nextSolved.has(cleanId)) {
    nextSolved.add(cleanId);
    saveSolvedLabIds(nextSolved);
  }

  const solvedSet = new Set(prev.solvedLabIds || []);
  const nextSolvedTimes: Record<string, number> = { ...(prev.solvedLabAwardedAtById || {}) };
  const now = new Date();
  const nowMs = now.getTime();
  let xpGained = 0;
  let awardedNow = false;
  if (cleanId && !solvedSet.has(cleanId)) {
    solvedSet.add(cleanId);
    nextSolvedTimes[cleanId] = nowMs;
    xpGained = Math.max(0, Math.round(xpReward || 15));
    awardedNow = true;
  }

  const draftState: StudentRewardState = {
    ...prev,
    solvedLabIds: Array.from(solvedSet).slice(0, 200),
    solvedLabAwardedAtById: nextSolvedTimes,
    quests: incrementQuestActionInState(
      prev.quests,
      'complete_3d_lab',
      1,
      now
    ),
  };

  const nextState =
    xpGained > 0
      ? awardXPAndUpdateStreak({
          studentKey,
          amount: xpGained,
          source: 'lab_bank',
          now,
          state: draftState,
        }).state
      : saveStudentRewardState(studentKey, draftState);

  return {
    state: nextState,
    xpGained,
    awardedNow,
  };
}

export interface AwardPhysicsVideoResult {
  state: StudentRewardState;
  xpGained: number;
  awardedNow: boolean;
  streak: number;
  lastActiveDate: string | null;
}

export function awardPhysicsVideoCompletion(params: {
  studentKey: string;
  videoId: string;
  xpReward?: number;
}): AwardPhysicsVideoResult {
  const { studentKey, videoId, xpReward = 25 } = params;
  const cleanId = (videoId || '').trim();
  const prev = loadStudentRewardState(studentKey);
  const now = new Date();
  const nowMs = now.getTime();
  const weekKey = getVietnamWeekStartDateStr(now);

  const awardedSet = new Set(prev.awardedVideoIds || []);
  const nextVideoTimes: Record<string, number> = { ...(prev.videoAwardedAtById || {}) };
  let xpGained = 0;
  let awardedNow = false;
  if (cleanId && !awardedSet.has(cleanId)) {
    awardedSet.add(cleanId);
    nextVideoTimes[cleanId] = nowMs;
    xpGained = Math.max(0, Math.min(200, Math.round(xpReward || 25)));
    awardedNow = true;
  }

  const prevVideoWeekXp =
    prev.videoXpWeekKey === weekKey ? Math.max(0, Math.round(prev.videoXpThisWeek || 0)) : 0;
  const nextVideoTotal = Math.max(0, Math.round(prev.videoXpTotal || 0)) + xpGained;
  const nextVideoThisWeek = Math.min(nextVideoTotal, prevVideoWeekXp + xpGained);

  const draftState: StudentRewardState = {
    ...prev,
    awardedVideoIds: Array.from(awardedSet).slice(0, 200),
    videoAwardedAtById: nextVideoTimes,
    videoXpTotal: nextVideoTotal,
    videoXpWeekKey: weekKey,
    videoXpThisWeek: nextVideoThisWeek,
    quests: incrementQuestActionInState(
      prev.quests,
      'complete_quiz_or_practice',
      1,
      now
    ),
  };

  const outcome =
    xpGained > 0
      ? awardXPAndUpdateStreak({
          studentKey,
          amount: xpGained,
          source: 'physics_life_video',
          now,
          state: draftState,
        })
      : {
          state: saveStudentRewardState(studentKey, draftState),
          xpAwarded: 0,
          streak: draftState.streak || 0,
          lastActiveDate: draftState.lastActiveDate || null,
          streakUpdated: false,
        };

  return {
    state: outcome.state,
    xpGained: outcome.xpAwarded,
    awardedNow,
    streak: outcome.streak,
    lastActiveDate: outcome.lastActiveDate,
  };
}

export function applyTeacherXpRebaselineToClientState(params: {
  studentKey: string;
  xpResetEpoch: number;
  awardedTheoryIds: string[];
  awardedChapterIds: string[];
  awardedLabIds: string[];
  solvedLabIds?: string[];
  weeklyKey: string;
  weeklyBonusXp: number;
  totalBonusXp: number;
  recalculatedLevel: number;
}): StudentRewardState {
  const prev = loadStudentRewardState(params.studentKey);
  const cleanTheory = Array.from(new Set(params.awardedTheoryIds.filter(Boolean)));
  const cleanChapters = Array.from(new Set(params.awardedChapterIds.filter(Boolean)));
  const cleanLabs = Array.from(new Set(params.awardedLabIds.filter(Boolean)));
  const cleanSolvedLabs = Array.from(new Set((params.solvedLabIds || []).filter(Boolean)));

  saveMasteredFormIds(new Set(cleanTheory));
  try {
    window.localStorage.setItem(
      COMPLETED_WORKSHEET_STORAGE_KEY,
      JSON.stringify(cleanLabs)
    );
  } catch {
    // Ignore storage error
  }
  saveCompletedWorksheetIds(new Set(cleanLabs));
  saveSolvedLabIds(new Set(cleanSolvedLabs));

  const safeTotalBonus = Math.max(0, Math.round(params.totalBonusXp));
  const safeWeeklyBonus = Math.min(Math.max(0, Math.round(params.weeklyBonusXp)), safeTotalBonus);

  try {
    const ledgerKey = 'diem10_weekly_bonus_ledger_v1';
    const raw = window.localStorage.getItem(ledgerKey);
    const all = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const safeKey = (params.studentKey || 'guest').trim() || 'guest';
    all[safeKey] = {
      lastTotalBonusXp: safeTotalBonus,
      byWeek: {
        [params.weeklyKey]: safeWeeklyBonus,
      },
    };
    window.localStorage.setItem(ledgerKey, JSON.stringify(all));
  } catch {
    // Ignore storage error
  }

  return saveStudentRewardState(params.studentKey, {
    ...prev,
    awardedTheoryIds: cleanTheory,
    awardedChapterIds: cleanChapters,
    awardedLabIds: cleanLabs,
    solvedLabIds: cleanSolvedLabs,
    highestKnownLevel: Math.max(1, params.recalculatedLevel),
    xpResetEpoch: params.xpResetEpoch,
  });
}