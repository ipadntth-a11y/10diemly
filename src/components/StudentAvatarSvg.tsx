import { useState, type ReactNode } from 'react';
import type {
  AvatarAccessoryId,
  AvatarEyeId,
  AvatarHairId,
  AvatarOutfitId,
  StudentAvatarConfig,
} from '../utils/studentAvatar';
import {
  DEFAULT_STUDENT_AVATAR_CONFIG,
  getSkinOptionMeta,
  isTetAccessoryId,
  isTetEyeId,
  isTetHairId,
} from '../utils/studentAvatar';

export interface StudentAvatarSvgProps {
  config?: StudentAvatarConfig | null;
  className?: string;
  /** Optional background rendered inside the frame at z-index 1 */
  backdrop?: ReactNode;
  /** Optional golden frame border / ribbon rendered outside the circular mask at z-index 7 */
  frameOverlay?: ReactNode;
}

const HAIR_BACK_COLORS: Record<string, { main: string; shade: string; highlight: string }> = {
  hair_brown_curly: { main: '#5C3A21', shade: '#3E2514', highlight: '#85583A' },
  hair_bangs: { main: '#4E311E', shade: '#331E11', highlight: '#734C32' },
  hair_undercut: { main: '#563621', shade: '#372113', highlight: '#7E5337' },
  hair_blonde_fluff: { main: '#E7B954', shade: '#C4912F', highlight: '#FAE09B' },
  hair_black_student: { main: '#252936', shade: '#141720', highlight: '#454C61' },
  hair_spiky: { main: '#262B38', shade: '#141720', highlight: '#4B5568' },
};

/** Tight-cropped source URLs (used for crisp tab preview thumbnails) */
const TET_HAIR_PREVIEW_URLS: Record<string, string> = {
  hair_tet_f_man_do: '/assets/aistudio/avatar_tet/hair_tet_f_man_do.png',
  hair_tet_f_bun_mai: '/assets/aistudio/avatar_tet/hair_tet_f_bun_mai.png',
  hair_tet_f_bun_dao: '/assets/aistudio/avatar_tet/hair_tet_f_bun_dao.png',
  hair_tet_f_braid_bow: '/assets/aistudio/avatar_tet/hair_tet_f_braid_bow.png',
  hair_tet_f_headband_red: '/assets/aistudio/avatar_tet/hair_tet_f_headband_red.png',
  hair_tet_f_wave_dao: '/assets/aistudio/avatar_tet/hair_tet_f_wave_dao.png',
  hair_tet_f_lowbun_lantern: '/assets/aistudio/avatar_tet/hair_tet_f_lowbun_lantern.png',
  hair_tet_f_wavy_lantern: '/assets/aistudio/avatar_tet/hair_tet_f_wavy_lantern.png',
  hair_tet_m_khandong: '/assets/aistudio/avatar_tet/hair_tet_m_khandong.png',
  hair_tet_m_layer_mai: '/assets/aistudio/avatar_tet/hair_tet_m_layer_mai.png',
  hair_tet_m_part_sparkle: '/assets/aistudio/avatar_tet/hair_tet_m_part_sparkle.png',
  hair_tet_m_undercut_ribbon: '/assets/aistudio/avatar_tet/hair_tet_m_undercut_ribbon.png',
  hair_tet_m_twopart_mai: '/assets/aistudio/avatar_tet/hair_tet_m_twopart_mai.png',
  hair_tet_m_curly_band: '/assets/aistudio/avatar_tet/hair_tet_m_curly_band.png',
  hair_tet_m_clips_mai: '/assets/aistudio/avatar_tet/hair_tet_m_clips_mai.png',
};

