export type AvatarHairId =
  | 'hair_brown_curly'
  | 'hair_bangs'
  | 'hair_undercut'
  | 'hair_blonde_fluff'
  | 'hair_black_student'
  | 'hair_spiky';

export type AvatarOutfitId =
  | 'outfit_uniform'
  | 'outfit_physics_hoodie'
  | 'outfit_christmas_sweater'
  | 'outfit_noel_coat';

export type AvatarEyeId =
  | 'eyes_round'
  | 'eyes_glasses'
  | 'eyes_smile'
  | 'eyes_smart';

export type AvatarAccessoryId =
  | 'acc_none'
  | 'acc_noel_hat'
  | 'acc_headphones'
  | 'acc_scarf'
  | 'acc_badge_10d';

export interface StudentAvatarConfig {
  skin: string;
  hair: AvatarHairId;
  outfit: AvatarOutfitId;
  eyes: AvatarEyeId;
  accessory: AvatarAccessoryId;
  frameId?: string | null;
}

export interface AvatarOption<T extends string> {
  id: T;
  label: string;
}

export interface AvatarSkinOption {
  id: string;
  label: string;
  color: string;
  shadowColor: string;
}

export const AVATAR_HAIR_OPTIONS: AvatarOption<AvatarHairId>[] = [
  { id: 'hair_brown_curly', label: 'Tóc xoắn nâu' },
  { id: 'hair_bangs', label: 'Tóc mái ngố' },
  { id: 'hair_undercut', label: 'Tóc undercut' },
  { id: 'hair_blonde_fluff', label: 'Tóc xù vàng' },
  { id: 'hair_black_student', label: 'Tóc đen học sinh' },
  { id: 'hair_spiky', label: 'Tóc vuốt dựng' },
];

export const AVATAR_OUTFIT_OPTIONS: AvatarOption<AvatarOutfitId>[] = [
  { id: 'outfit_uniform', label: 'Đồng phục 10diemly' },
  { id: 'outfit_physics_hoodie', label: 'Áo hoodie Vật lí' },
  { id: 'outfit_christmas_sweater', label: 'Áo len Giáng sinh' },
  { id: 'outfit_noel_coat', label: 'Áo khoác Noel' },
];

export const AVATAR_SKIN_OPTIONS: AvatarSkinOption[] = [
  { id: 'skin_fair', label: 'Sáng mịn', color: '#FDE7D4', shadowColor: '#EBC2A4' },
  { id: 'skin_light', label: 'Trắng hồng', color: '#FAD4B8', shadowColor: '#E3B08D' },
  { id: 'skin_medium', label: 'Tự nhiên', color: '#EDC09C', shadowColor: '#D49E76' },
  { id: 'skin_warm', label: 'Ấm áp', color: '#DEA67E', shadowColor: '#C1855A' },
  { id: 'skin_tan', label: 'Bánh mật', color: '#C58A60', shadowColor: '#A26942' },
  { id: 'skin_dark', label: 'Nâu khỏe', color: '#A66F48', shadowColor: '#82502E' },
];

export const AVATAR_EYE_OPTIONS: AvatarOption<AvatarEyeId>[] = [
  { id: 'eyes_round', label: 'Mắt tròn' },
  { id: 'eyes_glasses', label: 'Mắt kính cận' },
  { id: 'eyes_smile', label: 'Mắt cười' },
  { id: 'eyes_smart', label: 'Mắt kính thông thái' },
];

export const AVATAR_ACCESSORY_OPTIONS: AvatarOption<AvatarAccessoryId>[] = [
  { id: 'acc_none', label: 'Không đeo' },
  { id: 'acc_noel_hat', label: 'Mũ Noel' },
  { id: 'acc_headphones', label: 'Tai nghe' },
  { id: 'acc_scarf', label: 'Khăn len' },
  { id: 'acc_badge_10d', label: 'Huy hiệu 10đ' },
];

