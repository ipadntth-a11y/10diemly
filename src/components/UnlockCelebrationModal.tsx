import { Pin, Sparkles, X } from 'lucide-react';
import { useAppTheme } from '../contexts/AppThemeContext';
import type { EvolutionTier } from '../utils/studentGamification';
import {
  ChristmasBadgeArtwork,
  getCertificateBadgeArtworkId,
  getKnowledgeTitleArtworkId,
} from './ChristmasBadgeArtwork';
import {
  getTetCertificateBadgeArt,
  getTetKnowledgeBadgeArt,
  TetBadgeMedallion,
} from './TetBadgeArtwork';

export interface UnlockCelebrationItem {
  key: string;
  kind: 'title' | 'certificate';
  id: string;
  title: string;
  subtitle: string;
  description: string;
  emoji: string;
  tier: Exclude<EvolutionTier, 'locked'>;
  isSupreme?: boolean;
}

interface UnlockCelebrationModalProps {
  item: UnlockCelebrationItem | null;
  isPinned: boolean;
  onPin: () => void;
  onClose: () => void;
}

function getTierShowcase(tier: Exclude<EvolutionTier, 'locked'>, isSupreme?: boolean) {
  if (isSupreme) {
    return {
      label: 'ĐỈNH CAO TỐI THƯỢNG · VÀNG 100%',
      headerGradient: 'from-amber-400 via-yellow-400 to-orange-500',
      pillClass: 'bg-amber-950/20 text-amber-950 border-amber-900/20',
      textDark: true,
    };
  }
  if (tier === 'gold') {
    return {
      label: 'BẬC VÀNG · 100%',
      headerGradient: 'from-yellow-300 via-amber-400 to-orange-400',
      pillClass: 'bg-amber-950/15 text-amber-950 border-amber-900/20',
      textDark: true,
    };
  }
  if (tier === 'silver') {
    return {
      label: 'BẬC BẠC · 80%',
      headerGradient: 'from-sky-400 via-indigo-500 to-purple-600',
      pillClass: 'bg-white/20 text-white border-white/30',
      textDark: false,
    };
  }
  return {
    label: 'BẬC ĐỒNG · 60%',
    headerGradient: 'from-amber-500 via-orange-500 to-rose-600',
    pillClass: 'bg-white/20 text-white border-white/30',
    textDark: false,
  };
}

export function UnlockCelebrationModal({
  item,
  isPinned,
  onPin,
  onClose,
}: UnlockCelebrationModalProps) {
  const { effectiveTheme } = useAppTheme();
  if (!item) return null;
  const showcase = getTierShowcase(item.tier, item.isSupreme);
  const artworkId =
    item.kind === 'title'
      ? getKnowledgeTitleArtworkId(item.id)
      : getCertificateBadgeArtworkId(item.id);
  const tetArt =
    item.kind === 'title'
      ? getTetKnowledgeBadgeArt(item.id)
      : getTetCertificateBadgeArt(item.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-celebration-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white border-2 border-amber-300 shadow-[0_24px_60px_-15px_rgba(220,38,38,0.35)]">
        <div
          className={`relative px-6 pt-7 pb-6 text-center bg-gradient-to-br ${showcase.headerGradient} border-b-4 border-white/80`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo mở khóa"
            className={`absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
              showcase.textDark
                ? 'bg-black/10 hover:bg-black/20 text-amber-950'
                : 'bg-white/20 hover:bg-white/30 text-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-extrabold uppercase tracking-wider mb-3 ${showcase.pillClass}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {item.kind === 'title' ? 'Mở khóa Danh hiệu mới' : 'Chứng nhận Huy hiệu mới'}
            </span>
          </div>

          {effectiveTheme === 'tet' ? (
            <div className="mx-auto mb-3 flex justify-center">
              <TetBadgeMedallion
                src={tetArt.src}
                alt={item.title}
                className="w-28 h-28"
              />
            </div>
          ) : effectiveTheme === 'christmas' ? (
            <div className="mx-auto mb-3 flex justify-center">
              <ChristmasBadgeArtwork
                artworkId={artworkId}
                alt={item.title}
                className="w-40"
                rounded="2xl"
                fadeEdge="bottom"
              />
            </div>
          ) : (
            <div className="w-20 h-20 mx-auto rounded-3xl bg-white/95 border-2 border-white shadow-lg flex items-center justify-center text-4xl mb-3">
              <span aria-hidden="true">{item.emoji}</span>
            </div>
          )}

          <div
            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-1.5 border ${showcase.pillClass}`}
          >
            {showcase.label}
          </div>

          <h2
            id="unlock-celebration-title"
            className={`text-xl sm:text-2xl font-extrabold leading-tight ${
              showcase.textDark ? 'text-amber-950' : 'text-white'
            }`}
          >
            {item.title}
          </h2>
          <p
            className={`text-xs font-bold mt-1 ${
              showcase.textDark ? 'text-amber-900/90' : 'text-white/90'
            }`}
          >
            {item.subtitle}
          </p>
        </div>

        <div className="p-6 space-y-4 bg-[#FFFDF9]">
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed text-center">
            {item.description}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onPin();
                onClose();
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#DC2626] to-[#B91C1C] hover:brightness-105 text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <Pin className="w-3.5 h-3.5" />
              <span>{isPinned ? 'Đang ghim trên Bảng thi đua' : 'Ghim lên Bảng thi đua'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-extrabold cursor-pointer"
            >
              Tuyệt vời!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
