import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { ProfessorLoom } from '../components/ProfessorLoom';
import { useClassroom } from '../context/ClassroomContext';

const PRESETS = [15, 25, 45, 60];
const MIN_MINUTES = 1;
const MAX_MINUTES = 180;

function formatTime(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface SessionSummary {
  completed: boolean;
  plannedMinutes: number;
  studiedMinutes: number;
  violations: number;
}

export function FocusModePage() {
  const { streak, logActivity } = useClassroom();

  // Mandatory fresh selection EVERY time (starts null — never pre-selected)
  const [selectedMinutes, setSelectedMinutes] = useState<number | null>(null);
  const [customInput, setCustomInput] = useState('');
  const [active, setActive] = useState(false);
  const [totalSessionSec, setTotalSessionSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [violations, setViolations] = useState(0);
  const [showTabWarn, setShowTabWarn] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const leftAtRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const exitFullscreenSafe = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen exit restrictions
    }
  }, []);

  const endSession = useCallback(
    async (completed: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      const elapsedSec = Math.max(0, totalSessionSec - remainingSec);
      const studiedMinutes = completed
        ? Math.round(totalSessionSec / 60)
        : Math.floor(elapsedSec / 60);

      setActive(false);
      setShowTabWarn(false);
      setShowExitConfirm(false);
      setSummary({
        completed,
        plannedMinutes: Math.round(totalSessionSec / 60),
        studiedMinutes,
        violations,
      });
      // Reset mandatory timer so user must pick again before starting next session
      setSelectedMinutes(null);
      setCustomInput('');

      await exitFullscreenSafe();

      if (completed || studiedMinutes > 0) {
        await logActivity({
          totalFocusMinutes: studiedMinutes,
          totalFocusSessions: completed ? 1 : 0,
        });
      }
    },
    [totalSessionSec, remainingSec, violations, exitFullscreenSafe, logActivity],
  );

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Countdown tick
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setRemainingSec((sec) => {
        if (sec <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  // Handle session completion when countdown reaches 0
  useEffect(() => {
    if (active && totalSessionSec > 0 && remainingSec === 0) {
      void endSession(true);
    }
  }, [active, totalSessionSec, remainingSec, endSession]);

  // Real visibilitychange, window blur & beforeunload guards while Focus Mode is active
  useEffect(() => {
    if (!active) return;

    const markDeparture = () => {
      if (leftAtRef.current === null) {
        leftAtRef.current = Date.now();
      }
    };

    const markReturn = () => {
      if (leftAtRef.current !== null) {
        leftAtRef.current = null;
        setViolations((v) => v + 1);
        setShowTabWarn(true);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        markDeparture();
      } else {
        markReturn();
      }
    };

    const handleBlur = () => {
      markDeparture();
    };

    const handleFocus = () => {
      markReturn();
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      leftAtRef.current = null;
    };
  }, [active]);

  function pickPreset(m: number) {
    setSelectedMinutes(m);
    setCustomInput('');
    setSummary(null);
  }

  function handleCustomChange(raw: string) {
    setCustomInput(raw);
    setSummary(null);
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= MIN_MINUTES && parsed <= MAX_MINUTES) {
      setSelectedMinutes(parsed);
    } else {
      setSelectedMinutes(null);
    }
  }

  async function startFocus() {
    if (selectedMinutes === null) return;
    const sec = selectedMinutes * 60;
    finishedRef.current = false;
    leftAtRef.current = null;
    setSummary(null);
    setViolations(0);
    setShowTabWarn(false);
    setShowExitConfirm(false);
    setTotalSessionSec(sec);
    setRemainingSec(sec);
    setActive(true);

    // Enter Fullscreen API cleanly when permitted
    try {
      const target = overlayRef.current ?? document.documentElement;
      if (target.requestFullscreen && !document.fullscreenElement) {
        await target.requestFullscreen();
      }
    } catch {
      // Distraction-free full-viewport overlay still runs gracefully
    }
  }

  const progress =
    totalSessionSec > 0 ? Math.max(0, Math.min(1, 1 - remainingSec / totalSessionSec)) : 0;
  const ringRadius = 92;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress);

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      {!active && <ClassroomHeader activeNav="focus" />}

      {!active ? (
        <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-xl flex flex-col items-center justify-center gap-gutter-lg">
          {/* Post-session summary banner */}
          {summary && (
            <motion.section
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full rounded-xl bg-surface-container-lowest border-2 border-secondary p-6 shadow-sm flex flex-col sm:flex-row items-center gap-5"
            >
              <ProfessorLoom
                pose={summary.completed ? 'celebrating' : 'encouraging'}
                size="sm"
              />
              <div className="flex-1 text-center sm:text-left flex flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  {summary.completed
                    ? `Quiet session complete! (${summary.plannedMinutes} min)`
                    : 'Session ended early'}
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {summary.completed
                    ? `Wonderful focus! Professor Loom recorded ${summary.studiedMinutes} quiet minute(s).`
                    : `Recorded ${summary.studiedMinutes} full minute(s) studied before exit.`}{' '}
                  Tab switches noticed: <strong>{summary.violations}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSummary(null)}
                className="px-4 py-1.5 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm hover:bg-surface-container shrink-0"
              >
                Dismiss
              </button>
            </motion.section>
          )}

          {/* Setup Card: Mandatory Time Limit on Classroom Wall Clock */}
          <section className="w-full rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 sm:p-8 shadow-md flex flex-col items-center text-center gap-6">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span
                className="px-3.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-body text-label-sm"
                data-design-text-token="label-sm"
              >
                Time limit required every session
              </span>
              {(streak.totalFocusMinutes > 0 || streak.totalFocusSessions > 0) && (
                <span className="px-3.5 py-1 rounded-full bg-butter-yellow text-on-butter-yellow border border-outline-variant font-body text-label-sm tabular-nums">
                  {streak.totalFocusSessions} sessions • {streak.totalFocusMinutes} min total
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <h1
                className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface"
                data-design-text-token="headline-lg"
              >
                Set the Classroom Wall Clock
              </h1>
              <p
                className="font-body text-body-md text-on-surface-variant max-w-prose"
                data-design-text-token="body-md"
              >
                Pick a study duration before entering Focus Mode. Professor Loom will keep quiet
                watch until the bell rings.
              </p>
            </div>

            {/* Cute Wall Clock */}
            <div className="w-44 h-44 rounded-full bg-wood-desk p-3 border-4 border-outline-variant shadow-sm flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-surface-container-lowest border-2 border-outline-variant flex flex-col items-center justify-center gap-1">
                <span className="font-headline text-display-lg-mobile text-on-surface tabular-nums">
                  {selectedMinutes !== null
                    ? `${String(selectedMinutes).padStart(2, '0')}:00`
                    : '--:--'}
                </span>
                <span className="font-chalk text-chalk-sm text-on-surface-variant">
                  {selectedMinutes !== null ? 'Focus Time' : 'Pick limit'}
                </span>
              </div>
            </div>

            {/* Required Duration Presets */}
            <div
              className="flex flex-wrap items-center justify-center gap-2.5"
              role="group"
              aria-label="Select focus minutes"
            >
              {PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => pickPreset(m)}
                  aria-pressed={selectedMinutes === m && customInput === ''}
                  className={
                    selectedMinutes === m && customInput === ''
                      ? 'px-5 py-2.5 rounded-full bg-secondary-container border-2 border-secondary font-body text-label-lg text-on-secondary-container'
                      : 'px-5 py-2.5 rounded-full bg-surface-container-low border-2 border-outline-variant font-body text-label-lg text-on-surface hover:border-primary'
                  }
                >
                  {m} min
                </button>
              ))}
            </div>

            {/* Optional Custom Minutes Input */}
            <label className="flex items-center gap-2.5 font-body text-body-sm text-on-surface-variant">
              <span>Or custom:</span>
              <input
                type="number"
                min={MIN_MINUTES}
                max={MAX_MINUTES}
                inputMode="numeric"
                value={customInput}
                onChange={(e) => handleCustomChange(e.target.value)}
                placeholder="1–180"
                aria-label="Custom focus duration in minutes"
                className="w-24 rounded-full bg-surface border-2 border-outline-variant px-3.5 py-1.5 text-center font-body text-body-md text-on-surface focus:border-primary focus:ring-0 tabular-nums"
              />
              <span>min</span>
            </label>

            <button
              type="button"
              disabled={selectedMinutes === null}
              onClick={() => void startFocus()}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 disabled:bg-surface-container-high disabled:text-on-surface-variant disabled:opacity-70 disabled:cursor-not-allowed active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                fullscreen
              </span>
              <span className="font-body text-label-lg" data-design-text-token="label-lg">
                {selectedMinutes !== null
                  ? `Enter Quiet Focus Mode (${selectedMinutes} min)`
                  : 'Choose a Time Limit First'}
              </span>
            </button>

            {/* Honest Browser-Limitation Hint */}
            <div className="w-full max-w-lg rounded-lg bg-surface-container-low border border-outline-variant px-4 py-3 flex items-start gap-2.5 text-left">
              <span
                className="material-symbols-outlined text-tertiary text-body-lg mt-0.5 shrink-0"
                aria-hidden="true"
              >
                info
              </span>
              <p className="font-body text-body-sm text-on-surface-variant">
                <strong>Heads-up:</strong> Browsers cannot block OS notifications or truly lock
                tabs. Please turn on <strong>Do Not Disturb</strong> on your device for a fully
                quiet session. Focus Mode uses fullscreen, tab-switch warnings, and a leave prompt.
              </p>
            </div>
          </section>
        </main>
      ) : (
        /* Distraction-Free Fullscreen Overlay */
        <div
          ref={overlayRef}
          className="fixed inset-0 z-50 bg-surface paper-dots flex flex-col items-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Active Focus Mode"
        >
          <div className="my-auto w-full max-w-2xl rounded-xl bg-surface-container-low border-2 border-secondary p-6 sm:p-8 shadow-lg flex flex-col items-center text-center gap-4 relative">
            {/* Top Status Strip */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <span className="px-4 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-md">
                Quiet Study in Progress
              </span>
              <span
                className={`px-3.5 py-1.5 rounded-full border font-body text-label-sm tabular-nums ${
                  violations > 0
                    ? 'bg-butter-yellow text-on-butter-yellow border-outline-variant'
                    : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
                }`}
              >
                Tab switches: {violations}
              </span>
            </div>

            {/* Wall Clock Progress Ring + Live Countdown */}
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="110"
                  cy="110"
                  r={ringRadius}
                  fill="#FFFDF8"
                  stroke="#D9BC94"
                  strokeWidth="12"
                />
                <circle
                  cx="110"
                  cy="110"
                  r={ringRadius}
                  fill="none"
                  stroke="#426655"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className="font-headline text-headline-lg md:text-display-lg-mobile text-on-surface tabular-nums"
                  aria-live="off"
                >
                  {formatTime(remainingSec)}
                </span>
                <span className="font-chalk text-chalk-sm text-on-surface-variant">
                  {Math.round(progress * 100)}% complete
                </span>
              </div>
            </div>

            {/* Sleepy-Watchful Professor Loom */}
            <ProfessorLoom pose="sleepy" size="sm" />
            <p
              className="font-chalk text-chalk-md text-on-surface-variant"
              data-design-text-token="chalk-md"
            >
              &ldquo;Shh… Professor Loom is keeping watch while you study.&rdquo;
            </p>

            {/* Tab Switch Return Warning */}
            {showTabWarn && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="w-full max-w-md rounded-lg bg-butter-yellow border-2 border-outline-variant p-4 shadow-sm flex items-center justify-between gap-3"
              >
                <span className="font-body text-body-sm text-on-butter-yellow text-left">
                  Welcome back! Professor Loom noticed you switched tabs or left the window (
                  <strong>{violations}</strong> {violations === 1 ? 'time' : 'times'}).
                </span>
                <button
                  type="button"
                  onClick={() => setShowTabWarn(false)}
                  className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-sm shrink-0 hover:opacity-90"
                >
                  Stay Focused
                </button>
              </motion.div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {!isFullscreen && (
                <button
                  type="button"
                  onClick={() => {
                    const target = overlayRef.current ?? document.documentElement;
                    void target.requestFullscreen?.().catch(() => {});
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-md hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    fullscreen
                  </span>
                  Re-enter Fullscreen
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowExitConfirm(true)}
                className="px-5 py-2.5 rounded-full bg-error-container text-on-error-container border border-error font-body text-label-md hover:opacity-90 active:scale-95 transition-transform"
              >
                Emergency Exit
              </button>
            </div>

            {/* Honest DND Reminder */}
            <p className="font-body text-label-sm text-on-surface-variant max-w-md">
              Remember to enable Do Not Disturb on your device — browsers cannot silence OS
              notifications or hard-lock tabs.
            </p>

            {/* Emergency Exit Confirmation Dialog */}
            {showExitConfirm && (
              <div
                role="alertdialog"
                aria-modal="true"
                aria-label="Confirm Emergency Exit"
                className="w-full max-w-md rounded-lg bg-error-container border-2 border-error p-5 shadow-md flex flex-col gap-3"
              >
                <p className="font-body text-body-md text-on-error-container">
                  End your Focus Mode early? Any completed full minutes will be saved, and your
                  timer will reset.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void endSession(false)}
                    className="px-4 py-2 rounded-full bg-error text-on-error font-body text-label-md hover:opacity-95"
                  >
                    Yes, End Session
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExitConfirm(false)}
                    className="px-4 py-2 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-md border border-outline-variant hover:bg-surface-container"
                  >
                    Keep Studying
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