const VALID_HAIR = new Set<string>(AVATAR_HAIR_OPTIONS.map((o) => o.id));
const VALID_OUTFIT = new Set<string>(AVATAR_OUTFIT_OPTIONS.map((o) => o.id));
const VALID_EYE = new Set<string>(AVATAR_EYE_OPTIONS.map((o) => o.id));
const VALID_ACCESSORY = new Set<string>(AVATAR_ACCESSORY_OPTIONS.map((o) => o.id));
const VALID_SKIN = new Set<string>(AVATAR_SKIN_OPTIONS.map((o) => o.color.toUpperCase()));

export const DEFAULT_STUDENT_AVATAR_CONFIG: StudentAvatarConfig = {
  skin: '#FAD4B8',
  hair: 'hair_undercut',
  outfit: 'outfit_christmas_sweater',
  eyes: 'eyes_round',
  accessory: 'acc_none',
  frameId: null,
};

export function getSkinOptionMeta(skinHex: string | undefined | null): AvatarSkinOption {
  const norm = (skinHex || '').trim().toUpperCase();
  return (
    AVATAR_SKIN_OPTIONS.find((s) => s.color.toUpperCase() === norm) ||
    AVATAR_SKIN_OPTIONS[1]
  );
}

export function sanitizeAvatarConfig(raw: unknown): StudentAvatarConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;

  const skinRaw = typeof rec.skin === 'string' ? rec.skin.trim().toUpperCase() : '';
  const hairRaw = typeof rec.hair === 'string' ? rec.hair.trim() : '';
  const outfitRaw = typeof rec.outfit === 'string' ? rec.outfit.trim() : '';
  const eyesRaw = typeof rec.eyes === 'string' ? rec.eyes.trim() : '';
  const accessoryRaw = typeof rec.accessory === 'string' ? rec.accessory.trim() : '';
  const frameRaw = typeof rec.frameId === 'string' ? rec.frameId.trim().slice(0, 64) : '';

  return {
    skin: VALID_SKIN.has(skinRaw) ? skinRaw : DEFAULT_STUDENT_AVATAR_CONFIG.skin,
    hair: (VALID_HAIR.has(hairRaw) ? hairRaw : DEFAULT_STUDENT_AVATAR_CONFIG.hair) as AvatarHairId,
    outfit: (VALID_OUTFIT.has(outfitRaw) ? outfitRaw : DEFAULT_STUDENT_AVATAR_CONFIG.outfit) as AvatarOutfitId,
    eyes: (VALID_EYE.has(eyesRaw) ? eyesRaw : DEFAULT_STUDENT_AVATAR_CONFIG.eyes) as AvatarEyeId,
    accessory: (VALID_ACCESSORY.has(accessoryRaw)
      ? accessoryRaw
      : DEFAULT_STUDENT_AVATAR_CONFIG.accessory) as AvatarAccessoryId,
    frameId: frameRaw || null,
  };
}

export function randomizeAvatarConfig(
  allowedFrameIds: string[] = []
): StudentAvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const framePool: Array<string | null> = [null, ...allowedFrameIds];
  return {
    skin: pick(AVATAR_SKIN_OPTIONS).color,
    hair: pick(AVATAR_HAIR_OPTIONS).id,
    outfit: pick(AVATAR_OUTFIT_OPTIONS).id,
    eyes: pick(AVATAR_EYE_OPTIONS).id,
    accessory: pick(AVATAR_ACCESSORY_OPTIONS).id,
    frameId: pick(framePool),
  };
}

/**
 * Normalizes an avatar config strictly for Firestore storage (no undefined fields,
 * bounded string lengths matching firebase-blueprint.json).
 */
export function toFirestoreAvatarPayload(config: StudentAvatarConfig): {
  skin: string;
  hair: string;
  outfit: string;
  eyes: string;
  accessory: string;
  frameId: string;
} {
  const clean = sanitizeAvatarConfig(config) || DEFAULT_STUDENT_AVATAR_CONFIG;
  return {
    skin: clean.skin.slice(0, 16),
    hair: clean.hair.slice(0, 40),
    outfit: clean.outfit.slice(0, 40),
    eyes: clean.eyes.slice(0, 40),
    accessory: clean.accessory.slice(0, 40),
    frameId: (clean.frameId || '').slice(0, 64),
  };
}
