import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface LoadedPdfHandle {
  numPages: number;
  renderPageImage: (
    pageNumber: number,
    scale?: number
  ) => Promise<{ dataUrl: string; width: number; height: number; aspectRatio: number }>;
  destroy: () => Promise<void>;
}

function resolveFetchUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  if (/^https:\/\//i.test(trimmed)) {
    return `/api/pdf-proxy?url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}

export async function loadPdfFromSource(source: {
  file?: File;
  dataUrl?: string;
  url?: string;
}): Promise<LoadedPdfHandle> {
  let bytes: Uint8Array;
  if (source.file) {
    const buf = await source.file.arrayBuffer();
    bytes = new Uint8Array(buf);
  } else if (source.dataUrl && source.dataUrl.startsWith('data:')) {
    const res = await fetch(source.dataUrl);
    bytes = new Uint8Array(await res.arrayBuffer());
  } else if (source.url) {
    const target = resolveFetchUrl(source.url);
    const res = await fetch(target);
    if (!res.ok) {
      throw new Error(`Không tải được file PDF (HTTP ${res.status}).`);
    }
    bytes = new Uint8Array(await res.arrayBuffer());
  } else {
    throw new Error('Không có nguồn PDF hợp lệ.');
  }

  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdfDoc = await loadingTask.promise;
  const pageCache = new Map<
    string,
    { dataUrl: string; width: number; height: number; aspectRatio: number }
  >();

  return {
    numPages: pdfDoc.numPages,
    async renderPageImage(pageNumber: number, scale = 1.65) {
      const safePage = Math.max(1, Math.min(pdfDoc.numPages, Math.floor(pageNumber)));
      const cacheKey = `${safePage}@${scale.toFixed(2)}`;
      const cached = pageCache.get(cacheKey);
      if (cached) return cached;

      const page = await pdfDoc.getPage(safePage);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Trình duyệt không hỗ trợ canvas 2D để hiển thị PDF.');
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      const result = {
        dataUrl,
        width: canvas.width,
        height: canvas.height,
        aspectRatio: canvas.width / Math.max(1, canvas.height),
      };
      if (pageCache.size > 24) {
        const firstKey = pageCache.keys().next().value;
        if (firstKey) pageCache.delete(firstKey);
      }
      pageCache.set(cacheKey, result);
      return result;
    },
    async destroy() {
      pageCache.clear();
      const docAny = pdfDoc as unknown as {
        destroy?: () => Promise<void>;
        cleanup?: (keepLoadedFonts?: boolean) => Promise<void>;
      };
      if (typeof docAny.destroy === 'function') {
        await docAny.destroy();
      } else if (typeof docAny.cleanup === 'function') {
        await docAny.cleanup();
      }
    },
  };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được file PDF.'));
    reader.readAsDataURL(file);
  });
}