const TET_OUTFIT_PREVIEW_URLS: Record<string, string> = {
  outfit_tet_top_red: '/assets/aistudio/avatar_tet/outfit_tet_top_red.png',
  outfit_tet_top_gold: '/assets/aistudio/avatar_tet/outfit_tet_top_gold.png',
  outfit_tet_top_pink: '/assets/aistudio/avatar_tet/outfit_tet_top_pink.png',
  outfit_tet_top_navy: '/assets/aistudio/avatar_tet/outfit_tet_top_navy.png',
  outfit_tet_top_fur_red: '/assets/aistudio/avatar_tet/outfit_tet_top_fur_red.png',
  outfit_tet_top_jade: '/assets/aistudio/avatar_tet/outfit_tet_top_jade.png',
  outfit_tet_red_jacket: '/assets/aistudio/avatar_tet/outfit_tet_red_jacket.png',
  outfit_tet_tweed_skirt: '/assets/aistudio/avatar_tet/outfit_tet_tweed_skirt.png',
  outfit_tet_aodai_gold: '/assets/aistudio/avatar_tet/outfit_tet_aodai_gold.png',
  outfit_tet_navy_bomber: '/assets/aistudio/avatar_tet/outfit_tet_navy_bomber.png',
  outfit_tet_pink_hanbok: '/assets/aistudio/avatar_tet/outfit_tet_pink_hanbok.png',
  outfit_tet_jade_gam: '/assets/aistudio/avatar_tet/outfit_tet_jade_gam.png',
};

const TET_EYE_PREVIEW_URLS: Record<string, string> = {
  eyes_tet_sparkle: '/assets/aistudio/avatar_tet/eyes_tet_sparkle.png',
  eyes_tet_happy: '/assets/aistudio/avatar_tet/eyes_tet_happy.png',
  eyes_tet_amber: '/assets/aistudio/avatar_tet/eyes_tet_amber.png',
  eyes_tet_bold: '/assets/aistudio/avatar_tet/eyes_tet_bold.png',
  eyes_tet_round_cute: '/assets/aistudio/avatar_tet/eyes_tet_round_cute.png',
  eyes_tet_calm: '/assets/aistudio/avatar_tet/eyes_tet_calm.png',
};

const TET_ACCESSORY_PREVIEW_URLS: Record<string, string> = {
  acc_tet_lixi: '/assets/aistudio/avatar_tet/acc_tet_lixi.png',
  acc_tet_hairpin_mai: '/assets/aistudio/avatar_tet/acc_tet_hairpin_mai.png',
  acc_tet_fan: '/assets/aistudio/avatar_tet/acc_tet_fan.png',
  acc_tet_lantern: '/assets/aistudio/avatar_tet/acc_tet_lantern.png',
  acc_tet_ingot: '/assets/aistudio/avatar_tet/acc_tet_ingot.png',
  acc_tet_glasses: '/assets/aistudio/avatar_tet/acc_tet_glasses.png',
};

/**
 * Normalized 240x240 transparent canvas PNGs so every raster layer shares the exact same
 * coordinate frame (position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain).
 */
const to240Url = (previewUrl?: string): string | null =>
  previewUrl ? previewUrl.replace('/avatar_tet/', '/avatar_tet_240/') : null;

const LAYER_IMG_CLASS =
  'pointer-events-none select-none absolute inset-0 w-full h-full object-contain';
const LAYER_SVG_CLASS =
  'pointer-events-none select-none absolute inset-0 w-full h-full';

function SafeLayerImage({
  src,
  alt = '',
  className = '',
  style,
}: {
  src: string;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <img
      src={src}
      alt={alt}
      aria-hidden={alt === ''}
      draggable={false}
      onError={() => setHidden(true)}
      className={`${LAYER_IMG_CLASS} ${className}`}
      style={style}
    />
  );
}

