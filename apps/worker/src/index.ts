import {
  GemmaRequestSchema,
  JSON_ONLY_INSTRUCTION,
  PROFESSOR_ERROR_MESSAGES,
  extractJsonFromText,
  isAllowedGemmaModelId,
  orderPartsImagesFirst,
  sanitizeUserText,
  type GemmaErrorCode,
  type GemmaErrorResponse,
  type GemmaFunctionCall,
  type GemmaRequest,
  type GemmaResponse,
} from '@loom/shared';

export interface Env {
  GEMINI_API_KEY?: string;
  GEMMA_MODEL?: string;
  GEMMA_FALLBACK_MODEL?: string;
  ALLOWED_ORIGIN?: string;
}

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MAX_BODY_BYTES = 8_500_000;
const REQUEST_TIMEOUT_MS = 32_000;
const MAX_UPSTREAM_RETRIES = 1;

function getAllowedOrigins(env: Env): string[] {
  return (env.ALLOWED_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildCorsHeaders(request: Request, env: Env): {
  headers: HeadersInit;
  allowed: boolean;
} {
  const origin = request.headers.get('Origin');
  const allowedList = getAllowedOrigins(env);

  // Non-browser calls (e.g. curl/local health checks) have no Origin header
  if (!origin) {
    return {
      allowed: true,
      headers: {
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        Vary: 'Origin',
      },
    };
  }

  const matched = allowedList.includes(origin);
  if (!matched) {
    return {
      allowed: false,
      headers: {
        Vary: 'Origin',
      },
    };
  }

  return {
    allowed: true,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    },
  };
}

function errorResponse(
  code: GemmaErrorCode,
  message: string,
  status: number,
  corsHeaders: HeadersInit,
  retryAfterMs?: number,
): Response {
  const body: GemmaErrorResponse = {
    ok: false,
    code,
    message,
    professorMessage: PROFESSOR_ERROR_MESSAGES[code],
    ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
  };
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders,
    },
  });
}

interface GeminiUpstreamPart {
  text?: string;
  thought?: boolean;
  functionCall?: {
    name?: string;
    args?: Record<string, unknown>;
  };
}

