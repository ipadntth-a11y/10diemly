import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';

const HONOR_SHEET = '/assets/aistudio/image_27103486.png';
const CERT_SHEET = '/assets/aistudio/image_36496374.png';
const REWARD_SHEET = '/assets/aistudio/image_f1e1f6d9.png';

const SHEET_W = 1344;
const SHEET_H = 756;

export type ChristmasArtworkId =
  | 'santa_chick_medal'
  | 'honor_streak_3'
  | 'honor_master_20'
  | 'honor_theory_5'
  | 'honor_chapter_master'
  | 'honor_lab_3'
  | 'honor_score_9'
  | 'honor_serious_3'
  | 'honor_teacher_praise'
  | 'honor_all_rounder'
  | 'vl10_measurement'
  | 'vl10_linear_motion'
  | 'vl10_free_fall'
  | 'vl10_newton'
  | 'vl10_energy'
  | 'vl11_oscillation'
  | 'vl11_interference'
  | 'vl11_standing_wave'
  | 'vl11_electrostatics'
  | 'vl11_circuit'
  | 'vl12_thermal'
  | 'vl12_ideal_gas'
  | 'vl12_magnetic_field'
  | 'vl12_induction'
  | 'vl12_nuclear'
  | 'skill_diligence'
  | 'skill_graph'
  | 'skill_phet'
  | 'skill_target'
  | 'skill_rocket'
  | 'gift_mystery_box'
  | 'gift_double_xp'
  | 'gift_streak_shield'
  | 'gift_ai_hint'
  | 'gift_master_box'
  | 'gift_avatar_frame'
  | 'gift_voucher_exempt'
  | 'gift_voucher_bonus';

export interface ArtworkSpecMeta {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bgColor: string;
  bgGradient: string;
  darkText?: boolean;
}