function HairBackShapes({ hair }: { hair: AvatarHairId }) {
  if (isTetHairId(hair)) return null;
  const c = HAIR_BACK_COLORS[hair] || HAIR_BACK_COLORS.hair_undercut;
  switch (hair) {
    case 'hair_brown_curly':
      return (
        <g>
          <circle cx="28" cy="48" r="14" fill={c.shade} />
          <circle cx="72" cy="48" r="14" fill={c.shade} />
          <circle cx="23" cy="60" r="11" fill={c.main} />
          <circle cx="77" cy="60" r="11" fill={c.main} />
          <circle cx="30" cy="70" r="10" fill={c.shade} />
          <circle cx="70" cy="70" r="10" fill={c.shade} />
          <ellipse cx="50" cy="42" rx="29" ry="26" fill={c.main} />
        </g>
      );
    case 'hair_black_student':
      return (
        <g>
          <path
            d="M20 46 C20 22 80 22 80 46 L82 70 C82 74 74 76 68 74 L32 74 C26 76 18 74 18 70 Z"
            fill={c.shade}
          />
          <path
            d="M21 44 C22 24 78 24 79 44 L80 68 C75 71 67 71 64 68 L36 68 C33 71 25 71 20 68 Z"
            fill={c.main}
          />
        </g>
      );
    case 'hair_blonde_fluff':
      return (
        <g>
          <circle cx="26" cy="42" r="13" fill={c.main} />
          <circle cx="74" cy="42" r="13" fill={c.main} />
          <circle cx="32" cy="28" r="13" fill={c.main} />
          <circle cx="50" cy="23" r="15" fill={c.main} />
          <circle cx="68" cy="28" r="13" fill={c.main} />
          <circle cx="22" cy="52" r="9" fill={c.shade} />
          <circle cx="78" cy="52" r="9" fill={c.shade} />
        </g>
      );
    default:
      return <ellipse cx="50" cy="40" rx="25" ry="22" fill={c.shade} />;
  }
}

function HairFrontShapes({ hair }: { hair: AvatarHairId }) {
  if (isTetHairId(hair)) return null;
  const c = HAIR_BACK_COLORS[hair] || HAIR_BACK_COLORS.hair_undercut;
  switch (hair) {
    case 'hair_brown_curly':
      return (
        <g>
          <circle cx="34" cy="26" r="10.5" fill={c.main} />
          <circle cx="50" cy="22" r="11.5" fill={c.main} />
          <circle cx="66" cy="26" r="10.5" fill={c.main} />
          <circle cx="25" cy="37" r="9" fill={c.main} />
          <circle cx="75" cy="37" r="9" fill={c.main} />
          <path d="M29 36 Q38 28 49 34 Q59 27 71 36" fill="none" stroke={c.highlight} strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
          <circle cx="44" cy="21" r="4" fill={c.highlight} opacity="0.45" />
          <circle cx="60" cy="24" r="3" fill={c.highlight} opacity="0.4" />
        </g>
      );
    case 'hair_bangs':
      return (
        <g>
          <path
            d="M23 48 C22 25 36 16 50 16 C64 16 78 25 77 48 C74 42 71 38 67 36 C64 41 59 42 56 35 C52 43 45 43 42 35 C38 42 32 42 29 36 C26 40 24 44 23 48 Z"
            fill={c.main}
            stroke={c.shade}
            strokeWidth="1.2"
          />
          <path d="M34 25 Q48 19 64 25" fill="none" stroke={c.highlight} strokeWidth="2.8" strokeLinecap="round" opacity="0.5" />
        </g>
      );
    case 'hair_undercut':
      return (
        <g>
          <path
            d="M26 47 C24 38 24 27 33 21 C41 15 57 14 68 20 C75 24 76 34 74 47 C72 41 70 34 65 31 C58 34 49 35 42 32 C37 35 32 37 29 41 Z"
            fill={c.main}
            stroke={c.shade}
            strokeWidth="1.2"
          />
          <path
            d="M35 28 C44 22 57 22 66 27 C58 29 46 30 35 28 Z"
            fill={c.highlight}
            opacity="0.48"
          />
          <path
            d="M42 21 C49 17 59 18 65 23"
            fill="none"
            stroke={c.highlight}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      );
    case 'hair_blonde_fluff':
      return (
        <g>
          <circle cx="33" cy="29" r="9.5" fill={c.main} />
          <circle cx="46" cy="25" r="10.5" fill={c.main} />
          <circle cx="59" cy="26" r="10" fill={c.main} />
          <circle cx="70" cy="31" r="8.5" fill={c.main} />
          <circle cx="27" cy="37" r="7.5" fill={c.main} />
          <circle cx="42" cy="21" r="4" fill={c.highlight} opacity="0.7" />
          <circle cx="57" cy="22" r="3.5" fill={c.highlight} opacity="0.65" />
          <circle cx="67" cy="28" r="2.5" fill={c.highlight} opacity="0.6" />
        </g>
      );
    case 'hair_black_student':
      return (
        <g>
          <path
            d="M23 48 C23 26 35 17 50 17 C65 17 77 26 77 48 C74 44 72 40 70 36 C65 40 57 41 51 35 C45 41 37 41 30 36 C28 40 26 44 23 48 Z"
            fill={c.main}
          />
          <path d="M35 28 C44 23 56 23 65 28" fill="none" stroke={c.highlight} strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
          <circle cx="32" cy="48" r="1.4" fill="#FDE68A" opacity="0.45" />
        </g>
      );
    case 'hair_spiky':
      return (
        <g>
          <path
            d="M25 46 L24 31 L31 33 L29 19 L40 27 L44 13 L53 24 L61 12 L64 25 L73 19 L71 32 L76 30 L74 46 C71 38 67 34 61 32 C55 36 45 36 39 32 C33 34 29 38 25 46 Z"
            fill={c.main}
            stroke={c.shade}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M38 25 L44 17 L50 25" fill="none" stroke={c.highlight} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <path d="M55 24 L60 16 L63 24" fill="none" stroke={c.highlight} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
        </g>
      );
    default:
      return null;
  }
}

