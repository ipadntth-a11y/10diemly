import type { SVGProps } from 'react';

export function ChristmasPineGarlandCorner({
  side = 'left',
  className = '',
}: {
  side?: 'left' | 'right';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 110 64"
      aria-hidden="true"
      className={`pointer-events-none select-none ${side === 'right' ? '-scale-x-100' : ''} ${className}`}
    >
      <defs>
        <linearGradient id="pineLeafA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
        <linearGradient id="pineLeafB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#16A34A" />
          <stop offset="100%" stopColor="#14532D" />
        </linearGradient>
        <radialGradient id="hollyBerry" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="40%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </radialGradient>
        <radialGradient id="goldBauble" cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
      </defs>

      {/* Pine needles */}
      <path d="M4,6 Q28,12 52,4 Q34,24 6,22 Z" fill="url(#pineLeafB)" />
      <path d="M2,16 Q26,22 44,34 Q18,34 4,28 Z" fill="url(#pineLeafA)" />
      <path d="M36,2 Q64,8 88,2 Q66,18 42,14 Z" fill="url(#pineLeafA)" />
      <path d="M16,20 Q42,26 62,18 Q44,38 18,32 Z" fill="url(#pineLeafB)" />

      {/* Holly leaves */}
      <path
        d="M14,8 C22,6 28,11 26,18 C20,17 15,20 10,16 C11,12 12,9 14,8 Z"
        fill="#15803D"
      />
      <path
        d="M28,6 C37,5 43,10 40,17 C34,15 30,17 26,13 C26,9 27,7 28,6 Z"
        fill="#166534"
      />

      {/* Glossy 3D Gold Bauble */}
      <circle cx="54" cy="24" r="6.5" fill="url(#goldBauble)" />
      <circle cx="52" cy="21.5" r="2" fill="#FFFFFF" opacity="0.65" />

      {/* Glossy 3D Red Berries */}
      <circle cx="17" cy="14" r="4.5" fill="url(#hollyBerry)" />
      <circle cx="24" cy="18" r="4" fill="url(#hollyBerry)" />
      <circle cx="22" cy="11" r="3.6" fill="url(#hollyBerry)" />
      <circle cx="15.5" cy="12.5" r="1.3" fill="#FFFFFF" opacity="0.7" />
      <circle cx="22.8" cy="16.8" r="1.1" fill="#FFFFFF" opacity="0.7" />
    </svg>
  );
}

export function ChristmasSantaHatOverlay({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 52" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <defs>
        <linearGradient id="santaHatRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="45%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id="santaHatFur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>
      {/* Hat Cone */}
      <path
        d="M12,34 C14,14 34,4 50,12 C56,15 56,22 48,22 C41,22 39,17 34,19 C28,22 36,30 40,34 Z"
        fill="url(#santaHatRed)"
      />
      {/* Specular shine */}
      <path d="M18,29 C20,17 31,10 41,12" stroke="#FCA5A5" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.65" />
      {/* Fluffy Trim */}
      <rect x="7" y="31" width="38" height="12" rx="6" fill="url(#santaHatFur)" stroke="#CBD5E1" strokeWidth="0.8" />
      {/* Pom-pom */}
      <circle cx="52" cy="18" r="6.5" fill="url(#santaHatFur)" stroke="#CBD5E1" strokeWidth="0.8" />
      <circle cx="50" cy="16" r="2" fill="#FFFFFF" opacity="0.9" />
    </svg>
  );
}

