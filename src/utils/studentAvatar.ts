export type AvatarHairId =
  | 'hair_brown_curly'
  | 'hair_bangs'
  | 'hair_undercut'
  | 'hair_blonde_fluff'
  | 'hair_black_student'
  | 'hair_spiky'
  | 'hair_tet_f_man_do'
  | 'hair_tet_f_bun_mai'
  | 'hair_tet_f_braid_bow'
  | 'hair_tet_f_headband_red'
  | 'hair_tet_f_wave_dao'
  | 'hair_tet_f_lowbun_lantern'
  | 'hair_tet_f_bun_dao'
  | 'hair_tet_f_wavy_lantern'
  | 'hair_tet_m_khandong'
  | 'hair_tet_m_layer_mai'
  | 'hair_tet_m_part_sparkle'
  | 'hair_tet_m_undercut_ribbon'
  | 'hair_tet_m_twopart_mai'
  | 'hair_tet_m_curly_band'
  | 'hair_tet_m_clips_mai';

export type AvatarOutfitId =
  | 'outfit_uniform'
  | 'outfit_physics_hoodie'
  | 'outfit_christmas_sweater'
  | 'outfit_noel_coat'
  | 'outfit_tet_top_red'
  | 'outfit_tet_top_gold'
  | 'outfit_tet_top_pink'
  | 'outfit_tet_top_navy'
  | 'outfit_tet_top_fur_red'
  | 'outfit_tet_top_jade'
  | 'outfit_tet_red_jacket'
  | 'outfit_tet_tweed_skirt'
  | 'outfit_tet_aodai_gold'
  | 'outfit_tet_navy_bomber'
  | 'outfit_tet_pink_hanbok'
  | 'outfit_tet_jade_gam';

export type AvatarEyeId =
  | 'eyes_round'
  | 'eyes_glasses'
  | 'eyes_smile'
  | 'eyes_smart'
  | 'eyes_tet_sparkle'
  | 'eyes_tet_happy'
  | 'eyes_tet_amber'
  | 'eyes_tet_bold'
  | 'eyes_tet_round_cute'
  | 'eyes_tet_calm';

export type AvatarAccessoryId =
  | 'acc_none'
  | 'acc_noel_hat'
  | 'acc_headphones'
  | 'acc_scarf'
  | 'acc_badge_10d'
  | 'acc_tet_lixi'
  | 'acc_tet_hairpin_mai'
  | 'acc_tet_fan'
  | 'acc_tet_lantern'
  | 'acc_tet_ingot'
  | 'acc_tet_glasses';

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
  imageUrl?: string;
  collection?: 'classic' | 'tet';
  genderHint?: 'female' | 'male' | 'unisex';
}

export interface AvatarSkinOption {
  id: string;
  label: string;
  color: string;
  shadowColor: string;
}

