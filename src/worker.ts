import type { D1Database, Fetcher, Request as WorkerRequest } from '@cloudflare/workers-types';

interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
}

type ApiTable = 'SOCIETIES' | 'PROPERTIES' | 'INQUIRIES';

const API_TABLES: Record<string, ApiTable> = {
  '/api/societies': 'SOCIETIES',
  '/api/properties': 'PROPERTIES',
  '/api/inquiries': 'INQUIRIES',
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function methodNotAllowed() {
  return json({ error: 'Method not allowed' }, 405);
}

export default {
  async fetch(request: WorkerRequest, env: Env) {
    const { pathname } = new URL(request.url);

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    if (pathname === '/api/health') {
      if (request.method !== 'GET') {
        return methodNotAllowed();
      }

      return json({ ok: true, dbConnected: Boolean(env.DB) });
    }

    const table = API_TABLES[pathname];
    if (!table) {
      return json({ error: 'Not found' }, 404);
    }

    if (request.method !== 'GET') {
      return methodNotAllowed();
    }

    if (!env.DB) {
      return json({ error: 'D1 database binding is not configured' }, 503);
    }

    try {
      const { results } = await env.DB.prepare(`SELECT * FROM ${table}`).all();
      return json(results);
    } catch {
      return json({ error: 'Database query failed' }, 500);
    }
  },
};
