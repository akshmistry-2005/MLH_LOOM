import {
  SceneCritiqueSchema,
  quoteMatchesSource,
  type CritiqueIssue,
  type Scene,
  type SceneCritique,
} from '@loom/shared';
import { callGemmaJson } from './gemmaClient';
import type { CapturedSceneImage } from './sceneCapture';

export interface CritiqueLogEntry {
  sceneId: string;
  sceneTitle: string;
  sceneIndex: number;
  iterations: number;
  verdict: 'pass' | 'fail' | 'fixed';
  visualCheckStatus: 'checked' | 'skipped-unavailable';
  issuesFound: Array<{
    source: 'deterministic' | 'gemma-visual';
    type: CritiqueIssue['type'];
    elementId?: string;
    severity: CritiqueIssue['severity'];
    fix: string;
    applied: boolean;
  }>;
  removedElements: Array<{ id: string; text: string; reason: string }>;
  totalIssuesFixed: number;
  checkedAt: number;
}

const CRITIQUE_SYSTEM_PROMPT = `You are Professor Loom's strict quality and fact-checking reviewer.
You receive:
1. A screenshot of a rendered educational chalkboard scene.
2. The scene JSON DSL.
3. The original SOURCE TEXT.

Inspect the screenshot AND the JSON carefully for:
- "overlap": two text boxes/labels overlapping or colliding visually.
- "clipped": text or shape cut off near the edge of the chalkboard.
- "wrong_order": steps appear in an illogical sequence compared to narration.
- "narration_mismatch": visuals do not match what the narration explains.
- "unfaithful": ANY element/fact NOT supported by the SOURCE TEXT. Put its element id in "faithfulnessViolations".

For each fixable layout/text issue, optionally provide a JSON "patch": { x?, y?, width?, height?, text? } using 0-100 coordinates.
Return ONLY valid JSON:
{
  "issues": [
    {
      "type": "overlap | clipped | wrong_order | narration_mismatch | unfaithful",
      "elementId": "e1",
      "severity": "low | medium | high",
      "fix": "Concise description of how to fix it",
      "patch": { "x": 22, "y": 50 }
    }
  ],
  "faithfulnessViolations": ["id_of_any_unfaithful_element"],
  "verdict": "pass | fail"
}`;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Deterministic pre-check: sourceQuote faithfulness + coordinate bounds/overlap. */
export function runDeterministicChecks(
  scene: Scene,
  sourceText: string,
): SceneCritique {
  const issues: CritiqueIssue[] = [];
  const faithfulnessViolations: string[] = [];

  const substantive = scene.elements.filter(
    (el) => el.kind !== 'axis' && !(el.kind === 'arrow' && !el.text.trim()),
  );

  for (const el of substantive) {
    // Flag elements whose text makes a factual claim not supported by sourceQuote or sourceText
    if (el.kind === 'box' || el.kind === 'card' || el.kind === 'circle' || el.kind === 'label') {
      const hasQuote = el.sourceQuote.trim().length >= 3;
      const quoteValid = hasQuote && quoteMatchesSource(el.sourceQuote, sourceText);
      const textDirectMatch = quoteMatchesSource(el.text, sourceText);

      if (!quoteValid && !textDirectMatch) {
        faithfulnessViolations.push(el.id);
        issues.push({
          type: 'unfaithful',
          elementId: el.id,
          severity: 'high',
          fix: `Removed "${el.text}" because it is not supported by the source text.`,
        });
        continue;
      }
    }

    // Check clipping against safe bounds
    if (el.x < 8 || el.x > 92 || el.y < 14 || el.y > 88) {
      issues.push({
        type: 'clipped',
        elementId: el.id,
        severity: 'medium',
        fix: `Clamped "${el.text || el.id}" inside chalkboard safe margins.`,
        patch: {
          x: clamp(el.x, 15, 85),
          y: clamp(el.y, 24, 78),
        },
      });
    }
  }

  // Check pairwise overlaps among node-like elements (excluding timeline which auto-places on rail)
  if (scene.templateType !== 'timeline') {
    const rects = scene.elements.filter(
      (el) => el.kind === 'box' || el.kind === 'card' || el.kind === 'circle',
    );
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const dx = Math.abs(b.x - a.x);
        const dy = Math.abs(b.y - a.y);
        if (dx < 18 && dy < 18) {
          issues.push({
            type: 'overlap',
            elementId: b.id,
            severity: 'medium',
            fix: `Nudged "${b.text || b.id}" away from "${a.text || a.id}" to prevent overlap.`,
            patch: {
              x: clamp(b.x + (b.x >= a.x ? 12 : -12), 16, 84),
              y: clamp(b.y, 26, 76),
            },
          });
        }
      }
    }
  }

  return {
    issues,
    faithfulnessViolations: Array.from(new Set(faithfulnessViolations)),
    verdict: issues.length === 0 && faithfulnessViolations.length === 0 ? 'pass' : 'fail',
  };
}