export const AVATAR_HAIR_OPTIONS: AvatarOption<AvatarHairId>[] = [
  // Classic
  { id: 'hair_brown_curly', label: 'Tóc xoắn nâu', collection: 'classic' },
  { id: 'hair_bangs', label: 'Tóc mái ngố', collection: 'classic' },
  { id: 'hair_undercut', label: 'Tóc undercut', collection: 'classic' },
  { id: 'hair_blonde_fluff', label: 'Tóc xù vàng', collection: 'classic' },
  { id: 'hair_black_student', label: 'Tóc đen học sinh', collection: 'classic' },
  { id: 'hair_spiky', label: 'Tóc vuốt dựng', collection: 'classic' },
  // Tết — Nữ
  {
    id: 'hair_tet_f_man_do',
    label: 'Mấn đỏ truyền thống',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_f_man_do.png',
    collection: 'tet',
    genderHint: 'female',
  },
  {
    id: 'hair_tet_f_bun_mai',
    label: 'Búi đôi hoa mai',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_f_bun_mai.png',
    collection: 'tet',
    genderHint: 'female',
  },
  {
    id: 'hair_tet_f_bun_dao',
    label: 'Búi đôi hoa đào',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_f_bun_dao.png',
    collection: 'tet',
    genderHint: 'female',
  },
  {
    id: 'hair_tet_f_braid_bow',
    label: 'Tóc tết nơ đỏ',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_f_braid_bow.png',
    collection: 'tet',
    genderHint: 'female',
  },
  {
    id: 'hair_tet_f_headband_red',
    label: 'Bờm đỏ hoa mai',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_f_headband_red.png',
    collection: 'tet',
    genderHint: 'female',
  },
  {
    id: 'hair_tet_f_wave_dao',
    label: 'Uốn sóng hoa đào',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_f_wave_dao.png',
    collection: 'tet',
    genderHint: 'female',
  },
  {
    id: 'hair_tet_f_lowbun_lantern',
    label: 'Búi thấp đèn lồng',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_f_lowbun_lantern.png',
    collection: 'tet',
    genderHint: 'female',
  },
  {
    id: 'hair_tet_f_wavy_lantern',
    label: 'Tóc lượn đèn lồng',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_f_wavy_lantern.png',
    collection: 'tet',
    genderHint: 'female',
  },
  // Tết — Nam
  {
    id: 'hair_tet_m_khandong',
    label: 'Khăn đóng đỏ',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_m_khandong.png',
    collection: 'tet',
    genderHint: 'male',
  },
  {
    id: 'hair_tet_m_layer_mai',
    label: 'Layer đen hoa mai',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_m_layer_mai.png',
    collection: 'tet',
    genderHint: 'male',
  },
  {
    id: 'hair_tet_m_part_sparkle',
    label: 'Rẽ ngôi lấp lánh',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_m_part_sparkle.png',
    collection: 'tet',
    genderHint: 'male',
  },
  {
    id: 'hair_tet_m_undercut_ribbon',
    label: 'Undercut dải lụa đỏ',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_m_undercut_ribbon.png',
    collection: 'tet',
    genderHint: 'male',
  },
  {
    id: 'hair_tet_m_twopart_mai',
    label: 'Hai mái nâu hoa mai',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_m_twopart_mai.png',
    collection: 'tet',
    genderHint: 'male',
  },
  {
    id: 'hair_tet_m_curly_band',
    label: 'Xoăn băng đô đỏ',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_m_curly_band.png',
    collection: 'tet',
    genderHint: 'male',
  },
  {
    id: 'hair_tet_m_clips_mai',
    label: 'Layer kẹp hoa mai',
    imageUrl: '/assets/aistudio/avatar_tet/hair_tet_m_clips_mai.png',
    collection: 'tet',
    genderHint: 'male',
  },
];

export const AVATAR_OUTFIT_OPTIONS: AvatarOption<AvatarOutfitId>[] = [
  // Classic & Noel
  { id: 'outfit_uniform', label: 'Đồng phục 10diemly', collection: 'classic' },
  { id: 'outfit_physics_hoodie', label: 'Áo hoodie Vật lí', collection: 'classic' },
  { id: 'outfit_christmas_sweater', label: 'Áo len Giáng sinh', collection: 'classic' },
  { id: 'outfit_noel_coat', label: 'Áo khoác Noel', collection: 'classic' },
  // Tết — Bộ áo dài / áo gấm
  {
    id: 'outfit_tet_top_red',
    label: 'Áo đỏ thêu vàng',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_top_red.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_top_gold',
    label: 'Áo vàng hoa mai',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_top_gold.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_top_pink',
    label: 'Áo hồng hoa đào',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_top_pink.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_top_navy',
    label: 'Áo xanh mây vàng',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_top_navy.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_top_fur_red',
    label: 'Áo đỏ cổ lông',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_top_fur_red.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_top_jade',
    label: 'Áo xanh ngọc lộc',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_top_jade.png',
    collection: 'tet',
  },
  // Tết — Trang phục đặc biệt (nguyên bộ)
  {
    id: 'outfit_tet_red_jacket',
    label: 'Khoác đỏ túi chéo',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_red_jacket.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_tweed_skirt',
    label: 'Tweed kem váy đỏ',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_tweed_skirt.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_aodai_gold',
    label: 'Áo dài vàng cách tân',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_aodai_gold.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_navy_bomber',
    label: 'Bomber navy mây vàng',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_navy_bomber.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_pink_hanbok',
    label: 'Set hồng cách tân',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_pink_hanbok.png',
    collection: 'tet',
  },
  {
    id: 'outfit_tet_jade_gam',
    label: 'Gấm xanh ngọc hoa',
    imageUrl: '/assets/aistudio/avatar_tet/outfit_tet_jade_gam.png',
    collection: 'tet',
  },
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
  // Classic
  { id: 'eyes_round', label: 'Mắt tròn', collection: 'classic' },
  { id: 'eyes_glasses', label: 'Mắt kính cận', collection: 'classic' },
  { id: 'eyes_smile', label: 'Mắt cười', collection: 'classic' },
  { id: 'eyes_smart', label: 'Mắt kính thông thái', collection: 'classic' },
  // Tết
  {
    id: 'eyes_tet_sparkle',
    label: 'Long lanh',
    imageUrl: '/assets/aistudio/avatar_tet/eyes_tet_sparkle.png',
    collection: 'tet',
  },
  {
    id: 'eyes_tet_happy',
    label: 'Cười tít mắt',
    imageUrl: '/assets/aistudio/avatar_tet/eyes_tet_happy.png',
    collection: 'tet',
  },
  {
    id: 'eyes_tet_amber',
    label: 'Hổ phách dịu',
    imageUrl: '/assets/aistudio/avatar_tet/eyes_tet_amber.png',
    collection: 'tet',
  },
  {
    id: 'eyes_tet_bold',
    label: 'Cá tính sắc sảo',
    imageUrl: '/assets/aistudio/avatar_tet/eyes_tet_bold.png',
    collection: 'tet',
  },
  {
    id: 'eyes_tet_round_cute',
    label: 'Ngây thơ to tròn',
    imageUrl: '/assets/aistudio/avatar_tet/eyes_tet_round_cute.png',
    collection: 'tet',
  },
  {
    id: 'eyes_tet_calm',
    label: 'Trầm điềm tĩnh',
    imageUrl: '/assets/aistudio/avatar_tet/eyes_tet_calm.png',
    collection: 'tet',
  },
];

