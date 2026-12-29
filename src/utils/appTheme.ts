import type { AppThemeMode, AppThemeSelection, AppThemeSettings } from '../types';

export interface AppThemeMeta {
  id: AppThemeMode;
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  swatches: [string, string, string];
  canvasHex: string;
  giftBoxName: string;
  giftBoxShortName: string;
  giftBoxEmoji: string;
  giftBoxReadyText: string;
  giftBoxButtonLabel: string;
  particleKind: 'none' | 'snow' | 'petals';
  particleLabel: string;
  seasonScheduleNote: string;
}

export const APP_THEME_STORAGE_KEY = 'diem10_app_theme_cache_v1';
export const STUDENT_PARTICLES_MUTED_KEY = 'diem10_student_particles_muted_v1';

export const APP_THEME_CATALOG: Record<AppThemeMode, AppThemeMeta> = {
  default: {
    id: 'default',
    name: 'Mặc định',
    shortLabel: 'Mặc định',
    tagline: 'Vàng ấm · Kem sáng · Hiện đại',
    description: 'Nền kem vàng ấm #FCF9F1 sáng dịu mắt, nhấn Vàng hổ phách – Cam đồng bộ giữa Cổng Giáo viên và Học sinh.',
    swatches: ['#FCF9F1', '#F59E0B', '#D97706'],
    canvasHex: '#FCF9F1',
    giftBoxName: 'Hộp quà bí ẩn',
    giftBoxShortName: 'Hộp quà',
    giftBoxEmoji: '🎁',
    giftBoxReadyText: 'Hộp quà bí ẩn (Sẵn sàng mở! 🎁)',
    giftBoxButtonLabel: 'Mở Hộp Quà Bí Ẩn Ngay',
    particleKind: 'none',
    particleLabel: 'Không có hiệu ứng rơi',
    seasonScheduleNote: 'Áp dụng cho các ngày học tập bình thường trong năm.',
  },
  christmas: {
    id: 'christmas',
    name: 'Giáng sinh',
    shortLabel: 'Giáng sinh',
    tagline: 'Đỏ thông · Vàng kim · Khung Noel · Tuyết rơi',
    description: 'Trọn bộ giao diện Giáng sinh: khung nền, vòng nguyệt quế, bục vinh danh Noel, huy hiệu 3D, mũ Santa & tuyết rơi nhẹ.',
    swatches: ['#DC2626', '#15803D', '#F59E0B'],
    canvasHex: '#FFFDFB',
    giftBoxName: 'Hộp quà Giáng sinh',
    giftBoxShortName: 'Quà Giáng sinh',
    giftBoxEmoji: '🎄',
    giftBoxReadyText: 'Hộp quà Giáng sinh (Sẵn sàng mở! 🎄)',
    giftBoxButtonLabel: 'Mở Hộp Quà Giáng Sinh Ngay',
    particleKind: 'snow',
    particleLabel: 'Tuyết rơi nhẹ ở nền',
    seasonScheduleNote: 'Tự động kích hoạt vào tháng 12 (01/12 – 31/12).',
  },
  tet: {
    id: 'tet',
    name: 'Tết Nguyên Đán',
    shortLabel: 'Tết',
    tagline: 'Mừng Xuân Đinh Mùi 2027 · Đỏ sơn mài · Vàng kim',
    description:
      'Thanh menu sơn mài đỏ son #6E0C0C, nền kem giấy dó #FFF9E9, Sổ lò xo 2 trang Vở Bài Tập Vật Lí giao diện Tết (bìa đỏ gáy xoắn đồng, đèn lồng, lì xì XP), khung ảnh viền vàng kim, hoa đào nở cùng trọn bộ Avatar Tết.',
    swatches: ['#6E0C0C', '#D9A842', '#FFF9E9'],
    canvasHex: '#FFF9E9',
    giftBoxName: 'Bao lì xì may mắn',
    giftBoxShortName: 'Bao lì xì',
    giftBoxEmoji: '🧧',
    giftBoxReadyText: 'Bao lì xì may mắn (Sẵn sàng mở! 🧧)',
    giftBoxButtonLabel: 'Mở Bao Lì Xì May Mắn Ngay',
    particleKind: 'petals',
    particleLabel: 'Hoa đào & hoa mai nở bay theo con trỏ chuột (không hoa rơi)',
    seasonScheduleNote: 'Tự động kích hoạt vào dịp Tết Âm lịch (tháng 1 – tháng 2).',
  },
  exam: {
    id: 'exam',
    name: 'Mùa thi bứt phá',
    shortLabel: 'Mùa thi',
    tagline: 'Xanh ngọc · Cam năng lượng · Đếm ngược',
    description: 'Nền xanh nhạt sạch sẽ, điểm nhấn Xanh ngọc #0D9488 – Cam năng lượng #EA580C kèm huy hiệu đếm ngược ngày thi.',
    swatches: ['#0D9488', '#EA580C', '#F0FDFA'],
    canvasHex: '#F0FDFA',
    giftBoxName: 'Hộp quà bí ẩn',
    giftBoxShortName: 'Hộp quà',
    giftBoxEmoji: '🎁',
    giftBoxReadyText: 'Hộp quà bí ẩn (Sẵn sàng mở! 🎁)',
    giftBoxButtonLabel: 'Mở Hộp Quà Bí Ẩn Ngay',
    particleKind: 'none',
    particleLabel: 'Tập trung tối đa (không hạt rơi)',
    seasonScheduleNote: 'Tự động kích hoạt mùa ôn thi cuối kỳ & THPT (01/05 – 05/07).',
  },
};