export const ARTWORK_SPECS: Record<ChristmasArtworkId, ArtworkSpecMeta> = {
  santa_chick_medal: {
    src: HONOR_SHEET,
    x: 74,
    y: 40,
    w: 162,
    h: 140,
    bgColor: '#4f46e5',
    bgGradient: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
  },

  // 9 Honor Badges from image_27103486.png — full-bleed left panel (top-to-bottom, zero inner frame)
  honor_streak_3: {
    src: HONOR_SHEET,
    x: 54,
    y: 186,
    w: 176,
    h: 152,
    bgColor: '#fbf7ec',
    bgGradient: 'linear-gradient(135deg, #fffdf7 0%, #fbf3e0 100%)',
    darkText: true,
  },
  honor_master_20: {
    src: HONOR_SHEET,
    x: 470,
    y: 186,
    w: 176,
    h: 152,
    bgColor: '#f6fafd',
    bgGradient: 'linear-gradient(135deg, #ffffff 0%, #eef6fb 100%)',
    darkText: true,
  },
  honor_theory_5: {
    src: HONOR_SHEET,
    x: 886,
    y: 186,
    w: 176,
    h: 152,
    bgColor: '#fbf7ec',
    bgGradient: 'linear-gradient(135deg, #fffdf7 0%, #fbf3e0 100%)',
    darkText: true,
  },
  honor_chapter_master: {
    src: HONOR_SHEET,
    x: 54,
    y: 354,
    w: 176,
    h: 152,
    bgColor: '#f8f9fc',
    bgGradient: 'linear-gradient(135deg, #ffffff 0%, #eef2f9 100%)',
    darkText: true,
  },
  honor_lab_3: {
    src: HONOR_SHEET,
    x: 470,
    y: 354,
    w: 176,
    h: 152,
    bgColor: '#f4fbfa',
    bgGradient: 'linear-gradient(135deg, #ffffff 0%, #eaf7f5 100%)',
    darkText: true,
  },
  honor_score_9: {
    src: HONOR_SHEET,
    x: 886,
    y: 354,
    w: 176,
    h: 152,
    bgColor: '#fbf7ec',
    bgGradient: 'linear-gradient(135deg, #fffdf7 0%, #fbf3e0 100%)',
    darkText: true,
  },
  honor_serious_3: {
    src: HONOR_SHEET,
    x: 54,
    y: 522,
    w: 176,
    h: 152,
    bgColor: '#fbf7ec',
    bgGradient: 'linear-gradient(135deg, #fffdf7 0%, #fbf3e0 100%)',
    darkText: true,
  },
  honor_teacher_praise: {
    src: HONOR_SHEET,
    x: 470,
    y: 522,
    w: 176,
    h: 152,
    bgColor: '#fbf7ec',
    bgGradient: 'linear-gradient(135deg, #fffdf7 0%, #fbf3e0 100%)',
    darkText: true,
  },
  honor_all_rounder: {
    src: HONOR_SHEET,
    x: 886,
    y: 522,
    w: 176,
    h: 152,
    bgColor: '#fbf7ec',
    bgGradient: 'linear-gradient(135deg, #fffdf7 0%, #fbf3e0 100%)',
    darkText: true,
  },

  // 15 Physics Topic Panels from image_36496374.png — clean full-bleed artwork (left of baked-in text)
  vl10_measurement: {
    src: CERT_SHEET,
    x: 56,
    y: 176,
    w: 106,
    h: 98,
    bgColor: '#c15924',
    bgGradient: 'linear-gradient(135deg, #c9622a 0%, #9a3d14 100%)',
  },
  vl10_linear_motion: {
    src: CERT_SHEET,
    x: 305,
    y: 176,
    w: 106,
    h: 98,
    bgColor: '#2e60db',
    bgGradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
  },
  vl10_free_fall: {
    src: CERT_SHEET,
    x: 554,
    y: 176,
    w: 106,
    h: 98,
    bgColor: '#d07314',
    bgGradient: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
  },
  vl10_newton: {
    src: CERT_SHEET,
    x: 803,
    y: 176,
    w: 106,
    h: 98,
    bgColor: '#ce3a38',
    bgGradient: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
  },
  vl10_energy: {
    src: CERT_SHEET,
    x: 1052,
    y: 176,
    w: 106,
    h: 98,
    bgColor: '#c05626',
    bgGradient: 'linear-gradient(135deg, #ea580c 0%, #9a3412 100%)',
  },

  vl11_oscillation: {
    src: CERT_SHEET,
    x: 56,
    y: 314,
    w: 106,
    h: 98,
    bgColor: '#2b67d7',
    bgGradient: 'linear-gradient(135deg, #3b82f6 0%, #1e40af 100%)',
  },
  vl11_interference: {
    src: CERT_SHEET,
    x: 305,
    y: 314,
    w: 106,
    h: 98,
    bgColor: '#7740da',
    bgGradient: 'linear-gradient(135deg, #8b5cf6 0%, #5b21b6 100%)',
  },
  vl11_standing_wave: {
    src: CERT_SHEET,
    x: 554,
    y: 314,
    w: 106,
    h: 98,
    bgColor: '#29245a',
    bgGradient: 'linear-gradient(135deg, #312e81 0%, #1e1b4b 100%)',
  },
  vl11_electrostatics: {
    src: CERT_SHEET,
    x: 803,
    y: 314,
    w: 106,
    h: 98,
    bgColor: '#4e4dcf',
    bgGradient: 'linear-gradient(135deg, #6366f1 0%, #3730a3 100%)',
  },
  vl11_circuit: {
    src: CERT_SHEET,
    x: 1052,
    y: 314,
    w: 106,
    h: 98,
    bgColor: '#1c326c',
    bgGradient: 'linear-gradient(135deg, #1e3a8a 0%, #172554 100%)',
  },

  vl12_thermal: {
    src: CERT_SHEET,
    x: 56,
    y: 458,
    w: 106,
    h: 98,
    bgColor: '#ce344e',
    bgGradient: 'linear-gradient(135deg, #f43f5e 0%, #be123c 100%)',
  },
  vl12_ideal_gas: {
    src: CERT_SHEET,
    x: 305,
    y: 458,
    w: 106,
    h: 98,
    bgColor: '#128a6e',
    bgGradient: 'linear-gradient(135deg, #10b981 0%, #065f46 100%)',
  },
  vl12_magnetic_field: {
    src: CERT_SHEET,
    x: 554,
    y: 458,
    w: 106,
    h: 98,
    bgColor: '#0f4537',
    bgGradient: 'linear-gradient(135deg, #047857 0%, #064e3b 100%)',
  },
  vl12_induction: {
    src: CERT_SHEET,
    x: 803,
    y: 458,
    w: 106,
    h: 98,
    bgColor: '#0e4027',
    bgGradient: 'linear-gradient(135deg, #15803d 0%, #052e16 100%)',
  },
  vl12_nuclear: {
    src: CERT_SHEET,
    x: 1052,
    y: 458,
    w: 106,
    h: 98,
    bgColor: '#164c4e',
    bgGradient: 'linear-gradient(135deg, #0f766e 0%, #134e4a 100%)',
  },

  // 5 Skill & Diligence Badges from bottom row of image_36496374.png
  skill_diligence: {
    src: CERT_SHEET,
    x: 54,
    y: 598,
    w: 92,
    h: 84,
    bgColor: '#e8932d',
    bgGradient: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
  },
  skill_graph: {
    src: CERT_SHEET,
    x: 303,
    y: 598,
    w: 92,
    h: 84,
    bgColor: '#3b82f6',
    bgGradient: 'linear-gradient(135deg, #0284c7 0%, #1d4ed8 100%)',
  },
  skill_phet: {
    src: CERT_SHEET,
    x: 552,
    y: 598,
    w: 92,
    h: 84,
    bgColor: '#059669',
    bgGradient: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
  },
  skill_target: {
    src: CERT_SHEET,
    x: 801,
    y: 598,
    w: 92,
    h: 84,
    bgColor: '#ea580c',
    bgGradient: 'linear-gradient(135deg, #f97316 0%, #c2410c 100%)',
  },
  skill_rocket: {
    src: CERT_SHEET,
    x: 1050,
    y: 598,
    w: 92,
    h: 84,
    bgColor: '#7c3aed',
    bgGradient: 'linear-gradient(135deg, #8b5cf6 0%, #5b21b6 100%)',
  },

  // 8 Full-Bleed Christmas Reward Cards from image_f1e1f6d9.png (edge-to-edge card width 292px)
  gift_mystery_box: {
    src: REWARD_SHEET,
    x: 56,
    y: 180,
    w: 292,
    h: 146,
    bgColor: '#d63837',
    bgGradient: 'linear-gradient(180deg, #ef4444 0%, #b91c1c 100%)',
  },
  gift_double_xp: {
    src: REWARD_SHEET,
    x: 368,
    y: 180,
    w: 292,
    h: 146,
    bgColor: '#9d211f',
    bgGradient: 'linear-gradient(180deg, #b91c1c 0%, #7f1d1d 100%)',
  },
  gift_streak_shield: {
    src: REWARD_SHEET,
    x: 680,
    y: 180,
    w: 292,
    h: 146,
    bgColor: '#2578a2',
    bgGradient: 'linear-gradient(180deg, #2b8cbe 0%, #165e85 100%)',
  },
  gift_ai_hint: {
    src: REWARD_SHEET,
    x: 996,
    y: 180,
    w: 292,
    h: 146,
    bgColor: '#5e2dad',
    bgGradient: 'linear-gradient(180deg, #6d28d9 0%, #431888 100%)',
  },
  gift_master_box: {
    src: REWARD_SHEET,
    x: 56,
    y: 436,
    w: 292,
    h: 146,
    bgColor: '#0e6b50',
    bgGradient: 'linear-gradient(180deg, #108462 0%, #064e3b 100%)',
  },
  gift_avatar_frame: {
    src: REWARD_SHEET,
    x: 368,
    y: 436,
    w: 292,
    h: 146,
    bgColor: '#f5e1ab',
    bgGradient: 'linear-gradient(180deg, #fbf0cf 0%, #edd18a 100%)',
    darkText: true,
  },
  gift_voucher_exempt: {
    src: REWARD_SHEET,
    x: 680,
    y: 436,
    w: 292,
    h: 146,
    bgColor: '#b54227',
    bgGradient: 'linear-gradient(180deg, #c84b2c 0%, #8f2d14 100%)',
  },
  gift_voucher_bonus: {
    src: REWARD_SHEET,
    x: 996,
    y: 436,
    w: 292,
    h: 146,
    bgColor: '#dc8b1f',
    bgGradient: 'linear-gradient(180deg, #f59e0b 0%, #b45309 100%)',
  },
};