export function Christmas3DGiftBox({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="giftRedFront" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="45%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id="giftRedLid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="35%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id="giftGoldRibbon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      {/* Box Shadow */}
      <ellipse cx="32" cy="58" rx="22" ry="4" fill="#7F1D1D" opacity="0.18" />
      {/* Box Body */}
      <rect x="11" y="25" width="42" height="31" rx="6" fill="url(#giftRedFront)" />
      {/* Vertical Gold Ribbon */}
      <rect x="27" y="25" width="10" height="31" fill="url(#giftGoldRibbon)" />
      {/* Horizontal Gold Accent */}
      <rect x="11" y="38" width="42" height="6" fill="url(#giftGoldRibbon)" opacity="0.9" />
      {/* Lid */}
      <rect x="8" y="18" width="48" height="11" rx="4.5" fill="url(#giftRedLid)" />
      <rect x="27" y="18" width="10" height="11" fill="url(#giftGoldRibbon)" />
      {/* Bow Loops */}
      <path d="M32,19 C22,6 13,10 18,18 C21,21 28,20 32,19 Z" fill="url(#giftGoldRibbon)" />
      <path d="M32,19 C42,6 51,10 46,18 C43,21 36,20 32,19 Z" fill="url(#giftGoldRibbon)" />
      <circle cx="32" cy="18" r="4.2" fill="#FEF08A" stroke="#D97706" strokeWidth="1" />
      {/* Glossy highlight */}
      <rect x="12" y="20" width="14" height="2.2" rx="1.1" fill="#FFFFFF" opacity="0.55" />
    </svg>
  );
}

export function Christmas3DShieldMedal({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="shieldGoldRim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="shieldRedCore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="50%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
      </defs>
      {/* Holly sprigs behind */}
      <path d="M12,48 C6,42 8,33 16,35 C15,41 18,45 12,48 Z" fill="#15803D" />
      <path d="M52,48 C58,42 56,33 48,35 C49,41 46,45 52,48 Z" fill="#15803D" />
      {/* Outer Gold Shield */}
      <path
        d="M32,6 L53,13 V31 C53,45 43,54 32,58 C21,54 11,45 11,31 V13 Z"
        fill="url(#shieldGoldRim)"
      />
      {/* Inner Red Shield */}
      <path
        d="M32,11 L48,16.5 V31 C48,42 40,49.5 32,53 C24,49.5 16,42 16,31 V16.5 Z"
        fill="url(#shieldRedCore)"
      />
      {/* Gold 3D Star */}
      <path
        d="M32,19 L35.8,26.8 L44.4,28 L38.2,34 L39.6,42.5 L32,38.5 L24.4,42.5 L25.8,34 L19.6,28 L28.2,26.8 Z"
        fill="#FEF08A"
        stroke="#B45309"
        strokeWidth="1"
      />
      {/* Berry accents */}
      <circle cx="15" cy="48" r="3" fill="#EF4444" />
      <circle cx="49" cy="48" r="3" fill="#EF4444" />
    </svg>
  );
}

export function Christmas3DChickSanta({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="chickBody" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#FDE68A" />
        </radialGradient>
        <linearGradient id="chickHatRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="50%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
      </defs>
      <ellipse cx="36" cy="64" rx="18" ry="4" fill="#B45309" opacity="0.16" />
      {/* Body */}
      <circle cx="36" cy="42" r="20" fill="url(#chickBody)" stroke="#F59E0B" strokeWidth="1.2" />
      {/* Rosy Cheeks */}
      <ellipse cx="24" cy="44" rx="3.8" ry="2.4" fill="#FB7185" opacity="0.55" />
      <ellipse cx="48" cy="44" rx="3.8" ry="2.4" fill="#FB7185" opacity="0.55" />
      {/* Eyes */}
      <circle cx="28" cy="39" r="3" fill="#1E1B4B" />
      <circle cx="44" cy="39" r="3" fill="#1E1B4B" />
      <circle cx="27" cy="38" r="1" fill="#FFFFFF" />
      <circle cx="43" cy="38" r="1" fill="#FFFFFF" />
      {/* Beak */}
      <path d="M32,42 Q36,40 40,42 Q36,48 32,42 Z" fill="#F97316" />
      {/* Santa Hat */}
      <path d="M18,26 C22,8 42,4 54,14 C58,18 56,23 50,22 C45,21 44,17 40,19 C38,21 42,25 46,26 Z" fill="url(#chickHatRed)" />
      <rect x="16" y="23" width="36" height="8" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.9" />
      <circle cx="54" cy="18" r="5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.9" />
    </svg>
  );
}

