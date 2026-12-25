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
import { useAppTheme } from '../contexts/AppThemeContext';
import type { ClassRoster, ClassRosterEntry } from '../types';
import { findMatchingEntryInRoster, isStrictFullNameMatch } from '../utils/googleStudentMatch';
import { getNameFrameMeta } from '../utils/mysteryRewards';
import { normalizeGradeKey } from '../utils/examAssignment';
import { resolveActiveStreakDisplay } from '../utils/dailyStreak';
import { calculateRealStreak, getRankForXp, type RankTier } from '../utils/studentGamification';
import { maskStudentDisplayName } from '../utils/studentPrivacy';
import { getCurrentWeekWindow } from '../utils/weeklyKpi';
import { ChristmasSantaHatOverlay } from './Christmas3DIcons';
import { StudentAvatarSvg } from './StudentAvatarSvg';
import { TetNameFrameBanner } from './TetNameFrameAssets';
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
  const { effectiveTheme } = useAppTheme();
  const isChristmas = effectiveTheme === 'christmas';
  const isTet = effectiveTheme === 'tet';
  const isExam = effectiveTheme === 'exam';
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
          : Math.round(Number(entry.totalXpSnapshot ?? 0))
      );
      const rawEntryWeeklyXp = isSelf
        ? Math.round(Number(currentWeeklyXp || 0))
        : sameWeek
          ? Math.round(Number(entry.weeklyXpSnapshot ?? 0))
          : 0;
      const entryWeeklyXp = Math.min(Math.max(0, rawEntryWeeklyXp), entryTotalXp);
      const entryStreak = isSelf
        ? Math.max(0, Math.round(Number(currentStreak || 0)))
        : entry.lastActiveDate
          ? Math.max(
              resolveActiveStreakDisplay(entry.streakSnapshot, entry.lastActiveDate),
              calculateRealStreak(entry.activeDates || [])
            )
          : calculateRealStreak(entry.activeDates || []);

      const rosterGrade = normalizeGradeKey(activeClassRoster.className);
      const rankInfo: RankTier = getRankForXp(entryTotalXp, rosterGrade).currentRank;
      const resolvedLevel = isSelf
        ? getRankForXp(entryTotalXp, rosterGrade).currentRank.level
        : rankInfo.level;
      void currentLevel;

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
    <div
      className={`relative rounded-3xl border p-4 sm:p-6 space-y-5 overflow-hidden ${
        isTet
          ? 'bg-gradient-to-b from-[#FFFDF7] via-[#FFF8E8] to-[#FDF1D6] border-[#E7CFA0] shadow-[0_18px_38px_-18px_rgba(120,24,18,0.22)]'
          : isChristmas
            ? 'bg-gradient-to-b from-[#FDFBF4] via-[#FBF7EE] to-[#F5EEDD] border-[#EAE0CC] shadow-[0_18px_38px_-18px_rgba(120,90,34,0.22)]'
            : isExam
              ? 'bg-gradient-to-b from-[#F4FFFD] via-[#ECFEFA] to-[#E6FFFA] border-[#99F6E4] shadow-[0_18px_38px_-18px_rgba(13,148,136,0.18)]'
              : 'bg-gradient-to-b from-white via-[#F8FAFF] to-[#EEF2FF]/70 border-indigo-100 shadow-[0_18px_38px_-18px_rgba(79,70,229,0.16)]'
      }`}
    >
      {/* Soft warm top sheen + subtle corner blossoms for Tet */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-40 ${
          isChristmas || isTet
            ? 'bg-[radial-gradient(ellipse_at_top,rgba(255,244,200,0.45),transparent_70%)]'
            : 'bg-[radial-gradient(ellipse_at_top,rgba(224,231,255,0.45),transparent_70%)]'
        }`}
      />
      {isTet && (
        <>
          <img
            src="/assets/aistudio/tet/card_blossom_corner.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-2 -right-3 w-28 sm:w-36 h-auto object-contain mix-blend-multiply opacity-65 z-0"
          />
          <img
            src="/assets/aistudio/tet/card_blossom_corner.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute -bottom-3 -left-3 w-24 sm:w-32 h-auto object-contain mix-blend-multiply opacity-55 rotate-180 z-0"
          />
        </>
      )}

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
        className={`relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1.5 rounded-2xl border shadow-inner ${
          isTet
            ? 'bg-[#F7ECD7]/90 border-[#E5D3B3]'
            : 'bg-[#EFE5D1]/90 border-[#DFCEB2]'
        }`}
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
                  ? isTet
                    ? 'bg-gradient-to-r from-[#F59E0B] via-[#FB7185] to-[#F97316] text-white shadow-[0_6px_16px_-4px_rgba(249,115,22,0.5)] ring-1 ring-white/40'
                    : 'bg-gradient-to-r from-[#5B72F8] via-[#7B57F5] to-[#984CF6] text-white shadow-[0_6px_14px_-4px_rgba(99,70,229,0.58)] ring-1 ring-white/30'
                  : 'text-[#3B2814] hover:bg-white/45'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active
                    ? isTet
                      ? 'text-[#FFFBEB]'
                      : 'text-[#FDE68A]'
                    : tab.id === 'total_xp'
                      ? 'text-[#C28A1B]'
                      : tab.id === 'streak'
                        ? 'text-[#EA580C]'
                        : isTet
                          ? 'text-[#EA580C]'
                          : 'text-[#6D28D9]'
                }`}
              />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Pinned Self-Rank Banner — Christmas uses real extracted frame, Tet uses parchment gold frame, others use crisp gradient */}
      {selfRow && (
        <section
          aria-label="Thứ hạng hiện tại của em"
          className="relative z-10 w-full"
        >
          <div
            className={`relative w-full flex flex-col justify-center overflow-hidden ${
              isChristmas
                ? 'min-h-[196px] sm:min-h-[214px] px-5 sm:px-9 md:px-12 pt-7 sm:pt-8 pb-8 sm:pb-10'
                : isTet
                  ? 'rounded-3xl min-h-[156px] px-5 sm:px-8 py-5 bg-gradient-to-r from-[#8D1612] via-[#B41E1A] to-[#6B0E0B] border-2 border-[#E8B84E] shadow-[0_14px_26px_-12px_rgba(110,12,12,0.45)]'
                  : isExam
                    ? 'rounded-3xl min-h-[150px] px-5 sm:px-8 py-5 bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#0E7490] border border-teal-200/70 shadow-[0_14px_28px_-12px_rgba(13,148,136,0.35)]'
                    : 'rounded-3xl min-h-[150px] px-5 sm:px-8 py-5 bg-gradient-to-r from-[#4F46E5] via-[#6D28D9] to-[#4338CA] border border-indigo-200/60 shadow-[0_14px_28px_-12px_rgba(79,70,229,0.35)]'
            }`}
          >
            {isChristmas && (
              <img
                src="/assets/aistudio/frames/leaderboard_self_banner.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-fill drop-shadow-[0_14px_24px_rgba(146,102,16,0.38)]"
              />
            )}
            {isTet && (
              <>
                <img
                  src="/assets/aistudio/tet/kpi_1_crimson.jpg"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-right opacity-90"
                />
                <img
                  src="/assets/aistudio/tet/card_red_seal.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -top-2 right-5 w-8 h-auto drop-shadow-md z-20"
                />
              </>
            )}

            <div className="relative z-10 space-y-2.5 sm:space-y-3">
              {/* Top label row */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm sm:text-base font-black tracking-wide text-white uppercase drop-shadow-[0_1px_2px_rgba(74,44,4,0.65)]">
                  Vị trí của em
                </span>
                <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#FFF7DB] border border-[#E6C56B] text-xs font-extrabold text-[#5C3A06] shadow-xs tabular-nums">
                  Hạng {selfRankIndex + 1}/{rows.length}
                </span>
              </div>

              {/* Main 2-column content */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left: Metallic Rank Medallion + Avatar + Identity */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <div className="relative shrink-0 flex flex-col items-center">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-b from-[#FFF3A8] via-[#F2C344] to-[#B87D14] border-2 border-[#FFF8D1] shadow-[0_6px_14px_rgba(74,44,4,0.45),inset_0_2px_2px_rgba(255,255,255,0.65)] flex items-center justify-center">
                      <span className="text-base sm:text-lg font-black text-[#5C3A06] tabular-nums leading-none">
                        #{selfRankIndex + 1}
                      </span>
                    </div>
                    {isChristmas && (
                      <div className="-mt-1.5 flex items-center gap-0.5">
                        <span className="w-3.5 h-3.5 -rotate-12 rounded-xs bg-gradient-to-b from-[#EF4444] to-[#991B1B] shadow-xs" />
                        <span className="w-3.5 h-3.5 rotate-12 rounded-xs bg-gradient-to-b from-[#DC2626] to-[#7F1D1D] shadow-xs" />
                      </div>
                    )}
                  </div>

                  <div className="relative shrink-0">
                    {(() => {
                      const frameMeta = getNameFrameMeta(selfRow.equippedFrameId);
                      return (
                        <div
                          className={`w-16 h-16 sm:w-[76px] sm:h-[76px] rounded-full p-[3px] bg-gradient-to-b from-[#FFF3A8] via-[#EAB308] to-[#9A6C0E] shadow-[0_6px_14px_rgba(74,44,4,0.48)] relative ${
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
                          {isChristmas && selfRow.avatarConfig?.accessory !== 'acc_noel_hat' && (
                            <div className="absolute -top-3.5 -right-2 w-8 h-8 pointer-events-none drop-shadow-md">
                              <ChristmasSantaHatOverlay className="w-full h-full" />
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="min-w-0 space-y-1">
                    {(() => {
                      const selfFrameMeta = getNameFrameMeta(selfRow.equippedFrameId);
                      if (isTet && selfFrameMeta) {
                        return (
                          <TetNameFrameBanner
                            frame={selfFrameMeta}
                            name={selfRow.displayName}
                            subtext={`Cấp ${selfRow.level} · ${selfRow.rankInfo.title}`}
                            level={selfRow.level}
                            size="md"
                          />
                        );
                      }
                      return (
                        <>
                          <h3 className="text-lg sm:text-xl font-black text-white truncate drop-shadow-[0_1px_2px_rgba(74,44,4,0.58)]">
                            {selfRow.displayName}
                          </h3>
                          <div className="text-xs font-bold text-[#FFF3C4] truncate drop-shadow-[0_1px_1px_rgba(74,44,4,0.45)]">
                            Cấp {selfRow.level} ({selfRow.rankInfo.title})
                          </div>
                        </>
                      );
                    })()}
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
                    <p className="text-[11px] sm:text-xs font-semibold text-[#FFF7D6] leading-snug pt-0.5 drop-shadow-[0_1px_1px_rgba(74,44,4,0.4)]">
                      {selfEncourageText}
                    </p>
                  </div>
                </div>

                {/* Right: Clean 3-row hairline-separated metrics matching reference */}
                <div className="lg:w-60 shrink-0 rounded-2xl lg:rounded-none bg-black/15 lg:bg-transparent px-4 py-2 lg:p-0 divide-y divide-white/25 tabular-nums text-xs sm:text-sm">
                  <div className="flex items-center justify-between py-1.5 gap-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFF3C4] drop-shadow-[0_1px_1px_rgba(74,44,4,0.4)]">
                      XP Tuần:
                    </span>
                    <span className="font-black text-white drop-shadow-[0_1px_2px_rgba(74,44,4,0.5)]">
                      {selfRow.weeklyXp.toLocaleString('vi-VN')} XP
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 gap-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFF3C4] drop-shadow-[0_1px_1px_rgba(74,44,4,0.4)]">
                      Tổng XP:
                    </span>
                    <span className="font-black text-white drop-shadow-[0_1px_2px_rgba(74,44,4,0.5)]">
                      {selfRow.totalXp.toLocaleString('vi-VN')} XP
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 gap-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFF3C4] drop-shadow-[0_1px_1px_rgba(74,44,4,0.4)]">
                      Chuỗi:
                    </span>
                    <span className="font-black text-white inline-flex items-center gap-1 drop-shadow-[0_1px_2px_rgba(74,44,4,0.5)]">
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

      {/* Top 3 Real Extracted Image Podium Frames (no baked-in text) */}
      {topThree.length > 0 && (
        <section
          className={`relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 pt-2 ${
            isTet ? 'items-center md:items-end' : 'items-stretch'
          }`}
        >
          {topThree.map((row, idx) => {
            const rankNum = (idx + 1) as 1 | 2 | 3;
            const frameMeta = getNameFrameMeta(row.equippedFrameId);
            const levelBorder = getLevelAvatarBorder(row.level);

            const podiumTheme =
              rankNum === 1
                ? {
                    frameSrc: '/assets/aistudio/frames/leaderboard_podium_gold.png',
                    tabTextClass: 'text-[#5C3A06]',
                    medalColor: 'text-[#B45309]',
                    tabTop: '6.1%',
                    ringCenter: { left: '50%', top: '32.8%', width: '36.2%' },
                    avatarBg: 'bg-gradient-to-br from-[#14532D] via-[#1E6B45] to-[#0F3D29] text-white',
                    shadow: 'drop-shadow-[0_14px_22px_rgba(180,130,20,0.32)]',
                  }
                : rankNum === 2
                  ? {
                      frameSrc: '/assets/aistudio/frames/leaderboard_podium_silver.png',
                      tabTextClass: 'text-[#334155]',
                      medalColor: 'text-[#475569]',
                      tabTop: '5.8%',
                      ringCenter: { left: '50%', top: '31.7%', width: '34.0%' },
                      avatarBg: 'bg-gradient-to-br from-[#E2E8F0] via-[#F1F5F9] to-[#CBD5E1] text-[#334155]',
                      shadow: 'drop-shadow-[0_12px_20px_rgba(71,85,105,0.26)]',
                    }
                  : {
                      frameSrc: '/assets/aistudio/frames/leaderboard_podium_bronze.png',
                      tabTextClass: 'text-[#4B250B]',
                      medalColor: 'text-[#9A4D1E]',
                      tabTop: '5.8%',
                      ringCenter: { left: '50.5%', top: '32.3%', width: '35.2%' },
                      avatarBg: 'bg-gradient-to-br from-[#FDE7D4] via-[#F7D7B9] to-[#E9B990] text-[#4B250B]',
                      shadow: 'drop-shadow-[0_12px_20px_rgba(154,88,38,0.28)]',
                    };

            if (isTet) {
              const tetPodium =
                rankNum === 1
                  ? {
                      frameSrc: '/assets/aistudio/tet_frames/podium_rank1_gold.png',
                      aspectClass: 'aspect-[310/322] max-w-[330px]',
                      orderClass: 'order-1 md:order-2',
                      tabTop: '20.8%',
                      pillClass:
                        'bg-gradient-to-r from-[#FDE68A]/95 to-[#FCD34D]/95 text-[#6D3F08] border border-[#D9A136]/65 shadow-2xs',
                      medalColor: 'text-[#B45309]',
                      ringCenter: { left: '50%', top: '45.19%', width: '28.5%' },
                      infoInset: 'top-[61.6%] bottom-[5.8%]',
                      avatarBg: 'bg-gradient-to-br from-[#FEF3C7] via-[#FDE68A] to-[#F59E0B] text-[#5C3A06]',
                      shadow: 'drop-shadow-[0_14px_24px_rgba(180,120,20,0.28)]',
                    }
                  : rankNum === 2
                    ? {
                        frameSrc: '/assets/aistudio/tet_frames/podium_rank2_silver.png',
                        aspectClass: 'aspect-square max-w-[318px]',
                        orderClass: 'order-2 md:order-1',
                        tabTop: '11.4%',
                        pillClass:
                          'bg-gradient-to-r from-[#EEF2F7] to-[#E2E8F0] text-[#334155] border border-[#94A3B8]/55 shadow-2xs',
                        medalColor: 'text-[#475569]',
                        ringCenter: { left: '49.84%', top: '34.25%', width: '27.6%' },
                        infoInset: 'top-[49.5%] bottom-[5.5%]',
                        avatarBg: 'bg-gradient-to-br from-[#E2E8F0] via-[#F1F5F9] to-[#CBD5E1] text-[#334155]',
                        shadow: 'drop-shadow-[0_12px_20px_rgba(71,85,105,0.22)]',
                      }
                    : {
                        frameSrc: '/assets/aistudio/tet_frames/podium_rank3_rose.png',
                        aspectClass: 'aspect-square max-w-[318px]',
                        orderClass: 'order-3 md:order-3',
                        tabTop: '11.4%',
                        pillClass:
                          'bg-gradient-to-r from-[#FDE6D8] to-[#FAD3BE] text-[#6D321B] border border-[#D49576]/60 shadow-2xs',
                        medalColor: 'text-[#B45328]',
                        ringCenter: { left: '49.84%', top: '34.25%', width: '27.6%' },
                        infoInset: 'top-[49.5%] bottom-[5.5%]',
                        avatarBg: 'bg-gradient-to-br from-[#FDE7D4] via-[#F7D7B9] to-[#E9B990] text-[#4B250B]',
                        shadow: 'drop-shadow-[0_12px_20px_rgba(166,94,68,0.22)]',
                      };

              return (
                <div
                  key={row.key}
                  className={`relative w-full mx-auto transition-transform hover:-translate-y-0.5 ${tetPodium.aspectClass} ${tetPodium.orderClass}`}
                >
                  {/* Circular Student Avatar tucked snugly behind the ornate PNG circular bezel */}
                  <div
                    title={frameMeta ? frameMeta.name : levelBorder.label}
                    className="absolute -translate-x-1/2 -translate-y-1/2 aspect-square z-10"
                    style={{
                      left: tetPodium.ringCenter.left,
                      top: tetPodium.ringCenter.top,
                      width: tetPodium.ringCenter.width,
                    }}
                  >
                    <div
                      className={`w-full h-full rounded-full overflow-hidden flex items-center justify-center font-black text-xl sm:text-2xl ${tetPodium.avatarBg}`}
                    >
                      {row.avatarConfig ? (
                        <StudentAvatarSvg config={row.avatarConfig} className="w-full h-full" />
                      ) : (
                        row.initials
                      )}
                    </div>
                  </div>

                  {/* Cleaned Ornate Textless Frame PNG on z-20 so laurel wreath & corner blossoms wrap avatar */}
                  <img
                    src={tetPodium.frameSrc}
                    alt=""
                    aria-hidden="true"
                    className={`pointer-events-none select-none absolute inset-0 w-full h-full object-fill z-20 ${tetPodium.shadow}`}
                  />

                  {/* Dynamic Rank Pill in top clean parchment slot */}
                  <div
                    className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex items-center gap-1.5 whitespace-nowrap"
                    style={{ top: tetPodium.tabTop }}
                  >
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-black tracking-wide ${tetPodium.pillClass}`}
                    >
                      {rankNum === 1 ? (
                        <Crown className={`w-3.5 h-3.5 ${tetPodium.medalColor}`} />
                      ) : (
                        <Medal className={`w-3.5 h-3.5 ${tetPodium.medalColor}`} />
                      )}
                      <span>Hạng #{rankNum}</span>
                    </span>
                    {row.isSelf && (
                      <span className="px-2 py-0.5 rounded-full bg-[#7C3AED] text-white text-[10px] font-extrabold uppercase shadow-xs">
                        Em
                      </span>
                    )}
                  </div>

                  {/* Dynamic Student Identity, Badges & Stats inside lower clean card interior */}
                  <div
                    className={`absolute inset-x-[8.5%] ${tetPodium.infoInset} z-30 flex flex-col items-center justify-between text-center gap-0.5`}
                  >
                    <div className="w-full space-y-0.5 min-w-0">
                      <h4 className="text-[15px] sm:text-base font-black text-[#3B2814] truncate leading-tight">
                        {row.displayName}
                      </h4>
                      <p className="text-[11px] font-bold text-[#7A6245] truncate leading-tight">
                        Cấp {row.level} · {row.rankInfo.title}
                      </p>
                      {(row.pinnedTitleLabel || row.pinnedCertBadgeLabel) && (
                        <div className="flex flex-col items-center justify-center gap-1 pt-0.5">
                          {row.pinnedTitleLabel && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] sm:text-[10px] font-extrabold max-w-full truncate shadow-2xs ${getTierPillClass(
                                row.pinnedTitleTier
                              )}`}
                            >
                              <Trophy className="w-2.5 h-2.5 opacity-80 shrink-0" />
                              <span className="truncate">{row.pinnedTitleLabel}</span>
                            </span>
                          )}
                          {row.pinnedCertBadgeLabel && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] sm:text-[10px] font-extrabold max-w-full truncate shadow-2xs ${getTierPillClass(
                                row.pinnedCertBadgeTier
                              )}`}
                            >
                              <span className="shrink-0">{row.pinnedCertBadgeEmoji || '🏅'}</span>
                              <span className="truncate">{row.pinnedCertBadgeLabel}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="w-full space-y-0.5 pt-1.5 border-t border-[#C8B28E]/45">
                      {renderPodiumMetricLine(row)}
                      <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C2410C] tabular-nums">
                        <Flame className="w-3.5 h-3.5 text-[#F97316] fill-[#FDBA74]" />
                        <span>{row.streak} ngày</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            const modernRankTheme =
              rankNum === 1
                ? {
                    cardClass:
                      'bg-gradient-to-b from-[#FFFDF2] via-[#FFF8DB] to-[#FDEEC2] border-2 border-amber-400 shadow-[0_14px_26px_-14px_rgba(180,130,20,0.42)]',
                    pillClass: 'bg-gradient-to-r from-[#FDE68A] to-[#F59E0B] text-[#5C3A06] border border-amber-500/40',
                    ringClass: 'ring-4 ring-amber-300/90 shadow-md',
                    avatarBg: 'bg-gradient-to-br from-[#FEF3C7] via-[#FDE68A] to-[#F59E0B] text-[#5C3A06]',
                    medalColor: 'text-[#B45309]',
                  }
                : rankNum === 2
                  ? {
                      cardClass:
                        'bg-gradient-to-b from-white via-slate-50 to-slate-100/90 border-2 border-slate-300 shadow-[0_12px_22px_-14px_rgba(71,85,105,0.28)]',
                      pillClass: 'bg-slate-200 text-slate-800 border border-slate-300',
                      ringClass: 'ring-4 ring-slate-300 shadow-sm',
                      avatarBg: 'bg-gradient-to-br from-[#E2E8F0] via-[#F1F5F9] to-[#CBD5E1] text-[#334155]',
                      medalColor: 'text-[#475569]',
                    }
                  : {
                      cardClass:
                        'bg-gradient-to-b from-[#FFFBF6] via-[#FFF4E8] to-[#FBE8D3] border-2 border-[#E0A976] shadow-[0_12px_22px_-14px_rgba(154,88,38,0.28)]',
                      pillClass: 'bg-[#F8DEC4] text-[#5C2D0C] border border-[#D99B66]',
                      ringClass: 'ring-4 ring-[#E5B07F] shadow-sm',
                      avatarBg: 'bg-gradient-to-br from-[#FDE7D4] via-[#F7D7B9] to-[#E9B990] text-[#4B250B]',
                      medalColor: 'text-[#9A4D1E]',
                    };

            if (!isChristmas) {
              return (
                <div
                  key={row.key}
                  className={`relative rounded-3xl p-5 flex flex-col items-center justify-between text-center gap-3 overflow-hidden transition-transform hover:-translate-y-0.5 ${modernRankTheme.cardClass}`}
                >
                  {isTet && (
                    <>
                      <img
                        src="/assets/aistudio/tet/card_blossom_corner.png"
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute -top-2 -right-2 w-20 h-16 object-contain mix-blend-multiply opacity-80 z-0"
                      />
                      {rankNum === 1 && (
                        <img
                          src="/assets/aistudio/tet/card_red_seal.png"
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none select-none absolute -top-2 left-3 w-7 h-auto drop-shadow-md z-20"
                        />
                      )}
                    </>
                  )}
                  <div className="relative z-10 flex items-center justify-center gap-2 w-full">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide ${modernRankTheme.pillClass}`}
                    >
                      {rankNum === 1 ? (
                        <Crown className={`w-3.5 h-3.5 ${modernRankTheme.medalColor}`} />
                      ) : (
                        <Medal className={`w-3.5 h-3.5 ${modernRankTheme.medalColor}`} />
                      )}
                      <span>Hạng #{rankNum}</span>
                    </span>
                    {row.isSelf && (
                      <span className="px-2 py-0.5 rounded-full bg-[#7C3AED] text-white text-[10px] font-extrabold uppercase">
                        Em
                      </span>
                    )}
                  </div>

                  <div
                    title={frameMeta ? frameMeta.name : levelBorder.label}
                    className={`relative z-10 w-20 h-20 rounded-full overflow-hidden flex items-center justify-center font-black text-2xl ${modernRankTheme.avatarBg} ${
                      frameMeta ? frameMeta.avatarRingClass : modernRankTheme.ringClass
                    }`}
                  >
                    {row.avatarConfig ? (
                      <StudentAvatarSvg config={row.avatarConfig} className="w-full h-full" />
                    ) : (
                      row.initials
                    )}
                  </div>

                  <div className="relative z-10 w-full space-y-1 min-w-0">
                    {isTet && frameMeta ? (
                      <TetNameFrameBanner
                        frame={frameMeta}
                        name={row.displayName}
                        subtext={`Cấp ${row.level} · ${row.rankInfo.title}`}
                        avatarConfig={row.avatarConfig}
                        level={row.level}
                        size="sm"
                        className="w-full max-w-[250px] mx-auto"
                      />
                    ) : (
                      <>
                        <h4 className="text-base font-black text-[#3B2814] truncate leading-tight">
                          {row.displayName}
                        </h4>
                        <p className="text-xs font-bold text-[#7A6245] truncate">
                          Cấp {row.level} · {row.rankInfo.title}
                        </p>
                      </>
                    )}
                    {(row.pinnedTitleLabel || row.pinnedCertBadgeLabel) && (
                      <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5">
                        {row.pinnedTitleLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold max-w-full truncate ${getTierPillClass(
                              row.pinnedTitleTier
                            )}`}
                          >
                            <Trophy className="w-2.5 h-2.5 opacity-80 shrink-0" />
                            <span className="truncate">{row.pinnedTitleLabel}</span>
                          </span>
                        )}
                        {row.pinnedCertBadgeLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold max-w-full truncate ${getTierPillClass(
                              row.pinnedCertBadgeTier
                            )}`}
                          >
                            <span className="shrink-0">{row.pinnedCertBadgeEmoji || '🏅'}</span>
                            <span className="truncate">{row.pinnedCertBadgeLabel}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="relative z-10 w-full space-y-0.5 pt-2 border-t border-black/8">
                    {renderPodiumMetricLine(row)}
                    <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C2410C] tabular-nums">
                      <Flame className="w-3.5 h-3.5 text-[#F97316] fill-[#FDBA74]" />
                      <span>{row.streak} ngày</span>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={row.key}
                className="relative aspect-[4/5] w-full max-w-[310px] mx-auto transition-transform hover:-translate-y-0.5"
              >
                <img
                  src={podiumTheme.frameSrc}
                  alt=""
                  aria-hidden="true"
                  className={`pointer-events-none select-none absolute inset-0 w-full h-full object-fill ${podiumTheme.shadow}`}
                />

                {row.isSelf && (
                  <span className="absolute top-[13.5%] right-[8%] z-20 px-2 py-0.5 rounded-full bg-[#7C3AED] text-white text-[10px] font-extrabold uppercase shadow-xs">
                    Em
                  </span>
                )}

                {/* Dynamic Rank Label inside the image's protruding top tab */}
                <div
                  className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-black tracking-wide whitespace-nowrap drop-shadow-[0_1px_0_rgba(255,255,255,0.6)] ${podiumTheme.tabTextClass}`}
                  style={{ top: podiumTheme.tabTop }}
                >
                  {rankNum === 1 ? (
                    <Crown className={`w-3.5 h-3.5 ${podiumTheme.medalColor}`} />
                  ) : (
                    <Medal className={`w-3.5 h-3.5 ${podiumTheme.medalColor}`} />
                  )}
                  <span>Hạng #{rankNum}</span>
                </div>

                {/* Circular Student Avatar fitted inside the image's laurel wreath ring */}
                <div
                  title={frameMeta ? frameMeta.name : levelBorder.label}
                  className="absolute -translate-x-1/2 -translate-y-1/2 aspect-square z-10"
                  style={{
                    left: podiumTheme.ringCenter.left,
                    top: podiumTheme.ringCenter.top,
                    width: podiumTheme.ringCenter.width,
                  }}
                >
                  <div
                    className={`w-full h-full rounded-full overflow-hidden flex items-center justify-center font-black text-xl sm:text-2xl shadow-inner ${podiumTheme.avatarBg} ${
                      frameMeta ? frameMeta.avatarRingClass : ''
                    }`}
                  >
                    {row.avatarConfig ? (
                      <StudentAvatarSvg config={row.avatarConfig} className="w-full h-full" />
                    ) : (
                      row.initials
                    )}
                  </div>
                  {rankNum === 1 && row.avatarConfig?.accessory !== 'acc_noel_hat' && (
                    <div className="absolute -top-[18%] -right-[10%] w-[44%] h-[44%] pointer-events-none drop-shadow-md">
                      <ChristmasSantaHatOverlay className="w-full h-full" />
                    </div>
                  )}
                </div>

                {/* Dynamic Student Info & Stats inside the lower frame recess */}
                <div className="absolute inset-x-[9%] top-[53%] bottom-[6.5%] z-10 flex flex-col items-center justify-between text-center gap-1">
                  <div className="w-full space-y-0.5 sm:space-y-1 min-w-0">
                    <h4 className="text-base sm:text-[17px] font-black text-[#3B2814] truncate leading-tight">
                      {row.displayName}
                    </h4>
                    <p className="text-[11px] sm:text-xs font-bold text-[#7A6245] truncate leading-tight">
                      Cấp {row.level} · {row.rankInfo.title}
                    </p>
                    {(row.pinnedTitleLabel || row.pinnedCertBadgeLabel) && (
                      <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5">
                        {row.pinnedTitleLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold max-w-full truncate shadow-2xs ${getTierPillClass(
                              row.pinnedTitleTier
                            )}`}
                          >
                            <Trophy className="w-2.5 h-2.5 opacity-80 shrink-0" />
                            <span className="truncate">{row.pinnedTitleLabel}</span>
                          </span>
                        )}
                        {row.pinnedCertBadgeLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold max-w-full truncate shadow-2xs ${getTierPillClass(
                              row.pinnedCertBadgeTier
                            )}`}
                          >
                            <span className="shrink-0">{row.pinnedCertBadgeEmoji || '🏅'}</span>
                            <span className="truncate">{row.pinnedCertBadgeLabel}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="w-full space-y-0.5">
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

                    <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {isTet && frameMeta ? (
                        <TetNameFrameBanner
                          frame={frameMeta}
                          name={row.displayName}
                          subtext={frameMeta.shortTag}
                          level={row.level}
                          size="sm"
                        />
                      ) : (
                        <span className="text-sm font-black text-[#3B2814] truncate">
                          {row.displayName}
                        </span>
                      )}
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
                      {frameMeta && !isTet && (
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
                    {activeTab !== 'streak' && (
                      <span className="w-16 text-right font-bold text-[#7A6245] whitespace-nowrap inline-flex items-center justify-end gap-1">
                        <Flame className="w-3.5 h-3.5 text-[#F97316]" />
                        <span>{row.streak} ngày</span>
                      </span>
                    )}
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
