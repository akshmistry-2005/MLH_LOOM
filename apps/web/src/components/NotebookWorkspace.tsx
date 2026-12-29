import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Arrow as KonvaArrow,
  Ellipse,
  Group,
  Layer,
  Line,
  Rect,
  RegularPolygon,
  Stage,
  Text as KonvaText,
  Transformer,
} from 'react-konva';
import type Konva from 'konva';
import {
  STITCH_NOTEBOOK_INKS,
  type NotebookCanvasState,
  type NotebookShape,
  type NotebookShapeKind,
  type NotebookStroke,
} from '../lib/notebookTypes';

export type NotebookTool = 'select' | 'pen' | 'highlighter' | 'eraser';

export interface NotebookWorkspaceHandle {
  getCanvasDataUrl: () => string | null;
  addShape: (kind: NotebookShapeKind) => void;
  setTool: (tool: NotebookTool) => void;
  setInk: (hex: string) => void;
  undo: () => void;
  redo: () => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  toggleSnap: () => void;
  clearCanvas: () => void;
}

interface NotebookWorkspaceProps {
  typedText: string;
  onTypedTextChange: (val: string) => void;
  canvasState: NotebookCanvasState;
  onCanvasStateChange: (next: NotebookCanvasState) => void;
  compact?: boolean;
  /** External toolbar mode if controlled from sidebar */
  tool?: NotebookTool;
  onToolChange?: (t: NotebookTool) => void;
  ink?: string;
  onInkChange?: (hex: string) => void;
  snapEnabled?: boolean;
  onSnapChange?: (v: boolean) => void;
  showInlineToolbar?: boolean;
}

const GRID_SIZE = 12;
const snap = (v: number, enabled: boolean) => (enabled ? Math.round(v / GRID_SIZE) * GRID_SIZE : v);

const DEFAULT_SHAPE_STYLE: Record<
  NotebookShapeKind,
  { width: number; height: number; fill: string; stroke: string; textColor: string; text: string }
> = {
  rect: { width: 152, height: 64, fill: '#FFFDF8', stroke: '#C9D3D0', textColor: '#143B3D', text: 'Box' },
  rounded: { width: 160, height: 64, fill: '#D7EDE0', stroke: '#426655', textColor: '#1A3B2B', text: 'Concept' },
  diamond: { width: 120, height: 120, fill: '#DBEAF7', stroke: '#316387', textColor: '#0D3552', text: 'Decision?' },
  circle: { width: 138, height: 82, fill: '#D2EFF0', stroke: '#004C4F', textColor: '#003739', text: 'Idea' },
  arrow: { width: 110, height: 26, fill: '#143B3D', stroke: '#143B3D', textColor: '#143B3D', text: '' },
  connector: { width: 120, height: 12, fill: '#3E5D5F', stroke: '#3E5D5F', textColor: '#3E5D5F', text: '' },
  sticky: { width: 176, height: 108, fill: '#F3E3B4', stroke: '#C9D3D0', textColor: '#3B2F0E', text: 'Double-click to edit' },
};

