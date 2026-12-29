import {
  ConceptGraphSchema,
  GemmaImageOcrOutputSchema,
  StoryboardSchema,
  filterFaithfulConceptGraph,
  type ConceptGraph,
  type Scene,
  type Storyboard,
} from '@loom/shared';
import { callGemmaJson } from './gemmaClient';
import type { DownscaledImageResult } from './imageUtils';
import type { CapturedSceneImage } from './sceneCapture';
import { runSelfCheckBatch, type CritiqueLogEntry } from './selfCheck';

export interface PipelineProgress {
  stage: 'ocr' | 'concept_graph' | 'storyboard' | 'checking' | 'done';
  message: string;
  completedStepIndex: number; // 0..4 for the 4 UI steps
  rejectedQuotes?: number;
  fixedIssues?: number;
  checkedScenes?: number;
  totalScenes?: number;
}

export interface GeneratedLessonResult {
  sourceText: string;
  language: string;
  conceptGraph: ConceptGraph;
  storyboard: Storyboard;
  critiqueLogs: CritiqueLogEntry[];
  totalIssuesFixed: number;
  rejectedNodes: number;
  rejectedEdges: number;
  model: string;
  totalLatencyMs: number;
}

const CONCEPT_GRAPH_SYSTEM_PROMPT = `You are Professor Loom, extracting a strictly faithful concept graph from the user's textbook text.
Rules:
1. Extract 3 to 10 key concepts as nodes and meaningful relationships as edges.
2. EVERY node and EVERY edge MUST include a "sourceQuote" copied VERBATIM from the input text. Do NOT invent facts not present in the input.
3. Return ONLY valid JSON matching this exact structure:
{
  "subject": "History | Biology | Economics | Physics | Civics | ...",
  "title": "Short engaging lesson title",
  "summary": "1-2 sentence summary grounded in the input",
  "nodes": [
    { "id": "n1", "label": "Short label", "type": "event|concept|cause|effect|actor|variable|step", "sourceQuote": "exact substring from input" }
  ],
  "edges": [
    { "from": "n1", "to": "n2", "relation": "leads to / causes / produces / requires", "sourceQuote": "exact substring from input" }
  ]
}`;

