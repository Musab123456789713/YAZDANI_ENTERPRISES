import type { D1Database, Fetcher, Request as WorkerRequest } from '@cloudflare/workers-types';
import {
  computePrice,
  parseAmountToPkr,
  propertyMatchesSociety,
  type DemandUnit,
} from './lib/propertyFormat';

interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  SESSION_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  RESEND_API_KEY?: string;
  FROM_EMAIL?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  CLOUDINARY_UPLOAD_PRESET?: string;
}

type UserRole = 'admin' | 'user';

interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
}

interface UserWithCredentials extends AuthUser {
  password_hash: string;
  salt: string;
  is_active: number;
}

interface AdminUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface AuthContext {
  user: AuthUser & { is_active: number };
  db: D1Database;
}

interface SocietyRow {
  id: number;
  name: string;
  subtitle: string;
  active_plots_label: string;
  icon_name: string;
  overview: string;
  highlights: string;
  price_range: string;
  development_status: string;
  display_order: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface Society extends Omit<SocietyRow, 'highlights'> {
  highlights: string[];
}

interface SocietyWriteValues {
  name: string;
  subtitle: string;
  active_plots_label: string;
  icon_name: string;
  overview: string;
  highlights: string;
  price_range: string;
  development_status: string;
  display_order: number;
  is_active: 0 | 1;
}

interface PropertyRow {
  id: number;
  title: string;
  society_id: number | null;
  society_name: string;
  corridor: string;
  property_type: string;
  plot_size: string;
  price_display: string;
  price_pkr: number;
  demand_unit: DemandUnit;
  status: string;
  is_verified: number;
  is_featured: number;
  location_details: string;
  description: string;
  features: string;
  image_url: string;
  cloudinary_public_id: string;
  gallery_urls: string;
  created_at: string;
  updated_at: string;
}

interface Property extends Omit<PropertyRow, 'features' | 'gallery_urls'> {
  features: string[];
  gallery_urls: string[];
}

interface PropertyWriteValues {
  title: string;
  society_id: number | null;
  society_name: string;
  corridor: string;
  property_type: string;
  plot_size: string;
  price_display: string;
  price_pkr: number;
  demand_unit: DemandUnit;
  status: 'Available' | 'Reserved' | 'Sold';
  is_verified: 0 | 1;
  is_featured: 0 | 1;
  location_details: string;
  description: string;
  features: string;
  image_url: string;
  cloudinary_public_id: string;
  gallery_urls: string;
}

type InquiryStatus = 'New' | 'Contacted' | 'Visit Scheduled' | 'Closed';

interface InquiryRow {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  message: string;
  property_id: number | null;
  property_title: string;
  society_id: number | null;
  society_name: string;
  source: string;
  status: InquiryStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

interface GoogleLookupUser extends AuthUser {
  is_active: number;
  google_id: string | null;
  avatar_url: string | null;
}

type OAuthErrorCode =
  | 'account_disabled'
  | 'oauth_unavailable'
  | 'oauth_failed'
  | 'oauth_cancelled'
  | 'oauth_email_unverified';

interface GoogleProfile {
  sub?: unknown;
  email?: unknown;
  name?: unknown;
  picture?: unknown;
  email_verified?: unknown;
}

interface SessionPayload {
  sub: number;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

const INQUIRY_STATUSES: InquiryStatus[] = ['New', 'Contacted', 'Visit Scheduled', 'Closed'];
const INQUIRY_COLUMNS =
  'id, full_name, email, phone, message, property_id, property_title, society_id, society_name, source, status, admin_notes, created_at, updated_at';
const INQUIRY_SELECT = `SELECT ${INQUIRY_COLUMNS} FROM INQUIRIES`;

const SOCIETY_COLUMNS =
  'id, name, subtitle, active_plots_label, icon_name, overview, highlights, price_range, development_status, display_order, is_active, created_at, updated_at';
const SOCIETY_SELECT = `SELECT ${SOCIETY_COLUMNS} FROM SOCIETIES`;
const SOCIETY_WRITE_COLUMNS =
  'name, subtitle, active_plots_label, icon_name, overview, highlights, price_range, development_status, display_order, is_active';

const PROPERTY_COLUMNS =
  'id, title, society_id, society_name, corridor, property_type, plot_size, price_display, price_pkr, demand_unit, status, is_verified, is_featured, location_details, description, features, image_url, cloudinary_public_id, gallery_urls, created_at, updated_at';
const PROPERTY_SELECT = `SELECT ${PROPERTY_COLUMNS} FROM PROPERTIES`;
const PROPERTY_WRITE_COLUMNS =
  'title, society_id, society_name, corridor, property_type, plot_size, price_display, price_pkr, demand_unit, status, is_verified, is_featured, location_details, description, features, image_url, cloudinary_public_id, gallery_urls';

const PROPERTY_TYPES = ['Residential Plot', 'Commercial Plot', 'Plot File', 'Farmhouse'];
const PROPERTY_STATUSES = ['Available', 'Reserved', 'Sold'];
const CLOUDINARY_FOLDER = 'yazdani-enterprises/properties';
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_PROPERTY_IMAGE_BYTES = 8 * 1024 * 1024;
const CLOUDINARY_MISSING_CONFIG_ERROR =
  'Cloudinary configuration missing on Worker. Check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.';

const SESSION_COOKIE = 'yazdani_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const OAUTH_STATE_COOKIE = 'yazdani_oauth_state';
const OAUTH_STATE_TTL_SECONDS = 10 * 60;
const PASSWORD_RESET_TTL_MINUTES = 30;
const FORGOT_PASSWORD_MESSAGE =
  'If an account with that email exists, a password reset link has been sent.';
// Cloudflare Workers' Web Crypto API caps PBKDF2 at 100,000 iterations.
// Stored hashes carry no iteration metadata, so hashing (register /
// reset-password) and verification must all use this same capped value.
const PBKDF2_ITERATIONS = 100_000;

// Matches migrations/0001_create_users.sql exactly so later migrations can
// still add their columns to a database initialized by this guard.
const USERS_TABLE_DDL = `CREATE TABLE IF NOT EXISTS USERS (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

function errorMessage(caught: unknown): string {
  if (caught instanceof Error) return caught.message.trim();
  if (typeof caught === 'string') return caught.trim();
  if (caught && typeof caught === 'object' && 'message' in caught && typeof caught.message === 'string') {
    return caught.message.trim();
  }
  return '';
}

function withDetail(message: string, caught?: unknown): string {
  const detail = errorMessage(caught);
  return detail ? `${message} ${detail}` : message;
}

function isDuplicateEmailError(caught: unknown): boolean {
  return /UNIQUE constraint failed|CONSTRAINT_UNIQUE|duplicate key/i.test(errorMessage(caught));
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

function oauthStateCookie(state: string): string {
  return `${OAUTH_STATE_COOKIE}=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${OAUTH_STATE_TTL_SECONDS}`;
}

function clearedOAuthStateCookie(): string {
  return `${OAUTH_STATE_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

function redirect(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: location });
  for (const cookie of cookies) {
    headers.append('Set-Cookie', cookie);
  }
  return new Response(null, { status: 302, headers });
}

function oauthErrorRedirect(code: OAuthErrorCode): Response {
  return redirect(`/admin/login?error=${code}`, [clearedOAuthStateCookie()]);
}

function getGoogleConfig(env: Env): { clientId: string; clientSecret: string } | null {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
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

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return toHex(new Uint8Array(digest));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

async function authenticate(request: WorkerRequest, env: Env): Promise<AuthContext | Response> {
  const secret = getSessionSecret(env);
  if (!secret) {
    return json({ error: 'Session secret is not configured' }, 500);
  }
  if (!env.DB) {
    return json({ error: 'Database binding is not configured' }, 503);
  }

  const db = env.DB;
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) {
    return unauthorized();
  }

  const payload = await verifySessionToken(token, secret);
  if (!payload) {
    return unauthorized();
  }

  try {
    const user = await db
      .prepare('SELECT id, full_name, email, role, is_active FROM USERS WHERE id = ? AND is_active = 1')
      .bind(payload.sub)
      .first<AuthUser & { is_active: number }>();
    if (!user) {
      return unauthorized();
    }
    return { user, db };
  } catch {
    return json({ error: 'Unable to verify session.' }, 500);
  }
}

async function requireAdmin(request: WorkerRequest, env: Env): Promise<AuthContext | Response> {
  const auth = await authenticate(request, env);
  if (auth instanceof Response) {
    return auth;
  }
  if (auth.user.role !== 'admin' || Number(auth.user.is_active) !== 1) {
    return json({ error: 'Admin access required.' }, 403);
  }
  return auth;
}

async function getActiveAdminCount(db: D1Database): Promise<number> {
  const row = await db
    .prepare("SELECT COUNT(*) AS count FROM USERS WHERE role = 'admin' AND is_active = 1")
    .first<{ count: number }>();
  return Number(row?.count ?? 0);
}

async function listAdminUsers(db: D1Database) {
  try {
    const { results } = await db
      .prepare('SELECT id, full_name, email, role, is_active, created_at, updated_at FROM USERS ORDER BY id ASC')
      .all<AdminUser>();
    return json(results);
  } catch {
    return json({ error: 'Unable to load users.' }, 500);
  }
}

async function updateAdminUser(request: WorkerRequest, db: D1Database, targetId: number) {
  const body = await readJsonBody(request);
  if (!body) {
    return json({ error: 'Invalid request body' }, 400);
  }

  const hasRole = Object.prototype.hasOwnProperty.call(body, 'role');
  const hasActive = Object.prototype.hasOwnProperty.call(body, 'is_active');
  if (!hasRole && !hasActive) {
    return json({ error: 'No changes supplied.' }, 400);
  }

  let target: { id: number; role: UserRole; is_active: number } | null;
  try {
    target = await db.prepare('SELECT id, role, is_active FROM USERS WHERE id = ?').bind(targetId).first<{
      id: number;
      role: UserRole;
      is_active: number;
    }>();
  } catch {
    return json({ error: 'Unable to load user.' }, 500);
  }
  if (!target) {
    return json({ error: 'User not found.' }, 404);
  }

  let nextRole = target.role;
  if (hasRole) {
    const role = stringField(body, 'role');
    if (role !== 'admin' && role !== 'user') {
      return json({ error: "Role must be 'admin' or 'user'." }, 400);
    }
    nextRole = role;
  }

  const currentActive = Number(target.is_active);
  let nextActive = currentActive;
  if (hasActive) {
    const value = body.is_active;
    if (value !== 0 && value !== 1 && value !== true && value !== false) {
      return json({ error: 'is_active must be 1 or 0.' }, 400);
    }
    nextActive = Number(value);
  }

  if (nextRole === target.role && nextActive === currentActive) {
    return json({ error: 'No changes supplied.' }, 400);
  }

  const wasActiveAdmin = target.role === 'admin' && currentActive === 1;
  const remainsActiveAdmin = nextRole === 'admin' && nextActive === 1;
  if (wasActiveAdmin && !remainsActiveAdmin) {
    try {
      if ((await getActiveAdminCount(db)) <= 1) {
        return json({ error: 'At least one active admin must remain.' }, 409);
      }
    } catch {
      return json({ error: 'Unable to verify admin availability.' }, 500);
    }
  }

  try {
    await db
      .prepare("UPDATE USERS SET role = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(nextRole, nextActive, targetId)
      .run();
  } catch {
    return json({ error: 'Unable to update user.' }, 500);
  }

  const updated = await db
    .prepare('SELECT id, full_name, email, role, is_active, created_at, updated_at FROM USERS WHERE id = ?')
    .bind(targetId)
    .first<AdminUser>();
  if (!updated) {
    return json({ error: 'Unable to load updated user.' }, 500);
  }
  return json(updated);
}

async function deleteAdminUser(db: D1Database, requester: AuthUser, targetId: number) {
  let target: { id: number; role: UserRole; is_active: number } | null;
  try {
    target = await db.prepare('SELECT id, role, is_active FROM USERS WHERE id = ?').bind(targetId).first<{
      id: number;
      role: UserRole;
      is_active: number;
    }>();
  } catch {
    return json({ error: 'Unable to load user.' }, 500);
  }
  if (!target) {
    return json({ error: 'User not found.' }, 404);
  }

  if (target.role === 'admin' && Number(target.is_active) === 1) {
    try {
      if ((await getActiveAdminCount(db)) <= 1) {
        const message =
          target.id === requester.id
            ? 'You cannot remove your own account while it is the last active admin.'
            : 'At least one active admin must remain.';
        return json({ error: message }, 409);
      }
    } catch {
      return json({ error: 'Unable to verify admin availability.' }, 500);
    }
  }

  try {
    await db.prepare('DELETE FROM USERS WHERE id = ?').bind(targetId).run();
  } catch {
    return json({ error: 'Unable to remove user.' }, 500);
  }
  return json({ ok: true });
}

function parseSocietyHighlights(value: unknown): string[] {
  let raw: unknown[] = [];
  if (Array.isArray(value)) {
    raw = value;
  } else if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      raw = Array.isArray(parsed) ? parsed : [];
    } catch {
      raw = [];
    }
  }
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
}

function mapSocietyRow(row: SocietyRow): Society {
  return { ...row, highlights: parseSocietyHighlights(row.highlights) };
}

function societyWriteValues(row: SocietyRow): SocietyWriteValues {
  return {
    name: row.name,
    subtitle: row.subtitle,
    active_plots_label: row.active_plots_label,
    icon_name: row.icon_name,
    overview: row.overview,
    highlights: JSON.stringify(parseSocietyHighlights(row.highlights)),
    price_range: row.price_range,
    development_status: row.development_status,
    display_order: row.display_order,
    is_active: Number(row.is_active) === 1 ? 1 : 0,
  };
}

function parseIntegerValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

function parseActiveValue(value: unknown): 0 | 1 | null {
  if (value === 0 || value === 1 || value === true || value === false) return Number(value) as 0 | 1;
  const parsed = parseIntegerValue(value);
  return parsed === 0 || parsed === 1 ? parsed : null;
}

type SocietyValuesResult = { ok: true; values: SocietyWriteValues } | { ok: false; error: string };

function readSocietyValues(body: Record<string, unknown>, base?: SocietyWriteValues): SocietyValuesResult {
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);
  const fallback = (key: string, defaultValue: string) => {
    const value = base ? base[key as keyof SocietyWriteValues] : undefined;
    return typeof value === 'string' ? value : defaultValue;
  };
  const text = (key: string, defaultValue: string) =>
    has(key) ? stringField(body, key).trim() : fallback(key, defaultValue);

