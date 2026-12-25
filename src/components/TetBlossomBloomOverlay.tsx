import { useEffect, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';

interface TetBlossomBloomOverlayProps {
  enabled?: boolean;
  bloomTrigger?: number;
  hasLeftSidebar?: boolean;
  sidebarOffsetClass?: string;
  className?: string;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    onChange();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return reduced;
}

interface FlowerProps {
  cx: number;
  cy: number;
  r: number;
  kind: 'peach' | 'apricot';
  glintDelayMs: number;
  rotateDeg?: number;
}

function BlossomFlower({ cx, cy, r, kind, glintDelayMs, rotateDeg = 0 }: FlowerProps) {
  const isPeach = kind === 'peach';
  const petalOuter = isPeach ? '#F4A9A8' : '#E5B84B';
  const petalInner = isPeach ? '#FDF8EE' : '#FDF8EE';
  const petalStroke = isPeach ? '#9B1C1C' : '#9B1C1C';
  const centerFill = isPeach ? '#E5B84B' : '#9B1C1C';
  const angles = [0, 72, 144, 216, 288];

  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotateDeg})`}>
      {angles.map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path
            d={`M 0 0 C ${-r * 0.42} ${-r * 0.35}, ${-r * 0.46} ${-r * 0.95}, 0 ${-r} C ${r * 0.46} ${-r * 0.95}, ${r * 0.42} ${-r * 0.35}, 0 0 Z`}
            fill={petalOuter}
            fillOpacity={0.92}
            stroke={petalStroke}
            strokeOpacity={0.28}
            strokeWidth={0.9}
          />
          <path
            d={`M 0 ${-r * 0.12} C ${-r * 0.18} ${-r * 0.35}, ${-r * 0.18} ${-r * 0.68}, 0 ${-r * 0.72} C ${r * 0.18} ${-r * 0.68}, ${r * 0.18} ${-r * 0.35}, 0 ${-r * 0.12} Z`}
            fill={petalInner}
            fillOpacity={0.42}
          />
        </g>
      ))}
      <g
        className="tet-stamen-glint"
        style={{ ['--glint-delay' as string]: `${glintDelayMs}ms` }}
      >
        <circle cx={0} cy={0} r={r * 0.22} fill={centerFill} fillOpacity={0.95} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const sx = Math.cos(rad) * r * 0.34;
          const sy = Math.sin(rad) * r * 0.34;
          return (
            <g key={deg}>
              <line
                x1={0}
                y1={0}
                x2={sx}
                y2={sy}
                stroke="#E5B84B"
                strokeWidth={0.95}
                strokeLinecap="round"
              />
              <circle cx={sx} cy={sy} r={1.35} fill="#FDF8EE" stroke="#E5B84B" strokeWidth={0.7} />
            </g>
          );
        })}
      </g>
    </g>
  );
}

interface BudProps {
  cx: number;
  cy: number;
  scale?: number;
  rotateDeg?: number;
  kind: 'peach' | 'apricot';
}

function BlossomBud({ cx, cy, scale = 1, rotateDeg = 0, kind }: BudProps) {
  const fill = kind === 'peach' ? '#F4A9A8' : '#E5B84B';
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotateDeg}) scale(${scale})`}>
      <path
        d="M -3.5 3 Q 0 -8 3.5 3 Q 0 6 -3.5 3 Z"
        fill={fill}
        stroke="#9B1C1C"
        strokeWidth={0.85}
        strokeOpacity={0.45}
      />
      <path d="M -3.8 2.5 Q 0 5.5 3.8 2.5 L 2.2 5 L -2.2 5 Z" fill="#9B1C1C" fillOpacity={0.78} />
    </g>
  );
}

