export const GUEST_PROFILE_STORAGE_KEY = 'diem10_guest_profile_v1';

export interface GuestProfile {
  name: string;
  classOrSchool: string;
  createdAt: string;
}

export function buildGuestLocalStudentUid(profile?: GuestProfile | null): string {
  const raw = `${profile?.name || 'khach'}_${profile?.classOrSchool || 'tu_do'}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `guest_local_${raw || 'khach'}`;
}

export function readGuestProfile(): GuestProfile | null {
  try {
    const raw = window.localStorage.getItem(GUEST_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestProfile>;
    if (!parsed || typeof parsed.name !== 'string') return null;
    const trimmedName = parsed.name.trim();
    return {
      name:
        !trimmedName || trimmedName === 'Khách Vật lí'
          ? 'Học viên tự do'
          : trimmedName,
      classOrSchool:
        typeof parsed.classOrSchool === 'string' && parsed.classOrSchool.trim()
          ? parsed.classOrSchool.trim()
          : 'Tự do',
      createdAt:
        typeof parsed.createdAt === 'string' && parsed.createdAt
          ? parsed.createdAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveGuestProfile(input: {
  name: string;
  classOrSchool: string;
}): GuestProfile {
  const trimmedName = input.name.trim().slice(0, 80);
  const profile: GuestProfile = {
    name:
      !trimmedName || trimmedName === 'Khách Vật lí'
        ? 'Học viên tự do'
        : trimmedName,
    classOrSchool: input.classOrSchool.trim().slice(0, 80) || 'Tự do',
    createdAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(GUEST_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues in private browsing
  }
  return profile;
}

export function clearGuestProfile(): void {
  try {
    window.localStorage.removeItem(GUEST_PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function buildGuestShareUrl(): string {
  try {
    const url = new URL(window.location.href);
    url.search = '?mode=guest';
    url.hash = '';
    return url.toString();
  } catch {
    return '/?mode=guest';
  }
}
