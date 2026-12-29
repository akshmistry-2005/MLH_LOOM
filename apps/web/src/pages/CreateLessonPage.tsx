import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ProfessorPose } from '@loom/shared';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { useOffscreenSceneCapture } from '../components/OffscreenSceneRenderer';
import { ProfessorLoom } from '../components/ProfessorLoom';
import { useClassroom } from '../context/ClassroomContext';
import { LoomApiError } from '../lib/gemmaClient';
import { downscaleImageFile, type DownscaledImageResult } from '../lib/imageUtils';
import { generateLessonFromInput } from '../lib/lessonPipeline';

const SAMPLES = {
  history:
    'In 1789, severe financial crisis and rising bread prices sparked unrest in France. On July 14, citizens stormed the Bastille prison. Soon after, the National Assembly adopted the Declaration of the Rights of Man, ending feudal privileges and transforming French government.',
  economics:
    'In economics, the law of demand states that as the price of a good rises, consumers buy a smaller quantity. Conversely, as price rises, producers are willing to supply a larger quantity. Where the demand curve and supply curve intersect is called market equilibrium.',
  photosynthesis:
    'Photosynthesis is how green plants turn sunlight, water, and carbon dioxide into glucose (sugar) and oxygen inside tiny leaf factories called chloroplasts.',
};

const STEPS = [
  { icon: 'menu_book', label: '1. Reading…' },
  { icon: 'view_carousel', label: '2. Planning scenes…' },
  { icon: 'brush', label: '3. Drawing…' },
  { icon: 'verified', label: '4. Checking quotes…' },
];

