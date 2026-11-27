import type { D1Database, Fetcher, Request as WorkerRequest } from '@cloudflare/workers-types';

interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  ADMIN_INVITE_CODE?: string;
  SESSION_SECRET?: string;
}

interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
}

interface UserWithCredentials extends AuthUser {
  password_hash: string;
  salt: string;
  is_active: number;
}

interface SessionPayload {
  sub: number;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

type ApiTable = 'SOCIETIES' | 'PROPERTIES' | 'INQUIRIES';

const API_TABLES: Record<string, ApiTable> = {
  '/api/societies': 'SOCIETIES',
  '/api/properties': 'PROPERTIES',
  '/api/inquiries': 'INQUIRIES',
};

const SESSION_COOKIE = 'yazdani_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const PBKDF2_ITERATIONS = 120_000;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

function methodNotAllowed() {
  return json({ error: 'Method not allowed' }, 405);
}

function unauthorized() {
  return json({ error: 'Unauthorized' }, 401);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return difference === 0;
}

function stringField(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === 'string' ? value : '';
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function readJsonBody(request: WorkerRequest): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function getSessionSecret(env: Env): string | null {
  const secret = env.SESSION_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : null;
}

function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}`;
}

function clearedSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

function readCookie(request: WorkerRequest, name: string): string | null {
  const header = request.headers.get('Cookie');
  if (!header) return null;

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;

    const value = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return null;
}

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return toHex(new Uint8Array(bits));
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function sessionPayload(user: AuthUser): SessionPayload {
  const issuedAt = Math.floor(Date.now() / 1000);
  return {
    sub: user.id,
    email: user.email,
    role: user.role,
    iat: issuedAt,
    exp: issuedAt + SESSION_TTL_SECONDS,
  };
}

async function createSessionToken(user: AuthUser, secret: string): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(sessionPayload(user))));
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(body)));
  return `${body}.${toBase64Url(signature)}`;
}

async function verifySessionToken(token: string, secret: string): Promise<SessionPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [body, encodedSignature] = parts;
  if (!body || !encodedSignature) return null;

  const signature = fromBase64Url(encodedSignature);
  const valid = await crypto.subtle.verify('HMAC', await hmacKey(secret), signature, encoder.encode(body));
  if (!valid) return null;

  try {
    const payload = JSON.parse(decoder.decode(fromBase64Url(body))) as Partial<SessionPayload>;
    if (!Number.isInteger(payload.sub) || typeof payload.email !== 'string' || typeof payload.role !== 'string') {
      return null;
    }
    if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

async function register(request: WorkerRequest, env: Env) {
  const secret = getSessionSecret(env);
  if (!secret) {
    return json({ error: 'Session secret is not configured' }, 500);
  }
  if (!env.DB) {
    return json({ error: 'Database binding is not configured' }, 503);
  }

  const body = await readJsonBody(request);
  if (!body) {
    return json({ error: 'Invalid request body' }, 400);
  }

  const fullName = stringField(body, 'full_name').trim();
  const email = normalizeEmail(stringField(body, 'email'));
  const password = stringField(body, 'password');
  const inviteCode = stringField(body, 'invite_code').trim();

  if (!fullName || !isValidEmail(email) || password.length < 8) {
    return json({ error: 'Enter a name, a valid email, and a password of at least 8 characters.' }, 400);
  }

  let userCount: number;
  try {
    const countRow = await env.DB.prepare('SELECT COUNT(*) AS count FROM USERS').first<{ count: number }>();
    userCount = Number(countRow?.count ?? 0);
  } catch {
    return json({ error: 'Unable to check accounts. Apply the database migrations first.' }, 500);
  }

  if (userCount > 0) {
    const expectedInvite = env.ADMIN_INVITE_CODE?.trim();
    if (!inviteCode || !expectedInvite || !constantTimeEqual(inviteCode, expectedInvite)) {
      return json({ error: 'A valid admin invite code is required.' }, 403);
    }
  }

  try {
    const existing = await env.DB.prepare('SELECT id FROM USERS WHERE email = ?').bind(email).first<{ id: number }>();
    if (existing) {
      return json({ error: 'An account with this email already exists.' }, 409);
    }
  } catch {
    return json({ error: 'Unable to check email availability.' }, 500);
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(password, salt);
  const now = new Date().toISOString();

  let insertedId: number;
  try {
    const result = await env.DB.prepare(
      'INSERT INTO USERS (full_name, email, password_hash, salt, role, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'
    )
      .bind(fullName, email, passwordHash, toHex(salt), 'admin', now, now)
      .run();
    insertedId = Number(result.meta.last_row_id);
  } catch {
    return json({ error: 'Unable to create account.' }, 500);
  }

  const user = await env.DB.prepare('SELECT id, full_name, email, role FROM USERS WHERE id = ?')
    .bind(insertedId)
    .first<AuthUser>();
  if (!user) {
    return json({ error: 'Unable to load the newly created account.' }, 500);
  }

  const token = await createSessionToken(user, secret);
  return json({ user }, 200, { 'Set-Cookie': sessionCookie(token) });
}

async function login(request: WorkerRequest, env: Env) {
  const secret = getSessionSecret(env);
  if (!secret) {
    return json({ error: 'Session secret is not configured' }, 500);
  }
  if (!env.DB) {
    return json({ error: 'Database binding is not configured' }, 503);
  }

  const body = await readJsonBody(request);
  if (!body) {
    return json({ error: 'Invalid request body' }, 400);
  }

  const email = normalizeEmail(stringField(body, 'email'));
  const password = stringField(body, 'password');
  if (!email || !password) {
    return json({ error: 'Email and password are required.' }, 400);
  }

  let user: UserWithCredentials | null;
  try {
    user = await env.DB.prepare(
      'SELECT id, full_name, email, role, is_active, password_hash, salt FROM USERS WHERE email = ?'
    )
      .bind(email)
      .first<UserWithCredentials>();
  } catch {
    return json({ error: 'Unable to sign in right now.' }, 500);
  }

  if (!user || Number(user.is_active) !== 1) {
    return unauthorized();
  }

  const passwordHash = await hashPassword(password, fromHex(user.salt));
  if (!constantTimeEqual(passwordHash, user.password_hash)) {
    return unauthorized();
  }

  const authenticatedUser: AuthUser = {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
  };
  const token = await createSessionToken(authenticatedUser, secret);
  return json({ user: authenticatedUser }, 200, { 'Set-Cookie': sessionCookie(token) });
}

async function me(request: WorkerRequest, env: Env) {
  const secret = getSessionSecret(env);
  if (!secret) {
    return json({ error: 'Session secret is not configured' }, 500);
  }

  const token = readCookie(request, SESSION_COOKIE);
  if (!token) {
    return unauthorized();
  }

  const payload = await verifySessionToken(token, secret);
  if (!payload) {
    return unauthorized();
  }

  if (!env.DB) {
    return json({ error: 'Database binding is not configured' }, 503);
  }

  const user = await env.DB.prepare('SELECT id, full_name, email, role FROM USERS WHERE id = ? AND is_active = 1')
    .bind(payload.sub)
    .first<AuthUser>();
  if (!user) {
    return unauthorized();
  }

  return json({ user });
}

async function handleAuth(request: WorkerRequest, env: Env, pathname: string) {
  if (pathname === '/api/auth/register') {
    return request.method === 'POST' ? register(request, env) : methodNotAllowed();
  }
  if (pathname === '/api/auth/login') {
    return request.method === 'POST' ? login(request, env) : methodNotAllowed();
  }
  if (pathname === '/api/auth/logout') {
    if (request.method !== 'POST') return methodNotAllowed();
    return json({ ok: true }, 200, { 'Set-Cookie': clearedSessionCookie() });
  }
  if (pathname === '/api/auth/me') {
    return request.method === 'GET' ? me(request, env) : methodNotAllowed();
  }
  return json({ error: 'Not found' }, 404);
}

async function serveAssets(request: WorkerRequest, env: Env) {
  const response = await env.ASSETS.fetch(request);
  const wantsHtml = (request.headers.get('Accept') || '').includes('text/html');

  if (request.method === 'GET' && response.status === 404 && wantsHtml) {
    const url = new URL(request.url);
    url.pathname = '/index.html';
    return env.ASSETS.fetch(url.toString());
  }

  return response;
}

export default {
  async fetch(request: WorkerRequest, env: Env) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    if (!pathname.startsWith('/api/')) {
      return serveAssets(request, env);
    }

    if (pathname.startsWith('/api/auth/')) {
      return handleAuth(request, env, pathname);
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
      return json({ error: 'Database binding is not configured' }, 503);
    }

    try {
      const { results } = await env.DB.prepare(`SELECT * FROM ${table}`).all();
      return json(results);
    } catch {
      return json({ error: 'Database query failed' }, 500);
    }
  },
};
