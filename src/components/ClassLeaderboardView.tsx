import {
  Award,
  BookOpen,
  Crown,
  Flame,
  Lightbulb,
  Medal,
  RefreshCw,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ClassRoster, ClassRosterEntry } from '../types';
import { findMatchingEntryInRoster, isStrictFullNameMatch } from '../utils/googleStudentMatch';
import { getNameFrameMeta } from '../utils/mysteryRewards';
import { normalizeGradeKey } from '../utils/examAssignment';
import { getRankForXp, type RankTier } from '../utils/studentGamification';
import { maskStudentDisplayName } from '../utils/studentPrivacy';
import { getCurrentWeekWindow, toLocalIsoDateStr } from '../utils/weeklyKpi';
import { ChristmasSantaHatOverlay } from './Christmas3DIcons';
import {
  LeaderboardBackdropSparkles,
  LeaderboardBannerSnowCap,
  LeaderboardRosetteMedal,
  LeaderboardSparkleGlints,
  PodiumLaurelWreath,
} from './LeaderboardFrames';
import { StudentAvatarSvg } from './StudentAvatarSvg';
import { sanitizeAvatarConfig, type StudentAvatarConfig } from '../utils/studentAvatar';

type LeaderboardTab = 'weekly_xp' | 'total_xp' | 'streak';

interface ClassLeaderboardViewProps {
  activeClassRoster: ClassRoster | null;
  currentStudentName: string;
  currentStudentCode?: string;
  currentEntryId?: string;
  currentTotalXp: number;
  currentWeeklyXp: number;
  currentLevel: number;
  currentStreak: number;
  currentEquippedFrameId: string | null;
  currentAvatarConfig?: StudentAvatarConfig | null;
  currentPinnedTitleLabel?: string | null;
  currentPinnedTitleTier?: 'bronze' | 'silver' | 'gold' | null;
  currentPinnedCertBadgeLabel?: string | null;
  currentPinnedCertBadgeTier?: 'bronze' | 'silver' | 'gold' | null;
  currentPinnedCertBadgeEmoji?: string | null;
  privacyMasked?: boolean;
  loading?: boolean;
  onRefresh?: () => void;
  onGoToExamRoom: () => void;
}

interface LeaderboardStudentRow {
  key: string;
  entryId: string;
  fullName: string;
  displayName: string;
  initials: string;
  isSelf: boolean;
  weeklyXp: number;
  totalXp: number;
  level: number;
  rankInfo: RankTier;
  streak: number;
  equippedFrameId: string | null;
  avatarConfig: StudentAvatarConfig | null;
  pinnedTitleLabel?: string | null;
  pinnedTitleTier?: 'bronze' | 'silver' | 'gold' | null;
  pinnedCertBadgeLabel?: string | null;
  pinnedCertBadgeTier?: 'bronze' | 'silver' | 'gold' | null;
  pinnedCertBadgeEmoji?: string | null;
}

function getTierPillClass(tier: 'bronze' | 'silver' | 'gold' | null | undefined): string {
  if (tier === 'gold') {
    return 'bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 border-amber-500 text-amber-950';
  }
  if (tier === 'silver') {
    return 'bg-gradient-to-r from-slate-200 via-white to-slate-300 border-slate-400 text-slate-800';
  }
  return 'bg-gradient-to-r from-orange-200 via-amber-200 to-orange-300 border-orange-400 text-orange-950';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function computeStreakFromActiveDates(activeDates?: string[]): number {
  if (!Array.isArray(activeDates) || activeDates.length === 0) return 0;
  const set = new Set(activeDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));
  const now = new Date();
  const todayIso = toLocalIsoDateStr(now);
  let cursorOffset = set.has(todayIso) ? 0 : 1;
  let streak = 0;
  while (cursorOffset < 365) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - cursorOffset);
    if (set.has(toLocalIsoDateStr(dt))) {
      streak += 1;
      cursorOffset += 1;
    } else {
      break;
    }
  }
  return streak;
}

function getLevelAvatarBorder(level: number): {
  ringClass: string;
  label: string;
} {
  if (level >= 10) {
    return {
      ringClass: 'ring-4 ring-[#F59E0B] ring-offset-2 ring-offset-amber-50 shadow-[0_0_15px_rgba(245,158,11,0.5)]',
      label: 'Ánh kim Giáng sinh (Cấp 10+)',
    };
  }
  if (level >= 8) {
    return {
      ringClass: 'ring-3 ring-[#EAB308] ring-offset-2 ring-offset-white',
      label: 'Viền Vàng (Cấp 8+)',
    };
  }
  if (level >= 5) {
    return {
      ringClass: 'ring-2 ring-[#94A3B8] ring-offset-2 ring-offset-white',
      label: 'Viền Bạc (Cấp 5+)',
    };
  }
  if (level >= 2) {
    return {
      ringClass: 'ring-2 ring-[#D97706] ring-offset-2 ring-offset-white',
      label: 'Viền Đồng (Cấp 2+)',
    };
  }
  return {
    ringClass: 'ring-1 ring-indigo-200',
    label: 'Cơ bản (Cấp 1)',
  };
}