export function CreateLessonPage() {
  const navigate = useNavigate();
  const { settings, updateSettings, saveLessonRecord, logActivity } = useClassroom();
  const { captureScene, OffscreenHost } = useOffscreenSceneCapture();

  const [text, setText] = useState('');
  const [language, setLanguage] = useState(settings.preferredLanguage || 'English');
  const [image, setImage] = useState<DownscaledImageResult | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [pose, setPose] = useState<ProfessorPose>('thinking');
  const [speechTone, setSpeechTone] = useState<'default' | 'info' | 'success' | 'warning' | 'error'>('info');
  const [thought, setThought] = useState('"Drop in a paragraph and I\'ll sketch the scenes!"');
  const [busy, setBusy] = useState(false);
  const [doneSteps, setDoneSteps] = useState(0);
  const [fixedIssuesCount, setFixedIssuesCount] = useState(0);
  const [firstSceneReady, setFirstSceneReady] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [savedLessonId, setSavedLessonId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function processFile(file: File) {
    setErrorMsg(null);
    setSavedLessonId(null);
    try {
      const resized = await downscaleImageFile(file, 1600);
      setImage(resized);
      setPose('encouraging');
      setSpeechTone('success');
      setThought(`"Lovely photo! Ready to read it in ${language}."`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not read that image.';
      setErrorMsg(msg);
      setPose('kind-sad');
      setSpeechTone('error');
      setThought('"Oops, I could not open that photo. Try a JPG, PNG, or WebP!"');
    }
  }

  function handleLanguageChange(nextLang: string) {
    setLanguage(nextLang);
    void updateSettings({ preferredLanguage: nextLang });
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  async function handleGenerateLesson() {
    setErrorMsg(null);
    setSavedLessonId(null);
    setStatusNote(null);

    if (!text.trim() && !image) {
      setPose('encouraging');
      setSpeechTone('warning');
      setThought('"Paste a paragraph or drop a photo first — I am ready!"');
      return;
    }

    setBusy(true);
    setDoneSteps(0);
    setFixedIssuesCount(0);
    setFirstSceneReady(false);
    setPose('thinking');
    setSpeechTone('info');
    setThought(`"Hmm… crafting your ${language} animated lesson!"`);

    try {
      const streamId = `lesson_${Date.now()}`;
      const result = await generateLessonFromInput({
        sourceText: text,
        language,
        image,
        captureScene,
        onSceneReady: (index) => {
          if (index === 0) setFirstSceneReady(true);
        },
        onProgress: (p) => {
          setDoneSteps(p.completedStepIndex);
          setThought(`"${p.message}"`);
          if (p.fixedIssues !== undefined) setFixedIssuesCount(p.fixedIssues);
          if (p.rejectedQuotes && p.rejectedQuotes > 0) {
            setStatusNote(`Removed ${p.rejectedQuotes} unquoted claim(s) for faithfulness.`);
          }
          if (p.stage === 'storyboard') {
            setPose('writing');
          } else if (p.stage === 'checking') {
            setPose('thinking');
          }
        },
      });

      const id = streamId;
      const now = Date.now();
      await saveLessonRecord({
        id,
        title: result.conceptGraph.title,
        subject: result.conceptGraph.subject,
        sourceText: result.sourceText,
        language: result.language,
        imagePreviewDataUrl: image?.previewDataUrl,
        imageMimeType: image?.mimeType,
        status: 'ready',
        createdAt: now,
        updatedAt: now,
        conceptGraph: result.conceptGraph,
        storyboard: result.storyboard,
        critiqueLog: result.critiqueLogs,
      });

      await logActivity({ totalLessonsCreated: 1 });
      setText(result.sourceText);
      setDoneSteps(4);
      setFixedIssuesCount(result.totalIssuesFixed);
      setSavedLessonId(id);
      setPose('celebrating');
      setSpeechTone('success');
      setThought(
        result.totalIssuesFixed > 0
          ? `"Ready! Fixed ${result.totalIssuesFixed} issue(s) across ${result.storyboard.scenes.length} scenes!"`
          : `"Ready! I drew ${result.storyboard.scenes.length} checked scenes in ${result.language}!"`,
      );
      window.setTimeout(() => navigate(`/lesson/${id}`), 550);
    } catch (err) {
      const msg =
        err instanceof LoomApiError
          ? err.professorMessage
          : err instanceof Error
            ? err.message
            : 'Something unexpected happened.';
      setErrorMsg(msg);
      setPose('kind-sad');
      setSpeechTone('error');
      setThought('"Oh dear, my chalk slipped. Let us try that again!"');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      {OffscreenHost}
      <ClassroomHeader activeNav="board" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface"
              data-design-text-token="headline-lg"
            >
              Make a New Animated Lesson
            </h1>
            <p
              className="font-body text-body-md text-on-surface-variant"
              data-design-text-token="body-md"
            >
              Paste a paragraph or drop a textbook photo onto the chalkboard.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-body text-label-md" data-design-text-token="label-md">
              Back to Entrance
            </span>
          </Link>
        </div>

        {/* Main Split: Chalkboard Input + Professor Loom Thinking Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Chalkboard Upload Area */}
          <section className="lg:col-span-8 rounded-xl bg-wood-desk p-3 sm:p-4 shadow-md border-2 border-outline-variant">
            <div className="rounded-lg bg-chalkboard text-on-chalkboard p-5 sm:p-7 flex flex-col gap-5 border-2 border-outline">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className="font-chalk text-chalk-lg text-on-chalkboard"
                  data-design-text-token="chalk-lg"
                >
                  Chalkboard Input
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setText(SAMPLES.history);
                      setErrorMsg(null);
                      setPose('encouraging');
                      setSpeechTone('default');
                      setThought('"History! A timeline scene will shine here."');
                    }}
                    className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-sm hover:bg-butter-yellow transition-colors"
                  >
                    Try: French Revolution
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setText(SAMPLES.economics);
                      setErrorMsg(null);
                      setPose('encouraging');
                      setSpeechTone('default');
                      setThought('"Supply & demand! Perfect for a curve graph."');
                    }}
                    className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-sm hover:bg-butter-yellow transition-colors"
                  >
                    Try: Supply &amp; Demand
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setText(SAMPLES.photosynthesis);
                      setErrorMsg(null);
                      setPose('encouraging');
                      setSpeechTone('default');
                      setThought('"A classic biology topic! Ready when you are."');
                    }}
                    className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-sm hover:bg-butter-yellow transition-colors"
                  >
                    Try: Photosynthesis
                  </button>
                </div>
              </div>

              {/* Textarea */}
              <label className="flex flex-col gap-2">
                <span
                  className="font-body text-label-md text-on-chalkboard"
                  data-design-text-token="label-md"
                >
                  Paste textbook paragraph or study notes
                </span>
                <textarea
                  rows={6}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste any paragraph here... e.g., In 1789, severe financial crisis and rising bread prices sparked the French Revolution..."
                  className="w-full rounded-md bg-surface-container-lowest text-on-surface border-2 border-outline-variant p-4 font-body text-body-md placeholder:text-on-surface-variant focus:border-butter-yellow focus:ring-0"
                />
              </label>

              {/* Real Photo Dropzone + File Picker */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                aria-label="Upload or drag a textbook photo"
                className={`w-full text-left rounded-lg border-2 border-dashed p-5 flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer transition-all ${
                  dragActive
                    ? 'border-on-chalkboard bg-secondary/40'
                    : 'border-butter-yellow hover:opacity-95'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void processFile(file);
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-4 min-w-0">
                  {image ? (
                    <img
                      src={image.previewDataUrl}
                      alt="Uploaded textbook preview"
                      className="w-16 h-16 rounded-md object-cover border-2 border-butter-yellow shrink-0 bg-surface"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-md bg-butter-yellow text-on-butter-yellow flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" aria-hidden="true">
                        add_a_photo
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <p
                      className="font-headline text-headline-sm text-on-chalkboard truncate"
                      data-design-text-token="headline-sm"
                    >
                      {image ? 'Textbook photo attached!' : 'Drag a textbook photo here'}
                    </p>
                    <p
                      className="font-body text-body-sm text-on-chalkboard opacity-90"
                      data-design-text-token="body-sm"
                    >
                      {image
                        ? `${image.originalWidth}×${image.originalHeight} → ${image.width}×${image.height} px • ~${Math.round(image.approxBytes / 1024)} KB`
                        : 'Or click to attach a page (JPG, PNG, WebP — auto-resized to 1600px)'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {image && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImage(null);
                      }}
                      className="px-3 py-2 rounded-full bg-error-container text-on-error-container font-body text-label-sm hover:opacity-90"
                    >
                      Remove
                    </button>
                  )}
                  <span className="px-4 py-2 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-md">
                    {image ? 'Change Photo' : 'Choose Photo'}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-md bg-error-container text-on-error-container border border-error px-4 py-3 font-body text-body-sm">
                  {errorMsg}
                </div>
              )}

              {/* Bottom Controls */}
              <div className="flex flex-wrap items-end justify-between gap-4 pt-2 border-t border-outline">
                <label className="flex flex-col gap-1.5 min-w-[210px]">
                  <span
                    className="font-body text-label-md text-on-chalkboard"
                    data-design-text-token="label-md"
                  >
                    Lesson Language
                  </span>
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="rounded-full bg-surface-container-lowest text-on-surface border-2 border-outline-variant px-4 py-2.5 font-body text-body-md focus:border-butter-yellow focus:ring-0"
                  >
                    <option value="English">English</option>
                    <option value="Gujarati">Gujarati (ગુજરાતી)</option>
                    <option value="Hindi">Hindi (हिन्दी)</option>
                    <option value="Spanish">Spanish (Español)</option>
                    <option value="French">French (Français)</option>
                    <option value="Marathi">Marathi (मराठी)</option>
                    <option value="Tamil">Tamil (தமிழ்)</option>
                  </select>
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleGenerateLesson()}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-butter-yellow text-on-butter-yellow shadow-sm hover:opacity-95 disabled:opacity-60 active:scale-95 transition-transform duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-body text-label-lg" data-design-text-token="label-lg">
                    {busy ? 'Drawing with Gemma 4…' : 'Animate Lesson'}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Professor Loom Thinking & Stepped Progress */}
          <aside className="lg:col-span-4 rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col items-center gap-5">
            <ProfessorLoom
              pose={pose}
              size="lg"
              speechBubble={thought}
              speechTone={speechTone}
            />

            <div className="flex flex-wrap items-center justify-center gap-2">
              {fixedIssuesCount > 0 && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-butter-yellow text-on-butter-yellow border border-outline-variant font-body text-label-sm">
                  <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                    build
                  </span>
                  fixed {fixedIssuesCount} {fixedIssuesCount === 1 ? 'issue' : 'issues'}
                </span>
              )}
              {firstSceneReady && busy && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm">
                  Scene 1 passed ✓
                </span>
              )}
              {statusNote && (
                <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm">
                  {statusNote}
                </span>
              )}
            </div>

            <div className="w-full flex flex-col gap-2.5">
              {STEPS.map((step, idx) => {
                const completed = idx < doneSteps;
                return (
                  <div
                    key={step.label}
                    className={
                      completed
                        ? 'flex items-center gap-3 px-4 py-2.5 rounded-md bg-secondary-container border border-secondary'
                        : 'flex items-center gap-3 px-4 py-2.5 rounded-md bg-surface-container-low border border-outline-variant'
                    }
                  >
                    <span
                      className="material-symbols-outlined text-on-surface-variant"
                      aria-hidden="true"
                    >
                      {completed ? 'check_circle' : step.icon}
                    </span>
                    <span
                      className="font-body text-label-md text-on-surface"
                      data-design-text-token="label-md"
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {savedLessonId && (
              <Link
                to={`/lesson/${savedLessonId}`}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 transition-opacity"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  play_arrow
                </span>
                <span className="font-body text-label-lg" data-design-text-token="label-lg">
                  Enter Lesson Stage
                </span>
              </Link>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
