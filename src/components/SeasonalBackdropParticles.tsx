import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';

interface ParticleSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  variant: 'primary' | 'secondary';
}

const SNOW_PARTICLES: ParticleSpec[] = [
  { id: 1, leftPct: 4, sizePx: 14, durationSec: 13, delaySec: -2, driftPx: 22, variant: 'primary' },
  { id: 2, leftPct: 9, sizePx: 10, durationSec: 16, delaySec: -7, driftPx: -18, variant: 'secondary' },
  { id: 3, leftPct: 15, sizePx: 16, durationSec: 11, delaySec: -4, driftPx: 28, variant: 'primary' },
  { id: 4, leftPct: 21, sizePx: 11, durationSec: 15, delaySec: -9, driftPx: -24, variant: 'secondary' },
  { id: 5, leftPct: 27, sizePx: 14, durationSec: 12, delaySec: -1, driftPx: 16, variant: 'primary' },
  { id: 6, leftPct: 33, sizePx: 9, durationSec: 17, delaySec: -6, driftPx: -15, variant: 'secondary' },
  { id: 7, leftPct: 39, sizePx: 15, durationSec: 12.5, delaySec: -10, driftPx: 24, variant: 'primary' },
  { id: 8, leftPct: 45, sizePx: 11, durationSec: 14.5, delaySec: -3, driftPx: -20, variant: 'secondary' },
  { id: 9, leftPct: 51, sizePx: 13, durationSec: 11.5, delaySec: -8, driftPx: 19, variant: 'primary' },
  { id: 10, leftPct: 57, sizePx: 10, durationSec: 16.5, delaySec: -5, driftPx: -22, variant: 'secondary' },
  { id: 11, leftPct: 63, sizePx: 15, durationSec: 13.5, delaySec: -11, driftPx: 20, variant: 'primary' },
  { id: 12, leftPct: 69, sizePx: 11, durationSec: 15.5, delaySec: -4, driftPx: -16, variant: 'secondary' },
  { id: 13, leftPct: 75, sizePx: 14, durationSec: 12.2, delaySec: -9, driftPx: 18, variant: 'primary' },
  { id: 14, leftPct: 81, sizePx: 10, durationSec: 16.2, delaySec: -2, driftPx: -21, variant: 'secondary' },
  { id: 15, leftPct: 86, sizePx: 15, durationSec: 13.8, delaySec: -6, driftPx: 24, variant: 'primary' },
  { id: 16, leftPct: 91, sizePx: 10, durationSec: 15.2, delaySec: -10, driftPx: -17, variant: 'secondary' },
  { id: 17, leftPct: 95, sizePx: 13, durationSec: 12.8, delaySec: -3, driftPx: 15, variant: 'primary' },
  { id: 18, leftPct: 53, sizePx: 9, durationSec: 17.5, delaySec: -12, driftPx: -14, variant: 'secondary' },
];

interface CursorBlossom {
  id: number;
  x: number;
  y: number;
  sizePx: number;
  kind: 'peach' | 'apricot';
  flyX: number;
  flyY: number;
  rotStart: number;
  rotMid: number;
  rotEnd: number;
  durationMs: number;
}

