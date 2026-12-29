import type { SceneElement } from '@loom/shared';

export const BOARD_WIDTH = 800;
export const BOARD_HEIGHT = 420;
const PADDING_X = 44;
const PADDING_TOP = 64;
const PADDING_BOTTOM = 44;

export interface LaidOutElement {
  element: SceneElement;
  cx: number;
  cy: number;
  w: number;
  h: number;
  lines: string[];
  subLines: string[];
  fontSize: number;
  subFontSize: number;
}

/** Word-wrap text into crisp chalk lines fitting inside maxWidth px. */
export function wrapChalkText(text: string, maxWidth: number, fontSize: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const approxCharWidth = fontSize * 0.52;
  const maxChars = Math.max(8, Math.floor((maxWidth - 18) / approxCharWidth));

  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function isRectKind(kind: SceneElement['kind']): boolean {
  return kind === 'box' || kind === 'card' || kind === 'circle';
}

/**
 * Deterministic layout engine:
 * 1. Converts 0..100 grid coords to SVG viewBox pixels.
 * 2. Wraps text, auto-resizes boxes/cards to prevent text clipping.
 * 3. Clamps every element inside chalkboard safe margins.
 * 4. Runs iterative anti-overlap nudging for rectangular/circular nodes.
 */
export function layoutSceneElements(elements: SceneElement[]): LaidOutElement[] {
  const items: LaidOutElement[] = elements.map((element) => {
    const cx = (element.x / 100) * BOARD_WIDTH;
    const cy = (element.y / 100) * BOARD_HEIGHT;
    const fontSize = element.kind === 'label' ? 18 : 17;
    const subFontSize = 14;

    const baseW = element.width ? (element.width / 100) * BOARD_WIDTH : element.kind === 'circle' ? 120 : 158;
    const w = clamp(baseW, 92, 260);
    const lines = wrapChalkText(element.text, w, fontSize);
    const subLines = element.subtext ? wrapChalkText(element.subtext, w, subFontSize) : [];

    const contentHeight =
      lines.length * (fontSize + 5) + subLines.length * (subFontSize + 4) + 22;
    const baseH = element.height ? (element.height / 100) * BOARD_HEIGHT : 74;
    const h = element.kind === 'circle'
      ? Math.max(w * 0.68, contentHeight)
      : clamp(Math.max(baseH, contentHeight), 56, 170);

    return {
      element,
      cx: isRectKind(element.kind)
        ? clamp(cx, PADDING_X + w / 2, BOARD_WIDTH - PADDING_X - w / 2)
        : clamp(cx, PADDING_X, BOARD_WIDTH - PADDING_X),
      cy: isRectKind(element.kind)
        ? clamp(cy, PADDING_TOP + h / 2, BOARD_HEIGHT - PADDING_BOTTOM - h / 2)
        : clamp(cy, PADDING_TOP, BOARD_HEIGHT - PADDING_BOTTOM),
      w,
      h,
      lines,
      subLines,
      fontSize,
      subFontSize,
    };
  });

  // Gentle anti-overlap nudging (up to 6 passes) for node-like elements
  const nodes = items.filter((item) => isRectKind(item.element.kind));
  const gap = 14;
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const overlapX = (a.w + b.w) / 2 + gap - Math.abs(b.cx - a.cx);
        const overlapY = (a.h + b.h) / 2 + gap - Math.abs(b.cy - a.cy);
        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          if (overlapX <= overlapY) {
            const dir = b.cx >= a.cx ? 1 : -1;
            const shift = overlapX / 2 + 1;
            a.cx = clamp(a.cx - dir * shift, PADDING_X + a.w / 2, BOARD_WIDTH - PADDING_X - a.w / 2);
            b.cx = clamp(b.cx + dir * shift, PADDING_X + b.w / 2, BOARD_WIDTH - PADDING_X - b.w / 2);
          } else {
            const dir = b.cy >= a.cy ? 1 : -1;
            const shift = overlapY / 2 + 1;
            a.cy = clamp(a.cy - dir * shift, PADDING_TOP + a.h / 2, BOARD_HEIGHT - PADDING_BOTTOM - a.h / 2);
            b.cy = clamp(b.cy + dir * shift, PADDING_TOP + b.h / 2, BOARD_HEIGHT - PADDING_BOTTOM - b.h / 2);
          }
        }
      }
    }
    if (!moved) break;
  }

  return items;
}

/** Build smooth quadratic SVG path connecting curve points in chalkboard plot coordinates. */
export function buildSmoothCurvePath(
  points: Array<{ x: number; y: number }>,
  plotRect: { left: number; top: number; width: number; height: number },
): string {
  if (points.length === 0) return '';
  const mapped = points.map((p) => ({
    px: plotRect.left + (p.x / 100) * plotRect.width,
    py: plotRect.top + (p.y / 100) * plotRect.height,
  }));
  if (mapped.length === 1) return `M ${mapped[0].px} ${mapped[0].py}`;

  let d = `M ${mapped[0].px.toFixed(1)} ${mapped[0].py.toFixed(1)}`;
  for (let i = 1; i < mapped.length; i++) {
    const prev = mapped[i - 1];
    const curr = mapped[i];
    const midX = (prev.px + curr.px) / 2;
    d += ` Q ${midX.toFixed(1)} ${prev.py.toFixed(1)} ${curr.px.toFixed(1)} ${curr.py.toFixed(1)}`;
  }
  return d;
}
