import type { ReactNode } from 'react';
import type { NameFrameMeta } from '../utils/mysteryRewards';
import type { StudentAvatarConfig } from '../utils/studentAvatar';
import { StudentAvatarSvg } from './StudentAvatarSvg';

interface TetFullBleedRewardCardProps {
  cardBgUrl: string;
  locked?: boolean;
  topRightPill?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function TetFullBleedRewardCard({
  cardBgUrl,
  locked = false,
  topRightPill,
  children,
  className = '',
}: TetFullBleedRewardCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl shadow-[0_14px_30px_-14px_rgba(92,16,12,0.42)] flex flex-col justify-between min-h-[218px] transition-transform duration-200 hover:-translate-y-0.5 ${
        locked ? 'grayscale-[0.65] opacity-85' : ''
      } ${className}`}
    >
      <img
        src={cardBgUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none select-none"
      />
      {/* Gentle bottom gradient scrim so overlaid card labels & buttons always retain >= 4.5:1 contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-[#1A0707]/92 via-[#2A0D0A]/65 to-transparent pointer-events-none"
      />
      {topRightPill && (
        <div className="relative z-10 flex justify-end px-3 pt-2.5">
          {topRightPill}
        </div>
      )}
      <div className="relative z-10 mt-auto p-3.5 pt-8 space-y-2">
        {children}
      </div>
    </div>
  );
}

interface FrameGeometry {
  aspectClass: string;
  medallion: {
    left: string;
    top: string;
    height: string;
  };
  nameplate: {
    left: string;
    right: string;
    top: string;
    bottom: string;
  };
  rankPillClass: string;
  starClass: string;
  lightDiscText: boolean;
}

const DEFAULT_FRAME_GEOMETRY: FrameGeometry = {
  aspectClass: 'aspect-[1164/485]',
  medallion: { left: '19.8%', top: '43.5%', height: '45.5%' },
  nameplate: { left: '35.0%', right: '10.5%', top: '26.5%', bottom: '40.0%' },
  rankPillClass:
    'bg-gradient-to-r from-[#FFF5D2] via-[#F7DC88] to-[#E5B84B] border-[#C98E26] text-[#5B2508]',
  starClass: 'text-[#C28A1B]',
  lightDiscText: false,
};

const FRAME_GEOMETRY_BY_ID: Record<string, FrameGeometry> = {
  frame_photon_gold: {
    aspectClass: 'aspect-[1148/511]',
    medallion: { left: '19.2%', top: '41.5%', height: '43%' },
    nameplate: { left: '34.5%', right: '11.0%', top: '26.5%', bottom: '42.0%' },
    rankPillClass:
      'bg-gradient-to-r from-[#FFF8DC] via-[#FDE68A] to-[#F59E0B] border-[#B45309] text-[#5B3606]',
    starClass: 'text-[#D97706]',
    lightDiscText: true,
  },
  frame_plasma_violet: {
    aspectClass: 'aspect-[1169/437]',
    medallion: { left: '20.5%', top: '47.5%', height: '50%' },
    nameplate: { left: '35.5%', right: '11.0%', top: '29.5%', bottom: '34.0%' },
    rankPillClass:
      'bg-gradient-to-r from-[#F5F3FF] via-[#DDD6FE] to-[#C4B5FD] border-[#6D28D9] text-[#3B0764]',
    starClass: 'text-[#7C3AED]',
    lightDiscText: false,
  },
  frame_aurora_cyan: {
    aspectClass: 'aspect-[1153/436]',
    medallion: { left: '19.2%', top: '47.0%', height: '49%' },
    nameplate: { left: '35.0%', right: '10.5%', top: '29.5%', bottom: '34.0%' },
    rankPillClass:
      'bg-gradient-to-r from-[#ECFEFF] via-[#BAE6FD] to-[#99F6E4] border-[#0E7490] text-[#0E4A52]',
    starClass: 'text-[#0284C7]',
    lightDiscText: false,
  },
  frame_supernova_rose: {
    aspectClass: 'aspect-[1164/485]',
    medallion: { left: '19.8%', top: '43.5%', height: '45.5%' },
    nameplate: { left: '35.0%', right: '10.5%', top: '26.5%', bottom: '40.0%' },
    rankPillClass:
      'bg-gradient-to-r from-[#FFF5D2] via-[#F7DC88] to-[#E5B84B] border-[#C98E26] text-[#5B2508]',
    starClass: 'text-[#C28A1B]',
    lightDiscText: false,
  },
};

function deriveInitials(rawName: string): string {
  const cleaned = (rawName || '')
    .replace(/^chào\s+/i, '')
    .replace(/\([^)]*\)/g, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  if (cleaned.toLowerCase().startsWith('học sinh')) return 'HS';
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase() || 'HS';
}

interface TetNameFrameBannerProps {
  frame: NameFrameMeta;
  name: string;
  subtext?: string;
  rankTitle?: string;
  showStar?: boolean;
  avatarConfig?: StudentAvatarConfig | null;
  initialsFallback?: string;
  level?: number;
  onAvatarClick?: () => void;
  avatarTooltip?: string;
  size?: 'sm' | 'md' | 'lg' | 'sidebar';
  className?: string;
}

export function TetNameFrameBanner({
  frame,
  name,
  subtext,
  rankTitle,
  showStar = false,
  avatarConfig,
  initialsFallback,
  level,
  onAvatarClick,
  avatarTooltip = 'Bấm để tự tạo Avatar ✨',
  size = 'md',
  className = '',
}: TetNameFrameBannerProps) {
  const geo = FRAME_GEOMETRY_BY_ID[frame.id] ?? DEFAULT_FRAME_GEOMETRY;

  // Keep true PNG aspect ratio across every size so circular medallions never deform into ovals.
  const defaultWidthClass =
    size === 'lg'
      ? 'w-[280px] sm:w-[335px]'
      : size === 'sidebar'
        ? 'w-full'
        : size === 'sm'
          ? 'w-[225px] sm:w-[250px]'
          : 'w-[255px] sm:w-[295px]';

  const hasCustomWidth = /\bw-/.test(className) || /\bmax-w-/.test(className);
  const sizeClass = hasCustomWidth ? className : `${defaultWidthClass} ${className}`.trim();

  const nameTextSize =
    size === 'lg'
      ? 'text-[13px] sm:text-[15px] font-black leading-[1.15]'
      : size === 'sidebar'
        ? 'text-[11px] font-extrabold leading-[1.15]'
        : size === 'sm'
          ? 'text-[10.5px] font-extrabold leading-[1.15]'
          : 'text-[12px] font-extrabold leading-[1.15]';

  const subTextSize =
    size === 'lg'
      ? 'text-[10.5px] sm:text-[11px] font-bold leading-none opacity-85'
      : size === 'sidebar'
        ? 'text-[9.5px] font-bold leading-none opacity-85'
        : size === 'sm'
          ? 'text-[9px] font-bold leading-none opacity-85'
          : 'text-[10px] font-bold leading-none opacity-85';

  const medallionTextSize =
    size === 'lg'
      ? 'text-sm sm:text-base'
      : size === 'sidebar'
        ? 'text-[13px]'
        : size === 'sm'
          ? 'text-[11px]'
          : 'text-xs';

  const displayInitials = (initialsFallback || '').trim() || deriveInitials(name);

  const medallionContent = avatarConfig ? (
    <StudentAvatarSvg config={avatarConfig} className="w-full h-full" />
  ) : displayInitials ? (
    <span
      className={`font-black tracking-tight leading-none ${medallionTextSize} ${
        geo.lightDiscText
          ? 'text-[#5B3606]'
          : 'text-[#FFFDF5] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
      }`}
    >
      {displayInitials}
    </span>
  ) : level ? (
    <span
      className={`font-black tabular-nums leading-none ${medallionTextSize} ${
        geo.lightDiscText
          ? 'text-[#5B3606]'
          : 'text-[#FFFDF5] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
      }`}
    >
      {level}
    </span>
  ) : null;

  return (
    <div
      className={`relative block select-none ${geo.aspectClass} ${sizeClass}`}
      title={`${frame.name} — ${frame.subtitle}`}
    >
      <img
        src={frame.tetBannerUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(90,16,12,0.28)]"
      />

      {/* Left Medallion Slot: strict 1:1 aspect-square so circle never stretches */}
      {onAvatarClick ? (
        <div
          role="button"
          tabIndex={0}
          title={avatarTooltip}
          onClick={(e) => {
            e.stopPropagation();
            onAvatarClick();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onAvatarClick();
            }
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 aspect-square rounded-full overflow-hidden flex items-center justify-center z-20 cursor-pointer hover:scale-105 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          style={geo.medallion}
        >
          {medallionContent}
        </div>
      ) : (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 aspect-square rounded-full overflow-hidden flex items-center justify-center pointer-events-none z-10"
          style={geo.medallion}
        >
          {medallionContent}
        </div>
      )}

      {/* Right Nameplate Cutout Slot: tightly bounded inside the inner light ribbon */}
      <div
        className="absolute z-10 flex items-center justify-between gap-1 px-1.5 overflow-hidden pointer-events-none"
        style={geo.nameplate}
      >
        <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
          <span className={`truncate block ${nameTextSize} ${frame.tetBannerTextClass}`}>
            {name}
          </span>
          {subtext && (
            <span className={`truncate block tabular-nums ${subTextSize} ${frame.tetBannerTextClass}`}>
              {subtext}
            </span>
          )}
        </div>
        {showStar && (
          <span
            aria-hidden="true"
            className={`shrink-0 text-[11px] leading-none drop-shadow-2xs ${geo.starClass}`}
          >
            ★
          </span>
        )}
      </div>

      {/* Optional sleek golden rank pill nested neatly along the lower cream border (no square boxes) */}
      {rankTitle && (
        <div
          className="absolute z-20 left-[37%] right-[14%] flex justify-start pointer-events-none"
          style={{ top: `calc(100% - ${geo.nameplate.bottom} - 4px)` }}
        >
          <span
            className={`inline-block max-w-full truncate px-2 py-[1px] rounded-full border text-[8.5px] font-extrabold leading-tight shadow-[0_2px_6px_rgba(68,16,8,0.25)] ${geo.rankPillClass}`}
          >
            {rankTitle}
          </span>
        </div>
      )}
    </div>
  );
}
