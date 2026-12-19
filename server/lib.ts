// Shared helpers for the Cloudflare Pages Functions in functions/.

export interface Env {
  DB: D1Database;
  /** Turnstile secret key (spam check on the contact form) */
  TURNSTILE_SECRET?: string;
  /** Optional email notification through Resend. All three must be set; otherwise messages are only saved. */
  RESEND_API_KEY?: string;
  /** Where notifications go (the site owner's inbox). Never shown on the site. */
  NOTIFY_TO?: string;
  /** Sender, e.g. "NorthSideQuests <hello@northsidequests.com>". Must be a domain verified in Resend. */
  MAIL_FROM?: string;
}

// Minimal D1 types so this compiles without extra packages.
export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  meta: { changes?: number; last_row_id?: number };
}
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<D1Result>;
}
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Ctx {
  request: Request;
  env: Env;
  waitUntil?: (p: Promise<unknown>) => void;
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });

export const fail = (message: string, status = 400) => json({ error: message }, status);

export const MAX_BODY = 20_000;

/**
 * Reads a small JSON body. The size cap is enforced while reading the stream, so it also holds for
 * requests that send no Content-Length header (for example chunked uploads).
 */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) throw new Error('Expected JSON');
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) throw new Error('Too large');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Expected a body');
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY) {
      await reader.cancel();
      throw new Error('Too large');
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.byteLength;
  }
  const body = JSON.parse(new TextDecoder().decode(bytes));
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Expected an object');
  return body as Record<string, unknown>;
}

/** Plain text only: trims, strips control characters and angle brackets, enforces a maximum length. */
export function text(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

/** A simple, strict email check (one line, one @, a dot in the domain). */
export const emailOk = (value: string) => value.length <= 200 && /^[^\s@<>",;:]+@[^\s@<>",;:]+\.[^\s@<>",;:]+$/.test(value);

const isLocal = (host: string) => host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
const hostAllowed = (host: string) =>
  host === 'northsidequests.com' || host === 'www.northsidequests.com' || host === 'northsidequests.pages.dev' || host.endsWith('.northsidequests.pages.dev');

/**
 * Checks a Turnstile token with Cloudflare.
 * - Fails closed when the secret is missing.
 * - Cloudflare's always-pass TEST secret (starts with "1x0000") is refused everywhere except localhost,
 *   so it can never switch the spam check off on the live site by accident.
 * - Outside localhost, the hostname Cloudflare reports must be one of this site's own addresses.
 */
export async function turnstileOk(token: unknown, request: Request, env: Env): Promise<boolean> {
  const secret = env.TURNSTILE_SECRET;
  if (!secret || typeof token !== 'string' || !token) return false;
  const local = isLocal(new URL(request.url).hostname);
  if (secret.startsWith('1x0000') && !local) return false;
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) form.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const out = (await res.json()) as { success?: boolean; hostname?: string };
    if (out.success !== true) return false;
    if (!local && !(out.hostname && hostAllowed(out.hostname))) return false;
    return true;
  } catch {
    return false;
  }
}
