import { Lock } from 'lucide-react';

export interface TetBadgeVisualMeta {
  src: string;
  cardBgClass: string;
  darkText: boolean;
  ribbonText?: string;
}

const HONOR_MAP: Record<string, TetBadgeVisualMeta> = {
  streak_3_days: {
    src: '/assets/aistudio/tet_badges/honor_streak_3.png',
    cardBgClass:
      'bg-gradient-to-br from-[#FFF9EE] via-[#FDF0D5] to-[#F7D9A4] border-[#DFAF5B]',
    darkText: true,
    ribbonText: 'Bền Bỉ',
  },
  streak_3: {
    src: '/assets/aistudio/tet_badges/honor_streak_3.png',
    cardBgClass:
      'bg-gradient-to-br from-[#FFF9EE] via-[#FDF0D5] to-[#F7D9A4] border-[#DFAF5B]',
    darkText: true,
    ribbonText: 'Bền Bỉ',
  },
  conquered_20_questions: {
    src: '/assets/aistudio/tet_badges/honor_master_20.png',
    cardBgClass:
      'bg-gradient-to-br from-[#7F1D1D] via-[#9E1C1C] to-[#581010] border-[#E8B84E]',
    darkText: false,
    ribbonText: 'Chinh Phục',
  },
  master_20: {
    src: '/assets/aistudio/tet_badges/honor_master_20.png',
    cardBgClass:
      'bg-gradient-to-br from-[#7F1D1D] via-[#9E1C1C] to-[#581010] border-[#E8B84E]',
    darkText: false,
    ribbonText: 'Chinh Phục',
  },
  theory_scholar: {
    src: '/assets/aistudio/tet_badges/honor_theory_5.png',
    cardBgClass:
      'bg-gradient-to-br from-[#2B1D54] via-[#3A276E] to-[#1D123B] border-[#E5B84B]',
    darkText: false,
    ribbonText: 'Lí Thuyết',
  },
  theory_5: {
    src: '/assets/aistudio/tet_badges/honor_theory_5.png',
    cardBgClass:
      'bg-gradient-to-br from-[#2B1D54] via-[#3A276E] to-[#1D123B] border-[#E5B84B]',
    darkText: false,
    ribbonText: 'Lí Thuyết',
  },
  chapter_master: {
    src: '/assets/aistudio/tet_badges/honor_chapter_master.png',
    cardBgClass:
      'bg-gradient-to-br from-[#881B1B] via-[#A6241E] to-[#611010] border-[#E5B84B]',
    darkText: false,
    ribbonText: 'Toàn Chương',
  },
  lab_experimenter: {
    src: '/assets/aistudio/tet_badges/honor_lab_3.png',
    cardBgClass:
      'bg-gradient-to-br from-[#0F4B53] via-[#15646E] to-[#093238] border-[#E5B84B]',
    darkText: false,
    ribbonText: 'Thực Hành',
  },
  lab_3: {
    src: '/assets/aistudio/tet_badges/honor_lab_3.png',
    cardBgClass:
      'bg-gradient-to-br from-[#0F4B53] via-[#15646E] to-[#093238] border-[#E5B84B]',
    darkText: false,
    ribbonText: 'Thực Hành',
  },
  score_9_plus: {
    src: '/assets/aistudio/tet_badges/honor_score_9.png',
    cardBgClass:
      'bg-gradient-to-br from-[#FFFDF4] via-[#FCEEC7] to-[#F7D786] border-[#D9A238]',
    darkText: true,
    ribbonText: 'Điểm 9+',
  },
  score_9: {
    src: '/assets/aistudio/tet_badges/honor_score_9.png',
    cardBgClass:
      'bg-gradient-to-br from-[#FFFDF4] via-[#FCEEC7] to-[#F7D786] border-[#D9A238]',
    darkText: true,
    ribbonText: 'Điểm 9+',
  },
  serious_warrior: {
    src: '/assets/aistudio/tet_badges/honor_serious_3.png',
    cardBgClass:
      'bg-gradient-to-br from-[#7A4414] via-[#96571E] to-[#542D0A] border-[#E5B84B]',
    darkText: false,
    ribbonText: 'Nghiêm Túc',
  },
  serious_3: {
    src: '/assets/aistudio/tet_badges/honor_serious_3.png',
    cardBgClass:
      'bg-gradient-to-br from-[#7A4414] via-[#96571E] to-[#542D0A] border-[#E5B84B]',
    darkText: false,
    ribbonText: 'Nghiêm Túc',
  },
  teacher_praise: {
    src: '/assets/aistudio/tet_badges/honor_teacher_praise.png',
    cardBgClass:
      'bg-gradient-to-br from-[#881B1B] via-[#A9231D] to-[#5E0E0E] border-[#E8B84E]',
    darkText: false,
    ribbonText: 'Khen Ngợi',
  },
  all_rounder_500: {
    src: '/assets/aistudio/tet_badges/honor_all_rounder.png',
    cardBgClass:
      'bg-gradient-to-br from-[#9C2314] via-[#C23B1B] to-[#74160A] border-[#F4C458]',
    darkText: false,
    ribbonText: 'Toàn Diện',
  },
  all_rounder: {
    src: '/assets/aistudio/tet_badges/honor_all_rounder.png',
    cardBgClass:
      'bg-gradient-to-br from-[#9C2314] via-[#C23B1B] to-[#74160A] border-[#F4C458]',
    darkText: false,
    ribbonText: 'Toàn Diện',
  },
};

