import { Award, CheckCircle2, Crown, Gift, Sparkles, Ticket, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  OpenedBoxOutcome,
  PendingMysteryBox,
} from '../utils/mysteryRewards';

interface MysteryBoxModalProps {
  pendingBox: PendingMysteryBox | null;
  pendingCount: number;
  onOpenBox: (boxId: string) => OpenedBoxOutcome | null;
  onEquipFrame?: (frameId: string) => void;
  onOpenRewardBag?: () => void;
  onClose: () => void;
}

export function MysteryBoxModal({
  pendingBox,
  pendingCount,
  onOpenBox,
  onEquipFrame,
  onOpenRewardBag,
  onClose,
}: MysteryBoxModalProps) {
  const [stage, setStage] = useState<'closed' | 'opening' | 'revealed'>('closed');
  const [outcome, setOutcome] = useState<OpenedBoxOutcome | null>(null);

  useEffect(() => {
    if (pendingBox && stage === 'revealed' && outcome?.milestoneTitle !== pendingBox.title) {
      setStage('closed');
      setOutcome(null);
    }
  }, [pendingBox, stage, outcome]);

  if (!pendingBox && stage !== 'revealed') return null;

  const handleClickOpen = () => {
    if (!pendingBox || stage !== 'closed') return;
    setStage('opening');
    window.setTimeout(() => {
      const result = onOpenBox(pendingBox.id);
      if (result) {
        setOutcome(result);
        setStage('revealed');
      } else {
        setStage('closed');
        onClose();
      }
    }, 680);
  };

  const handleCloseModal = () => {
    setStage('closed');
    setOutcome(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hộp quà bí ẩn"
      className="fixed inset-0 z-50 bg-[#1E1B4B]/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white border-2 border-amber-300 shadow-[0_24px_60px_-14px_rgba(30,27,75,0.45)] overflow-hidden">
        <button
          type="button"
          onClick={handleCloseModal}
          aria-label="Đóng hộp quà"
          className="absolute right-3.5 top-3.5 z-10 w-8 h-8 rounded-full bg-white/90 border border-indigo-100 text-slate-500 hover:text-[#1E1B4B] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {stage !== 'revealed' && pendingBox ? (
          <div className="p-6 sm:p-7 text-center space-y-5 bg-gradient-to-b from-[#FFFBEB] via-white to-[#F5F7FF]">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#D97706]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {pendingBox.triggerType === 'streak_5'
                    ? 'Quà chuỗi chuyên cần 5 ngày'
                    : 'Quà thăng cấp mới'}
                  {pendingCount > 1 ? ` · Còn ${pendingCount} hộp` : ''}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B]">
                {pendingBox.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {pendingBox.subtitle}
              </p>
            </div>

            <div className="py-3 flex justify-center">
              <button
                type="button"
                onClick={handleClickOpen}
                disabled={stage === 'opening'}
                aria-label="Bấm để mở hộp quà bí ẩn"
                className={`group relative w-36 h-36 rounded-3xl bg-gradient-to-br from-[#FF8A00] via-[#F59E0B] to-[#6D28D9] p-1 shadow-[0_18px_36px_-10px_rgba(245,158,11,0.65)] transition-transform duration-300 cursor-pointer ${
                  stage === 'opening'
                    ? 'scale-110 rotate-6'
                    : 'hover:scale-105 active:scale-95'
                }`}
              >
                <div className="w-full h-full rounded-[22px] bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#EDE9FE] flex flex-col items-center justify-center gap-2 border border-white/80">
                  <Gift
                    className={`w-14 h-14 text-[#FF5500] transition-transform duration-300 ${
                      stage === 'opening'
                        ? 'scale-125 -rotate-12'
                        : 'group-hover:-translate-y-1'
                    }`}
                  />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5B21B6]">
                    {stage === 'opening' ? 'Đang mở quà...' : 'Chạm để mở'}
                  </span>
                </div>
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleClickOpen}
                disabled={stage === 'opening'}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] hover:brightness-105 text-white text-sm font-extrabold shadow-sm cursor-pointer disabled:opacity-70"
              >
                {stage === 'opening' ? 'Đang bốc quà ngẫu nhiên...' : 'Mở Hộp Quà Bí Ẩn Ngay'}
              </button>
              <p className="text-[11px] text-slate-500">
                Có cơ hội nhận: Thẻ nhân đôi XP · Huy hiệu khung tên · Phiếu thưởng chuyên cần
              </p>
            </div>
          </div>
        ) : outcome ? (
          <div className="p-6 sm:p-7 text-center space-y-5 bg-gradient-to-b from-[#EDE9FE]/55 via-white to-[#FFFBEB]/60">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6D28D9]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Đã lưu vào «Túi quà của em»</span>
              </div>
              <h2 className="text-xl font-extrabold text-[#1E1B4B]">
                Chúc mừng bạn nhận được!
              </h2>
              <p className="text-xs text-slate-500">{outcome.milestoneTitle}</p>
            </div>

            <div className="rounded-2xl border-2 border-indigo-200 bg-white p-5 space-y-3 shadow-xs">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#FEF3C7] to-[#EDE9FE] border border-amber-300 flex items-center justify-center">
                {outcome.rewardType === 'double_xp_card' ? (
                  <Zap className="w-7 h-7 text-[#FF5500] fill-[#FF8A00]" />
                ) : outcome.rewardType === 'name_frame' ? (
                  <Crown className="w-7 h-7 text-[#6D28D9]" />
                ) : (
                  <Ticket className="w-7 h-7 text-[#059669]" />
                )}
              </div>
              <div className="space-y-1">
                <div className="text-base font-extrabold text-[#1E1B4B]">
                  {outcome.rewardTitle}
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {outcome.rewardDescription}
                </p>
              </div>
              {outcome.voucher && (
                <div className="inline-block px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-mono text-xs font-extrabold text-emerald-800">
                  Mã phiếu: {outcome.voucher.code}
                </div>
              )}
              {outcome.frameMeta && (
                <div
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${outcome.frameMeta.containerClass} ${outcome.frameMeta.pillTextClass}`}
                >
                  Xem trước khung tên · {outcome.frameMeta.shortTag}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {outcome.frameMeta && onEquipFrame && (
                <button
                  type="button"
                  onClick={() => {
                    onEquipFrame(outcome.frameMeta!.id);
                    handleCloseModal();
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer"
                >
                  Đeo khung tên này
                </button>
              )}
              {onOpenRewardBag && (
                <button
                  type="button"
                  onClick={() => {
                    handleCloseModal();
                    onOpenRewardBag();
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-indigo-200 bg-[#F5F7FF] text-[#4338CA] text-xs font-bold hover:bg-indigo-100 cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Mở Túi quà của em</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCloseModal}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF5500] text-white text-xs font-extrabold hover:brightness-105 cursor-pointer"
              >
                {pendingCount > 0 ? 'Tiếp tục' : 'Tuyệt vời!'}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