  const name = text('name', '');
  const subtitle = text('subtitle', '');
  const activePlotsLabel = text('active_plots_label', '');
  if (!name) return { ok: false, error: 'Society name is required.' };
  if (!subtitle) return { ok: false, error: 'Corridor is required.' };
  if (!activePlotsLabel) return { ok: false, error: 'Active plots label is required.' };

  let displayOrder = base?.display_order ?? 0;
  if (has('display_order')) {
    const parsed = parseIntegerValue(body.display_order);
    if (parsed === null) return { ok: false, error: 'Display order must be a whole number.' };
    displayOrder = parsed;
  }

  let isActive = base?.is_active ?? 1;
  if (has('is_active')) {
    const parsed = parseActiveValue(body.is_active);
    if (parsed === null) return { ok: false, error: 'is_active must be 1 or 0.' };
    isActive = parsed;
  }

  return {
    ok: true,
    values: {
      name,
      subtitle,
      active_plots_label: activePlotsLabel,
      icon_name: text('icon_name', 'building') || 'building',
      overview: text('overview', ''),
      highlights: has('highlights')
        ? JSON.stringify(parseSocietyHighlights(body.highlights))
        : fallback('highlights', '[]'),
      price_range: text('price_range', ''),
      development_status: text('development_status', 'Possession & Leasing Open') || 'Possession & Leasing Open',
      display_order: displayOrder,
      is_active: isActive,
    },
  };
}