function OutfitShapes({ outfit }: { outfit: AvatarOutfitId }) {
  switch (outfit) {
    case 'outfit_uniform':
      return (
        <g>
          <path d="M16 102 C18 82 32 76 50 76 C68 76 82 82 84 102 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
          <path d="M15 102 C17 83 28 77 38 76 L44 96 L38 102 Z" fill="#334155" />
          <path d="M85 102 C83 83 72 77 62 76 L56 96 L62 102 Z" fill="#334155" />
          <path d="M40 76 L50 86 L42 89 L36 78 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <path d="M60 76 L50 86 L58 89 L64 78 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <path d="M47.5 82 L52.5 82 L51.5 87 L48.5 87 Z" fill="#2563EB" />
          <path d="M48.5 87 L51.5 87 L53.5 102 L46.5 102 Z" fill="#1D4ED8" />
          <rect x="65" y="88" width="8" height="4" rx="1.5" fill="#F59E0B" />
        </g>
      );
    case 'outfit_physics_hoodie':
      return (
        <g>
          <path d="M14 102 C16 81 30 74 50 74 C70 74 84 81 86 102 Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.4" />
          <path d="M32 76 C38 85 62 85 68 76 C64 72 36 72 32 76 Z" fill="#1D4ED8" />
          <path d="M42 75 L50 83 L58 75 Z" fill="#EFF6FF" />
          <path d="M44 82 L43 93 M56 82 L57 93" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="43" cy="94" r="1.3" fill="#FDE047" />
          <circle cx="57" cy="94" r="1.3" fill="#FDE047" />
          <g transform="translate(50 93) scale(0.75)" opacity="0.9">
            <ellipse rx="7.5" ry="2.8" fill="none" stroke="#93C5FD" strokeWidth="1.2" transform="rotate(28)" />
            <ellipse rx="7.5" ry="2.8" fill="none" stroke="#93C5FD" strokeWidth="1.2" transform="rotate(-28)" />
            <circle r="1.6" fill="#FDE047" />
          </g>
        </g>
      );
    case 'outfit_christmas_sweater':
      return (
        <g>
          <path d="M15 102 C17 81 31 75 50 75 C69 75 83 81 85 102 Z" fill="#C9382B" stroke="#8E2219" strokeWidth="1.4" />
          <path d="M38 75 L50 92 L62 75 Z" fill="#F8FAFC" />
          <path d="M43 75 L50 85 L57 75 Z" fill="#94A3B8" opacity="0.45" />
          <path d="M38 75 L50 92 L62 75" fill="none" stroke="#9F241A" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M21 90 L26 86 L31 90 L36 86 L41 90" fill="none" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M59 90 L64 86 L69 90 L74 86 L79 90" fill="none" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="26" cy="94" r="1.6" fill="#FDE047" />
          <circle cx="36" cy="94" r="1.6" fill="#FFFFFF" />
          <circle cx="64" cy="94" r="1.6" fill="#FDE047" />
          <circle cx="74" cy="94" r="1.6" fill="#FFFFFF" />
        </g>
      );
    case 'outfit_noel_coat':
      return (
        <g>
          <path d="M14 102 C16 80 30 74 50 74 C70 74 84 80 86 102 Z" fill="#DC2626" stroke="#991B1B" strokeWidth="1.4" />
          <path d="M32 75 C38 80 62 80 68 75" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <rect x="46" y="77" width="8" height="25" rx="3.5" fill="#FFFFFF" />
          <circle cx="50" cy="88" r="2.2" fill="#F59E0B" />
          <circle cx="50" cy="96" r="2.2" fill="#F59E0B" />
        </g>
      );
    default:
      return null;
  }
}

