import { z } from 'zod';

export const ProfessorPoseSchema = z.enum([
  'idle',
  'thinking',
  'writing',
  'pointing',
  'celebrating',
  'encouraging',
  'sleepy',
  'kind-sad',
]);
export type ProfessorPose = z.infer<typeof ProfessorPoseSchema>;

export const SceneTemplateTypeSchema = z.enum([
  'timeline',
  'cause_effect_chain',
  'flowchart',
  'process_steps',
  'comparison_table',
  'curve_graph',
  'concept_map',
  'map_arrows',
  'definition_cards',
  'character_graph',
]);
export type SceneTemplateType = z.infer<typeof SceneTemplateTypeSchema>;

/* --- 1. Concept Graph (Gemma Call #1) --- */

export const ConceptNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  type: z.string().min(1),
  sourceQuote: z.string().min(3),
});
export type ConceptNode = z.infer<typeof ConceptNodeSchema>;

export const ConceptEdgeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  relation: z.string().min(1),
  sourceQuote: z.string().min(3),
});
export type ConceptEdge = z.infer<typeof ConceptEdgeSchema>;

export const ConceptGraphSchema = z.object({
  subject: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(5),
  nodes: z.array(ConceptNodeSchema).min(2),
  edges: z.array(ConceptEdgeSchema).default([]),
});
export type ConceptGraph = z.infer<typeof ConceptGraphSchema>;

/* --- 2. Scene DSL & Storyboard (Gemma Call #2) --- */

export const SceneElementKindSchema = z.enum([
  'box',
  'circle',
  'arrow',
  'label',
  'icon',
  'axis',
  'curve',
  'card',
]);
export type SceneElementKind = z.infer<typeof SceneElementKindSchema>;

export const SceneColorToneSchema = z.enum([
  'chalk',
  'butter',
  'sage',
  'blue',
  'wood',
  'error',
]);
export type SceneColorTone = z.infer<typeof SceneColorToneSchema>;

export const Point2DSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
});
export type Point2D = z.infer<typeof Point2DSchema>;

export const SceneElementSchema = z.object({
  id: z.string().min(1),
  kind: SceneElementKindSchema,
  text: z.string().default(''),
  subtext: z.string().optional(),
  x: z.number().min(0).max(100).default(50),
  y: z.number().min(0).max(100).default(50),
  width: z.number().min(2).max(100).optional(),
  height: z.number().min(2).max(100).optional(),
  fromId: z.string().optional(),
  toId: z.string().optional(),
  points: z.array(Point2DSchema).optional(),
  tone: SceneColorToneSchema.default('chalk'),
  icon: z.string().optional(),
  sourceQuote: z.string().default(''),
});
export type SceneElement = z.infer<typeof SceneElementSchema>;

export const StepActionSchema = z.enum([
  'appear',
  'highlight',
  'draw_arrow',
  'write_text',
  'move',
  'pulse',
]);
export type StepAction = z.infer<typeof StepActionSchema>;

export const SceneStepSchema = z.object({
  at: z.number().int().min(0).default(0),
  action: StepActionSchema.default('appear'),
  targetIds: z.array(z.string()).default([]),
  professorPose: ProfessorPoseSchema.default('pointing'),
});
export type SceneStep = z.infer<typeof SceneStepSchema>;

export const SceneQuizSchema = z.object({
  question: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(3),
});
export type SceneQuiz = z.infer<typeof SceneQuizSchema>;

export const SceneSchema = z.object({
  id: z.string().min(1),
  templateType: SceneTemplateTypeSchema,
  title: z.string().min(1),
  narration: z.string().min(10),
  durationHint: z.number().positive().default(10),
  elements: z.array(SceneElementSchema).min(1),
  steps: z.array(SceneStepSchema).min(1),
  quiz: SceneQuizSchema.optional(),
});
export type Scene = z.infer<typeof SceneSchema>;

export const StoryboardSchema = z.object({
  scenes: z.array(SceneSchema).min(4).max(8),
});
export type Storyboard = z.infer<typeof StoryboardSchema>;

/* --- 3. Self-Correction Critique Schema (prepared for Phase 5) --- */