const KNOWLEDGE_MAP: Record<string, TetBadgeVisualMeta> = {
  // Lớp 10
  k10_1: {
    src: '/assets/aistudio/tet_badges/k10_speed.png',
    cardBgClass:
      'bg-gradient-to-br from-[#104A4D] via-[#176468] to-[#0B3235] border-[#E5B84B]',
    darkText: false,
  },
  k10_2: {
    src: '/assets/aistudio/tet_badges/k10_speed.png',
    cardBgClass:
      'bg-gradient-to-br from-[#104A4D] via-[#176468] to-[#0B3235] border-[#E5B84B]',
    darkText: false,
  },
  k10_3: {
    src: '/assets/aistudio/tet_badges/k10_parabola.png',
    cardBgClass:
      'bg-gradient-to-br from-[#881B1B] via-[#A6241E] to-[#611010] border-[#E5B84B]',
    darkText: false,
  },
  k10_4: {
    src: '/assets/aistudio/tet_badges/k10_vectors.png',
    cardBgClass:
      'bg-gradient-to-br from-[#134D38] via-[#19674B] to-[#0B3324] border-[#E5B84B]',
    darkText: false,
  },
  k10_5: {
    src: '/assets/aistudio/tet_badges/k10_vectors.png',
    cardBgClass:
      'bg-gradient-to-br from-[#134D38] via-[#19674B] to-[#0B3324] border-[#E5B84B]',
    darkText: false,
  },
  k10_6: {
    src: '/assets/aistudio/tet_badges/k10_orbit.png',
    cardBgClass:
      'bg-gradient-to-br from-[#14435C] via-[#1D5A78] to-[#0D2C3D] border-[#E5B84B]',
    darkText: false,
  },
  k10_7: {
    src: '/assets/aistudio/tet_badges/k10_power.png',
    cardBgClass:
      'bg-gradient-to-br from-[#8F1B1B] via-[#B4251E] to-[#661111] border-[#E8B84E]',
    darkText: false,
  },
  k10_8: {
    src: '/assets/aistudio/tet_badges/k10_power.png',
    cardBgClass:
      'bg-gradient-to-br from-[#8F1B1B] via-[#B4251E] to-[#661111] border-[#E8B84E]',
    darkText: false,
  },
  k10_9: {
    src: '/assets/aistudio/tet_badges/k10_collision.png',
    cardBgClass:
      'bg-gradient-to-br from-[#613E1E] via-[#7A4F26] to-[#3E2712] border-[#E5B84B]',
    darkText: false,
  },
  k10_10: {
    src: '/assets/aistudio/tet_badges/k10_orbit.png',
    cardBgClass:
      'bg-gradient-to-br from-[#FFFDF2] via-[#FCEEC7] to-[#F5D27E] border-[#D99E1F]',
    darkText: true,
  },

  // Lớp 11
  k11_1: {
    src: '/assets/aistudio/tet_badges/k11_pendulum.png',
    cardBgClass:
      'bg-gradient-to-br from-[#6E441A] via-[#8A5622] to-[#4A2D10] border-[#E5B84B]',
    darkText: false,
  },
  k11_2: {
    src: '/assets/aistudio/tet_badges/k11_pendulum.png',
    cardBgClass:
      'bg-gradient-to-br from-[#6E441A] via-[#8A5622] to-[#4A2D10] border-[#E5B84B]',
    darkText: false,
  },
  k11_3: {
    src: '/assets/aistudio/tet_badges/k11_pendulum.png',
    cardBgClass:
      'bg-gradient-to-br from-[#6E441A] via-[#8A5622] to-[#4A2D10] border-[#E5B84B]',
    darkText: false,
  },
  k11_4: {
    src: '/assets/aistudio/tet_badges/k11_waves.png',
    cardBgClass:
      'bg-gradient-to-br from-[#23275E] via-[#31377E] to-[#171A42] border-[#E5B84B]',
    darkText: false,
  },
  k11_5: {
    src: '/assets/aistudio/tet_badges/k11_prism.png',
    cardBgClass:
      'bg-gradient-to-br from-[#2C205C] via-[#3D2D7D] to-[#1C143D] border-[#E5B84B]',
    darkText: false,
  },
  k11_6: {
    src: '/assets/aistudio/tet_badges/k11_waves.png',
    cardBgClass:
      'bg-gradient-to-br from-[#23275E] via-[#31377E] to-[#171A42] border-[#E5B84B]',
    darkText: false,
  },
  k11_7: {
    src: '/assets/aistudio/tet_badges/k11_electric.png',
    cardBgClass:
      'bg-gradient-to-br from-[#0E4A66] via-[#136387] to-[#083042] border-[#E5B84B]',
    darkText: false,
  },
  k11_8: {
    src: '/assets/aistudio/tet_badges/k11_electric.png',
    cardBgClass:
      'bg-gradient-to-br from-[#0E4A66] via-[#136387] to-[#083042] border-[#E5B84B]',
    darkText: false,
  },
  k11_9: {
    src: '/assets/aistudio/tet_badges/k11_circuit.png',
    cardBgClass:
      'bg-gradient-to-br from-[#881B1B] via-[#A9231D] to-[#5E0E0E] border-[#E8B84E]',
    darkText: false,
  },
  k11_10: {
    src: '/assets/aistudio/tet_badges/k11_lens.png',
    cardBgClass:
      'bg-gradient-to-br from-[#FFFDF2] via-[#FCEEC7] to-[#F5D27E] border-[#D99E1F]',
    darkText: true,
  },

  // Lớp 12
  k12_1: {
    src: '/assets/aistudio/tet_badges/k12_thermal.png',
    cardBgClass:
      'bg-gradient-to-br from-[#8F1B1B] via-[#B4251E] to-[#631010] border-[#E8B84E]',
    darkText: false,
  },
  k12_2: {
    src: '/assets/aistudio/tet_badges/k12_thermal.png',
    cardBgClass:
      'bg-gradient-to-br from-[#8F1B1B] via-[#B4251E] to-[#631010] border-[#E8B84E]',
    darkText: false,
  },
  k12_3: {
    src: '/assets/aistudio/tet_badges/k12_thermal.png',
    cardBgClass:
      'bg-gradient-to-br from-[#8F1B1B] via-[#B4251E] to-[#631010] border-[#E8B84E]',
    darkText: false,
  },
  k12_4: {
    src: '/assets/aistudio/tet_badges/k12_gas.png',
    cardBgClass:
      'bg-gradient-to-br from-[#104A4D] via-[#176468] to-[#0B3235] border-[#E5B84B]',
    darkText: false,
  },
  k12_5: {
    src: '/assets/aistudio/tet_badges/k12_gas.png',
    cardBgClass:
      'bg-gradient-to-br from-[#104A4D] via-[#176468] to-[#0B3235] border-[#E5B84B]',
    darkText: false,
  },
  k12_6: {
    src: '/assets/aistudio/tet_badges/k12_magnet.png',
    cardBgClass:
      'bg-gradient-to-br from-[#23275E] via-[#323882] to-[#171A42] border-[#E5B84B]',
    darkText: false,
  },
  k12_7: {
    src: '/assets/aistudio/tet_badges/k12_induction.png',
    cardBgClass:
      'bg-gradient-to-br from-[#3A354D] via-[#4D4666] to-[#242030] border-[#E5B84B]',
    darkText: false,
  },
  k12_8: {
    src: '/assets/aistudio/tet_badges/k12_induction.png',
    cardBgClass:
      'bg-gradient-to-br from-[#3A354D] via-[#4D4666] to-[#242030] border-[#E5B84B]',
    darkText: false,
  },
  k12_9: {
    src: '/assets/aistudio/tet_badges/k12_atom.png',
    cardBgClass:
      'bg-gradient-to-br from-[#5B183B] via-[#7A2050] to-[#3D0E27] border-[#E5B84B]',
    darkText: false,
  },
  k12_10: {
    src: '/assets/aistudio/tet_badges/k12_nuclear.png',
    cardBgClass:
      'bg-gradient-to-br from-[#FFFDF2] via-[#FCEEC7] to-[#F5D27E] border-[#D99E1F]',
    darkText: true,
  },
};

