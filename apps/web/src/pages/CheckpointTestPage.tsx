import { useState } from 'react';
import { Link } from 'react-router-dom';

const QUESTIONS = [
  {
    q: '1. Where does glycolysis take place inside the cell?',
    opts: ['In the cytoplasm', 'Inside the nucleus', 'In the cell wall', 'Inside the vacuole'],
    a: 0,
  },
  {
    q: '2. Which molecule is the main energy currency produced by respiration?',
    opts: ['Glucose', 'ATP', 'Starch', 'Nitrogen'],
    a: 1,
  },
  {
    q: '3. Which organelle hosts the Krebs cycle?',
    opts: ['Ribosome', 'Golgi body', 'Mitochondrion', 'Lysosome'],
    a: 2,
  },
  {
    q: '4. What gas is required for aerobic respiration?',
    opts: ['Helium', 'Oxygen', 'Methane', 'Argon'],
    a: 1,
  },
  {
    q: '5. How many net ATP molecules are made directly in glycolysis?',
    opts: ['2 ATP', '18 ATP', '38 ATP', '100 ATP'],
    a: 0,
  },
  {
    q: '6. What is glucose broken down into at the end of glycolysis?',
    opts: ['Cellulose', 'Pyruvate', 'Amino acids', 'Chlorophyll'],
    a: 1,
  },
  {
    q: '7. Which process happens when oxygen is absent in muscle cells?',
    opts: ['Photosynthesis', 'Lactic acid fermentation', 'Transpiration', 'Osmosis'],
    a: 1,
  },
  {
    q: '8. Which enzyme spins like a tiny turbine to make ATP?',
    opts: ['Amylase', 'ATP Synthase', 'Catalase', 'Lipase'],
    a: 1,
  },
  {
    q: '9. What waste gas is exhaled from the Krebs cycle?',
    opts: ['Carbon dioxide', 'Hydrogen', 'Neon', 'Ozone'],
    a: 0,
  },
  {
    q: '10. Roughly how many total ATP molecules come from one glucose?',
    opts: ['4–6 ATP', '30–32 ATP', '200 ATP', '1 ATP'],
    a: 1,
  },
];

const LETTERS = ['A', 'B', 'C', 'D'];

