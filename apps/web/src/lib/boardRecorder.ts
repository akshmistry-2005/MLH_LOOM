import { BOARD_HEIGHT, BOARD_WIDTH } from './layoutEngine';

export interface ActiveBoardRecording {
  stop: () => Promise<Blob>;
}

/**
 * Records the live SVG chalkboard into a downloadable `.webm` clip using
 * Canvas `captureStream` + `MediaRecorder`.
 */
export function startBoardWebmRecording(getSvgEl: () => SVGSVGElement | null): ActiveBoardRecording {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('WebM recording is not supported in this browser.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = BOARD_WIDTH;
  canvas.height = BOARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable for recording.');
  }

  const stream = canvas.captureStream(12);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: Blob[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  let stopped = false;
  let busyFrame = false;

  const paintFrame = () => {
    if (stopped || busyFrame) return;
    const svg = getSvgEl();
    if (!svg) return;
    busyFrame = true;

    const serializer = new XMLSerializer();
    let svgText = serializer.serializeToString(svg);
    if (!svgText.includes('xmlns="http://www.w3.org/2000/svg"')) {
      svgText = svgText.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#2C4A3E';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      busyFrame = false;
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      busyFrame = false;
    };
    img.src = url;
  };

  paintFrame();
  const intervalId = window.setInterval(paintFrame, 250);
  recorder.start(500);

  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        stopped = true;
        window.clearInterval(intervalId);
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          resolve(new Blob(chunks, { type: mimeType }));
        };
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          resolve(new Blob(chunks, { type: mimeType }));
        }
      }),
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