export function Christmas3DStar({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="star3dGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="45%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path
        d="M24,4 L29.8,16.2 L43.2,18 L33.4,27.3 L35.8,40.6 L24,34.2 L12.2,40.6 L14.6,27.3 L4.8,18 L18.2,16.2 Z"
        fill="url(#star3dGold)"
        stroke="#B45309"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M24,7 L26.5,14.5 L20,16 Z" fill="#FFFFFF" opacity="0.45" />
    </svg>
  );
}

export function Christmas3DCrown({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="crownGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M6,35 L9,15 L18,24 L24,11 L30,24 L39,15 L42,35 Z"
        fill="url(#crownGold)"
        stroke="#92400E"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect x="7" y="34" width="34" height="6" rx="2.5" fill="#D97706" />
      <circle cx="24" cy="25" r="3" fill="#EF4444" />
      <circle cx="15" cy="28" r="2.2" fill="#22C55E" />
      <circle cx="33" cy="28" r="2.2" fill="#38BDF8" />
    </svg>
  );
}

export function ChristmasSnowCapEdge({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 22"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-4 ${className}`}
    >
      <defs>
        <linearGradient id="snowCapGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
      </defs>
      <path
        d="M0,0 L320,0 L320,8 C302,16 286,7 268,13 C248,19 232,8 210,12 C188,16 172,6 148,13 C124,20 108,8 84,12 C60,16 42,7 20,14 C10,17 4,14 0,10 Z"
        fill="url(#snowCapGrad)"
      />
    </svg>
  );
}

export function Christmas3DHollyCornerTag({
  label = 'ĐÃ ĐẠT',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#15803D] to-[#16A34A] text-white text-[10px] font-extrabold shadow-xs border border-emerald-200 ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-red-400 ring-1 ring-white/80" />
      <span>{label}</span>
    </span>
  );
}

export function Christmas3DNavIcon({
  iconId,
  active = false,
  className = 'w-4 h-4',
}: {
  iconId: string;
  active?: boolean;
  className?: string;
} & SVGProps<SVGSVGElement>) {
  const glow = active ? 'drop-shadow(0 1px 2px rgba(0,0,0,0.22))' : undefined;
  switch (iconId) {
    case 'home':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <path d="M16,3 L22,19 L10,19 Z" fill="#F87171" />
          <path d="M10,19 L22,19 L24,25 L8,25 Z" fill="#38BDF8" />
          <circle cx="16" cy="14" r="2.8" fill="#FEF08A" />
          <path d="M12,25 L16,30 L20,25 Z" fill="#F59E0B" />
        </svg>
      );
    case 'practice':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <circle cx="16" cy="16" r="12" fill="#EF4444" />
          <circle cx="16" cy="16" r="8" fill="#FFFFFF" />
          <circle cx="16" cy="16" r="4" fill="#DC2626" />
          <path d="M16,16 L27,5" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'wrong_bank':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <rect x="6" y="4" width="20" height="24" rx="4" fill="#DC2626" />
          <rect x="10" y="7" width="13" height="18" rx="2" fill="#FEF3C7" />
          <path d="M13,12 H20 M13,16 H20 M13,20 H17" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'theory':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <circle cx="16" cy="13" r="8" fill="#FACC15" />
          <path d="M12,20 H20 L19,26 H13 Z" fill="#94A3B8" />
          <circle cx="14" cy="11" r="2" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );
    case 'lab':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <path d="M12,4 H20 V11 L26,24 C27,26.5 25,29 22,29 H10 C7,29 5,26.5 6,24 L12,11 Z" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          <path d="M8.5,21 H23.5 L25,24.5 C25.5,26 24.3,27.5 22,27.5 H10 C7.7,27.5 6.5,26 7,24.5 Z" fill="#22C55E" />
        </svg>
      );
    case 'exam':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <rect x="5" y="5" width="22" height="22" rx="4" fill="#15803D" />
          <rect x="8" y="8" width="16" height="16" rx="2" fill="#FFFFFF" />
          <path d="M11,16 L14.5,19.5 L21.5,12.5" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'review_submissions':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <rect x="6" y="4" width="20" height="24" rx="3" fill="#F59E0B" />
          <rect x="9" y="8" width="14" height="16" rx="1.5" fill="#FFFBEB" />
          <circle cx="16" cy="16" r="3.5" fill="#15803D" />
        </svg>
      );
    case 'progress':
      return <Christmas3DCrown className={className} />;
    case 'leaderboard':
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <path d="M9,6 H23 V14 C23,19 20,22 16,22 C12,22 9,19 9,14 Z" fill="#FACC15" stroke="#B45309" strokeWidth="1.3" />
          <rect x="13" y="22" width="6" height="4" fill="#D97706" />
          <rect x="10" y="26" width="12" height="3" rx="1.5" fill="#B45309" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ filter: glow }}>
          <path d="M16,4 L26,9 V17 C26,23 21,27 16,29 C11,27 6,23 6,17 V9 Z" fill="#16A34A" />
          <path d="M12,16 L15,19 L20.5,13.5" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
  }
}

