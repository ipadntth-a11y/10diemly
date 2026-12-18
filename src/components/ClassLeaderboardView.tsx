import {
  Award,
  BookOpen,
  Crown,
  Flame,
  Medal,
  RefreshCw,
  Sparkles,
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
      ringClass: 'ring-3 ring-[#F59E0B] ring-offset-2 ring-offset-amber-50',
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
      const entryTotalXp = isSelf
        ? currentTotalXp
        : Math.max(entry.totalXpSnapshot ?? 0, entry.totalBonusXp ?? 0);
      const entryWeeklyXp = isSelf
        ? currentWeeklyXp
        : sameWeek
          ? Math.max(entry.weeklyXpSnapshot ?? 0, entry.weeklyBonusXp ?? 0)
          : 0;
      const entryStreak = isSelf
        ? currentStreak
        : Math.max(entry.streakSnapshot ?? 0, computeStreakFromActiveDates(entry.activeDates));

      const rosterGrade = normalizeGradeKey(activeClassRoster.className);
      const rankFromXp = getRankForXp(entryTotalXp, rosterGrade).currentRank;
      const resolvedLevel = isSelf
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#FFFDF7] via-white to-[#EEF2FF] border-2 border-amber-200/80 p-5 sm:p-6 shadow-[0_14px_30px_-14px_rgba(79,70,229,0.2)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#B45309]">
              <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Thi đua cùng lớp · Tuần {currentWeek.label}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B]">
              Bảng thi đua Lớp {activeClassRoster.className}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Chỉ hiển thị XP, Cấp độ, Danh hiệu và Chuỗi chuyên cần — bảo mật tuyệt đối điểm kiểm tra cá nhân.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-indigo-200 text-xs font-bold text-[#4338CA] tabular-nums">
              <Users className="w-3.5 h-3.5" />
              <span>{rows.length} thành viên</span>
            </span>
            {onRefresh && (
              <button
                type="button"
                disabled={loading}
                onClick={onRefresh}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-indigo-200 text-xs font-bold text-[#4338CA] hover:bg-indigo-50 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Cập nhật</span>
              </button>
            )}
          </div>
        </div>

        {/* 3 Filter Tabs */}
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1"
          role="tablist"
          aria-label="Bộ lọc bảng xếp hạng lớp"
        >
          {(
            [
              {
                id: 'weekly_xp' as const,
                label: 'Top XP Tuần',
                sub: 'Bứt phá tuần này',
                icon: Zap,
              },
              {
                id: 'total_xp' as const,
                label: 'Top Cấp độ / Tổng XP',
                sub: 'Tích lũy toàn hành trình',
                icon: Crown,
              },
              {
                id: 'streak' as const,
                label: 'Top Chuyên cần (Streak)',
                sub: 'Kiên trì mỗi ngày',
                icon: Flame,
              },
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
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] border-transparent text-white shadow-sm'
                    : 'bg-white border-indigo-100 text-[#1E1B4B] hover:border-indigo-300 hover:bg-[#F5F7FF]'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-white/20 text-amber-200' : 'bg-indigo-50 text-[#6D28D9]'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold truncate">{tab.label}</div>
                  <div
                    className={`text-[11px] truncate ${
                      active ? 'text-indigo-100' : 'text-slate-500'
                    }`}
                  >
                    {tab.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pinned Self-Rank Card */}
      {selfRow && (
        <section
          aria-label="Thứ hạng hiện tại của em"
          className="rounded-3xl bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7]/75 to-[#E0E7FF]/80 border-2 border-[#F59E0B] p-4 sm:p-5 shadow-[0_12px_26px_-12px_rgba(245,158,11,0.45)]"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF8A00] to-[#FF5500] text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-xs tabular-nums">
                #{selfRankIndex + 1}
              </div>

              {(() => {
                const frameMeta = getNameFrameMeta(selfRow.equippedFrameId);
                const levelBorder = getLevelAvatarBorder(selfRow.level);
                return (
                  <div
                    className={`w-11 h-11 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] text-white font-extrabold text-xs flex items-center justify-center shrink-0 ${
                      frameMeta ? frameMeta.avatarRingClass : levelBorder.ringClass
                    }`}
                  >
                    {selfRow.initials}
                  </div>
                );
              })()}

              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                    Vị trí của em
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/90 border border-amber-300 text-[11px] font-bold text-[#1E1B4B] tabular-nums">
                    Hạng {selfRankIndex + 1}/{rows.length}
                  </span>
                </div>
                <div className="text-base sm:text-lg font-extrabold text-[#1E1B4B] truncate">
                  {selfRow.displayName}{' '}
                  <span className="text-xs font-bold text-[#5B21B6]">
                    · Cấp {selfRow.level} ({selfRow.rankInfo.title})
                  </span>
                </div>
                {(selfRow.pinnedTitleLabel || selfRow.pinnedCertBadgeLabel) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {selfRow.pinnedTitleLabel && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold whitespace-nowrap ${getTierPillClass(
                          selfRow.pinnedTitleTier
                        )}`}
                      >
                        🎓 {selfRow.pinnedTitleLabel}
                      </span>
                    )}
                    {selfRow.pinnedCertBadgeLabel && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold whitespace-nowrap ${getTierPillClass(
                          selfRow.pinnedCertBadgeTier
                        )}`}
                      >
                        <span>{selfRow.pinnedCertBadgeEmoji || '🏅'}</span>
                        <span>{selfRow.pinnedCertBadgeLabel}</span>
                      </span>
                    )}
                  </div>
                )}
                <p className="text-xs font-semibold text-[#92400E] leading-relaxed">
                  {selfEncourageText}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="px-3.5 py-2 rounded-2xl bg-white/90 border border-amber-200 text-xs tabular-nums">
                <div className="text-[10px] font-bold uppercase text-slate-500">XP Tuần</div>
                <div className="text-base font-extrabold text-[#FF5500]">
                  {selfRow.weeklyXp.toLocaleString('vi-VN')} XP
                </div>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-white/90 border border-indigo-200 text-xs tabular-nums">
                <div className="text-[10px] font-bold uppercase text-slate-500">Tổng XP</div>
                <div className="text-base font-extrabold text-[#5B21B6]">
                  {selfRow.totalXp.toLocaleString('vi-VN')} XP
                </div>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-white/90 border border-orange-200 text-xs tabular-nums">
                <div className="text-[10px] font-bold uppercase text-slate-500">Streak</div>
                <div className="text-base font-extrabold text-[#EA580C]">
                  {selfRow.streak} ngày
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((row, idx) => {
            const rankNum = idx + 1;
            const frameMeta = getNameFrameMeta(row.equippedFrameId);
            const levelBorder = getLevelAvatarBorder(row.level);
            const podiumTheme =
              rankNum === 1
                ? 'from-[#FFFBEB] via-[#FEF3C7]/85 to-white border-amber-400 shadow-[0_12px_26px_-14px_rgba(217,119,6,0.45)]'
                : rankNum === 2
                  ? 'from-slate-50 via-white to-indigo-50/50 border-slate-300'
                  : 'from-orange-50/75 via-white to-amber-50/40 border-orange-300';
            const medalBadge =
              rankNum === 1
                ? 'bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white'
                : rankNum === 2
                  ? 'bg-gradient-to-br from-slate-400 to-slate-600 text-white'
                  : 'bg-gradient-to-br from-orange-400 to-amber-700 text-white';

            return (
              <div
                key={row.key}
                className={`rounded-3xl bg-gradient-to-br ${podiumTheme} border-2 p-5 space-y-3 transition-transform ${
                  row.isSelf ? 'ring-2 ring-[#7C3AED]/50' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${medalBadge}`}
                  >
                    {rankNum === 1 ? (
                      <Crown className="w-3.5 h-3.5" />
                    ) : (
                      <Medal className="w-3.5 h-3.5" />
                    )}
                    <span>Hạng #{rankNum}</span>
                  </span>
                  {row.isSelf && (
                    <span className="px-2 py-0.5 rounded-md bg-[#7C3AED] text-white text-[10px] font-extrabold uppercase">
                      Em
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div
                    title={frameMeta ? frameMeta.name : levelBorder.label}
                    className={`w-12 h-12 rounded-full bg-gradient-to-br from-[#FF8A00] to-[#6D28D9] text-white font-extrabold text-sm flex items-center justify-center shrink-0 ${
                      frameMeta ? frameMeta.avatarRingClass : levelBorder.ringClass
                    }`}
                  >
                    {row.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-extrabold text-[#1E1B4B] truncate">
                      {row.displayName}
                    </div>
                    <div className="text-xs font-bold text-[#5B21B6] truncate">
                      Cấp {row.level} · {row.rankInfo.title}
                    </div>
                    {(row.pinnedTitleLabel || row.pinnedCertBadgeLabel) && (
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {row.pinnedTitleLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-extrabold whitespace-nowrap ${getTierPillClass(
                              row.pinnedTitleTier
                            )}`}
                          >
                            🎓 {row.pinnedTitleLabel}
                          </span>
                        )}
                        {row.pinnedCertBadgeLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-extrabold whitespace-nowrap ${getTierPillClass(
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
                </div>

                <div className="pt-2 border-t border-black/5 flex items-center justify-between text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1 font-bold text-[#EA580C]">
                    <Flame className="w-3.5 h-3.5" />
                    <span>{row.streak} ngày</span>
                  </span>
                  {renderMetricBadge(row)}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Full Class Ranking List */}
      <section className="bg-white border border-indigo-100 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.16)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-indigo-50">
          <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#1E1B4B]">
            <Award className="w-4 h-4 text-[#FF7A00]" />
            <span>Bảng xếp hạng toàn Lớp {activeClassRoster.className}</span>
          </div>
          <span className="text-xs text-slate-500">
            Viền Avatar mở khóa theo cấp (Cấp 2+ Đồng · 5+ Bạc · 8+ Vàng · 10+ Ánh kim)
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Lớp chưa có danh sách học sinh để xếp hạng.
          </div>
        ) : (
          <div className="space-y-2.5">
            {rows.map((row, idx) => {
              const rankNum = idx + 1;
              const frameMeta = getNameFrameMeta(row.equippedFrameId);
              const levelBorder = getLevelAvatarBorder(row.level);

              return (
                <div
                  key={row.key}
                  className={`rounded-2xl p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                    row.isSelf
                      ? 'bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#FFFBEB] border-2 border-[#7C3AED]'
                      : frameMeta
                        ? frameMeta.containerClass
                        : 'bg-[#F8FAFC] border border-slate-200/80 hover:border-indigo-200'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums ${
                        rankNum === 1
                          ? 'bg-amber-400 text-amber-950'
                          : rankNum === 2
                            ? 'bg-slate-300 text-slate-900'
                            : rankNum === 3
                              ? 'bg-orange-300 text-orange-950'
                              : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      #{rankNum}
                    </div>

                    <div
                      title={frameMeta ? frameMeta.name : levelBorder.label}
                      className={`w-10 h-10 rounded-full bg-gradient-to-br from-[#FF8A00] to-[#4F46E5] text-white font-extrabold text-xs flex items-center justify-center shrink-0 ${
                        frameMeta ? frameMeta.avatarRingClass : levelBorder.ringClass
                      }`}
                    >
                      {row.initials}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-extrabold text-[#1E1B4B] truncate">
                          {row.displayName}
                        </span>
                        {row.isSelf && (
                          <span className="px-1.5 py-0.5 rounded bg-[#7C3AED] text-white text-[10px] font-bold">
                            Em
                          </span>
                        )}
                        {row.pinnedTitleLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-extrabold whitespace-nowrap ${getTierPillClass(
                              row.pinnedTitleTier
                            )}`}
                          >
                            🎓 {row.pinnedTitleLabel}
                          </span>
                        )}
                        {row.pinnedCertBadgeLabel && (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-extrabold whitespace-nowrap ${getTierPillClass(
                              row.pinnedCertBadgeTier
                            )}`}
                          >
                            <span>{row.pinnedCertBadgeEmoji || '🏅'}</span>
                            <span>{row.pinnedCertBadgeLabel}</span>
                          </span>
                        )}
                        {frameMeta && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/80 border border-black/10 ${frameMeta.pillTextClass}`}
                          >
                            {frameMeta.shortTag}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold ${row.rankInfo.badgeBgClass} ${row.rankInfo.badgeBorderClass} ${row.rankInfo.badgeTextClass}`}
                        >
                          Cấp {row.level} · {row.rankInfo.title}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#EA580C] tabular-nums">
                          <Flame className="w-3 h-3" />
                          <span>Streak {row.streak} ngày</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">{renderMetricBadge(row)}</div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
