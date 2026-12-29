import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GemmaImageOcrOutputSchema,
  GemmaTextTestOutputSchema,
  type GemmaImageOcrOutput,
  type GemmaTextTestOutput,
} from '@loom/shared';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { LoomApiError, callGemmaJson, type GemmaCallResult } from '../lib/gemmaClient';
import {
  createSampleTextbookImage,
  downscaleImageFile,
  type DownscaledImageResult,
} from '../lib/imageUtils';

interface HealthStatus {
  ok: boolean;
  phase?: number;
  gemmaConfigured?: boolean;
  primaryModel?: string | null;
  fallbackModel?: string | null;
}

const DEFAULT_TEXT =
  'In 1789, financial crisis, rising bread prices, and deep social inequality sparked the French Revolution. Citizens stormed the Bastille on July 14, and the National Assembly later adopted the Declaration of the Rights of Man.';

export function GemmaTestPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  // Text test state
  const [textInput, setTextInput] = useState(DEFAULT_TEXT);
  const [textLoading, setTextLoading] = useState(false);
  const [textAttemptInfo, setTextAttemptInfo] = useState('');
  const [textResult, setTextResult] = useState<GemmaCallResult<GemmaTextTestOutput> | null>(null);
  const [textError, setTextError] = useState<string | null>(null);

  // Image OCR test state
  const [image, setImage] = useState<DownscaledImageResult | null>(null);
  const [imgLoading, setImgLoading] = useState(false);
  const [imgAttemptInfo, setImgAttemptInfo] = useState('');
  const [imgResult, setImgResult] = useState<GemmaCallResult<GemmaImageOcrOutput> | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: HealthStatus) => setHealth(data))
      .catch(() => setHealthError('Worker is offline at http://127.0.0.1:8787'));
  }, []);

  async function runTextTest() {
    setTextLoading(true);
    setTextError(null);
    setTextResult(null);
    setTextAttemptInfo('Sending to Gemma 4...');

    try {
      const res = await callGemmaJson({
        task: 'phase2_text_test',
        systemPrompt:
          'You are Professor Loom, a warm teacher. Analyze the user paragraph and return JSON with exact keys: subject (string), title (string), summary (string, at least 10 chars), keyPoints (array of 2 to 6 concise strings).',
        parts: [{ type: 'text', text: textInput }],
        schema: GemmaTextTestOutputSchema,
        responseSchemaName: 'GemmaTextTestOutput',
        onAttempt: (n, reason) =>
          setTextAttemptInfo(
            reason ? `Zod retry #${n - 1}: sending error feedback...` : `Attempt ${n}...`,
          ),
      });
      setTextResult(res);
      setTextAttemptInfo('');
    } catch (err) {
      setTextError(
        err instanceof LoomApiError
          ? `${err.professorMessage} (${err.code}: ${err.message})`
          : err instanceof Error
            ? err.message
            : 'Unexpected error',
      );
      setTextAttemptInfo('');
    } finally {
      setTextLoading(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgError(null);
    setImgResult(null);
    try {
      const resized = await downscaleImageFile(file, 1600);
      setImage(resized);
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Could not load image.');
    }
  }

  function loadSampleImage() {
    setImgError(null);
    setImgResult(null);
    setImage(
      createSampleTextbookImage([
        'Water constantly moves between Earth and the sky.',
        'Heat from the Sun causes evaporation from oceans.',
        'Cooling vapor condenses into clouds and falls as rain.',
      ]),
    );
  }

  async function runImageOcrTest() {
    if (!image) {
      setImgError('Attach a photo or click "Load Sample Page" first.');
      return;
    }
    setImgLoading(true);
    setImgError(null);
    setImgResult(null);
    setImgAttemptInfo('Sending downscaled image (image before text) to Gemma 4...');

    try {
      const res = await callGemmaJson({
        task: 'phase2_image_ocr_test',
        systemPrompt:
          'You are Professor Loom performing accurate OCR on a textbook photo. Read the text visible in the image and return JSON with exact keys: detectedLanguage (string), subject (string), extractedText (string), shortSummary (string).',
        parts: [
          { type: 'text', text: 'Extract the text from this textbook page accurately.' },
          { type: 'image', mimeType: image.mimeType, data: image.data },
        ],
        schema: GemmaImageOcrOutputSchema,
        responseSchemaName: 'GemmaImageOcrOutput',
        onAttempt: (n, reason) =>
          setImgAttemptInfo(
            reason ? `Zod retry #${n - 1}: sending error feedback...` : `Attempt ${n}...`,
          ),
      });
      setImgResult(res);
      setImgAttemptInfo('');
    } catch (err) {
      setImgError(
        err instanceof LoomApiError
          ? `${err.professorMessage} (${err.code}: ${err.message})`
          : err instanceof Error
            ? err.message
            : 'Unexpected error',
      );
      setImgAttemptInfo('');
    } finally {
      setImgLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      <ClassroomHeader activeNav="board" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-body text-label-sm mb-2">
              Phase 2 Diagnostic
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Gemma 4 Worker &amp; OCR Check
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Verifies <code className="font-mono text-sm">POST /api/gemma</code> with strict
              Gemma-only model guard, images-before-text ordering, 1600px downscaling, and Zod
              feedback retries.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-body text-label-md">Back Home</span>
          </Link>
        </div>

        {/* Health Status Banner */}
        <section className="rounded-lg bg-surface-container-lowest border-2 border-outline-variant p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span
              className={`w-3.5 h-3.5 rounded-full ${
                health?.gemmaConfigured ? 'bg-secondary' : 'bg-error'
              }`}
            />
            <div>
              <p className="font-headline text-headline-sm text-on-surface">
                {healthError
                  ? healthError
                  : health?.gemmaConfigured
                    ? 'Worker connected & Gemma 4 configured'
                    : 'Checking Worker configuration...'}
              </p>
              {health && (
                <p className="font-body text-body-sm text-on-surface-variant">
                  Primary: <strong>{health.primaryModel ?? 'missing'}</strong> • Fallback:{' '}
                  <strong>{health.fallbackModel ?? 'none'}</strong> • Secret key stays strictly in
                  Worker <code className="font-mono text-xs">.dev.vars</code>
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
          {/* 1. Text Call Test */}
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">1. Text → JSON Test</h2>
            <textarea
              rows={5}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              className="w-full rounded-md bg-surface border-2 border-outline-variant p-3.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
            />
            <button
              type="button"
              onClick={runTextTest}
              disabled={textLoading}
              className="self-start inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 disabled:opacity-60 active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-body text-label-lg">
                {textLoading ? textAttemptInfo || 'Running...' : 'Test Gemma Text'}
              </span>
            </button>

            {textError && (
              <div className="rounded-lg bg-error-container border border-error p-4 text-on-error-container font-body text-body-sm">
                {textError}
              </div>
            )}

            {textResult && (
              <div className="rounded-lg bg-secondary-container/60 border-2 border-secondary p-4 flex flex-col gap-2">
                <div className="flex flex-wrap gap-2 font-body text-label-sm text-on-secondary-container">
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant">
                    Model: {textResult.model}
                    {textResult.usedFallbackModel ? ' (fallback)' : ''}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant">
                    {textResult.latencyMs} ms
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant">
                    Zod retries: {textResult.validationRetries}
                  </span>
                </div>
                <pre className="text-xs font-mono bg-surface-container-lowest p-3 rounded-md border border-outline-variant overflow-x-auto text-on-surface">
                  {JSON.stringify(textResult.data, null, 2)}
                </pre>
              </div>
            )}
          </section>

          {/* 2. Image OCR Test */}
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">
              2. Image OCR → JSON Test
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant cursor-pointer hover:bg-secondary hover:text-on-secondary transition-colors font-body text-label-md">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  add_a_photo
                </span>
                Upload Textbook Photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={loadSampleImage}
                className="px-4 py-2.5 rounded-full bg-butter-yellow text-on-butter-yellow border border-outline-variant font-body text-label-md hover:opacity-90"
              >
                Load Sample Page
              </button>
            </div>

            {image && (
              <div className="flex flex-col gap-2">
                <img
                  src={image.previewDataUrl}
                  alt="Prepared textbook page"
                  className="w-full max-h-48 object-contain rounded-md border-2 border-outline-variant bg-surface"
                />
                <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {image.originalWidth}×{image.originalHeight} → {image.width}×{image.height} px •{' '}
                  {image.mimeType} • ~{Math.round(image.approxBytes / 1024)} KB
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={runImageOcrTest}
              disabled={imgLoading}
              className="self-start inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 disabled:opacity-60 active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                document_scanner
              </span>
              <span className="font-body text-label-lg">
                {imgLoading ? imgAttemptInfo || 'Scanning...' : 'Test Gemma Image OCR'}
              </span>
            </button>

            {imgError && (
              <div className="rounded-lg bg-error-container border border-error p-4 text-on-error-container font-body text-body-sm">
                {imgError}
              </div>
            )}

            {imgResult && (
              <div className="rounded-lg bg-secondary-container/60 border-2 border-secondary p-4 flex flex-col gap-2">
                <div className="flex flex-wrap gap-2 font-body text-label-sm text-on-secondary-container">
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant">
                    Model: {imgResult.model}
                    {imgResult.usedFallbackModel ? ' (fallback)' : ''}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant">
                    {imgResult.latencyMs} ms
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant">
                    Zod retries: {imgResult.validationRetries}
                  </span>
                </div>
                <pre className="text-xs font-mono bg-surface-container-lowest p-3 rounded-md border border-outline-variant overflow-x-auto text-on-surface">
                  {JSON.stringify(imgResult.data, null, 2)}
                </pre>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
