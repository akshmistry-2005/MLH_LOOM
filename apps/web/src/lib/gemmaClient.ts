import {
  GemmaErrorResponseSchema,
  GemmaResponseSchema,
  PROFESSOR_ERROR_MESSAGES,
  extractJsonFromText,
  orderPartsImagesFirst,
  sanitizeUserText,
  type GemmaErrorCode,
  type GemmaFunctionCall,
  type GemmaFunctionDeclaration,
  type GemmaPart,
  type GemmaRequest,
} from '@loom/shared';
import type { z } from 'zod';

const MAX_VALIDATION_RETRIES = 2;
const CLIENT_TIMEOUT_MS = 160_000;

export class LoomApiError extends Error {
  code: GemmaErrorCode;
  professorMessage: string;
  status: number;

  constructor(code: GemmaErrorCode, message: string, professorMessage: string, status = 500) {
    super(message);
    this.name = 'LoomApiError';
    this.code = code;
    this.professorMessage = professorMessage;
    this.status = status;
  }
}

export interface GemmaCallResult<T> {
  data: T;
  model: string;
  attempts: number;
  validationRetries: number;
  latencyMs: number;
  usedFallbackModel: boolean;
  rawText: string;
  functionCalls: GemmaFunctionCall[];
}

export interface CallGemmaJsonOptions<T> {
  task: string;
  systemPrompt?: string;
  parts: GemmaPart[];
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  responseSchemaName: string;
  tools?: GemmaFunctionDeclaration[];
  thinking?: boolean;
  jsonSchema?: Record<string, unknown>;
  onAttempt?: (attempt: number, reason?: string) => void;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

async function postToWorker(payload: GemmaRequest): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  try {
    return await fetch(`${API_BASE}/api/gemma`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new LoomApiError('TIMEOUT', 'Client timed out waiting for /api/gemma.', PROFESSOR_ERROR_MESSAGES.TIMEOUT, 504);
    }
    throw new LoomApiError(
      'UPSTREAM_ERROR',
      'Could not reach /api/gemma. Is the Cloudflare Worker running?',
      'I could not reach the classroom server just now. Make sure the Worker is running and try again!',
      503,
    );
  } finally {
    window.clearTimeout(timer);
  }
}

function formatZodIssues(err: z.ZodError): string {
  return err.issues
    .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
    .join('; ');
}

/**
 * Calls POST /api/gemma, validates the JSON output with Zod, and retries
 * up to 2 times sending the exact validation error back to Gemma 4.
 */
export async function callGemmaJson<T>(
  options: CallGemmaJsonOptions<T>,
): Promise<GemmaCallResult<T>> {
  const preparedParts = orderPartsImagesFirst(
    options.parts.map((part) =>
      part.type === 'text' ? { ...part, text: sanitizeUserText(part.text) } : part,
    ),
  );

  let feedback: string | undefined = undefined;
  let totalWorkerAttempts = 0;
  let totalLatency = 0;
  let lastErrorText = '';

  for (let valAttempt = 0; valAttempt <= MAX_VALIDATION_RETRIES; valAttempt++) {
    options.onAttempt?.(valAttempt + 1, feedback);

    const reqBody: GemmaRequest = {
      task: options.task,
      systemPrompt: options.systemPrompt,
      parts: preparedParts,
      responseSchemaName: options.responseSchemaName,
      tools: options.tools,
      thinking: options.thinking,
      jsonSchema: options.jsonSchema,
      ...(feedback ? { validationFeedback: feedback } : {}),
    };

    const res = await postToWorker(reqBody);
    let rawBody: unknown = null;
    try {
      rawBody = await res.json();
    } catch {
      rawBody = null;
    }

    if (!res.ok) {
      const parsedErr = GemmaErrorResponseSchema.safeParse(rawBody);
      if (parsedErr.success) {
        throw new LoomApiError(
          parsedErr.data.code,
          parsedErr.data.message,
          parsedErr.data.professorMessage,
          res.status,
        );
      }
      throw new LoomApiError(
        'UPSTREAM_ERROR',
        `Worker returned HTTP ${res.status}`,
        PROFESSOR_ERROR_MESSAGES.UPSTREAM_ERROR,
        res.status,
      );
    }

    const parsedRes = GemmaResponseSchema.safeParse(rawBody);
    if (!parsedRes.success) {
      lastErrorText = `Invalid Worker response envelope: ${formatZodIssues(parsedRes.error)}`;
      feedback = lastErrorText;
      continue;
    }

    totalWorkerAttempts += parsedRes.data.attempts;
    totalLatency += parsedRes.data.latencyMs;

    let candidate = parsedRes.data.parsedJson;
    if (candidate === undefined) {
      try {
        candidate = extractJsonFromText(parsedRes.data.rawText);
      } catch (err) {
        lastErrorText = err instanceof Error ? err.message : 'Response was not valid JSON.';
        feedback = `JSON parsing failed: ${lastErrorText}. Return ONLY a valid JSON object.`;
        continue;
      }
    }

    const validated = options.schema.safeParse(candidate);
    if (validated.success) {
      return {
        data: validated.data,
        model: parsedRes.data.model,
        attempts: totalWorkerAttempts,
        validationRetries: valAttempt,
        latencyMs: totalLatency,
        usedFallbackModel: Boolean(parsedRes.data.usedFallbackModel),
        rawText: parsedRes.data.rawText,
        functionCalls: parsedRes.data.functionCalls ?? [],
      };
    }

    lastErrorText = formatZodIssues(validated.error);
    feedback = `Zod schema validation failed for "${options.responseSchemaName}": ${lastErrorText}`;
  }

  throw new LoomApiError(
    'EMPTY_RESPONSE',
    `Validation failed after ${MAX_VALIDATION_RETRIES + 1} attempts: ${lastErrorText}`,
    'I tried sketching that JSON a few times, but my lines kept slipping. Please try again!',
    422,
  );
}