/**
 * Safely applies JSON patches and unconditionally strips all unfaithful elements
 * (plus arrows referencing removed elements and dangling step targetIds).
 */
export function applyCritiquePatches(
  scene: Scene,
  critique: SceneCritique,
): {
  updatedScene: Scene;
  removed: Array<{ id: string; text: string; reason: string }>;
  appliedFixesCount: number;
} {
  const removeIds = new Set<string>(critique.faithfulnessViolations);
  const removedReasons = new Map<string, string>();

  for (const id of critique.faithfulnessViolations) {
    removedReasons.set(id, 'Flagged as unsupported by source text');
  }

  for (const issue of critique.issues) {
    if (issue.type === 'unfaithful' && issue.elementId) {
      removeIds.add(issue.elementId);
      removedReasons.set(issue.elementId, issue.fix);
    }
  }

  // Keep at least 1 substantive element on the board so SVG stays renderable
  const survivingCount = scene.elements.filter(
    (el) => !removeIds.has(el.id) && el.kind !== 'axis' && el.kind !== 'arrow',
  ).length;
  if (survivingCount === 0 && scene.elements.length > 0) {
    // Only protect the single first element if ALL elements would vanish
    const first = scene.elements.find((el) => el.kind !== 'axis' && el.kind !== 'arrow');
    if (first) removeIds.delete(first.id);
  }

  const removed: Array<{ id: string; text: string; reason: string }> = [];
  for (const el of scene.elements) {
    if (removeIds.has(el.id)) {
      removed.push({
        id: el.id,
        text: el.text || el.id,
        reason: removedReasons.get(el.id) ?? 'Unfaithful claim removed',
      });
    }
  }

  // Remove flagged elements AND any arrows connected to removed elements
  let nextElements = scene.elements.filter((el) => {
    if (removeIds.has(el.id)) return false;
    if (el.kind === 'arrow') {
      if (el.fromId && removeIds.has(el.fromId)) return false;
      if (el.toId && removeIds.has(el.toId)) return false;
    }
    return true;
  });

  // Apply explicit JSON patches or safe fallback nudges for layout issues
  let appliedFixesCount = removed.length;
  for (const issue of critique.issues) {
    if (issue.type === 'unfaithful') continue;
    if (!issue.elementId || removeIds.has(issue.elementId)) continue;

    nextElements = nextElements.map((el) => {
      if (el.id !== issue.elementId) return el;
      if (issue.patch) {
        appliedFixesCount++;
        return {
          ...el,
          ...(issue.patch.x !== undefined ? { x: clamp(issue.patch.x, 12, 88) } : {}),
          ...(issue.patch.y !== undefined ? { y: clamp(issue.patch.y, 20, 82) } : {}),
          ...(issue.patch.width !== undefined ? { width: clamp(issue.patch.width, 8, 46) } : {}),
          ...(issue.patch.height !== undefined ? { height: clamp(issue.patch.height, 8, 42) } : {}),
          ...(issue.patch.text !== undefined ? { text: issue.patch.text } : {}),
        };
      }
      if (issue.type === 'clipped') {
        appliedFixesCount++;
        return {
          ...el,
          x: clamp(el.x, 16, 84),
          y: clamp(el.y, 24, 76),
        };
      }
      if (issue.type === 'overlap') {
        appliedFixesCount++;
        return {
          ...el,
          x: clamp(el.x + (el.x >= 50 ? 6 : -6), 14, 86),
        };
      }
      return el;
    });
  }

  const remainingIds = new Set(nextElements.map((e) => e.id));
  const nextSteps = scene.steps.map((step) => ({
    ...step,
    targetIds: step.targetIds.filter((id) => remainingIds.has(id)),
  }));

  return {
    updatedScene: {
      ...scene,
      elements: nextElements,
      steps: nextSteps,
    },
    removed,
    appliedFixesCount,
  };
}

/**
 * Self-correction loop for a single scene (up to 2 iterations):
 * 1. Deterministic source-quote & overlap check.
 * 2. Offscreen render -> html-to-image JPEG screenshot -> Gemma 4 visual critique.
 * 3. Apply JSON patches & strip unfaithful claims.
 * 4. Re-render & re-check if failed (max 2 iterations).
 */