export function CheckpointTestPage() {
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [reaction, setReaction] = useState('"Take your time! Tap the card you think fits best."');
  const [result, setResult] = useState<{ passed: boolean; correct: number } | null>(null);

  const item = QUESTIONS[qIdx];

  function pickOption(idx: number) {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === item.a) {
      setScore((s) => s + 1);
      setReaction('"Spot on! Professor Loom gives a cheerful nod!"');
    } else {
      setReaction('"Good try! Keep going — you have got this!"');
    }
  }

  function nextQuestion() {
    if (qIdx < 9) {
      setQIdx((i) => i + 1);
      setPicked(null);
      setReaction('"Take your time! Tap the card you think fits best."');
    } else {
      setResult({ passed: score >= 8, correct: score });
    }
  }

  function resetQuiz() {
    setQIdx(0);
    setPicked(null);
    setScore(0);
    setReaction('"Take your time! Tap the card you think fits best."');
    setResult(null);
  }

  return (
    <div className="min-h-screen flex flex-col paper-dots">
      {/* Focused Task-Flow Header */}
      <header className="bg-surface-container-lowest border-b-2 border-outline-variant shadow-sm">
        <div className="max-w-4xl mx-auto px-gutter-md md:px-gutter-lg py-3.5 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/goals"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-body text-label-md" data-design-text-token="label-md">
              Goal Hallway
            </span>
          </Link>

          {/* Progress as Pencil Dots (1 to 10) */}
          <div className="flex items-center gap-1.5" role="group" aria-label="10 question pencil progress">
            {QUESTIONS.map((_, idx) => (
              <span
                key={idx}
                className={
                  idx <= qIdx
                    ? 'w-3.5 h-3.5 rounded-full bg-primary'
                    : 'w-3 h-3 rounded-full bg-outline-variant'
                }
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span
              className="font-body text-label-md text-on-surface-variant tabular-nums"
              data-design-text-token="label-md"
            >
              Question {qIdx + 1} of 10
            </span>
            <button
              type="button"
              onClick={() => setResult({ passed: true, correct: 9 })}
              className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm"
            >
              Preview Pass
            </button>
            <button
              type="button"
              onClick={() => setResult({ passed: false, correct: 6 })}
              className="px-3 py-1 rounded-full bg-error-container text-on-error-container font-body text-label-sm"
            >
              Preview Fail
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-xl flex flex-col justify-center gap-gutter-lg">
        {!result ? (
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 sm:p-10 shadow-md flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span
                className="px-3.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-body text-label-sm"
                data-design-text-token="label-sm"
              >
                Checkpoint 3 • Cellular Respiration
              </span>
              <span
                className="font-chalk text-chalk-sm text-on-surface-variant"
                data-design-text-token="chalk-sm"
              >
                Pass mark: 80% (8/10)
              </span>
            </div>

            <h1
              className="font-headline text-headline-lg-mobile md:text-headline-md text-on-surface text-balance"
              data-design-text-token="headline-md"
            >
              {item.q}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {item.opts.map((opt, idx) => {
                const isPicked = picked === idx;
                const stateCls = isPicked
                  ? idx === item.a
                    ? 'bg-secondary-container border-secondary'
                    : 'bg-error-container border-error'
                  : 'bg-surface-container-low border-outline-variant hover:border-primary';
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => pickOption(idx)}
                    className={`text-left p-5 rounded-lg border-2 active:scale-98 transition-transform transition-colors ${stateCls}`}
                  >
                    <span className="font-body text-label-sm text-on-surface-variant block mb-1">
                      Option {LETTERS[idx]}
                    </span>
                    <span className="font-body text-body-lg text-on-surface">{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Professor Loom Reaction Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-outline-variant">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-butter-yellow border border-outline-variant flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-on-butter-yellow" aria-hidden="true">
                    edit
                  </span>
                </div>
                <p
                  className="font-chalk text-chalk-md text-on-surface"
                  data-design-text-token="chalk-md"
                >
                  {reaction}
                </p>
              </div>
              <button
                type="button"
                onClick={nextQuestion}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform"
              >
                <span className="font-body text-label-lg" data-design-text-token="label-lg">
                  {qIdx === 9 ? 'Finish Test' : 'Next Question'}
                </span>
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-8 sm:p-10 shadow-md flex flex-col items-center text-center gap-6">
            <div
              className={
                result.passed
                  ? 'px-4 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-md'
                  : 'px-4 py-1.5 rounded-full bg-error-container text-on-error-container font-body text-label-md'
              }
            >
              {result.passed ? 'Checkpoint Passed!' : 'Needs 80% to Pass'}
            </div>

            <svg
              viewBox="0 0 140 160"
              className={`w-36 h-40 ${result.passed ? 'anim-celebrate' : ''}`}
              aria-hidden="true"
            >
              <path
                d="M36 95 C36 76, 104 76, 104 95 L110 155 L30 155 Z"
                fill="#6E7B68"
                stroke="#143B3D"
                strokeWidth="2.5"
              />
              <polygon
                points="70,82 56,115 84,115"
                fill="#FAF5EA"
                stroke="#143B3D"
                strokeWidth="2"
              />
              <circle cx="70" cy="48" r="28" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2.5" />
              <path
                d="M40 42 C38 20, 56 12, 70 14 C84 12, 102 20, 100 42 C94 32, 84 30, 70 30 C56 30, 46 32, 40 42 Z"
                fill="#FFFDF8"
                stroke="#143B3D"
                strokeWidth="2.5"
              />
              <circle cx="59" cy="48" r="3" fill="#143B3D" />
              <circle cx="81" cy="48" r="3" fill="#143B3D" />
              <circle
                cx="59"
                cy="48"
                r="9"
                fill="#DBEAF7"
                fillOpacity="0.35"
                stroke="#3E5D5F"
                strokeWidth="1.8"
              />
              <circle
                cx="81"
                cy="48"
                r="9"
                fill="#DBEAF7"
                fillOpacity="0.35"
                stroke="#3E5D5F"
                strokeWidth="1.8"
              />
              <path
                d="M56 61 Q63 56 70 61 Q77 56 84 61 Q77 67 70 64 Q63 67 56 61 Z"
                fill="#FFFDF8"
                stroke="#143B3D"
                strokeWidth="1.8"
              />
              <circle cx="20" cy="24" r="4" fill="#F3E3B4" />
              <circle cx="122" cy="28" r="4" fill="#6B907E" />
              <circle cx="110" cy="14" r="3.5" fill="#6C9BC2" />
            </svg>

            <h2
              className="font-headline text-headline-lg text-on-surface"
              data-design-text-token="headline-lg"
            >
              {result.passed
                ? `Splendid work! You scored ${result.correct * 10}% (${result.correct}/10)`
                : `Almost there! You scored ${result.correct * 10}% (${result.correct}/10)`}
            </h2>

            <p
              className="font-body text-body-lg text-on-surface-variant max-w-prose"
              data-design-text-token="body-lg"
            >
              {result.passed
                ? 'Professor Loom tossed his chalk in celebration! You unlocked the Cellular Respiration badge and opened Checkpoint 4.'
                : '"Don\'t worry at all," says Professor Loom kindly. "Review the animated board once more and give it another go!"'}
            </p>

            <div className="grid grid-cols-3 gap-4 w-full max-w-md">
              <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                <span className="font-body text-label-sm text-on-surface-variant block">Score</span>
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  {result.correct * 10}%
                </span>
              </div>
              <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                <span className="font-body text-label-sm text-on-surface-variant block">
                  Correct
                </span>
                <span className="font-headline text-headline-md text-secondary tabular-nums">
                  {result.correct} / 10
                </span>
              </div>
              <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                <span className="font-body text-label-sm text-on-surface-variant block">
                  Pass Mark
                </span>
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  80%
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {result.passed && (
                <Link
                  to="/trophies"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    emoji_events
                  </span>
                  <span className="font-body text-label-lg" data-design-text-token="label-lg">
                    View Unlocked Badge
                  </span>
                </Link>
              )}
              <button
                type="button"
                onClick={resetQuiz}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant hover:bg-secondary hover:text-on-secondary transition-colors"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  refresh
                </span>
                <span className="font-body text-label-lg" data-design-text-token="label-lg">
                  Retry Test
                </span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
