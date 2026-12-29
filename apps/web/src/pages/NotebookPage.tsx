import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ClassroomHeader } from '../components/ClassroomHeader';
import type {
  NotebookTool,
  NotebookWorkspaceHandle,
} from '../components/NotebookWorkspace';
import {
  deleteNotebook,
  listNotebooks,
  saveNotebook,
  type NotebookRecord,
} from '../lib/db';
import { exportNotebookToPdf } from '../lib/exportPdf';
import {
  STITCH_NOTEBOOK_INKS,
  makeEmptyCanvasState,
  makeStarterBiologyCanvas,
  parseCanvasJson,
  type NotebookCanvasState,
} from '../lib/notebookTypes';

const LazyNotebookWorkspace = lazy(() =>
  import('../components/NotebookWorkspace').then((m) => ({ default: m.NotebookWorkspace })),
);

function buildStarterBooks(): NotebookRecord[] {
  const now = Date.now();
  return [
    {
      id: 'nb_biology',
      title: 'Biology: Cell Energy',
      colorToken: 'secondary',
      typedText:
        'Photosynthesis Summary:\nPlants convert sunlight + water + CO2 into glucose and oxygen. Use the diagram below to map each step!',
      canvasJson: JSON.stringify(makeStarterBiologyCanvas()),
      createdAt: now - 3000,
      updatedAt: now - 1000,
    },
    {
      id: 'nb_physics',
      title: 'Physics: Motion & Force',
      colorToken: 'tertiary',
      typedText: 'Newton\'s Laws:\n1. Inertia  2. F = m × a  3. Equal & opposite reaction.',
      canvasJson: JSON.stringify(makeEmptyCanvasState()),
      createdAt: now - 2000,
      updatedAt: now - 2000,
    },
    {
      id: 'nb_history',
      title: 'World History Notes',
      colorToken: 'butter-yellow',
      typedText: 'French Revolution Timeline:\n1789 — Storming of the Bastille & Declaration of Rights.',
      canvasJson: JSON.stringify(makeEmptyCanvasState()),
      createdAt: now - 1000,
      updatedAt: now - 3000,
    },
  ];
}

const BOOK_IDLE_CLASS: Record<NotebookRecord['colorToken'], string> = {
  secondary: 'bg-secondary-container text-on-secondary-container border border-outline-variant',
  tertiary: 'bg-tertiary-container text-on-tertiary-container border border-outline-variant',
  'butter-yellow': 'bg-butter-yellow text-on-butter-yellow border border-outline-variant',
  primary: 'bg-primary-container text-on-primary-container border border-outline-variant',
};

