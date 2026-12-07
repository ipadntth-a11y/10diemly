export const EXAM_PHOTO_MAX_DIMENSION = 1200;
export const EXAM_PHOTO_MAX_BYTES = 500 * 1024;
const AI_TARGET_MAX_BYTES = 460 * 1024; // Safety margin strictly < 500 KB
const STORAGE_TARGET_MAX_CHARS = 185_000; // ~138 KB binary for fast Firestore writes

export interface CompressedExamImage {
  aiBase64: string;
  aiMimeType: string;
  storageDataUrl: string;
  width?: number;
  height?: number;
  aiByteSize?: number;
  storageByteSize?: number;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  if (!dataUrl) return 0;
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  if (!b64) return 0;
  let padding = 0;
  if (b64.endsWith('==')) padding = 2;
  else if (b64.endsWith('=')) padding = 1;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

export function computeScaledDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxDimension: number = EXAM_PHOTO_MAX_DIMENSION
): { width: number; height: number } {
  let width = Math.max(1, Math.round(naturalWidth || 1));
  let height = Math.max(1, Math.round(naturalHeight || 1));

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDimension) / width));
      width = maxDimension;
    } else {
      width = Math.max(1, Math.round((width * maxDimension) / height));
      height = maxDimension;
    }
  }

  return { width, height };
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể xử lý dữ liệu ảnh.'));
    img.src = dataUrl;
  });
}

function renderResizedJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): { dataUrl: string; width: number; height: number } {
  const { width, height } = computeScaledDimensions(
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    maxDimension
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width,
    height,
  };
}

/**
 * Downscales an existing image data URL so its base64 length fits within `maxChars`
 * and stays <= 1200px JPEG (< 500 KB) for reliable Firestore & AI payload delivery.
 */
export async function recompressDataUrlToBudget(
  dataUrl: string,
  maxChars: number
): Promise<string> {
  if (!dataUrl || dataUrl.length <= maxChars) return dataUrl;
  try {
    const img = await loadImageFromDataUrl(dataUrl);
    const steps: [number, number][] = [
      [1000, 0.64],
      [820, 0.56],
      [680, 0.50],
      [540, 0.44],
      [420, 0.40],
      [320, 0.36],
      [240, 0.32],
    ];
    let candidate = dataUrl;
    for (const [dim, q] of steps) {
      candidate = renderResizedJpeg(img, dim, q).dataUrl;
      if (candidate.length <= maxChars) return candidate;
    }
    return candidate;
  } catch {
    return dataUrl;
  }
}

/**
 * Compresses every captured/uploaded essay photo directly in the browser to:
 * - Max dimension: 1200px
 * - Format: JPEG
 * - Payload size: strictly < 500 KB (for AI) + compact Firestore copy (~90-140 KB)
 */
export async function compressExamPhoto(file: File): Promise<CompressedExamImage> {
  const img = await loadImageElement(file);

  const aiSteps: [number, number][] = [
    [EXAM_PHOTO_MAX_DIMENSION, 0.80],
    [EXAM_PHOTO_MAX_DIMENSION, 0.70],
    [EXAM_PHOTO_MAX_DIMENSION, 0.60],
    [1024, 0.56],
    [880, 0.50],
    [720, 0.44],
  ];

  let aiRendered = renderResizedJpeg(img, EXAM_PHOTO_MAX_DIMENSION, 0.80);
  for (const [dim, q] of aiSteps) {
    aiRendered = renderResizedJpeg(img, dim, q);
    if (estimateDataUrlBytes(aiRendered.dataUrl) <= AI_TARGET_MAX_BYTES) {
      break;
    }
  }

  const aiBase64 = aiRendered.dataUrl.split(',')[1] || '';

  const storageSteps: [number, number][] = [
    [1080, 0.68],
    [920, 0.58],
    [760, 0.52],
    [620, 0.46],
    [500, 0.40],
  ];

  let storageDataUrl = aiRendered.dataUrl;
  if (storageDataUrl.length > STORAGE_TARGET_MAX_CHARS) {
    for (const [dim, q] of storageSteps) {
      storageDataUrl = renderResizedJpeg(img, dim, q).dataUrl;
      if (storageDataUrl.length <= STORAGE_TARGET_MAX_CHARS) {
        break;
      }
    }
  }

  return {
    aiBase64,
    aiMimeType: 'image/jpeg',
    storageDataUrl,
    width: aiRendered.width,
    height: aiRendered.height,
    aiByteSize: estimateDataUrlBytes(aiRendered.dataUrl),
    storageByteSize: estimateDataUrlBytes(storageDataUrl),
  };
}