function societyValues(values: SocietyWriteValues): (string | number)[] {
  return [
    values.name,
    values.subtitle,
    values.active_plots_label,
    values.icon_name,
    values.overview,
    values.highlights,
    values.price_range,
    values.development_status,
    values.display_order,
    values.is_active,
  ];
}

function parseStringArray(value: unknown): string[] {
  let raw: unknown[] = [];
  if (Array.isArray(value)) {
    raw = value;
  } else if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      raw = Array.isArray(parsed) ? parsed : [];
    } catch {
      raw = [];
    }
  }
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
}

function mapPropertyRow(row: PropertyRow): Property {
  return {
    ...row,
    features: parseStringArray(row.features),
    gallery_urls: parseStringArray(row.gallery_urls),
  };
}

function propertyValues(values: PropertyWriteValues): (string | number | null)[] {
  return [
    values.title,
    values.society_id,
    values.society_name,
    values.corridor,
    values.property_type,
    values.plot_size,
    values.price_display,
    values.price_pkr,
    values.demand_unit,
    values.status,
    values.is_verified,
    values.is_featured,
    values.location_details,
    values.description,
    values.features,
    values.image_url,
    values.cloudinary_public_id,
    values.gallery_urls,
  ];
}

function propertyWriteValues(row: PropertyRow): PropertyWriteValues {
  return {
    title: row.title,
    society_id: row.society_id,
    society_name: row.society_name,
    corridor: row.corridor,
    property_type: row.property_type,
    plot_size: row.plot_size,
    price_display: row.price_display,
    price_pkr: row.price_pkr,
    demand_unit: row.demand_unit,
    status: row.status as PropertyWriteValues['status'],
    is_verified: Number(row.is_verified) === 1 ? 1 : 0,
    is_featured: Number(row.is_featured) === 1 ? 1 : 0,
    location_details: row.location_details,
    description: row.description,
    features: JSON.stringify(parseStringArray(row.features)),
    image_url: row.image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    gallery_urls: JSON.stringify(parseStringArray(row.gallery_urls)),
  };
}

type PropertyValuesResult = { ok: true; values: PropertyWriteValues } | { ok: false; error: string };

function readPropertyValues(
  body: Record<string, unknown>,
  base?: PropertyWriteValues,
): PropertyValuesResult {
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);
  const text = (key: string, fallback: string) =>
    has(key) ? stringField(body, key).trim() : fallback;

  const title = text('title', base?.title ?? '');
  if (!title) return { ok: false, error: 'Title is required.' };

  const societyName = text('society_name', base?.society_name ?? '');
  if (!societyName) return { ok: false, error: 'Society name is required.' };

  const propertyType = text('property_type', base?.property_type ?? '');
  if (!PROPERTY_TYPES.includes(propertyType)) {
    return {
      ok: false,
      error: "Property type must be Residential Plot, Commercial Plot, Plot File, or Farmhouse.",
    };
  }

  const unitValue = text('demand_unit', base?.demand_unit ?? 'Cr');
  if (unitValue !== 'Lac' && unitValue !== 'Cr') {
    return { ok: false, error: "Demand unit must be 'Lac' or 'Cr'." };
  }
  const demandUnit: DemandUnit = unitValue;

  const statusValue = text('status', base?.status ?? 'Available');
  if (!PROPERTY_STATUSES.includes(statusValue)) {
    return { ok: false, error: "Status must be 'Available', 'Reserved', or 'Sold'." };
  }

  let priceAmount: number | string;
  if (has('price_amount')) {
    const candidate = body.price_amount;
    if (
      typeof candidate !== 'number' &&
      (typeof candidate !== 'string' || !candidate.trim())
    ) {
      return { ok: false, error: 'Demand amount is required.' };
    }
    priceAmount = candidate as number | string;
  } else if (base) {
    priceAmount = base.price_pkr / (demandUnit === 'Cr' ? 10_000_000 : 100_000);
  } else {
    return { ok: false, error: 'Demand amount is required.' };
  }

  const price = computePrice(priceAmount, demandUnit);
  if (!price) {
    return { ok: false, error: 'Demand amount must be a non-negative number.' };
  }

  let societyId: number | null = base?.society_id ?? null;
  if (has('society_id')) {
    const raw = body.society_id;
    if (raw === null || raw === '' || raw === undefined) {
      societyId = null;
    } else {
      const parsed = parseIntegerValue(raw);
      if (parsed === null || parsed <= 0) {
        return { ok: false, error: 'Society must be selected from the society list.' };
      }
      societyId = parsed;
    }
  }

  let isVerified = base?.is_verified ?? 0;
  if (has('is_verified')) {
    const parsed = parseActiveValue(body.is_verified);
    if (parsed === null) return { ok: false, error: 'is_verified must be 1 or 0.' };
    isVerified = parsed;
  }

  let isFeatured = base?.is_featured ?? 0;
  if (has('is_featured')) {
    const parsed = parseActiveValue(body.is_featured);
    if (parsed === null) return { ok: false, error: 'is_featured must be 1 or 0.' };
    isFeatured = parsed;
  }

  return {
    ok: true,
    values: {
      title,
      society_id: societyId,
      society_name: societyName,
      corridor: text('corridor', base?.corridor ?? ''),
      property_type: propertyType,
      plot_size: text('plot_size', base?.plot_size ?? ''),
      price_display: price.price_display,
      price_pkr: price.price_pkr,
      demand_unit: demandUnit,
      status: statusValue as PropertyWriteValues['status'],
      is_verified: isVerified,
      is_featured: isFeatured,
      location_details: text('location_details', base?.location_details ?? ''),
      description: text('description', base?.description ?? ''),
      features: has('features')
        ? JSON.stringify(parseStringArray(body.features))
        : base?.features ?? '[]',
      image_url: text('image_url', base?.image_url ?? ''),
      cloudinary_public_id: text('cloudinary_public_id', base?.cloudinary_public_id ?? ''),
      gallery_urls: has('gallery_urls')
        ? JSON.stringify(parseStringArray(body.gallery_urls))
        : base?.gallery_urls ?? '[]',
    },
  };
}

async function listPublicProperties(env: Env, url: URL) {
  if (!env.DB) {
    return json({ error: 'Database binding is not configured.' }, 500);
  }

  const conditions: string[] = [];
  const bindings: (string | number)[] = [];

  const type = url.searchParams.get('type')?.trim();
  if (type) {
    conditions.push('property_type = ?');
    bindings.push(type);
  }

  const status = url.searchParams.get('status')?.trim();
  if (status) {
    conditions.push('status = ?');
    bindings.push(status);
  }

  const maxPrice = url.searchParams.get('maxPricePkr')?.trim();
  const demand = url.searchParams.get('demand')?.trim();
  const priceCeiling = maxPrice || demand || '';
  if (priceCeiling) {
    const ceiling = maxPrice ? Number(maxPrice) : parseAmountToPkr(demand ?? '', 'Cr');
    if (ceiling === null || !Number.isFinite(ceiling) || ceiling < 0) {
      return json({ error: 'Price filter must be a non-negative amount.' }, 400);
    }
    conditions.push('price_pkr <= ?');
    bindings.push(ceiling);
  }

  const search = url.searchParams.get('search')?.trim();
  if (search) {
    conditions.push('(title LIKE ? OR society_name LIKE ? OR location_details LIKE ? OR description LIKE ?)');
    const needle = `%${search}%`;
    bindings.push(needle, needle, needle, needle);
  }

  const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  const society = url.searchParams.get('society')?.trim();

  try {
    const { results } = await env.DB.prepare(
      `${PROPERTY_SELECT}${where} ORDER BY is_featured DESC, id DESC`
    )
      .bind(...bindings)
      .all<PropertyRow>();
    const rows = society ? results.filter((row) => propertyMatchesSociety(row, society)) : results;
    return json(rows.map(mapPropertyRow));
  } catch {
    return json({ error: 'Unable to load properties. Apply the database migrations first.' }, 500);
  }
}

