import {
  CheckCircle2,
  Crown,
  Gift,
  Lock,
  Sparkles,
  Ticket,
  Zap,
} from 'lucide-react';
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  getNameFrameMeta,
  SPECIAL_NAME_FRAMES,
  type PendingMysteryBox,
  type StudentRewardState,
} from '../utils/mysteryRewards';
import {
  Christmas3DGiftBox,
  ChristmasPineGarlandCorner,
} from './Christmas3DIcons';

interface StudentRewardBagPanelProps {
  studentName: string;
  rewardState: StudentRewardState;
  onOpenPendingBox: (box: PendingMysteryBox) => void;
  onToggleDoubleXpArmed: (armed: boolean) => void;
  onEquipFrame: (frameId: string | null) => void;
}

function formatShortDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Hôm nay';
  return new Date(ts).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function StudentRewardBagPanel({
  studentName,
  rewardState,
  onOpenPendingBox,
  onToggleDoubleXpArmed,
  onEquipFrame,
}: StudentRewardBagPanelProps) {
  const { effectiveTheme, themeMeta } = useAppTheme();
  const activeFrame = getNameFrameMeta(rewardState.equippedFrameId);

  return (
    <section
      id="student-reward-bag"
      aria-label="Túi quà của em"
      className="relative overflow-hidden bg-white border border-indigo-100 christmas-card-frame rounded-3xl p-6 space-y-5 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.2)]"
    >
      {effectiveTheme === 'christmas' && (
        <>
          <ChristmasPineGarlandCorner
            side="left"
            className="absolute -top-1 -left-2 w-24 h-14 opacity-85 z-10"
          />
          <ChristmasPineGarlandCorner
            side="right"
            className="absolute -top-1 -right-2 w-24 h-14 opacity-85 z-10"
          />
        </>
      )}
      {/* Header */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-50">
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
              effectiveTheme === 'christmas'
                ? 'bg-gradient-to-br from-[#FEF2F2] to-[#FFFBEB] border-red-200'
                : 'bg-gradient-to-br from-[#FEF3C7] to-[#EDE9FE] border-amber-300'
            }`}
          >
            {effectiveTheme === 'christmas' ? (
              <Christmas3DGiftBox className="w-8 h-8" />
            ) : effectiveTheme === 'tet' ? (
              <span className="text-xl leading-none">{themeMeta.giftBoxEmoji}</span>
            ) : (
              <Gift className="w-5 h-5 text-[#FF5500]" />
            )}
          </div>
          <div className="space-y-0.5">
            <div
              className="text-[11px] font-extrabold uppercase tracking-[0.08em]"
              style={{
                color: effectiveTheme === 'christmas' ? '#DC2626' : '#D97706',
              }}
            >
              {themeMeta.giftBoxName} &amp; Vật phẩm sưu tầm
            </div>
            <h2 className="text-xl font-extrabold text-[#1E1B4B]">
              Túi quà của em
            </h2>
            <p className="text-xs text-slate-600">
              Mỗi lần thăng cấp mới hoặc đạt chuỗi 5 ngày liên tiếp sẽ nhận 1 {themeMeta.giftBoxName} ngẫu nhiên.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums text-[#4338CA]">
          <span>{rewardState.doubleXpCards} thẻ ×2 XP</span>
          <span aria-hidden="true">·</span>
          <span>
            {rewardState.unlockedFrameIds.length}/{SPECIAL_NAME_FRAMES.length} khung tên
          </span>
          <span aria-hidden="true">·</span>
          <span>{rewardState.vouchers.length} phiếu thưởng</span>
        </div>
      </div>

      {/* Pending Mystery Boxes */}
      {rewardState.pendingBoxes.length > 0 && (
        <div className="rounded-2xl border-2 border-red-300 bg-gradient-to-br from-red-50 via-[#FFFBEB] to-rose-50 p-5 space-y-3.5 shadow-[0_8px_28px_rgba(220,38,38,0.16)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#B91C1C]">
              <Sparkles className="w-4.5 h-4.5 text-[#DC2626] animate-pulse" />
              <span>{themeMeta.giftBoxReadyText}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white font-mono text-xs font-extrabold tabular-nums">
              {rewardState.pendingBoxes.length} hộp chờ
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rewardState.pendingBoxes.map((box) => (
              <div
                key={box.id}
                className="bg-gradient-to-br from-red-500 to-rose-700 text-white border-t-4 border-t-white/90 rounded-xl shadow-md p-3.5 flex items-center justify-between gap-3 transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-white/95 border border-white flex items-center justify-center shrink-0 shadow-xs text-lg">
                    {effectiveTheme === 'christmas' ? (
                      <Christmas3DGiftBox className="w-8 h-8" />
                    ) : (
                      themeMeta.giftBoxEmoji
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">
                      {box.title}
                    </div>
                    <div className="text-[11px] text-rose-100 truncate font-semibold">
                      {box.subtitle}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPendingBox(box)}
                  className="px-4 py-2 rounded-xl bg-amber-300 hover:bg-amber-200 text-amber-950 text-xs font-extrabold shadow-sm cursor-pointer whitespace-nowrap shrink-0 transition-transform active:scale-95"
                >
                  Mở ngay ✨
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3-Part Inventory Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Double XP Cards */}
        <div
          className={`p-4 border-t-4 border-t-white/90 rounded-xl shadow-md flex flex-col justify-between gap-3 text-white ${
            rewardState.doubleXpCards > 0
              ? 'bg-gradient-to-br from-red-500 to-rose-700'
              : 'bg-gradient-to-br from-stone-400 to-stone-600'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold text-white">
                <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                <span>Thẻ nhân đôi XP bài kế tiếp</span>
              </div>
              <span className="font-mono text-sm font-extrabold text-amber-200 bg-black/20 px-2 py-0.5 rounded-md tabular-nums">
                ×{rewardState.doubleXpCards}
              </span>
            </div>
            <p className="text-xs text-white/90 leading-relaxed">
              Nhân đôi toàn bộ XP của lượt nộp bài tiếp theo khi đạt từ <strong>5,0 điểm</strong> trở lên.
            </p>
          </div>

          {rewardState.doubleXpCards > 0 ? (
            <button
              type="button"
              onClick={() => onToggleDoubleXpArmed(!rewardState.doubleXpArmed)}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                rewardState.doubleXpArmed
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-xs'
                  : 'bg-white text-rose-700 hover:bg-rose-50'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {rewardState.doubleXpArmed
                  ? 'Đang bật ×2 XP cho bài kế tiếp (Bấm tắt)'
                  : 'Kích hoạt cho bài kế tiếp'}
              </span>
            </button>
          ) : (
            <div className="text-[11px] font-bold text-white/95 bg-black/20 border border-white/25 rounded-xl px-3 py-2 text-center inline-flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Chưa có thẻ — Thăng cấp hoặc Streak 5 ngày</span>
            </div>
          )}
        </div>

        {/* 2. Special Name Frames */}
        <div className="lg:col-span-2 rounded-2xl border border-indigo-100 bg-[#F9FAFF] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#5B21B6]">
              <Crown className="w-4 h-4 text-[#6D28D9]" />
              <span>Huy hiệu khung tên đặc biệt</span>
            </div>
            {activeFrame && (
              <div
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${activeFrame.containerClass} ${activeFrame.pillTextClass}`}
              >
                Đang đeo: {studentName || 'Học sinh'} ({activeFrame.shortTag})
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SPECIAL_NAME_FRAMES.map((frame) => {
              const owned = rewardState.unlockedFrameIds.includes(frame.id);
              const equipped = rewardState.equippedFrameId === frame.id;
              return (
                <div
                  key={frame.id}
                  className={`p-3 border-t-4 border-t-white/90 rounded-xl shadow-md transition-all flex items-center justify-between gap-2.5 ${
                    owned
                      ? frame.containerClass
                      : 'bg-gradient-to-br from-stone-400 to-stone-600 text-white'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div
                      className={`text-xs font-extrabold truncate ${
                        owned ? 'text-[#1E1B4B]' : 'text-white'
                      }`}
                    >
                      {frame.name}
                    </div>
                    <div
                      className={`text-[11px] leading-snug line-clamp-2 ${
                        owned ? 'opacity-85' : 'text-stone-100'
                      }`}
                    >
                      {frame.subtitle}
                    </div>
                  </div>
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipFrame(equipped ? null : frame.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer ${
                        equipped
                          ? 'bg-[#1E1B4B] text-white'
                          : 'bg-white border border-indigo-200 text-[#4338CA] hover:bg-indigo-50'
                      }`}
                    >
                      {equipped ? 'Đang đeo' : 'Đeo khung'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/20 border border-white/25 text-[11px] font-bold text-white shrink-0">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Chưa mở</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Teacher Diligence Vouchers */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#047857]">
          <Ticket className="w-4 h-4 text-[#059669]" />
          <span>Phiếu thưởng chuyên cần từ Giáo viên ({rewardState.vouchers.length})</span>
        </div>

        {rewardState.vouchers.length === 0 ? (
          <div className="bg-gradient-to-br from-stone-400 to-stone-600 text-white border-t-4 border-t-white/90 rounded-xl shadow-md px-4 py-4 text-xs flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-white shrink-0" />
            <span>
              Chưa có phiếu thưởng nào. Hãy duy trì chuỗi ngày ôn tập 5 ngày liên tiếp hoặc thăng cấp để mở {themeMeta.giftBoxName} nhé.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rewardState.vouchers.map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-emerald-200 border-t-4 border-t-white/90 bg-gradient-to-br from-emerald-50/90 via-white to-[#FFFBEB]/70 p-4 space-y-2 shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded">
                    {v.code}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {formatShortDate(v.issuedAtIso)}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-[#1E1B4B]">{v.title}</div>
                <div className="text-[11px] font-semibold text-[#5B21B6]">{v.reason}</div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{v.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
