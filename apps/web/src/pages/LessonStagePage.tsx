import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  splitNarrationSentences,
  type ConceptGraph,
  type ProfessorPose,
  type Storyboard,
} from '@loom/shared';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { CritiqueDrawer } from '../components/CritiqueDrawer';
import { useOffscreenSceneCapture } from '../components/OffscreenSceneRenderer';
import { ProfessorLoom } from '../components/ProfessorLoom';
import { ScenePlayer } from '../components/ScenePlayer';
import { useClassroom } from '../context/ClassroomContext';
import {
  DEMO_CONCEPT_GRAPH,
  DEMO_LESSON_SOURCE,
  DEMO_LESSON_SUBJECT,
  DEMO_LESSON_TITLE,
  DEMO_STORYBOARD,
} from '../lib/demoLesson';
import {
  critiqueAndFixScene,
  runSelfCheckBatch,
  type CritiqueLogEntry,
} from '../lib/selfCheck';
import {
  getAvailableVoices,
  speakSceneNarration,
  stopNarration,
} from '../lib/speechNarration';

const SPEEDS = [0.75, 1.0, 1.25, 1.5];

export function LessonStagePage() {
  const { id } = useParams();
  const { lessons, settings, updateSettings, saveLessonRecord } = useClassroom();
  const { captureScene, OffscreenHost } = useOffscreenSceneCapture();

  // Resolve lesson from IndexedDB if id matches (and has a storyboard), otherwise play rich built-in demo lesson
  const activeLesson = useMemo(() => {
    if (id) {
      const found = lessons.find((l) => l.id === id);
      if (found && found.storyboard) {
        return {
          record: found,
          title: found.title,
          subject: found.subject || 'Lesson',
          sourceText: found.sourceText,
          language: found.language || settings.preferredLanguage || 'English',
          conceptGraph: (found.conceptGraph as ConceptGraph | undefined) ?? DEMO_CONCEPT_GRAPH,
          storyboard: found.storyboard as Storyboard,
          critiqueLog: (found.critiqueLog as CritiqueLogEntry[] | undefined) ?? [],
        };
      }
    }
    return {
      record: undefined,
      title: DEMO_LESSON_TITLE,
      subject: DEMO_LESSON_SUBJECT,
      sourceText: DEMO_LESSON_SOURCE,
      language: settings.preferredLanguage || 'English',
      conceptGraph: DEMO_CONCEPT_GRAPH,
      storyboard: DEMO_STORYBOARD,
      critiqueLog: [] as CritiqueLogEntry[],
    };
  }, [id, lessons, settings.preferredLanguage]);

  const [scenesState, setScenesState] = useState(activeLesson.storyboard.scenes);
  const [critiqueLogs, setCritiqueLogs] = useState<CritiqueLogEntry[]>(activeLesson.critiqueLog);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkingFacts, setCheckingFacts] = useState(false);

  useEffect(() => {
    setScenesState(activeLesson.storyboard.scenes);
    setCritiqueLogs(activeLesson.critiqueLog);
  }, [activeLesson.storyboard.scenes, activeLesson.critiqueLog]);

  const scenes = scenesState;
  const totalFixedIssues = useMemo(
    () => critiqueLogs.reduce((sum, l) => sum + (l?.totalIssuesFixed ?? 0), 0),
    [critiqueLogs],
  );
  const [sceneIdx, setSceneIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(() => {
    const idx = SPEEDS.indexOf(settings.playbackSpeed);
    return idx >= 0 ? idx : 1;
  });
  const [showCaptions, setShowCaptions] = useState(settings.showCaptions ?? true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceUri, setVoiceUri] = useState(settings.preferredVoiceUri ?? '');
  const [splitMode, setSplitMode] = useState(false);
  const [notes, setNotes] = useState(
    '• Key concepts from the chalkboard\n• Jot questions for Professor Loom here',
  );
  const [splitSaveMsg, setSplitSaveMsg] = useState('Synced with your Notebook.');
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState('Pick an answer below to test your memory!');

  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const currentScene = scenes[Math.min(sceneIdx, scenes.length - 1)];
  const sentences = useMemo(
    () => splitNarrationSentences(currentScene.narration),
    [currentScene.narration],
  );

  const currentStep = useMemo(() => {
    const matching = currentScene.steps.filter((s) => s.at <= stepIdx);
    return matching[matching.length - 1] ?? currentScene.steps[0];
  }, [currentScene.steps, stepIdx]);

  const currentStepArrayIndex = useMemo(() => {
    const idx = currentScene.steps.indexOf(currentStep);
    return idx >= 0 ? idx : 0;
  }, [currentScene.steps, currentStep]);

  const activePose: ProfessorPose = isPlaying
    ? (currentStep?.professorPose ?? 'pointing')
    : 'idle';

  const currentCaption =
    sentences[Math.min(stepIdx, Math.max(0, sentences.length - 1))] ?? currentScene.narration;

  // Load SpeechSynthesis voices
  useEffect(() => {
    const loadVoices = () => setVoices(getAvailableVoices(activeLesson.language));
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    }
  }, [activeLesson.language]);

  const stopCurrentSpeech = useCallback(() => {
    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;
    stopNarration();
  }, []);

  // Reset scene-local quiz & step when changing scene
  useEffect(() => {
    setQuizPicked(null);
    setQuizFeedback('Pick an answer below to test your memory!');
  }, [sceneIdx]);

  // Run narration synced to step indices when playing
  useEffect(() => {
    if (!isPlaying) {
      stopCurrentSpeech();
      return;
    }

    stopCurrentSpeech();
    cancelSpeechRef.current = speakSceneNarration({
      text: currentScene.narration,
      language: activeLesson.language,
      rate: SPEEDS[speedIdx],
      voiceUri: voiceUri || undefined,
      onSentenceIndex: (idx) => setStepIdx(idx),
      onEnd: () => {
        if (sceneIdx < scenes.length - 1) {
          setSceneIdx((prev) => prev + 1);
          setStepIdx(0);
        } else {
          setIsPlaying(false);
        }
      },
    });

    return () => stopCurrentSpeech();
  }, [
    isPlaying,
    sceneIdx,
    currentScene.narration,
    activeLesson.language,
    speedIdx,
    voiceUri,
    scenes.length,
    stopCurrentSpeech,
  ]);

  function selectScene(nextIdx: number) {
    setSceneIdx(nextIdx);
    setStepIdx(0);
  }

  function replayScene() {
    stopCurrentSpeech();
    setStepIdx(0);
    setIsPlaying(true);
  }

  function cycleSpeed() {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    void updateSettings({ playbackSpeed: SPEEDS[nextIdx] });
  }

  function answerPopQuiz(optionIdx: number) {
    if (!currentScene.quiz) return;
    setQuizPicked(optionIdx);
    if (optionIdx === currentScene.quiz.correctIndex) {
      setQuizFeedback(`Bravo! ${currentScene.quiz.explanation}`);
    } else {
      setQuizFeedback(
        `Not quite — ${currentScene.quiz.explanation} Let's replay this scene!`,
      );
    }
  }

  async function handleRunSelfCheck() {
    setCheckingFacts(true);
    try {
      const result = await runSelfCheckBatch({
        scenes: scenesState,
        sourceText: activeLesson.sourceText,
        captureScene,
        concurrency: 2,
      });
      setScenesState(result.scenes);
      setCritiqueLogs(result.logs);
      if (activeLesson.record) {
        await saveLessonRecord({
          ...activeLesson.record,
          storyboard: { scenes: result.scenes },
          critiqueLog: result.logs,
          updatedAt: Date.now(),
        });
      }
    } finally {
      setCheckingFacts(false);
    }
  }

  async function handleDemoInjectUnfaithfulAndCheck() {
    setCheckingFacts(true);
    try {
      // Inject an intentionally unsupported claim + overlapping node into the current scene
      const target = scenesState[Math.min(sceneIdx, scenesState.length - 1)];
      const dirtyScene = {
        ...target,
        elements: [
          ...target.elements.filter((el) => el.id !== 'demo_unfaithful_flaw'),
          {
            id: 'demo_unfaithful_flaw',
            kind: 'card' as const,
            text: 'Mars rockets run on chlorophyll fuel',
            x: target.elements[0]?.x ?? 22,
            y: target.elements[0]?.y ?? 50,
            width: 24,
            height: 18,
            tone: 'error' as const,
            sourceQuote: '',
          },
        ],
      };

      const res = await critiqueAndFixScene({
        scene: dirtyScene,
        sceneIndex: sceneIdx,
        sourceText: activeLesson.sourceText,
        captureScene,
        maxIterations: 1,
      });

      const updatedScenes = scenesState.map((s, i) => (i === sceneIdx ? res.scene : s));
      setScenesState(updatedScenes);
      setCritiqueLogs((prev) => {
        const next = prev.filter((l) => l.sceneId !== res.log.sceneId);
        return [res.log, ...next];
      });
    } finally {
      setCheckingFacts(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {OffscreenHost}
      <CritiqueDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        logs={critiqueLogs}
        checking={checkingFacts}
        onRunCheck={() => void handleRunSelfCheck()}
        onDemoInjectAndCheck={() => void handleDemoInjectUnfaithfulAndCheck()}
      />
      <ClassroomHeader activeNav="board" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Lesson Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm"
              data-design-text-token="label-sm"
            >
              {activeLesson.subject} • Scene {sceneIdx + 1} of {scenes.length}
            </span>
            <h1
              className="font-headline text-headline-md text-on-surface"
              data-design-text-token="headline-md"
            >
              {activeLesson.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={
                totalFixedIssues > 0
                  ? 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-butter-yellow text-on-butter-yellow border border-outline-variant font-body text-label-sm hover:opacity-90'
                  : 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-secondary-container text-on-secondary-container border border-secondary/40 font-body text-label-sm hover:opacity-90'
              }
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                verified
              </span>
              {totalFixedIssues > 0
                ? `Fixed ${totalFixedIssues} ${totalFixedIssues === 1 ? 'issue' : 'issues'}`
                : 'How I checked this'}
            </button>

            {voices.length > 0 && (
              <select
                value={voiceUri}
                onChange={(e) => {
                  setVoiceUri(e.target.value);
                  void updateSettings({ preferredVoiceUri: e.target.value });
                }}
                aria-label="Choose narration voice"
                className="max-w-[180px] rounded-full bg-surface-container-lowest border-2 border-outline-variant px-3.5 py-2 font-body text-label-sm text-on-surface focus:border-primary focus:ring-0"
              >
                <option value="">Auto voice ({activeLesson.language})</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => {
                setShowCaptions((c) => {
                  void updateSettings({ showCaptions: !c });
                  return !c;
                });
              }}
              aria-label="Toggle captions"
              className={
                showCaptions
                  ? 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-tertiary-container text-on-tertiary-container border border-tertiary font-body text-label-sm'
                  : 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-low text-on-surface border border-outline-variant font-body text-label-sm'
              }
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                subtitles
              </span>
              CC
            </button>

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
          {/* Left / Full: Classroom Frame + Chalkboard Scene Player + Professor Loom */}
          <section className="rounded-xl bg-wood-desk p-3 sm:p-4 border-2 border-outline-variant shadow-md flex flex-col gap-3">
            <div className="rounded-lg bg-chalkboard text-on-chalkboard p-4 sm:p-6 border-2 border-outline flex flex-col justify-between gap-4 min-h-[420px] relative">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center flex-1">
                {/* Deterministic SVG Scene Player */}
                <div className="md:col-span-9 flex flex-col items-center justify-center gap-3">
                  <ScenePlayer
                    scene={currentScene}
                    currentStepIndex={currentStepArrayIndex}
                  />

                  {showCaptions && (
                    <p
                      aria-live="polite"
                      className="font-chalk text-chalk-md text-on-chalkboard text-center max-w-2xl px-2"
                      data-design-text-token="chalk-md"
                    >
                      &ldquo;{currentCaption}&rdquo;
                    </p>
                  )}
                </div>

                {/* Synced Professor Loom Mascot */}
                <div className="md:col-span-3 flex flex-col items-center justify-end">
                  <ProfessorLoom pose={activePose} size="md" />
                  <span
                    className="font-chalk text-chalk-sm text-butter-yellow mt-1"
                    data-design-text-token="chalk-sm"
                  >
                    Prof. Loom • {activePose}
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
                  {scenes.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectScene(idx)}
                      title={`Scene ${idx + 1}: ${s.title}`}
                      aria-label={`Scene ${idx + 1}: ${s.title}`}
                      className={
                        idx === sceneIdx
                          ? 'w-3.5 h-3.5 rounded-full bg-butter-yellow border border-on-chalkboard'
                          : 'w-3 h-3 rounded-full bg-surface-container-lowest opacity-50 hover:opacity-80'
                      }
                    />
                  ))}
                  <span className="font-body text-label-sm text-on-chalkboard/80 ml-1 hidden sm:inline">
                    {currentScene.title}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={replayScene}
                    aria-label="Replay current scene"
                    title="Replay scene"
                    className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-butter-yellow active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined">replay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectScene((sceneIdx + scenes.length - 1) % scenes.length)}
                    aria-label="Previous scene"
                    className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-butter-yellow active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined">skip_previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Pause narration' : 'Play narration'}
                    className="w-11 h-11 rounded-full bg-butter-yellow text-on-butter-yellow flex items-center justify-center shadow-sm hover:opacity-95 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined">
                      {isPlaying ? 'pause' : 'play_arrow'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectScene((sceneIdx + 1) % scenes.length)}
                    aria-label="Next scene"
                    className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-butter-yellow active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined">skip_next</span>
                  </button>
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    aria-label="Cycle playback speed"
                    className="px-3.5 py-2 rounded-full bg-surface-container-lowest text-on-surface font-body text-label-md tabular-nums hover:bg-butter-yellow transition-colors"
                  >
                    {SPEEDS[speedIdx].toFixed(2).replace(/\.00$/, '.0')}x
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Right (Split Mode): Quick Lined Notebook */}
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
                  onClick={() => setSplitSaveMsg('Saved! Full canvas split-mode arrives in Phase 7.')}
                  className="px-4 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-md hover:bg-secondary hover:text-on-secondary transition-colors"
                >
                  Save Note
                </button>
              </div>
              <textarea
                rows={12}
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

        {/* Pop Quiz Bubble (from scene.quiz) */}
        {currentScene.quiz ? (
          <section className="rounded-xl bg-butter-yellow border-2 border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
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
                    {currentScene.quiz.question}
                  </h2>
                  <p
                    className="font-body text-body-sm text-on-butter-yellow"
                    data-design-text-token="body-sm"
                  >
                    {quizFeedback}
                  </p>
                </div>
              </div>
              {quizPicked !== null && quizPicked !== currentScene.quiz.correctIndex && (
                <button
                  type="button"
                  onClick={replayScene}
                  className="px-4 py-2 rounded-full bg-primary text-on-primary font-body text-label-md shrink-0"
                >
                  Replay Scene
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {currentScene.quiz.options.map((opt, idx) => {
                const selected = quizPicked === idx;
                const isCorrect = idx === currentScene.quiz!.correctIndex;
                const stateCls = selected
                  ? isCorrect
                    ? 'bg-secondary-container border-secondary'
                    : 'bg-error-container border-error'
                  : 'bg-surface-container-lowest border-outline-variant hover:border-primary';
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => answerPopQuiz(idx)}
                    className={`px-5 py-2.5 rounded-full text-on-surface border-2 font-body text-label-lg active:scale-95 transition-transform ${stateCls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-low border-2 border-outline-variant px-5 py-4">
            <span className="font-body text-body-sm text-on-surface-variant">
              Tip: Want a custom lesson from your own notes? Paste any paragraph or textbook photo!
            </span>
            <Link
              to="/create"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-body text-label-md"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                add
              </span>
              Make New Lesson
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
