import { calculateScaledDimensions } from './logic';

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
}

/**
 * Downscales and compresses an uploaded image file on the client before storing
 * in state / localStorage / sync payload so mobile browsers stay lightweight.
 */
export function compressImageFileToDataUrl(
  file: File,
  options: CompressImageOptions = {}
): Promise<string> {
  const { maxDimension = 1200, quality = 0.85 } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Dữ liệu ảnh trống.'));
        return;
      }

      // Skip canvas re-encoding for SVG or tiny images (< 120KB)
      if (file.type === 'image/svg+xml' || file.size < 120 * 1024) {
        resolve(rawDataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          const { width, height } = calculateScaledDimensions(
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            maxDimension
          );
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const outputMime =
            file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
          const compressed = canvas.toDataURL(outputMime, quality);
          resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
