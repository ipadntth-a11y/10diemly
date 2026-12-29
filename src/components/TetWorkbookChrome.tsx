import { Check, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import { saveTeacherAppTheme } from '../services/firestoreService';

interface SaveToTetThemeButtonProps {
  teacherId?: string;
  compact?: boolean;
  onSaved?: () => void;
}

export function SaveToTetThemeButton({
  teacherId,
  compact = false,
  onSaved,
}: SaveToTetThemeButtonProps) {
  const { settings, effectiveTheme, applySavedSettingsLocally } = useAppTheme();
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const isAlreadyTet = settings.themeSelection === 'tet' || effectiveTheme === 'tet';

  const handleSaveToTet = async () => {
    if (saving) return;
    setSaving(true);
    try {
      if (teacherId) {
        const next = await saveTeacherAppTheme({
          teacherId,
          themeSelection: 'tet',
          particlesEnabled: true,
          examTargetDate: settings.examTargetDate,
          examLabel: settings.examLabel,
        });
        applySavedSettingsLocally(next);
      } else {
        applySavedSettingsLocally({
          ...settings,
          themeSelection: 'tet',
          particlesEnabled: true,
        });
      }
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2600);
      onSaved?.();
    } catch {
      applySavedSettingsLocally({
        ...settings,
        themeSelection: 'tet',
        particlesEnabled: true,
      });
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      type="button"
      disabled={saving}
      onClick={() => void handleSaveToTet()}
      title="Áp dụng & lưu giao diện Vở bài tập Tết Xuân Đinh Mùi 2027 vào Theme Tết"
      className={`inline-flex items-center gap-1.5 rounded-full font-extrabold transition-all cursor-pointer whitespace-nowrap disabled:opacity-60 ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
      } ${
        justSaved || settings.themeSelection === 'tet'
          ? 'bg-[#FFF5D4] border border-[#E5B856] text-[#6B120C] shadow-xs'
          : isAlreadyTet
            ? 'bg-[#FFF8E6]/95 hover:bg-white border border-[#E2B452] text-[#6B120C]'
            : 'bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:brightness-105 border border-[#F59E0B] text-[#FFFBEB] shadow-xs'
      }`}
    >
      {saving ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : justSaved || settings.themeSelection === 'tet' ? (
        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
      ) : (
        <Sparkles className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" />
      )}
      <span>
        {justSaved
          ? 'Đã lưu vào Theme Tết!'
          : settings.themeSelection === 'tet'
            ? 'Đang bật Theme Tết'
            : 'Lưu vào Theme Tết'}
      </span>
    </button>
  );
}

export function TetWorkbookSpine() {
  return (
    <div
      className="hidden lg:flex w-8 shrink-0 flex-col items-center justify-between py-6 relative select-none"
      aria-hidden="true"
    >
      <div className="absolute inset-y-2 left-1/2 -translate-x-1/2 w-[3px] bg-gradient-to-b from-[#5E0A08] via-[#450605] to-[#5E0A08] rounded-full opacity-75" />
      {Array.from({ length: 18 }).map((_, idx) => (
        <div key={idx} className="relative z-10 flex items-center justify-center w-8 h-3">
          <span className="w-2.5 h-2.5 rounded-full bg-[#3A0605] border border-[#D9A842]/55 absolute -left-0.5" />
          <span className="w-7 h-2 rounded-full tet-workbook-spine-ring" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#3A0605] border border-[#D9A842]/55 absolute -right-0.5" />
        </div>
      ))}
    </div>
  );
}

export function TetWorkbookLanternsOverlay({
  leftPoem = 'Khai bút đầu xuân',
  rightPoem = 'Vạn sự như ý',
}: {
  leftPoem?: string;
  rightPoem?: string;
}) {
  return (
    <>
      <div
        className="hidden 2xl:flex flex-col items-center gap-1 fixed left-4 top-28 z-10 pointer-events-none select-none opacity-90"
        aria-hidden="true"
      >
        <div className="w-0.5 h-5 bg-[#B88628]" />
        <img
          src="/assets/aistudio/tet_student/kpi_lantern_mini.png"
          alt=""
          className="w-12 h-auto drop-shadow-md"
        />
        <span className="px-2 py-0.5 rounded-full bg-[#FFF7DF]/95 border border-[#DFB963] text-[10px] font-serif font-bold italic text-[#7B110D] shadow-xs whitespace-nowrap">
          {leftPoem}
        </span>
      </div>
      <div
        className="hidden 2xl:flex flex-col items-center gap-1 fixed right-4 top-28 z-10 pointer-events-none select-none opacity-90"
        aria-hidden="true"
      >
        <div className="w-0.5 h-5 bg-[#B88628]" />
        <img
          src="/assets/aistudio/tet_student/kpi_lantern_mini.png"
          alt=""
          className="w-12 h-auto drop-shadow-md"
        />
        <span className="px-2 py-0.5 rounded-full bg-[#FFF7DF]/95 border border-[#DFB963] text-[10px] font-serif font-bold italic text-[#7B110D] shadow-xs whitespace-nowrap">
          {rightPoem}
        </span>
      </div>
    </>
  );
}

export function TetWorkbookPageHeader({
  leftText,
  rightText = 'NĂM HỌC 2026 - 2027',
}: {
  leftText: string;
  rightText?: string;
}) {
  return (
    <div className="px-4 py-2 border-b border-[#E7CFA0] bg-[#FAF0D6]/85 flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold tracking-wide text-[#7E1610]">
      <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
        <span aria-hidden="true">🏮</span>
        <span className="truncate uppercase">{leftText}</span>
        <span aria-hidden="true">🏮</span>
      </span>
      <span className="text-[#8B5313] tabular-nums shrink-0">{rightText}</span>
    </div>
  );
}

export function TetWorkbookLuckyEnvelopeBadge({
  xpText = '+10 XP',
}: {
  xpText?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-br from-[#C9231B] to-[#98120E] border border-[#EAB851] text-[#FFF8E2] text-[11px] font-extrabold shadow-sm shrink-0">
      <span aria-hidden="true">🧧</span>
      <span>Lì xì {xpText}</span>
    </span>
  );
}