export async function critiqueAndFixScene(params: {
  scene: Scene;
  sceneIndex: number;
  sourceText: string;
  captureScene?: (scene: Scene) => Promise<CapturedSceneImage>;
  maxIterations?: number;
}): Promise<{ scene: Scene; log: CritiqueLogEntry }> {
  const maxIter = params.maxIterations ?? 2;
  let currentScene = params.scene;
  const issuesFound: CritiqueLogEntry['issuesFound'] = [];
  const removedElements: CritiqueLogEntry['removedElements'] = [];
  let totalIssuesFixed = 0;
  let visualCheckStatus: CritiqueLogEntry['visualCheckStatus'] = 'skipped-unavailable';
  let iterations = 0;

  // Iteration 0: Deterministic quote + bounds + overlap pre-check
  const detCritique = runDeterministicChecks(currentScene, params.sourceText);
  if (detCritique.verdict === 'fail') {
    const patched = applyCritiquePatches(currentScene, detCritique);
    currentScene = patched.updatedScene;
    removedElements.push(...patched.removed);
    totalIssuesFixed += patched.appliedFixesCount;
    for (const issue of detCritique.issues) {
      issuesFound.push({
        source: 'deterministic',
        type: issue.type,
        elementId: issue.elementId,
        severity: issue.severity,
        fix: issue.fix,
        applied: true,
      });
    }
  }

  // Up to 2 visual critique iterations with html-to-image + Gemma 4
  if (params.captureScene) {
    for (let iter = 1; iter <= maxIter; iter++) {
      iterations = iter;
      let screenshot: CapturedSceneImage;
      try {
        screenshot = await params.captureScene(currentScene);
      } catch {
        break;
      }

      let gemmaCritique: SceneCritique;
      try {
        const res = await callGemmaJson({
          task: 'scene_critique',
          systemPrompt: CRITIQUE_SYSTEM_PROMPT,
          parts: [
            // Image ALWAYS before text
            { type: 'image', mimeType: screenshot.mimeType, data: screenshot.data },
            {
              type: 'text',
              text: `SOURCE TEXT:\n"""\n${params.sourceText}\n"""\n\nSCENE JSON:\n${JSON.stringify(currentScene, null, 2)}\n\nReview the screenshot and JSON for layout overlaps, clipping, wrong order, narration mismatch, and ANY unfaithful claims not supported by SOURCE TEXT.`,
            },
          ],
          schema: SceneCritiqueSchema,
          responseSchemaName: 'SceneCritique',
        });
        gemmaCritique = res.data;
        visualCheckStatus = 'checked';
      } catch {
        // Upstream Gemma 4 temporarily unavailable — keep deterministic result honestly
        break;
      }

      if (
        gemmaCritique.verdict === 'pass' &&
        gemmaCritique.issues.length === 0 &&
        gemmaCritique.faithfulnessViolations.length === 0
      ) {
        break;
      }

      const patched = applyCritiquePatches(currentScene, gemmaCritique);
      currentScene = patched.updatedScene;
      removedElements.push(...patched.removed);
      totalIssuesFixed += patched.appliedFixesCount;

      for (const issue of gemmaCritique.issues) {
        issuesFound.push({
          source: 'gemma-visual',
          type: issue.type,
          elementId: issue.elementId,
          severity: issue.severity,
          fix: issue.fix,
          applied: true,
        });
      }
      for (const id of gemmaCritique.faithfulnessViolations) {
        if (!issuesFound.some((i) => i.source === 'gemma-visual' && i.elementId === id)) {
          issuesFound.push({
            source: 'gemma-visual',
            type: 'unfaithful',
            elementId: id,
            severity: 'high',
            fix: 'Removed element flagged as unfaithful by visual review.',
            applied: true,
          });
        }
      }

      if (patched.appliedFixesCount === 0) break;
    }
  }

  return {
    scene: currentScene,
    log: {
      sceneId: params.scene.id,
      sceneTitle: currentScene.title,
      sceneIndex: params.sceneIndex,
      iterations: Math.max(1, iterations),
      verdict: totalIssuesFixed > 0 ? 'fixed' : 'pass',
      visualCheckStatus,
      issuesFound,
      removedElements,
      totalIssuesFixed,
      checkedAt: Date.now(),
    },
  };
}

/**
 * Runs self-check across all scenes in parallel with a bounded concurrency limit (default 2).
 * Calls `onSceneVerified` immediately as each scene finishes so Scene 1 can stream right away!
 */
export async function runSelfCheckBatch(params: {
  scenes: Scene[];
  sourceText: string;
  captureScene?: (scene: Scene) => Promise<CapturedSceneImage>;
  concurrency?: number;
  onSceneVerified?: (index: number, scene: Scene, log: CritiqueLogEntry) => void;
}): Promise<{ scenes: Scene[]; logs: CritiqueLogEntry[]; totalIssuesFixed: number }> {
  const concurrency = Math.max(1, params.concurrency ?? 2);
  const outScenes: Scene[] = [...params.scenes];
  const outLogs: CritiqueLogEntry[] = new Array(params.scenes.length);

  let nextIdx = 0;
  async function worker() {
    while (nextIdx < params.scenes.length) {
      const i = nextIdx++;
      const res = await critiqueAndFixScene({
        scene: params.scenes[i],
        sceneIndex: i,
        sourceText: params.sourceText,
        captureScene: params.captureScene,
        maxIterations: 2,
      });
      outScenes[i] = res.scene;
      outLogs[i] = res.log;
      params.onSceneVerified?.(i, res.scene, res.log);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, params.scenes.length) }, () => worker());
  await Promise.all(workers);

  return {
    scenes: outScenes,
    logs: outLogs,
    totalIssuesFixed: outLogs.reduce((acc, log) => acc + (log?.totalIssuesFixed ?? 0), 0),
  };
}
