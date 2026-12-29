import { useState } from 'react';
import { ClassroomHeader } from '../components/ClassroomHeader';

const CAPTIONS: Record<string, string[]> = {
  en: [
    '"First, the leaf catches warm sunlight just like a tiny solar panel!"',
    '"Roots sip up water and tiny leaf pores breathe in carbon dioxide."',
    '"Inside the chloroplast, sunlight blends them into sweet glucose!"',
    '"Finally, the plant releases fresh oxygen for us to breathe!"',
  ],
  gu: [
    '"સૌપ્રથમ, પાંદડું નાના સોલાર પેનલની જેમ સૂર્યપ્રકાશ પકડે છે!"',
    '"મૂળ પાણી પીવે છે અને પાંદડા કાર્બન ડાયોક્સાઇડ લે છે."',
    '"ક્લોરોપ્લાસ્ટની અંદર, સૂર્યપ્રકાશ તેમને ગ્લુકોઝમાં ફેરવે છે!"',
    '"અંતે, છોડ આપણા માટે તાજો ઓક્સિજન બહાર કાઢે છે!"',
  ],
  hi: [
    '"सबसे पहले, पत्ती छोटे सोलर पैनल की तरह धूप पकड़ती है!"',
    '"जड़ें पानी सोखती हैं और पत्तियाँ कार्बन डाइऑक्साइड लेती हैं।"',
    '"क्लोरोप्लास्ट के अंदर धूप इन्हें मीठे ग्लूकोज़ में बदलती है!"',
    '"अंत में, पौधा हमारे लिए ताज़ी ऑक्सीजन छोड़ता है!"',
  ],
};

const SPEEDS = ['1.0x', '1.25x', '1.5x', '0.75x'];

