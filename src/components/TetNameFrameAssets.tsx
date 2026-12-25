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

interface TetNameFrameBannerProps {
  frame: NameFrameMeta;
  name: string;
  subtext?: string;
  avatarConfig?: StudentAvatarConfig | null;
  level?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function TetNameFrameBanner({
  frame,
  name,
  subtext,
  avatarConfig,
  level,
  size = 'md',
  className = '',
}: TetNameFrameBannerProps) {
  const isGold = frame.id === 'frame_photon_gold';

  const dimensions =
    size === 'lg'
      ? 'min-h-[68px] sm:min-h-[76px] min-w-[260px] sm:min-w-[310px] max-w-full'
      : size === 'sm'
        ? 'min-h-[46px] min-w-[190px] max-w-[270px]'
        : 'min-h-[56px] min-w-[225px] max-w-[320px]';

  const medallionPos = isGold
    ? { left: '19.2%', top: '42.5%', width: '21%', height: '49%' }
    : { left: '18.5%', top: '50%', width: '21%', height: '53%' };

  const textPadding =
    size === 'lg'
      ? 'pl-[36%] pr-[13%] py-2'
      : size === 'sm'
        ? 'pl-[35%] pr-[12%] py-1'
        : 'pl-[35%] pr-[12.5%] py-1.5';

  const nameTextSize =
    size === 'lg'
      ? 'text-sm sm:text-base font-black leading-tight'
      : size === 'sm'
        ? 'text-[11px] font-extrabold leading-tight'
        : 'text-xs font-extrabold leading-tight';

  const subTextSize =
    size === 'lg'
      ? 'text-[11px] font-bold opacity-85'
      : 'text-[10px] font-bold opacity-85';

  const initialChar = (name || 'H').trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() || 'H';

  return (
    <div
      className={`relative inline-flex items-center select-none ${dimensions} ${className}`}
      title={`${frame.name} — ${frame.subtitle}`}
    >
      <img
        src={frame.tetBannerUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_6px_14px_rgba(90,16,12,0.24)]"
      />
      {/* Left Medallion Slot */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden flex items-center justify-center pointer-events-none z-10"
        style={medallionPos}
      >
        {avatarConfig ? (
          <StudentAvatarSvg config={avatarConfig} className="w-full h-full" />
        ) : level ? (
          <span
            className={`font-black tabular-nums leading-none ${
              size === 'lg' ? 'text-xs' : 'text-[10px]'
            } ${isGold ? 'text-[#5B3606]' : 'text-[#FFFDF5] drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'}`}
          >
            {level}
          </span>
        ) : (
          <span
            className={`font-black leading-none ${
              size === 'lg' ? 'text-sm' : 'text-xs'
            } ${isGold ? 'text-[#5B3606]' : 'text-[#FFFDF5] drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'}`}
          >
            {initialChar}
          </span>
        )}
      </div>

      {/* Right Nameplate Slot */}
      <div className={`relative z-10 w-full min-w-0 flex flex-col justify-center ${textPadding}`}>
        <span className={`truncate ${nameTextSize} ${frame.tetBannerTextClass}`}>
          {name}
        </span>
        {subtext && (
          <span className={`truncate ${subTextSize} ${frame.tetBannerTextClass}`}>
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
}