export const AVATAR_ACCESSORY_OPTIONS: AvatarOption<AvatarAccessoryId>[] = [
  // Classic
  { id: 'acc_none', label: 'Không đeo', collection: 'classic' },
  { id: 'acc_noel_hat', label: 'Mũ Noel', collection: 'classic' },
  { id: 'acc_headphones', label: 'Tai nghe', collection: 'classic' },
  { id: 'acc_scarf', label: 'Khăn len', collection: 'classic' },
  { id: 'acc_badge_10d', label: 'Huy hiệu 10đ', collection: 'classic' },
  // Tết
  {
    id: 'acc_tet_lixi',
    label: 'Bao lì xì đỏ',
    imageUrl: '/assets/aistudio/avatar_tet/acc_tet_lixi.png',
    collection: 'tet',
  },
  {
    id: 'acc_tet_hairpin_mai',
    label: 'Trâm hoa mai',
    imageUrl: '/assets/aistudio/avatar_tet/acc_tet_hairpin_mai.png',
    collection: 'tet',
  },
  {
    id: 'acc_tet_fan',
    label: 'Quạt giấy đỏ',
    imageUrl: '/assets/aistudio/avatar_tet/acc_tet_fan.png',
    collection: 'tet',
  },
  {
    id: 'acc_tet_lantern',
    label: 'Đèn lồng đỏ',
    imageUrl: '/assets/aistudio/avatar_tet/acc_tet_lantern.png',
    collection: 'tet',
  },
  {
    id: 'acc_tet_ingot',
    label: 'Thỏi vàng Phúc',
    imageUrl: '/assets/aistudio/avatar_tet/acc_tet_ingot.png',
    collection: 'tet',
  },
  {
    id: 'acc_tet_glasses',
    label: 'Kính tua hoa mai',
    imageUrl: '/assets/aistudio/avatar_tet/acc_tet_glasses.png',
    collection: 'tet',
  },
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

export function isTetHairId(id: string | undefined | null): boolean {
  return Boolean(id && id.startsWith('hair_tet_'));
}

export function isTetOutfitId(id: string | undefined | null): boolean {
  return Boolean(id && id.startsWith('outfit_tet_'));
}

export function isTetEyeId(id: string | undefined | null): boolean {
  return Boolean(id && id.startsWith('eyes_tet_'));
}

export function isTetAccessoryId(id: string | undefined | null): boolean {
  return Boolean(id && id.startsWith('acc_tet_'));
}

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
  allowedFrameIds: string[] = [],
  preferTet = false
): StudentAvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const framePool: Array<string | null> = [null, ...allowedFrameIds];
  const hairs = preferTet
    ? AVATAR_HAIR_OPTIONS.filter((o) => o.collection === 'tet')
    : AVATAR_HAIR_OPTIONS;
  const outfits = preferTet
    ? AVATAR_OUTFIT_OPTIONS.filter((o) => o.collection === 'tet')
    : AVATAR_OUTFIT_OPTIONS;
  const eyes = preferTet
    ? AVATAR_EYE_OPTIONS.filter((o) => o.collection === 'tet')
    : AVATAR_EYE_OPTIONS;
  const accs = preferTet
    ? AVATAR_ACCESSORY_OPTIONS.filter((o) => o.collection === 'tet' || o.id === 'acc_none')
    : AVATAR_ACCESSORY_OPTIONS;
  return {
    skin: pick(AVATAR_SKIN_OPTIONS).color,
    hair: pick(hairs).id,
    outfit: pick(outfits).id,
    eyes: pick(eyes).id,
    accessory: pick(accs).id,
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