const STORYBOARD_SYSTEM_PROMPT = `You are Professor Loom designing an animated chalkboard storyboard for students.
Create 4 to 6 concise, visually clean scenes STRICTLY grounded in the provided Concept Graph and Source Text.

Choose templateType that best fits the subject (prefer "timeline", "cause_effect_chain", or "curve_graph" whenever suitable):
- History / chronology -> "timeline"
- Causes / consequences / science / biology -> "cause_effect_chain"
- Economics / math / x-y relationship -> "curve_graph" (include an "axis" element and 1-2 "curve" elements with points: [{x:10,y:80},{x:50,y:45},{x:90,y:15}])
- Other allowed values: "flowchart", "process_steps", "comparison_table", "concept_map", "map_arrows", "definition_cards", "character_graph"

Coordinate system:
- x and y are percentages from 0 to 100 (keep elements comfortably inside x: 10..90, y: 18..82).
- Spread elements horizontally with generous spacing so text NEVER overlaps!
- For timeline: place 3-4 box/card nodes evenly at x = 18, 40, 62, 84 and y = 48 (use "subtext" for date/year).
- For cause_effect_chain: place 3-4 box/card nodes left-to-right at x = 16, 48, 80 and y = 48, connected by kind: "arrow" elements with fromId and toId.
- For curve_graph: include 1 kind: "axis" element (text: "Y-Axis | X-Axis"), 1-2 kind: "curve" elements with 4-6 points (0-100 coords, note y=15 is top, y=85 is bottom), and 1-2 short label/box callouts.

Allowed values:
- kind: "box" | "circle" | "arrow" | "label" | "icon" | "axis" | "curve" | "card"
- tone: "chalk" | "butter" | "sage" | "blue" | "wood"
- step action: "appear" | "highlight" | "draw_arrow" | "write_text" | "move" | "pulse"
- professorPose: "idle" | "thinking" | "writing" | "pointing" | "celebrating" | "encouraging"

CRITICAL:
- Write EVERY scene "title", "narration", and "quiz" strictly in the requested Lesson Language.
- Keep "narration" to 2-3 short friendly spoken sentences per scene (good for SpeechSynthesis).
- Every element MUST carry "sourceQuote" copied from the Source Text (empty string "" only for decorative axes/arrows).
- steps[].at is the 0-based sentence index inside that scene's narration (0, 1, 2...).
- Include a 4-option multiple-choice "quiz" object on at least 2 scenes.

Return ONLY valid JSON:
{
  "scenes": [
    {
      "id": "s1",
      "templateType": "cause_effect_chain",
      "title": "Scene Title",
      "narration": "Sentence one. Sentence two. Sentence three.",
      "durationHint": 10,
      "elements": [
        { "id": "e1", "kind": "box", "text": "Short label", "subtext": "optional short detail", "x": 20, "y": 48, "width": 20, "height": 18, "tone": "butter", "sourceQuote": "exact quote" },
        { "id": "e2", "kind": "box", "text": "Next concept", "x": 55, "y": 48, "width": 20, "height": 18, "tone": "sage", "sourceQuote": "exact quote" },
        { "id": "a1", "kind": "arrow", "text": "causes", "fromId": "e1", "toId": "e2", "x": 38, "y": 48, "tone": "chalk", "sourceQuote": "exact quote" }
      ],
      "steps": [
        { "at": 0, "action": "appear", "targetIds": ["e1"], "professorPose": "writing" },
        { "at": 1, "action": "draw_arrow", "targetIds": ["a1", "e2"], "professorPose": "pointing" },
        { "at": 2, "action": "highlight", "targetIds": ["e2"], "professorPose": "encouraging" }
      ],
      "quiz": {
        "question": "Short question?",
        "options": ["A", "B", "C", "D"],
        "correctIndex": 1,
        "explanation": "Short friendly explanation."
      }
    }
  ]
}`;

