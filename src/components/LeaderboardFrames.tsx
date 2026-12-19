/**
 * Crisp inline vector frame decorations modeled on the warm gold / silver / bronze
 * leaderboard frame aesthetic (zero baked-in text, sharp at any resolution).
 */

export function LeaderboardBannerSnowCap({
  side,
  className = '',
}: {
  side: 'left' | 'right';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 46"
      aria-hidden="true"
      className={`pointer-events-none select-none ${side === 'right' ? '-scale-x-100' : ''} ${className}`}
      fill="none"
    >
      <defs>
        <linearGradient id={`lbSnowTop-${side}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#F1F6FB" />
          <stop offset="100%" stopColor="#D3E0EC" />
        </linearGradient>
      </defs>
      {/* Outer soft shadow under snow bank */}
      <path
        d="M2 42 C2 20 8 7 24 6 C39 5 52 10 68 8 C84 6 98 11 114 9 C130 7 148 12 162 10 C172 9 178 14 176 20 C174 26 158 24 146 25 C132 26 122 20 107 22 C93 24 85 18 70 21 C54 24 44 19 29 22 C16 25 14 35 12 42 C10 46 2 46 2 42 Z"
        fill="rgba(120, 92, 34, 0.22)"
        transform="translate(0, 2.5)"
      />
      {/* Main fluffy 3D snow cap */}
      <path
        d="M2 41 C2 19 8 6 24 5 C39 4 52 9 68 7 C84 5 98 10 114 8 C130 6 148 11 162 9 C172 8 178 13 176 19 C174 25 158 23 146 24 C132 25 122 19 107 21 C93 23 85 17 70 20 C54 23 44 18 29 21 C16 24 14 34 12 41 C10 45 2 45 2 41 Z"
        fill={`url(#lbSnowTop-${side})`}
        stroke="#DCE6F0"
        strokeWidth="1"
      />
      {/* Glossy highlight ridge */}
      <path
        d="M12 22 C16 11 26 9 42 10 C60 11 76 10 95 11 C116 12 138 11 162 13"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.92"
      />
    </svg>
  );
}

export function LeaderboardRosetteMedal({
  rank,
  className = 'w-16 h-18',
}: {
  rank: number;
  className?: string;
}) {
  const isGold = rank === 1;
  const isSilver = rank === 2;
  const isBronze = rank === 3;

  const palette = isGold
    ? {
        outer: '#D99E1F',
        mid: '#F8D459',
        inner: '#B87A14',
        faceTop: '#FFF3AE',
        faceBottom: '#E6AF2A',
        text: '#5C3806',
        ribbonA: '#DC2626',
        ribbonB: '#991B1B',
      }
    : isSilver
      ? {
          outer: '#7C8BA1',
          mid: '#E2E8F0',
          inner: '#64748B',
          faceTop: '#FFFFFF',
          faceBottom: '#CBD5E1',
          text: '#334155',
          ribbonA: '#2563EB',
          ribbonB: '#1E3A8A',
        }
      : isBronze
        ? {
            outer: '#9A5B2F',
            mid: '#E4A877',
            inner: '#7C431E',
            faceTop: '#FDE8D7',
            faceBottom: '#C87D4B',
            text: '#4B230B',
            ribbonA: '#D97706',
            ribbonB: '#92400E',
          }
        : {
            outer: '#B48224',
            mid: '#F5D06A',
            inner: '#8F6216',
            faceTop: '#FFF5CC',
            faceBottom: '#DCA430',
            text: '#543507',
            ribbonA: '#DC2626',
            ribbonB: '#991B1B',
          };

  const gradId = `lbRosette-${rank}`;
  const faceId = `lbRosetteFace-${rank}`;
  const ribId = `lbRosetteRib-${rank}`;

  return (
    <svg viewBox="0 0 76 86" className={`shrink-0 drop-shadow-[0_4px_8px_rgba(92,56,6,0.35)] ${className}`}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.mid} />
          <stop offset="55%" stopColor={palette.outer} />
          <stop offset="100%" stopColor={palette.inner} />
        </linearGradient>
        <linearGradient id={faceId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.faceTop} />
          <stop offset="100%" stopColor={palette.faceBottom} />
        </linearGradient>
        <linearGradient id={ribId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.ribbonA} />
          <stop offset="100%" stopColor={palette.ribbonB} />
        </linearGradient>
      </defs>

      {/* Twin tail ribbons */}
      <path d="M27 50 L14 82 L26 75 L34 83 L39 54 Z" fill={`url(#${ribId})`} />
      <path d="M49 50 L62 82 L50 75 L42 83 L37 54 Z" fill={`url(#${ribId})`} />
      <path d="M29 52 L19 76" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      <path d="M47 52 L57 76" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />

      {/* Scalloped rosette outer ring */}
      <circle cx="38" cy="34" r="28" fill={`url(#${gradId})`} stroke={palette.inner} strokeWidth="1.5" />
      <circle
        cx="38"
        cy="34"
        r="24.5"
        fill="none"
        stroke={palette.faceTop}
        strokeWidth="4.5"
        strokeDasharray="4.5 3.6"
        strokeLinecap="round"
        opacity="0.88"
      />
      {/* Inner beveled coin face */}
      <circle cx="38" cy="34" r="20.5" fill={`url(#${faceId})`} stroke={palette.inner} strokeWidth="1.4" />
      <circle cx="38" cy="34" r="17.5" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />

      {/* Rank text */}
      <text
        x="38"
        y="40.5"
        textAnchor="middle"
        fontSize={rank >= 10 ? '14.5' : '17.5'}
        fontWeight="900"
        fill={palette.text}
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        #{rank}
      </text>
    </svg>
  );
}

export function PodiumLaurelWreath({
  tier,
  className = '',
}: {
  tier: 1 | 2 | 3;
  className?: string;
}) {
  const colors =
    tier === 1
      ? { light: '#FDE68A', main: '#D4A128', dark: '#9A6C0E', stem: '#B4831B' }
      : tier === 2
        ? { light: '#F1F5F9', main: '#94A3B8', dark: '#64748B', stem: '#7C8BA1' }
        : { light: '#F3D2B6', main: '#B87A4B', dark: '#854D27', stem: '#9C6238' };

  const leftLeaves = [
    { x: 24, y: 80, r: 42 },
    { x: 18, y: 70, r: 24 },
    { x: 15, y: 58, r: 8 },
    { x: 16, y: 46, r: -8 },
    { x: 21, y: 34, r: -24 },
    { x: 29, y: 24, r: -42 },
    { x: 39, y: 17, r: -58 },
  ];

  const gradId = `lbLaurel-${tier}`;

  return (
    <svg
      viewBox="0 0 128 106"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.light} />
          <stop offset="52%" stopColor={colors.main} />
          <stop offset="100%" stopColor={colors.dark} />
        </linearGradient>
      </defs>

      {/* Left laurel branch */}
      <g>
        <path
          d="M52 94 C31 86 16 70 17 48 C18 32 28 20 42 14"
          stroke={colors.stem}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {leftLeaves.map((lf, i) => (
          <g key={`l-${i}`} transform={`translate(${lf.x}, ${lf.y}) rotate(${lf.r})`}>
            {/* Outer leaf */}
            <path
              d="M0 0 C-7 -4 -10 -12 -4 -18 C2 -13 4 -5 0 0 Z"
              fill={`url(#${gradId})`}
              stroke={colors.dark}
              strokeWidth="0.6"
            />
            {/* Inner leaf */}
            <path
              d="M2 2 C7 -2 11 -9 6 -15 C1 -10 -1 -3 2 2 Z"
              fill={`url(#${gradId})`}
              stroke={colors.dark}
              strokeWidth="0.55"
              opacity="0.92"
            />
          </g>
        ))}
      </g>

      {/* Right laurel branch (mirrored symmetrically) */}
      <g transform="translate(128, 0) scale(-1, 1)">
        <path
          d="M52 94 C31 86 16 70 17 48 C18 32 28 20 42 14"
          stroke={colors.stem}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {leftLeaves.map((lf, i) => (
          <g key={`r-${i}`} transform={`translate(${lf.x}, ${lf.y}) rotate(${lf.r})`}>
            <path
              d="M0 0 C-7 -4 -10 -12 -4 -18 C2 -13 4 -5 0 0 Z"
              fill={`url(#${gradId})`}
              stroke={colors.dark}
              strokeWidth="0.6"
            />
            <path
              d="M2 2 C7 -2 11 -9 6 -15 C1 -10 -1 -3 2 2 Z"
              fill={`url(#${gradId})`}
              stroke={colors.dark}
              strokeWidth="0.55"
              opacity="0.92"
            />
          </g>
        ))}
      </g>

      {/* Bottom tied crossing knot */}
      <path
        d="M53 93 Q64 98 75 93"
        stroke={colors.dark}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="64" cy="94" r="3.4" fill={colors.light} stroke={colors.dark} strokeWidth="0.9" />
    </svg>
  );
}

