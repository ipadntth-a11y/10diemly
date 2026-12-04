export interface StudentPrivacySettings {
  maskIdentityOnScreen: boolean;
  sharedDeviceMode: boolean;
}

const PRIVACY_STORAGE_KEY = 'exam_app_student_privacy_v1';
export const PRIVACY_UPDATED_EVENT = 'student-privacy-updated';

const DEFAULT_SETTINGS: StudentPrivacySettings = {
  maskIdentityOnScreen: false,
  sharedDeviceMode: false,
};

export function loadStudentPrivacySettings(): StudentPrivacySettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(PRIVACY_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<StudentPrivacySettings>;
    return {
      maskIdentityOnScreen: Boolean(parsed.maskIdentityOnScreen),
      sharedDeviceMode: Boolean(parsed.sharedDeviceMode),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveStudentPrivacySettings(next: StudentPrivacySettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRIVACY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(PRIVACY_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function maskStudentDisplayName(fullName: string, shouldMask: boolean): string {
  const clean = (fullName || '').trim();
  if (!clean || !shouldMask) return clean;
  return clean
    .split(/\s+/)
    .map((word) => (word.length <= 1 ? word : `${word[0]}${'•'.repeat(Math.min(3, word.length - 1))}`))
    .join(' ');
}

export function maskStudentCode(code: string, shouldMask: boolean): string {
  const clean = (code || '').trim();
  if (!clean || !shouldMask) return clean;
  if (clean.length <= 3) return `${clean[0]}••`;
  return `${clean.slice(0, 2)}${'•'.repeat(Math.max(2, clean.length - 4))}${clean.slice(-2)}`;
}

/**
 * Counts how many student learning records / keys exist on this browser device.
 */
export function inspectOnDeviceStudentData(): {
  totalKeys: number;
  journalBuckets: number;
} {
  if (typeof window === 'undefined') return { totalKeys: 0, journalBuckets: 0 };
  let totalKeys = 0;
  let journalBuckets = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i) || '';
      if (
        k.startsWith('exam_app_') ||
        k.startsWith('diem10_') ||
        k.startsWith('vatli12_') ||
        k.startsWith('student_')
      ) {
        totalKeys++;
        if (k.includes('journal') || k.includes('history')) {
          journalBuckets++;
        }
      }
    }
  } catch {
    return { totalKeys: 0, journalBuckets: 0 };
  }
  return { totalKeys, journalBuckets };
}

/**
 * Removes all student personal data, cached draft profiles, learning history,
 * mastered theory progress, solved labs, and daily streak from this device.
 */
export function wipeStudentLocalData(): number {
  if (typeof window === 'undefined') return 0;
  let removed = 0;
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i) || '';
      if (
        k.startsWith('exam_app_') ||
        k.startsWith('diem10_') ||
        k.startsWith('vatli12_') ||
        k.startsWith('student_')
      ) {
        keysToDelete.push(k);
      }
    }
    keysToDelete.forEach((k) => {
      window.localStorage.removeItem(k);
      removed++;
    });
    window.dispatchEvent(new Event(PRIVACY_UPDATED_EVENT));
  } catch {
    // Ignore storage removal errors
  }
  return removed;
}
