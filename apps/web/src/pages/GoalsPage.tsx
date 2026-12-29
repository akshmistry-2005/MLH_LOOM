import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClassroomHeader } from '../components/ClassroomHeader';

const CHECKPOINTS = [
  {
    badge: 'Checkpoint 1',
    days: '4 days',
    title: 'Cell Structure',
    subtitle: '4 days • Passed 90%',
    state: 'completed' as const,
    topics: ['Organelles & Membranes', 'Prokaryote vs Eukaryote', 'Active Transport'],
  },
  {
    badge: 'Checkpoint 2',
    days: '5 days',
    title: 'Photosynthesis',
    subtitle: '5 days • Passed 100%',
    state: 'completed' as const,
    topics: ['Light Reactions', 'Chloroplast Anatomy', 'Calvin Cycle'],
  },
  {
    badge: 'Checkpoint 3 • Here!',
    days: '5 days',
    title: 'Cellular Respiration',
    subtitle: '5 days • Unlocked',
    state: 'current' as const,
    topics: ['Glycolysis & Pyruvate', 'Krebs Cycle Steps', 'ATP Synthase Yield'],
  },
  {
    badge: 'Checkpoint 4',
    days: '6 days',
    title: 'Mitosis & Meiosis',
    subtitle: '6 days • Locked',
    state: 'locked' as const,
    topics: ['Cell Cycle Phases', 'Crossing Over', 'Gamete Formation'],
  },
  {
    badge: 'Checkpoint 5 • Final',
    days: '8 days',
    title: 'Genetics & DNA Review',
    subtitle: '8 days • Locked',
    state: 'locked' as const,
    topics: ['Punnett Squares', 'DNA Replication', 'Transcription & Translation'],
  },
];

