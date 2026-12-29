import { BOARD_HEIGHT, BOARD_WIDTH } from './layoutEngine';

export interface CapturedSceneImage {
  mimeType: 'image/jpeg';
  data: string; // base64 without data: prefix
  width: number;
  height: number;
}

/**
 * Lazy-loads `html-to-image` and captures the given chalkboard SVG container
 * as a compact JPEG base64 screenshot for Gemma 4 visual critique.
 * Falls back cleanly to direct SVG->Canvas rasterization if font inlining fails.
 */
export async function captureSceneContainerAsJpeg(
  containerEl: HTMLElement,
): Promise<CapturedSceneImage> {
  try {
    const htmlToImage = await import('html-to-image');
    const dataUrl = await htmlToImage.toJpeg(containerEl, {
      quality: 0.78,
      pixelRatio: 1,
      backgroundColor: '#2C4A3E',
      skipFonts: true,
      cacheBust: false,
    });
    const base64 = dataUrl.split(',')[1] ?? '';
    if (base64.length > 64) {
      return {
        mimeType: 'image/jpeg',
        data: base64,
        width: BOARD_WIDTH,
        height: BOARD_HEIGHT,
      };
    }
  } catch {
    // Fall through to SVG serialization fallback
  }

  // Fallback: serialize SVG directly onto canvas
  const svgEl = containerEl.querySelector('svg');
  if (!svgEl) {
    throw new Error('Could not find scene SVG to capture.');
  }

  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(svgEl);
  if (!svgString.includes('xmlns="http://www.w3.org/2000/svg"')) {
    svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('SVG rasterization failed.'));
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = BOARD_WIDTH;
    canvas.height = BOARD_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.fillStyle = '#2C4A3E';
    ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    ctx.drawImage(img, 0, 0, BOARD_WIDTH, BOARD_HEIGHT);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    return {
      mimeType: 'image/jpeg',
      data: dataUrl.split(',')[1] ?? '',
      width: BOARD_WIDTH,
      height: BOARD_HEIGHT,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
