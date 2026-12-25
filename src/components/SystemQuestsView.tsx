import {
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Flame,
  FlaskConical,
  Gift,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import type { StudentRewardState } from '../utils/mysteryRewards';
import {
  evaluateSystemQuests,
  getQuestResetCountdownLabel,
  QUEST_ACTION_LABELS,
  type QuestActionKey,
  type QuestTab,
  type QuestTargetRoute,
} from '../utils/systemQuests';

interface SystemQuestsViewProps {
  studentName?: string;
  rewardState: StudentRewardState;
  currentStreak: number;
  todayCompleted: boolean;
  onClaimQuest: (questId: string) => void;
  onNavigateTarget: (target: QuestTargetRoute) => void;
}

const TAB_CONFIG: Array<{
  id: QuestTab;
  label: string;
  shortDesc: string;
  icon: typeof Clock;
}> = [
  {
    id: 'daily',
    label: 'Hằng ngày',
    shortDesc: 'Reset 0h giờ Việt Nam',
    icon: Clock,
  },
  {
    id: 'weekly',
    label: 'Hằng tuần',
    shortDesc: 'Reset Thứ 2 (giờ VN)',
    icon: Target,
  },
  {
    id: 'milestone',
    label: 'Cột mốc',
    shortDesc: 'Tích lũy trọn đời',
    icon: Trophy,
  },
];

function getActionMeta(actionKey: QuestActionKey): {
  icon: typeof BookOpen;
  iconBgClass: string;
  iconColorClass: string;
  barClass: string;
} {
  switch (actionKey) {
    case 'complete_quiz_or_practice':
      return {
        icon: BookOpen,
        iconBgClass: 'bg-indigo-50 border-indigo-200',
        iconColorClass: 'text-[#4F46E5]',
        barClass: 'from-[#4F46E5] to-[#7C3AED]',
      };
    case 'complete_3d_lab':
      return {
        icon: FlaskConical,
        iconBgClass: 'bg-cyan-50 border-cyan-200',
        iconColorClass: 'text-[#0284C7]',
        barClass: 'from-[#0284C7] to-[#0D9488]',
      };
    case 'submit_handwritten_homework':
      return {
        icon: Camera,
        iconBgClass: 'bg-amber-50 border-amber-200',
        iconColorClass: 'text-[#D97706]',
        barClass: 'from-[#F59E0B] to-[#EA580C]',
      };
    case 'reach_streak':
      return {
        icon: Flame,
        iconBgClass: 'bg-rose-50 border-rose-200',
        iconColorClass: 'text-[#E11D48]',
        barClass: 'from-[#F97316] to-[#E11D48]',
      };
  }
}

export function SystemQuestsView({
  studentName,
  rewardState,
  currentStreak,
  todayCompleted,
  onClaimQuest,
  onNavigateTarget,
}: SystemQuestsViewProps) {
  const { effectiveTheme } = useAppTheme();
  const isTet = effectiveTheme === 'tet';

  const [activeTab, setActiveTab] = useState<QuestTab>('daily');
  const [nowTick, setNowTick] = useState(() => new Date());
  const [recentClaimMsg, setRecentClaimMsg] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowTick(new Date());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const allQuestViews = useMemo(
    () =>
      evaluateSystemQuests({
        questState: rewardState.quests,
        currentStreak,
        todayCompleted,
        now: nowTick,
      }),
    [rewardState.quests, currentStreak, todayCompleted, nowTick]
  );

  const tabStats = useMemo(() => {
    const map: Record<QuestTab, { total: number; claimed: number; claimable: number }> = {
      daily: { total: 0, claimed: 0, claimable: 0 },
      weekly: { total: 0, claimed: 0, claimable: 0 },
      milestone: { total: 0, claimed: 0, claimable: 0 },
    };
    for (const item of allQuestViews) {
      const bucket = map[item.quest.tab];
      bucket.total += 1;
      if (item.isClaimed) bucket.claimed += 1;
      if (item.canClaim) bucket.claimable += 1;
    }
    return map;
  }, [allQuestViews]);

  const totalClaimable =
    tabStats.daily.claimable + tabStats.weekly.claimable + tabStats.milestone.claimable;

  const visibleQuests = useMemo(
    () => allQuestViews.filter((item) => item.quest.tab === activeTab),
    [allQuestViews, activeTab]
  );

  const resetLabel = useMemo(
    () => getQuestResetCountdownLabel(activeTab, nowTick),
    [activeTab, nowTick]
  );

  const claimedXpTotal = Math.max(
    0,
    Math.round(rewardState.quests?.claimedQuestXpTotal || 0)
  );

  const handleClaim = (questId: string, title: string, xpReward: number) => {
    onClaimQuest(questId);
    setRecentClaimMsg(`Đã nhận +${xpReward} XP từ nhiệm vụ «${title}» và cập nhật chuỗi Streak!`);
    window.setTimeout(() => {
      setRecentClaimMsg((prev) =>
        prev && prev.includes(title) ? null : prev
      );
    }, 5000);
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <section
        className={`rounded-3xl border p-5 sm:p-7 shadow-[0_12px_32px_-16px_rgba(79,70,229,0.2)] ${
          isTet
            ? 'bg-gradient-to-br from-[#FFF8E7] via-[#FFEEC8] to-[#FFDFA0] border-[#E0A942]/60'
            : 'bg-gradient-to-br from-[#E0F2FE] via-[#EEF2FF] to-[#F3E8FF] border-indigo-200/80'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
              <Gift className="w-4 h-4 text-[#EA580C]" />
              <span>Nhiệm vụ hệ thống</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] leading-tight">
              Hoàn thành mục tiêu, nhận thưởng XP &amp; giữ vững Streak
            </h1>
            <p className="text-xs sm:text-sm text-[#4338CA] leading-relaxed">
              {studentName ? `Chào ${studentName}! ` : ''}
              Mỗi nhiệm vụ tự động ghi nhận tiến độ khi em làm bài luyện tập, kiểm tra, thí nghiệm 3D hoặc nộp bài viết tay. Đủ điều kiện sẽ mở nút <strong>«Nhận thưởng»</strong> ngay.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="rounded-2xl bg-white/90 border border-indigo-100 px-3.5 py-3 text-center min-w-[92px]">
              <div className="text-[11px] font-bold text-slate-500">Có thể nhận</div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#EA580C] tabular-nums mt-0.5">
                {totalClaimable}
              </div>
            </div>
            <div className="rounded-2xl bg-white/90 border border-indigo-100 px-3.5 py-3 text-center min-w-[92px]">
              <div className="text-[11px] font-bold text-slate-500">Streak hiện tại</div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#E11D48] tabular-nums mt-0.5 flex items-center justify-center gap-1">
                <Flame className="w-4 h-4 fill-[#F97316] text-[#EA580C]" />
                <span>{currentStreak}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-white/90 border border-indigo-100 px-3.5 py-3 text-center min-w-[92px]">
              <div className="text-[11px] font-bold text-slate-500">XP đã nhận</div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#4F46E5] tabular-nums mt-0.5">
                {claimedXpTotal.toLocaleString('vi-VN')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {recentClaimMsg && (
        <div
          role="status"
          className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-emerald-900 shadow-2xs"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{recentClaimMsg}</span>
        </div>
      )}

      {/* 3-Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Phân loại nhiệm vụ"
          className="grid grid-cols-3 gap-2 sm:inline-flex sm:flex-wrap"
        >
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const stats = tabStats[tab.id];
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3 sm:px-4 py-2.5 rounded-2xl border text-left sm:text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  active
                    ? isTet
                      ? 'bg-gradient-to-r from-[#C8281C] to-[#9E1C14] border-[#F2C96B] text-[#FFF8E7] shadow-sm'
                      : 'bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] border-[#4F46E5] text-white shadow-sm'
                    : 'bg-white border-indigo-100 text-[#334155] hover:border-indigo-300 hover:bg-[#F8FAFF]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-amber-200' : 'text-[#4F46E5]'
                  }`}
                />
                <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                  {tab.label}
                </span>
                {stats.claimable > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                      active
                        ? 'bg-amber-300 text-[#1E1B4B]'
                        : 'bg-[#EA580C] text-white'
                    }`}
                  >
                    {stats.claimable}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] bg-white border border-indigo-100 rounded-xl px-3 py-2 self-start sm:self-auto">
          <Clock className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
          <span>{resetLabel}</span>
        </div>
      </div>

      {/* Quest Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleQuests.map((item) => {
          const { quest, current, target, percent, isClaimed, canClaim } = item;
          const meta = getActionMeta(quest.actionKey);
          const ActionIcon = meta.icon;

          return (
            <article
              key={quest.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                canClaim
                  ? 'bg-gradient-to-br from-[#FFFBEB] via-white to-[#ECFDF5] border-emerald-300 shadow-[0_10px_24px_-12px_rgba(16,185,129,0.35)] ring-1 ring-emerald-200/70'
                  : isClaimed
                    ? 'bg-slate-50/90 border-slate-200'
                    : 'bg-white border-indigo-100 hover:border-indigo-300 shadow-[0_6px_18px_-12px_rgba(79,70,229,0.2)]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${meta.iconBgClass}`}
                    >
                      <ActionIcon className={`w-5 h-5 ${meta.iconColorClass}`} />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[11px] font-bold text-[#6D28D9]">
                        {QUEST_ACTION_LABELS[quest.actionKey]}
                      </div>
                      <h2 className="text-sm sm:text-base font-extrabold text-[#1E1B4B] leading-snug">
                        {quest.title}
                      </h2>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-extrabold tabular-nums shrink-0 whitespace-nowrap ${
                      isClaimed
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-amber-50 border-amber-200 text-[#B45309]'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5 shrink-0" />
                    <span>+{quest.xpReward} XP</span>
                  </span>
                </div>

                <p className="text-xs text-[#475569] leading-relaxed">
                  {quest.description}
                </p>

                {/* Progress Bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                    <span className={canClaim ? 'text-emerald-700' : 'text-[#334155]'}>
                      Tiến độ: {current}/{target} {quest.unitLabel}
                    </span>
                    <span
                      className={
                        isClaimed
                          ? 'text-emerald-700'
                          : canClaim
                            ? 'text-[#EA580C]'
                            : 'text-[#4F46E5]'
                      }
                    >
                      {percent}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-indigo-100/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 bg-gradient-to-r ${
                        isClaimed || canClaim
                          ? 'from-emerald-500 to-teal-500'
                          : meta.barClass
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-indigo-50">
                <span className="text-[11px] font-semibold text-slate-500">
                  {isClaimed
                    ? 'Đã nhận XP và cộng vào Streak'
                    : canClaim
                      ? 'Đã hoàn thành! Sẵn sàng nhận thưởng'
                      : quest.targetRoute === 'lab'
                        ? 'Đi tới Phòng thí nghiệm 3D'
                        : quest.targetRoute === 'exam'
                          ? 'Đi tới Phòng thi / Tự luận'
                          : 'Đi tới Phòng luyện tập'}
                </span>

                {canClaim ? (
                  <button
                    type="button"
                    onClick={() => handleClaim(quest.id, quest.title, quest.xpReward)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-xs font-extrabold shadow-[0_6px_16px_rgba(255,107,0,0.3)] cursor-pointer transition-all whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-100" />
                    <span>Nhận thưởng</span>
                  </button>
                ) : isClaimed ? (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đã nhận</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateTarget(quest.targetRoute)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-indigo-200 text-[#4338CA] text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{quest.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Summary Footer Note */}
      <div className="rounded-2xl border border-indigo-100 bg-white/90 p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
        <span>
          <strong>Lưu ý:</strong> Phần thưởng nhiệm vụ luôn cộng qua hàm chuẩn{' '}
          <code className="px-1.5 py-0.5 rounded bg-indigo-50 text-[#4338CA] font-mono text-[11px]">
            awardXPAndUpdateStreak
          </code>{' '}
          để bảo toàn chuỗi ngày (Streak) theo múi giờ Việt Nam (Asia/Ho_Chi_Minh).
        </span>
        <span className="font-bold text-[#4F46E5] tabular-nums">
          Hoàn thành {tabStats[activeTab].claimed}/{tabStats[activeTab].total} nhiệm vụ tab{' '}
          {TAB_CONFIG.find((t) => t.id === activeTab)?.label}
        </span>
      </div>
    </div>
  );
}
