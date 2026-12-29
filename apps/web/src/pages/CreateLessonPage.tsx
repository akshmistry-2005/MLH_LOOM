import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClassroomHeader } from '../components/ClassroomHeader';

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
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('English');
  const [photoTitle, setPhotoTitle] = useState('Drag a textbook photo here');
  const [photoSub, setPhotoSub] = useState('Or click to attach a sample page (JPG, PNG)');
  const [thinking, setThinking] = useState(false);
  const [doneSteps, setDoneSteps] = useState(0);
  const [ready, setReady] = useState(false);
  const [thought, setThought] = useState('"Drop in a paragraph and I\'ll sketch the scenes!"');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  function simulatePhoto() {
    setPhotoTitle('Attached: Biology_Ch4_Page12.jpg');
    setPhotoSub('Textbook diagram detected • Ready to animate');
  }

  function startGeneration() {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    setThinking(true);
    setReady(false);
    setDoneSteps(0);
    setThought(`"Hmm... crafting your ${language} lesson!"`);

    let idx = 0;
    timerRef.current = window.setInterval(() => {
      if (idx < STEPS.length) {
        idx += 1;
        setDoneSteps(idx);
      } else {
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setThinking(false);
        setReady(true);
        setThought('"All done! Your animated board is ready!"');
      }
    }, 650);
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
                    onClick={() => setText(SAMPLES.photosynthesis)}
                    className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-sm hover:bg-butter-yellow transition-colors"
                  >
                    Try: Photosynthesis
                  </button>
                  <button
                    type="button"
                    onClick={() => setText(SAMPLES.gravity)}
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

              {/* Photo Dropzone */}
              <button
                type="button"
                onClick={simulatePhoto}
                className="w-full text-left rounded-lg border-2 border-dashed border-butter-yellow p-5 flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer hover:opacity-95 transition-opacity"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-md bg-butter-yellow text-on-butter-yellow flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      add_a_photo
                    </span>
                  </div>
                  <div>
                    <p
                      className="font-headline text-headline-sm text-on-chalkboard"
                      data-design-text-token="headline-sm"
                    >
                      {photoTitle}
                    </p>
                    <p
                      className="font-body text-body-sm text-on-chalkboard opacity-90"
                      data-design-text-token="body-sm"
                    >
                      {photoSub}
                    </p>
                  </div>
                </div>
                <span className="px-4 py-2 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-md shrink-0">
                  Choose Photo
                </span>
              </button>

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
                    onChange={(e) => setLanguage(e.target.value)}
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
                  onClick={startGeneration}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-butter-yellow text-on-butter-yellow shadow-sm hover:opacity-95 active:scale-95 transition-transform duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-body text-label-lg" data-design-text-token="label-lg">
                    Animate Lesson
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Professor Loom Thinking & Stepped Progress */}
          <aside className="lg:col-span-4 rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col items-center gap-5">
            {/* Thought Bubble */}
            <div className="w-full rounded-lg bg-tertiary-container text-on-tertiary-container p-4 text-center border border-outline-variant">
              <p className="font-chalk text-chalk-md" data-design-text-token="chalk-md">
                {thought}
              </p>
            </div>

            {/* Professor Loom 2D SVG (Thinking Pose) */}
            <svg viewBox="0 0 140 175" className="w-40 h-48" aria-label="Professor Loom thinking">
              <rect
                x="16"
                y="96"
                width="10"
                height="54"
                rx="3"
                fill="#D9BC94"
                stroke="#3A2714"
                strokeWidth="2"
                transform="rotate(-10 21 122)"
              />
              <path
                d="M36 105 C36 86, 104 86, 104 105 L110 165 L30 165 Z"
                fill="#6E7B68"
                stroke="#143B3D"
                strokeWidth="2.5"
              />
              <polygon
                points="70,92 56,125 84,125"
                fill="#FAF5EA"
                stroke="#143B3D"
                strokeWidth="2"
              />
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
              {/* Head */}
              <circle cx="70" cy="58" r="28" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2.5" />
              <path
                d="M40 52 C38 30, 56 22, 70 24 C84 22, 102 30, 100 52 C94 42, 84 40, 70 40 C56 40, 46 42, 40 52 Z"
                fill="#FFFDF8"
                stroke="#143B3D"
                strokeWidth="2.5"
              />
              <circle cx="42" cy="48" r="7" fill="#FFFDF8" stroke="#143B3D" strokeWidth="2" />
              <circle cx="98" cy="48" r="7" fill="#FFFDF8" stroke="#143B3D" strokeWidth="2" />
              {/* Eyes & Glowing Glasses */}
              <circle cx="59" cy="57" r="3" fill="#143B3D" />
              <circle cx="81" cy="57" r="3" fill="#143B3D" />
              <circle
                cx="59"
                cy="57"
                r="9"
                fill="#F3E3B4"
                fillOpacity="0.3"
                stroke="#3E5D5F"
                strokeWidth="2"
                className={thinking ? 'anim-glasses' : ''}
              />
              <circle
                cx="81"
                cy="57"
                r="9"
                fill="#F3E3B4"
                fillOpacity="0.3"
                stroke="#3E5D5F"
                strokeWidth="2"
                className={thinking ? 'anim-glasses' : ''}
              />
              <line x1="68" y1="57" x2="72" y2="57" stroke="#3E5D5F" strokeWidth="2" />
              <path
                d="M56 71 Q63 66 70 71 Q77 66 84 71 Q77 77 70 74 Q63 77 56 71 Z"
                fill="#FFFDF8"
                stroke="#143B3D"
                strokeWidth="1.8"
              />
              {/* Chin Scratch Hand */}
              <g className={thinking ? 'anim-chin' : ''}>
                <path
                  d="M98 112 C104 94, 90 86, 78 82"
                  fill="none"
                  stroke="#6E7B68"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M98 112 C104 94, 90 86, 78 82"
                  fill="none"
                  stroke="#143B3D"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="75" cy="81" r="7" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2" />
              </g>
              {/* Thought Dots */}
              {thinking && (
                <g>
                  <circle
                    cx="112"
                    cy="36"
                    r="3.5"
                    fill="#F3E3B4"
                    stroke="#143B3D"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="122"
                    cy="24"
                    r="5"
                    fill="#F3E3B4"
                    stroke="#143B3D"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="96"
                    y="4"
                    width="38"
                    height="18"
                    rx="9"
                    fill="#FFFDF8"
                    stroke="#143B3D"
                    strokeWidth="1.5"
                  />
                  <text
                    x="115"
                    y="16"
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="bold"
                    fill="#143B3D"
                  >
                    ...
                  </text>
                </g>
              )}
            </svg>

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

            {ready && (
              <Link
                to="/lesson"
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