export function GoalsPage() {
  const [selectedIdx, setSelectedIdx] = useState(2);
  const [showForm, setShowForm] = useState(false);
  const [goalTopic, setGoalTopic] = useState('AP Biology Midterm');
  const [goalWeeks, setGoalWeeks] = useState('4 weeks');
  const [planStatus, setPlanStatus] = useState('');

  const active = CHECKPOINTS[selectedIdx];

  function createGoalPlan() {
    setPlanStatus('Professor Loom is thinking... building your checkpoints!');
    window.setTimeout(() => {
      setPlanStatus(`Hallway updated for ${goalTopic}!`);
    }, 900);
  }

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      <ClassroomHeader activeNav="goals" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Header + Step Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface"
              data-design-text-token="headline-lg"
            >
              Goal Calendar: {goalTopic}
            </h1>
            <p
              className="font-body text-body-md text-on-surface-variant"
              data-design-text-token="body-md"
            >
              Walk the classroom hallway checkpoint by checkpoint. Pass each test with 80%+ to
              unlock the next!
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant hover:bg-secondary hover:text-on-secondary transition-colors"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              edit_calendar
            </span>
            <span className="font-body text-label-lg" data-design-text-token="label-lg">
              New Study Goal (Step 1)
            </span>
          </button>
        </div>

        {/* Step 1: Collapsible Goal Planner Form */}
        {showForm && (
          <section className="rounded-xl bg-surface-container-lowest border-2 border-primary p-6 shadow-md">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span
                    className="font-body text-label-md text-on-surface"
                    data-design-text-token="label-md"
                  >
                    What are you preparing for?
                  </span>
                  <input
                    type="text"
                    value={goalTopic}
                    onChange={(e) => setGoalTopic(e.target.value)}
                    className="rounded-md bg-surface border-2 border-outline-variant px-4 py-3 font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span
                    className="font-body text-label-md text-on-surface"
                    data-design-text-token="label-md"
                  >
                    How much time do you have?
                  </span>
                  <select
                    value={goalWeeks}
                    onChange={(e) => setGoalWeeks(e.target.value)}
                    className="rounded-md bg-surface border-2 border-outline-variant px-4 py-3 font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                  >
                    <option>2 weeks</option>
                    <option>4 weeks</option>
                    <option>6 weeks</option>
                    <option>8 weeks</option>
                  </select>
                </label>
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={createGoalPlan}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      auto_awesome
                    </span>
                    <span className="font-body text-label-lg" data-design-text-token="label-lg">
                      Build My Hallway
                    </span>
                  </button>
                  {planStatus && (
                    <span
                      className="font-body text-body-sm text-on-surface-variant"
                      data-design-text-token="body-sm"
                    >
                      {planStatus}
                    </span>
                  )}
                </div>
              </div>

              <div className="md:col-span-4 flex flex-col items-center text-center gap-2">
                <svg viewBox="0 0 120 120" className="w-24 h-24" aria-hidden="true">
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="#DBEAF7"
                    stroke="#316387"
                    strokeWidth="2.5"
                  />
                  <circle cx="60" cy="54" r="22" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2" />
                  <path
                    d="M36 48 C36 30, 84 30, 84 48 Z"
                    fill="#FFFDF8"
                    stroke="#143B3D"
                    strokeWidth="2"
                  />
                  <circle
                    cx="52"
                    cy="54"
                    r="6"
                    fill="#F3E3B4"
                    fillOpacity="0.5"
                    stroke="#3E5D5F"
                    strokeWidth="1.8"
                  />
                  <circle
                    cx="68"
                    cy="54"
                    r="6"
                    fill="#F3E3B4"
                    fillOpacity="0.5"
                    stroke="#3E5D5F"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M50 65 Q60 72 70 65"
                    fill="none"
                    stroke="#143B3D"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <span
                  className="font-chalk text-chalk-sm text-on-surface"
                  data-design-text-token="chalk-sm"
                >
                  Prof. Loom maps your checkpoints
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Step 2: Interactive Winding Hallway Timeline + Checkpoint Detail Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Interactive Hallway Path */}
          <section className="lg:col-span-8 rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="font-headline text-headline-sm text-on-surface"
                data-design-text-token="headline-sm"
              >
                Classroom Hallway Progress
              </span>
              <span
                className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm tabular-nums"
                data-design-text-token="label-sm"
              >
                2 of 5 Checkpoints Complete
              </span>
            </div>

            {/* Progress Track */}
            <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden">
              <div className="h-full w-2/5 rounded-full bg-secondary" />
            </div>

            {/* Winding Checkpoints Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CHECKPOINTS.map((cp, idx) => {
                const isLast = idx === CHECKPOINTS.length - 1;
                const baseCls =
                  cp.state === 'completed'
                    ? 'bg-secondary-container border-2 border-secondary shadow-sm hover:-translate-y-0.5 transition-transform'
                    : cp.state === 'current'
                      ? 'bg-butter-yellow border-2 border-primary shadow-md hover:-translate-y-0.5 transition-transform relative'
                      : 'bg-surface-container-low border-2 border-dashed border-outline-variant hover:border-outline transition-colors';
                const badgeCls =
                  cp.state === 'completed'
                    ? 'bg-secondary text-on-secondary'
                    : cp.state === 'current'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface';
                const titleCls =
                  cp.state === 'completed'
                    ? 'text-on-secondary-container'
                    : cp.state === 'current'
                      ? 'text-on-butter-yellow'
                      : 'text-on-surface';

                return (
                  <button
                    key={cp.title}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`text-left rounded-lg p-4 ${isLast ? 'sm:col-span-2' : ''} ${baseCls} ${
                      selectedIdx === idx ? 'ring-2 ring-primary-container' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-body text-label-sm ${badgeCls}`}
                      >
                        {cp.badge}
                      </span>
                      {cp.state === 'completed' && (
                        <span className="material-symbols-outlined text-secondary" aria-hidden="true">
                          check_circle
                        </span>
                      )}
                      {cp.state === 'current' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-lowest text-primary font-body text-label-sm anim-bob">
                          <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                            face
                          </span>{' '}
                          Prof. Loom
                        </span>
                      )}
                      {cp.state === 'locked' && (
                        <span
                          className="material-symbols-outlined text-on-surface-variant"
                          aria-hidden="true"
                        >
                          lock
                        </span>
                      )}
                    </div>
                    <h3
                      className={`font-headline text-headline-sm ${titleCls}`}
                      data-design-text-token="headline-sm"
                    >
                      {cp.title}
                    </h3>
                    <p
                      className={`font-body text-body-sm ${titleCls}`}
                      data-design-text-token="body-sm"
                    >
                      {cp.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Checkpoint Detail Card */}
          <aside className="lg:col-span-4 rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span
                className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-body text-label-sm"
                data-design-text-token="label-sm"
              >
                {active.badge.replace(' • Here!', '').replace(' • Final', '')}
              </span>
              <span
                className="font-body text-label-md text-on-surface-variant tabular-nums"
                data-design-text-token="label-md"
              >
                {active.days}
              </span>
            </div>

            <h2
              className="font-headline text-headline-md text-on-surface"
              data-design-text-token="headline-md"
            >
              {active.title}
            </h2>

            <div className="flex flex-col gap-2">
              <span
                className="font-body text-label-md text-on-surface-variant"
                data-design-text-token="label-md"
              >
                Topics inside this checkpoint:
              </span>
              <ul className="flex flex-col gap-2 font-body text-body-md text-on-surface">
                {active.topics.map((topic) => (
                  <li key={topic} className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-body-md">
                      check_small
                    </span>
                    {topic}
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-outline-variant flex flex-col gap-2.5">
              <Link
                to="/goals/test"
                className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform ${
                  active.state === 'locked' ? 'opacity-60' : ''
                }`}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  quiz
                </span>
                <span className="font-body text-label-lg" data-design-text-token="label-lg">
                  {active.state === 'locked'
                    ? 'Pass Checkpoint 3 First'
                    : 'Take Test (10 Questions)'}
                </span>
              </Link>
              <Link
                to="/lesson"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  co_present
                </span>
                <span className="font-body text-label-md" data-design-text-token="label-md">
                  Review Animated Lesson
                </span>
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