export function TetBlossomBloomOverlay({
  enabled = true,
  bloomTrigger = 0,
  hasLeftSidebar = true,
  sidebarOffsetClass,
  className = '',
}: TetBlossomBloomOverlayProps) {
  const { effectiveTheme, shouldRenderParticles, bloomTrigger: contextTrigger } = useAppTheme();
  const prefersReducedMotion = usePrefersReducedMotion();

  if (!enabled || effectiveTheme !== 'tet' || !shouldRenderParticles) {
    return null;
  }

  const cycleKey = prefersReducedMotion
    ? 'tet-bloom-reduced'
    : `tet-bloom-${contextTrigger}-${bloomTrigger}`;

  const horizontalOffsetClass = hasLeftSidebar
    ? sidebarOffsetClass || 'left-0 md:left-[276px]'
    : 'left-0';

  return (
    <div
      key={cycleKey}
      aria-hidden="true"
      className={`tet-blossom-overlay pointer-events-none fixed top-0 right-0 bottom-0 ${horizontalOffsetClass} z-10 overflow-hidden select-none no-print ${className}`}
    >
      {/* Top-Left Corner: Peach Blossom Branch (#F4A9A8 + #E5B84B stamens + #9B1C1C buds) */}
      <svg
        viewBox="0 0 180 150"
        fill="none"
        className="tet-blossom-cluster pointer-events-none absolute top-11 md:top-0 left-0 w-24 sm:w-32 md:w-36 h-auto opacity-95"
        style={{
          transformOrigin: '0% 0%',
          ['--bloom-dur' as string]: '720ms',
          ['--bloom-delay' as string]: '40ms',
        }}
      >
        <path
          d="M -6 10 C 32 16, 62 28, 96 48 C 114 58, 128 62, 146 60"
          stroke="#7A281A"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M 38 19 C 46 42, 42 66, 26 94"
          stroke="#7A281A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M 78 39 C 98 30, 114 24, 132 18"
          stroke="#7A281A"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <BlossomBud cx={146} cy={58} rotateDeg={78} kind="peach" scale={0.95} />
        <BlossomBud cx={133} cy={17} rotateDeg={64} kind="apricot" scale={0.85} />
        <BlossomBud cx={23} cy={98} rotateDeg={205} kind="peach" scale={0.9} />
        <BlossomFlower cx={36} cy={38} r={16} kind="peach" glintDelayMs={420} rotateDeg={12} />
        <BlossomFlower cx={86} cy={46} r={18} kind="peach" glintDelayMs={500} rotateDeg={-18} />
        <BlossomFlower cx={34} cy={72} r={13} kind="peach" glintDelayMs={560} rotateDeg={34} />
        <BlossomFlower cx={116} cy={27} r={12} kind="apricot" glintDelayMs={600} rotateDeg={15} />
      </svg>

      {/* Top-Right Corner: Golden Apricot Cluster (#E5B84B + #FDF8EE highlights + #9B1C1C buds) */}
      <svg
        viewBox="0 0 190 155"
        fill="none"
        className="tet-blossom-cluster pointer-events-none absolute top-11 md:top-12 right-0 w-24 sm:w-32 md:w-40 h-auto opacity-95"
        style={{
          transformOrigin: '100% 0%',
          ['--bloom-dur' as string]: '780ms',
          ['--bloom-delay' as string]: '90ms',
        }}
      >
        <path
          d="M 196 14 C 154 20, 122 36, 90 62 C 74 74, 58 80, 42 78"
          stroke="#7A281A"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M 148 24 C 144 52, 150 76, 166 106"
          stroke="#7A281A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M 112 46 C 96 34, 80 28, 62 24"
          stroke="#7A281A"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <BlossomBud cx={40} cy={77} rotateDeg={-82} kind="apricot" scale={0.95} />
        <BlossomBud cx={60} cy={23} rotateDeg={-70} kind="peach" scale={0.85} />
        <BlossomBud cx={167} cy={109} rotateDeg={152} kind="apricot" scale={0.9} />
        <BlossomFlower cx={150} cy={38} r={17} kind="apricot" glintDelayMs={470} rotateDeg={-10} />
        <BlossomFlower cx={102} cy={54} r={18} kind="apricot" glintDelayMs={540} rotateDeg={22} />
        <BlossomFlower cx={156} cy={78} r={13.5} kind="apricot" glintDelayMs={610} rotateDeg={-28} />
        <BlossomFlower cx={78} cy={34} r={12.5} kind="peach" glintDelayMs={650} rotateDeg={8} />
      </svg>

      {/* Bottom-Left Corner: Golden Apricot & Peach Sprig */}
      <svg
        viewBox="0 0 170 140"
        fill="none"
        className="tet-blossom-cluster pointer-events-none hidden sm:block absolute bottom-0 left-0 w-28 md:w-36 h-auto opacity-90"
        style={{
          transformOrigin: '0% 100%',
          ['--bloom-dur' as string]: '830ms',
          ['--bloom-delay' as string]: '130ms',
        }}
      >
        <path
          d="M -6 130 C 28 118, 56 102, 84 82 C 100 70, 118 66, 134 68"
          stroke="#7A281A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M 42 108 C 46 84, 42 64, 28 42"
          stroke="#7A281A"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <BlossomBud cx={136} cy={69} rotateDeg={92} kind="apricot" scale={0.9} />
        <BlossomBud cx={27} cy={39} rotateDeg={-22} kind="peach" scale={0.85} />
        <BlossomFlower cx={36} cy={104} r={15.5} kind="apricot" glintDelayMs={520} rotateDeg={18} />
        <BlossomFlower cx={80} cy={84} r={16.5} kind="apricot" glintDelayMs={590} rotateDeg={-14} />
        <BlossomFlower cx={38} cy={66} r={12.5} kind="peach" glintDelayMs={650} rotateDeg={28} />
      </svg>

      {/* Bottom-Right Corner: Peach Blossom & Golden Apricot Sprig */}
      <svg
        viewBox="0 0 170 140"
        fill="none"
        className="tet-blossom-cluster pointer-events-none hidden sm:block absolute bottom-0 right-0 w-28 md:w-36 h-auto opacity-90"
        style={{
          transformOrigin: '100% 100%',
          ['--bloom-dur' as string]: '880ms',
          ['--bloom-delay' as string]: '160ms',
        }}
      >
        <path
          d="M 176 130 C 142 118, 114 102, 86 82 C 70 70, 52 66, 36 68"
          stroke="#7A281A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M 128 108 C 124 84, 128 64, 142 42"
          stroke="#7A281A"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <BlossomBud cx={34} cy={69} rotateDeg={-92} kind="peach" scale={0.9} />
        <BlossomBud cx={143} cy={39} rotateDeg={22} kind="apricot" scale={0.85} />
        <BlossomFlower cx={134} cy={104} r={16} kind="peach" glintDelayMs={560} rotateDeg={-18} />
        <BlossomFlower cx={90} cy={84} r={16.5} kind="peach" glintDelayMs={630} rotateDeg={14} />
        <BlossomFlower cx={132} cy={66} r={12.5} kind="apricot" glintDelayMs={690} rotateDeg={-24} />
      </svg>
    </div>
  );
}