export function getHonorBadgeArtworkId(badgeId: string): ChristmasArtworkId {
  switch (badgeId) {
    case 'streak_3':
    case 'streak_3_days':
      return 'honor_streak_3';
    case 'master_20':
    case 'conquered_20_questions':
      return 'honor_master_20';
    case 'theory_5':
    case 'theory_scholar':
      return 'honor_theory_5';
    case 'chapter_master':
      return 'honor_chapter_master';
    case 'lab_3':
    case 'lab_experimenter':
      return 'honor_lab_3';
    case 'score_9':
    case 'score_9_plus':
      return 'honor_score_9';
    case 'serious_3':
    case 'serious_warrior':
      return 'honor_serious_3';
    case 'teacher_praise':
      return 'honor_teacher_praise';
    case 'all_rounder':
    case 'all_rounder_500':
    default:
      return 'honor_all_rounder';
  }
}

export function getCertificateBadgeArtworkId(certId: string): ChristmasArtworkId {
  switch (certId) {
    case 'cert_graph':
      return 'skill_graph';
    case 'cert_calc':
      return 'skill_target';
    case 'cert_lab':
      return 'skill_phet';
    case 'cert_diligence':
      return 'skill_diligence';
    case 'cert_theory':
      return 'honor_theory_5';
    case 'cert_exam':
    default:
      return 'skill_rocket';
  }
}

