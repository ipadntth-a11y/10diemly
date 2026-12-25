import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AppThemeMode, AppThemeSelection, AppThemeSettings } from '../types';
import {
  subscribePublicAppThemeFallback,
  subscribeTeacherAppTheme,
} from '../services/firestoreService';
import {
  APP_THEME_CATALOG,
  getDefaultExamTargetDate,
  getExamCountdownInfo,
  readCachedAppThemeSettings,
  readStudentParticlesMuted,
  resolveEffectiveTheme,
  writeCachedAppThemeSettings,
  writeStudentParticlesMuted,
  type AppThemeMeta,
  type ExamCountdownInfo,
} from '../utils/appTheme';

interface AppThemeContextValue {
  settings: AppThemeSettings;
  effectiveTheme: AppThemeMode;
  themeMeta: AppThemeMeta;
  examCountdown: ExamCountdownInfo;
  shouldRenderParticles: boolean;
  localParticlesMuted: boolean;
  bloomTrigger: number;
  setLocalParticlesMuted: (muted: boolean) => void;
  setParticlesPausedForExam: (paused: boolean) => void;
  triggerTetBloom: () => void;
  applySavedSettingsLocally: (next: AppThemeSettings) => void;
}

const DEFAULT_THEME_SETTINGS: AppThemeSettings = {
  id: 'default',
  teacherId: 'default',
  themeSelection: 'auto',
  particlesEnabled: true,
  examTargetDate: getDefaultExamTargetDate(),
  examLabel: 'Kỳ thi Tốt nghiệp THPT',
  isPublic: true,
};

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

interface AppThemeProviderProps {
  activeTeacherId?: string | null;
  children: ReactNode;
}

export function AppThemeProvider({
  activeTeacherId,
  children,
}: AppThemeProviderProps) {
  const [settings, setSettings] = useState<AppThemeSettings>(
    () => readCachedAppThemeSettings() || DEFAULT_THEME_SETTINGS
  );
  const [localParticlesMuted, setLocalParticlesMutedState] = useState<boolean>(() =>
    readStudentParticlesMuted()
  );
  const [particlesPausedForExam, setParticlesPausedForExam] = useState(false);
  const [bloomTrigger, setBloomTrigger] = useState(0);

  useEffect(() => {
    let unsub: () => void;
    const cleanTeacherId = (activeTeacherId || '').trim();
    if (cleanTeacherId) {
      unsub = subscribeTeacherAppTheme(cleanTeacherId, (remote) => {
        if (remote) {
          setSettings(remote);
          writeCachedAppThemeSettings(remote);
        }
      });
    } else {
      unsub = subscribePublicAppThemeFallback((remote) => {
        if (remote) {
          setSettings(remote);
          writeCachedAppThemeSettings(remote);
        }
      });
    }
    return () => unsub();
  }, [activeTeacherId]);

  const effectiveTheme = useMemo(
    () => resolveEffectiveTheme(settings.themeSelection),
    [settings.themeSelection]
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-app-theme', effectiveTheme);
  }, [effectiveTheme]);

  const themeMeta = APP_THEME_CATALOG[effectiveTheme];

  const examCountdown = useMemo(
    () => getExamCountdownInfo(settings.examTargetDate, settings.examLabel),
    [settings.examTargetDate, settings.examLabel]
  );

  const shouldRenderParticles = Boolean(
    settings.particlesEnabled &&
      !localParticlesMuted &&
      !particlesPausedForExam &&
      (effectiveTheme === 'christmas' || effectiveTheme === 'tet')
  );

  const setLocalParticlesMuted = useCallback((muted: boolean) => {
    setLocalParticlesMutedState(muted);
    writeStudentParticlesMuted(muted);
    if (!muted) {
      setBloomTrigger((c) => c + 1);
    }
  }, []);

  const triggerTetBloom = useCallback(() => {
    setBloomTrigger((c) => c + 1);
  }, []);

  const applySavedSettingsLocally = useCallback((next: AppThemeSettings) => {
    setSettings(next);
    writeCachedAppThemeSettings(next);
  }, []);

  const value = useMemo<AppThemeContextValue>(
    () => ({
      settings,
      effectiveTheme,
      themeMeta,
      examCountdown,
      shouldRenderParticles,
      localParticlesMuted,
      bloomTrigger,
      setLocalParticlesMuted,
      setParticlesPausedForExam,
      triggerTetBloom,
      applySavedSettingsLocally,
    }),
    [
      settings,
      effectiveTheme,
      themeMeta,
      examCountdown,
      shouldRenderParticles,
      localParticlesMuted,
      bloomTrigger,
      setLocalParticlesMuted,
      triggerTetBloom,
      applySavedSettingsLocally,
    ]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme(): AppThemeContextValue {
  const ctx = useContext(AppThemeContext);
  if (ctx) return ctx;
  const fallbackEffective = resolveEffectiveTheme('auto');
  return {
    settings: DEFAULT_THEME_SETTINGS,
    effectiveTheme: fallbackEffective,
    themeMeta: APP_THEME_CATALOG[fallbackEffective],
    examCountdown: getExamCountdownInfo(
      DEFAULT_THEME_SETTINGS.examTargetDate,
      DEFAULT_THEME_SETTINGS.examLabel
    ),
    shouldRenderParticles: false,
    localParticlesMuted: false,
    bloomTrigger: 0,
    setLocalParticlesMuted: () => {},
    setParticlesPausedForExam: () => {},
    triggerTetBloom: () => {},
    applySavedSettingsLocally: () => {},
  };
}

export function describeAutoSelectionMatch(selection: AppThemeSelection): string {
  if (selection === 'auto') {
    const resolved = resolveEffectiveTheme('auto');
    return `Tự động theo lịch → Đang áp dụng: ${APP_THEME_CATALOG[resolved].name}`;
  }
  return `Chọn thủ công → ${APP_THEME_CATALOG[selection].name}`;
}