function TetCursorBlossomLayer() {
  const [blossoms, setBlossoms] = useState<CursorBlossom[]>([]);
  const nextIdRef = useRef(1);
  const lastSpawnRef = useRef({ x: -9999, y: -9999, time: 0 });
  const timeoutsRef = useRef<number[]>([]);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      const last = lastSpawnRef.current;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      const dist = Math.hypot(dx, dy);

      if (now - last.time < 58 || dist < 24) return;

      lastSpawnRef.current = { x: e.clientX, y: e.clientY, time: now };

      const normX = dist > 0 ? dx / dist : 0;
      const normY = dist > 0 ? dy / dist : -1;
      const jitterX = (Math.random() - 0.5) * 16;
      const jitterY = (Math.random() - 0.5) * 14;
      const flyX = Math.round(normX * 26 + jitterX);
      const flyY = Math.round(normY * 20 - 16 + jitterY);
      const id = nextIdRef.current++;
      const kind: 'peach' | 'apricot' = id % 2 === 0 ? 'peach' : 'apricot';
      const rotStart = Math.round((Math.random() - 0.5) * 32);
      const spin = (id % 2 === 0 ? 1 : -1) * (16 + Math.round(Math.random() * 14));
      const durationMs = 880 + (id % 3) * 70;

      const blossom: CursorBlossom = {
        id,
        x: e.clientX + (Math.random() - 0.5) * 10,
        y: e.clientY + (Math.random() - 0.5) * 10,
        sizePx: 20 + (id % 4) * 3,
        kind,
        flyX,
        flyY,
        rotStart,
        rotMid: rotStart + Math.round(spin * 0.55),
        rotEnd: rotStart + spin,
        durationMs,
      };

      setBlossoms((prev) => [...prev.slice(-15), blossom]);

      const tid = window.setTimeout(() => {
        setBlossoms((prev) => prev.filter((item) => item.id !== id));
      }, durationMs + 40);
      timeoutsRef.current.push(tid);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      timeoutsRef.current.forEach((tid) => window.clearTimeout(tid));
      timeoutsRef.current = [];
    };
  }, []);

  if (blossoms.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="tet-cursor-blossom-layer pointer-events-none fixed inset-0 z-40 overflow-hidden select-none no-print"
    >
      {blossoms.map((b) => {
        const isPeach = b.kind === 'peach';
        const petalColor = isPeach ? '#F4A9A8' : '#E5B84B';
        const centerColor = isPeach ? '#E5B84B' : '#9B1C1C';
        const style = {
          left: `${b.x}px`,
          top: `${b.y}px`,
          width: `${b.sizePx}px`,
          height: `${b.sizePx}px`,
          '--fly-x': `${b.flyX}px`,
          '--fly-y': `${b.flyY}px`,
          '--rot-start': `${b.rotStart}deg`,
          '--rot-mid': `${b.rotMid}deg`,
          '--rot-end': `${b.rotEnd}deg`,
          '--cursor-dur': `${b.durationMs}ms`,
        } as CSSProperties;

        return (
          <svg
            key={b.id}
            viewBox="0 0 36 36"
            fill="none"
            style={style}
            className="tet-cursor-blossom absolute drop-shadow-[0_2px_4px_rgba(155,28,28,0.18)]"
          >
            <g transform="translate(18 18)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <g key={deg} transform={`rotate(${deg})`}>
                  <path
                    d="M 0 0 C -4.6 -3.8, -5.2 -10.8, 0 -11.8 C 5.2 -10.8, 4.6 -3.8, 0 0 Z"
                    fill={petalColor}
                    fillOpacity={0.94}
                    stroke="#9B1C1C"
                    strokeOpacity={0.3}
                    strokeWidth={0.7}
                  />
                  <path
                    d="M 0 -1.6 C -1.8 -4.2, -1.8 -8.2, 0 -8.6 C 1.8 -8.2, 1.8 -4.2, 0 -1.6 Z"
                    fill="#FDF8EE"
                    fillOpacity={0.44}
                  />
                </g>
              ))}
              <circle cx={0} cy={0} r={2.6} fill={centerColor} />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const sx = Math.cos(rad) * 4.2;
                const sy = Math.sin(rad) * 4.2;
                return (
                  <g key={deg}>
                    <line
                      x1={0}
                      y1={0}
                      x2={sx}
                      y2={sy}
                      stroke="#E5B84B"
                      strokeWidth={0.8}
                      strokeLinecap="round"
                    />
                    <circle cx={sx} cy={sy} r={0.95} fill="#FDF8EE" />
                  </g>
                );
              })}
            </g>
          </svg>
        );
      })}
    </div>
  );
}

export function SeasonalBackdropParticles() {
  const { effectiveTheme, shouldRenderParticles } = useAppTheme();

  if (!shouldRenderParticles) {
    return null;
  }

  if (effectiveTheme === 'christmas') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none no-print"
      >
        {SNOW_PARTICLES.map((p) => {
          const style = {
            left: `${p.leftPct}%`,
            top: '-24px',
            fontSize: `${p.sizePx}px`,
            '--fall-dur': `${p.durationSec}s`,
            '--fall-delay': `${p.delaySec}s`,
            '--drift-x': `${p.driftPx}px`,
          } as CSSProperties;
          return (
            <span
              key={p.id}
              style={style}
              className={`absolute seasonal-particle-snow ${
                p.variant === 'primary'
                  ? 'text-sky-300/80 drop-shadow-[0_1px_2px_rgba(220,38,38,0.12)]'
                  : 'text-amber-300/75'
              }`}
            >
              {p.variant === 'primary' ? '❄' : '•'}
            </span>
          );
        })}
      </div>
    );
  }

  if (effectiveTheme === 'tet') {
    return <TetCursorBlossomLayer />;
  }

  return null;
}