const CERT_MAP: Record<string, TetBadgeVisualMeta> = {
  cert_graph: {
    src: '/assets/aistudio/tet_badges/k10_parabola.png',
    cardBgClass:
      'bg-gradient-to-br from-[#1B336B] via-[#27468E] to-[#122248] border-[#E5B84B]/80',
    darkText: false,
  },
  cert_calc: {
    src: '/assets/aistudio/tet_badges/honor_chapter_master.png',
    cardBgClass:
      'bg-gradient-to-br from-[#9C4210] via-[#C25715] to-[#6E2C08] border-[#F6C85E]/85',
    darkText: false,
  },
  cert_lab: {
    src: '/assets/aistudio/tet_badges/honor_lab_3.png',
    cardBgClass:
      'bg-gradient-to-br from-[#0F524B] via-[#146E64] to-[#083631] border-[#E5B84B]/80',
    darkText: false,
  },
  cert_diligence: {
    src: '/assets/aistudio/tet_badges/honor_streak_3.png',
    cardBgClass:
      'bg-gradient-to-br from-[#8E1B24] via-[#B42430] to-[#5E1016] border-[#E8B84E]/85',
    darkText: false,
  },
  cert_theory: {
    src: '/assets/aistudio/tet_badges/honor_theory_5.png',
    cardBgClass:
      'bg-gradient-to-br from-[#342066] via-[#482C8A] to-[#211342] border-[#E5B84B]/80',
    darkText: false,
  },
  cert_exam: {
    src: '/assets/aistudio/tet_badges/honor_score_9.png',
    cardBgClass:
      'bg-gradient-to-br from-[#8D5A0B] via-[#B87A14] to-[#633D05] border-[#FDE68A]/90',
    darkText: false,
  },
};

