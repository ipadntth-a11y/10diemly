import type { CSSProperties } from 'react';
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

const PETAL_PARTICLES: ParticleSpec[] = [
  { id: 1, leftPct: 6, sizePx: 13, durationSec: 13, delaySec: -1, driftPx: 32, variant: 'primary' },
  { id: 2, leftPct: 14, sizePx: 11, durationSec: 15, delaySec: -6, driftPx: -24, variant: 'secondary' },
  { id: 3, leftPct: 23, sizePx: 14, durationSec: 12, delaySec: -3, driftPx: 26, variant: 'primary' },
  { id: 4, leftPct: 32, sizePx: 12, durationSec: 16, delaySec: -9, driftPx: -28, variant: 'secondary' },
  { id: 5, leftPct: 41, sizePx: 13, durationSec: 13.5, delaySec: -2, driftPx: 22, variant: 'primary' },
  { id: 6, leftPct: 50, sizePx: 10, durationSec: 17, delaySec: -7, driftPx: -20, variant: 'secondary' },
  { id: 7, leftPct: 59, sizePx: 14, durationSec: 12.5, delaySec: -10, driftPx: 30, variant: 'primary' },
  { id: 8, leftPct: 68, sizePx: 11, durationSec: 15.5, delaySec: -4, driftPx: -25, variant: 'secondary' },
  { id: 9, leftPct: 77, sizePx: 13, durationSec: 13, delaySec: -8, driftPx: 24, variant: 'primary' },
  { id: 10, leftPct: 86, sizePx: 12, durationSec: 14.5, delaySec: -5, driftPx: -22, variant: 'secondary' },
  { id: 11, leftPct: 93, sizePx: 11, durationSec: 16, delaySec: -11, driftPx: 18, variant: 'primary' },
];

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
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none no-print"
      >
        {PETAL_PARTICLES.map((p) => {
          const style = {
            left: `${p.leftPct}%`,
            top: '-24px',
            width: `${p.sizePx}px`,
            height: `${Math.round(p.sizePx * 0.72)}px`,
            '--fall-dur': `${p.durationSec}s`,
            '--fall-delay': `${p.delaySec}s`,
            '--drift-x': `${p.driftPx}px`,
          } as CSSProperties;
          return (
            <span
              key={p.id}
              style={style}
              className={`absolute seasonal-particle-petal rounded-[60%_40%_70%_30%] ${
                p.variant === 'primary'
                  ? 'bg-gradient-to-br from-rose-300/80 to-rose-500/70 shadow-[0_1px_4px_rgba(225,29,72,0.18)]'
                  : 'bg-gradient-to-br from-amber-200/85 to-amber-400/75 shadow-[0_1px_4px_rgba(245,158,11,0.18)]'
              }`}
            />
          );
        })}
      </div>
    );
  }

  return null;
}
