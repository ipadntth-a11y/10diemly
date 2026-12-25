import { ChevronDown, Flower2, Loader2, Palette, Snowflake, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import { saveTeacherAppTheme } from '../services/firestoreService';
import type { AppThemeSelection } from '../types';
import { APP_THEME_LIST, getDefaultExamTargetDate } from '../utils/appTheme';

interface TeacherQuickThemeSwitchesProps {
  teacherId: string;
}

export function TeacherQuickThemeSwitches({
  teacherId,
}: TeacherQuickThemeSwitchesProps) {
  const {
    settings,
    effectiveTheme,
    applySavedSettingsLocally,
    setLocalParticlesMuted,
    triggerTetBloom,
  } = useAppTheme();
  const [savingKind, setSavingKind] = useState<'theme' | 'particles' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isTet = effectiveTheme === 'tet';
  const isChristmas = effectiveTheme === 'christmas';
  const particlesOn = settings.particlesEnabled;

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const persistQuick = async (
    kind: 'theme' | 'particles',
    nextSelection: AppThemeSelection,
    nextParticles: boolean
  ) => {
    setSavingKind(kind);
    if (nextSelection === 'tet' || nextParticles) {
      if (nextParticles) {
        setLocalParticlesMuted(false);
      }
      triggerTetBloom();
    }
    const optimistic = {
      id: teacherId,
      teacherId,
      themeSelection: nextSelection,
      particlesEnabled: nextParticles,
      examTargetDate: settings.examTargetDate || getDefaultExamTargetDate(),
      examLabel: settings.examLabel || 'Kỳ thi Tốt nghiệp THPT',
      isPublic: true,
    };
    applySavedSettingsLocally(optimistic);
    try {
      const saved = await saveTeacherAppTheme({
        teacherId,
        themeSelection: nextSelection,
        particlesEnabled: nextParticles,
        examTargetDate: optimistic.examTargetDate,
        examLabel: optimistic.examLabel,
      });
      applySavedSettingsLocally(saved);
    } catch {
      // Optimistic local state remains responsive even if offline
    } finally {
      setSavingKind(null);
    }
  };

  const handleToggleFestive = () => {
    if (isTet) {
      void persistQuick('theme', 'default', settings.particlesEnabled);
    } else if (isChristmas) {
      void persistQuick('theme', 'default', settings.particlesEnabled);
    } else {
      void persistQuick('theme', 'tet', settings.particlesEnabled);
    }
  };

  const handleSelectTheme = (nextSelection: AppThemeSelection) => {
    setMenuOpen(false);
    void persistQuick('theme', nextSelection, settings.particlesEnabled);
  };

  const handleToggleParticles = () => {
    void persistQuick('particles', settings.themeSelection, !particlesOn);
  };

  const particleLabel = isChristmas
    ? 'Tuyết rơi'
    : isTet
      ? 'Hoa nở & Theo chuột'
      : 'Hiệu ứng mùa';
  const primaryLabel = isChristmas ? 'Chế độ Giáng sinh' : 'Chế độ Tết';
  const primaryActive = isTet || isChristmas;

  return (
    <div
      ref={menuRef}
      className={`relative inline-flex flex-wrap items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-2xl border shadow-2xs transition-colors ${
        isTet
          ? 'bg-[#FFFDF5]/95 border-[#DEC07A] shadow-[0_6px_18px_-10px_rgba(110,12,12,0.28)]'
          : isChristmas
            ? 'bg-white border-red-200/90 shadow-[0_6px_18px_-8px_rgba(220,38,38,0.2)]'
            : 'bg-white border-slate-200'
      }`}
    >
      <button
        type="button"
        role="switch"
        aria-checked={primaryActive}
        disabled={savingKind === 'theme'}
        onClick={handleToggleFestive}
        title={
          isChristmas
            ? 'Bật/Tắt nhanh Chế độ Giáng sinh (khung nền, huy hiệu Noel & tuyết rơi)'
            : 'Bật/Tắt nhanh Chế độ Tết Nguyên Đán (khung sơn mài, hoa đào & lì xì)'
        }
        className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl text-xs font-extrabold transition-all cursor-pointer disabled:opacity-70 whitespace-nowrap ${
          isTet
            ? 'bg-[#FFF5DD] border border-[#E5C67E] text-[#7D1814] hover:bg-[#FDEBC2]'
            : isChristmas
              ? 'bg-gradient-to-r from-[#DC2626] to-[#B91C1C] text-white shadow-xs'
              : 'bg-slate-100 hover:bg-amber-50 text-slate-700'
        }`}
      >
        {savingKind === 'theme' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : isTet ? (
          <span className="text-[13px] leading-none" aria-hidden="true">
            🏮
          </span>
        ) : (
          <Sparkles
            className={`w-3.5 h-3.5 shrink-0 ${isChristmas ? 'text-amber-200' : 'text-rose-600'}`}
          />
        )}
        <span>{primaryLabel}</span>
        <span
          className={`inline-flex items-center w-8 h-4.5 rounded-full p-0.5 transition-colors ${
            isTet
              ? 'bg-[#1D7F5E] justify-end'
              : isChristmas
                ? 'bg-emerald-500 justify-end'
                : 'bg-slate-300 justify-start'
          }`}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-white shadow-2xs" />
        </span>
      </button>

      {!isTet && !isChristmas && (
        <button
          type="button"
          disabled={savingKind === 'theme'}
          onClick={() => handleSelectTheme('christmas')}
          title="Kích hoạt trọn bộ giao diện Giáng sinh (khung nền, huy hiệu, bục vinh danh & tuyết rơi)"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-red-50 hover:bg-red-100 border border-red-200 text-[#B91C1C] transition-colors cursor-pointer disabled:opacity-70 whitespace-nowrap"
        >
          <span aria-hidden="true">🎄</span>
          <span>Giáng sinh</span>
        </button>
      )}

      <button
        type="button"
        role="switch"
        aria-checked={particlesOn}
        disabled={savingKind === 'particles'}
        onClick={handleToggleParticles}
        title={isChristmas ? 'Bật/Tắt hiệu ứng tuyết rơi nền' : 'Bật/Tắt hiệu ứng hoa đào rơi nền'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-70 whitespace-nowrap ${
          particlesOn && isTet
            ? 'bg-[#FFF1EC] border border-[#EBC0B5] text-[#9A231E]'
            : particlesOn && isChristmas
              ? 'bg-emerald-50 border border-emerald-300 text-[#15803D]'
              : particlesOn
                ? 'bg-sky-50 border border-sky-200 text-sky-700'
                : 'bg-slate-100 border border-transparent text-slate-600 hover:bg-slate-200/70'
        }`}
      >
        {savingKind === 'particles' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : isChristmas ? (
          <Snowflake className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Flower2 className={`w-3.5 h-3.5 shrink-0 ${isTet ? 'text-rose-400' : 'text-rose-500'}`} />
        )}
        <span>{particleLabel}</span>
        <span
          className={`inline-flex items-center w-8 h-4.5 rounded-full p-0.5 transition-colors ${
            particlesOn
              ? isTet
                ? 'bg-[#1D7F5E] justify-end'
                : 'bg-[#15803D] justify-end'
              : 'bg-slate-300 justify-start'
          }`}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-white shadow-2xs" />
        </span>
      </button>

      {/* Flexible 4-theme dropdown switcher */}
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        title="Đổi nhanh giữa Mặc định, Giáng sinh, Tết và Mùa thi"
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
          isTet
            ? 'text-[#7D5611] hover:bg-[#FFF0CC] border border-transparent hover:border-[#DEC07A]'
            : 'text-slate-600 hover:bg-slate-100 border border-transparent'
        }`}
      >
        <Palette className="w-3.5 h-3.5 shrink-0" />
        <ChevronDown className={`w-3 h-3 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className={`absolute left-0 top-[calc(100%+8px)] z-50 w-56 rounded-2xl border p-1.5 shadow-xl ${
            isTet
              ? 'bg-[#FFFDF6] border-[#DEC07A]'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Chọn nhanh giao diện
          </div>
          {APP_THEME_LIST.map((theme) => {
            const active = effectiveTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                role="menuitem"
                onClick={() => handleSelectTheme(theme.id)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? isTet
                      ? 'bg-[#FFF0CC] text-[#7D1814]'
                      : 'bg-slate-100 text-[#1E1B4B]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span aria-hidden="true">{theme.giftBoxEmoji}</span>
                  <span className="truncate">{theme.name}</span>
                </span>
                <span className="flex -space-x-1 shrink-0">
                  {theme.swatches.map((hex, idx) => (
                    <span
                      key={`${theme.id}_${idx}`}
                      className="w-3.5 h-3.5 rounded-full border border-white shadow-2xs"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            role="menuitem"
            onClick={() => handleSelectTheme('auto')}
            className={`w-full mt-1 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
              settings.themeSelection === 'auto'
                ? 'bg-amber-50 text-amber-800'
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <span>🗓 Tự động theo lịch</span>
            {settings.themeSelection === 'auto' && <span className="text-emerald-600">Bật</span>}
          </button>
        </div>
      )}
    </div>
  );
}

