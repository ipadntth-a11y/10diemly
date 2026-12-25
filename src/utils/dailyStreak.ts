export const DAILY_STREAK_STORAGE_KEY = 'diem10_daily_streak_dates_v1';
export const DAILY_STREAK_UPDATED_EVENT = 'diem10-daily-streak-updated';
export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

const VN_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: VN_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export interface StreakDayCell {
  isoDate: string;
  label: string;
  isToday: boolean;
  completed: boolean;
}

export interface DailyStreakSummary {
  streakCount: number;
  todayCompleted: boolean;
  days: StreakDayCell[];
}

export interface NextStreakOutcome {
  streak: number;
  lastActiveDate: string;
  changed: boolean;
}

export function isValidIsoDateStr(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}

/**
 * Formats any Date / timestamp / date-string as YYYY-MM-DD in Vietnam timezone (Asia/Ho_Chi_Minh).
 * Uses formatToParts so output is strictly locale-independent and never drifts to UTC.
 */
export function getVietnamDateStr(input: Date | number | string = new Date()): string {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const parsed = Date.parse(trimmed);
    if (Number.isFinite(parsed)) {
      return getVietnamDateStr(new Date(parsed));
    }
    return getVietnamDateStr(new Date());
  }
  const dt = input instanceof Date ? input : new Date(input);
  if (!Number.isFinite(dt.getTime())) {
    return getVietnamDateStr(new Date());
  }
  const parts = VN_DATE_FORMATTER.formatToParts(dt);
  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Pure calendar arithmetic on a YYYY-MM-DD string using Date.UTC (no timezone shift).
 */
export function shiftIsoDateStr(isoDate: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return shiftIsoDateStr(getVietnamDateStr(), deltaDays);
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const ry = shifted.getUTCFullYear();
  const rm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(shifted.getUTCDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function getVietnamYesterdayDateStr(now: Date = new Date()): string {
  return shiftIsoDateStr(getVietnamDateStr(now), -1);
}

/** Returns 0=Sun, 1=Mon, ..., 6=Sat for a YYYY-MM-DD calendar date. */
export function getVietnamDayOfWeek(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return 0;
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))).getUTCDay();
}

/** Exact UTC epoch ms for YYYY-MM-DD 00:00:00.000+07:00 (Asia/Ho_Chi_Minh). */
export function getVietnamDayStartMs(isoDate: string): number {
  const clean = isoDate.trim();
  const ms = Date.parse(`${clean}T00:00:00.000+07:00`);
  return Number.isFinite(ms) ? ms : 0;
}

/** Exact UTC epoch ms for YYYY-MM-DD 23:59:59.999+07:00 (Asia/Ho_Chi_Minh). */
export function getVietnamDayEndMs(isoDate: string): number {
  const clean = isoDate.trim();
  const ms = Date.parse(`${clean}T23:59:59.999+07:00`);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Core streak transition rule (called whenever a student earns XP > 0):
 * - lastActiveDate === today (VN)     -> keep streak unchanged (at least 1)
 * - lastActiveDate === yesterday (VN) -> streak + 1
 * - older / missing                   -> reset streak = 1
 */
export function computeNextStreak(
  prevStreak: number | undefined | null,
  lastActiveDate: string | undefined | null,
  now: Date = new Date()
): NextStreakOutcome {
  const today = getVietnamDateStr(now);
  const yesterday = shiftIsoDateStr(today, -1);
  const safePrev =
    typeof prevStreak === 'number' && Number.isFinite(prevStreak)
      ? Math.max(0, Math.floor(prevStreak))
      : 0;
  const cleanLast = isValidIsoDateStr(lastActiveDate) ? lastActiveDate.trim() : '';

  if (cleanLast === today) {
    const nextStreak = Math.max(1, safePrev);
    return {
      streak: nextStreak,
      lastActiveDate: today,
      changed: nextStreak !== safePrev,
    };
  }
  if (cleanLast === yesterday) {
    return {
      streak: safePrev + 1,
      lastActiveDate: today,
      changed: true,
    };
  }
  return {
    streak: 1,
    lastActiveDate: today,
    changed: true,
  };
}

/**
 * Returns the displayed streak value for a stored (streak, lastActiveDate) pair.
 * If lastActiveDate is neither VN today nor VN yesterday, the streak has expired (0).
 */
export function resolveActiveStreakDisplay(
  streak: number | undefined | null,
  lastActiveDate: string | undefined | null,
  now: Date = new Date()
): number {
  const safeStreak =
    typeof streak === 'number' && Number.isFinite(streak)
      ? Math.max(0, Math.floor(streak))
      : 0;
  if (safeStreak <= 0 || !isValidIsoDateStr(lastActiveDate)) return 0;
  const cleanLast = lastActiveDate.trim();
  const today = getVietnamDateStr(now);
  const yesterday = shiftIsoDateStr(today, -1);
  if (cleanLast === today || cleanLast === yesterday) {
    return safeStreak;
  }
  return 0;
}

function getVietnameseDayShortFromIso(isoDate: string): string {
  const dow = getVietnamDayOfWeek(isoDate);
  if (dow === 0) return 'CN';
  return `T${dow + 1}`;
}

export function loadActiveStreakDates(): Set<string> {
  try {
    const raw = localStorage.getItem(DAILY_STREAK_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => isValidIsoDateStr(x)));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

export function markStreakActivityToday(now: Date = new Date()): void {
  try {
    const todayIso = getVietnamDateStr(now);
    const dates = loadActiveStreakDates();
    if (!dates.has(todayIso)) {
      dates.add(todayIso);
      const sorted = Array.from(dates).sort().slice(-60);
      localStorage.setItem(DAILY_STREAK_STORAGE_KEY, JSON.stringify(sorted));
      window.dispatchEvent(new CustomEvent(DAILY_STREAK_UPDATED_EVENT));
    }
  } catch {
    // Ignore storage error
  }
}

function normalizeToVietnamIsoDate(value: string | number): string | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    return getVietnamDateStr(value);
  }
  const clean = String(value || '').trim();
  if (!clean) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return clean;
  }
  const parsed = Date.parse(clean);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return getVietnamDateStr(parsed);
}