function EyeShapesOnly({ eyes }: { eyes: AvatarEyeId }) {
  return (
    <g>
      <path d="M33 43.5 Q38.5 40 43.5 43" fill="none" stroke="#4A2E1A" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M56.5 43 Q61.5 40 67 43.5" fill="none" stroke="#4A2E1A" strokeWidth="2.5" strokeLinecap="round" />

      {eyes === 'eyes_smile' ? (
        <g>
          <path d="M34 52 Q38.5 46.5 43 52" fill="none" stroke="#2D1B10" strokeWidth="2.7" strokeLinecap="round" />
          <path d="M57 52 Q61.5 46.5 66 52" fill="none" stroke="#2D1B10" strokeWidth="2.7" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <ellipse cx="38.5" cy="51.2" rx="4.6" ry="5.1" fill="#FFFFFF" stroke="#3B2416" strokeWidth="1.1" />
          <ellipse cx="61.5" cy="51.2" rx="4.6" ry="5.1" fill="#FFFFFF" stroke="#3B2416" strokeWidth="1.1" />
          <circle cx="38.8" cy="51.6" r="3.2" fill="#3B2214" />
          <circle cx="61.2" cy="51.6" r="3.2" fill="#3B2214" />
          <circle cx="38.8" cy="51.6" r="1.6" fill="#140B06" />
          <circle cx="61.2" cy="51.6" r="1.6" fill="#140B06" />
          <circle cx="37.4" cy="49.9" r="1.2" fill="#FFFFFF" />
          <circle cx="59.8" cy="49.9" r="1.2" fill="#FFFFFF" />
          <circle cx="40" cy="53.1" r="0.6" fill="#FFFFFF" opacity="0.85" />
          <circle cx="62.4" cy="53.1" r="0.6" fill="#FFFFFF" opacity="0.85" />
        </g>
      )}
    </g>
  );
}

function GlassesShapes({ eyes }: { eyes: AvatarEyeId }) {
  if (eyes === 'eyes_glasses') {
    return (
      <g fill="none" stroke="#1E293B" strokeWidth="2">
        <rect x="30.5" y="45.2" width="16" height="12" rx="4" fill="#E0F2FE" fillOpacity="0.22" />
        <rect x="53.5" y="45.2" width="16" height="12" rx="4" fill="#E0F2FE" fillOpacity="0.22" />
        <line x1="46.5" y1="50.5" x2="53.5" y2="50.5" />
        <line x1="25" y1="49" x2="30.5" y2="50" />
        <line x1="69.5" y1="50" x2="75" y2="49" />
      </g>
    );
  }
  if (eyes === 'eyes_smart') {
    return (
      <g fill="none" stroke="#B45309" strokeWidth="2.1">
        <circle cx="38.5" cy="51.2" r="7.5" fill="#FEF3C7" fillOpacity="0.22" />
        <circle cx="61.5" cy="51.2" r="7.5" fill="#FEF3C7" fillOpacity="0.22" />
        <path d="M46 50.5 Q50 47.5 54 50.5" />
        <line x1="25" y1="49" x2="31" y2="50" />
        <line x1="69" y1="50" x2="75" y2="49" />
      </g>
    );
  }
  return null;
}

