export const DAILY_STREAK_STORAGE_KEY = 'diem10_daily_streak_dates_v1';
export const DAILY_STREAK_UPDATED_EVENT = 'diem10-daily-streak-updated';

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

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getVietnameseDayShort(d: Date): string {
  const dow = d.getDay(); // 0 = Sun, 1 = Mon...
  if (dow === 0) return 'CN';
  return `T${dow + 1}`;
}

export function loadActiveStreakDates(): Set<string> {
  try {
    const raw = localStorage.getItem(DAILY_STREAK_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

export function markStreakActivityToday(): void {
  try {
    const todayIso = toLocalIsoDate(new Date());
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

export function computeDailyStreakSummary(
  journalDatesMs: number[] = []
): DailyStreakSummary {
  const activeDates = loadActiveStreakDates();
  for (const ms of journalDatesMs) {
    if (Number.isFinite(ms) && ms > 0) {
      activeDates.add(toLocalIsoDate(new Date(ms)));
    }
  }

  const now = new Date();
  const todayIso = toLocalIsoDate(now);
  const todayCompleted = activeDates.has(todayIso);

  // Build trailing 7 days ending today ("Nay")
  const days: StreakDayCell[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const iso = toLocalIsoDate(dt);
    days.push({
      isoDate: iso,
      label: offset === 0 ? 'Nay' : getVietnameseDayShort(dt),
      isToday: offset === 0,
      completed: activeDates.has(iso),
    });
  }

  // Compute consecutive streak ending today (or yesterday if today hasn't started yet)
  let streakCount = 0;
  let cursorOffset = todayCompleted ? 0 : 1;
  while (cursorOffset < 365) {
    const dt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - cursorOffset
    );
    const iso = toLocalIsoDate(dt);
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
