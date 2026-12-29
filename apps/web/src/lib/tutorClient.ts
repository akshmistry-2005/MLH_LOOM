import {
  GemmaErrorResponseSchema,
  GemmaResponseSchema,
  PROFESSOR_ERROR_MESSAGES,
  type GemmaFunctionCall,
  type GemmaFunctionDeclaration,
  type Scene,
} from '@loom/shared';

export const TUTOR_TOOLS: GemmaFunctionDeclaration[] = [
  {
    name: 'replay_scene',
    description: 'Jump to and replay a specific lesson scene from the beginning.',
    parameters: {
      type: 'object',
      properties: {
        sceneId: { type: 'string', description: 'The ID of the scene to replay.' },
      },
      required: ['sceneId'],
    },
  },
  {
    name: 'highlight',
    description: 'Highlight and pulse one or more chalkboard elements by their element IDs.',
    parameters: {
      type: 'object',
      properties: {
        elementIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of element IDs on the active scene to highlight.',
        },
      },
      required: ['elementIds'],
    },
  },
  {
    name: 'change_parameter',
    description:
      'Modify a scene parameter live on the chalkboard — for example shifting a curve_graph curve ("shift", numeric -30..30), scaling its steepness ("scale", numeric 0.5..1.8), or renaming an element ("label:<elementId>", string).',
    parameters: {
      type: 'object',
      properties: {
        sceneId: { type: 'string' },
        key: { type: 'string' },
        value: { type: 'string' },
      },
      required: ['sceneId', 'key', 'value'],
    },
  },
  {
    name: 'generate_quiz',
    description: 'Request a fresh pop-quiz question on a specific topic inside this lesson.',
    parameters: {
      type: 'object',
      properties: {
        topic: { type: 'string' },
      },
      required: ['topic'],
    },
  },
];

export interface TutorReply {
  replyText: string;
  functionCalls: GemmaFunctionCall[];
  model: string;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export async function askTutorGemma(params: {
  question: string;
  lessonTitle: string;
  language: string;
  scenes: Scene[];
  activeSceneId: string;
}): Promise<TutorReply> {
  const sceneSummary = params.scenes.map((s) => ({
    id: s.id,
    title: s.title,
    templateType: s.templateType,
    elementIds: s.elements.map((e) => ({ id: e.id, kind: e.kind, text: e.text })),
  }));

  const res = await fetch(`${API_BASE}/api/gemma`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      task: 'tutor_chat',
      systemPrompt: `You are Professor Loom, a warm, encouraging classroom tutor. Answer the student's question clearly in ${params.language} (1-3 short sentences). Whenever helpful, call one of the provided classroom tools: replay_scene, highlight, change_parameter, or generate_quiz. Use the exact scene IDs and element IDs from the lesson context.`,
      parts: [
        {
          type: 'text',
          text: `LESSON: ${params.lessonTitle}\nACTIVE SCENE ID: ${params.activeSceneId}\nSCENES:\n${JSON.stringify(sceneSummary)}\n\nSTUDENT QUESTION: ${params.question}`,
        },
      ],
      tools: TUTOR_TOOLS,
    }),
  });

  const body = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) {
    const err = GemmaErrorResponseSchema.safeParse(body);
    throw new Error(err.success ? err.data.professorMessage : PROFESSOR_ERROR_MESSAGES.UPSTREAM_ERROR);
  }

  const parsed = GemmaResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new Error(PROFESSOR_ERROR_MESSAGES.EMPTY_RESPONSE);
  }

  return {
    replyText:
      parsed.data.rawText ||
      'Right away! Watch the chalkboard as I adjust that for you.',
    functionCalls: parsed.data.functionCalls ?? [],
    model: parsed.data.model,
  };
}