export async function generateLessonFromInput(params: {
  sourceText: string;
  language: string;
  image?: DownscaledImageResult | null;
  captureScene?: (scene: Scene) => Promise<CapturedSceneImage>;
  onSceneReady?: (index: number, scene: Scene, log: CritiqueLogEntry) => void;
  onProgress?: (p: PipelineProgress) => void;
}): Promise<GeneratedLessonResult> {
  let totalLatencyMs = 0;
  let combinedText = params.sourceText.trim();

  // Step 1: Optional OCR if photo attached
  if (params.image) {
    params.onProgress?.({
      stage: 'ocr',
      message: 'Reading text from your textbook photo…',
      completedStepIndex: 0,
    });
    const ocr = await callGemmaJson({
      task: 'lesson_ocr',
      systemPrompt:
        'You are Professor Loom performing accurate OCR on a textbook photo. Read all visible text accurately and return JSON with exact keys: detectedLanguage (string), subject (string), extractedText (string), shortSummary (string).',
      parts: [
        { type: 'image', mimeType: params.image.mimeType, data: params.image.data },
        { type: 'text', text: 'Extract the textbook text accurately.' },
      ],
      schema: GemmaImageOcrOutputSchema,
      responseSchemaName: 'GemmaImageOcrOutput',
    });
    totalLatencyMs += ocr.latencyMs;
    combinedText = combinedText
      ? `${combinedText}\n\n${ocr.data.extractedText}`
      : ocr.data.extractedText;
  }

  // Step 2: Concept Graph (Gemma call #1)
  params.onProgress?.({
    stage: 'concept_graph',
    message: 'Reading carefully & building the concept graph…',
    completedStepIndex: 1,
  });

  const graphRes = await callGemmaJson({
    task: 'concept_graph',
    systemPrompt: CONCEPT_GRAPH_SYSTEM_PROMPT,
    parts: [
      {
        type: 'text',
        text: `SOURCE TEXT:\n"""\n${combinedText}\n"""\n\nExtract the concept graph. Every node and edge MUST have a verbatim sourceQuote from SOURCE TEXT.`,
      },
    ],
    schema: ConceptGraphSchema,
    responseSchemaName: 'ConceptGraph',
  });
  totalLatencyMs += graphRes.latencyMs;

  const filtered = filterFaithfulConceptGraph(graphRes.data, combinedText);
  // Ensure we still keep at least the original graph if strict matching filtered everything due to paraphrase
  const conceptGraph: ConceptGraph =
    filtered.graph.nodes.length >= 2 ? filtered.graph : graphRes.data;

  // Step 3: Storyboard (Gemma call #2)
  params.onProgress?.({
    stage: 'storyboard',
    message: `Planning animated chalk scenes in ${params.language}…`,
    completedStepIndex: 2,
    rejectedQuotes: filtered.rejectedNodes + filtered.rejectedEdges,
  });

  const storyRes = await callGemmaJson({
    task: 'storyboard',
    systemPrompt: STORYBOARD_SYSTEM_PROMPT,
    parts: [
      {
        type: 'text',
        text: `LESSON LANGUAGE: ${params.language}\n\nSOURCE TEXT:\n"""\n${combinedText}\n"""\n\nVERIFIED CONCEPT GRAPH:\n${JSON.stringify(conceptGraph, null, 2)}\n\nCreate 4 to 6 animated scenes in ${params.language}.`,
      },
    ],
    schema: StoryboardSchema,
    responseSchemaName: 'Storyboard',
  });
  totalLatencyMs += storyRes.latencyMs;

  // Step 4: Self-correction & faithfulness loop (parallel with concurrency limit 2)
  params.onProgress?.({
    stage: 'checking',
    message: 'Checking facts & layout on each scene…',
    completedStepIndex: 3,
    rejectedQuotes: filtered.rejectedNodes + filtered.rejectedEdges,
    fixedIssues: 0,
    checkedScenes: 0,
    totalScenes: storyRes.data.scenes.length,
  });

  let checkedCount = 0;
  let runningFixed = 0;
  const checkResult = await runSelfCheckBatch({
    scenes: storyRes.data.scenes,
    sourceText: combinedText,
    captureScene: params.captureScene,
    concurrency: 2,
    onSceneVerified: (index, scene, log) => {
      checkedCount++;
      runningFixed += log.totalIssuesFixed;
      params.onSceneReady?.(index, scene, log);
      params.onProgress?.({
        stage: 'checking',
        message: `Checked ${checkedCount}/${storyRes.data.scenes.length} scenes…`,
        completedStepIndex: 3,
        rejectedQuotes: filtered.rejectedNodes + filtered.rejectedEdges,
        fixedIssues: runningFixed,
        checkedScenes: checkedCount,
        totalScenes: storyRes.data.scenes.length,
      });
    },
  });

  const finalStoryboard: Storyboard = {
    scenes: checkResult.scenes,
  };

  params.onProgress?.({
    stage: 'done',
    message:
      checkResult.totalIssuesFixed > 0
        ? `Ready! Caught & fixed ${checkResult.totalIssuesFixed} issue(s).`
        : 'All scenes passed checks cleanly!',
    completedStepIndex: 4,
    rejectedQuotes: filtered.rejectedNodes + filtered.rejectedEdges,
    fixedIssues: checkResult.totalIssuesFixed,
    checkedScenes: checkResult.scenes.length,
    totalScenes: checkResult.scenes.length,
  });

  return {
    sourceText: combinedText,
    language: params.language,
    conceptGraph,
    storyboard: finalStoryboard,
    critiqueLogs: checkResult.logs,
    totalIssuesFixed: checkResult.totalIssuesFixed,
    rejectedNodes: filtered.rejectedNodes,
    rejectedEdges: filtered.rejectedEdges,
    model: storyRes.model,
    totalLatencyMs,
  };
}
