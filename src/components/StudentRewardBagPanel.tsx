import {
  CheckCircle2,
  Crown,
  Gift,
  Lock,
  Sparkles,
  Ticket,
  Zap,
} from 'lucide-react';
import {
  getNameFrameMeta,
  SPECIAL_NAME_FRAMES,
  type PendingMysteryBox,
  type StudentRewardState,
} from '../utils/mysteryRewards';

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
  const activeFrame = getNameFrameMeta(rewardState.equippedFrameId);

  return (
    <section
      id="student-reward-bag"
      aria-label="Túi quà của em"
      className="bg-white border border-indigo-100 rounded-3xl p-6 space-y-5 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.2)]"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-50">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FEF3C7] to-[#EDE9FE] border border-amber-300 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5 text-[#FF5500]" />
          </div>
          <div className="space-y-0.5">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#D97706]">
              Hộp quà bí ẩn &amp; Vật phẩm sưu tầm
            </div>
            <h2 className="text-xl font-extrabold text-[#1E1B4B]">
              Túi quà của em
            </h2>
            <p className="text-xs text-slate-600">
              Mỗi lần thăng cấp mới hoặc đạt chuỗi 5 ngày liên tiếp sẽ nhận 1 Hộp quà bí ẩn ngẫu nhiên.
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
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-[#FFFBEB] via-[#FEF08A] to-[#FDE047] p-5 space-y-3.5 shadow-[0_8px_30px_rgba(245,158,11,0.35)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#92400E]">
              <Sparkles className="w-4.5 h-4.5 text-[#D97706] animate-pulse" />
              <span>Hộp quà bí ẩn (Sẵn sàng mở! 🎁)</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white font-mono text-xs font-extrabold tabular-nums">
              {rewardState.pendingBoxes.length} hộp chờ
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rewardState.pendingBoxes.map((box) => (
              <div
                key={box.id}
                className="rounded-2xl bg-white/95 border-2 border-amber-300 p-3.5 flex items-center justify-between gap-3 shadow-xs hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                    🎁
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#1E1B4B] truncate">
                      {box.title}
                    </div>
                    <div className="text-[11px] text-[#78350F] truncate font-semibold">
                      {box.subtitle}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPendingBox(box)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-xs font-extrabold shadow-sm cursor-pointer whitespace-nowrap shrink-0 transition-transform active:scale-95"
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
        <div className="rounded-2xl border border-amber-200 bg-[#FFFDF7] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#B45309]">
                <Zap className="w-4 h-4 text-[#FF5500] fill-[#FF8A00]" />
                <span>Thẻ nhân đôi XP bài kế tiếp</span>
              </div>
              <span className="font-mono text-sm font-extrabold text-[#FF5500] tabular-nums">
                ×{rewardState.doubleXpCards}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Nhân đôi toàn bộ XP của lượt nộp bài tiếp theo khi đạt từ <strong>5,0 điểm</strong> trở lên.
            </p>
          </div>

          {rewardState.doubleXpCards > 0 ? (
            <button
              type="button"
              onClick={() => onToggleDoubleXpArmed(!rewardState.doubleXpArmed)}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                rewardState.doubleXpArmed
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-white border border-amber-300 text-[#B45309] hover:bg-amber-50'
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
            <div className="text-[11px] font-semibold text-slate-500 bg-white border border-slate-200 rounded-xl px-3 py-2 text-center">
              Chưa có thẻ — Thăng cấp hoặc đạt Streak 5 ngày để nhận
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
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2.5 ${
                    owned ? frame.containerClass : 'bg-white/75 border-slate-200 text-slate-500'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div
                      className={`text-xs font-extrabold truncate ${
                        owned ? 'text-[#1E1B4B]' : 'text-slate-600'
                      }`}
                    >
                      {frame.name}
                    </div>
                    <div className="text-[11px] leading-snug opacity-85 line-clamp-2">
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
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 shrink-0">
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
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-4 text-xs text-slate-600">
            Chưa có phiếu thưởng nào. Hãy duy trì chuỗi ngày ôn tập 5 ngày liên tiếp hoặc thăng cấp để mở Hộp quà bí ẩn nhé.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rewardState.vouchers.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-[#FFFBEB]/60 p-4 space-y-2"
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