/**
 * Single shared Streak calculator used by Teacher Portal, Student Menu, and Class Leaderboard.
 * Counts consecutive calendar days backwards from today in Asia/Ho_Chi_Minh (or yesterday if
 * today has no XP-earning action yet), strictly ignoring future dates.
 */
export function calculateRealStreak(
  studentActivityDates: Iterable<string | number> | null | undefined,
  now: Date = new Date()
): number {
  if (!studentActivityDates) return 0;
  const todayIso = getVietnamDateStr(now);
  const validDates = new Set<string>();
  for (const item of studentActivityDates) {
    const iso = normalizeToVietnamIsoDate(item);
    if (iso && iso <= todayIso) {
      validDates.add(iso);
    }
  }
  if (validDates.size === 0) return 0;

  let cursorOffset = validDates.has(todayIso) ? 0 : 1;
  let streak = 0;
  while (cursorOffset < 365) {
    const iso = shiftIsoDateStr(todayIso, -cursorOffset);
    if (validDates.has(iso)) {
      streak += 1;
      cursorOffset += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function computeDailyStreakSummary(
  journalDatesMs: number[] = [],
  options?: { includeLocalStorage?: boolean; extraIsoDates?: string[]; now?: Date }
): DailyStreakSummary {
  const activeDates = options?.includeLocalStorage
    ? loadActiveStreakDates()
    : new Set<string>();
  for (const ms of journalDatesMs) {
    if (Number.isFinite(ms) && ms > 0) {
      activeDates.add(getVietnamDateStr(ms));
    }
  }
  if (Array.isArray(options?.extraIsoDates)) {
    for (const d of options.extraIsoDates) {
      if (isValidIsoDateStr(d)) {
        activeDates.add(d.trim());
      }
    }
  }

  const now = options?.now ?? new Date();
  const todayIso = getVietnamDateStr(now);
  const todayCompleted = activeDates.has(todayIso);

  // Build trailing 7 days ending today ("Nay") in Asia/Ho_Chi_Minh
  const days: StreakDayCell[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const iso = shiftIsoDateStr(todayIso, -offset);
    days.push({
      isoDate: iso,
      label: offset === 0 ? 'Nay' : getVietnameseDayShortFromIso(iso),
      isToday: offset === 0,
      completed: activeDates.has(iso),
    });
  }

  // Compute consecutive streak ending today (or yesterday if today hasn't earned XP yet)
  let streakCount = 0;
  let cursorOffset = todayCompleted ? 0 : 1;
  while (cursorOffset < 365) {
    const iso = shiftIsoDateStr(todayIso, -cursorOffset);
    if (activeDates.has(iso)) {
      streakCount += 1;
      cursorOffset += 1;
    } else {
      break;
    }
  }

  return {
    streakCount,
    todayCompleted,
    days,
  };
}
