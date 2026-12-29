export type NotebookShapeKind =
  | 'rect'
  | 'rounded'
  | 'diamond'
  | 'circle'
  | 'arrow'
  | 'connector'
  | 'sticky';

export interface NotebookShape {
  id: string;
  kind: NotebookShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  text: string;
  fill: string;
  stroke: string;
  textColor: string;
}

export interface NotebookStroke {
  id: string;
  tool: 'pen' | 'highlighter' | 'eraser';
  color: string;
  strokeWidth: number;
  points: number[];
}

export interface NotebookCanvasState {
  shapes: NotebookShape[];
  strokes: NotebookStroke[];
}

/** Stitch palette inks ONLY (zero neon, lime, or orange). */
export const STITCH_NOTEBOOK_INKS = [
  { hex: '#143B3D', label: 'Deep Teal Ink' },
  { hex: '#004C4F', label: 'Primary Teal Ink' },
  { hex: '#426655', label: 'Sage Green Ink' },
  { hex: '#316387', label: 'Pastel Blue Ink' },
  { hex: '#D9BC94', label: 'Wood Desk Ink' },
  { hex: '#F3E3B4', label: 'Butter Yellow Ink' },
  { hex: '#B33A3A', label: 'Warm Crimson Ink' },
] as const;

export function makeEmptyCanvasState(): NotebookCanvasState {
  return { shapes: [], strokes: [] };
}

export function makeStarterBiologyCanvas(): NotebookCanvasState {
  return {
    shapes: [
      {
        id: 's_sun',
        kind: 'rounded',
        x: 36,
        y: 36,
        width: 176,
        height: 64,
        rotation: 0,
        text: 'Sunlight + Water',
        fill: '#D7EDE0',
        stroke: '#426655',
        textColor: '#1A3B2B',
      },
      {
        id: 's_arr',
        kind: 'arrow',
        x: 222,
        y: 68,
        width: 72,
        height: 24,
        rotation: 0,
        text: '',
        fill: '#143B3D',
        stroke: '#143B3D',
        textColor: '#143B3D',
      },
      {
        id: 's_chl',
        kind: 'circle',
        x: 312,
        y: 28,
        width: 152,
        height: 80,
        rotation: 0,
        text: 'Chloroplast',
        fill: '#DBEAF7',
        stroke: '#316387',
        textColor: '#0D3552',
      },
      {
        id: 's_tip',
        kind: 'sticky',
        x: 520,
        y: 196,
        width: 196,
        height: 112,
        rotation: 0,
        text: 'Tip: Remember 80% pass mark for the Checkpoint Test!',
        fill: '#F3E3B4',
        stroke: '#C9D3D0',
        textColor: '#3B2F0E',
      },
    ],
    strokes: [],
  };
}

export function parseCanvasJson(raw?: string): NotebookCanvasState {
  if (!raw) return makeEmptyCanvasState();
  try {
    const parsed = JSON.parse(raw) as Partial<NotebookCanvasState>;
    return {
      shapes: Array.isArray(parsed.shapes) ? parsed.shapes : [],
      strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
    };
  } catch {
    return makeEmptyCanvasState();
  }
}