export function getTetHonorBadgeArt(badgeId: string): TetBadgeVisualMeta {
  return (
    HONOR_MAP[badgeId] || {
      src: '/assets/aistudio/tet_badges/honor_score_9.png',
      cardBgClass:
        'bg-gradient-to-br from-[#FFF9EE] via-[#FDF0D5] to-[#F7D9A4] border-[#DFAF5B]',
      darkText: true,
    }
  );
}

export function getTetKnowledgeBadgeArt(titleId: string): TetBadgeVisualMeta {
  return (
    KNOWLEDGE_MAP[titleId] || {
      src: '/assets/aistudio/tet_badges/k10_speed.png',
      cardBgClass:
        'bg-gradient-to-br from-[#881B1B] via-[#A6241E] to-[#611010] border-[#E5B84B]',
      darkText: false,
    }
  );
}

export function getTetCertificateBadgeArt(certId: string): TetBadgeVisualMeta {
  return (
    CERT_MAP[certId] || {
      src: '/assets/aistudio/tet_badges/honor_score_9.png',
      cardBgClass:
        'bg-gradient-to-br from-[#8D5A0B] via-[#B87A14] to-[#633D05] border-[#FDE68A]/90',
      darkText: false,
    }
  );
}

interface TetBadgeMedallionProps {
  src: string;
  alt?: string;
  className?: string;
  locked?: boolean;
  showLockBadge?: boolean;
}

export function TetBadgeMedallion({
  src,
  alt = '',
  className = 'w-20 h-20',
  locked = false,
  showLockBadge = false,
}: TetBadgeMedallionProps) {
  return (
    <div className={`relative shrink-0 select-none flex items-center justify-center ${className}`}>
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`pointer-events-none w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(68,26,8,0.34)] transition-transform ${
          locked ? 'grayscale-[55%] brightness-90 opacity-75' : ''
        }`}
      />
      {locked && showLockBadge && (
        <span
          aria-hidden="true"
          className="absolute bottom-0.5 right-0.5 w-5.5 h-5.5 rounded-full bg-[#3B1D0A]/90 border border-[#FDE68A] flex items-center justify-center shadow-sm"
        >
          <Lock className="w-2.5 h-2.5 text-[#FEF3C7]" />
        </span>
      )}
    </div>
  );
}
