import { useEffect, useState } from 'react';
import { ClassroomHeader } from '../components/ClassroomHeader';

const PRESETS = [15, 25, 45, 60];

function formatTime(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FocusModePage() {
  const [minutes, setMinutes] = useState(25);
  const [remainingSec, setRemainingSec] = useState(25 * 60);
  const [active, setActive] = useState(false);
  const [showTabWarn, setShowTabWarn] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setRemainingSec((sec) => (sec > 0 ? sec - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  function pickMinutes(m: number) {
    setMinutes(m);
    setRemainingSec(m * 60);
  }

  function startFocus() {
    setRemainingSec(minutes * 60);
    setShowTabWarn(false);
    setShowExitConfirm(false);
    setActive(true);
  }

  function confirmExit() {
    setActive(false);
    setShowTabWarn(false);
    setShowExitConfirm(false);
    setRemainingSec(minutes * 60);
  }

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      <ClassroomHeader activeNav="focus" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-xl flex flex-col items-center justify-center gap-gutter-lg">
        {!active ? (
          <section className="w-full rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-8 shadow-md flex flex-col items-center text-center gap-6">
            <span
              className="px-3.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-body text-label-sm"
              data-design-text-token="label-sm"
            >
              Required before starting
            </span>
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
              Choose a quiet study duration. Professor Loom will stay at his desk and keep watch
              until the bell rings.
            </p>

            {/* Cute Wall Clock */}
            <div className="w-44 h-44 rounded-full bg-wood-desk p-3 border-4 border-outline-variant shadow-sm flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-surface-container-lowest border-2 border-outline-variant flex flex-col items-center justify-center gap-1">
                <span className="font-headline text-display-lg-mobile text-on-surface tabular-nums">
                  {String(minutes).padStart(2, '0')}:00
                </span>
                <span className="font-chalk text-chalk-sm text-on-surface-variant">Focus Time</span>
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
                  onClick={() => pickMinutes(m)}
                  className={
                    minutes === m
                      ? 'px-5 py-2.5 rounded-full bg-secondary-container border-2 border-secondary font-body text-label-lg text-on-secondary-container'
                      : 'px-5 py-2.5 rounded-full bg-surface-container-low border-2 border-outline-variant font-body text-label-lg text-on-surface hover:border-primary'
                  }
                >
                  {m} min
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={startFocus}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                notifications_active
              </span>
              <span className="font-body text-label-lg" data-design-text-token="label-lg">
                Enter Quiet Focus Mode
              </span>
            </button>
          </section>
        ) : (
          <section className="w-full rounded-xl bg-surface-container-low border-2 border-secondary p-8 sm:p-12 shadow-md flex flex-col items-center text-center gap-6">
            <span className="px-4 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-md">
              Quiet Study in Progress
            </span>

            {/* Sleepy-Watchful Professor Loom */}
            <svg
              viewBox="0 0 140 150"
              className="w-36 h-36 anim-sleepy"
              aria-label="Sleepy watchful Professor Loom"
            >
              <path
                d="M36 95 C36 76, 104 76, 104 95 L110 145 L30 145 Z"
                fill="#6E7B68"
                stroke="#143B3D"
                strokeWidth="2.5"
              />
              <circle cx="70" cy="52" r="28" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2.5" />
              <path
                d="M40 46 C38 24, 56 16, 70 18 C84 16, 102 24, 100 46 C94 36, 84 34, 70 34 C56 34, 46 36, 40 46 Z"
                fill="#FFFDF8"
                stroke="#143B3D"
                strokeWidth="2.5"
              />
              <path
                d="M53 52 Q59 56 65 52"
                fill="none"
                stroke="#143B3D"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M75 52 Q81 56 87 52"
                fill="none"
                stroke="#143B3D"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle
                cx="59"
                cy="52"
                r="9"
                fill="#DBEAF7"
                fillOpacity="0.35"
                stroke="#3E5D5F"
                strokeWidth="1.8"
              />
              <circle
                cx="81"
                cy="52"
                r="9"
                fill="#DBEAF7"
                fillOpacity="0.35"
                stroke="#3E5D5F"
                strokeWidth="1.8"
              />
              <path
                d="M56 65 Q63 60 70 65 Q77 60 84 65 Q77 71 70 68 Q63 71 56 65 Z"
                fill="#FFFDF8"
                stroke="#143B3D"
                strokeWidth="1.8"
              />
              <text x="108" y="30" fontFamily="Patrick Hand, sans-serif" fontSize="18" fill="#3E5D5F">
                zZ
              </text>
            </svg>

            <div className="font-headline text-display-lg text-on-surface tabular-nums">
              {formatTime(remainingSec)}
            </div>
            <p
              className="font-chalk text-chalk-md text-on-surface-variant"
              data-design-text-token="chalk-md"
            >
              &quot;Shh... Professor Loom is keeping watch while you study.&quot;
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowTabWarn(true)}
                className="px-4 py-2 rounded-full bg-butter-yellow text-on-butter-yellow border border-outline-variant font-body text-label-md"
              >
                Simulate Tab Leave
              </button>
              <button
                type="button"
                onClick={() => setShowExitConfirm(true)}
                className="px-5 py-2.5 rounded-full bg-error-container text-on-error-container border border-error font-body text-label-md hover:opacity-90"
              >
                Emergency Exit
              </button>
            </div>

            {showTabWarn && (
              <div className="w-full max-w-md rounded-lg bg-butter-yellow border-2 border-outline-variant p-4 shadow-sm flex items-center justify-between gap-3">
                <span className="font-body text-body-sm text-on-butter-yellow text-left">
                  Professor Loom noticed you leaving the tab! Stay in class to keep your streak.
                </span>
                <button
                  type="button"
                  onClick={() => setShowTabWarn(false)}
                  className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-sm shrink-0"
                >
                  Stay
                </button>
              </div>
            )}

            {showExitConfirm && (
              <div className="w-full max-w-md rounded-lg bg-error-container border-2 border-error p-4 shadow-sm flex flex-col gap-3">
                <p className="font-body text-body-md text-on-error-container">
                  End your Focus Mode early? Your timer will reset.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={confirmExit}
                    className="px-4 py-2 rounded-full bg-error text-on-error font-body text-label-md"
                  >
                    Yes, End Session
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExitConfirm(false)}
                    className="px-4 py-2 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-md"
                  >
                    Keep Studying
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
