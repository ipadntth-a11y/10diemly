import { Compass, Flame, Lock, Sparkles } from 'lucide-react';
import type { CurriculumTrack, StudentCompetencyTrack, XpProfile } from '../types';
import { getCompetencyPositionLabel } from '../utils/competencyTrack';

interface CompetencyDualBadgesProps {
  track: CurriculumTrack;
  competency: StudentCompetencyTrack | null | undefined;
  xpProfile: XpProfile;
  compact?: boolean;
  onOpenRoadmap?: () => void;
}

export function CompetencyDualBadges({
  track,
  competency,
  xpProfile,
  compact = false,
  onOpenRoadmap,
}: CompetencyDualBadgesProps) {
  const positionLabel = getCompetencyPositionLabel(track, competency);
  const isCompleted = competency?.diagnosticStatus === 'completed';
  const remediationCount = competency?.remediationQueue?.length || 0;

  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 ${
        compact ? 'gap-2' : 'gap-3'
      }`}
    >
      {/* Badge 1: XP / Effort (Warm cream / soft blue - NEVER unlocks nodes) */}
      <div
        className={`rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#FFFDF7] via-[#F0F7FF] to-[#E0F2FE] ${
          compact ? 'px-3 py-2' : 'px-4 py-3'
        } shadow-[0_6px_18px_-12px_rgba(37,99,235,0.28)] flex items-center gap-3`}
      >
        <div
          className={`${
            compact ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl'
          } bg-white border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center shrink-0 shadow-2xs`}
        >
          <Sparkles className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#1D4ED8]">
            Cấp XP (Độ siêng)
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className={`${
                compact ? 'text-xs' : 'text-sm'
              } font-extrabold text-[#162B4D] tabular-nums`}
            >
              Cấp {xpProfile.xpTier} · {xpProfile.totalXp.toLocaleString('vi-VN')} XP
            </span>
            {xpProfile.streakDays > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 tabular-nums">
                <Flame className="w-3 h-3" />
                {xpProfile.streakDays} ngày
              </span>
            )}
          </div>
          {!compact && (
            <div className="text-[11px] font-medium text-[#475569] mt-0.5 truncate">
              {xpProfile.xpTierTitle || 'Ghi nhận mức độ chuyên cần'} · Không dùng mở khóa bài học
            </div>
          )}
        </div>
      </div>

      {/* Badge 2: Competency Track Position (Purple-pink) */}
      <button
        type="button"
        onClick={onOpenRoadmap}
        disabled={!onOpenRoadmap}
        className={`text-left rounded-2xl border border-[#F0ABFC] bg-gradient-to-br from-[#FDF4FF] via-[#FAE8FF] to-[#FCE7F3] ${
          compact ? 'px-3 py-2' : 'px-4 py-3'
        } shadow-[0_6px_18px_-12px_rgba(168,85,247,0.3)] flex items-center gap-3 ${
          onOpenRoadmap ? 'cursor-pointer hover:border-[#D946EF] transition-colors' : ''
        }`}
      >
        <div
          className={`${
            compact ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl'
          } bg-white border border-[#F0ABFC] text-[#A21CAF] flex items-center justify-center shrink-0 shadow-2xs`}
        >
          {isCompleted ? (
            <Compass className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
          ) : (
            <Lock className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#A21CAF]">
            Vị trí bài học (Năng lực · Khối {track.grade})
          </div>
          <div
            className={`${
              compact ? 'text-xs' : 'text-sm'
            } font-extrabold text-[#581C87] truncate`}
          >
            {positionLabel}
          </div>
          {!compact && (
            <div className="text-[11px] font-medium text-[#7E22CE]/85 mt-0.5 truncate">
              {!isCompleted
                ? 'Đang khóa toàn bộ nấc · Cần làm bài chẩn đoán đầu vào'
                : remediationCount > 0
                  ? `Còn ${remediationCount} câu vá lỗ hổng cần hoàn thành`
                  : `Chuẩn qua nấc: ≥${track.unlockThresholdPct}% bài chốt`}
            </div>
          )}
        </div>
      </button>
    </div>
  );
}