export const CritiqueIssueTypeSchema = z.enum([
  'overlap',
  'clipped',
  'wrong_order',
  'narration_mismatch',
  'unfaithful',
]);
export const CritiqueIssueSchema = z.object({
  type: CritiqueIssueTypeSchema,
  elementId: z.string().optional(),
  severity: z.enum(['low', 'medium', 'high']).default('medium'),
  fix: z.string().min(1),
  patch: z
    .object({
      x: z.number().min(0).max(100).optional(),
      y: z.number().min(0).max(100).optional(),
      width: z.number().min(2).max(100).optional(),
      height: z.number().min(2).max(100).optional(),
      text: z.string().optional(),
    })
    .optional(),
});
export type CritiqueIssue = z.infer<typeof CritiqueIssueSchema>;

export const SceneCritiqueSchema = z.object({
  issues: z.array(CritiqueIssueSchema).default([]),
  faithfulnessViolations: z.array(z.string()).default([]),
  verdict: z.enum(['pass', 'fail']),
});
export type SceneCritique = z.infer<typeof SceneCritiqueSchema>;

/* --- 4. Source-Quote Faithfulness Helpers --- */

export function normalizeQuote(str: string): string {
  return str
    .toLowerCase()
    .replace(/[“”"'`]/g, '')
    .replace(/[^a-z0-9\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks whether a quote actually appears in (or overwhelmingly overlaps with)
 * the normalized source text.
 */
export function quoteMatchesSource(quote: string, sourceText: string): boolean {
  const normQuote = normalizeQuote(quote);
  const normSource = normalizeQuote(sourceText);
  if (normQuote.length < 3 || normSource.length < 3) return false;
  if (normSource.includes(normQuote)) return true;

  // Allow slight OCR/punctuation drift by checking token overlap (>= 75%)
  const quoteWords = normQuote.split(' ').filter((w) => w.length > 2);
  if (quoteWords.length === 0) return false;
  const sourceWordSet = new Set(normSource.split(' '));
  let matched = 0;
  for (const w of quoteWords) {
    if (sourceWordSet.has(w)) matched++;
  }
  return matched / quoteWords.length >= 0.75;
}

export interface FilteredConceptGraphResult {
  graph: ConceptGraph;
  rejectedNodes: number;
  rejectedEdges: number;
}

/**
 * Rejects every node and edge whose sourceQuote is missing or not supported by sourceText.
 */
export function filterFaithfulConceptGraph(
  graph: ConceptGraph,
  sourceText: string,
): FilteredConceptGraphResult {
  const validNodes = graph.nodes.filter((n) => quoteMatchesSource(n.sourceQuote, sourceText));
  const validNodeIds = new Set(validNodes.map((n) => n.id));
  const validEdges = graph.edges.filter(
    (e) =>
      validNodeIds.has(e.from) &&
      validNodeIds.has(e.to) &&
      quoteMatchesSource(e.sourceQuote, sourceText),
  );

  return {
    graph: {
      ...graph,
      nodes: validNodes,
      edges: validEdges,
    },
    rejectedNodes: graph.nodes.length - validNodes.length,
    rejectedEdges: graph.edges.length - validEdges.length,
  };
}

/** Split narration into sentences safely across English & Indic punctuation. */
export function splitNarrationSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Maps Stitch palette tone tokens to chalkboard-friendly SVG colors. */
export const CHALK_TONE_PALETTE: Record<
  SceneColorTone,
  { stroke: string; fill: string; text: string }
> = {
  chalk: { stroke: '#FAF5EA', fill: 'rgba(250, 245, 234, 0.08)', text: '#FAF5EA' },
  butter: { stroke: '#F3E3B4', fill: 'rgba(243, 227, 180, 0.16)', text: '#F3E3B4' },
  sage: { stroke: '#D7EDE0', fill: 'rgba(66, 102, 85, 0.48)', text: '#D7EDE0' },
  blue: { stroke: '#DBEAF7', fill: 'rgba(49, 99, 135, 0.35)', text: '#DBEAF7' },
  wood: { stroke: '#D9BC94', fill: 'rgba(217, 188, 148, 0.18)', text: '#FAF5EA' },
  error: { stroke: '#FBE4E4', fill: 'rgba(179, 58, 58, 0.28)', text: '#FBE4E4' },
};