export function ClassLeaderboardView({
  activeClassRoster,
  currentStudentName,
  currentStudentCode,
  currentEntryId,
  currentTotalXp,
  currentWeeklyXp,
  currentLevel,
  currentStreak,
  currentEquippedFrameId,
  currentAvatarConfig = null,
  currentPinnedTitleLabel = null,
  currentPinnedTitleTier = null,
  currentPinnedCertBadgeLabel = null,
  currentPinnedCertBadgeTier = null,
  currentPinnedCertBadgeEmoji = null,
  privacyMasked = false,
  loading = false,
  onRefresh,
  onGoToExamRoom,
}: ClassLeaderboardViewProps) {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('weekly_xp');
  const currentWeek = useMemo(() => getCurrentWeekWindow(), []);

  const selfEntryId = useMemo(() => {
    if (!activeClassRoster) return null;
    if (currentEntryId) return currentEntryId;
    const matched = findMatchingEntryInRoster(activeClassRoster, {
      studentCode: currentStudentCode,
      studentName: currentStudentName,
    });
    return matched?.id ?? null;
  }, [activeClassRoster, currentEntryId, currentStudentCode, currentStudentName]);

  const rows = useMemo<LeaderboardStudentRow[]>(() => {
    if (!activeClassRoster || !Array.isArray(activeClassRoster.studentEntries)) {
      return [];
    }

    const baseRows = activeClassRoster.studentEntries.map((entry: ClassRosterEntry) => {
      const isSelf =
        (selfEntryId !== null && entry.id === selfEntryId) ||
        (Boolean(currentStudentCode?.trim()) &&
          entry.studentCode.trim().toLowerCase() === currentStudentCode!.trim().toLowerCase()) ||
        (Boolean(currentStudentName.trim()) &&
          isStrictFullNameMatch(entry.fullName, currentStudentName));

      const sameWeek = entry.weeklyKey === currentWeek.weekKey;
      const entryTotalXp = Math.max(
        0,
        isSelf
          ? Math.round(Number(currentTotalXp || 0))
          : Math.max(
              Math.round(Number(entry.totalXpSnapshot ?? 0)),
              Math.round(Number(entry.totalBonusXp ?? 0))
            )
      );
      const rawEntryWeeklyXp = isSelf
        ? Math.round(Number(currentWeeklyXp || 0))
        : sameWeek
          ? Math.max(
              Math.round(Number(entry.weeklyXpSnapshot ?? 0)),
              Math.round(Number(entry.weeklyBonusXp ?? 0))
            )
          : 0;
      const entryWeeklyXp = Math.min(Math.max(0, rawEntryWeeklyXp), entryTotalXp);
      const entryStreak = isSelf
        ? currentStreak
        : Math.max(entry.streakSnapshot ?? 0, computeStreakFromActiveDates(entry.activeDates));

      const rosterGrade = normalizeGradeKey(activeClassRoster.className);
      const rankFromXp = getRankForXp(entryTotalXp, rosterGrade).currentRank;
      const resolvedLevel =
        (entry.xpResetEpoch ?? 0) > 0
          ? rankFromXp.level
          : isSelf
            ? Math.max(currentLevel, rankFromXp.level)
            : Math.max(entry.levelSnapshot ?? 1, rankFromXp.level);
      const rankInfo: RankTier =
        resolvedLevel > rankFromXp.level
          ? { ...rankFromXp, level: resolvedLevel }
          : rankFromXp;

      const frameId = isSelf ? currentEquippedFrameId : entry.equippedFrameId ?? null;
      const displayName = isSelf
        ? maskStudentDisplayName(entry.fullName, privacyMasked)
        : entry.fullName;

      return {
        key: entry.id || `${entry.fullName}_${entry.studentCode}`,
        entryId: entry.id,
        fullName: entry.fullName,
        displayName,
        initials: getInitials(entry.fullName),
        isSelf,
        weeklyXp: entryWeeklyXp,
        totalXp: entryTotalXp,
        level: resolvedLevel,
        rankInfo,
        streak: entryStreak,
        equippedFrameId: frameId,
        avatarConfig: isSelf
          ? sanitizeAvatarConfig(currentAvatarConfig)
          : sanitizeAvatarConfig(entry.avatarConfig),
        pinnedTitleLabel: isSelf ? currentPinnedTitleLabel : entry.pinnedTitleLabel ?? null,
        pinnedTitleTier: isSelf ? currentPinnedTitleTier : entry.pinnedTitleTier ?? null,
        pinnedCertBadgeLabel: isSelf
          ? currentPinnedCertBadgeLabel
          : entry.pinnedCertBadgeLabel ?? null,
        pinnedCertBadgeTier: isSelf
          ? currentPinnedCertBadgeTier
          : entry.pinnedCertBadgeTier ?? null,
        pinnedCertBadgeEmoji: isSelf
          ? currentPinnedCertBadgeEmoji
          : entry.pinnedCertBadgeEmoji ?? null,
      };
    });

    return [...baseRows].sort((a, b) => {
      if (activeTab === 'weekly_xp') {
        if (b.weeklyXp !== a.weeklyXp) return b.weeklyXp - a.weeklyXp;
        if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
        if (b.streak !== a.streak) return b.streak - a.streak;
      } else if (activeTab === 'total_xp') {
        if (b.level !== a.level) return b.level - a.level;
        if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
        if (b.streak !== a.streak) return b.streak - a.streak;
      } else {
        if (b.streak !== a.streak) return b.streak - a.streak;
        if (b.weeklyXp !== a.weeklyXp) return b.weeklyXp - a.weeklyXp;
        if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
      }
      return a.fullName.localeCompare(b.fullName, 'vi');
    });
  }, [
    activeClassRoster,
    selfEntryId,
    currentStudentCode,
    currentStudentName,
    currentWeek.weekKey,
    currentTotalXp,
    currentWeeklyXp,
    currentLevel,
    currentStreak,
    currentEquippedFrameId,
    currentAvatarConfig,
    currentPinnedTitleLabel,
    currentPinnedTitleTier,
    currentPinnedCertBadgeLabel,
    currentPinnedCertBadgeTier,
    currentPinnedCertBadgeEmoji,
    privacyMasked,
    activeTab,
  ]);

  const selfRankIndex = useMemo(() => rows.findIndex((r) => r.isSelf), [rows]);
  const selfRow = selfRankIndex >= 0 ? rows[selfRankIndex] : null;
  const aboveRow = selfRankIndex > 0 ? rows[selfRankIndex - 1] : null;

  const selfEncourageText = useMemo(() => {
    if (!selfRow || !activeClassRoster) return '';
    if (selfRankIndex === 0) {
      return `Xuất sắc! Em đang dẫn đầu Bảng thi đua Lớp ${activeClassRoster.className}. Hãy tiếp tục giữ vững phong độ nhé!`;
    }
    if (!aboveRow) return '';

    if (activeTab === 'weekly_xp') {
      const gap = Math.max(0, aboveRow.weeklyXp - selfRow.weeklyXp);
      if (gap === 0) {
        return `Em đang bằng điểm XP tuần với bạn ${aboveRow.displayName} (hạng #${selfRankIndex}) — chỉ cần thêm 1 hoạt động là bứt phá lên hạng trên!`;
      }
      return `Em cần thêm ${gap.toLocaleString('vi-VN')} XP tuần nữa để vượt qua bạn ${aboveRow.displayName} (hạng #${selfRankIndex})!`;
    }

    if (activeTab === 'total_xp') {
      const gap = Math.max(0, aboveRow.totalXp - selfRow.totalXp);
      if (gap === 0) {
        return `Em đang có cùng tổng XP với bạn ${aboveRow.displayName} (hạng #${selfRankIndex}) — làm thêm bài tập để vươn lên ngay!`;
      }
      return `Em cần thêm ${gap.toLocaleString('vi-VN')} XP tích lũy để vượt qua bạn ${aboveRow.displayName} (hạng #${selfRankIndex})!`;
    }

    const gap = Math.max(0, aboveRow.streak - selfRow.streak);
    if (gap === 0) {
      return `Em đang cùng chuỗi chuyên cần với bạn ${aboveRow.displayName} (hạng #${selfRankIndex}) — giữ nhịp học mỗi ngày nhé!`;
    }
    return `Em cần duy trì thêm ${gap} ngày chuyên cần nữa để đuổi kịp bạn ${aboveRow.displayName} (hạng #${selfRankIndex})!`;
  }, [selfRow, aboveRow, selfRankIndex, activeTab, activeClassRoster]);

  if (!activeClassRoster) {
    return (
      <div className="bg-white border border-indigo-100 rounded-3xl p-8 text-center space-y-4 shadow-[0_14px_30px_-14px_rgba(79,70,229,0.18)]">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-100 to-indigo-100 border border-amber-200 flex items-center justify-center text-[#D97706]">
          <Trophy className="w-7 h-7" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h1 className="text-xl font-extrabold text-[#1E1B4B]">
            Bảng thi đua cùng lớp
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Em hãy chọn lớp học của mình ở Phòng thi để xem bảng xếp hạng XP Tuần, Cấp độ và Chuỗi chuyên cần cùng các bạn trong lớp.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToExamRoom}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-sm font-extrabold shadow-sm hover:brightness-105 cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>Chọn lớp ngay</span>
        </button>
      </div>
    );
  }

  const topThree = rows.slice(0, 3);

  const renderMetricBadge = (row: LeaderboardStudentRow) => {
    if (activeTab === 'weekly_xp') {
      return (
        <div className="text-right tabular-nums">
          <div className="text-sm font-extrabold text-[#FF5500]">
            {row.weeklyXp.toLocaleString('vi-VN')} XP tuần
          </div>
          <div className="text-[11px] text-slate-500">
            Tổng {row.totalXp.toLocaleString('vi-VN')} XP
          </div>
        </div>
      );
    }
    if (activeTab === 'total_xp') {
      return (
        <div className="text-right tabular-nums">
          <div className="text-sm font-extrabold text-[#5B21B6]">
            Cấp {row.level} · {row.totalXp.toLocaleString('vi-VN')} XP
          </div>
          <div className="text-[11px] text-slate-500">
            Tuần: {row.weeklyXp.toLocaleString('vi-VN')} XP
          </div>
        </div>
      );
    }
    return (
      <div className="text-right tabular-nums">
        <div className="text-sm font-extrabold text-[#EA580C] inline-flex items-center gap-1 justify-end">
          <Flame className="w-4 h-4" />
          <span>{row.streak} ngày</span>
        </div>
        <div className="text-[11px] text-slate-500">
          Tuần: {row.weeklyXp.toLocaleString('vi-VN')} XP
        </div>
      </div>
    );
  };

  const restRows = rows.slice(3);

  const renderPodiumMetricLine = (row: LeaderboardStudentRow) => {
    if (activeTab === 'weekly_xp') {
      return (
        <div className="text-[12px] tabular-nums leading-snug">
          <span className="font-black text-[#3B2814]">
            {row.weeklyXp.toLocaleString('vi-VN')} XP tuần
          </span>
          <span className="mx-1 text-[#A49075]">·</span>
          <span className="font-semibold text-[#6F5B42]">
            Tổng {row.totalXp.toLocaleString('vi-VN')} XP
          </span>
        </div>
      );
    }
    if (activeTab === 'total_xp') {
      return (
        <div className="text-[12px] tabular-nums leading-snug">
          <span className="font-black text-[#3B2814]">
            {row.totalXp.toLocaleString('vi-VN')} XP tổng
          </span>
          <span className="mx-1 text-[#A49075]">·</span>
          <span className="font-semibold text-[#6F5B42]">
            Tuần {row.weeklyXp.toLocaleString('vi-VN')}
          </span>
        </div>
      );
    }
    return (
      <div className="text-[12px] tabular-nums leading-snug">
        <span className="font-black text-[#3B2814]">
          Tổng {row.totalXp.toLocaleString('vi-VN')} XP
        </span>
        <span className="mx-1 text-[#A49075]">·</span>
        <span className="font-semibold text-[#6F5B42]">
          Tuần {row.weeklyXp.toLocaleString('vi-VN')}
        </span>
      </div>
    );
  };

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#FDFBF4] via-[#FBF7EE] to-[#F5EEDD] border border-[#EAE0CC] p-4 sm:p-6 space-y-5 shadow-[0_18px_38px_-18px_rgba(120,90,34,0.22)] overflow-hidden">
      {/* Subtle bokeh backdrop sparkles */}
      <LeaderboardBackdropSparkles className="absolute inset-x-0 top-0 w-full h-44 opacity-90" />

      {/* Top Title Row (matching clean minimalist header in reference) */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#3B2814] uppercase flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309] text-white flex items-center justify-center shadow-[0_3px_8px_rgba(180,83,9,0.3)] shrink-0">
              <Trophy className="w-4.5 h-4.5" />
            </span>
            <span className="truncate">Bảng thi đua Lớp {activeClassRoster.className}</span>
          </h1>
          <p className="text-[11px] sm:text-xs font-semibold text-[#856F51] mt-0.5 pl-10">
            Tuần {currentWeek.label} · Chỉ hiển thị XP, Cấp độ, Danh hiệu &amp; Chuyên cần
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF8] border border-[#E5D7BE] text-xs font-bold text-[#5C4527] tabular-nums shadow-[0_2px_6px_-2px_rgba(120,90,34,0.12)]">
            <Users className="w-3.5 h-3.5 text-[#B4831B]" />
            <span>{rows.length} thành viên</span>
          </span>
          {onRefresh && (
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF8] border border-[#E5D7BE] text-xs font-bold text-[#5C4527] hover:bg-[#FEF3C7]/70 cursor-pointer disabled:opacity-60 shadow-[0_2px_6px_-2px_rgba(120,90,34,0.12)] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#B4831B] ${loading ? 'animate-spin' : ''}`} />
              <span>Cập nhật</span>
            </button>
          )}
        </div>
      </header>

      {/* Cream 3-Tab Pill Container */}
      <div
        className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#EFE5D1]/90 border border-[#DFCEB2] shadow-inner"
        role="tablist"
        aria-label="Bộ lọc bảng xếp hạng lớp"
      >
        {(
          [
            { id: 'weekly_xp' as const, label: 'Top XP Tuần', icon: Zap },
            { id: 'total_xp' as const, label: 'Top Cấp độ / Tổng XP', icon: Crown },
            { id: 'streak' as const, label: 'Top Chuyên cần (Streak)', icon: Flame },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-[#5B72F8] via-[#7B57F5] to-[#984CF6] text-white shadow-[0_6px_14px_-4px_rgba(99,70,229,0.58)] ring-1 ring-white/30'
                  : 'text-[#3B2814] hover:bg-white/45'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active
                    ? 'text-[#FDE68A]'
                    : tab.id === 'total_xp'
                      ? 'text-[#C28A1B]'
                      : tab.id === 'streak'
                        ? 'text-[#EA580C]'
                        : 'text-[#6D28D9]'
                }`}
              />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Pinned Self-Rank Metallic Bronze-Gold Frame with Snow Caps */}
      {selfRow && (
        <section
          aria-label="Thứ hạng hiện tại của em"
          className="relative z-10 pt-3.5"
        >
          {/* Thick 3D Snow Caps hugging top-left & top-right corners */}
          <LeaderboardBannerSnowCap
            side="left"
            className="absolute -top-0.5 -left-1.5 w-32 sm:w-44 h-auto z-20"
          />
          <LeaderboardBannerSnowCap
            side="right"
            className="absolute -top-0.5 -right-1.5 w-32 sm:w-44 h-auto z-20"
          />

          <div className="relative rounded-3xl border-[3px] border-[#DFB64E] bg-gradient-to-r from-[#C89B2D] via-[#BC8D26] to-[#9B701A] p-4 sm:p-6 shadow-[0_14px_26px_-10px_rgba(146,102,16,0.52),inset_0_2px_0_rgba(255,248,200,0.6),inset_0_-3px_8px_rgba(92,62,8,0.28)] overflow-hidden">
            {/* Soft top sheen + golden sparkle glints */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/18 to-transparent" />
            <LeaderboardSparkleGlints className="absolute top-0 right-0 w-44 sm:w-56 h-28 opacity-90" />

            <div className="relative z-10 space-y-3">
              {/* Top label row */}
              <div className="flex flex-wrap items-center gap-2.5 pl-1">
                <span className="text-sm sm:text-base font-black tracking-wide text-white uppercase drop-shadow-[0_1px_2px_rgba(92,56,6,0.5)]">
                  Vị trí của em
                </span>
                <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#FFF7DB] border border-[#E6C56B] text-xs font-extrabold text-[#5C3A06] shadow-xs tabular-nums">
                  Hạng {selfRankIndex + 1}/{rows.length}
                </span>
              </div>

              {/* Main 2-column content */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left: Rosette Medal + Avatar + Identity */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <LeaderboardRosetteMedal
                    rank={selfRankIndex + 1}
                    className="w-14 h-16 sm:w-16 sm:h-[74px]"
                  />

                  <div className="relative shrink-0">
                    {(() => {
                      const frameMeta = getNameFrameMeta(selfRow.equippedFrameId);
                      return (
                        <div
                          className={`w-16 h-16 sm:w-[76px] sm:h-[76px] rounded-full p-1 bg-gradient-to-b from-[#FFF3A8] via-[#EAB308] to-[#9A6C0E] shadow-[0_6px_14px_rgba(92,56,6,0.42)] relative ${
                            frameMeta ? frameMeta.avatarRingClass : ''
                          }`}
                        >
                          <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-[#14532D] via-[#1E6B45] to-[#0F3D29] text-white font-black text-lg flex items-center justify-center">
                            {selfRow.avatarConfig ? (
                              <StudentAvatarSvg config={selfRow.avatarConfig} className="w-full h-full" />
                            ) : (
                              selfRow.initials
                            )}
                          </div>
                          {selfRow.avatarConfig?.accessory !== 'acc_noel_hat' && (
                            <div className="absolute -top-3.5 -right-2 w-8 h-8 pointer-events-none drop-shadow-md">
                              <ChristmasSantaHatOverlay className="w-full h-full" />
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <h3 className="text-lg sm:text-xl font-black text-white truncate drop-shadow-[0_1px_2px_rgba(92,56,6,0.42)]">
                      {selfRow.displayName}
                    </h3>
                    <div className="text-xs font-bold text-[#FFF3C4] truncate">
                      Cấp {selfRow.level} ({selfRow.rankInfo.title})
                    </div>
                    {(selfRow.pinnedTitleLabel || selfRow.pinnedCertBadgeLabel) && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {selfRow.pinnedTitleLabel && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF7DB] border border-[#E6C56B] text-[10px] font-extrabold text-[#5C3A06] whitespace-nowrap shadow-xs">
                            <Trophy className="w-3 h-3 text-[#C28A1B]" />
                            <span>{selfRow.pinnedTitleLabel}</span>
                          </span>
                        )}
                        {selfRow.pinnedCertBadgeLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap shadow-xs ${getTierPillClass(
                              selfRow.pinnedCertBadgeTier
                            )}`}
                          >
                            <span>{selfRow.pinnedCertBadgeEmoji || '🏅'}</span>
                            <span>{selfRow.pinnedCertBadgeLabel}</span>
                          </span>
                        )}
                      </div>
                    )}
                    <p className="text-[11px] sm:text-xs font-semibold text-[#FFF7D6] leading-snug pt-0.5">
                      {selfEncourageText}
                    </p>
                  </div>
                </div>

                {/* Right: Clean 3-row hairline-separated metrics matching reference */}
                <div className="lg:w-60 shrink-0 rounded-2xl lg:rounded-none bg-black/10 lg:bg-transparent px-4 py-2 lg:p-0 divide-y divide-white/25 tabular-nums text-xs sm:text-sm">
                  <div className="flex items-center justify-between py-1.5 gap-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFF3C4]">
                      XP Tuần:
                    </span>
                    <span className="font-black text-white drop-shadow-[0_1px_1px_rgba(92,56,6,0.35)]">
                      {selfRow.weeklyXp.toLocaleString('vi-VN')} XP
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 gap-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFF3C4]">
                      Tổng XP:
                    </span>
                    <span className="font-black text-white drop-shadow-[0_1px_1px_rgba(92,56,6,0.35)]">
                      {selfRow.totalXp.toLocaleString('vi-VN')} XP
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 gap-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFF3C4]">
                      Chuỗi:
                    </span>
                    <span className="font-black text-white inline-flex items-center gap-1 drop-shadow-[0_1px_1px_rgba(92,56,6,0.35)]">
                      <span>{selfRow.streak} ngày</span>
                      <Flame className="w-4 h-4 text-[#FDBA74] fill-[#F97316]" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Top 3 Metallic Beveled Podium Cards with Protruding Rank Tabs & Laurel Wreaths */}
      {topThree.length > 0 && (
        <section className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
          {topThree.map((row, idx) => {
            const rankNum = (idx + 1) as 1 | 2 | 3;
            const frameMeta = getNameFrameMeta(row.equippedFrameId);
            const levelBorder = getLevelAvatarBorder(row.level);

            const cardTheme =
              rankNum === 1
                ? {
                    outer:
                      'bg-gradient-to-b from-[#FFFDF1] via-[#FDF4D1] to-[#F7E5A3] border-[#E0B542] shadow-[0_14px_24px_-12px_rgba(180,130,20,0.45),inset_0_2px_0_rgba(255,255,255,0.85)]',
                    tab: 'bg-gradient-to-b from-[#FFF2AD] via-[#F7D76B] to-[#E2AD2E] border-[#C9931B] text-[#5C3A06]',
                    ring: 'from-[#FFF3A8] via-[#E5B031] to-[#A6720F]',
                    medalColor: 'text-[#B45309]',
                  }
                : rankNum === 2
                  ? {
                      outer:
                        'bg-gradient-to-b from-[#FFFFFF] via-[#F2F5F8] to-[#E2E8F0] border-[#B4C0CE] shadow-[0_12px_22px_-12px_rgba(71,85,105,0.34),inset_0_2px_0_rgba(255,255,255,0.95)]',
                      tab: 'bg-gradient-to-b from-[#F8FAFC] via-[#E2E8F0] to-[#CBD5E1] border-[#94A3B8] text-[#334155]',
                      ring: 'from-[#FFFFFF] via-[#CBD5E1] to-[#64748B]',
                      medalColor: 'text-[#475569]',
                    }
                  : {
                      outer:
                        'bg-gradient-to-b from-[#FFF9F2] via-[#F7E6D5] to-[#ECCFB2] border-[#C89468] shadow-[0_12px_22px_-12px_rgba(154,88,38,0.34),inset_0_2px_0_rgba(255,255,255,0.85)]',
                      tab: 'bg-gradient-to-b from-[#FDE7D4] via-[#E9B990] to-[#CE8B58] border-[#A86839] text-[#4B250B]',
                      ring: 'from-[#FDE6D0] via-[#CE8E5C] to-[#8C5126]',
                      medalColor: 'text-[#9A4D1E]',
                    };

            return (
              <div key={row.key} className="relative pt-3.5">
                {/* Protruding Centered Rank Tab overlapping top border */}
                <div
                  className={`absolute top-0 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-4 py-1 rounded-full border text-xs font-black tracking-wide shadow-[0_4px_8px_-2px_rgba(0,0,0,0.16)] whitespace-nowrap ${cardTheme.tab}`}
                >
                  {rankNum === 1 ? (
                    <Crown className={`w-3.5 h-3.5 ${cardTheme.medalColor}`} />
                  ) : (
                    <Medal className={`w-3.5 h-3.5 ${cardTheme.medalColor}`} />
                  )}
                  <span>Hạng #{rankNum}</span>
                </div>

                {/* Card Body */}
                <div
                  className={`relative h-full rounded-3xl border-[3px] px-4 pt-8 pb-5 flex flex-col items-center text-center justify-between gap-2.5 transition-transform hover:-translate-y-0.5 ${cardTheme.outer} ${
                    row.isSelf ? 'ring-2 ring-[#7C3AED]/70 ring-offset-2 ring-offset-[#FBF7EE]' : ''
                  }`}
                >
                  {row.isSelf && (
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-[#7C3AED] text-white text-[10px] font-extrabold uppercase shadow-xs">
                      Em
                    </span>
                  )}

                  {/* Laurel Wreath + Circular Avatar */}
                  <div className="relative flex items-center justify-center w-32 h-[106px] shrink-0">
                    <PodiumLaurelWreath
                      tier={rankNum}
                      className="absolute inset-0 w-full h-full"
                    />
                    <div
                      title={frameMeta ? frameMeta.name : levelBorder.label}
                      className={`relative z-10 w-[72px] h-[72px] rounded-full p-[3px] bg-gradient-to-b ${cardTheme.ring} shadow-[0_4px_10px_rgba(0,0,0,0.18)] ${
                        frameMeta ? frameMeta.avatarRingClass : ''
                      }`}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-[#FFF7ED] text-[#3B2814] font-black text-lg flex items-center justify-center">
                        {row.avatarConfig ? (
                          <StudentAvatarSvg config={row.avatarConfig} className="w-full h-full" />
                        ) : (
                          row.initials
                        )}
                      </div>
                      {rankNum === 1 && row.avatarConfig?.accessory !== 'acc_noel_hat' && (
                        <div className="absolute -top-3.5 -right-2 w-8 h-8 pointer-events-none drop-shadow-md">
                          <ChristmasSantaHatOverlay className="w-full h-full" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Identity */}
                  <div className="w-full space-y-1">
                    <h4 className="text-base sm:text-[17px] font-black text-[#3B2814] truncate">
                      {row.displayName}
                    </h4>
                    <p className="text-xs font-bold text-[#7A6245] truncate">
                      Cấp {row.level} · {row.rankInfo.title}
                    </p>
                    {(row.pinnedTitleLabel || row.pinnedCertBadgeLabel) && (
                      <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5">
                        {row.pinnedTitleLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap shadow-2xs ${getTierPillClass(
                              row.pinnedTitleTier
                            )}`}
                          >
                            <Trophy className="w-3 h-3 opacity-80" />
                            <span>{row.pinnedTitleLabel}</span>
                          </span>
                        )}
                        {row.pinnedCertBadgeLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap shadow-2xs ${getTierPillClass(
                              row.pinnedCertBadgeTier
                            )}`}
                          >
                            <span>{row.pinnedCertBadgeEmoji || '🏅'}</span>
                            <span>{row.pinnedCertBadgeLabel}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Stats Footer */}
                  <div className="w-full pt-1.5 space-y-1">
                    {renderPodiumMetricLine(row)}
                    <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C2410C] tabular-nums">
                      <Flame className="w-3.5 h-3.5 text-[#F97316] fill-[#FDBA74]" />
                      <span>{row.streak} ngày</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Remaining Class Ranking List (#4, #5, ...) — clean slim ivory cards */}
      {rows.length === 0 ? (
        <section className="relative z-10 rounded-2xl bg-[#FFFDF8] border border-[#EAE0CC] py-10 text-center text-sm font-medium text-[#7A6245]">
          Lớp chưa có danh sách học sinh để xếp hạng.
        </section>
      ) : restRows.length > 0 ? (
        <section className="relative z-10 space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#6F5B42]">
              <Award className="w-4 h-4 text-[#C28A1B]" />
              <span>Hạng tiếp theo trong lớp</span>
            </div>
            <span className="text-[11px] font-medium text-[#8C775A]">
              Viền Avatar mở khóa theo cấp (2+ Đồng · 5+ Bạc · 8+ Vàng · 10+ Ánh kim)
            </span>
          </div>

          <div className="space-y-2">
            {restRows.map((row, idx) => {
              const rankNum = idx + 4;
              const frameMeta = getNameFrameMeta(row.equippedFrameId);
              const levelBorder = getLevelAvatarBorder(row.level);

              return (
                <div
                  key={row.key}
                  className={`rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                    row.isSelf
                      ? 'bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7]/80 to-[#EEF2FF]/70 border-2 border-[#D99E1F] shadow-[0_6px_14px_-8px_rgba(180,130,20,0.4)]'
                      : frameMeta
                        ? frameMeta.containerClass
                        : 'bg-[#FFFDF8]/95 border border-[#EDE2CE] hover:border-[#DEC9A2] shadow-[0_2px_6px_-2px_rgba(120,90,34,0.08)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-9 text-sm font-black text-[#6F5B42] tabular-nums shrink-0">
                      #{rankNum}
                    </span>

                    <div
                      title={frameMeta ? frameMeta.name : levelBorder.label}
                      className={`w-10 h-10 rounded-full bg-gradient-to-br from-[#F3E6CE] to-[#E3CFA9] text-[#4B361F] font-black text-xs flex items-center justify-center shrink-0 overflow-hidden ${
                        frameMeta ? frameMeta.avatarRingClass : levelBorder.ringClass
                      }`}
                    >
                      {row.avatarConfig ? (
                        <StudentAvatarSvg config={row.avatarConfig} className="w-full h-full" />
                      ) : (
                        row.initials
                      )}
                    </div>

                    <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-black text-[#3B2814] truncate">
                        {row.displayName}
                      </span>
                      {row.isSelf && (
                        <span className="px-1.5 py-0.5 rounded-md bg-[#7C3AED] text-white text-[10px] font-extrabold">
                          Em
                        </span>
                      )}
                      {row.pinnedTitleLabel && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${getTierPillClass(
                            row.pinnedTitleTier
                          )}`}
                        >
                          <Trophy className="w-2.5 h-2.5 opacity-80" />
                          <span>{row.pinnedTitleLabel}</span>
                        </span>
                      )}
                      {row.pinnedCertBadgeLabel && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${getTierPillClass(
                            row.pinnedCertBadgeTier
                          )}`}
                        >
                          <span>{row.pinnedCertBadgeEmoji || '🏅'}</span>
                          <span>{row.pinnedCertBadgeLabel}</span>
                        </span>
                      )}
                      {frameMeta && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/85 border border-black/10 ${frameMeta.pillTextClass}`}
                        >
                          {frameMeta.shortTag}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right-aligned slim metrics matching reference (#4, #5...) */}
                  <div className="flex items-center gap-4 sm:gap-6 shrink-0 tabular-nums text-xs sm:text-sm">
                    <span className="font-bold text-[#6F5B42] whitespace-nowrap">
                      Cấp {row.level}
                    </span>
                    <div className="w-28 text-right">{renderMetricBadge(row)}</div>
                    <span className="w-16 text-right font-bold text-[#7A6245] whitespace-nowrap inline-flex items-center justify-end gap-1">
                      <Flame className="w-3.5 h-3.5 text-[#F97316]" />
                      <span>{row.streak} ngày</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Soft Beige Footer Tip Strip */}
      <footer className="relative z-10 rounded-xl bg-[#F2E8D5]/80 border border-[#E4D6BC] px-4 py-2.5 flex items-center justify-center gap-2 text-center text-xs font-semibold text-[#5C4527]">
        <Lightbulb className="w-4 h-4 text-[#C28A1B] shrink-0" />
        <span>
          Thăng hạng bằng cách tích lũy XP qua luyện tập, thí nghiệm và kiểm tra lí thuyết tuần này!
        </span>
      </footer>
    </div>
  );
}