export function getKnowledgeTitleArtworkId(titleId: string): ChristmasArtworkId {
  switch (titleId) {
    case 'k10_1':
      return 'vl10_measurement';
    case 'k10_2':
      return 'vl10_linear_motion';
    case 'k10_3':
      return 'vl10_free_fall';
    case 'k10_4':
      return 'vl10_newton';
    case 'k10_5':
      return 'honor_serious_3';
    case 'k10_6':
      return 'vl11_oscillation';
    case 'k10_7':
      return 'skill_rocket';
    case 'k10_8':
      return 'vl10_energy';
    case 'k10_9':
      return 'honor_all_rounder';
    case 'k10_10':
      return 'honor_score_9';

    case 'k11_1':
      return 'vl11_oscillation';
    case 'k11_2':
      return 'vl10_measurement';
    case 'k11_3':
      return 'vl11_oscillation';
    case 'k11_4':
      return 'vl11_standing_wave';
    case 'k11_5':
      return 'vl11_interference';
    case 'k11_6':
      return 'vl11_standing_wave';
    case 'k11_7':
      return 'vl11_electrostatics';
    case 'k11_8':
      return 'honor_all_rounder';
    case 'k11_9':
      return 'vl11_circuit';
    case 'k11_10':
      return 'vl12_induction';

    case 'k12_1':
    case 'k12_2':
      return 'vl12_thermal';
    case 'k12_3':
      return 'honor_streak_3';
    case 'k12_4':
    case 'k12_5':
      return 'vl12_ideal_gas';
    case 'k12_6':
      return 'vl12_magnetic_field';
    case 'k12_7':
    case 'k12_8':
      return 'vl12_induction';
    case 'k12_9':
      return 'vl12_nuclear';
    case 'k12_10':
    default:
      return 'honor_theory_5';
  }
}

const STANDALONE_ICON_MAP: Partial<Record<ChristmasArtworkId | string, string>> = {
  cert_graph: '/assets/aistudio/icons/cert_graph.png',
  skill_graph: '/assets/aistudio/icons/cert_graph.png',
  cert_calc: '/assets/aistudio/icons/cert_calc.png',
  skill_target: '/assets/aistudio/icons/cert_calc.png',
  cert_lab: '/assets/aistudio/icons/cert_lab.png',
  skill_phet: '/assets/aistudio/icons/cert_lab.png',
  cert_diligence: '/assets/aistudio/icons/cert_diligence.png',
  skill_diligence: '/assets/aistudio/icons/cert_diligence.png',
  cert_exam: '/assets/aistudio/icons/cert_exam.png',
  skill_rocket: '/assets/aistudio/icons/cert_exam.png',
  cert_theory: '/assets/aistudio/icons/cert_theory.png',
};

interface ChristmasBadgeArtworkProps {
  artworkId: ChristmasArtworkId;
  alt?: string;
  className?: string;
  rounded?: 'none' | 'lg' | 'xl' | '2xl';
  locked?: boolean;
  showLockBadge?: boolean;
  fadeEdge?: 'none' | 'bottom' | 'right' | 'left';
}

