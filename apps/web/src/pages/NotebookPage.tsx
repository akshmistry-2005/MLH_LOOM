import { useEffect, useRef, useState } from 'react';
import { ClassroomHeader } from '../components/ClassroomHeader';

interface ShapeItem {
  id: number;
  kind: 'rect' | 'rounded' | 'diamond' | 'circle' | 'arrow' | 'line' | 'sticky';
  text: string;
  top: number;
  left: number;
}

const BOOKS = [
  {
    title: 'Biology: Cell Energy',
    activeClass: 'bg-secondary text-on-secondary shadow-sm',
    idleClass: 'bg-secondary-container text-on-secondary-container border border-outline-variant',
  },
  {
    title: 'Physics: Motion & Force',
    activeClass: 'bg-secondary text-on-secondary shadow-sm',
    idleClass: 'bg-tertiary-container text-on-tertiary-container border border-outline-variant',
  },
  {
    title: 'World History Notes',
    activeClass: 'bg-secondary text-on-secondary shadow-sm',
    idleClass: 'bg-butter-yellow text-on-butter-yellow border border-outline-variant',
  },
];

const INKS = [
  { color: '#143B3D', cls: 'bg-on-surface', label: 'Deep Teal Ink' },
  { color: '#426655', cls: 'bg-secondary', label: 'Sage Green Ink' },
  { color: '#316387', cls: 'bg-tertiary', label: 'Pastel Blue Ink' },
  { color: '#F3E3B4', cls: 'bg-butter-yellow', label: 'Butter Yellow Ink' },
];

