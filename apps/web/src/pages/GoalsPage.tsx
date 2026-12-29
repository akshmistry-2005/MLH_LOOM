import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { ProfessorLoom } from '../components/ProfessorLoom';
import { useClassroom } from '../context/ClassroomContext';
import { listGoals, saveGoal, type GoalRecord } from '../lib/db';
import {
  buildStarterGoalRecord,
  ensureBadgesForGoal,
  generateGoalPlan,
} from '../lib/goalPipeline';
import { LoomApiError } from '../lib/gemmaClient';
import { downscaleImageFile, type DownscaledImageResult } from '../lib/imageUtils';

export function GoalsPage() {
  const { refreshAll } = useClassroom();
  const [goals, setGoals] = useState<GoalRecord[]>([]);
  const [activeGoalId, setActiveGoalId] = useState<string>('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showForm, setShowForm] = useState(false);

  // Goal planner form state
  const [goalTopic, setGoalTopic] = useState('');
  const [timeMode, setTimeMode] = useState<'weeks' | 'date'>('weeks');
  const [goalWeeks, setGoalWeeks] = useState(4);
  const [examDate, setExamDate] = useState('');
  const [syllabusText, setSyllabusText] = useState('');
  const [syllabusImage, setSyllabusImage] = useState<DownscaledImageResult | null>(null);
  const [creating, setCreating] = useState(false);
  const [planStatus, setPlanStatus] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void (async () => {
      let existing = await listGoals();
      if (existing.length === 0) {
        const starter = buildStarterGoalRecord();
        await saveGoal(starter);
        await ensureBadgesForGoal(starter);
        await refreshAll();
        existing = [starter];
      }
      setGoals(existing);
      const first = existing[0];
      setActiveGoalId(first.id);
      const currIdx = first.checkpoints.findIndex(
        (c) => c.status === 'unlocked' || c.status === 'in-progress',
      );
      setSelectedIdx(currIdx >= 0 ? currIdx : 0);
    })();
  }, [refreshAll]);

  const activeGoal = goals.find((g) => g.id === activeGoalId) ?? goals[0];
  const checkpoints = activeGoal?.checkpoints ?? [];
  const selectedCp = checkpoints[Math.min(selectedIdx, Math.max(0, checkpoints.length - 1))];
  const completedCount = checkpoints.filter((c) => c.status === 'completed').length;
  const progressPct = checkpoints.length > 0 ? Math.round((completedCount / checkpoints.length) * 100) : 0;

  function computeTotalDays(): number {
    if (timeMode === 'date' && examDate) {
      const diffMs = new Date(examDate).getTime() - Date.now();
      return Math.max(7, Math.round(diffMs / 86_400_000));
    }
    return Math.max(7, goalWeeks * 7);
  }

  async function handleSyllabusPhoto(file: File) {
    setPlanError(null);
    try {
      const resized = await downscaleImageFile(file, 1600);
      setSyllabusImage(resized);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Could not read syllabus photo.');
    }
  }

  async function handleCreateGoalPlan() {
    setPlanError(null);
    const trimmed = goalTopic.trim();
    if (!trimmed) {
      setPlanError('Please enter what exam or topic you are preparing for!');
      return;
    }

    setCreating(true);
    setPlanStatus('Professor Loom is thinking… building your checkpoint hallway!');
    try {
      const totalDays = computeTotalDays();
      const { plan } = await generateGoalPlan({
        goal: trimmed,
        totalDays,
        syllabusText: syllabusText.trim() || undefined,
        syllabusImage,
      });

      const now = Date.now();
      const newGoal: GoalRecord = {
        id: `goal_${now}`,
        goal: plan.goal,
        totalDays: plan.totalDays,
        syllabusText: syllabusText.trim() || undefined,
        checkpoints: plan.checkpoints.map((cp, idx) => ({
          ...cp,
          status: idx === 0 ? 'unlocked' : 'locked',
        })),
        createdAt: now,
        updatedAt: now,
      };

      await saveGoal(newGoal);
      await ensureBadgesForGoal(newGoal);
      await refreshAll();

      setGoals((prev) => [newGoal, ...prev]);
      setActiveGoalId(newGoal.id);
      setSelectedIdx(0);
      setShowForm(false);
      setGoalTopic('');
      setSyllabusText('');
      setSyllabusImage(null);
      setPlanStatus(null);
    } catch (err) {
      setPlanError(
        err instanceof LoomApiError
          ? err.professorMessage
          : err instanceof Error
            ? err.message
            : 'Could not generate study plan right now.',
      );
      setPlanStatus(null);
    } finally {
      setCreating(false);
    }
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
              Goal Calendar: {activeGoal?.goal ?? 'Loading…'}
            </h1>
            <p
              className="font-body text-body-md text-on-surface-variant"
              data-design-text-token="body-md"
            >
              Walk the classroom hallway checkpoint by checkpoint. Pass each 10-question test with
              80%+ to unlock the next!
            </p>
            <p className="font-body text-label-sm text-on-surface-variant/80 mt-1">
              Note: Study plans are AI-generated from model knowledge plus any syllabus you provide
              (no live web research).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {goals.length > 1 && (
              <select
                value={activeGoalId}
                onChange={(e) => {
                  const next = goals.find((g) => g.id === e.target.value);
                  if (next) {
                    setActiveGoalId(next.id);
                    const ci = next.checkpoints.findIndex((c) => c.status !== 'completed');
                    setSelectedIdx(ci >= 0 ? ci : 0);
                  }
                }}
                aria-label="Switch active study goal"
                className="rounded-full bg-surface-container-lowest border-2 border-outline-variant px-4 py-2 font-body text-label-md text-on-surface focus:border-primary focus:ring-0"
              >
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.goal}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant hover:bg-secondary hover:text-on-secondary transition-colors"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                edit_calendar
              </span>
              <span className="font-body text-label-lg" data-design-text-token="label-lg">
                {showForm ? 'Close Planner' : 'New Study Goal'}
              </span>
            </button>
          </div>
        </div>

        {/* Collapsible Goal Planner Form */}
        {showForm && (
          <section className="rounded-xl bg-surface-container-lowest border-2 border-primary p-6 shadow-md">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="font-body text-label-md text-on-surface">
                    What are you preparing for?
                  </span>
                  <input
                    type="text"
                    value={goalTopic}
                    onChange={(e) => setGoalTopic(e.target.value)}
                    placeholder="e.g., Microeconomics Final, World History Exam, Python Basics"
                    className="rounded-md bg-surface border-2 border-outline-variant px-4 py-3 font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-on-surface">Timeframe mode</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTimeMode('weeks')}
                      className={
                        timeMode === 'weeks'
                          ? 'px-3.5 py-2 rounded-full bg-primary text-on-primary font-body text-label-sm'
                          : 'px-3.5 py-2 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm'
                      }
                    >
                      Weeks
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeMode('date')}
                      className={
                        timeMode === 'date'
                          ? 'px-3.5 py-2 rounded-full bg-primary text-on-primary font-body text-label-sm'
                          : 'px-3.5 py-2 rounded-full bg-surface-container-low text-on-surface font-body text-label-sm'
                      }
                    >
                      Exam Date
                    </button>
                  </div>
                </div>

                {timeMode === 'weeks' ? (
                  <label className="flex flex-col gap-1.5">
                    <span className="font-body text-label-md text-on-surface">
                      Available weeks
                    </span>
                    <select
                      value={goalWeeks}
                      onChange={(e) => setGoalWeeks(Number(e.target.value))}
                      className="rounded-md bg-surface border-2 border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                    >
                      <option value={2}>2 weeks</option>
                      <option value={3}>3 weeks</option>
                      <option value={4}>4 weeks</option>
                      <option value={6}>6 weeks</option>
                      <option value={8}>8 weeks</option>
                    </select>
                  </label>
                ) : (
                  <label className="flex flex-col gap-1.5">
                    <span className="font-body text-label-md text-on-surface">Target exam date</span>
                    <input
                      type="date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="rounded-md bg-surface border-2 border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                    />
                  </label>
                )}

                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="font-body text-label-md text-on-surface">
                    Optional syllabus text
                  </span>
                  <textarea
                    rows={2}
                    value={syllabusText}
                    onChange={(e) => setSyllabusText(e.target.value)}
                    placeholder="Paste chapters or topics you want included…"
                    className="rounded-md bg-surface border-2 border-outline-variant px-4 py-2.5 font-body text-body-sm text-on-surface focus:border-primary focus:ring-0"
                  />
                </label>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => void handleCreateGoalPlan()}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 disabled:opacity-60 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      auto_awesome
                    </span>
                    <span className="font-body text-label-lg">
                      {creating ? 'Building Hallway…' : 'Build My Hallway'}
                    </span>
                  </button>

                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleSyllabusPhoto(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-surface-container-low border border-outline-variant text-on-surface font-body text-label-md hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      add_a_photo
                    </span>
                    {syllabusImage ? 'Syllabus photo attached ✓' : 'Attach Syllabus Photo'}
                  </button>
                </div>

                {planStatus && (
                  <p className="sm:col-span-2 font-body text-body-sm text-primary">{planStatus}</p>
                )}
                {planError && (
                  <p className="sm:col-span-2 rounded-md bg-error-container text-on-error-container px-3.5 py-2 font-body text-body-sm">
                    {planError}
                  </p>
                )}
              </div>

              <div className="md:col-span-4 flex flex-col items-center text-center gap-2">
                <ProfessorLoom
                  pose={creating ? 'thinking' : 'encouraging'}
                  size="md"
                  label="Prof. Loom maps your checkpoints"
                />
              </div>
            </div>
          </section>
        )}

        {/* Interactive Winding Hallway Timeline + Checkpoint Detail Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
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
                {completedCount} of {checkpoints.length} Checkpoints Complete
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.5 }}
                className="h-full rounded-full bg-secondary"
              />
            </div>

            {/* Winding Checkpoints Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {checkpoints.map((cp, idx) => {
                const isLastOdd = idx === checkpoints.length - 1 && checkpoints.length % 2 === 1;
                const isCurrent = cp.status === 'unlocked' || cp.status === 'in-progress';
                const baseCls =
                  cp.status === 'completed'
                    ? 'bg-secondary-container border-2 border-secondary shadow-sm hover:-translate-y-0.5 transition-transform'
                    : isCurrent
                      ? 'bg-butter-yellow border-2 border-primary shadow-md hover:-translate-y-0.5 transition-transform relative'
                      : 'bg-surface-container-low border-2 border-dashed border-outline-variant hover:border-outline transition-colors';
                const badgeCls =
                  cp.status === 'completed'
                    ? 'bg-secondary text-on-secondary'
                    : isCurrent
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface';
                const titleCls =
                  cp.status === 'completed'
                    ? 'text-on-secondary-container'
                    : isCurrent
                      ? 'text-on-butter-yellow'
                      : 'text-on-surface';

                return (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`text-left rounded-lg p-4 ${isLastOdd ? 'sm:col-span-2' : ''} ${baseCls} ${
                      selectedIdx === idx ? 'ring-2 ring-primary-container' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-body text-label-sm ${badgeCls}`}
                      >
                        Checkpoint {cp.order}
                        {isCurrent ? ' • Here!' : idx === checkpoints.length - 1 ? ' • Final' : ''}
                      </span>
                      {cp.status === 'completed' && (
                        <span className="material-symbols-outlined text-secondary" aria-hidden="true">
                          check_circle
                        </span>
                      )}
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-lowest text-primary font-body text-label-sm anim-bob">
                          <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                            face
                          </span>{' '}
                          Prof. Loom
                        </span>
                      )}
                      {cp.status === 'locked' && (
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
                      {cp.estimatedDays} days •{' '}
                      {cp.status === 'completed'
                        ? `Passed ${cp.bestScore ?? 80}%`
                        : isCurrent
                          ? 'Unlocked'
                          : 'Locked'}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Checkpoint Detail Card */}
          {selectedCp && activeGoal && (
            <aside className="lg:col-span-4 rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-body text-label-sm">
                  Checkpoint {selectedCp.order}
                </span>
                <span className="font-body text-label-md text-on-surface-variant tabular-nums">
                  {selectedCp.estimatedDays} days
                </span>
              </div>

              <h2 className="font-headline text-headline-md text-on-surface">{selectedCp.title}</h2>
              <p className="font-body text-body-sm text-on-surface-variant">{selectedCp.outcome}</p>

              <div className="flex flex-col gap-2">
                <span className="font-body text-label-md text-on-surface-variant">
                  Topics inside this checkpoint:
                </span>
                <ul className="flex flex-col gap-2 font-body text-body-md text-on-surface">
                  {selectedCp.topics.map((topic) => (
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
                {selectedCp.status === 'locked' ? (
                  <button
                    type="button"
                    disabled
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-surface-container-high text-on-surface-variant opacity-75 cursor-not-allowed font-body text-label-lg"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      lock
                    </span>
                    Pass Previous Checkpoint First
                  </button>
                ) : (
                  <Link
                    to={`/goals/${activeGoal.id}/test/${selectedCp.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary shadow-sm hover:opacity-95 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      quiz
                    </span>
                    <span className="font-body text-label-lg">
                      {selectedCp.status === 'completed'
                        ? 'Retake Test (10 Questions)'
                        : 'Take Test (10 Questions)'}
                    </span>
                  </Link>
                )}
                <Link
                  to="/lesson"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    co_present
                  </span>
                  <span className="font-body text-label-md">Review Animated Lesson</span>
                </Link>
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