function isInquiryStatus(value: string): value is InquiryStatus {
  return INQUIRY_STATUSES.includes(value as InquiryStatus);
}

type OptionalIdResult = { ok: true; value: number | null } | { ok: false; error: string };

function readOptionalId(body: Record<string, unknown>, key: string, label: string): OptionalIdResult {
  if (!Object.prototype.hasOwnProperty.call(body, key)) return { ok: true, value: null };
  const raw = body[key];
  if (raw === null || raw === undefined || raw === '') return { ok: true, value: null };
  const parsed = parseIntegerValue(raw);
  if (parsed === null || parsed <= 0) {
    return { ok: false, error: `${label} must be a positive whole number.` };
  }
  return { ok: true, value: parsed };
}

async function getInquiryRow(db: D1Database, id: number): Promise<InquiryRow | null> {
  return db.prepare(`${INQUIRY_SELECT} WHERE id = ?`).bind(id).first<InquiryRow>();
}

async function createPublicInquiry(request: WorkerRequest, db: D1Database) {
  const body = await readJsonBody(request);
  if (!body) return json({ error: 'Invalid request body.' }, 400);

  const fullName = (stringField(body, 'full_name') || stringField(body, 'name')).trim();
  const email = normalizeEmail(stringField(body, 'email'));
  const phone = (
    stringField(body, 'phone') ||
    stringField(body, 'whatsapp') ||
    stringField(body, 'mobile')
  ).trim();
  const message = stringField(body, 'message').trim();

  if (!fullName) return json({ error: 'Your name is required.' }, 400);
  if (fullName.length > 120) return json({ error: 'Name is too long.' }, 400);
  if (!email && !phone) {
    return json({ error: 'Provide a phone number or email address so we can respond.' }, 400);
  }
  if (email && !isValidEmail(email)) return json({ error: 'Enter a valid email address.' }, 400);
  if (message.length > 4000) return json({ error: 'Message is too long.' }, 400);

  const propertyIdResult = readOptionalId(body, 'property_id', 'property_id');
  if (!propertyIdResult.ok) return json({ error: propertyIdResult.error }, 400);
  const societyIdResult = readOptionalId(body, 'society_id', 'society_id');
  if (!societyIdResult.ok) return json({ error: societyIdResult.error }, 400);

  const propertyId = propertyIdResult.value;
  let societyId = societyIdResult.value;
  let propertyTitle = stringField(body, 'property_title').trim();
  let societyName = stringField(body, 'society_name').trim();

  try {
    if (propertyId !== null) {
      const property = await db
        .prepare('SELECT id, title, society_id, society_name FROM PROPERTIES WHERE id = ?')
        .bind(propertyId)
        .first<{ id: number; title: string; society_id: number | null; society_name: string }>();
      if (!property) return json({ error: 'Property not found.' }, 400);
      if (!propertyTitle) propertyTitle = property.title;
      if (societyId === null && property.society_id !== null) societyId = property.society_id;
      if (!societyName) societyName = property.society_name;
    }

    if (societyId !== null) {
      const society = await db
        .prepare('SELECT id, name FROM SOCIETIES WHERE id = ?')
        .bind(societyId)
        .first<{ id: number; name: string }>();
      if (!society) return json({ error: 'Society not found.' }, 400);
      if (!societyName) societyName = society.name;
    }

    const source = stringField(body, 'source').trim().slice(0, 40) || 'website';
    const result = await db
      .prepare(
        `INSERT INTO INQUIRIES
           (full_name, email, phone, message, property_id, property_title, society_id, society_name, source, status, admin_notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', '', datetime('now'), datetime('now'))`,
      )
      .bind(fullName, email, phone, message, propertyId, propertyTitle, societyId, societyName, source)
      .run();
    const row = await getInquiryRow(db, Number(result.meta.last_row_id));
    if (!row) return json({ error: 'Unable to load the created inquiry.' }, 500);
    return json(row, 201);
  } catch {
    return json({ error: 'Unable to save the inquiry. Apply the database migrations first.' }, 500);
  }
}

async function listAdminInquiries(db: D1Database, url: URL) {
  const conditions: string[] = [];
  const bindings: string[] = [];

  const status = url.searchParams.get('status')?.trim();
  if (status && status !== 'All') {
    if (!isInquiryStatus(status)) return json({ error: 'Invalid inquiry status.' }, 400);
    conditions.push('status = ?');
    bindings.push(status);
  }

  const search = url.searchParams.get('search')?.trim();
  if (search) {
    const needle = `%${search}%`;
    conditions.push(
      '(full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR message LIKE ? OR property_title LIKE ? OR society_name LIKE ? OR admin_notes LIKE ?)',
    );
    bindings.push(needle, needle, needle, needle, needle, needle, needle);
  }

  const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  try {
    const { results } = await db
      .prepare(`${INQUIRY_SELECT}${where} ORDER BY id DESC`)
      .bind(...bindings)
      .all<InquiryRow>();
    return json(results);
  } catch {
    return json({ error: 'Unable to load inquiries. Apply the database migrations first.' }, 500);
  }
}