export function NotebookPage() {
  const [activeBook, setActiveBook] = useState(BOOKS[0].title);
  const [status, setStatus] = useState(
    'Click any shape to edit its text, or sketch directly on the paper below.',
  );
  const [notes, setNotes] = useState(
    'Photosynthesis Summary:\nPlants convert sunlight + water + CO2 into glucose and oxygen. Use the diagram below to map each step!',
  );
  const [tool, setTool] = useState<'pen' | 'highlighter' | 'eraser'>('pen');
  const [ink, setInk] = useState('#143B3D');
  const [shapes, setShapes] = useState<ShapeItem[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const historyRef = useRef<string[]>([]);
  const redoRef = useRef<string[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    historyRef.current = [canvas.toDataURL()];
  }, []);

  function pushHistory() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    historyRef.current.push(canvas.toDataURL());
    if (historyRef.current.length > 20) historyRef.current.shift();
    redoRef.current = [];
  }

  function restoreFromDataUrl(url: string) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  }

  function getCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawingRef.current = true;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineCap = 'round';
    if (tool === 'eraser') {
      ctx.strokeStyle = '#FAF5EA';
      ctx.lineWidth = 18;
    } else if (tool === 'highlighter') {
      ctx.strokeStyle = '#F3E3B4';
      ctx.lineWidth = 14;
    } else {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
    }
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function onPointerUp() {
    if (drawingRef.current) {
      drawingRef.current = false;
      pushHistory();
    }
  }

  function undoCanvas() {
    if (historyRef.current.length > 1) {
      redoRef.current.push(historyRef.current.pop()!);
      restoreFromDataUrl(historyRef.current[historyRef.current.length - 1]);
    }
  }

  function redoCanvas() {
    if (redoRef.current.length > 0) {
      const next = redoRef.current.pop()!;
      historyRef.current.push(next);
      restoreFromDataUrl(next);
    }
  }

  function addShape(kind: ShapeItem['kind']) {
    const labels: Record<ShapeItem['kind'], string> = {
      rect: 'Editable box',
      rounded: 'Editable box',
      diamond: 'Decision?',
      circle: 'Concept',
      arrow: '━━▶',
      line: '━━━━',
      sticky: 'New sticky note',
    };
    setShapes((prev) => [
      ...prev,
      {
        id: Date.now() + prev.length,
        kind,
        text: labels[kind],
        top: 30 + ((prev.length * 28) % 160),
        left: 120 + ((prev.length * 42) % 240),
      },
    ]);
  }

  const shapeClass = (kind: ShapeItem['kind']) => {
    if (kind === 'sticky') {
      return 'absolute w-40 p-3 rounded-md bg-butter-yellow border-2 border-outline-variant text-on-butter-yellow font-chalk text-chalk-sm shadow-sm';
    }
    if (kind === 'circle') {
      return 'absolute px-5 py-4 rounded-full bg-primary-container border-2 border-primary text-on-primary-container font-body text-label-md shadow-sm';
    }
    if (kind === 'diamond') {
      return 'absolute px-4 py-3 rounded-sm bg-tertiary-container border-2 border-tertiary text-on-tertiary-container font-body text-label-md shadow-sm';
    }
    if (kind === 'arrow' || kind === 'line') {
      return 'absolute px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface font-headline text-headline-sm';
    }
    return 'absolute px-4 py-2.5 rounded-md bg-surface-container-lowest border-2 border-outline-variant text-on-surface font-body text-label-md shadow-sm';
  };

  return (
    <div className="min-h-screen flex flex-col">
      <ClassroomHeader
        activeNav="notebook"
        rightSlot={
          <>
            <button
              type="button"
              onClick={() => setStatus('Saved to your LOOM platform bookshelf!')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                cloud_done
              </span>
              <span className="font-body text-label-md" data-design-text-token="label-md">
                Save to platform
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                setStatus('PDF export connects in Phase 7 with full canvas + typed notes.')
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant hover:bg-secondary hover:text-on-secondary active:scale-95 transition-colors transition-transform"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                picture_as_pdf
              </span>
              <span className="font-body text-label-md" data-design-text-token="label-md">
                Export as PDF
              </span>
            </button>
          </>
        }
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: Bookshelf & Shape/Drawing Toolbar */}
        <aside className="lg:col-span-3 flex flex-col gap-gutter-md">
          {/* Bookshelf Notebook List */}
          <section className="rounded-xl bg-wood-desk border-2 border-outline-variant p-4 shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2
                className="font-headline text-headline-sm text-on-wood-desk"
                data-design-text-token="headline-sm"
              >
                My Bookshelf
              </h2>
              <span
                className="font-body text-label-sm text-on-wood-desk"
                data-design-text-token="label-sm"
              >
                3 Books
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {BOOKS.map((book) => {
                const isActive = activeBook === book.title;
                return (
                  <button
                    key={book.title}
                    type="button"
                    onClick={() => {
                      setActiveBook(book.title);
                      setStatus(`Opened "${book.title}" from your bookshelf.`);
                    }}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-md text-left hover:opacity-90 ${
                      isActive ? book.activeClass : book.idleClass
                    }`}
                  >
                    <span className="font-body text-label-md" data-design-text-token="label-md">
                      {book.title}
                    </span>
                    {isActive && (
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        bookmark
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Shapes & Drawing Tools */}
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-4 shadow-sm flex flex-col gap-4">
            <h2
              className="font-headline text-headline-sm text-on-surface"
              data-design-text-token="headline-sm"
            >
              Diagram Shapes
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => addShape('rect')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low hover:bg-primary-container text-on-surface font-body text-label-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  crop_square
                </span>{' '}
                Rectangle
              </button>
              <button
                type="button"
                onClick={() => addShape('rounded')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low hover:bg-primary-container text-on-surface font-body text-label-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  rounded_corner
                </span>{' '}
                Rounded
              </button>
              <button
                type="button"
                onClick={() => addShape('diamond')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low hover:bg-primary-container text-on-surface font-body text-label-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  diamond
                </span>{' '}
                Diamond
              </button>
              <button
                type="button"
                onClick={() => addShape('circle')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low hover:bg-primary-container text-on-surface font-body text-label-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  circle
                </span>{' '}
                Circle
              </button>
              <button
                type="button"
                onClick={() => addShape('arrow')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low hover:bg-primary-container text-on-surface font-body text-label-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  arrow_right_alt
                </span>{' '}
                Arrow
              </button>
              <button
                type="button"
                onClick={() => addShape('line')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low hover:bg-primary-container text-on-surface font-body text-label-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  timeline
                </span>{' '}
                Connector
              </button>
              <button
                type="button"
                onClick={() => addShape('sticky')}
                className="col-span-2 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-butter-yellow text-on-butter-yellow font-body text-label-sm hover:opacity-90"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  sticky_note_2
                </span>{' '}
                Add Sticky Note
              </button>
            </div>

            <div className="border-t border-outline-variant pt-3 flex flex-col gap-2">
              <h3
                className="font-body text-label-md text-on-surface"
                data-design-text-token="label-md"
              >
                Freehand Tools
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['pen', 'highlighter', 'eraser'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTool(t)}
                    className={
                      tool === t
                        ? 'px-3 py-1.5 rounded-full bg-primary text-on-primary font-body text-label-sm capitalize'
                        : 'px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm capitalize'
                    }
                  >
                    {t}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={undoCanvas}
                  className="px-2.5 py-1.5 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm"
                  aria-label="Undo"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={redoCanvas}
                  className="px-2.5 py-1.5 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm"
                  aria-label="Redo"
                >
                  Redo
                </button>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="font-body text-label-sm text-on-surface-variant">Ink:</span>
                {INKS.map((item) => (
                  <button
                    key={item.color}
                    type="button"
                    onClick={() => {
                      setInk(item.color);
                      setTool('pen');
                    }}
                    className={`w-6 h-6 rounded-full ${item.cls} border-2 ${
                      ink === item.color ? 'border-primary ring-2 ring-primary-container' : 'border-outline'
                    }`}
                    aria-label={item.label}
                  />
                ))}
              </div>
            </div>
          </section>
        </aside>

        {/* Right: Paper Notebook */}
        <section className="lg:col-span-9 rounded-xl bg-surface-container-lowest border-2 border-outline-variant shadow-md overflow-hidden flex flex-col">
          <div className="px-6 py-4 bg-surface-container-low border-b-2 border-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1
                className="font-headline text-headline-md text-on-surface"
                data-design-text-token="headline-md"
              >
                {activeBook}
              </h1>
              <p
                className="font-body text-body-sm text-on-surface-variant"
                data-design-text-token="body-sm"
              >
                {status}
              </p>
            </div>
            <span
              className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm"
              data-design-text-token="label-sm"
            >
              Auto-saved
            </span>
          </div>

          <div className="p-6 flex flex-col gap-5">
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-md bg-surface border border-outline-variant p-4 font-body text-body-md text-on-surface lined-paper focus:border-primary focus:ring-0"
            />

            <div className="relative w-full min-h-[380px] rounded-lg bg-surface border-2 border-outline-variant overflow-hidden">
              <canvas
                ref={canvasRef}
                width={840}
                height={380}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
                className="w-full h-[380px] block cursor-crosshair touch-none"
              />

              {/* Pre-placed Editable Diagram Shapes */}
              <div
                contentEditable
                suppressContentEditableWarning
                className="absolute top-6 left-8 px-5 py-3 rounded-md bg-secondary-container border-2 border-secondary text-on-secondary-container font-body text-label-md shadow-sm cursor-move"
              >
                Sunlight + Water
              </div>
              <div className="absolute top-10 left-48 text-on-surface font-headline text-headline-md pointer-events-none">
                →
              </div>
              <div
                contentEditable
                suppressContentEditableWarning
                className="absolute top-6 left-56 px-5 py-3 rounded-full bg-tertiary-container border-2 border-tertiary text-on-tertiary-container font-body text-label-md shadow-sm cursor-move"
              >
                Chloroplast
              </div>
              <div
                contentEditable
                suppressContentEditableWarning
                className="absolute bottom-8 right-8 w-48 p-4 rounded-md bg-butter-yellow border-2 border-outline-variant text-on-butter-yellow font-chalk text-chalk-sm shadow-sm cursor-move"
              >
                Tip: Remember 80% pass mark for the Checkpoint Test!
              </div>

              {shapes.map((s) => (
                <div
                  key={s.id}
                  contentEditable
                  suppressContentEditableWarning
                  style={{ top: s.top, left: s.left }}
                  className={shapeClass(s.kind)}
                >
                  {s.text}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