export function ChristmasBadgeArtwork({
  artworkId,
  alt = '',
  className = 'w-full',
  rounded = 'none',
  locked = false,
  showLockBadge = false,
  fadeEdge = 'none',
}: ChristmasBadgeArtworkProps) {
  const spec = ARTWORK_SPECS[artworkId];
  const standaloneIcon = STANDALONE_ICON_MAP[artworkId];
  const roundClass =
    rounded === '2xl'
      ? 'rounded-2xl'
      : rounded === 'xl'
        ? 'rounded-xl'
        : rounded === 'lg'
          ? 'rounded-lg'
          : '';

  if (standaloneIcon) {
    return (
      <div
        className={`relative overflow-hidden shrink-0 select-none flex items-center justify-center p-2 ${roundClass} ${className}`}
        style={{
          aspectRatio: `${spec.w} / ${spec.h}`,
        }}
      >
        <img
          src={standaloneIcon}
          alt={alt}
          draggable={false}
          className={`pointer-events-none w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(15,23,42,0.4)] ${
            locked ? 'grayscale-[40%] brightness-90 opacity-85' : ''
          }`}
        />
        {locked && showLockBadge && (
          <span
            aria-hidden="true"
            className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-md bg-slate-900/85 border border-white/90 flex items-center justify-center shadow-xs"
          >
            <Lock className="w-3 h-3 text-white" />
          </span>
        )}
      </div>
    );
  }

  const widthPct = ((SHEET_W / spec.w) * 100).toFixed(3);
  const txPct = ((spec.x / SHEET_W) * 100).toFixed(3);
  const tyPct = ((spec.y / SHEET_H) * 100).toFixed(3);

  const maskStyle =
    fadeEdge === 'bottom'
      ? {
          maskImage: 'linear-gradient(to bottom, black 76%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, black 76%, transparent 100%)',
        }
      : fadeEdge === 'right'
        ? {
            maskImage: 'linear-gradient(to right, black 78%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to right, black 78%, transparent 100%)',
          }
        : fadeEdge === 'left'
          ? {
              maskImage: 'linear-gradient(to left, black 70%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to left, black 70%, transparent 100%)',
            }
          : undefined;

  return (
    <div
      className={`relative overflow-hidden shrink-0 select-none ${roundClass} ${className}`}
      style={{
        aspectRatio: `${spec.w} / ${spec.h}`,
        ...maskStyle,
      }}
    >
      <img
        src={spec.src}
        alt={alt}
        draggable={false}
        className={`pointer-events-none block ${
          locked ? 'grayscale-[55%] brightness-90 opacity-85' : ''
        }`}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: `${widthPct}%`,
          height: 'auto',
          maxWidth: 'none',
          transform: `translate(-${txPct}%, -${tyPct}%)`,
        }}
      />
      {locked && showLockBadge && (
        <span
          aria-hidden="true"
          className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-md bg-slate-900/85 border border-white/90 flex items-center justify-center shadow-xs"
        >
          <Lock className="w-3 h-3 text-white" />
        </span>
      )}
    </div>
  );
}

