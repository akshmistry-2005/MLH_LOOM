import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_BASE64_CHARS,
  type AllowedImageMimeType,
} from '@loom/shared';

export interface DownscaledImageResult {
  mimeType: AllowedImageMimeType;
  data: string; // base64 without data: prefix
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  previewDataUrl: string;
  approxBytes: number;
}

const DEFAULT_MAX_EDGE = 1600;
const MAX_UPLOAD_FILE_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression limit

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image file. Please try a JPG, PNG, or WebP photo.'));
    };
    img.src = url;
  });
}

/**
 * Downscales an uploaded textbook photo to max ~1600px on its longest edge
 * so Gemma 4 OCR is fast and stays well under Worker payload limits.
 */
export async function downscaleImageFile(
  file: File,
  maxEdge = DEFAULT_MAX_EDGE,
): Promise<DownscaledImageResult> {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as AllowedImageMimeType)) {
    throw new Error('Please choose a JPG, PNG, or WebP image file.');
  }
  if (file.size > MAX_UPLOAD_FILE_BYTES) {
    throw new Error('That image is over 15 MB. Please pick a smaller photo.');
  }

  const img = await loadImageFromFile(file);
  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;

  const scale = Math.min(1, maxEdge / Math.max(originalWidth, originalHeight));
  const targetWidth = Math.max(1, Math.round(originalWidth * scale));
  const targetHeight = Math.max(1, Math.round(originalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable to resize this image.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const outputMime: AllowedImageMimeType =
    file.type === 'image/png' ? 'image/jpeg' : (file.type as AllowedImageMimeType);

  let quality = 0.85;
  let dataUrl = canvas.toDataURL(outputMime, quality);
  let base64 = dataUrl.split(',')[1] ?? '';

  // Step down quality gently if still above Worker base64 cap
  while (base64.length > MAX_IMAGE_BASE64_CHARS && quality > 0.45) {
    quality -= 0.15;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    base64 = dataUrl.split(',')[1] ?? '';
  }

  if (base64.length > MAX_IMAGE_BASE64_CHARS) {
    throw new Error('Even after resizing, that image is too large. Please crop it slightly.');
  }

  return {
    mimeType: dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
    data: base64,
    width: targetWidth,
    height: targetHeight,
    originalWidth,
    originalHeight,
    previewDataUrl: dataUrl,
    approxBytes: Math.round((base64.length * 3) / 4),
  };
}

/**
 * Generates a small crisp sample textbook image on canvas for one-click OCR testing.
 */
export function createSampleTextbookImage(textLines: string[]): DownscaledImageResult {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle textbook margin + ruled lines
  ctx.strokeStyle = '#C9D3D0';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

  ctx.fillStyle = '#004C4F';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Chapter 7: The Water Cycle', 64, 96);

  ctx.fillStyle = '#143B3D';
  ctx.font = '26px Georgia, serif';
  textLines.forEach((line, i) => {
    ctx.fillText(line, 64, 160 + i * 48);
  });

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const data = dataUrl.split(',')[1] ?? '';

  return {
    mimeType: 'image/jpeg',
    data,
    width: canvas.width,
    height: canvas.height,
    originalWidth: canvas.width,
    originalHeight: canvas.height,
    previewDataUrl: dataUrl,
    approxBytes: Math.round((data.length * 3) / 4),
  };
}