export const APP_THEME_LIST: AppThemeMeta[] = [
  APP_THEME_CATALOG.default,
  APP_THEME_CATALOG.christmas,
  APP_THEME_CATALOG.tet,
  APP_THEME_CATALOG.exam,
];

const LUNAR_TET_WINDOWS: Record<number, { start: [number, number]; end: [number, number] }> = {
  2025: { start: [1, 18], end: [2, 10] },
  2026: { start: [2, 5], end: [2, 26] },
  2027: { start: [1, 25], end: [2, 16] },
  2028: { start: [1, 15], end: [2, 6] },
  2029: { start: [2, 1], end: [2, 22] },
  2030: { start: [1, 22], end: [2, 12] },
};

function isDateInMmDdRange(
  month1Based: number,
  day: number,
  start: [number, number],
  end: [number, number]
): boolean {
  const val = month1Based * 100 + day;
  return val >= start[0] * 100 + start[1] && val <= end[0] * 100 + end[1];
}

export function resolveEffectiveTheme(
  selection: AppThemeSelection,
  now: Date = new Date()
): AppThemeMode {
  if (selection !== 'auto') {
    return selection;
  }
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();

  if (month === 12) {
    return 'christmas';
  }

  const tetWindow = LUNAR_TET_WINDOWS[year] || { start: [1, 20], end: [2, 15] };
  if (isDateInMmDdRange(month, day, tetWindow.start, tetWindow.end)) {
    return 'tet';
  }

  if (isDateInMmDdRange(month, day, [5, 1], [7, 5])) {
    return 'exam';
  }

  return 'default';
}

export function getDefaultExamTargetDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const juneExam = new Date(year, 5, 26);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetYear = juneExam.getTime() >= todayMidnight.getTime() ? year : year + 1;
  return `${targetYear}-06-26`;
}

export interface ExamCountdownInfo {
  targetDateIso: string;
  formattedDate: string;
  label: string;
  daysRemaining: number;
  statusText: string;
}

export function getExamCountdownInfo(
  examTargetDate?: string,
  examLabel?: string,
  now: Date = new Date()
): ExamCountdownInfo {
  const fallbackIso = getDefaultExamTargetDate(now);
  const rawIso =
    examTargetDate && /^\d{4}-\d{2}-\d{2}$/.test(examTargetDate.trim())
      ? examTargetDate.trim()
      : fallbackIso;

  const [yStr, mStr, dStr] = rawIso.split('-');
  const target = new Date(Number(yStr), Number(mStr) - 1, Number(dStr));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  const daysRemaining = Math.round(diffMs / 86_400_000);
  const label = (examLabel || '').trim() || 'Kỳ thi Tốt nghiệp THPT';
  const formattedDate = `${dStr}/${mStr}/${yStr}`;

  let statusText = '';
  if (daysRemaining > 0) {
    statusText = `Còn ${daysRemaining} ngày`;
  } else if (daysRemaining === 0) {
    statusText = 'Hôm nay là ngày thi!';
  } else {
    statusText = 'Đã hoàn thành kỳ thi';
  }

  return {
    targetDateIso: rawIso,
    formattedDate,
    label,
    daysRemaining,
    statusText,
  };
}

export function readCachedAppThemeSettings(): AppThemeSettings | null {
  try {
    const raw = localStorage.getItem(APP_THEME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppThemeSettings>;
    if (
      parsed.themeSelection === 'auto' ||
      parsed.themeSelection === 'default' ||
      parsed.themeSelection === 'christmas' ||
      parsed.themeSelection === 'tet' ||
      parsed.themeSelection === 'exam'
    ) {
      return {
        id: String(parsed.id || 'cached'),
        teacherId: String(parsed.teacherId || 'cached'),
        themeSelection: parsed.themeSelection,
        particlesEnabled: parsed.particlesEnabled !== false,
        examTargetDate:
          typeof parsed.examTargetDate === 'string' ? parsed.examTargetDate : undefined,
        examLabel: typeof parsed.examLabel === 'string' ? parsed.examLabel : undefined,
        isPublic: true,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeCachedAppThemeSettings(settings: AppThemeSettings): void {
  try {
    localStorage.setItem(
      APP_THEME_STORAGE_KEY,
      JSON.stringify({
        id: settings.id,
        teacherId: settings.teacherId,
        themeSelection: settings.themeSelection,
        particlesEnabled: settings.particlesEnabled,
        examTargetDate: settings.examTargetDate || '',
        examLabel: settings.examLabel || '',
        isPublic: true,
      })
    );
  } catch {
    // Ignore storage write failure
  }
}

export function readStudentParticlesMuted(): boolean {
  try {
    return localStorage.getItem(STUDENT_PARTICLES_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeStudentParticlesMuted(muted: boolean): void {
  try {
    if (muted) {
      localStorage.setItem(STUDENT_PARTICLES_MUTED_KEY, '1');
    } else {
      localStorage.removeItem(STUDENT_PARTICLES_MUTED_KEY);
    }
  } catch {
    // Ignore storage write failure
  }
}
