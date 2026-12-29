import { z } from 'zod';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_TEXT_PART_CHARS = 32_000;
export const MAX_IMAGE_BASE64_CHARS = 7_000_000; // ~5 MB decoded binary
export const MAX_REQUEST_PARTS = 12;

export const GemmaPartSchema = z.union([
  z.object({
    type: z.literal('text'),
    text: z.string().min(1).max(MAX_TEXT_PART_CHARS),
  }),
  z.object({
    type: z.literal('image'),
    mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
    data: z.string().min(16).max(MAX_IMAGE_BASE64_CHARS),
  }),
]);
export type GemmaPart = z.infer<typeof GemmaPartSchema>;

export const GemmaFunctionDeclarationSchema = z.object({
  name: z.string().min(1).max(64),
  description: z.string().min(1).max(1000),
  parameters: z.record(z.unknown()).optional(),
});
export type GemmaFunctionDeclaration = z.infer<typeof GemmaFunctionDeclarationSchema>;

export const GemmaRequestSchema = z.object({
  task: z.string().min(1).max(80),
  systemPrompt: z.string().max(12_000).optional(),
  parts: z.array(GemmaPartSchema).min(1).max(MAX_REQUEST_PARTS),
  responseSchemaName: z.string().max(80).optional(),
  tools: z.array(GemmaFunctionDeclarationSchema).max(12).optional(),
  thinking: z.boolean().optional(),
  validationFeedback: z.string().max(4000).optional(),
  jsonSchema: z.record(z.unknown()).optional(),
});
export type GemmaRequest = z.infer<typeof GemmaRequestSchema>;

export const GemmaFunctionCallSchema = z.object({
  name: z.string(),
  args: z.record(z.unknown()),
});
export type GemmaFunctionCall = z.infer<typeof GemmaFunctionCallSchema>;

export const GemmaResponseSchema = z.object({
  ok: z.literal(true),
  model: z.string(),
  task: z.string(),
  rawText: z.string(),
  parsedJson: z.unknown().optional(),
  functionCalls: z.array(GemmaFunctionCallSchema).optional(),
  attempts: z.number().int().min(1),
  latencyMs: z.number().nonnegative(),
  usedFallbackModel: z.boolean().optional(),
});
export type GemmaResponse = z.infer<typeof GemmaResponseSchema>;

export const GemmaErrorCodeSchema = z.enum([
  'INVALID_REQUEST',
  'MISSING_CONFIG',
  'DISALLOWED_MODEL',
  'PAYLOAD_TOO_LARGE',
  'RATE_LIMITED',
  'TIMEOUT',
  'UPSTREAM_ERROR',
  'EMPTY_RESPONSE',
  'CORS_FORBIDDEN',
  'AUTH_ERROR',
]);
export type GemmaErrorCode = z.infer<typeof GemmaErrorCodeSchema>;

export const GemmaErrorResponseSchema = z.object({
  ok: z.literal(false),
  code: GemmaErrorCodeSchema,
  message: z.string(),
  professorMessage: z.string(),
  retryAfterMs: z.number().optional(),
});
export type GemmaErrorResponse = z.infer<typeof GemmaErrorResponseSchema>;

/* --- Phase 2 Test Schemas --- */

export const GemmaTextTestOutputSchema = z.object({
  subject: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(10),
  keyPoints: z.array(z.string().min(1)).min(2).max(6),
});
export type GemmaTextTestOutput = z.infer<typeof GemmaTextTestOutputSchema>;

export const GemmaImageOcrOutputSchema = z.object({
  detectedLanguage: z.string().min(1),
  subject: z.string().min(1),
  extractedText: z.string().min(5),
  shortSummary: z.string().min(5),
});
export type GemmaImageOcrOutput = z.infer<typeof GemmaImageOcrOutputSchema>;

/* --- Shared Helpers --- */

export const JSON_ONLY_INSTRUCTION =
  'Return ONLY valid JSON. Do not include markdown code fences, backticks, explanations, or any text outside the JSON object.';

/**
 * Strictly enforce Gemma models only (never Gemini Flash/Pro/Live, never OpenAI GPT).
 * Allows:
 * - Gemini API IDs: `gemma-4-26b-a4b-it`, `gemma-4-31b-it`
 * - OpenRouter IDs: `google/gemma-4-26b-a4b-it:free`, `google/gemma-4-31b-it`
 */
export function isAllowedGemmaModelId(modelId: string | undefined | null): boolean {
  if (!modelId) return false;
  const normalized = modelId.trim().toLowerCase();
  if (normalized.includes('gemini') || normalized.includes('openai') || normalized.includes('gpt')) {
    return false;
  }
  const isDirectGemma = normalized.startsWith('gemma-');
  const isOpenRouterGemma = normalized.startsWith('google/gemma-');
  if (!isDirectGemma && !isOpenRouterGemma) return false;
  return /^[a-z0-9./:_-]+$/.test(normalized);
}

/** Remove control characters (except newlines/tabs) and trim excess whitespace. */
export function sanitizeUserText(input: string): string {
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

/** Enforce Gemini API best practice: images ALWAYS precede text parts. */
export function orderPartsImagesFirst(parts: GemmaPart[]): GemmaPart[] {
  const images = parts.filter((p) => p.type === 'image');
  const texts = parts.filter((p) => p.type === 'text');
  return [...images, ...texts];
}

/**
 * Strip thinking blocks / markdown fences and extract the outermost JSON object or array.
 */
export function extractJsonFromText(raw: string): unknown {
  let cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<thought>[\s\S]*?<\/thought>/gi, '')
    .trim();

  // Strip fenced ```json ... ``` blocks
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: slice from first { or [ to matching last } or ]
    const objStart = cleaned.indexOf('{');
    const arrStart = cleaned.indexOf('[');
    const starts = [objStart, arrStart].filter((i) => i >= 0);
    if (starts.length === 0) {
      throw new Error('No JSON object or array found in model response.');
    }
    const start = Math.min(...starts);
    const end = cleaned[start] === '{' ? cleaned.lastIndexOf('}') : cleaned.lastIndexOf(']');
    if (end <= start) {
      throw new Error('Unclosed JSON structure in model response.');
    }
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

export const PROFESSOR_ERROR_MESSAGES: Record<GemmaErrorCode, string> = {
  INVALID_REQUEST:
    'Hmm, my spectacles got foggy reading that request. Please double-check your input and try again!',
  MISSING_CONFIG:
    'My chalkboard connection is missing its key or model setting. Check apps/worker/.dev.vars and restart the worker!',
  DISALLOWED_MODEL:
    'Hold on! LOOM only invites Professor Gemma 4 models to teach in this classroom.',
  PAYLOAD_TOO_LARGE:
    'Whoa, that textbook page is quite heavy! Please use a smaller image (under 5 MB) or shorter text.',
  RATE_LIMITED:
    'The classroom bell is ringing very fast right now — let me catch my breath for a few seconds and try again!',
  TIMEOUT:
    'I got lost in deep thought for a moment. Please tap retry and I will answer right away!',
  UPSTREAM_ERROR:
    'The chalkboard supply cupboard had a hiccup just now. Give it another try in a moment!',
  EMPTY_RESPONSE:
    'My chalk snapped mid-sentence and nothing came back. Let us try that one more time!',
  CORS_FORBIDDEN:
    'I can only hand lesson notes to students standing inside the LOOM classroom origin.',
  AUTH_ERROR:
    'My classroom pass (API key) was declined by the Gemini API. Please check GEMINI_API_KEY and try again!',
};
