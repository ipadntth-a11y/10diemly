export type CustomLabKind = 'simulation' | 'virtual_lab';

export interface CustomVirtualLabRecord {
  id: string;
  kind?: CustomLabKind;
  shortTitle: string;
  title: string;
  tag: string;
  formula: string;
  description: string;
  fileName: string;
  htmlContent: string;
  createdAt: number;
}

export const CUSTOM_LABS_UPDATED_EVENT = 'diem10_custom_labs_updated';

export function normalizeCustomLabKind(
  record: Pick<CustomVirtualLabRecord, 'kind'>
): CustomLabKind {
  return record.kind === 'virtual_lab' ? 'virtual_lab' : 'simulation';
}

const DB_NAME = 'diem10_virtual_labs_db';
const STORE_NAME = 'custom_html_labs';
const FALLBACK_STORAGE_KEY = 'diem10_custom_html_labs_fallback_v1';

export function extractHtmlTitle(html: string, fallbackFileName: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (match && match[1]) {
    const cleaned = match[1].replace(/\s+/g, ' ').trim();
    if (cleaned.length > 0) {
      return cleaned.slice(0, 120);
    }
  }
  return (
    fallbackFileName
      .replace(/\.(html|htm)$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim() || 'Mô phỏng HTML tự thêm'
  );
}

function openLabsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function readFallbackStorage(): CustomVirtualLabRecord[] {
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomVirtualLabRecord[]) : [];
  } catch {
    return [];
  }
}

function writeFallbackStorage(items: CustomVirtualLabRecord[]): void {
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota error
  }
}

function notifyCustomLabsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CUSTOM_LABS_UPDATED_EVENT));
  }
}

export async function loadCustomVirtualLabs(): Promise<CustomVirtualLabRecord[]> {
  try {
    const db = await openLabsDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as CustomVirtualLabRecord[]) : [];
        rows.sort((a, b) => b.createdAt - a.createdAt);
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readFallbackStorage().sort((a, b) => b.createdAt - a.createdAt);
  }
}

export async function saveCustomVirtualLab(record: CustomVirtualLabRecord): Promise<void> {
  try {
    const db = await openLabsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const existing = readFallbackStorage().filter((x) => x.id !== record.id);
    writeFallbackStorage([record, ...existing]);
  }
  notifyCustomLabsUpdated();
}

export async function deleteCustomVirtualLab(id: string): Promise<void> {
  try {
    const db = await openLabsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const existing = readFallbackStorage().filter((x) => x.id !== id);
    writeFallbackStorage(existing);
  }
  notifyCustomLabsUpdated();
}