interface GeminiUpstreamPayload {
  candidates?: Array<{
    content?: {
      parts?: GeminiUpstreamPart[];
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function buildGeminiBody(
  req: GemmaRequest,
  includeResponseMimeType: boolean,
): Record<string, unknown> {
  const orderedParts = orderPartsImagesFirst(req.parts);
  const geminiParts: Array<Record<string, unknown>> = orderedParts.map((part) => {
    if (part.type === 'image') {
      return {
        inline_data: {
          mime_type: part.mimeType,
          data: part.data,
        },
      };
    }
    return { text: sanitizeUserText(part.text) };
  });

  if (req.validationFeedback) {
    geminiParts.push({
      text: `Your previous response failed validation with this error:\n${sanitizeUserText(req.validationFeedback)}\nPlease fix every issue and return ONLY valid JSON.`,
    });
  }

  const wantsJson = Boolean(req.responseSchemaName) || !(req.tools && req.tools.length > 0);
  const sysPieces: string[] = [];
  if (req.systemPrompt) sysPieces.push(sanitizeUserText(req.systemPrompt));
  if (wantsJson) sysPieces.push(JSON_ONLY_INSTRUCTION);

  const generationConfig: Record<string, unknown> = {
    temperature: wantsJson ? 0.25 : 0.5,
  };
  if (wantsJson && includeResponseMimeType) {
    generationConfig.responseMimeType = 'application/json';
    if (req.jsonSchema) {
      generationConfig.responseJsonSchema = req.jsonSchema;
    }
  }

  const body: Record<string, unknown> = {
    contents: [
      {
        role: 'user',
        parts: geminiParts,
      },
    ],
    generationConfig,
  };

  if (sysPieces.length > 0) {
    body.system_instruction = {
      parts: [{ text: sysPieces.join('\n\n') }],
    };
  }

  if (req.tools && req.tools.length > 0) {
    body.tools = [
      {
        functionDeclarations: req.tools,
      },
    ];
  }

  return body;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

async function callSingleModel(
  modelId: string,
  apiKey: string,
  req: GemmaRequest,
  maxRetries = MAX_UPSTREAM_RETRIES,
): Promise<{
  ok: true;
  rawText: string;
  functionCalls: GemmaFunctionCall[];
  attempts: number;
} | {
  ok: false;
  status: number;
  code: GemmaErrorCode;
  message: string;
  attempts: number;
  retryableForFallback: boolean;
}> {
  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(modelId)}:generateContent`;
  let includeMimeType = Boolean(req.responseSchemaName) || !(req.tools && req.tools.length > 0);
  let attempts = 0;

  for (let retry = 0; retry <= maxRetries; retry++) {
    attempts++;
    const payload = buildGeminiBody(req, includeMimeType);

    let res: Response;
    try {
      res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify(payload),
        },
        REQUEST_TIMEOUT_MS,
      );
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      if (retry < maxRetries) {
        await sleep(500 * 2 ** retry);
        continue;
      }
      return {
        ok: false,
        status: isTimeout ? 504 : 502,
        code: isTimeout ? 'TIMEOUT' : 'UPSTREAM_ERROR',
        message: isTimeout ? 'Request to Gemma 4 timed out.' : 'Network error reaching Gemma 4.',
        attempts,
        retryableForFallback: true,
      };
    }

    let data: GeminiUpstreamPayload | null = null;
    try {
      data = (await res.json()) as GeminiUpstreamPayload;
    } catch {
      data = null;
    }

    if (!res.ok) {
      const errMsg = data?.error?.message ?? `Upstream status ${res.status}`;

      // If Gemma rejected responseMimeType/responseJsonSchema, retry once without it
      if (
        res.status === 400 &&
        includeMimeType &&
        /responsemimetype|responsejsonschema|json mode|not supported/i.test(errMsg)
      ) {
        includeMimeType = false;
        continue;
      }

      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          status: res.status,
          code: 'AUTH_ERROR',
          message: errMsg,
          attempts,
          retryableForFallback: false,
        };
      }

      if (isRetryableStatus(res.status) && retry < maxRetries) {
        const retryAfter = res.headers.get('Retry-After');
        const waitMs = retryAfter ? Math.min(Number(retryAfter) * 1000 || 1000, 4000) : 700 * 2 ** retry;
        await sleep(waitMs);
        continue;
      }

      return {
        ok: false,
        status: res.status === 429 ? 429 : res.status >= 500 ? 502 : res.status,
        code: res.status === 429 ? 'RATE_LIMITED' : 'UPSTREAM_ERROR',
        message: errMsg,
        attempts,
        retryableForFallback: res.status === 404 || isRetryableStatus(res.status),
      };
    }

    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    const textParts: string[] = [];
    const functionCalls: GemmaFunctionCall[] = [];

    for (const part of parts) {
      if (part.thought) continue; // Ignore internal thinking traces
      if (typeof part.text === 'string') {
        textParts.push(part.text);
      }
      if (part.functionCall?.name) {
        functionCalls.push({
          name: part.functionCall.name,
          args: part.functionCall.args ?? {},
        });
      }
    }

    const rawText = textParts.join('\n').trim();
    if (!rawText && functionCalls.length === 0) {
      if (retry < maxRetries) {
        await sleep(400);
        continue;
      }
      return {
        ok: false,
        status: 502,
        code: 'EMPTY_RESPONSE',
        message: 'Gemma 4 returned an empty response.',
        attempts,
        retryableForFallback: true,
      };
    }

    return {
      ok: true,
      rawText,
      functionCalls,
      attempts,
    };
  }

  return {
    ok: false,
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: 'Exhausted retries calling Gemma 4.',
    attempts,
    retryableForFallback: true,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = buildCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      if (!cors.allowed) {
        return new Response(null, { status: 403, headers: cors.headers });
      }
      return new Response(null, { status: 204, headers: cors.headers });
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      const primaryValid = isAllowedGemmaModelId(env.GEMMA_MODEL);
      const fallbackValid = isAllowedGemmaModelId(env.GEMMA_FALLBACK_MODEL);
      return Response.json(
        {
          ok: true,
          service: 'loom-worker',
          phase: 2,
          gemmaConfigured: Boolean(env.GEMINI_API_KEY && primaryValid),
          primaryModel: primaryValid ? env.GEMMA_MODEL : null,
          fallbackModel: fallbackValid ? env.GEMMA_FALLBACK_MODEL : null,
        },
        { headers: cors.headers },
      );
    }

    if (url.pathname !== '/api/gemma') {
      return new Response('Not found', { status: 404, headers: cors.headers });
    }

    if (!cors.allowed) {
      return errorResponse(
        'CORS_FORBIDDEN',
        'Origin is not allowed.',
        403,
        cors.headers,
      );
    }

    if (request.method !== 'POST') {
      return errorResponse(
        'INVALID_REQUEST',
        'Use POST for /api/gemma.',
        405,
        cors.headers,
      );
    }

    const apiKey = env.GEMINI_API_KEY?.trim();
    const primaryModel = env.GEMMA_MODEL?.trim();
    const fallbackModel = env.GEMMA_FALLBACK_MODEL?.trim();

    if (!apiKey || !primaryModel) {
      return errorResponse(
        'MISSING_CONFIG',
        'GEMINI_API_KEY or GEMMA_MODEL is not configured on the Worker.',
        500,
        cors.headers,
      );
    }

    if (!isAllowedGemmaModelId(primaryModel)) {
      return errorResponse(
        'DISALLOWED_MODEL',
        'Configured GEMMA_MODEL must be a Gemma model ID.',
        500,
        cors.headers,
      );
    }

    const contentLength = Number(request.headers.get('Content-Length') ?? '0');
    if (contentLength > MAX_BODY_BYTES) {
      return errorResponse(
        'PAYLOAD_TOO_LARGE',
        'Request body exceeds size limit.',
        413,
        cors.headers,
      );
    }

    let rawBody: string;
    try {
      rawBody = await request.text();
    } catch {
      return errorResponse('INVALID_REQUEST', 'Could not read request body.', 400, cors.headers);
    }

    if (rawBody.length > MAX_BODY_BYTES) {
      return errorResponse(
        'PAYLOAD_TOO_LARGE',
        'Request body exceeds size limit.',
        413,
        cors.headers,
      );
    }

    let jsonBody: unknown;
    try {
      jsonBody = JSON.parse(rawBody);
    } catch {
      return errorResponse('INVALID_REQUEST', 'Request body must be valid JSON.', 400, cors.headers);
    }

    const parsed = GemmaRequestSchema.safeParse(jsonBody);
    if (!parsed.success) {
      return errorResponse(
        'INVALID_REQUEST',
        parsed.error.issues.map((i) => `${i.path.join('.') || 'root'}: ${i.message}`).join('; '),
        400,
        cors.headers,
      );
    }

    const startedAt = Date.now();
    let totalAttempts = 0;
    let modelUsed = primaryModel;
    let usedFallback = false;

    const hasFallback = Boolean(
      fallbackModel && fallbackModel !== primaryModel && isAllowedGemmaModelId(fallbackModel),
    );
    // Fail over quickly to the fallback Gemma 4 model instead of spending 60s+ retrying a congested one
    const primaryRes = await callSingleModel(primaryModel, apiKey, parsed.data, hasFallback ? 0 : 1);
    totalAttempts += primaryRes.attempts;

    let finalRes = primaryRes;
    if (!primaryRes.ok && primaryRes.retryableForFallback && hasFallback && fallbackModel) {
      modelUsed = fallbackModel;
      usedFallback = true;
      finalRes = await callSingleModel(fallbackModel, apiKey, parsed.data, 1);
      totalAttempts += finalRes.attempts;
    }

    if (!finalRes.ok) {
      return errorResponse(
        finalRes.code,
        finalRes.message,
        finalRes.status,
        cors.headers,
        finalRes.code === 'RATE_LIMITED' ? 3000 : undefined,
      );
    }

    let parsedJson: unknown = undefined;
    if (finalRes.rawText && (parsed.data.responseSchemaName || finalRes.functionCalls.length === 0)) {
      try {
        parsedJson = extractJsonFromText(finalRes.rawText);
      } catch {
        // Leave parsedJson undefined so the client's Zod retry loop can send feedback back
        parsedJson = undefined;
      }
    }

    const response: GemmaResponse = {
      ok: true,
      model: modelUsed,
      task: parsed.data.task,
      rawText: finalRes.rawText,
      ...(parsedJson !== undefined ? { parsedJson } : {}),
      ...(finalRes.functionCalls.length > 0 ? { functionCalls: finalRes.functionCalls } : {}),
      attempts: totalAttempts,
      latencyMs: Date.now() - startedAt,
      usedFallbackModel: usedFallback,
    };

    return Response.json(response, { headers: cors.headers });
  },
};
