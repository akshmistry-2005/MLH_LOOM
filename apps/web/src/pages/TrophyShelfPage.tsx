import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClassroomHeader } from '../components/ClassroomHeader';

const UNLOCKED = [
  {
    name: 'Cell Explorer',
    detail: 'Earned Dec 22 • Score 90%',
    icon: 'biotech',
    circleCls: 'bg-secondary-container text-secondary border-2 border-secondary',
  },
  {
    name: 'Sun Catcher',
    detail: 'Earned Dec 24 • Score 100%',
    icon: 'wb_sunny',
    circleCls: 'bg-butter-yellow text-on-butter-yellow border-2 border-outline-variant',
  },
  {
    name: 'Chalk Whiz',
    detail: 'Earned Dec 26 • 5 Lessons',
    icon: 'draw',
    circleCls: 'bg-tertiary-container text-tertiary border-2 border-tertiary',
  },
  {
    name: 'Quiet Owl',
    detail: 'Earned Dec 28 • 4 Focus Sessions',
    icon: 'schedule',
    circleCls: 'bg-primary-container text-primary border-2 border-primary',
  },
];

const LOCKED = [
  { name: 'ATP Master', label: 'Checkpoint 3' },
  { name: 'Cell Divider', label: 'Checkpoint 4' },
  { name: 'DNA Weaver', label: 'Checkpoint 5' },
  { name: 'Valedictorian', label: 'All Checkpoints' },
];

export function TrophyShelfPage() {
  const [infoText, setInfoText] = useState(
    'Tap any unlocked sticker badge above to inspect your achievement!',
  );

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      <ClassroomHeader activeNav="trophies" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Streak & Summary Banner */}
        <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface"
              data-design-text-token="headline-lg"
            >
              Classroom Trophy Shelf
            </h1>
            <p
              className="font-body text-body-md text-on-surface-variant"
              data-design-text-token="body-md"
            >
              Hover any sticker badge to give it a wiggle, or click to see when you earned it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-lg bg-butter-yellow px-5 py-3 border border-outline-variant flex items-center gap-3">
              <span
                className="material-symbols-outlined text-headline-md text-on-butter-yellow"
                aria-hidden="true"
              >
                local_fire_department
              </span>
              <div>
                <span className="font-headline text-headline-sm text-on-butter-yellow block tabular-nums">
                  7 Days
                </span>
                <span className="font-body text-label-sm text-on-butter-yellow">Current Streak</span>
              </div>
            </div>
            <div className="rounded-lg bg-secondary-container px-5 py-3 border border-outline-variant flex items-center gap-3">
              <span
                className="material-symbols-outlined text-headline-md text-on-secondary-container"
                aria-hidden="true"
              >
                military_tech
              </span>
              <div>
                <span className="font-headline text-headline-sm text-on-secondary-container block tabular-nums">
                  4 / 8
                </span>
                <span className="font-body text-label-sm text-on-secondary-container">
                  Badges Unlocked
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Wooden Trophy Shelf Grid */}
        <section className="rounded-xl bg-wood-desk border-2 border-outline-variant p-6 sm:p-8 shadow-md flex flex-col gap-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {UNLOCKED.map((b) => (
              <button
                key={b.name}
                type="button"
                onClick={() => setInfoText(`${b.name} — ${b.detail}`)}
                className="trophy-badge rounded-xl bg-surface-container-lowest border-2 border-secondary p-5 shadow-sm flex flex-col items-center text-center gap-2 cursor-pointer"
              >
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${b.circleCls}`}>
                  <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                    {b.icon}
                  </span>
                </div>
                <span
                  className="font-headline text-headline-sm text-on-surface"
                  data-design-text-token="headline-sm"
                >
                  {b.name}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-butter-yellow text-on-butter-yellow font-body text-label-sm">
                  Unlocked
                </span>
              </button>
            ))}

            {LOCKED.map((b) => (
              <div
                key={b.name}
                className="rounded-xl bg-surface-container p-5 border-2 border-dashed border-outline-variant flex flex-col items-center text-center gap-2"
              >
                <div className="w-16 h-16 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center">
                  <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                    lock
                  </span>
                </div>
                <span className="font-headline text-headline-sm text-on-surface">{b.name}</span>
                <span className="font-body text-label-sm text-on-surface-variant">{b.label}</span>
              </div>
            ))}
          </div>

          {/* Selected Badge Toast */}
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <p className="font-body text-body-md text-on-surface" data-design-text-token="body-md">
              {infoText}
            </p>
            <Link
              to="/goals/test"
              className="font-body text-label-md text-primary hover:underline shrink-0"
            >
              Earn Next Badge →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