export function NotebookPage() {
  const [books, setBooks] = useState<NotebookRecord[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [title, setTitle] = useState('Biology: Cell Energy');
  const [typedText, setTypedText] = useState('');
  const [canvasState, setCanvasState] = useState<NotebookCanvasState>(makeEmptyCanvasState());
  const [tool, setTool] = useState<NotebookTool>('select');
  const [ink, setInk] = useState<string>(STITCH_NOTEBOOK_INKS[0].hex);
  const [snapOn, setSnapOn] = useState(true);
  const [status, setStatus] = useState(
    'Double-click any shape to edit its text, drag to move, or sketch freely below.',
  );
  const [saveBadge, setSaveBadge] = useState('Auto-saved');
  const [exporting, setExporting] = useState(false);

  const wsRef = useRef<NotebookWorkspaceHandle | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);
  const loadedRef = useRef(false);

  // Load bookshelf from IndexedDB (seed 3 Stitch starter books if empty)
  useEffect(() => {
    void (async () => {
      let existing = await listNotebooks();
      if (existing.length === 0) {
        const starters = buildStarterBooks();
        await Promise.all(starters.map((b) => saveNotebook(b)));
        existing = starters;
      }
      setBooks(existing);
      const first = existing[0];
      if (first) {
        setActiveId(first.id);
        setTitle(first.title);
        setTypedText(first.typedText);
        setCanvasState(parseCanvasJson(first.canvasJson));
      }
      loadedRef.current = true;
    })();
  }, []);

  const persistCurrent = useCallback(
    async (explicit = false) => {
      if (!activeId || !loadedRef.current) return;
      const existing = books.find((b) => b.id === activeId);
      const updated: NotebookRecord = {
        id: activeId,
        title: title.trim() || 'Untitled Notebook',
        colorToken: existing?.colorToken ?? 'secondary',
        typedText,
        canvasJson: JSON.stringify(canvasState),
        linkedLessonId: existing?.linkedLessonId,
        createdAt: existing?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
      };
      await saveNotebook(updated);
      setBooks((prev) => [updated, ...prev.filter((b) => b.id !== activeId)]);
      setSaveBadge(explicit ? 'Saved to platform ✓' : 'Auto-saved');
      if (explicit) {
        setStatus(`Saved "${updated.title}" to your LOOM platform bookshelf!`);
      }
    },
    [activeId, books, title, typedText, canvasState],
  );

  // Debounced autosave to IndexedDB
  useEffect(() => {
    if (!loadedRef.current || !activeId) return;
    setSaveBadge('Saving…');
    if (autosaveTimerRef.current !== null) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      void persistCurrent(false);
    }, 700);
    return () => {
      if (autosaveTimerRef.current !== null) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [title, typedText, canvasState, activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  function selectBook(book: NotebookRecord) {
    setActiveId(book.id);
    setTitle(book.title);
    setTypedText(book.typedText);
    setCanvasState(parseCanvasJson(book.canvasJson));
    setStatus(`Opened "${book.title}" from your bookshelf.`);
  }

  async function createNewBook() {
    const tokens: NotebookRecord['colorToken'][] = ['secondary', 'tertiary', 'butter-yellow', 'primary'];
    const now = Date.now();
    const nb: NotebookRecord = {
      id: `nb_${now}`,
      title: `Study Notes ${books.length + 1}`,
      colorToken: tokens[books.length % tokens.length],
      typedText: '',
      canvasJson: JSON.stringify(makeEmptyCanvasState()),
      createdAt: now,
      updatedAt: now,
    };
    await saveNotebook(nb);
    setBooks((prev) => [nb, ...prev]);
    selectBook(nb);
  }

  async function removeActiveBook() {
    if (!activeId || books.length <= 1) return;
    await deleteNotebook(activeId);
    const remaining = books.filter((b) => b.id !== activeId);
    setBooks(remaining);
    if (remaining[0]) selectBook(remaining[0]);
  }

  async function handleExportPdf() {
    setExporting(true);
    setStatus('Building PDF with your typed notes and diagram…');
    try {
      const dataUrl = wsRef.current?.getCanvasDataUrl() ?? null;
      await exportNotebookToPdf({
        title,
        typedText,
        canvasDataUrl: dataUrl,
      });
      setStatus(`Exported "${title}.pdf" successfully!`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <ClassroomHeader
        activeNav="notebook"
        rightSlot={
          <>
            <button
              type="button"
              onClick={() => void persistCurrent(true)}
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
              disabled={exporting}
              onClick={() => void handleExportPdf()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant hover:bg-secondary hover:text-on-secondary active:scale-95 transition-colors disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                picture_as_pdf
              </span>
              <span className="font-body text-label-md" data-design-text-token="label-md">
                {exporting ? 'Exporting…' : 'Export as PDF'}
              </span>
            </button>
          </>
        }
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: Bookshelf & Shape/Drawing Toolbar */}
        <aside className="lg:col-span-3 flex flex-col gap-gutter-md">
          <section className="rounded-xl bg-wood-desk border-2 border-outline-variant p-4 shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2
                className="font-headline text-headline-sm text-on-wood-desk"
                data-design-text-token="headline-sm"
              >
                My Bookshelf
              </h2>
              <button
                type="button"
                onClick={() => void createNewBook()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-sm border border-outline-variant hover:bg-butter-yellow"
              >
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  add
                </span>
                New
              </button>
            </div>
            <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-0.5">
              {books.map((book) => {
                const isActive = activeId === book.id;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => selectBook(book)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-md text-left hover:opacity-90 ${
                      isActive
                        ? 'bg-secondary text-on-secondary shadow-sm'
                        : BOOK_IDLE_CLASS[book.colorToken]
                    }`}
                  >
                    <span className="font-body text-label-md truncate" data-design-text-token="label-md">
                      {book.title}
                    </span>
                    {isActive && (
                      <span className="material-symbols-outlined text-body-md shrink-0" aria-hidden="true">
                        bookmark
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Shapes & Freehand Tools */}
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-4 shadow-sm flex flex-col gap-4">
            <h2
              className="font-headline text-headline-sm text-on-surface"
              data-design-text-token="headline-sm"
            >
              Diagram Shapes
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['rect', 'crop_square', 'Rectangle'],
                  ['rounded', 'rounded_corner', 'Rounded'],
                  ['diamond', 'diamond', 'Diamond'],
                  ['circle', 'circle', 'Circle'],
                  ['arrow', 'arrow_right_alt', 'Arrow'],
                  ['connector', 'timeline', 'Connector'],
                ] as const
              ).map(([kind, icon, label]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => wsRef.current?.addShape(kind)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low hover:bg-primary-container text-on-surface font-body text-label-sm"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    {icon}
                  </span>{' '}
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => wsRef.current?.addShape('sticky')}
                className="col-span-2 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-butter-yellow text-on-butter-yellow font-body text-label-sm hover:opacity-90"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  sticky_note_2
                </span>{' '}
                Add Sticky Note
              </button>
            </div>

            <div className="border-t border-outline-variant pt-3 flex flex-col gap-2.5">
              <h3 className="font-body text-label-md text-on-surface" data-design-text-token="label-md">
                Freehand Tools
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['select', 'pen', 'highlighter', 'eraser'] as const).map((t) => (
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
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => wsRef.current?.undo()}
                  className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm hover:bg-surface-container"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => wsRef.current?.redo()}
                  className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm hover:bg-surface-container"
                >
                  Redo
                </button>
                <button
                  type="button"
                  onClick={() => setSnapOn((v) => !v)}
                  className={
                    snapOn
                      ? 'px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm'
                      : 'px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant font-body text-label-sm'
                  }
                >
                  Snap: {snapOn ? 'On' : 'Off'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="font-body text-label-sm text-on-surface-variant">Ink:</span>
                {STITCH_NOTEBOOK_INKS.map((item) => (
                  <button
                    key={item.hex}
                    type="button"
                    title={item.label}
                    aria-label={item.label}
                    onClick={() => {
                      setInk(item.hex);
                      if (tool === 'select' || tool === 'eraser') setTool('pen');
                    }}
                    style={{ backgroundColor: item.hex }}
                    className={`w-6 h-6 rounded-full border-2 ${
                      ink === item.hex
                        ? 'border-primary ring-2 ring-primary-container'
                        : 'border-outline'
                    }`}
                  />
                ))}
              </div>
            </div>
          </section>
        </aside>

        {/* Right: Paper Notebook */}
        <section className="lg:col-span-9 rounded-xl bg-surface-container-lowest border-2 border-outline-variant shadow-md overflow-hidden flex flex-col">
          <div className="px-6 py-4 bg-surface-container-low border-b-2 border-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[200px]">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Notebook title"
                className="w-full bg-transparent border-0 p-0 font-headline text-headline-md text-on-surface focus:ring-0"
              />
              <p className="font-body text-body-sm text-on-surface-variant" data-design-text-token="body-sm">
                {status}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {books.length > 1 && (
                <button
                  type="button"
                  onClick={() => void removeActiveBook()}
                  className="px-3 py-1 rounded-full bg-error-container text-on-error-container font-body text-label-sm hover:opacity-90"
                >
                  Delete
                </button>
              )}
              <span
                className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm"
                data-design-text-token="label-sm"
              >
                {saveBadge}
              </span>
            </div>
          </div>

          <div className="p-6">
            <Suspense
              fallback={
                <div className="h-[460px] rounded-lg bg-surface-container-low border-2 border-dashed border-outline-variant flex items-center justify-center font-chalk text-chalk-md text-on-surface-variant">
                  Opening your sketchpad…
                </div>
              }
            >
              <LazyNotebookWorkspace
                ref={wsRef}
                typedText={typedText}
                onTypedTextChange={setTypedText}
                canvasState={canvasState}
                onCanvasStateChange={setCanvasState}
                tool={tool}
                onToolChange={setTool}
                ink={ink}
                onInkChange={setInk}
                snapEnabled={snapOn}
                onSnapChange={setSnapOn}
              />
            </Suspense>
          </div>
        </section>
      </main>
    </div>
  );
}