interface ChristmasFullBleedRewardCardProps {
  artworkId: ChristmasArtworkId;
  topRightPill?: ReactNode;
  locked?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Full-bleed edge-to-edge card layout matching the reference Christmas reward cards:
 * artwork fills the entire card width/top seamlessly with zero inner thumbnail/avatar boxes.
 */
export function ChristmasFullBleedRewardCard({
  artworkId,
  topRightPill,
  locked = false,
  className = '',
  children,
}: ChristmasFullBleedRewardCardProps) {
  const spec = ARTWORK_SPECS[artworkId];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 shadow-md flex flex-col justify-between transition-transform ${
        spec.darkText
          ? 'border-amber-300/90 text-[#451A03]'
          : 'border-white/75 text-white'
      } ${locked ? 'opacity-90' : 'hover:-translate-y-0.5'} ${className}`}
      style={{
        background: spec.bgGradient,
      }}
    >
      {/* Full-bleed edge-to-edge top illustration */}
      <div className="relative w-full">
        <ChristmasBadgeArtwork
          artworkId={artworkId}
          className="w-full"
          fadeEdge="bottom"
          locked={locked}
        />
        {topRightPill && (
          <div className="absolute top-2 right-2 z-20">{topRightPill}</div>
        )}
      </div>

      {/* Content directly integrated into the lower gradient of the same card */}
      <div className="relative z-10 -mt-3 px-3.5 pb-3.5 flex-1 flex flex-col justify-end text-center space-y-2">
        {children}
      </div>
    </div>
  );
}

interface ChristmasCertificateIconProps {
  certId: string;
  alt?: string;
  className?: string;
  locked?: boolean;
}

/**
 * Contour-cut standalone transparent PNG badge icon (shield / bullseye / crest)
 * rendered directly over pure-CSS gradient cards without forcing a circular frame
 * or slicing full posters.
 */
export function ChristmasCertificateIcon({
  certId,
  alt = '',
  className = 'w-14 h-14',
  locked = false,
}: ChristmasCertificateIconProps) {
  const iconSrc = STANDALONE_ICON_MAP[certId] || '/assets/aistudio/icons/cert_exam.png';

  return (
    <div className={`relative shrink-0 select-none flex items-center justify-center ${className}`}>
      <img
        src={iconSrc}
        alt={alt}
        draggable={false}
        className={`pointer-events-none w-full h-full object-contain drop-shadow-[0_4px_10px_rgba(15,23,42,0.38)] ${
          locked ? 'grayscale-[35%] brightness-95 opacity-90' : ''
        }`}
      />
      {locked && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-slate-900/90 border border-white flex items-center justify-center shadow-sm"
        >
          <Lock className="w-2.5 h-2.5 text-white" />
        </span>
      )}
    </div>
  );
}

const MEDALLION_CROP_OVERRIDES: Partial<
  Record<ChristmasArtworkId, { src: string; x: number; y: number; size: number }>
> = {
  honor_theory_5: { src: HONOR_SHEET, x: 924, y: 206, size: 102 },
};

interface ChristmasRoundMedallionProps {
  artworkId: ChristmasArtworkId;
  alt?: string;
  className?: string;
  tier?: 'locked' | 'bronze' | 'silver' | 'gold';
  locked?: boolean;
}

/**
 * Circular medallion crop with explicit relative clipping container so sprites
 * never overflow outside the medallion bounds.
 */
export function ChristmasRoundMedallion({
  artworkId,
  alt = '',
  className = 'w-14 h-14',
  tier = 'locked',
  locked = false,
}: ChristmasRoundMedallionProps) {
  const standaloneIcon = STANDALONE_ICON_MAP[artworkId];
  const ringClass = locked
    ? 'ring-2 ring-white/50 shadow-lg'
    : tier === 'gold'
      ? 'ring-2 ring-amber-300 shadow-[0_0_16px_rgba(253,224,71,0.55)]'
      : tier === 'silver'
        ? 'ring-2 ring-slate-100/90 shadow-[0_0_14px_rgba(226,232,240,0.5)]'
        : 'ring-2 ring-orange-200/85 shadow-lg';

  if (standaloneIcon) {
    return (
      <div className={`relative shrink-0 select-none ${className}`}>
        <div className={`relative w-full h-full rounded-full overflow-hidden bg-slate-950/20 p-1.5 flex items-center justify-center ${ringClass}`}>
          <img
            src={standaloneIcon}
            alt={alt}
            draggable={false}
            className={`pointer-events-none w-full h-full object-contain ${
              locked ? 'grayscale-[40%] brightness-90 opacity-90' : ''
            }`}
          />
        </div>
        {locked && (
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-slate-900/90 border border-white flex items-center justify-center shadow-sm"
          >
            <Lock className="w-2.5 h-2.5 text-white" />
          </span>
        )}
      </div>
    );
  }

  const override = MEDALLION_CROP_OVERRIDES[artworkId];
  const fallback = ARTWORK_SPECS[artworkId];
  const size = override ? override.size : Math.round(Math.min(fallback.w, fallback.h) * 0.72);
  const x = override
    ? override.x
    : Math.round(fallback.x + (fallback.w - size) / 2);
  const y = override
    ? override.y
    : Math.round(fallback.y + (fallback.h - size) / 2);
  const src = override ? override.src : fallback.src;

  const widthPct = ((SHEET_W / size) * 100).toFixed(3);
  const txPct = ((x / SHEET_W) * 100).toFixed(3);
  const tyPct = ((y / SHEET_H) * 100).toFixed(3);

  return (
    <div className={`relative shrink-0 select-none ${className}`}>
      <div className={`relative w-full h-full rounded-full overflow-hidden ${ringClass}`}>
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={`pointer-events-none block ${
            locked ? 'grayscale-[40%] brightness-90 opacity-90' : ''
          }`}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: `${widthPct}%`,
            height: 'auto',
            maxWidth: 'none',
            transform: `translate(-${txPct}%, -${tyPct}%)`,
          }}
        />
      </div>
      {locked && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-slate-900/90 border border-white flex items-center justify-center shadow-sm"
        >
          <Lock className="w-2.5 h-2.5 text-white" />
        </span>
      )}
    </div>
  );
}

