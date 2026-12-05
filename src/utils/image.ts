import { calculateScaledDimensions, isAllowedRasterImageFile } from './logic';

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
  maxDataUrlLength?: number;
}

const DEFAULT_MAX_DATA_URL_LENGTH = 850_000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Dữ liệu ảnh trống.'));
        return;
      }
      resolve(rawDataUrl);
    };
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Không thể giải mã tệp ảnh này.'));
    img.onload = () => resolve(img);
    img.src = src;
  });
}

/**
 * Downscales and compresses an uploaded raster image file on the client before storing
 * in state / localStorage / Supabase so payloads stay valid and never get silently truncated.
 */
export async function compressImageFileToDataUrl(
  file: File,
  options: CompressImageOptions = {}
): Promise<string> {
  const {
    maxDimension = 1200,
    quality = 0.85,
    maxDataUrlLength = DEFAULT_MAX_DATA_URL_LENGTH,
  } = options;

  if (!isAllowedRasterImageFile(file)) {
    throw new Error('Chỉ hỗ trợ tệp ảnh JPG, PNG, WebP hoặc GIF (không nhận SVG).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  if (/^data:image\/svg\+xml/i.test(rawDataUrl)) {
    throw new Error('Không hỗ trợ định dạng SVG. Vui lòng chọn ảnh JPG, PNG, WebP hoặc GIF.');
  }

  // Keep small raster files or small animated GIFs untouched if already well within DB limits
  if ((file.type === 'image/gif' || file.size < 120 * 1024) && rawDataUrl.length <= maxDataUrlLength) {
    return rawDataUrl;
  }

  const img = await loadImageElement(rawDataUrl).catch(() => null);
  if (!img) {
    if (rawDataUrl.length <= maxDataUrlLength) {
      return rawDataUrl;
    }
    throw new Error('Không thể xử lý ảnh dung lượng lớn. Vui lòng chọn ảnh nhẹ hơn.');
  }

  const preferredMimes =
    file.type === 'image/png' || file.type === 'image/webp'
      ? ['image/webp', 'image/jpeg']
      : ['image/jpeg'];
  const dimensionSteps = Array.from(
    new Set([maxDimension, 960, 720, 540, 420].filter((d) => d > 0 && d <= Math.max(maxDimension, 1200)))
  );
  const qualitySteps = Array.from(new Set([quality, 0.72, 0.58, 0.45]));

  let bestCandidate = rawDataUrl;

  for (const outputMime of preferredMimes) {
    for (const dim of dimensionSteps) {
      const { width, height } = calculateScaledDimensions(
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
        dim
      );
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      if (outputMime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);

      for (const q of qualitySteps) {
        try {
          const compressed = canvas.toDataURL(outputMime, q);
          if (compressed && compressed.length < bestCandidate.length) {
            bestCandidate = compressed;
          }
          if (bestCandidate.length <= maxDataUrlLength) {
            return bestCandidate;
          }
        } catch {
          // try next step
        }
      }
    }
  }

  if (bestCandidate.length <= maxDataUrlLength) {
    return bestCandidate;
  }

  throw new Error('Ảnh quá nặng sau khi nén, vui lòng chọn ảnh dung lượng nhỏ hơn.');
}