export function LeaderboardSparkleGlints({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 110"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
    >
      <path d="M138 14 L141 25 L152 28 L141 31 L138 42 L135 31 L124 28 L135 25 Z" fill="#FFF8D6" opacity="0.72" />
      <path d="M98 22 L100 28 L106 30 L100 32 L98 38 L96 32 L90 30 L96 28 Z" fill="#FFFDF0" opacity="0.6" />
      <path d="M158 66 L160 72 L166 74 L160 76 L158 82 L156 76 L150 74 L156 72 Z" fill="#FFF4C2" opacity="0.55" />
      <circle cx="118" cy="48" r="2.2" fill="#FFFFFF" opacity="0.5" />
      <circle cx="166" cy="40" r="1.8" fill="#FFFBEB" opacity="0.6" />
      <circle cx="72" cy="18" r="1.6" fill="#FFFFFF" opacity="0.45" />
      <circle cx="38" cy="78" r="2" fill="#FEF3C7" opacity="0.4" />
    </svg>
  );
}

export function LeaderboardBackdropSparkles({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 800 180"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
    >
      <circle cx="90" cy="44" r="26" fill="#FFFFFF" opacity="0.42" />
      <circle cx="210" cy="24" r="4" fill="#FDE68A" opacity="0.45" />
      <circle cx="340" cy="60" r="3.5" fill="#FFFFFF" opacity="0.65" />
      <circle cx="480" cy="30" r="18" fill="#FFFFFF" opacity="0.34" />
      <circle cx="620" cy="52" r="4.5" fill="#FDE68A" opacity="0.4" />
      <circle cx="740" cy="28" r="32" fill="#FFFFFF" opacity="0.38" />
      <circle cx="560" cy="112" r="3" fill="#FFFFFF" opacity="0.6" />
      <circle cx="145" cy="126" r="3.5" fill="#FDE68A" opacity="0.35" />
    </svg>
  );
}
