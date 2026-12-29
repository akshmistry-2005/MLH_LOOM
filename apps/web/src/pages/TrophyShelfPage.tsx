import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { ProfessorLoom } from '../components/ProfessorLoom';
import { useClassroom } from '../context/ClassroomContext';
import { listGoals, saveGoal, type BadgeRecord } from '../lib/db';
import { buildStarterGoalRecord, ensureBadgesForGoal } from '../lib/goalPipeline';

const TONE_CIRCLE: Record<BadgeRecord['tone'], string> = {
  secondary: 'bg-secondary-container text-secondary border-2 border-secondary',
  'butter-yellow': 'bg-butter-yellow text-on-butter-yellow border-2 border-outline-variant',
  tertiary: 'bg-tertiary-container text-tertiary border-2 border-tertiary',
  primary: 'bg-primary-container text-primary border-2 border-primary',
};

export function TrophyShelfPage() {
  const { badges, streak, unlockedBadgeCount, refreshAll } = useClassroom();
  const [infoText, setInfoText] = useState(
    'Tap any unlocked sticker badge above to inspect your achievement!',
  );

  // Ensure starter goal badges exist if user opens Trophy Shelf directly first
  useEffect(() => {
    if (badges.length > 0) return;
    void (async () => {
      let existingGoals = await listGoals();
      if (existingGoals.length === 0) {
        const starter = buildStarterGoalRecord();
        await saveGoal(starter);
        existingGoals = [starter];
      }
      await Promise.all(existingGoals.map((g) => ensureBadgesForGoal(g)));
      await refreshAll();
    })();
  }, [badges.length, refreshAll]);

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      <ClassroomHeader activeNav="trophies" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Streak & Summary Banner */}
        <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <ProfessorLoom pose={unlockedBadgeCount > 0 ? 'celebrating' : 'encouraging'} size="sm" />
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
                Pass a checkpoint test with 80%+ to unlock its sticker badge. Hover to wiggle!
              </p>
            </div>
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
                  {streak.currentStreak} {streak.currentStreak === 1 ? 'Day' : 'Days'}
                </span>
                <span className="font-body text-label-sm text-on-butter-yellow">
                  Current Streak (Best: {streak.longestStreak})
                </span>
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
                  {unlockedBadgeCount} / {badges.length}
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
            {badges.map((b, idx) =>
              b.unlocked ? (
                <motion.button
                  key={b.id}
                  type="button"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ rotate: [0, -6, 6, 0], scale: 1.05 }}
                  onClick={() =>
                    setInfoText(
                      `${b.title} (${b.subtitle}) — Unlocked${b.score ? ` with ${b.score}%` : ''}${
                        b.unlockedAt
                          ? ` • ${new Date(b.unlockedAt).toLocaleDateString()}`
                          : ''
                      }`,
                    )
                  }
                  className="trophy-badge rounded-xl bg-surface-container-lowest border-2 border-secondary p-5 shadow-sm flex flex-col items-center text-center gap-2 cursor-pointer"
                >
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center ${TONE_CIRCLE[b.tone]}`}>
                    <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                      {b.icon}
                    </span>
                  </div>
                  <span
                    className="font-headline text-headline-sm text-on-surface"
                    data-design-text-token="headline-sm"
                  >
                    {b.title}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-butter-yellow text-on-butter-yellow font-body text-label-sm">
                    {b.score ? `Unlocked • ${b.score}%` : 'Unlocked'}
                  </span>
                </motion.button>
              ) : (
                <div
                  key={b.id}
                  className="rounded-xl bg-surface-container p-5 border-2 border-dashed border-outline-variant flex flex-col items-center text-center gap-2 opacity-80"
                >
                  <div className="w-16 h-16 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center">
                    <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                      lock
                    </span>
                  </div>
                  <span className="font-headline text-headline-sm text-on-surface">{b.title}</span>
                  <span className="font-body text-label-sm text-on-surface-variant">
                    {b.subtitle}
                  </span>
                </div>
              ),
            )}
          </div>

          {/* Selected Badge Toast */}
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <p className="font-body text-body-md text-on-surface" data-design-text-token="body-md">
              {infoText}
            </p>
            <Link
              to="/goals"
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