export function LessonStagePage() {
  const [currentScene, setCurrentScene] = useState(0);
  const [lang, setLang] = useState('en');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [splitMode, setSplitMode] = useState(false);
  const [notes, setNotes] = useState(
    '• Chloroplasts capture sunlight\n• Water + CO2 -> Glucose + Oxygen',
  );
  const [splitSaveMsg, setSplitSaveMsg] = useState('Synced with your Biology notebook.');
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [quizFeedback, setQuizFeedback] = useState('Pick an answer below to test your memory!');

  function answerPopQuiz(option: string, correct: boolean) {
    setQuizPicked(option);
    if (correct) {
      setQuizFeedback('Bravo! Plants release fresh Oxygen — Professor Loom is clapping!');
    } else {
      setQuizFeedback('Not quite! Hint: it is the gas humans breathe in. Try again!');
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <ClassroomHeader activeNav="board" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Lesson Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm"
              data-design-text-token="label-sm"
            >
              Biology • Scene {currentScene + 1} of 4
            </span>
            <h1
              className="font-headline text-headline-md text-on-surface"
              data-design-text-token="headline-md"
            >
              How Plants Make Food (Photosynthesis)
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label="Switch lesson language"
              className="rounded-full bg-surface-container-lowest border-2 border-outline-variant px-4 py-2 font-body text-label-md text-on-surface focus:border-primary focus:ring-0"
            >
              <option value="en">English</option>
              <option value="gu">Gujarati</option>
              <option value="hi">Hindi</option>
            </select>

            <button
              type="button"
              onClick={() => setSplitMode((v) => !v)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform duration-state-change"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                vertical_split
              </span>
              <span className="font-body text-label-lg" data-design-text-token="label-lg">
                {splitMode ? 'Exit Split Mode' : 'Take Notes'}
              </span>
            </button>
          </div>
        </div>

        {/* Classroom Stage Container (Switches to 50/50 Split Mode) */}
        <div
          className={
            splitMode
              ? 'grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch'
              : 'grid grid-cols-1 gap-gutter-lg items-stretch'
          }
        >
          {/* Left / Full: Classroom Frame + Chalkboard + Professor Loom */}
          <section className="rounded-xl bg-wood-desk p-3 sm:p-4 border-2 border-outline-variant shadow-md flex flex-col gap-3">
            <div className="rounded-lg bg-chalkboard text-on-chalkboard p-5 sm:p-6 border-2 border-outline flex flex-col justify-between gap-5 min-h-[380px] relative">
              {/* Chalkboard Scene & Professor Loom */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center flex-1">
                {/* Animated Chalk Diagram */}
                <div className="md:col-span-8 flex flex-col items-center justify-center gap-3 p-3 rounded-lg border border-outline bg-chalkboard">
                  <svg
                    viewBox="0 0 360 180"
                    className="w-full max-w-md h-auto"
                    aria-label="Animated photosynthesis chalk diagram"
                  >
                    <g className="anim-sun">
                      <circle
                        cx="58"
                        cy="44"
                        r="20"
                        fill="none"
                        stroke="#F3E3B4"
                        strokeWidth="2.5"
                        strokeDasharray="4 3"
                      />
                      <line x1="58" y1="14" x2="58" y2="20" stroke="#F3E3B4" strokeWidth="2" />
                      <line x1="58" y1="68" x2="58" y2="74" stroke="#F3E3B4" strokeWidth="2" />
                      <line x1="28" y1="44" x2="34" y2="44" stroke="#F3E3B4" strokeWidth="2" />
                      <line x1="82" y1="44" x2="88" y2="44" stroke="#F3E3B4" strokeWidth="2" />
                    </g>
                    <text
                      x="58"
                      y="92"
                      textAnchor="middle"
                      fill="#F3E3B4"
                      fontFamily="Patrick Hand, sans-serif"
                      fontSize="16"
                    >
                      Sunlight
                    </text>

                    <path
                      d="M96 52 Q130 56 150 82"
                      fill="none"
                      stroke="#FAF5EA"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                    />
                    <polygon points="150,82 142,78 148,72" fill="#FAF5EA" />

                    <path
                      d="M160 108 C160 72, 224 64, 244 96 C224 134, 166 130, 160 108 Z"
                      fill="#426655"
                      fillOpacity="0.45"
                      stroke="#D7EDE0"
                      strokeWidth="2.5"
                    />
                    <line x1="160" y1="108" x2="236" y2="96" stroke="#D7EDE0" strokeWidth="2" />
                    <text
                      x="200"
                      y="148"
                      textAnchor="middle"
                      fill="#D7EDE0"
                      fontFamily="Patrick Hand, sans-serif"
                      fontSize="16"
                    >
                      Chloroplast
                    </text>

                    <path d="M250 88 L292 64" fill="none" stroke="#DBEAF7" strokeWidth="2.2" />
                    <text
                      x="322"
                      y="64"
                      textAnchor="middle"
                      fill="#DBEAF7"
                      fontFamily="Patrick Hand, sans-serif"
                      fontSize="16"
                    >
                      Oxygen
                    </text>
                    <path d="M250 106 L292 128" fill="none" stroke="#F3E3B4" strokeWidth="2.2" />
                    <text
                      x="322"
                      y="134"
                      textAnchor="middle"
                      fill="#F3E3B4"
                      fontFamily="Patrick Hand, sans-serif"
                      fontSize="16"
                    >
                      Glucose
                    </text>
                  </svg>

                  {/* Chalk-style Captions */}
                  <p
                    className="font-chalk text-chalk-md text-on-chalkboard text-center max-w-lg"
                    data-design-text-token="chalk-md"
                  >
                    {CAPTIONS[lang][currentScene]}
                  </p>
                </div>

                {/* Professor Loom Pointing & Writing Beside Board */}
                <div className="md:col-span-4 flex flex-col items-center justify-end">
                  <svg
                    viewBox="0 0 140 175"
                    className="w-32 h-40"
                    aria-label="Professor Loom pointing with ruler"
                  >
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
                    <g className="anim-pointer">
                      <path
                        d="M38 110 L14 92"
                        stroke="#6E7B68"
                        strokeWidth="12"
                        strokeLinecap="round"
                      />
                      <path
                        d="M38 110 L14 92"
                        stroke="#143B3D"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <rect
                        x="0"
                        y="64"
                        width="8"
                        height="44"
                        rx="2"
                        fill="#D9BC94"
                        stroke="#3A2714"
                        strokeWidth="1.8"
                        transform="rotate(-35 12 88)"
                      />
                    </g>
                    <circle
                      cx="70"
                      cy="58"
                      r="28"
                      fill="#F5D5B8"
                      stroke="#143B3D"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M40 52 C38 30, 56 22, 70 24 C84 22, 102 30, 100 52 C94 42, 84 40, 70 40 C56 40, 46 42, 40 52 Z"
                      fill="#FFFDF8"
                      stroke="#143B3D"
                      strokeWidth="2.5"
                    />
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
                    <path
                      d="M56 71 Q63 66 70 71 Q77 66 84 71 Q77 77 70 74 Q63 77 56 71 Z"
                      fill="#FFFDF8"
                      stroke="#143B3D"
                      strokeWidth="1.8"
                    />
                  </svg>
                  <span
                    className="font-chalk text-chalk-sm text-butter-yellow"
                    data-design-text-token="chalk-sm"
                  >
                    Prof. Loom • Explaining
                  </span>
                </div>
              </div>

              {/* Chalk Dots & Playback Controls */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-outline">
                <div
                  className="flex items-center gap-2.5"
                  role="group"
                  aria-label="Scene progress chalk dots"
                >
                  {[0, 1, 2, 3].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentScene(idx)}
                      aria-label={`Scene ${idx + 1}`}
                      className={
                        idx === currentScene
                          ? 'w-3.5 h-3.5 rounded-full bg-butter-yellow border border-on-chalkboard'
                          : 'w-3 h-3 rounded-full bg-surface-container-lowest opacity-50'
                      }
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentScene((s) => (s + 3) % 4)}
                    aria-label="Previous scene"
                    className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-butter-yellow active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined">skip_previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label="Play or pause lesson"
                    className="w-11 h-11 rounded-full bg-butter-yellow text-on-butter-yellow flex items-center justify-center shadow-sm hover:opacity-95 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined">
                      {isPlaying ? 'pause' : 'play_arrow'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentScene((s) => (s + 1) % 4)}
                    aria-label="Next scene"
                    className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-butter-yellow active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined">skip_next</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
                    className="px-3.5 py-2 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-md tabular-nums hover:bg-butter-yellow transition-colors"
                  >
                    {SPEEDS[speedIdx]}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Right (Hidden until Split Mode): Lined Notebook */}
          {splitMode && (
            <aside className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-5 shadow-md flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary" aria-hidden="true">
                    edit_note
                  </span>
                  <h2
                    className="font-headline text-headline-sm text-on-surface"
                    data-design-text-token="headline-sm"
                  >
                    Quick Lesson Notes
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSplitSaveMsg('Saved to Biology Notebook just now!')}
                  className="px-4 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-md hover:bg-secondary hover:text-on-secondary transition-colors"
                >
                  Save Note
                </button>
              </div>
              <textarea
                rows={11}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full flex-1 rounded-md bg-surface border border-outline-variant p-4 font-body text-body-md text-on-surface lined-paper focus:border-primary focus:ring-0"
                placeholder="Jot down key ideas while watching Professor Loom..."
              />
              <p className="font-body text-body-sm text-secondary" data-design-text-token="body-sm">
                {splitSaveMsg}
              </p>
            </aside>
          )}
        </div>

        {/* Mid-Lesson Pop Quiz Bubble */}
        <section className="rounded-xl bg-butter-yellow border-2 border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-surface-container-lowest text-primary flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-symbols-outlined" aria-hidden="true">
                quiz
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span
                className="font-body text-label-sm text-on-butter-yellow"
                data-design-text-token="label-sm"
              >
                Professor Loom&apos;s Pop Quiz
              </span>
              <h2
                className="font-headline text-headline-sm text-on-butter-yellow"
                data-design-text-token="headline-sm"
              >
                Which gas do plants release back into the air during photosynthesis?
              </h2>
              <p
                className="font-body text-body-sm text-on-butter-yellow"
                data-design-text-token="body-sm"
              >
                {quizFeedback}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {[
              { label: 'Nitrogen', correct: false },
              { label: 'Oxygen', correct: true },
              { label: 'Helium', correct: false },
            ].map((opt) => {
              const selected = quizPicked === opt.label;
              const stateCls = selected
                ? opt.correct
                  ? 'bg-secondary-container border-secondary'
                  : 'bg-error-container border-error'
                : 'bg-surface-container-lowest border-outline-variant hover:border-primary';
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => answerPopQuiz(opt.label, opt.correct)}
                  className={`px-5 py-2.5 rounded-full text-on-surface border-2 font-body text-label-lg active:scale-95 transition-transform ${stateCls}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
