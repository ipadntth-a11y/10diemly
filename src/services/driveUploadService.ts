export const GOOGLE_DRIVE_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwGCOek-bFvzFoKVlAhPbqX-X_cCeQICd78R1h1lmxkakWO62P1E67xjQTfOBv6tLQ/exec';

export interface DriveEssayUploadPayload {
  className: string;
  batchName: string;
  fileName: string;
  mimeType: string;
  base64: string;
}

export interface DriveEssayUploadResult {
  status: 'ok';
  fileUrl: string;
}

function stripVietnameseDiacritics(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function sanitizeDriveSegment(raw: string | undefined | null, fallback: string): string {
  const cleaned = stripVietnameseDiacritics(String(raw || ''))
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
  return (cleaned || fallback).slice(0, 60);
}

export function buildDriveBatchName(
  examCodeOrTitle?: string | null,
  fallback: string = 'BaiTap'
): string {
  return sanitizeDriveSegment(examCodeOrTitle, fallback).toUpperCase().slice(0, 50);
}

export function formatDriveTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(
    date.getHours()
  )}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

/**
 * Standard Drive file name:
 * [Lop]_[MaHS]_[TenHS]_[CauSo]_[Timestamp].jpg
 */
export function buildEssayDriveFileName(params: {
  className?: string | null;
  studentCode?: string | null;
  studentName?: string | null;
  questionLabel?: string | null;
  photoIndex?: number;
  date?: Date;
}): string {
  const lop = sanitizeDriveSegment(params.className, 'Lop');
  const maHs = sanitizeDriveSegment(params.studentCode, 'HS');
  const tenHs = sanitizeDriveSegment(params.studentName, 'HocSinh');
  const cauBase = sanitizeDriveSegment(params.questionLabel, 'Cau1');
  const cau = params.photoIndex && params.photoIndex > 1 ? `${cauBase}_A${params.photoIndex}` : cauBase;
  const ts = formatDriveTimestamp(params.date || new Date());
  return `${lop}_${maHs}_${tenHs}_${cau}_${ts}.jpg`;
}

export function isRemoteHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function parseGasUploadResponse(rawText: string): DriveEssayUploadResult {
  let parsed: { status?: string; fileUrl?: string; url?: string; error?: string; message?: string };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Google Drive Web App không trả về JSON hợp lệ.');
  }
  const url = String(parsed.fileUrl || parsed.url || '').trim();
  if (parsed.status === 'ok' && url && isRemoteHttpUrl(url)) {
    return { status: 'ok', fileUrl: url };
  }
  throw new Error(parsed.error || parsed.message || 'Không thể lưu ảnh lên Google Drive.');
}

/**
 * Permanently uploads a compressed JPEG (<= 1200px, quality 0.75) to the teacher's
 * Google Drive via Google Apps Script Web App.
 * Uses the Express proxy route first (avoids browser CORS preflight issues on GAS),
 * then falls back directly to GAS with text/plain Content-Type for static deploys.
 */
export async function uploadEssayPhotoToDrive(
  payload: DriveEssayUploadPayload
): Promise<DriveEssayUploadResult> {
  const normalizedPayload: DriveEssayUploadPayload = {
    className: sanitizeDriveSegment(payload.className, 'Lop'),
    batchName: buildDriveBatchName(payload.batchName, 'BaiTap'),
    fileName: payload.fileName.replace(/[^\w.-]/g, '_'),
    mimeType: payload.mimeType || 'image/jpeg',
    base64: String(payload.base64 || '')
      .replace(/^data:[^;]+;base64,/i, '')
      .trim(),
  };

  if (!normalizedPayload.base64) {
    throw new Error('Thiếu dữ liệu ảnh để tải lên Google Drive.');
  }

  // 1) Try same-origin server proxy first (cleanest redirect & CORS handling)
  try {
    const proxyRes = await fetch('/api/drive/upload-essay-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(normalizedPayload),
    });
    if (proxyRes.ok) {
      const text = await proxyRes.text();
      return parseGasUploadResponse(text);
    }
    // If proxy exists and returned an explicit error (not 404 static host), surface it after fallback check
    if (proxyRes.status !== 404 && proxyRes.status !== 405) {
      const errText = await proxyRes.text().catch(() => '');
      console.warn('[driveUpload] Proxy error, trying direct GAS fallback:', proxyRes.status, errText);
    }
  } catch (err) {
    console.warn('[driveUpload] Proxy unreachable, trying direct GAS fallback:', err);
  }

  // 2) Fallback: direct POST to Google Apps Script using text/plain to bypass CORS OPTIONS preflight
  const directRes = await fetch(GOOGLE_DRIVE_APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(normalizedPayload),
  });
  if (!directRes.ok) {
    throw new Error(`Google Drive phản hồi lỗi HTTP ${directRes.status}.`);
  }
  const directText = await directRes.text();
  return parseGasUploadResponse(directText);
}
