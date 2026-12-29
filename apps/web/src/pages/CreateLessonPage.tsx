import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GemmaImageOcrOutputSchema, type ProfessorPose } from '@loom/shared';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { ProfessorLoom } from '../components/ProfessorLoom';
import { useClassroom } from '../context/ClassroomContext';
import { LoomApiError, callGemmaJson } from '../lib/gemmaClient';
import {
  downscaleImageFile,
  type DownscaledImageResult,
} from '../lib/imageUtils';

const SAMPLES = {
  photosynthesis:
    'Photosynthesis is how green plants turn sunlight, water, and carbon dioxide into glucose (sugar) and oxygen inside tiny leaf factories called chloroplasts.',
  gravity:
    'Every object with mass pulls on every other object. Newton noticed that the same force pulling an apple to the ground keeps the Moon orbiting Earth.',
};

const STEPS = [
  { icon: 'menu_book', label: '1. Reading…' },
  { icon: 'view_carousel', label: '2. Planning scenes…' },
  { icon: 'brush', label: '3. Drawing…' },
  { icon: 'verified', label: '4. Checking facts…' },
];

export function CreateLessonPage() {
  const { settings, updateSettings, saveLessonRecord, logActivity } = useClassroom();

  const [text, setText] = useState('');
  const [language, setLanguage] = useState(settings.preferredLanguage || 'English');
  const [image, setImage] = useState<DownscaledImageResult | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [pose, setPose] = useState<ProfessorPose>('thinking');
  const [speechTone, setSpeechTone] = useState<'default' | 'info' | 'success' | 'warning' | 'error'>('info');
  const [thought, setThought] = useState('"Drop in a paragraph and I\'ll sketch the scenes!"');
  const [busy, setBusy] = useState(false);
  const [doneSteps, setDoneSteps] = useState(0);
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

  async function handleSaveAndPrepare() {
    setErrorMsg(null);
    setSavedLessonId(null);

    if (!text.trim() && !image) {
      setPose('encouraging');
      setSpeechTone('warning');
      setThought('"Paste a paragraph or drop a photo first — I am ready!"');
      return;
    }

    setBusy(true);
    setDoneSteps(0);
    setPose('thinking');
    setSpeechTone('info');
    setThought(`"Hmm… reading your ${language} study material!"`);

    try {
      let combinedText = text.trim();
      let detectedSubject = 'General';
      let draftTitle = combinedText
        ? combinedText.split(/[.!?\n]/)[0].slice(0, 48).trim()
        : 'Scanned Textbook Page';

      // Step 1: If a photo was attached, perform real Gemma 4 OCR right now
      if (image) {
        const ocr = await callGemmaJson({
          task: 'create_lesson_ocr',
          systemPrompt:
            'You are Professor Loom performing accurate OCR on a textbook photo. Read the text visible in the image and return JSON with exact keys: detectedLanguage (string), subject (string), extractedText (string), shortSummary (string).',
          parts: [
            { type: 'image', mimeType: image.mimeType, data: image.data },
            { type: 'text', text: 'Extract the textbook text accurately.' },
          ],
          schema: GemmaImageOcrOutputSchema,
          responseSchemaName: 'GemmaImageOcrOutput',
        });

        detectedSubject = ocr.data.subject;
        combinedText = combinedText
          ? `${combinedText}\n\n${ocr.data.extractedText}`
          : ocr.data.extractedText;
        setText(combinedText);
        if (!draftTitle || draftTitle === 'Scanned Textbook Page') {
          draftTitle = ocr.data.extractedText.split(/[.!?\n]/)[0].slice(0, 48).trim();
        }
      }

      setDoneSteps(1);

      const id = `lesson_${Date.now()}`;
      const now = Date.now();
      await saveLessonRecord({
        id,
        title: draftTitle || 'New Lesson',
        subject: detectedSubject,
        sourceText: combinedText,
        language,
        imagePreviewDataUrl: image?.previewDataUrl,
        imageMimeType: image?.mimeType,
        imageBase64: image?.data,
        status: 'draft',
        createdAt: now,
        updatedAt: now,
      });

      await logActivity({ totalLessonsCreated: 1 });
      setSavedLessonId(id);
      setPose('celebrating');
      setSpeechTone('success');
      setThought(
        '"Saved on your desk! Full animated scenes connect in Phase 4!"',
      );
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
      setThought('"Oh dear, let us give that one more try!"');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col paper-dots">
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
                  <button
                    type="button"
                    onClick={() => {
                      setText(SAMPLES.gravity);
                      setErrorMsg(null);
                      setPose('encouraging');
                      setSpeechTone('default');
                      setThought('"Ooh, gravity! Let us draw how planets stay in orbit."');
                    }}
                    className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-sm hover:bg-butter-yellow transition-colors"
                  >
                    Try: Newton&apos;s Gravity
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
                  placeholder="Paste any paragraph here... e.g., Photosynthesis is the process by which green plants use sunlight, water, and carbon dioxide to create glucose and oxygen."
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

              {/* Bottom Controls: Language Dropdown + Animate CTA */}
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
                  onClick={() => void handleSaveAndPrepare()}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-butter-yellow text-on-butter-yellow shadow-sm hover:opacity-95 disabled:opacity-60 active:scale-95 transition-transform duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-body text-label-lg" data-design-text-token="label-lg">
                    {busy ? 'Reading with Gemma 4…' : 'Animate Lesson'}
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

            {/* Stepped Progress List */}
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
                    <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">
                      {step.icon}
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