export const NotebookWorkspace = forwardRef<NotebookWorkspaceHandle, NotebookWorkspaceProps>(
  function NotebookWorkspace(
    {
      typedText,
      onTypedTextChange,
      canvasState,
      onCanvasStateChange,
      compact = false,
      tool: controlledTool,
      onToolChange,
      ink: controlledInk,
      onInkChange,
      snapEnabled: controlledSnap,
      onSnapChange,
      showInlineToolbar = false,
    },
    ref,
  ) {
    const [localTool, setLocalTool] = useState<NotebookTool>('select');
    const [localInk, setLocalInk] = useState<string>(STITCH_NOTEBOOK_INKS[0].hex);
    const [localSnap, setLocalSnap] = useState(true);

    const tool = controlledTool ?? localTool;
    const setTool = (t: NotebookTool) => {
      setLocalTool(t);
      onToolChange?.(t);
    };
    const ink = controlledInk ?? localInk;
    const setInk = (c: string) => {
      setLocalInk(c);
      onInkChange?.(c);
    };
    const snapOn = controlledSnap ?? localSnap;
    const setSnapOn = (v: boolean) => {
      setLocalSnap(v);
      onSnapChange?.(v);
    };

    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingValue, setEditingValue] = useState('');
    const [history, setHistory] = useState<NotebookCanvasState[]>([]);
    const [redoStack, setRedoStack] = useState<NotebookCanvasState[]>([]);

    const wrapRef = useRef<HTMLDivElement | null>(null);
    const stageRef = useRef<Konva.Stage | null>(null);
    const trRef = useRef<Konva.Transformer | null>(null);
    const drawingRef = useRef(false);
    const activeStrokeIdRef = useRef<string | null>(null);
    const [stageSize, setStageSize] = useState({ width: 760, height: compact ? 290 : 380 });

    // Responsive stage sizing
    useEffect(() => {
      const el = wrapRef.current;
      if (!el) return;
      const update = () => {
        const w = Math.max(260, Math.floor(el.clientWidth));
        setStageSize({ width: w, height: compact ? 290 : 380 });
      };
      update();
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, [compact]);

    // Attach Konva Transformer to selected shape node
    useEffect(() => {
      const tr = trRef.current;
      const stage = stageRef.current;
      if (!tr || !stage) return;
      if (!selectedId || tool !== 'select') {
        tr.nodes([]);
        tr.getLayer()?.batchDraw();
        return;
      }
      const node = stage.findOne(`#${selectedId}`);
      if (node) {
        tr.nodes([node]);
      } else {
        tr.nodes([]);
      }
      tr.getLayer()?.batchDraw();
    }, [selectedId, canvasState.shapes, tool]);

    // Keyboard delete shortcut when a shape is selected and not editing text
    useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        if (editingId) return;
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
          e.preventDefault();
          commitChange({
            ...canvasState,
            shapes: canvasState.shapes.filter((s) => s.id !== selectedId),
          });
          setSelectedId(null);
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    });

    function commitChange(next: NotebookCanvasState) {
      setHistory((prev) => [...prev.slice(-24), canvasState]);
      setRedoStack([]);
      onCanvasStateChange(next);
    }

    function addShape(kind: NotebookShapeKind) {
      const preset = DEFAULT_SHAPE_STYLE[kind];
      const offset = (canvasState.shapes.length * 22) % 140;
      const id = `shape_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const newShape: NotebookShape = {
        id,
        kind,
        x: snap(60 + offset, snapOn),
        y: snap(40 + offset, snapOn),
        width: preset.width,
        height: preset.height,
        rotation: 0,
        text: preset.text,
        fill: preset.fill,
        stroke: preset.stroke,
        textColor: preset.textColor,
      };
      commitChange({
        ...canvasState,
        shapes: [...canvasState.shapes, newShape],
      });
      setTool('select');
      setSelectedId(id);
    }

    function undo() {
      if (history.length === 0) return;
      const previous = history[history.length - 1];
      setHistory((prev) => prev.slice(0, -1));
      setRedoStack((prev) => [canvasState, ...prev]);
      onCanvasStateChange(previous);
      setSelectedId(null);
    }

    function redo() {
      if (redoStack.length === 0) return;
      const next = redoStack[0];
      setRedoStack((prev) => prev.slice(1));
      setHistory((prev) => [...prev, canvasState]);
      onCanvasStateChange(next);
      setSelectedId(null);
    }

    function deleteSelected() {
      if (!selectedId) return;
      commitChange({
        ...canvasState,
        shapes: canvasState.shapes.filter((s) => s.id !== selectedId),
      });
      setSelectedId(null);
    }

    function duplicateSelected() {
      if (!selectedId) return;
      const target = canvasState.shapes.find((s) => s.id === selectedId);
      if (!target) return;
      const copyId = `shape_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const copy: NotebookShape = {
        ...target,
        id: copyId,
        x: snap(target.x + 24, snapOn),
        y: snap(target.y + 24, snapOn),
      };
      commitChange({
        ...canvasState,
        shapes: [...canvasState.shapes, copy],
      });
      setSelectedId(copyId);
    }

    function clearCanvas() {
      commitChange({ shapes: [], strokes: [] });
      setSelectedId(null);
    }

    useImperativeHandle(ref, () => ({
      getCanvasDataUrl: () => {
        const stage = stageRef.current;
        if (!stage) return null;
        // Temporarily hide transformer handles for a crisp export
        const tr = trRef.current;
        tr?.nodes([]);
        tr?.getLayer()?.batchDraw();
        const url = stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' });
        if (selectedId && tool === 'select') {
          const node = stage.findOne(`#${selectedId}`);
          if (node) tr?.nodes([node]);
          tr?.getLayer()?.batchDraw();
        }
        return url;
      },
      addShape,
      setTool,
      setInk,
      undo,
      redo,
      deleteSelected,
      duplicateSelected,
      toggleSnap: () => setSnapOn(!snapOn),
      clearCanvas,
    }));

    function handleStagePointerDown(e: Konva.KonvaEventObject<PointerEvent>) {
      const stage = e.target.getStage();
      if (!stage) return;

      if (tool === 'select') {
        if (e.target === stage) {
          setSelectedId(null);
        }
        return;
      }

      const pos = stage.getPointerPosition();
      if (!pos) return;
      setSelectedId(null);
      drawingRef.current = true;
      setHistory((prev) => [...prev.slice(-24), canvasState]);
      setRedoStack([]);

      const strokeId = `stroke_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      activeStrokeIdRef.current = strokeId;
      const newStroke: NotebookStroke = {
        id: strokeId,
        tool,
        color: tool === 'eraser' ? '#FAF5EA' : tool === 'highlighter' ? '#F3E3B4' : ink,
        strokeWidth: tool === 'eraser' ? 20 : tool === 'highlighter' ? 14 : 3,
        points: [pos.x, pos.y],
      };

      onCanvasStateChange({
        ...canvasState,
        strokes: [...canvasState.strokes, newStroke],
      });
    }

    function handleStagePointerMove(e: Konva.KonvaEventObject<PointerEvent>) {
      if (!drawingRef.current || !activeStrokeIdRef.current) return;
      const pos = e.target.getStage()?.getPointerPosition();
      if (!pos) return;
      const id = activeStrokeIdRef.current;

      onCanvasStateChange({
        ...canvasState,
        strokes: canvasState.strokes.map((st) =>
          st.id === id ? { ...st, points: [...st.points, pos.x, pos.y] } : st,
        ),
      });
    }

    function handleStagePointerUp() {
      drawingRef.current = false;
      activeStrokeIdRef.current = null;
    }

    function updateShape(id: string, patch: Partial<NotebookShape>) {
      commitChange({
        ...canvasState,
        shapes: canvasState.shapes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      });
    }

    function finishEditing() {
      if (editingId) {
        updateShape(editingId, { text: editingValue });
      }
      setEditingId(null);
    }

    const editingShape = editingId
      ? canvasState.shapes.find((s) => s.id === editingId) ?? null
      : null;

    return (
      <div className="flex flex-col gap-4">
        {/* Optional compact toolbar for split-screen mode */}
        {showInlineToolbar && (
          <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-outline-variant">
            {(['select', 'pen', 'highlighter', 'eraser'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTool(t)}
                className={
                  tool === t
                    ? 'px-2.5 py-1 rounded-full bg-primary text-on-primary font-body text-label-sm capitalize'
                    : 'px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm capitalize'
                }
              >
                {t}
              </button>
            ))}
            <button
              type="button"
              onClick={() => addShape('sticky')}
              className="px-2.5 py-1 rounded-full bg-butter-yellow text-on-butter-yellow font-body text-label-sm"
            >
              + Sticky
            </button>
            <button
              type="button"
              onClick={() => addShape('rounded')}
              className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm"
            >
              + Box
            </button>
            <button
              type="button"
              onClick={undo}
              className="px-2 py-1 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={redo}
              className="px-2 py-1 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm"
            >
              Redo
            </button>
          </div>
        )}

        {/* Lined Typed Notes Area */}
        <textarea
          rows={compact ? 3 : 4}
          value={typedText}
          onChange={(e) => onTypedTextChange(e.target.value)}
          placeholder="Type your summary, key definitions, or formulas here..."
          className="w-full rounded-md bg-surface border border-outline-variant p-4 font-body text-body-md text-on-surface lined-paper focus:border-primary focus:ring-0"
        />

        {/* Konva Interactive Canvas */}
        <div
          ref={wrapRef}
          className="relative w-full rounded-lg bg-surface border-2 border-outline-variant overflow-hidden"
          style={{
            height: stageSize.height,
            backgroundImage: snapOn
              ? 'radial-gradient(#C9D3D0 0.9px, transparent 0.9px)'
              : undefined,
            backgroundSize: `${GRID_SIZE * 2}px ${GRID_SIZE * 2}px`,
          }}
        >
          <Stage
            ref={stageRef}
            width={stageSize.width}
            height={stageSize.height}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerLeave={handleStagePointerUp}
            className={tool === 'select' ? 'cursor-default' : 'cursor-crosshair'}
          >
            <Layer>
              {/* Freehand Strokes */}
              {canvasState.strokes.map((st) => (
                <Line
                  key={st.id}
                  points={st.points}
                  stroke={st.color}
                  strokeWidth={st.strokeWidth}
                  tension={0.45}
                  lineCap="round"
                  lineJoin="round"
                  opacity={st.tool === 'highlighter' ? 0.52 : 1}
                  listening={false}
                />
              ))}

              {/* Draggable Shapes */}
              {canvasState.shapes.map((shape) => {
                const isSelected = shape.id === selectedId;
                return (
                  <Group
                    key={shape.id}
                    id={shape.id}
                    x={shape.x}
                    y={shape.y}
                    width={shape.width}
                    height={shape.height}
                    rotation={shape.rotation}
                    draggable={tool === 'select'}
                    onClick={() => {
                      if (tool === 'select') setSelectedId(shape.id);
                    }}
                    onTap={() => {
                      if (tool === 'select') setSelectedId(shape.id);
                    }}
                    onDblClick={() => {
                      if (shape.kind === 'arrow' || shape.kind === 'connector') return;
                      setEditingId(shape.id);
                      setEditingValue(shape.text);
                    }}
                    onDragEnd={(e) => {
                      updateShape(shape.id, {
                        x: snap(e.target.x(), snapOn),
                        y: snap(e.target.y(), snapOn),
                      });
                    }}
                    onTransformEnd={(e) => {
                      const node = e.target;
                      const sx = node.scaleX();
                      const sy = node.scaleY();
                      node.scaleX(1);
                      node.scaleY(1);
                      updateShape(shape.id, {
                        x: snap(node.x(), snapOn),
                        y: snap(node.y(), snapOn),
                        rotation: Math.round(node.rotation()),
                        width: Math.max(40, Math.round(shape.width * sx)),
                        height: Math.max(24, Math.round(shape.height * sy)),
                      });
                    }}
                  >
                    {shape.kind === 'rect' && (
                      <Rect
                        width={shape.width}
                        height={shape.height}
                        fill={shape.fill}
                        stroke={isSelected ? '#004C4F' : shape.stroke}
                        strokeWidth={isSelected ? 2.5 : 2}
                        cornerRadius={4}
                        shadowBlur={4}
                        shadowOpacity={0.12}
                      />
                    )}
                    {(shape.kind === 'rounded' || shape.kind === 'sticky') && (
                      <Rect
                        width={shape.width}
                        height={shape.height}
                        fill={shape.fill}
                        stroke={isSelected ? '#004C4F' : shape.stroke}
                        strokeWidth={isSelected ? 2.5 : 2}
                        cornerRadius={shape.kind === 'sticky' ? 10 : 16}
                        shadowBlur={shape.kind === 'sticky' ? 8 : 4}
                        shadowOpacity={0.14}
                      />
                    )}
                    {shape.kind === 'circle' && (
                      <Ellipse
                        x={shape.width / 2}
                        y={shape.height / 2}
                        radiusX={shape.width / 2}
                        radiusY={shape.height / 2}
                        fill={shape.fill}
                        stroke={isSelected ? '#004C4F' : shape.stroke}
                        strokeWidth={isSelected ? 2.5 : 2}
                      />
                    )}
                    {shape.kind === 'diamond' && (
                      <RegularPolygon
                        x={shape.width / 2}
                        y={shape.height / 2}
                        sides={4}
                        radius={Math.min(shape.width, shape.height) / 2}
                        fill={shape.fill}
                        stroke={isSelected ? '#004C4F' : shape.stroke}
                        strokeWidth={isSelected ? 2.5 : 2}
                      />
                    )}
                    {shape.kind === 'arrow' && (
                      <KonvaArrow
                        points={[4, shape.height / 2, shape.width - 4, shape.height / 2]}
                        pointerLength={10}
                        pointerWidth={10}
                        fill={shape.stroke}
                        stroke={shape.stroke}
                        strokeWidth={3}
                      />
                    )}
                    {shape.kind === 'connector' && (
                      <Line
                        points={[4, shape.height / 2, shape.width - 4, shape.height / 2]}
                        stroke={shape.stroke}
                        strokeWidth={3}
                        dash={[8, 6]}
                        lineCap="round"
                      />
                    )}

                    {shape.kind !== 'arrow' && shape.kind !== 'connector' && (
                      <KonvaText
                        x={10}
                        y={8}
                        width={shape.width - 20}
                        height={shape.height - 16}
                        text={shape.text}
                        fill={shape.textColor}
                        fontSize={shape.kind === 'sticky' ? 15 : 14}
                        fontFamily={
                          shape.kind === 'sticky' ? 'Patrick Hand, sans-serif' : 'Nunito, sans-serif'
                        }
                        fontStyle={shape.kind === 'sticky' ? 'normal' : 'bold'}
                        align="center"
                        verticalAlign="middle"
                        wrap="word"
                      />
                    )}
                  </Group>
                );
              })}

              <Transformer
                ref={trRef}
                rotateEnabled
                borderStroke="#004C4F"
                anchorStroke="#004C4F"
                anchorFill="#FFFDF8"
                anchorSize={8}
              />
            </Layer>
          </Stage>

          {/* Double-click inline shape text editor */}
          {editingShape && (
            <textarea
              autoFocus
              value={editingValue}
              onChange={(e) => setEditingValue(e.target.value)}
              onBlur={finishEditing}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  finishEditing();
                } else if (e.key === 'Escape') {
                  setEditingId(null);
                }
              }}
              style={{
                position: 'absolute',
                left: Math.max(4, editingShape.x + 4),
                top: Math.max(4, editingShape.y + 4),
                width: Math.max(80, editingShape.width - 8),
                height: Math.max(36, editingShape.height - 8),
                background: editingShape.fill,
                color: editingShape.textColor,
              }}
              className="rounded-md border-2 border-primary p-1.5 text-center font-body text-sm focus:outline-none resize-none shadow-md"
            />
          )}

          {/* Subtle selection action pill */}
          {selectedId && tool === 'select' && !editingId && (
            <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-surface-container-lowest border border-outline-variant px-2.5 py-1 shadow-sm">
              <button
                type="button"
                onClick={duplicateSelected}
                className="px-2 py-0.5 rounded-full text-on-surface hover:bg-surface-container font-body text-label-sm"
              >
                Duplicate
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                className="px-2 py-0.5 rounded-full text-error hover:bg-error-container font-body text-label-sm"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    );
  },
);
