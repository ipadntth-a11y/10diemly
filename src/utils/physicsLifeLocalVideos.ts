const DB_NAME = 'diem10_physics_life_videos_v1';
const STORE_NAME = 'videos';

function openVideoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalPhysicsVideoBlob(videoId: string, blob: Blob): Promise<void> {
  try {
    const db = await openVideoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, videoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.warn('Could not save local video blob to IndexedDB:', err);
  }
}

export async function loadLocalPhysicsVideoBlob(videoId: string): Promise<Blob | null> {
  try {
    const db = await openVideoDb();
    const result = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(videoId);
      req.onsuccess = () => resolve((req.result as Blob | undefined) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteLocalPhysicsVideoBlob(videoId: string): Promise<void> {
  try {
    const db = await openVideoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(videoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage cleanup error
  }
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const host = u.hostname.toLowerCase();
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host)) {
      return null;
    }
    let id = '';
    if (host === 'youtu.be') {
      id = u.pathname.replace(/^\//, '').split('/')[0] || '';
    } else if (
      u.pathname.startsWith('/shorts/') ||
      u.pathname.startsWith('/embed/') ||
      u.pathname.startsWith('/live/')
    ) {
      id = u.pathname.split('/')[2] || '';
    } else {
      id = u.searchParams.get('v') || '';
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  opts?: { startSec?: number; autoplay?: boolean }
): string {
  const params = new URLSearchParams({
    enablejsapi: '1',
    rel: '0',
    modestbranding: '1',
  });
  if (opts?.startSec && opts.startSec > 0) {
    params.set('start', String(Math.floor(opts.startSec)));
  }
  if (opts?.autoplay) {
    params.set('autoplay', '1');
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function buildYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export function sanitizeVideoHttpUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      return u.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function formatSecondsMmSs(sec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export async function extractVideoKeyframesFromFile(
  file: File,
  maxFrames = 6
): Promise<{
  durationSec: number;
  frames: Array<{ timestampSec: number; base64: string; mimeType: 'image/jpeg' }>;
}> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('Hết thời gian đọc tệp video.')), 12000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('Trình duyệt không giải mã được định dạng video này.'));
      };
    });

    const durationSec = Math.max(
      1,
      Math.round(Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 60)
    );
    const frameCount = Math.max(2, Math.min(maxFrames, 8));
    const width = 480;
    const ratio = video.videoWidth > 0 && video.videoHeight > 0 ? video.videoHeight / video.videoWidth : 9 / 16;
    const height = Math.max(200, Math.min(640, Math.round(width * ratio)));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const frames: Array<{ timestampSec: number; base64: string; mimeType: 'image/jpeg' }> = [];

    if (ctx) {
      for (let i = 0; i < frameCount; i += 1) {
        const ts = Math.max(
          0.5,
          Math.min(Math.max(1, durationSec - 0.5), ((i + 0.5) / frameCount) * durationSec)
        );
        await new Promise<void>((resolve) => {
          const seekTimer = window.setTimeout(resolve, 2500);
          video.onseeked = () => {
            window.clearTimeout(seekTimer);
            resolve();
          };
          try {
            video.currentTime = ts;
          } catch {
            window.clearTimeout(seekTimer);
            resolve();
          }
        });
        try {
          ctx.drawImage(video, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
          const b64 = dataUrl.split(',')[1] || '';
          if (b64 && b64.length < 900_000) {
            frames.push({
              timestampSec: Math.round(ts),
              base64: b64,
              mimeType: 'image/jpeg',
            });
          }
        } catch {
          // Skip frame if tainted/unavailable
        }
      }
    }

    return { durationSec, frames };
  } finally {
    video.src = '';
    URL.revokeObjectURL(objectUrl);
  }
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const b64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(b64 || '');
    };
    reader.onerror = () => reject(reader.error || new Error('Không đọc được tệp video.'));
    reader.readAsDataURL(file);
  });
}