async function updateAdminInquiry(request: WorkerRequest, db: D1Database, id: number) {
  let existing: InquiryRow | null;
  try {
    existing = await getInquiryRow(db, id);
  } catch {
    return json({ error: 'Unable to load inquiry. Apply the database migrations first.' }, 500);
  }
  if (!existing) return json({ error: 'Inquiry not found.' }, 404);

  const body = await readJsonBody(request);
  if (!body) return json({ error: 'Invalid request body.' }, 400);

  const hasStatus = Object.prototype.hasOwnProperty.call(body, 'status');
  const hasNotes = Object.prototype.hasOwnProperty.call(body, 'admin_notes');
  if (!hasStatus && !hasNotes) return json({ error: 'No changes supplied.' }, 400);

  let nextStatus = existing.status;
  if (hasStatus) {
    const value = stringField(body, 'status').trim();
    if (!isInquiryStatus(value)) return json({ error: 'Invalid inquiry status.' }, 400);
    nextStatus = value;
  }

  let nextNotes = existing.admin_notes;
  if (hasNotes) {
    if (typeof body.admin_notes !== 'string') {
      return json({ error: 'admin_notes must be a string.' }, 400);
    }
    const notes = body.admin_notes.trim();
    if (notes.length > 4000) return json({ error: 'admin_notes is too long.' }, 400);
    nextNotes = notes;
  }

  try {
    await db
      .prepare("UPDATE INQUIRIES SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(nextStatus, nextNotes, id)
      .run();
    const row = await getInquiryRow(db, id);
    if (!row) return json({ error: 'Unable to load the updated inquiry.' }, 500);
    return json(row);
  } catch {
    return json({ error: 'Unable to update the inquiry.' }, 500);
  }
}

async function deleteAdminInquiry(db: D1Database, id: number) {
  try {
    const existing = await getInquiryRow(db, id);
    if (!existing) return json({ error: 'Inquiry not found.' }, 404);
    await db.prepare('DELETE FROM INQUIRIES WHERE id = ?').bind(id).run();
    return json({ ok: true });
  } catch {
    return json({ error: 'Unable to delete the inquiry.' }, 500);
  }
}

async function listPublicSocieties(env: Env) {
  if (!env.DB) {
    return json({ error: 'Database binding (DB) is not configured.' }, 500);
  }
  try {
    const { results } = await env.DB.prepare(
      `${SOCIETY_SELECT} WHERE is_active = 1 ORDER BY display_order ASC, id ASC`
    ).all<SocietyRow>();
    return json(results.map(mapSocietyRow));
  } catch {
    return json({ error: 'Unable to load societies. Apply the database migrations first.' }, 500);
  }
}

async function listAdminSocieties(db: D1Database) {
  try {
    const { results } = await db
      .prepare(`${SOCIETY_SELECT} ORDER BY display_order ASC, id ASC`)
      .all<SocietyRow>();
    return json(results.map(mapSocietyRow));
  } catch {
    return json({ error: 'Unable to load societies. Apply the database migrations first.' }, 500);
  }
}

async function createAdminSociety(request: WorkerRequest, db: D1Database) {
  const body = await readJsonBody(request);
  if (!body) {
    return json({ error: 'Invalid request body' }, 400);
  }
  const parsed = readSocietyValues(body);
  if (!parsed.ok) {
    return json({ error: parsed.error }, 400);
  }

  try {
    const result = await db
      .prepare(
        `INSERT INTO SOCIETIES (${SOCIETY_WRITE_COLUMNS}, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
      )
      .bind(...societyValues(parsed.values))
      .run();
    const row = await db
      .prepare(`${SOCIETY_SELECT} WHERE id = ?`)
      .bind(Number(result.meta.last_row_id))
      .first<SocietyRow>();
    if (!row) {
      return json({ error: 'Unable to load the created society.' }, 500);
    }
    return json(mapSocietyRow(row), 201);
  } catch (caught) {
    if (isDuplicateEmailError(caught)) {
      return json({ error: 'A society with this name already exists.' }, 409);
    }
    return json({ error: 'Unable to create society. Apply the database migrations first.' }, 500);
  }
}

async function getSocietyRow(db: D1Database, id: number): Promise<SocietyRow | null> {
  return db.prepare(`${SOCIETY_SELECT} WHERE id = ?`).bind(id).first<SocietyRow>();
}

async function updateAdminSociety(request: WorkerRequest, db: D1Database, id: number) {
  let existing: SocietyRow | null;
  try {
    existing = await getSocietyRow(db, id);
  } catch {
    return json({ error: 'Unable to load society. Apply the database migrations first.' }, 500);
  }
  if (!existing) {
    return json({ error: 'Society not found.' }, 404);
  }

  const body = await readJsonBody(request);
  if (!body) {
    return json({ error: 'Invalid request body' }, 400);
  }
  const parsed = readSocietyValues(body, societyWriteValues(existing));
  if (!parsed.ok) {
    return json({ error: parsed.error }, 400);
  }

  try {
    await db
      .prepare(
        `UPDATE SOCIETIES SET
           name = ?, subtitle = ?, active_plots_label = ?, icon_name = ?, overview = ?,
           highlights = ?, price_range = ?, development_status = ?, display_order = ?,
           is_active = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(...societyValues(parsed.values), id)
      .run();
    const row = await getSocietyRow(db, id);
    if (!row) {
      return json({ error: 'Unable to load the updated society.' }, 500);
    }
    return json(mapSocietyRow(row));
  } catch (caught) {
    if (isDuplicateEmailError(caught)) {
      return json({ error: 'A society with this name already exists.' }, 409);
    }
    return json({ error: 'Unable to update society.' }, 500);
  }
}

async function deleteAdminSociety(db: D1Database, id: number) {
  try {
    const existing = await getSocietyRow(db, id);
    if (!existing) {
      return json({ error: 'Society not found.' }, 404);
    }
    await db.prepare('DELETE FROM SOCIETIES WHERE id = ?').bind(id).run();
    return json({ ok: true });
  } catch {
    return json({ error: 'Unable to delete society.' }, 500);
  }
}

async function sha1Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', encoder.encode(value));
  return toHex(new Uint8Array(digest));
}

function cloudinarySignedConfig(env: Env) {
  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

/** Keeps Cloudinary's actionable diagnosis while retaining a stable fallback. */
export function cloudinaryErrorText(payload: unknown): string {
  const fallback = 'Cloudinary upload failed.';
  if (!payload || typeof payload !== 'object') return fallback;

  const record = payload as Record<string, unknown>;
  const error = record.error;
  if (typeof error === 'string' && error.trim()) return error.trim();
  if (error && typeof error === 'object') {
    const message = (error as Record<string, unknown>).message;
    if (typeof message === 'string' && message.trim()) return message.trim();
  }
  if (typeof record.message === 'string' && record.message.trim()) return record.message.trim();
  return fallback;
}

async function uploadToCloudinary(formData: FormData, env: Env) {
  const file = formData.get('file') ?? formData.get('image');
  if (!(file instanceof Blob)) {
    return json({ error: 'Image file is required.' }, 400);
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return json({ error: 'Only JPEG, PNG, WebP, and AVIF images are allowed.' }, 400);
  }
  if (file.size > MAX_PROPERTY_IMAGE_BYTES) {
    return json({ error: 'Image must be 8 MB or smaller.' }, 400);
  }

  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) {
    return json({ error: CLOUDINARY_MISSING_CONFIG_ERROR }, 500);
  }

  const signed = cloudinarySignedConfig(env);
  const uploadForm = new FormData();
  const fileName = 'name' in file && typeof file.name === 'string' ? file.name : 'property-image';
  uploadForm.append('file', file, fileName);
  uploadForm.append('folder', CLOUDINARY_FOLDER);

  const requestedPublicId = stringField(Object.fromEntries(formData.entries()), 'public_id').trim();
  if (requestedPublicId) {
    uploadForm.append('public_id', requestedPublicId);
  }

  if (signed) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signedParams: Record<string, string> = {
      folder: CLOUDINARY_FOLDER,
      timestamp: String(timestamp),
    };
    if (requestedPublicId) signedParams.public_id = requestedPublicId;
    const signatureBase =
      Object.keys(signedParams)
        .sort()
        .map((key) => `${key}=${signedParams[key]}`)
        .join('&') + signed.apiSecret;

    uploadForm.append('api_key', signed.apiKey);
    uploadForm.append('timestamp', String(timestamp));
    uploadForm.append('signature', await sha1Hex(signatureBase));
  } else {
    const preset = env.CLOUDINARY_UPLOAD_PRESET?.trim();
    if (!preset) {
      return json({ error: CLOUDINARY_MISSING_CONFIG_ERROR }, 500);
    }
    uploadForm.append('upload_preset', preset);
  }

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: 'POST', body: uploadForm },
    );
    const payload: unknown = await response.json();
    if (!response.ok || !payload || typeof payload !== 'object') {
      return json({ error: cloudinaryErrorText(payload) }, 502);
    }
    const result = payload as Record<string, unknown>;
    return json({
      secure_url: typeof result.secure_url === 'string' ? result.secure_url : '',
      public_id: typeof result.public_id === 'string' ? result.public_id : '',
      width: Number(result.width ?? 0),
      height: Number(result.height ?? 0),
      format: typeof result.format === 'string' ? result.format : '',
    });
  } catch (caught) {
    return json({ error: cloudinaryErrorText(caught) }, 502);
  }
}

