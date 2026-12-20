export const EXAM_PHOTO_MAX_DIMENSION = 800;
export const EXAM_PHOTO_MAX_BYTES = 100 * 1024;
const AI_TARGET_MAX_BYTES = 95 * 1024; // Safety margin strictly < 100 KB
const STORAGE_TARGET_MAX_CHARS = 132_000; // Strictly < 100 KB binary in Firestore

export interface CompressExamPhotoOptions {
  grayscale?: boolean;
  maxDimension?: number;
  maxBytes?: number;
}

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

/**
 * Converts RGBA pixels in-place to high-contrast grayscale so handwritten
 * pen strokes pop cleanly against paper while slashing JPEG file size.
 */
function applyGrayscaleContrastToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  try {
    const imageData = ctx.getImageData(0, 0, width, height);
    const d = imageData.data;
    const contrast = 1.24;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      // Slight brightening (+4 offset) keeps paper clean white while sharpening dark ink
      const boosted = Math.min(255, Math.max(0, Math.round((lum - 128) * contrast + 132)));
      d[i] = boosted;
      d[i + 1] = boosted;
      d[i + 2] = boosted;
    }
    ctx.putImageData(imageData, 0, 0);
  } catch {
    // Fallback silently if canvas pixel buffer cannot be read
  }
}

function renderResizedJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number,
  grayscale: boolean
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
  if (grayscale) {
    applyGrayscaleContrastToCanvas(ctx, canvas.width, canvas.height);
  }
  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width,
    height,
  };
}

/**
 * Downscales an existing image data URL so its base64 length fits within `maxChars`
 * and stays <= 800px grayscale JPEG (< 100 KB) for lean Firestore & AI delivery.
 */
export async function recompressDataUrlToBudget(
  dataUrl: string,
  maxChars: number = STORAGE_TARGET_MAX_CHARS
): Promise<string> {
  if (!dataUrl || dataUrl.length <= maxChars) return dataUrl;
  try {
    const img = await loadImageFromDataUrl(dataUrl);
    const steps: [number, number][] = [
      [800, 0.60],
      [720, 0.50],
      [640, 0.44],
      [540, 0.38],
      [440, 0.34],
      [340, 0.30],
      [260, 0.28],
    ];
    let candidate = dataUrl;
    for (const [dim, q] of steps) {
      candidate = renderResizedJpeg(img, dim, q, true).dataUrl;
      if (candidate.length <= maxChars) return candidate;
    }
    return candidate;
  } catch {
    return dataUrl;
  }
}

/**
 * Compresses every captured/uploaded essay photo directly in the browser to:
 * - Grayscale with subtle contrast boost (crisp handwriting legibility)
 * - Max dimension: 800px
 * - Format: JPEG
 * - Payload size: strictly < 100 KB
 */
export async function compressExamPhoto(
  file: File,
  options: CompressExamPhotoOptions = {}
): Promise<CompressedExamImage> {
  const grayscale = options.grayscale !== false;
  const maxDim = options.maxDimension ?? EXAM_PHOTO_MAX_DIMENSION;
  const maxBytes = options.maxBytes ?? AI_TARGET_MAX_BYTES;
  const img = await loadImageElement(file);

  const steps: [number, number][] = [
    [maxDim, 0.72],
    [maxDim, 0.60],
    [maxDim, 0.50],
    [Math.min(maxDim, 720), 0.45],
    [Math.min(maxDim, 640), 0.40],
    [Math.min(maxDim, 540), 0.36],
    [Math.min(maxDim, 440), 0.32],
    [Math.min(maxDim, 360), 0.28],
  ];

  let rendered = renderResizedJpeg(img, maxDim, 0.72, grayscale);
  for (const [dim, q] of steps) {
    rendered = renderResizedJpeg(img, dim, q, grayscale);
    if (
      estimateDataUrlBytes(rendered.dataUrl) <= maxBytes &&
      (grayscale ? rendered.dataUrl.length <= STORAGE_TARGET_MAX_CHARS : true)
    ) {
      break;
    }
  }

  const aiBase64 = rendered.dataUrl.split(',')[1] || '';
  const byteSize = estimateDataUrlBytes(rendered.dataUrl);

  return {
    aiBase64,
    aiMimeType: 'image/jpeg',
    storageDataUrl: rendered.dataUrl,
    width: rendered.width,
    height: rendered.height,
    aiByteSize: byteSize,
    storageByteSize: byteSize,
  };
}

export const DRIVE_PHOTO_MAX_DIMENSION = 1200;
export const DRIVE_PHOTO_JPEG_QUALITY = 0.75;

/**
 * Compresses an original handwritten essay photo for permanent Google Drive archiving:
 * - Max dimension: 1200px
 * - Format: JPEG (quality 0.75, full color preserved for teacher review)
 */
export async function compressPhotoForDrive(
  file: File
): Promise<{
  base64: string;
  mimeType: string;
  dataUrl: string;
  width: number;
  height: number;
  byteSize: number;
}> {
  const img = await loadImageElement(file);
  const rendered = renderResizedJpeg(
    img,
    DRIVE_PHOTO_MAX_DIMENSION,
    DRIVE_PHOTO_JPEG_QUALITY,
    false
  );
  const base64 = rendered.dataUrl.split(',')[1] || '';
  return {
    base64,
    mimeType: 'image/jpeg',
    dataUrl: rendered.dataUrl,
    width: rendered.width,
    height: rendered.height,
    byteSize: estimateDataUrlBytes(rendered.dataUrl),
  };
}

