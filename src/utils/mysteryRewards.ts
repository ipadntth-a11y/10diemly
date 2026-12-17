import { STUDENT_RANK_TIERS } from './studentGamification';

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
}

export const SPECIAL_NAME_FRAMES: NameFrameMeta[] = [
  {
    id: 'frame_photon_gold',
    name: 'Khung Quang Tử Vàng',
    subtitle: 'Viền ánh kim rực rỡ dành cho học sinh bứt phá năng lượng',
    containerClass:
      'bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7] to-[#FFEDD5] border-2 border-[#F59E0B] shadow-[0_8px_22px_-10px_rgba(245,158,11,0.55)]',
    avatarRingClass: 'ring-2 ring-[#F59E0B] ring-offset-2 ring-offset-[#FFFBEB]',
    pillTextClass: 'text-[#B45309]',
    accentHex: '#D97706',
    shortTag: 'Quang Tử',
  },
  {
    id: 'frame_plasma_violet',
    name: 'Khung Plasma Lượng Tử',
    subtitle: 'Hào quang tím lượng tử tôn vinh tư duy Vật lí sắc bén',
    containerClass:
      'bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#E0E7FF] border-2 border-[#7C3AED] shadow-[0_8px_22px_-10px_rgba(124,58,237,0.5)]',
    avatarRingClass: 'ring-2 ring-[#7C3AED] ring-offset-2 ring-offset-[#F5F3FF]',
    pillTextClass: 'text-[#5B21B6]',
    accentHex: '#6D28D9',
    shortTag: 'Plasma',
  },
  {
    id: 'frame_aurora_cyan',
    name: 'Khung Cực Quang Từ Trường',
    subtitle: 'Sắc xanh cực quang mát lành biểu tượng của sự bền bỉ',
    containerClass:
      'bg-gradient-to-r from-[#ECFEFF] via-[#E0F2FE] to-[#CCFBF1] border-2 border-[#0284C7] shadow-[0_8px_22px_-10px_rgba(2,132,199,0.45)]',
    avatarRingClass: 'ring-2 ring-[#0284C7] ring-offset-2 ring-offset-[#ECFEFF]',
    pillTextClass: 'text-[#0369A1]',
    accentHex: '#0284C7',
    shortTag: 'Cực Quang',
  },
  {
    id: 'frame_supernova_rose',
    name: 'Khung Siêu Tân Tinh',
    subtitle: 'Năng lượng bùng nổ của những chiến binh luyện đề xuất sắc',
    containerClass:
      'bg-gradient-to-r from-[#FFF7ED] via-[#FFE4E6] to-[#FEF3C7] border-2 border-[#EA580C] shadow-[0_8px_22px_-10px_rgba(234,88,12,0.45)]',
    avatarRingClass: 'ring-2 ring-[#EA580C] ring-offset-2 ring-offset-[#FFF7ED]',
    pillTextClass: 'text-[#C2410C]',
    accentHex: '#EA580C',
    shortTag: 'Tân Tinh',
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
}

export function createEmptyRewardState(): StudentRewardState {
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
  };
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
    };
    return saveStudentRewardState(studentKey, merged);
  } catch {
    return local;
  }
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
    // Khởi tạo mốc nền cho học sinh đã có XP từ trước khi cập nhật, tránh bật hộp quà hàng loạt sai lúc mới vào.
    // Tuy nhiên nếu học sinh đang ở chuỗi >= 5 ngày và chưa từng nhận hộp quà chuỗi 5 ngày, trao ngay hộp quà mốc chuỗi gần nhất!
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

  // Kiểm tra mốc chuỗi 5 ngày luyện tập liên tiếp (5, 10, 15, ...)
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

  // Quay ngẫu nhiên phần thưởng cân bằng theo loại còn mở được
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
  let nextState: StudentRewardState = {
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