async function destroyCloudinaryAsset(publicId: string, env: Env): Promise<void> {
  const signed = cloudinarySignedConfig(env);
  if (!signed || !publicId) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await sha1Hex(
    `public_id=${publicId}&timestamp=${timestamp}${signed.apiSecret}`,
  );
  const body = new FormData();
  body.append('public_id', publicId);
  body.append('timestamp', String(timestamp));
  body.append('api_key', signed.apiKey);
  body.append('signature', signature);

  try {
    await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/destroy`, {
      method: 'POST',
      body,
    });
  } catch {
    // Asset cleanup is best effort; the D1 row deletion must still succeed.
  }
}

type WorkerFormData = Awaited<ReturnType<WorkerRequest['formData']>>;

async function toDomFormData(source: WorkerFormData): Promise<FormData> {
  const converted = new FormData();
  for (const [key, value] of source.entries()) {
    if (typeof value === 'string') {
      converted.append(key, value);
      continue;
    }
    const file = value as unknown as Blob & { name?: string };
    const bytes = await file.arrayBuffer();
    converted.append(key, new Blob([bytes], { type: file.type }), file.name ?? 'property-image');
  }
  return converted;
}

async function uploadPropertyImage(request: WorkerRequest, env: Env) {
  let workerFormData: WorkerFormData;
  try {
    workerFormData = await request.formData();
  } catch {
    return json({ error: 'Invalid upload request.' }, 400);
  }
  return uploadToCloudinary(await toDomFormData(workerFormData), env);
}

async function listAdminProperties(db: D1Database) {
  try {
    const { results } = await db
      .prepare(`${PROPERTY_SELECT} ORDER BY is_featured DESC, id DESC`)
      .all<PropertyRow>();
    return json(results.map(mapPropertyRow));
  } catch {
    return json({ error: 'Unable to load properties. Apply the database migrations first.' }, 500);
  }
}

async function getPropertyRow(db: D1Database, id: number): Promise<PropertyRow | null> {
  return db.prepare(`${PROPERTY_SELECT} WHERE id = ?`).bind(id).first<PropertyRow>();
}

async function requireSocietyExists(db: D1Database, societyId: number | null) {
  if (societyId === null) return null;
  const society = await db.prepare('SELECT id FROM SOCIETIES WHERE id = ?').bind(societyId).first<{
    id: number;
  }>();
  return society ?? { error: 'Society not found.' };
}

async function createAdminProperty(request: WorkerRequest, db: D1Database) {
  const body = await readJsonBody(request);
  if (!body) return json({ error: 'Invalid request body' }, 400);

  const parsed = readPropertyValues(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  try {
    const societyCheck = await requireSocietyExists(db, parsed.values.society_id);
    if (societyCheck && 'error' in societyCheck) {
      return json({ error: societyCheck.error }, 400);
    }

    const result = await db
      .prepare(
        `INSERT INTO PROPERTIES (${PROPERTY_WRITE_COLUMNS}, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      )
      .bind(...propertyValues(parsed.values))
      .run();
    const row = await getPropertyRow(db, Number(result.meta.last_row_id));
    if (!row) return json({ error: 'Unable to load the created property.' }, 500);
    return json(mapPropertyRow(row), 201);
  } catch {
    return json({ error: 'Unable to create property. Apply the database migrations first.' }, 500);
  }
}

async function updateAdminProperty(request: WorkerRequest, db: D1Database, id: number) {
  let existing: PropertyRow | null;
  try {
    existing = await getPropertyRow(db, id);
  } catch {
    return json({ error: 'Unable to load property. Apply the database migrations first.' }, 500);
  }
  if (!existing) return json({ error: 'Property not found.' }, 404);

  const body = await readJsonBody(request);
  if (!body) return json({ error: 'Invalid request body' }, 400);

  const parsed = readPropertyValues(body, propertyWriteValues(existing));
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  try {
    if (Object.prototype.hasOwnProperty.call(body, 'society_id')) {
      const societyCheck = await requireSocietyExists(db, parsed.values.society_id);
      if (societyCheck && 'error' in societyCheck) {
        return json({ error: societyCheck.error }, 400);
      }
    }

    await db
      .prepare(
        `UPDATE PROPERTIES SET
           title = ?, society_id = ?, society_name = ?, corridor = ?, property_type = ?,
           plot_size = ?, price_display = ?, price_pkr = ?, demand_unit = ?, status = ?,
           is_verified = ?, is_featured = ?, location_details = ?, description = ?,
           features = ?, image_url = ?, cloudinary_public_id = ?, gallery_urls = ?,
           updated_at = datetime('now')
         WHERE id = ?`,
      )
      .bind(...propertyValues(parsed.values), id)
      .run();
    const row = await getPropertyRow(db, id);
    if (!row) return json({ error: 'Unable to load the updated property.' }, 500);
    return json(mapPropertyRow(row));
  } catch {
    return json({ error: 'Unable to update property.' }, 500);
  }
}

async function deleteAdminProperty(db: D1Database, id: number, env: Env) {
  try {
    const existing = await getPropertyRow(db, id);
    if (!existing) return json({ error: 'Property not found.' }, 404);

    if (existing.cloudinary_public_id) {
      await destroyCloudinaryAsset(existing.cloudinary_public_id, env);
    }

    await db.prepare('DELETE FROM PROPERTIES WHERE id = ?').bind(id).run();
    return json({ ok: true });
  } catch {
    return json({ error: 'Unable to delete property.' }, 500);
  }
}

async function handleAdmin(request: WorkerRequest, env: Env, pathname: string, url: URL) {
  const auth = await requireAdmin(request, env);
  if (auth instanceof Response) {
    return auth;
  }

  const { db, user } = auth;

  if (pathname === '/api/admin/societies') {
    if (request.method === 'GET') return listAdminSocieties(db);
    if (request.method === 'POST') return createAdminSociety(request, db);
    return methodNotAllowed();
  }

  const societyMatch = pathname.match(/^\/api\/admin\/societies\/(\d+)$/);
  if (societyMatch) {
    const societyId = Number(societyMatch[1]);
    if (!Number.isSafeInteger(societyId) || societyId <= 0) {
      return json({ error: 'Invalid society id.' }, 400);
    }
    if (request.method === 'PUT') return updateAdminSociety(request, db, societyId);
    if (request.method === 'DELETE') return deleteAdminSociety(db, societyId);
    return methodNotAllowed();
  }

  if (pathname === '/api/admin/properties') {
    if (request.method === 'GET') return listAdminProperties(db);
    if (request.method === 'POST') return createAdminProperty(request, db);
    return methodNotAllowed();
  }

  if (pathname === '/api/admin/properties/upload') {
    if (request.method === 'POST') return uploadPropertyImage(request, env);
    return methodNotAllowed();
  }

  const propertyMatch = pathname.match(/^\/api\/admin\/properties\/(\d+)$/);
  if (propertyMatch) {
    const propertyId = Number(propertyMatch[1]);
    if (!Number.isSafeInteger(propertyId) || propertyId <= 0) {
      return json({ error: 'Invalid property id.' }, 400);
    }
    if (request.method === 'PUT') return updateAdminProperty(request, db, propertyId);
    if (request.method === 'DELETE') return deleteAdminProperty(db, propertyId, env);
    return methodNotAllowed();
  }

  if (pathname === '/api/admin/inquiries') {
    if (request.method === 'GET') return listAdminInquiries(db, url);
    return methodNotAllowed();
  }

  const inquiryMatch = pathname.match(/^\/api\/admin\/inquiries\/(\d+)$/);
  if (inquiryMatch) {
    const inquiryId = Number(inquiryMatch[1]);
    if (!Number.isSafeInteger(inquiryId) || inquiryId <= 0) {
      return json({ error: 'Invalid inquiry id.' }, 400);
    }
    if (request.method === 'PATCH' || request.method === 'PUT') {
      return updateAdminInquiry(request, db, inquiryId);
    }
    if (request.method === 'DELETE') return deleteAdminInquiry(db, inquiryId);
    return methodNotAllowed();
  }

  if (pathname === '/api/admin/users') {
    return request.method === 'GET' ? listAdminUsers(db) : methodNotAllowed();
  }

  const userMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
  if (!userMatch) {
    return json({ error: 'Not found' }, 404);
  }

  const targetId = Number(userMatch[1]);
  if (!Number.isSafeInteger(targetId) || targetId <= 0) {
    return json({ error: 'Invalid user id.' }, 400);
  }

  if (request.method === 'PUT') {
    return updateAdminUser(request, db, targetId);
  }
  if (request.method === 'DELETE') {
    return deleteAdminUser(db, user, targetId);
  }
  return methodNotAllowed();
}

