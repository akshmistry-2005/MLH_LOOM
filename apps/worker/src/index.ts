/**
 * LOOM Cloudflare Worker — Scaffold (Phase 1).
 * Full /api/gemma Gemma 4 integration, validation, CORS, and retry land in Phase 2.
 */

export interface Env {
  GEMINI_API_KEY?: string;
  GEMMA_MODEL?: string;
  ALLOWED_ORIGIN?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return Response.json({
        ok: true,
        service: 'loom-worker',
        phase: 1,
        gemmaConfigured: Boolean(env.GEMINI_API_KEY && env.GEMMA_MODEL),
      });
    }

    if (url.pathname === '/api/gemma') {
      return Response.json(
        {
          error: 'NOT_IMPLEMENTED_YET',
          message:
            'Professor Loom is still setting up the chalkboard connection. /api/gemma goes live in Phase 2!',
        },
        { status: 501 },
      );
    }

    return new Response('Not found', { status: 404 });
  },
};
