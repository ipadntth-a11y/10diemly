import {
  CalendarClock,
  Check,
  CheckCircle2,
  Flame,
  Gift,
  Loader2,
  Palette,
  Save,
  Snowflake,
  Sparkles,
  Target,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppTheme } from '../contexts/AppThemeContext';
import {
  extractFriendlyFirestoreError,
  saveTeacherAppTheme,
} from '../services/firestoreService';
import type { AppThemeSelection } from '../types';
import {
  APP_THEME_CATALOG,
  APP_THEME_LIST,
  getDefaultExamTargetDate,
  getExamCountdownInfo,
  resolveEffectiveTheme,
} from '../utils/appTheme';
import { ChristmasPineGarlandCorner } from './Christmas3DIcons';

interface TeacherThemeViewProps {
  teacherId: string;
}

export function TeacherThemeView({ teacherId }: TeacherThemeViewProps) {
  const { settings, effectiveTheme, themeMeta, applySavedSettingsLocally } = useAppTheme();

  const [themeSelection, setThemeSelection] = useState<AppThemeSelection>(
    settings.themeSelection
  );
  const [particlesEnabled, setParticlesEnabled] = useState<boolean>(
    settings.particlesEnabled
  );
  const [examTargetDate, setExamTargetDate] = useState<string>(
    settings.examTargetDate || getDefaultExamTargetDate()
  );
  const [examLabel, setExamLabel] = useState<string>(
    settings.examLabel || 'Kỳ thi Tốt nghiệp THPT'
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setThemeSelection(settings.themeSelection);
    setParticlesEnabled(settings.particlesEnabled);
    setExamTargetDate(settings.examTargetDate || getDefaultExamTargetDate());
    setExamLabel(settings.examLabel || 'Kỳ thi Tốt nghiệp THPT');
  }, [settings]);

  const autoResolvedMode = resolveEffectiveTheme('auto');
  const previewEffectiveMode = resolveEffectiveTheme(themeSelection);
  const countdownPreview = getExamCountdownInfo(examTargetDate, examLabel);

  const persistThemeConfig = async (next: {
    selection: AppThemeSelection;
    particles: boolean;
    date: string;
    label: string;
  }) => {
    setSaving(true);
    setNotice(null);

    applySavedSettingsLocally({
      id: teacherId,
      teacherId,
      themeSelection: next.selection,
      particlesEnabled: next.particles,
      examTargetDate: next.date,
      examLabel: next.label,
      isPublic: true,
    });

    try {
      const saved = await saveTeacherAppTheme({
        teacherId,
        themeSelection: next.selection,
        particlesEnabled: next.particles,
        examTargetDate: next.date,
        examLabel: next.label,
      });
      applySavedSettingsLocally(saved);
      const resolvedLabel = APP_THEME_CATALOG[resolveEffectiveTheme(saved.themeSelection)].name;
      setNotice({
        type: 'success',
        text:
          saved.themeSelection === 'auto'
            ? `Đã lưu chế độ Tự động theo lịch (đang áp dụng ${resolvedLabel}) và đồng bộ tới toàn bộ học sinh.`
            : `Đã kích hoạt giao diện "${resolvedLabel}" và đồng bộ trực tiếp tới toàn bộ học sinh.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: `Không thể lưu cấu hình giao diện lên máy chủ: ${extractFriendlyFirestoreError(err)}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSelectMode = (nextSelection: AppThemeSelection) => {
    setThemeSelection(nextSelection);
    void persistThemeConfig({
      selection: nextSelection,
      particles: particlesEnabled,
      date: examTargetDate,
      label: examLabel,
    });
  };

  const handleToggleParticles = () => {
    const nextParticles = !particlesEnabled;
    setParticlesEnabled(nextParticles);
    void persistThemeConfig({
      selection: themeSelection,
      particles: nextParticles,
      date: examTargetDate,
      label: examLabel,
    });
  };

  const handleSaveExamCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    void persistThemeConfig({
      selection: themeSelection,
      particles: particlesEnabled,
      date: examTargetDate,
      label: examLabel,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div
            className="text-xs font-extrabold tracking-[0.12em] uppercase"
            style={{ color: 'var(--teacher-accent-label)' }}
          >
            TÙY CHỈNH KHÔNG GIAN HỌC TẬP
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0D221D] mt-1 flex items-center gap-2.5">
            <Palette
              className="w-7 h-7 shrink-0"
              style={{ color: 'var(--teacher-nav-icon)' }}
            />
            <span>Giao diện &amp; Lễ hội</span>
          </h1>
          <p className="text-sm text-[#4A615A] mt-1.5 max-w-2xl">
            Chuyển đổi màu sắc, hiệu ứng nền và tên gọi hộp quà theo mùa lễ hội. Mọi thay đổi được lưu vào Firestore và cập nhật tức thì cho tất cả học sinh.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[var(--app-border)] px-4 py-2.5 shadow-2xs flex items-center gap-3 shrink-0">
          <div className="flex -space-x-1.5">
            {themeMeta.swatches.map((hex, i) => (
              <span
                key={`${hex}_${i}`}
                className="w-5 h-5 rounded-full border-2 border-white shadow-2xs"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <div className="text-xs">
            <div className="text-slate-500 font-medium">Đang hiển thị</div>
            <div className="font-extrabold text-[#1E1B4B]">
              {themeMeta.name} {themeMeta.giftBoxEmoji}
            </div>
          </div>
          {saving && <Loader2 className="w-4 h-4 animate-spin text-amber-600 shrink-0" />}
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-bold underline shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Auto Mode Banner Card */}
      <section className="rounded-3xl bg-white border border-[var(--app-border)] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5 text-amber-700" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#1E1B4B]">
                  Chế độ Tự động theo lịch
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
                  Lịch hôm nay → {APP_THEME_CATALOG[autoResolvedMode].name}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Hệ thống tự chuyển sang <strong>Giáng sinh</strong> (tháng 12),{' '}
                <strong>Tết Nguyên Đán</strong> (dịp Tết Âm lịch),{' '}
                <strong>Mùa thi bứt phá</strong> (tháng 5 – đầu tháng 7) và{' '}
                <strong>Mặc định</strong> cho các ngày thường.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSelectMode('auto')}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer shrink-0 ${
              themeSelection === 'auto'
                ? 'bg-[#1E1B4B] text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
            }`}
          >
            {themeSelection === 'auto' && <Check className="w-4 h-4 text-amber-300" />}
            <span>
              {themeSelection === 'auto' ? 'Đang bật Tự động theo lịch' : 'Kích hoạt Tự động'}
            </span>
          </button>
        </div>
      </section>

      {/* 4 Theme Selection Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#1E1B4B]">
            Chọn thủ công bộ giao diện theo mùa (4 bộ Theme sáng rực rỡ)
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            Hiệu lực ngay: <strong className="text-[#1E1B4B]">{APP_THEME_CATALOG[previewEffectiveMode].name}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {APP_THEME_LIST.map((theme) => {
            const isManualSelected = themeSelection === theme.id;
            const isCurrentlyRendered = effectiveTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                disabled={saving}
                onClick={() => handleSelectMode(theme.id)}
                className={`text-left rounded-3xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between gap-4 bg-white ${
                  isManualSelected
                    ? 'border-[#1E1B4B] ring-2 ring-[#1E1B4B]/15 shadow-md'
                    : isCurrentlyRendered
                      ? 'border-amber-400 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 shadow-2xs'
                }`}
              >
                <div className="space-y-3 w-full">
                  {/* Mini Visual Swatch Banner */}
                  <div
                    className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 relative overflow-hidden ${
                      theme.id === 'tet'
                        ? 'border-[#D9A842]/70'
                        : theme.id === 'christmas'
                          ? 'border-red-200/90'
                          : 'border-black/5'
                    }`}
                    style={
                      theme.id === 'tet'
                        ? {
                            background: 'linear-gradient(125deg, #BF211B 0%, #9E1612 52%, #730A0D 100%)',
                          }
                        : theme.id === 'christmas'
                          ? {
                              background: 'linear-gradient(125deg, #FFFDF9 0%, #FEF2F2 55%, #ECFDF5 100%)',
                            }
                          : { backgroundColor: theme.canvasHex }
                    }
                  >
                    {theme.id === 'tet' && (
                      <img
                        src="/assets/aistudio/tet_student/sidebar_waves_bottom.png"
                        alt=""
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 w-20 h-auto opacity-65 pointer-events-none select-none"
                      />
                    )}
                    {theme.id === 'christmas' && (
                      <>
                        <ChristmasPineGarlandCorner
                          side="left"
                          className="absolute -top-1 -left-2 w-16 h-10 opacity-85 pointer-events-none"
                        />
                        <img
                          src="/assets/aistudio/frames/card_corner_right.png"
                          alt=""
                          aria-hidden="true"
                          className="absolute -top-1 -right-1 w-14 h-auto opacity-85 pointer-events-none select-none"
                        />
                      </>
                    )}
                    <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                      {theme.id === 'tet' ? (
                        <img
                          src="/assets/aistudio/tet_student/logo_tet_compact.png"
                          alt="10điểmly Xuân Đinh Mùi 2027"
                          className="h-11 w-auto object-contain shrink-0 rounded-lg drop-shadow-md"
                        />
                      ) : theme.id === 'christmas' ? (
                        <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                          <img
                            src="/assets/aistudio/frames/profile_avatar_frame.png"
                            alt="Khung Giáng sinh"
                            className="w-full h-full object-contain drop-shadow-sm"
                          />
                          <span className="absolute text-sm leading-none" aria-hidden="true">
                            🎄
                          </span>
                        </div>
                      ) : (
                        <span
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-2xs border border-white shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${theme.swatches[0]}22, ${theme.swatches[1]}30)`,
                          }}
                        >
                          {theme.giftBoxEmoji}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-extrabold truncate ${
                            theme.id === 'tet'
                              ? 'text-[#FFE9A6]'
                              : theme.id === 'christmas'
                                ? 'text-[#991B1B]'
                                : 'text-[#1E1B4B]'
                          }`}
                        >
                          {theme.name}
                        </div>
                        <div
                          className={`text-[11px] font-semibold truncate ${
                            theme.id === 'tet'
                              ? 'text-[#FFF2D6]/90'
                              : theme.id === 'christmas'
                                ? 'text-[#15803D]'
                                : 'text-slate-600'
                          }`}
                        >
                          {theme.tagline}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {theme.swatches.map((hex, idx) => (
                        <span
                          key={`${theme.id}_${idx}`}
                          className="w-5 h-5 rounded-full border border-black/15 shadow-2xs"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {theme.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-slate-700">
                    <Gift className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{theme.giftBoxName}</span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold ${
                      isManualSelected
                        ? 'bg-[#1E1B4B] text-white'
                        : isCurrentlyRendered
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {(isManualSelected || isCurrentlyRendered) && (
                      <Check className="w-3 h-3" />
                    )}
                    <span>
                      {isManualSelected
                        ? 'Đang chọn thủ công'
                        : isCurrentlyRendered
                          ? 'Đang hiển thị (Tự động)'
                          : 'Áp dụng theme này'}
                    </span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Column Config: Particle Effects Toggle & Exam Countdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Particle Effect Toggle */}
        <section className="rounded-3xl bg-white border border-[var(--app-border)] p-5 sm:p-6 shadow-2xs flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-700">
              <Snowflake className="w-3.5 h-3.5" />
              <span>HIỆU ỨNG NỀN NHẸ NHÀNG</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#1E1B4B]">
              Bật / Tắt hiệu ứng theo mùa (Tuyết rơi &amp; Hoa đào/mai nở)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Hiển thị tuyết rơi rất nhẹ khi giao diện <strong>Giáng sinh</strong> bật, hoặc chế độ <strong>hoa đào &amp; hoa mai nở bay theo con trỏ chuột</strong> cùng hoa nở góc viền cho chủ đề <strong>Tết Nguyên Đán</strong> (không rơi kín màn hình), và tự ẩn khi học sinh đang làm bài thi bấm giờ.
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-700">
              Trạng thái:{' '}
              <span className={particlesEnabled ? 'text-emerald-700' : 'text-slate-500'}>
                {particlesEnabled ? 'Đang bật hiệu ứng' : 'Đã tắt để tối ưu hiệu năng'}
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={particlesEnabled}
              disabled={saving}
              onClick={handleToggleParticles}
              className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                particlesEnabled ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition duration-200 ${
                  particlesEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Exam Countdown Configuration */}
        <section className="rounded-3xl bg-white border border-[var(--app-border)] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                <Target className="w-3.5 h-3.5" />
                <span>HUY HIỆU MÙA THI BỨT PHÁ</span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E1B4B]">
                Đếm ngược ngày thi cho Học sinh
              </h3>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-xs font-extrabold text-teal-800 inline-flex items-center gap-1.5 shrink-0 tabular-nums">
              <Flame className="w-3.5 h-3.5 text-orange-600" />
              <span>{countdownPreview.statusText}</span>
            </div>
          </div>

          <form onSubmit={handleSaveExamCountdown} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="theme-exam-label"
                  className="block text-xs font-bold text-[#1E1B4B] mb-1"
                >
                  Tên kỳ thi mục tiêu
                </label>
                <input
                  id="theme-exam-label"
                  type="text"
                  maxLength={80}
                  value={examLabel}
                  onChange={(e) => setExamLabel(e.target.value)}
                  placeholder="VD: Kỳ thi Tốt nghiệp THPT"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-[#1E1B4B] focus:outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="theme-exam-date"
                  className="block text-xs font-bold text-[#1E1B4B] mb-1"
                >
                  Ngày thi
                </label>
                <input
                  id="theme-exam-date"
                  type="date"
                  value={examTargetDate}
                  onChange={(e) => setExamTargetDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-[#1E1B4B] focus:outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                Huy hiệu hiển thị ở trang Học sinh khi bật theme <strong>Mùa thi bứt phá</strong>.
              </span>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shadow-2xs cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu mốc đếm ngược</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