function AccessoryShapes({ accessory }: { accessory: AvatarAccessoryId }) {
  switch (accessory) {
    case 'acc_noel_hat':
      return (
        <g transform="translate(0 -4)">
          <path
            d="M22 30 C24 9 48 2 67 11 C74 14 76 22 70 25 C62 22 57 17 50 18 C43 19 36 24 31 30 Z"
            fill="#DC2626"
            stroke="#991B1B"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M31 23 C36 12 52 9 63 14" fill="none" stroke="#FCA5A5" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          <rect x="20" y="25" width="56" height="10" rx="5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <circle cx="72" cy="23" r="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        </g>
      );
    case 'acc_headphones':
      return (
        <g>
          <path d="M23 50 C22 18 78 18 77 50" fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <path d="M24 44 C25 22 75 22 76 44" fill="none" stroke="#64748B" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          <rect x="17" y="45" width="9" height="17" rx="4.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
          <rect x="74" y="45" width="9" height="17" rx="4.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
          <rect x="19" y="48.5" width="3.5" height="10" rx="1.7" fill="#F59E0B" />
          <rect x="77.5" y="48.5" width="3.5" height="10" rx="1.7" fill="#F59E0B" />
        </g>
      );
    case 'acc_scarf':
      return (
        <g>
          <path d="M30 73 C38 82 62 82 70 73 L73 82 C61 89 39 89 27 82 Z" fill="#DC2626" stroke="#991B1B" strokeWidth="1.2" />
          <path d="M33 78 C43 84 57 84 67 78" fill="none" stroke="#FEF08A" strokeWidth="1.8" strokeDasharray="3.5 3.5" />
          <path d="M58 82 L66 81 L70 98 L61 99 Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.1" />
          <path d="M60.5 96.5 L68.5 95.5" stroke="#FEF08A" strokeWidth="1.8" />
        </g>
      );
    case 'acc_badge_10d':
      return (
        <g transform="translate(69 83)">
          <path d="M-3 5 L-5 13 L0 11 L5 13 L3 5 Z" fill="#DC2626" />
          <circle r="7.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
          <circle r="5.5" fill="#FEF08A" />
          <text
            x="0"
            y="2.4"
            textAnchor="middle"
            fontSize="6.4"
            fontWeight="900"
            fill="#92400E"
          >
            10đ
          </text>
        </g>
      );
    default:
      return null;
  }
}

/**
 * Unified 240x240 layered Avatar renderer:
 * z-1: backdrop / khung nền
 * z-2: hairBack / tóc sau
 * z-3: outfit / cổ & áo
 * z-4: face / mắt / miệng
 * z-5: hairFront / tóc mái (cropped above chin for Tết hair so zero dark hair overlaps collar/neck)
 * z-6: glasses & accessories / kính & phụ kiện (aligned inside 240x240 frame, no translateY hack)
 * z-7: frameOverlay / viền khung & ruy băng (kept outside circular overflow mask)
 */
