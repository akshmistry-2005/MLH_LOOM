import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClassroomHeader } from '../components/ClassroomHeader';

const GREETINGS = [
  '"Good morning! Ready to learn?"',
  '"Tap any card to begin today\'s class!"',
  '"Your 7-day streak looks splendid!"',
  '"Got a tricky textbook page? Show me!"',
];

export function HomePage() {
  const [gIdx, setGIdx] = useState(0);
  const [bouncing, setBouncing] = useState(false);

  function cycleGreeting() {
    setBouncing(true);
    window.setTimeout(() => {
      setGIdx((prev) => (prev + 1) % GREETINGS.length);
      setBouncing(false);
    }, 100);
  }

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
                  to="/lesson"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-secondary-container text-on-secondary-container border-2 border-outline-variant hover:bg-secondary hover:text-on-secondary active:scale-95 transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    play_circle
                  </span>
                  <span className="font-body text-label-lg" data-design-text-token="label-lg">
                    Resume: Photosynthesis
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

                {/* Professor Loom 2D SVG (Idle Wave Pose) */}
                <button
                  type="button"
                  onClick={cycleGreeting}
                  aria-label="Say hello to Professor Loom"
                  className="group relative flex flex-col items-center rounded-lg focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                  <div
                    style={{ transform: bouncing ? 'scale(0.95)' : 'scale(1)' }}
                    className="mb-2 px-3.5 py-2 rounded-lg bg-surface-container-lowest border-2 border-primary shadow-sm text-on-surface font-chalk text-chalk-sm transition-transform duration-state-change group-hover:scale-105"
                  >
                    {GREETINGS[gIdx]}
                  </div>
                  <svg viewBox="0 0 140 175" className="w-36 h-44 anim-float" aria-hidden="true">
                    {/* Wooden Ruler in Left Hand */}
                    <rect
                      x="14"
                      y="92"
                      width="10"
                      height="58"
                      rx="3"
                      fill="#D9BC94"
                      stroke="#3A2714"
                      strokeWidth="2"
                      transform="rotate(-14 19 120)"
                    />
                    <line x1="16" y1="102" x2="21" y2="101" stroke="#3A2714" strokeWidth="1.5" />
                    <line x1="17" y1="112" x2="22" y2="111" stroke="#3A2714" strokeWidth="1.5" />
                    <line x1="18" y1="122" x2="23" y2="121" stroke="#3A2714" strokeWidth="1.5" />
                    {/* Tweed Coat Body */}
                    <path
                      d="M36 105 C36 86, 104 86, 104 105 L110 165 L30 165 Z"
                      fill="#6E7B68"
                      stroke="#143B3D"
                      strokeWidth="2.5"
                    />
                    {/* Tweed Lapels & Shirt */}
                    <polygon
                      points="70,92 56,125 84,125"
                      fill="#FAF5EA"
                      stroke="#143B3D"
                      strokeWidth="2"
                    />
                    {/* Bowtie */}
                    <polygon
                      points="70,98 60,93 60,103"
                      fill="#316387"
                      stroke="#143B3D"
                      strokeWidth="1.5"
                    />
                    <polygon
                      points="70,98 80,93 80,103"
                      fill="#316387"
                      stroke="#143B3D"
                      strokeWidth="1.5"
                    />
                    <circle cx="70" cy="98" r="3" fill="#F3E3B4" stroke="#143B3D" strokeWidth="1.5" />
                    {/* Waving Right Arm */}
                    <g className="anim-wave">
                      <path
                        d="M102 106 C118 96, 126 78, 122 64"
                        fill="none"
                        stroke="#6E7B68"
                        strokeWidth="14"
                        strokeLinecap="round"
                      />
                      <path
                        d="M102 106 C118 96, 126 78, 122 64"
                        fill="none"
                        stroke="#143B3D"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="122"
                        cy="60"
                        r="8"
                        fill="#F5D5B8"
                        stroke="#143B3D"
                        strokeWidth="2"
                      />
                    </g>
                    {/* Head */}
                    <circle
                      cx="70"
                      cy="58"
                      r="28"
                      fill="#F5D5B8"
                      stroke="#143B3D"
                      strokeWidth="2.5"
                    />
                    {/* Fluffy White Hair */}
                    <path
                      d="M40 52 C38 30, 56 22, 70 24 C84 22, 102 30, 100 52 C94 42, 84 40, 70 40 C56 40, 46 42, 40 52 Z"
                      fill="#FFFDF8"
                      stroke="#143B3D"
                      strokeWidth="2.5"
                    />
                    <circle cx="42" cy="48" r="7" fill="#FFFDF8" stroke="#143B3D" strokeWidth="2" />
                    <circle cx="98" cy="48" r="7" fill="#FFFDF8" stroke="#143B3D" strokeWidth="2" />
                    {/* Eyes & Rimless Glasses */}
                    <circle cx="59" cy="58" r="3" fill="#143B3D" />
                    <circle cx="81" cy="58" r="3" fill="#143B3D" />
                    <circle
                      cx="59"
                      cy="58"
                      r="9"
                      fill="#DBEAF7"
                      fillOpacity="0.35"
                      stroke="#3E5D5F"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx="81"
                      cy="58"
                      r="9"
                      fill="#DBEAF7"
                      fillOpacity="0.35"
                      stroke="#3E5D5F"
                      strokeWidth="1.8"
                    />
                    <line x1="68" y1="58" x2="72" y2="58" stroke="#3E5D5F" strokeWidth="1.8" />
                    {/* Rosy Cheeks & White Mustache */}
                    <ellipse cx="49" cy="66" rx="4" ry="2.5" fill="#E8A598" opacity="0.6" />
                    <ellipse cx="91" cy="66" rx="4" ry="2.5" fill="#E8A598" opacity="0.6" />
                    <path
                      d="M56 71 Q63 66 70 71 Q77 66 84 71 Q77 77 70 74 Q63 77 56 71 Z"
                      fill="#FFFDF8"
                      stroke="#143B3D"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M64 78 Q70 82 76 78"
                      fill="none"
                      stroke="#143B3D"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span
                    className="font-body text-label-sm text-on-surface-variant mt-1"
                    data-design-text-token="label-sm"
                  >
                    Tap Professor Loom to wave
                  </span>
                </button>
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
            {/* Card 1: Make a Lesson */}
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

            {/* Card 2: Open Notebook */}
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

            {/* Card 3: Plan My Goal */}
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