export function Christmas3DBadgeIcon({
  badgeId,
  unlocked,
}: {
  badgeId: string;
  unlocked: boolean;
}) {
  if (!unlocked) {
    return (
      <svg viewBox="0 0 36 36" aria-hidden="true" className="w-6 h-6">
        <path d="M12,16 V12 C12,8.5 14.7,6 18,6 C21.3,6 24,8.5 24,12 V16" stroke="#94A3B8" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="8" y="15" width="20" height="15" rx="4" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1.2" />
        <circle cx="18" cy="22" r="2.2" fill="#64748B" />
      </svg>
    );
  }

  switch (badgeId) {
    case 'streak_3':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className="w-6 h-6">
          <path d="M18,4 C23,10 28,15 28,22 C28,28 23.5,32 18,32 C12.5,32 8,28 8,22 C8,16 12,12 14,9 C14.5,13 17,13 18,4 Z" fill="#F97316" />
          <path d="M18,14 C21,18 23,21 23,24.5 C23,27.8 20.8,30 18,30 C15.2,30 13,27.8 13,24.5 C13,21 15.5,18 18,14 Z" fill="#FDE047" />
        </svg>
      );
    case 'master_20':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className="w-6 h-6">
          <circle cx="18" cy="18" r="13" fill="#DC2626" />
          <circle cx="18" cy="18" r="9" fill="#FFFFFF" />
          <circle cx="18" cy="18" r="5" fill="#2563EB" />
          <circle cx="18" cy="18" r="2" fill="#FACC15" />
        </svg>
      );
    case 'theory_5':
    case 'chapter_master':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className="w-6 h-6">
          <rect x="7" y="6" width="22" height="24" rx="4" fill="#7C3AED" />
          <rect x="11" y="9" width="15" height="18" rx="2" fill="#FEF9C3" />
          <path d="M14,14 H23 M14,18 H23 M14,22 H20" stroke="#6D28D9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'lab_3':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className="w-6 h-6">
          <path d="M14,6 H22 V13 L28,26 C29,28.5 27,31 24,31 H12 C9,31 7,28.5 8,26 L14,13 Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.4" />
          <path d="M10.5,23 H25.5 L27,27 C27.4,28.5 26,30 24,30 H12 C10,30 8.6,28.5 9,27 Z" fill="#10B981" />
        </svg>
      );
    case 'score_9':
      return <Christmas3DStar className="w-6 h-6" />;
    case 'serious_3':
      return <Christmas3DShieldMedal className="w-6 h-6" />;
    case 'teacher_praise':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className="w-6 h-6">
          <circle cx="18" cy="21" r="9.5" fill="#FDE68A" />
          <path d="M10,16 C12,7 22,5 28,11 C29,14 25,15 23,14 C20,13 18,16 14,16 Z" fill="#DC2626" />
          <rect x="9" y="14" width="18" height="4.5" rx="2.2" fill="#FFFFFF" />
          <circle cx="15" cy="21" r="1.4" fill="#1E1B4B" />
          <circle cx="21" cy="21" r="1.4" fill="#1E1B4B" />
          <path d="M14,25.5 Q18,28 22,25.5" stroke="#DC2626" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className="w-6 h-6">
          <path d="M20,4 L9,20 H17 L15,32 L27,16 H19 Z" fill="#FACC15" stroke="#D97706" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
  }
}