export function StudentAvatarSvg({
  config,
  className = 'w-full h-full',
  backdrop,
  frameOverlay,
}: StudentAvatarSvgProps) {
  const c = config || DEFAULT_STUDENT_AVATAR_CONFIG;
  const skinMeta = getSkinOptionMeta(c.skin);
  const usingTetHair = isTetHairId(c.hair);
  const usingTetEyes = isTetEyeId(c.eyes);

  const tetHair240 = to240Url(TET_HAIR_PREVIEW_URLS[c.hair]);
  const tetOutfit240 = to240Url(TET_OUTFIT_PREVIEW_URLS[c.outfit]);
  const tetEye240 = to240Url(TET_EYE_PREVIEW_URLS[c.eyes]);
  const tetAccessory240 = to240Url(TET_ACCESSORY_PREVIEW_URLS[c.accessory]);
  const hasClassicGlasses = c.eyes === 'eyes_glasses' || c.eyes === 'eyes_smart';
  const hasClassicAccessory = c.accessory !== 'acc_none' && !isTetAccessoryId(c.accessory);

  return (
    <div
      className={`relative aspect-square select-none ${className}`}
      role="img"
      aria-label="Avatar học sinh"
    >
      {/* Inner circular mask: overflow-hidden ONLY applies to character layers, never to outer frame/ribbon */}
      <div className="relative w-full h-full rounded-full overflow-hidden">
        {/* z-1: Background frame / backdrop */}
        {backdrop && <div className="absolute inset-0 z-[1] pointer-events-none">{backdrop}</div>}

        {/* z-2: Back hair */}
        <div className="absolute inset-0 z-[2] pointer-events-none">
          {tetHair240 ? (
            <SafeLayerImage key={`hb-${tetHair240}`} src={tetHair240} />
          ) : (
            <svg viewBox="0 0 240 240" className={LAYER_SVG_CLASS} aria-hidden="true">
              <g transform="scale(2.4)">
                <HairBackShapes hair={c.hair} />
              </g>
            </svg>
          )}
        </div>

        {/* z-3: Neck & Outfit */}
        <div className="absolute inset-0 z-[3] pointer-events-none">
          <svg viewBox="0 0 240 240" className={LAYER_SVG_CLASS} aria-hidden="true">
            <g transform="scale(2.4)">
              <rect x="42.5" y="64" width="15" height="16" rx="4" fill={skinMeta.shadowColor} />
              {!tetOutfit240 && <OutfitShapes outfit={c.outfit} />}
            </g>
          </svg>
          {tetOutfit240 && <SafeLayerImage key={`of-${tetOutfit240}`} src={tetOutfit240} />}
        </div>

        {/* z-4: Face, cheeks, eyes, nose & mouth */}
        <div className="absolute inset-0 z-[4] pointer-events-none">
          <svg viewBox="0 0 240 240" className={LAYER_SVG_CLASS} aria-hidden="true">
            <g transform="scale(2.4)">
              {!usingTetHair && (
                <>
                  <circle cx="26.5" cy="52" r="5.2" fill={skinMeta.color} stroke={skinMeta.shadowColor} strokeWidth="1.2" />
                  <circle cx="73.5" cy="52" r="5.2" fill={skinMeta.color} stroke={skinMeta.shadowColor} strokeWidth="1.2" />
                </>
              )}

              <path
                d={
                  usingTetHair
                    ? 'M29.5 46 C29.5 31 39 26 50 26 C61 26 70.5 31 70.5 46 C70.5 60 61.5 70.5 50 70.5 C38.5 70.5 29.5 60 29.5 46 Z'
                    : 'M27 45 C27 29 37 23 50 23 C63 23 73 29 73 45 C73 61 63 72.5 50 72.5 C37 72.5 27 61 27 45 Z'
                }
                fill={skinMeta.color}
                stroke={usingTetHair ? 'none' : skinMeta.shadowColor}
                strokeWidth={usingTetHair ? 0 : 1.4}
              />

              {!usingTetEyes && (
                <>
                  <ellipse cx="33.5" cy="58" rx="4.2" ry="2.2" fill="#F87171" opacity="0.28" />
                  <ellipse cx="66.5" cy="58" rx="4.2" ry="2.2" fill="#F87171" opacity="0.28" />
                </>
              )}

              {!tetEye240 && <EyeShapesOnly eyes={c.eyes} />}

              {!usingTetEyes && (
                <path
                  d="M49.5 55.5 Q51 58.2 48.6 59"
                  fill="none"
                  stroke={skinMeta.shadowColor}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              )}

              {usingTetEyes ? (
                <path
                  d="M44 62 Q50 66.8 56 62"
                  fill="none"
                  stroke="#9F3B2E"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              ) : (
                <>
                  <path
                    d="M42.5 62.5 Q50 70 57.5 62.5 Q50 64.2 42.5 62.5 Z"
                    fill="#B91C1C"
                    stroke="#7F1D1D"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                  <path d="M44.5 63.1 Q50 64.6 55.5 63.1 L54.5 64.4 Q50 65.5 45.5 64.4 Z" fill="#FFFFFF" />
                </>
              )}
            </g>
          </svg>
          {tetEye240 && <SafeLayerImage key={`ey-${tetEye240}`} src={tetEye240} />}
        </div>

        {/* z-5: Front hair (clipped above chin y=158/240 for Tết hair so zero dark hair covers neck/collar) */}
        <div className="absolute inset-0 z-[5] pointer-events-none">
          {tetHair240 ? (
            <SafeLayerImage
              key={`hf-${tetHair240}`}
              src={tetHair240}
              style={{ clipPath: 'inset(0 0 34.17% 0)' }}
            />
          ) : (
            <svg viewBox="0 0 240 240" className={LAYER_SVG_CLASS} aria-hidden="true">
              <g transform="scale(2.4)">
                <HairFrontShapes hair={c.hair} />
              </g>
            </svg>
          )}
        </div>

        {/* z-6: Glasses & Accessories (same 240x240 frame, zero translateY offset, auto-hidden onError) */}
        <div className="absolute inset-0 z-[6] pointer-events-none">
          {hasClassicGlasses && (
            <svg viewBox="0 0 240 240" className={LAYER_SVG_CLASS} aria-hidden="true">
              <g transform="scale(2.4)">
                <GlassesShapes eyes={c.eyes} />
              </g>
            </svg>
          )}
          {hasClassicAccessory && (
            <svg viewBox="0 0 240 240" className={LAYER_SVG_CLASS} aria-hidden="true">
              <g transform="scale(2.4)">
                <AccessoryShapes accessory={c.accessory} />
              </g>
            </svg>
          )}
          {tetAccessory240 && (
            <SafeLayerImage key={`ac-${tetAccessory240}`} src={tetAccessory240} />
          )}
        </div>
      </div>

      {/* z-7: Outer frame border & ribbon (outside circular overflow-hidden mask) */}
      {frameOverlay && (
        <div className="absolute inset-0 z-[7] pointer-events-none">{frameOverlay}</div>
      )}
    </div>
  );
}

