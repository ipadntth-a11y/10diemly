import { Loader2, Snowflake, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import { saveTeacherAppTheme } from '../services/firestoreService';
import type { AppThemeSelection } from '../types';
import { getDefaultExamTargetDate } from '../utils/appTheme';

interface TeacherQuickThemeSwitchesProps {
  teacherId: string;
}

export function TeacherQuickThemeSwitches({
  teacherId,
}: TeacherQuickThemeSwitchesProps) {
  const { settings, effectiveTheme, applySavedSettingsLocally } = useAppTheme();
  const [savingKind, setSavingKind] = useState<'theme' | 'snow' | null>(null);

  const isChristmas = effectiveTheme === 'christmas';
  const snowOn = settings.particlesEnabled;

  const persistQuick = async (
    kind: 'theme' | 'snow',
    nextSelection: AppThemeSelection,
    nextParticles: boolean
  ) => {
    setSavingKind(kind);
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

  const handleToggleChristmas = () => {
    const nextSelection: AppThemeSelection = isChristmas ? 'default' : 'christmas';
    void persistQuick('theme', nextSelection, settings.particlesEnabled);
  };

  const handleToggleSnow = () => {
    void persistQuick('snow', settings.themeSelection, !snowOn);
  };

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-2xl border shadow-2xs transition-colors ${
        isChristmas
          ? 'bg-white border-red-200/90 shadow-[0_6px_18px_-8px_rgba(220,38,38,0.2)]'
          : 'bg-white border-slate-200'
      }`}
    >
      <button
        type="button"
        role="switch"
        aria-checked={isChristmas}
        disabled={savingKind === 'theme'}
        onClick={handleToggleChristmas}
        title="Bật/Tắt nhanh Chế độ Giáng sinh cho toàn hệ thống và học sinh"
        className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl text-xs font-extrabold transition-all cursor-pointer disabled:opacity-70 whitespace-nowrap ${
          isChristmas
            ? 'bg-gradient-to-r from-[#DC2626] to-[#B91C1C] text-white shadow-xs'
            : 'bg-slate-100 hover:bg-red-50 text-slate-700'
        }`}
      >
        {savingKind === 'theme' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isChristmas ? 'text-amber-200' : 'text-red-500'}`} />
        )}
        <span>Chế độ Giáng sinh</span>
        <span
          className={`inline-flex items-center w-8 h-4.5 rounded-full p-0.5 transition-colors ${
            isChristmas ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
          }`}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-white shadow-2xs" />
        </span>
      </button>

      <button
        type="button"
        role="switch"
        aria-checked={snowOn}
        disabled={savingKind === 'snow'}
        onClick={handleToggleSnow}
        title="Bật/Tắt hiệu ứng tuyết rơi nền"
        className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-70 whitespace-nowrap ${
          snowOn && isChristmas
            ? 'bg-emerald-50 border border-emerald-300 text-[#15803D]'
            : snowOn
              ? 'bg-sky-50 border border-sky-200 text-sky-700'
              : 'bg-slate-100 border border-transparent text-slate-600 hover:bg-slate-200/70'
        }`}
      >
        {savingKind === 'snow' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <Snowflake className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>Tuyết rơi</span>
        <span
          className={`inline-flex items-center w-8 h-4.5 rounded-full p-0.5 transition-colors ${
            snowOn ? 'bg-[#15803D] justify-end' : 'bg-slate-300 justify-start'
          }`}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-white shadow-2xs" />
        </span>
      </button>
    </div>
  );
}