async function register(request: WorkerRequest, env: Env) {
  const secret = getSessionSecret(env);
  if (!secret) {
    return json({ error: 'Session secret is not configured.' }, 500);
  }
  if (!env.DB) {
    return json({ error: 'Database binding (DB) is not configured.' }, 500);
  }

  const body = await readJsonBody(request);
  if (!body) {
    return json({ error: 'Invalid request body. Send a JSON object with your details.' }, 400);
  }

  const fullName = stringField(body, 'full_name').trim();
  const email = normalizeEmail(stringField(body, 'email'));
  const password = stringField(body, 'password');

  if (!fullName || !isValidEmail(email) || password.length < 8) {
    return json({ error: 'Enter a name, a valid email, and a password of at least 8 characters.' }, 400);
  }

  const db = env.DB;

  // Make sure the base schema exists before querying it. Safe once migrations
  // have run; if it fails, report the real error instead of crashing.
  try {
    await db.prepare(USERS_TABLE_DDL).run();
  } catch (caught) {
    return json(
      {
        error: withDetail(
          'The USERS table could not be created or verified. Apply the database migrations first.',
          caught
        ),
      },
      500
    );
  }

  let userCount: number;
  try {
    const countRow = await db.prepare('SELECT COUNT(*) AS count FROM USERS').first<{ count: number }>();
    userCount = Number(countRow?.count ?? 0);
  } catch (caught) {
    return json(
      { error: withDetail('Unable to check accounts. Apply the database migrations first.', caught) },
      500
    );
  }
  if (!Number.isFinite(userCount)) {
    return json({ error: 'Unable to read the account count from the USERS table.' }, 500);
  }

  try {
    const existing = await db.prepare('SELECT id FROM USERS WHERE email = ?').bind(email).first<{ id: number }>();
    if (existing) {
      return json({ error: 'An account with this email already exists.' }, 409);
    }
  } catch (caught) {
    return json({ error: withDetail('Unable to check email availability.', caught) }, 500);
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  let passwordHash: string;
  try {
    passwordHash = await hashPassword(password, salt);
  } catch (caught) {
    return json({ error: withDetail('Unable to secure your password. Please try again.', caught) }, 500);
  }

  const now = new Date().toISOString();
  const role: UserRole = userCount === 0 ? 'admin' : 'user';

  let insertedId: number;
  try {
    const result = await db.prepare(
      'INSERT INTO USERS (full_name, email, password_hash, salt, role, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'
    )
      .bind(fullName, email, passwordHash, toHex(salt), role, now, now)
      .run();
    insertedId = Number(result.meta.last_row_id);
  } catch (caught) {
    if (isDuplicateEmailError(caught)) {
      return json({ error: 'An account with this email already exists.' }, 409);
    }
    return json({ error: withDetail('Unable to create the account.', caught) }, 500);
  }

  let user: AuthUser | null = null;
  try {
    user = await db.prepare('SELECT id, full_name, email, role FROM USERS WHERE id = ?')
      .bind(insertedId)
      .first<AuthUser>();
  } catch (caught) {
    return json({ error: withDetail('The account was created but could not be loaded.', caught) }, 500);
  }
  if (!user) {
    return json({ error: 'The account was created but could not be loaded.' }, 500);
  }

  let token: string;
  try {
    token = await createSessionToken(user, secret);
  } catch (caught) {
    return json(
      { error: withDetail('The account was created but the session could not be started.', caught) },
      500
    );
  }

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
  if (!user.password_hash || !user.salt) {
    return json({ error: 'This account uses Google sign-in. Please continue with Google.' }, 400);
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
  const auth = await authenticate(request, env);
  if (auth instanceof Response) {
    return auth;
  }
  const { id, full_name, email, role } = auth.user;
  return json({ user: { id, full_name, email, role } });
}

function forgotPasswordResponse() {
  return json({ ok: true, message: FORGOT_PASSWORD_MESSAGE });
}

async function forgotPassword(request: WorkerRequest, env: Env) {
  const body = await readJsonBody(request);
  const email = normalizeEmail(stringField(body ?? {}, 'email'));

  // Always return the same response so callers cannot probe registered emails.
  if (!env.DB || !isValidEmail(email)) {
    return forgotPasswordResponse();
  }

  const apiKey = env.RESEND_API_KEY?.trim();
  try {
    const user = await env.DB.prepare(
      'SELECT id, full_name, email, password_hash FROM USERS WHERE email = ? AND is_active = 1'
    )
      .bind(email)
      .first<{ id: number; full_name: string; email: string; password_hash: string }>();

    // Google-only accounts have no local password to reset.
    if (user && user.password_hash) {
      const rawToken = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
      const tokenHash = await sha256Hex(rawToken);
      await env.DB.prepare(
        `INSERT INTO PASSWORD_RESET_TOKENS (user_id, token_hash, expires_at) VALUES (?, ?, datetime('now', '+${PASSWORD_RESET_TTL_MINUTES} minutes'))`
      )
        .bind(user.id, tokenHash)
        .run();

      if (apiKey) {
        const resetUrl = `${new URL(request.url).origin}/reset-password?token=${encodeURIComponent(rawToken)}`;
        const from = env.FROM_EMAIL?.trim() || 'onboarding@resend.dev';
        const safeName = escapeHtml(user.full_name);
        const safeUrl = escapeHtml(resetUrl);

        try {
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              from,
              to: [user.email],
              subject: 'Reset your Yazdani Enterprises password',
              html: `<div style="background:#0B0B0B;padding:32px;font-family:Arial,sans-serif;color:#F5F1E8;">
                <p style="color:#D4AF37;font-size:12px;letter-spacing:2px;text-transform:uppercase;">YAZDANI ENTERPRISES</p>
                <h1 style="font-size:24px;margin:16px 0;">Reset your password</h1>
                <p style="color:#B9B0A0;font-size:14px;line-height:22px;">Hello ${safeName}, we received a request to reset your account password.</p>
                <p style="margin:24px 0;"><a href="${safeUrl}" style="background:#D4AF37;color:#2A2100;padding:12px 20px;text-decoration:none;font-weight:bold;">RESET PASSWORD</a></p>
                <p style="color:#B9B0A0;font-size:13px;line-height:20px;">This link expires in ${PASSWORD_RESET_TTL_MINUTES} minutes. If you did not request it, you can ignore this email.</p>
                <p style="color:#7E7668;font-size:11px;word-break:break-all;">${safeUrl}</p>
              </div>`,
              text: `Hello ${user.full_name},\n\nReset your Yazdani Enterprises password within ${PASSWORD_RESET_TTL_MINUTES} minutes:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.\n`,
            }),
          });
        } catch {
          // Delivery failures must not reveal whether the account exists.
        }
      }
    }
  } catch {
    // Return the generic response even if the database is unavailable.
  }

  return forgotPasswordResponse();
}

async function resetPassword(request: WorkerRequest, env: Env) {
  if (!env.DB) {
    return json({ error: 'Database binding is not configured' }, 503);
  }

  const body = await readJsonBody(request);
  if (!body) {
    return json({ error: 'Invalid request body' }, 400);
  }

  const token = stringField(body, 'token').trim();
  const password = stringField(body, 'password');
  const confirmPassword = stringField(body, 'confirmPassword');

  if (!token) {
    return json({ error: 'This password reset link is invalid.' }, 400);
  }
  if (password.length < 8) {
    return json({ error: 'Use a password of at least 8 characters.' }, 400);
  }
  if (password !== confirmPassword) {
    return json({ error: 'Passwords do not match.' }, 400);
  }

  const tokenHash = await sha256Hex(token);
  let record: { id: number; user_id: number } | null;
  try {
    record = await env.DB.prepare(
      'SELECT id, user_id FROM PASSWORD_RESET_TOKENS WHERE token_hash = ? AND used = 0 AND expires_at > datetime(\'now\')'
    )
      .bind(tokenHash)
      .first<{ id: number; user_id: number }>();
  } catch {
    return json({ error: 'Unable to verify the reset link.' }, 500);
  }
  if (!record) {
    return json({ error: 'This password reset link is invalid or has expired.' }, 400);
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(password, salt);
  try {
    await env.DB.batch([
      env.DB.prepare("UPDATE USERS SET password_hash = ?, salt = ?, updated_at = datetime('now') WHERE id = ?").bind(
        passwordHash,
        toHex(salt),
        record.user_id
      ),
      env.DB.prepare('UPDATE PASSWORD_RESET_TOKENS SET used = 1 WHERE id = ?').bind(record.id),
      env.DB.prepare('UPDATE PASSWORD_RESET_TOKENS SET used = 1 WHERE user_id = ? AND used = 0 AND id <> ?').bind(
        record.user_id,
        record.id
      ),
    ]);
  } catch {
    return json({ error: 'Unable to reset your password.' }, 500);
  }

  return json({ ok: true, message: 'Your password has been reset. You can now sign in.' });
}

function googleRedirectUri(request: WorkerRequest): string {
  return `${new URL(request.url).origin}/api/auth/google/callback`;
}

async function startGoogleAuth(request: WorkerRequest, env: Env) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId) {
    return json({ error: 'GOOGLE_CLIENT_ID is not configured' }, 500);
  }
  if (!clientSecret) {
    return json({ error: 'GOOGLE_CLIENT_SECRET is not configured' }, 500);
  }

  const state = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const authorizationUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorizationUrl.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${new URL(request.url).origin}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
  }).toString();

  // Response.redirect() produces the canonical 302 Location header, but its
  // headers are immutable, so copy them to attach the short-lived state cookie.
  const oauthRedirect = Response.redirect(authorizationUrl.toString(), 302);
  const headers = new Headers(oauthRedirect.headers);
  headers.append('Set-Cookie', oauthStateCookie(state));
  return new Response(null, { status: oauthRedirect.status, headers });
}