function SafePreviewImg({ src, className }: { src: string; className: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className={className}
      draggable={false}
      onError={() => setHidden(true)}
    />
  );
}

/**
 * Compact standalone option previews inside StudentAvatarBuilderModal
 */
export function AvatarHairPreviewSvg({ hair }: { hair: AvatarHairId }) {
  const previewUrl = TET_HAIR_PREVIEW_URLS[hair];
  if (previewUrl) {
    return (
      <SafePreviewImg
        src={previewUrl}
        className="w-12 h-12 object-contain select-none"
      />
    );
  }
  return (
    <svg viewBox="0 0 100 90" className="w-12 h-11" aria-hidden="true">
      <HairBackShapes hair={hair} />
      <circle cx="50" cy="51" r="21" fill="#FAD4B8" stroke="#E3B08D" strokeWidth="1.4" />
      <HairFrontShapes hair={hair} />
    </svg>
  );
}

export function AvatarOutfitPreviewSvg({ outfit }: { outfit: AvatarOutfitId }) {
  const previewUrl = TET_OUTFIT_PREVIEW_URLS[outfit];
  if (previewUrl) {
    return (
      <SafePreviewImg
        src={previewUrl}
        className="w-14 h-12 object-contain select-none"
      />
    );
  }
  return (
    <svg viewBox="10 70 80 34" className="w-14 h-10" aria-hidden="true">
      <OutfitShapes outfit={outfit} />
    </svg>
  );
}

export function AvatarEyePreviewSvg({ eyes }: { eyes: AvatarEyeId }) {
  const previewUrl = TET_EYE_PREVIEW_URLS[eyes];
  if (previewUrl) {
    return (
      <SafePreviewImg
        src={previewUrl}
        className="w-14 h-10 object-contain select-none"
      />
    );
  }
  return (
    <svg viewBox="22 36 56 30" className="w-14 h-9" aria-hidden="true">
      <EyeShapesOnly eyes={eyes} />
      <GlassesShapes eyes={eyes} />
    </svg>
  );
}

export function AvatarAccessoryPreviewSvg({ accessory }: { accessory: AvatarAccessoryId }) {
  if (accessory === 'acc_none') {
    return (
      <svg viewBox="0 0 64 48" className="w-12 h-10" aria-hidden="true">
        <circle cx="32" cy="24" r="16" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="2.5" strokeDasharray="5 4" />
        <line x1="21" y1="35" x2="43" y2="13" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (isTetAccessoryId(accessory)) {
    const previewUrl = TET_ACCESSORY_PREVIEW_URLS[accessory];
    return (
      <SafePreviewImg
        src={previewUrl}
        className="w-12 h-11 object-contain select-none"
      />
    );
  }
  const viewBox =
    accessory === 'acc_noel_hat'
      ? '14 -2 72 44'
      : accessory === 'acc_headphones'
        ? '12 16 76 52'
        : accessory === 'acc_scarf'
          ? '22 68 58 34'
          : '56 72 26 26';
  return (
    <svg viewBox={viewBox} className="w-12 h-10" aria-hidden="true">
      <AccessoryShapes accessory={accessory} />
    </svg>
  );
}
