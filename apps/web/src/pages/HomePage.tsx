import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { ProfessorLoom } from '../components/ProfessorLoom';
import { useClassroom } from '../context/ClassroomContext';

export function HomePage() {
  const { lessons, streak } = useClassroom();
  const [gIdx, setGIdx] = useState(0);

  const greetings = [
    '"Good morning! Ready to learn?"',
    '"Tap any card to begin today\'s class!"',
    streak.currentStreak > 0
      ? `"Your ${streak.currentStreak}-day streak looks splendid!"`
      : '"Start your very first study streak today!"',
    '"Got a tricky textbook page? Show me!"',
  ];

  const latestLesson = lessons[0];

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      <ClassroomHeader activeNav="board" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg md:py-section flex flex-col gap-gutter-xl">
        {/* Hero: Classroom Door & Professor Loom Greeting */}
        <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 md:p-10 shadow-sm relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-tertiary-container text-on-tertiary-container">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  wb_sunny
                </span>
                <span className="font-body text-label-md" data-design-text-token="label-md">
                  Room 104 • Morning Study Session
                </span>
              </div>

              <h1
                className="font-headline text-display-lg-mobile md:text-display-lg text-on-surface text-balance"
                data-design-text-token="display-lg"
              >
                Welcome back to your cozy classroom!
              </h1>

              <p
                className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty"
                data-design-text-token="body-lg"
              >
                Turn any textbook paragraph or page photo into an animated chalk lesson, sketch
                ideas in your notebook, or walk your study path with Professor Loom.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/create"
                  data-component-id="button-with-icon"
                  data-component-type="button"
                  data-component-variant="with-icon"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-body text-label-lg" data-design-text-token="label-lg">
                    Make a Lesson
                  </span>
                </Link>

                <Link
                  to={latestLesson ? `/lesson/${latestLesson.id}` : '/lesson'}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-secondary-container text-on-secondary-container border-2 border-outline-variant hover:bg-secondary hover:text-on-secondary active:scale-95 transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    play_circle
                  </span>
                  <span className="font-body text-label-lg" data-design-text-token="label-lg">
                    {latestLesson
                      ? `Resume: ${latestLesson.title.slice(0, 26)}`
                      : 'Resume: Photosynthesis'}
                  </span>
                </Link>
              </div>
            </div>

            {/* Classroom Door + Professor Loom Mascot */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
              <div className="relative w-full max-w-sm rounded-xl bg-surface-container-low border-2 border-outline-variant p-5 flex items-end justify-center gap-4">
                {/* Classroom Door Arch */}
                <div className="w-40 h-56 rounded-t-full bg-wood-desk border-4 border-outline-variant flex flex-col items-center justify-between p-3 shadow-inner relative shrink-0">
                  <div className="w-24 h-20 rounded-t-full bg-tertiary-container border-2 border-outline-variant flex items-center justify-center">
                    <span
                      className="font-chalk text-chalk-sm text-on-tertiary-container"
                      data-design-text-token="chalk-sm"
                    >
                      Room 104
                    </span>
                  </div>
                  <div className="w-3 h-3 rounded-full bg-butter-yellow border border-outline self-end mr-2" />
                  <span
                    className="font-body text-label-sm text-on-wood-desk bg-butter-yellow px-2.5 py-0.5 rounded-full border border-outline-variant"
                    data-design-text-token="label-sm"
                  >
                    Open
                  </span>
                </div>

                {/* Reusable Professor Loom 2D SVG (Idle Wave Pose) */}
                <ProfessorLoom
                  pose="idle"
                  size="md"
                  speechBubble={greetings[gIdx]}
                  label="Tap Professor Loom to wave"
                  onClick={() => setGIdx((prev) => (prev + 1) % greetings.length)}
                  ariaLabel="Say hello to Professor Loom"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Three Big Classroom Entrance Cards */}
        <section aria-labelledby="entrance-actions-heading" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2
              id="entrance-actions-heading"
              className="font-headline text-headline-md text-on-surface"
              data-design-text-token="headline-md"
            >
              Choose your desk activity
            </h2>
            <span
              className="font-chalk text-chalk-sm text-on-surface-variant hidden sm:inline"
              data-design-text-token="chalk-sm"
            >
              Everything saves automatically
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <Link
              to="/create"
              data-component-id="card-interactive"
              data-component-type="card"
              data-component-variant="interactive"
              className="h-full rounded-lg bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm hover:-translate-y-1 hover:border-primary active:scale-95 transition-transform duration-state-change ease-state-change flex flex-col justify-between gap-5 group"
            >
              <div className="flex flex-col gap-3">
                <div className="w-14 h-14 rounded-md bg-chalkboard text-on-chalkboard flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-state-change">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    draw
                  </span>
                </div>
                <header className="flex flex-col gap-1">
                  <h3
                    className="font-headline text-headline-sm text-on-surface"
                    data-design-text-token="headline-sm"
                  >
                    Make a Lesson
                  </h3>
                  <p
                    className="font-body text-body-sm text-on-surface-variant"
                    data-design-text-token="body-sm"
                  >
                    Paste text or snap a textbook page
                  </p>
                </header>
                <p className="font-body text-body-md text-on-surface" data-design-text-token="body-md">
                  Professor Loom reads your notes and draws a multi-scene animated chalkboard lesson
                  in your language.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                <span
                  className="font-body text-label-md text-primary"
                  data-design-text-token="label-md"
                >
                  Open Chalkboard
                </span>
                <span
                  className="material-symbols-outlined text-primary group-hover:translate-x-1 transition-transform"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </div>
            </Link>

            <Link
              to="/notebook"
              data-component-id="card-interactive"
              data-component-type="card"
              data-component-variant="interactive"
              className="h-full rounded-lg bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm hover:-translate-y-1 hover:border-secondary active:scale-95 transition-transform duration-state-change ease-state-change flex flex-col justify-between gap-5 group"
            >
              <div className="flex flex-col gap-3">
                <div className="w-14 h-14 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-state-change">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    edit_note
                  </span>
                </div>
                <header className="flex flex-col gap-1">
                  <h3
                    className="font-headline text-headline-sm text-on-surface"
                    data-design-text-token="headline-sm"
                  >
                    Open Notebook
                  </h3>
                  <p
                    className="font-body text-body-sm text-on-surface-variant"
                    data-design-text-token="body-sm"
                  >
                    Type, sketch &amp; diagram freely
                  </p>
                </header>
                <p className="font-body text-body-md text-on-surface" data-design-text-token="body-md">
                  Write on warm lined paper, drag sticky notes and flow shapes, and keep all your
                  study books on one shelf.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                <span
                  className="font-body text-label-md text-secondary"
                  data-design-text-token="label-md"
                >
                  Browse Bookshelf
                </span>
                <span
                  className="material-symbols-outlined text-secondary group-hover:translate-x-1 transition-transform"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </div>
            </Link>

            <Link
              to="/goals"
              data-component-id="card-interactive"
              data-component-type="card"
              data-component-variant="interactive"
              className="h-full rounded-lg bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm hover:-translate-y-1 hover:border-tertiary active:scale-95 transition-transform duration-state-change ease-state-change flex flex-col justify-between gap-5 group"
            >
              <div className="flex flex-col gap-3">
                <div className="w-14 h-14 rounded-md bg-tertiary-container text-on-tertiary-container flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-state-change">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    route
                  </span>
                </div>
                <header className="flex flex-col gap-1">
                  <h3
                    className="font-headline text-headline-sm text-on-surface"
                    data-design-text-token="headline-sm"
                  >
                    Plan My Goal
                  </h3>
                  <p
                    className="font-body text-body-sm text-on-surface-variant"
                    data-design-text-token="body-sm"
                  >
                    Map checkpoints &amp; earn badges
                  </p>
                </header>
                <p className="font-body text-body-md text-on-surface" data-design-text-token="body-md">
                  Tell Professor Loom your exam or goal and get an interactive hallway of milestones
                  and 10-question tests.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                <span
                  className="font-body text-label-md text-tertiary"
                  data-design-text-token="label-md"
                >
                  View Study Path
                </span>
                <span
                  className="material-symbols-outlined text-tertiary group-hover:translate-x-1 transition-transform"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* Saved Lessons Shelf (appears once lessons exist in IndexedDB) */}
        {lessons.length > 0 && (
          <section className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Saved on your desk
              </h2>
              <span className="font-body text-label-sm text-on-surface-variant tabular-nums">
                {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {lessons.slice(0, 3).map((lesson) => (
                <Link
                  key={lesson.id}
                  to={`/lesson/${lesson.id}`}
                  className="rounded-lg bg-surface-container-lowest border-2 border-outline-variant p-4 hover:border-primary transition-colors flex flex-col gap-1.5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-body text-label-sm">
                      {lesson.subject || 'Lesson'}
                    </span>
                    <span className="font-body text-label-sm text-on-surface-variant">
                      {lesson.language}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-sm text-on-surface truncate">
                    {lesson.title}
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                    {lesson.sourceText}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Wood Desk Strip: Recent Lessons & Quick Focus */}
        <section className="rounded-lg bg-wood-desk border-2 border-outline-variant p-5 md:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center shadow-sm anim-doodle shrink-0">
              <span className="material-symbols-outlined" aria-hidden="true">
                alarm
              </span>
            </div>
            <div>
              <h3
                className="font-headline text-headline-sm text-on-wood-desk"
                data-design-text-token="headline-sm"
              >
                Ready for a quiet 25-minute study sprint?
              </h3>
              <p
                className="font-body text-body-sm text-on-wood-desk"
                data-design-text-token="body-sm"
              >
                Set the classroom wall clock and Professor Loom will keep watch.
              </p>
            </div>
          </div>
          <Link
            to="/focus"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform duration-state-change shrink-0"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              timer
            </span>
            <span className="font-body text-label-lg" data-design-text-token="label-lg">
              Start Focus Clock
            </span>
          </Link>
        </section>
      </main>
    </div>
  );
}