async function googleCallback(request: WorkerRequest, env: Env) {
  const secret = getSessionSecret(env);
  const config = getGoogleConfig(env);
  if (!secret || !config || !env.DB) {
    return oauthErrorRedirect('oauth_unavailable');
  }

  const url = new URL(request.url);
  if (url.searchParams.has('error')) {
    return oauthErrorRedirect('oauth_cancelled');
  }

  const code = url.searchParams.get('code') ?? '';
  const state = url.searchParams.get('state') ?? '';
  const storedState = readCookie(request, OAUTH_STATE_COOKIE);
  if (!code || !state || !storedState || !constantTimeEqual(state, storedState)) {
    return oauthErrorRedirect('oauth_failed');
  }

  let profile: GoogleProfile;
  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: googleRedirectUri(request),
        grant_type: 'authorization_code',
      }).toString(),
    });
    if (!tokenResponse.ok) {
      return oauthErrorRedirect('oauth_failed');
    }

    const tokens: unknown = await tokenResponse.json();
    const accessToken =
      tokens && typeof tokens === 'object' && 'access_token' in tokens && typeof tokens.access_token === 'string'
        ? tokens.access_token
        : '';
    if (!accessToken) {
      return oauthErrorRedirect('oauth_failed');
    }

    const profileResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!profileResponse.ok) {
      return oauthErrorRedirect('oauth_failed');
    }
    profile = (await profileResponse.json()) as GoogleProfile;
  } catch {
    return oauthErrorRedirect('oauth_failed');
  }

  const googleId = typeof profile.sub === 'string' ? profile.sub.trim() : '';
  const email = normalizeEmail(typeof profile.email === 'string' ? profile.email : '');
  const fullName =
    typeof profile.name === 'string' && profile.name.trim() ? profile.name.trim() : email.split('@')[0] || 'Google User';
  const avatarUrl = typeof profile.picture === 'string' ? profile.picture.trim() : '';

  if (!googleId || !isValidEmail(email)) {
    return oauthErrorRedirect('oauth_failed');
  }
  if (profile.email_verified !== true) {
    return oauthErrorRedirect('oauth_email_unverified');
  }

  const db = env.DB;
  let existing: GoogleLookupUser | null;
  try {
    existing = await db
      .prepare('SELECT id, full_name, email, role, is_active, google_id, avatar_url FROM USERS WHERE google_id = ?')
      .bind(googleId)
      .first<GoogleLookupUser>();
    if (!existing) {
      existing = await db
        .prepare('SELECT id, full_name, email, role, is_active, google_id, avatar_url FROM USERS WHERE email = ?')
        .bind(email)
        .first<GoogleLookupUser>();
    }
  } catch {
    return oauthErrorRedirect('oauth_failed');
  }

  if (existing && Number(existing.is_active) !== 1) {
    return oauthErrorRedirect('account_disabled');
  }

  let userId: number;
  try {
    if (existing) {
      userId = existing.id;
      await db
        .prepare("UPDATE USERS SET google_id = ?, avatar_url = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(existing.google_id || googleId, avatarUrl || existing.avatar_url || '', userId)
        .run();
    } else {
      const countRow = await db.prepare('SELECT COUNT(*) AS count FROM USERS').first<{ count: number }>();
      const role: UserRole = Number(countRow?.count ?? 0) === 0 ? 'admin' : 'user';
      const now = new Date().toISOString();
      const result = await db
        .prepare(
          'INSERT INTO USERS (full_name, email, password_hash, salt, role, is_active, google_id, avatar_url, created_at, updated_at) VALUES (?, ?, \'\', \'\', ?, 1, ?, ?, ?, ?)'
        )
        .bind(fullName, email, role, googleId, avatarUrl, now, now)
        .run();
      userId = Number(result.meta.last_row_id);
    }
  } catch {
    return oauthErrorRedirect('oauth_failed');
  }

  let user: AuthUser | null;
  try {
    user = await db.prepare('SELECT id, full_name, email, role FROM USERS WHERE id = ?').bind(userId).first<AuthUser>();
  } catch {
    return oauthErrorRedirect('oauth_failed');
  }
  if (!user) {
    return oauthErrorRedirect('oauth_failed');
  }

  const token = await createSessionToken(user, secret);
  const landing = user.role === 'admin' ? '/admin' : '/';
  return redirect(landing, [sessionCookie(token), clearedOAuthStateCookie()]);
}

async function handleAuth(request: WorkerRequest, env: Env, pathname: string) {
  if (pathname === '/api/auth/register') {
    return request.method === 'POST' ? register(request, env) : methodNotAllowed();
  }
  if (pathname === '/api/auth/login') {
    return request.method === 'POST' ? login(request, env) : methodNotAllowed();
  }
  if (pathname === '/api/auth/google' || pathname === '/api/auth/google/') {
    return request.method === 'GET' ? startGoogleAuth(request, env) : methodNotAllowed();
  }
  if (pathname === '/api/auth/google/callback' || pathname === '/api/auth/google/callback/') {
    return request.method === 'GET' ? googleCallback(request, env) : methodNotAllowed();
  }
  if (pathname === '/api/auth/forgot-password') {
    return request.method === 'POST' ? forgotPassword(request, env) : methodNotAllowed();
  }
  if (pathname === '/api/auth/reset-password') {
    return request.method === 'POST' ? resetPassword(request, env) : methodNotAllowed();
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

    try {
      // Google OAuth must be matched before any asset/SPA fallback. Trailing
      // slashes are normalized above, but keep the explicit variants as a guard.
      if (
        pathname === '/api/auth/google' ||
        pathname === '/api/auth/google/' ||
        pathname === '/api/auth/google/callback' ||
        pathname === '/api/auth/google/callback/'
      ) {
        return handleAuth(request, env, pathname);
      }

      if (pathname.startsWith('/api/auth/')) {
        return handleAuth(request, env, pathname);
      }

      if (pathname.startsWith('/api/admin/')) {
        return handleAdmin(request, env, pathname, url);
      }

      if (pathname === '/api/health') {
        if (request.method !== 'GET') {
          return methodNotAllowed();
        }
        return json({ ok: true, dbConnected: Boolean(env.DB) });
      }

      if (pathname === '/api/societies') {
        if (request.method !== 'GET') {
          return methodNotAllowed();
        }
        return listPublicSocieties(env);
      }

      if (pathname === '/api/properties') {
        if (request.method !== 'GET') {
          return methodNotAllowed();
        }
        return listPublicProperties(env, url);
      }

      if (pathname === '/api/inquiries') {
        if (request.method !== 'POST') {
          return methodNotAllowed();
        }
        if (!env.DB) {
          return json({ error: 'Database binding is not configured.' }, 500);
        }
        return createPublicInquiry(request, env.DB);
      }

      return json({ error: 'Not found' }, 404);
    } catch (caught) {
      // API callers must always receive JSON, never an HTML error page.
      return json({ error: withDetail('The server could not complete this request.', caught) }, 500);
    }
  },
};
