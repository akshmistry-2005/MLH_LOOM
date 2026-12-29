import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  PASS_MARK_COUNT,
  PASS_MARK_PERCENT,
  TOTAL_TEST_QUESTIONS,
  type CheckpointQuestion,
  type ProfessorPose,
} from '@loom/shared';
import { ProfessorLoom } from '../components/ProfessorLoom';
import { useClassroom } from '../context/ClassroomContext';
import {
  deleteCachedTest,
  getCachedTest,
  listBadges,
  listGoals,
  saveBadge,
  saveCachedTest,
  saveGoal,
  type GoalRecord,
} from '../lib/db';
import {
  STARTER_CP3_QUESTIONS,
  buildStarterGoalRecord,
  ensureBadgesForGoal,
  generateCheckpointQuestions,
} from '../lib/goalPipeline';
import { LoomApiError } from '../lib/gemmaClient';

const LETTERS = ['A', 'B', 'C', 'D'];
const CONFETTI_COLORS = ['#F3E3B4', '#426655', '#316387', '#004C4F', '#D7EDE0', '#DBEAF7'];

export function CheckpointTestPage() {
  const { goalId: paramGoalId, checkpointId: paramCpId } = useParams();
  const { refreshAll, logActivity } = useClassroom();

  const [goal, setGoal] = useState<GoalRecord | null>(null);
  const [cpId, setCpId] = useState<string>('');
  const [questions, setQuestions] = useState<CheckpointQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>(
    Array(TOTAL_TEST_QUESTIONS).fill(null),
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usingBackupSet, setUsingBackupSet] = useState(false);
  const [finished, setFinished] = useState(false);
  const [profPose, setProfPose] = useState<ProfessorPose>('thinking');
  const [profText, setProfText] = useState('"Take your time! Tap the card you think fits best."');

  const activeCp = goal?.checkpoints.find((c) => c.id === cpId) ?? goal?.checkpoints[0];

  const loadOrGenerateTest = useCallback(
    async (
      targetGoal: GoalRecord,
      targetCpId: string,
      forceFresh: boolean,
      avoid: string[] = [],
    ) => {
      setLoading(true);
      setErrorMsg(null);
      setFinished(false);
      setUsingBackupSet(false);

      const cp = targetGoal.checkpoints.find((c) => c.id === targetCpId);
      if (!cp) {
        setErrorMsg('Could not find that checkpoint.');
        setLoading(false);
        return;
      }

      if (!forceFresh) {
        const cached = await getCachedTest(targetGoal.id, cp.id);
        if (
          cached &&
          Array.isArray(cached.questions) &&
          cached.questions.length === TOTAL_TEST_QUESTIONS &&
          !cached.completed
        ) {
          setQuestions(cached.questions as CheckpointQuestion[]);
          setQIdx(Math.min(cached.currentIndex, TOTAL_TEST_QUESTIONS - 1));
          setAnswers(
            cached.answers.length === TOTAL_TEST_QUESTIONS
              ? cached.answers
              : Array(TOTAL_TEST_QUESTIONS).fill(null),
          );
          setProfPose('encouraging');
          setProfText('"Welcome back! Pick up right where you left off."');
          setLoading(false);
          return;
        }
      } else {
        await deleteCachedTest(targetGoal.id, cp.id);
      }

      try {
        const gen = await generateCheckpointQuestions({
          goal: targetGoal.goal,
          checkpointTitle: cp.title,
          topics: cp.topics,
          syllabusText: targetGoal.syllabusText,
          avoidQuestions: avoid,
        });
        setQuestions(gen.questions);
        setQIdx(0);
        const freshAnswers = Array<number | null>(TOTAL_TEST_QUESTIONS).fill(null);
        setAnswers(freshAnswers);
        await saveCachedTest({
          key: `${targetGoal.id}:${cp.id}`,
          goalId: targetGoal.id,
          checkpointId: cp.id,
          questions: gen.questions,
          currentIndex: 0,
          answers: freshAnswers,
          completed: false,
          generatedAt: Date.now(),
        });
        setProfPose('encouraging');
        setProfText('"Take your time! Tap the card you think fits best."');
      } catch (err) {
        if (targetGoal.id === 'goal_ap_bio' || cp.id === 'cp3') {
          // Graceful clearly-labeled offline backup for the starter AP Biology demo checkpoint
          setQuestions(STARTER_CP3_QUESTIONS);
          setQIdx(0);
          const freshAnswers = Array<number | null>(TOTAL_TEST_QUESTIONS).fill(null);
          setAnswers(freshAnswers);
          setUsingBackupSet(true);
          await saveCachedTest({
            key: `${targetGoal.id}:${cp.id}`,
            goalId: targetGoal.id,
            checkpointId: cp.id,
            questions: STARTER_CP3_QUESTIONS,
            currentIndex: 0,
            answers: freshAnswers,
            completed: false,
            generatedAt: Date.now(),
          });
          setProfPose('encouraging');
          setProfText(
            '"Gemma 4 is busy right now — using our saved 10-question backup set!"',
          );
        } else {
          setErrorMsg(
            err instanceof LoomApiError
              ? err.professorMessage
              : 'Could not generate 10 questions right now. Please try again!',
          );
          setProfPose('kind-sad');
        }
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Initial load from IndexedDB (guarded against React StrictMode double-invoke)
  const startedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const loadKey = `${paramGoalId ?? 'default'}:${paramCpId ?? 'default'}`;
    if (startedKeyRef.current === loadKey) return;
    startedKeyRef.current = loadKey;

    void (async () => {
      let allGoals = await listGoals();
      if (allGoals.length === 0) {
        const starter = buildStarterGoalRecord();
        await saveGoal(starter);
        await ensureBadgesForGoal(starter);
        allGoals = [starter];
      }
      const chosenGoal =
        (paramGoalId ? allGoals.find((g) => g.id === paramGoalId) : undefined) ?? allGoals[0];
      const chosenCp =
        (paramCpId ? chosenGoal.checkpoints.find((c) => c.id === paramCpId) : undefined) ??
        chosenGoal.checkpoints.find((c) => c.status === 'unlocked' || c.status === 'in-progress') ??
        chosenGoal.checkpoints[0];

      setGoal(chosenGoal);
      setCpId(chosenCp.id);
      await loadOrGenerateTest(chosenGoal, chosenCp.id, false);
    })();
  }, [paramGoalId, paramCpId, loadOrGenerateTest]);

  const currentQuestion = questions[qIdx];
  const currentAnswer = answers[qIdx];
  const correctCount = questions.reduce(
    (sum, q, i) => sum + (answers[i] === q.correctIndex ? 1 : 0),
    0,
  );
  const scorePct = Math.round((correctCount / TOTAL_TEST_QUESTIONS) * 100);
  const passed = correctCount >= PASS_MARK_COUNT;

  async function pickOption(optionIdx: number) {
    if (!currentQuestion || currentAnswer !== null || !goal || !activeCp) return;
    const nextAnswers = answers.map((a, i) => (i === qIdx ? optionIdx : a));
    setAnswers(nextAnswers);

    if (optionIdx === currentQuestion.correctIndex) {
      setProfPose('celebrating');
      setProfText(`"Spot on! ${currentQuestion.explanation}"`);
    } else {
      setProfPose('encouraging');
      setProfText(`"Not quite — ${currentQuestion.explanation}"`);
    }

    await saveCachedTest({
      key: `${goal.id}:${activeCp.id}`,
      goalId: goal.id,
      checkpointId: activeCp.id,
      questions,
      currentIndex: qIdx,
      answers: nextAnswers,
      completed: false,
      generatedAt: Date.now(),
    });
  }

  async function finishAndGrade() {
    if (!goal || !activeCp) return;
    const finalCorrect = questions.reduce(
      (sum, q, i) => sum + (answers[i] === q.correctIndex ? 1 : 0),
      0,
    );
    const finalPct = Math.round((finalCorrect / TOTAL_TEST_QUESTIONS) * 100);
    const didPass = finalCorrect >= PASS_MARK_COUNT;

    setFinished(true);
    setProfPose(didPass ? 'celebrating' : 'kind-sad');

    await saveCachedTest({
      key: `${goal.id}:${activeCp.id}`,
      goalId: goal.id,
      checkpointId: activeCp.id,
      questions,
      currentIndex: qIdx,
      answers,
      completed: true,
      score: finalPct,
      generatedAt: Date.now(),
    });

    if (didPass) {
      // Mark checkpoint completed, open next checkpoint, unlock badge!
      const cpIndex = goal.checkpoints.findIndex((c) => c.id === activeCp.id);
      const nextCheckpoints = goal.checkpoints.map((cp, idx) => {
        if (idx === cpIndex) {
          return {
            ...cp,
            status: 'completed' as const,
            bestScore: Math.max(cp.bestScore ?? 0, finalPct),
          };
        }
        if (idx === cpIndex + 1 && cp.status === 'locked') {
          return { ...cp, status: 'unlocked' as const };
        }
        return cp;
      });

      const updatedGoal: GoalRecord = {
        ...goal,
        checkpoints: nextCheckpoints,
        updatedAt: Date.now(),
      };
      await saveGoal(updatedGoal);
      setGoal(updatedGoal);

      const allBadges = await listBadges();
      const targetBadge = allBadges.find(
        (b) => b.goalId === goal.id && b.checkpointId === activeCp.id,
      );
      if (targetBadge) {
        await saveBadge({
          ...targetBadge,
          unlocked: true,
          unlockedAt: Date.now(),
          score: finalPct,
        });
      }
      await logActivity({ totalTestsPassed: 1 });
      await refreshAll();
    } else {
      // Keep checkpoint incomplete (next stays locked!)
      await logActivity();
      await refreshAll();
    }
  }

  async function nextQuestion() {
    if (qIdx < TOTAL_TEST_QUESTIONS - 1) {
      const nextIdx = qIdx + 1;
      setQIdx(nextIdx);
      setProfPose('encouraging');
      setProfText('"Take your time! Tap the card you think fits best."');
      if (goal && activeCp) {
        await saveCachedTest({
          key: `${goal.id}:${activeCp.id}`,
          goalId: goal.id,
          checkpointId: activeCp.id,
          questions,
          currentIndex: nextIdx,
          answers,
          completed: false,
          generatedAt: Date.now(),
        });
      }
    } else {
      await finishAndGrade();
    }
  }

  async function retryWithFreshQuestions() {
    if (!goal || !activeCp) return;
    await loadOrGenerateTest(
      goal,
      activeCp.id,
      true,
      questions.map((q) => q.question),
    );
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

          {/* Progress as 10 Pencil Dots */}
          <div className="flex items-center gap-1.5" role="group" aria-label="10 question pencil progress">
            {Array.from({ length: TOTAL_TEST_QUESTIONS }).map((_, idx) => {
              const ans = answers[idx];
              const q = questions[idx];
              let dotCls = 'w-3 h-3 rounded-full bg-outline-variant';
              if (ans !== null && q) {
                dotCls =
                  ans === q.correctIndex
                    ? 'w-3 h-3 rounded-full bg-secondary'
                    : 'w-3 h-3 rounded-full bg-error';
              } else if (idx === qIdx && !finished) {
                dotCls = 'w-3.5 h-3.5 rounded-full bg-primary';
              }
              return <span key={idx} className={dotCls} />;
            })}
          </div>

          <span
            className="font-body text-label-md text-on-surface-variant tabular-nums"
            data-design-text-token="label-md"
          >
            {finished ? 'Test Complete' : `Question ${qIdx + 1} of ${TOTAL_TEST_QUESTIONS}`}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-xl flex flex-col justify-center gap-gutter-lg">
        {loading ? (
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-10 shadow-md flex flex-col items-center text-center gap-4">
            <ProfessorLoom pose="thinking" size="lg" />
            <h1 className="font-headline text-headline-md text-on-surface">
              Writing 10 fair questions for {activeCp?.title ?? 'your checkpoint'}…
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant">
              Validating exact count (10) and single correct answers with Gemma 4.
            </p>
          </section>
        ) : errorMsg ? (
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-10 shadow-md flex flex-col items-center text-center gap-4">
            <ProfessorLoom pose="kind-sad" size="lg" />
            <h1 className="font-headline text-headline-md text-on-surface">
              Oops, could not load the test
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">{errorMsg}</p>
            <button
              type="button"
              onClick={() => void retryWithFreshQuestions()}
              className="px-6 py-3 rounded-full bg-primary text-on-primary font-body text-label-lg"
            >
              Try Again
            </button>
          </section>
        ) : !finished && currentQuestion ? (
          <section className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 sm:p-10 shadow-md flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-body text-label-sm">
                  Checkpoint {activeCp?.order ?? 1} • {activeCp?.title}
                </span>
                {usingBackupSet && (
                  <span className="px-3 py-1 rounded-full bg-butter-yellow text-on-butter-yellow font-body text-label-sm">
                    Offline Backup Set
                  </span>
                )}
              </div>
              <span className="font-chalk text-chalk-sm text-on-surface-variant">
                Pass mark: {PASS_MARK_PERCENT}% ({PASS_MARK_COUNT}/{TOTAL_TEST_QUESTIONS})
              </span>
            </div>

            <motion.h1
              key={`q-${qIdx}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-headline text-headline-lg-mobile md:text-headline-md text-on-surface text-balance"
            >
              {qIdx + 1}. {currentQuestion.question}
            </motion.h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {currentQuestion.options.map((opt, idx) => {
                const isPicked = currentAnswer === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                let stateCls =
                  'bg-surface-container-low border-outline-variant hover:border-primary';
                if (currentAnswer !== null) {
                  if (isCorrect) stateCls = 'bg-secondary-container border-secondary';
                  else if (isPicked) stateCls = 'bg-error-container border-error';
                  else stateCls = 'bg-surface-container-low border-outline-variant opacity-65';
                }

                return (
                  <button
                    key={`${qIdx}-${idx}`}
                    type="button"
                    disabled={currentAnswer !== null}
                    onClick={() => void pickOption(idx)}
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
              <div className="flex items-center gap-3 max-w-lg">
                <ProfessorLoom pose={profPose} size="sm" className="!w-14 !h-16 shrink-0" />
                <p className="font-chalk text-chalk-md text-on-surface">{profText}</p>
              </div>
              <button
                type="button"
                disabled={currentAnswer === null}
                onClick={() => void nextQuestion()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 disabled:opacity-50 active:scale-95 transition-transform"
              >
                <span className="font-body text-label-lg">
                  {qIdx === TOTAL_TEST_QUESTIONS - 1 ? 'Finish Test' : 'Next Question'}
                </span>
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </section>
        ) : (
          <section className="relative overflow-hidden rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-8 sm:p-10 shadow-md flex flex-col items-center text-center gap-6">
            {/* Confetti celebration on PASS (>= 8/10) */}
            {passed && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                {Array.from({ length: 18 }).map((_, i) => (
                  <motion.span
                    key={i}
                    initial={{ y: -20, x: `${(i * 17) % 100}%`, opacity: 1, rotate: 0 }}
                    animate={{ y: 420, rotate: 360, opacity: [1, 1, 0] }}
                    transition={{ duration: 2.2 + (i % 4) * 0.4, delay: (i % 5) * 0.12, repeat: Infinity }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: 10,
                      height: 10,
                      borderRadius: i % 2 === 0 ? 999 : 2,
                      backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                    }}
                  />
                ))}
              </div>
            )}

            <div
              className={
                passed
                  ? 'px-4 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-md'
                  : 'px-4 py-1.5 rounded-full bg-error-container text-on-error-container font-body text-label-md'
              }
            >
              {passed ? 'Checkpoint Passed! Badge Unlocked' : 'Needs 80% (8/10) to Pass'}
            </div>

            <ProfessorLoom pose={passed ? 'celebrating' : 'kind-sad'} size="lg" />

            <h2 className="font-headline text-headline-lg text-on-surface">
              {passed
                ? `Splendid work! You scored ${scorePct}% (${correctCount}/10)`
                : `Almost there! You scored ${scorePct}% (${correctCount}/10)`}
            </h2>

            <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
              {passed
                ? `Professor Loom tossed his chalk in celebration! You unlocked the "${activeCp?.title}" badge and opened the next checkpoint.`
                : '"Don\'t worry at all," says Professor Loom kindly. Review the explanations below, then retry with freshly generated questions!'}
            </p>

            <div className="grid grid-cols-3 gap-4 w-full max-w-md">
              <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                <span className="font-body text-label-sm text-on-surface-variant block">Score</span>
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  {scorePct}%
                </span>
              </div>
              <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                <span className="font-body text-label-sm text-on-surface-variant block">Correct</span>
                <span
                  className={`font-headline text-headline-md tabular-nums ${
                    passed ? 'text-secondary' : 'text-error'
                  }`}
                >
                  {correctCount} / 10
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

            {/* Explanations Review (especially helpful on fail) */}
            <div className="w-full text-left flex flex-col gap-2 max-h-60 overflow-y-auto pr-1 border-t border-outline-variant pt-4">
              <span className="font-headline text-headline-sm text-on-surface">
                Answer Review &amp; Explanations
              </span>
              {questions.map((q, i) => {
                const isRight = answers[i] === q.correctIndex;
                return (
                  <div
                    key={i}
                    className={`rounded-lg p-3 border text-sm font-body ${
                      isRight
                        ? 'bg-secondary-container/40 border-secondary/40 text-on-surface'
                        : 'bg-error-container/60 border-error/40 text-on-error-container'
                    }`}
                  >
                    <p className="font-bold">
                      {isRight ? '✓' : '✗'} {i + 1}. {q.question}
                    </p>
                    <p className="mt-0.5">
                      Correct: <strong>{q.options[q.correctIndex]}</strong> — {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {passed && (
                <Link
                  to="/trophies"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    emoji_events
                  </span>
                  <span className="font-body text-label-lg">View Unlocked Badge</span>
                </Link>
              )}
              <button
                type="button"
                onClick={() => void retryWithFreshQuestions()}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant hover:bg-secondary hover:text-on-secondary transition-colors"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  refresh
                </span>
                <span className="font-body text-label-lg">Retry with Fresh Questions</span>
              </button>
              <Link
                to="/goals"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container"
              >
                Back to Hallway
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
