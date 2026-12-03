/*
 * shared auth helpers for OnTime Gym Pages Functions
 *
 * Session cookies are signed JWTs; signing/verification is done by `jose`
 * (MIT License) — https://github.com/panva/jose
 *
 * Passwords are hashed with PBKDF2-SHA256 via WebCrypto (no dependency).
 * The iteration count is stored inside the hash string so it can be raised
 * later without invalidating existing accounts.
 */

import { SignJWT, jwtVerify } from 'jose';

export const COOKIE = 'otg_session';
export const SESSION_DAYS = 7;
const ITERATIONS = 100_000;

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  });

export const fail = (message, status = 400) => json({ ok: false, error: message }, status);

/* ---------- hashing ---------- */

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const importPw = (pw) =>
  crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    await importPw(password),
    256
  );
  return `pbkdf2$sha256$${ITERATIONS}$${b64(salt)}$${b64(bits)}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [scheme, digest, iters, saltB64, hashB64] = String(stored).split('$');
    if (scheme !== 'pbkdf2' || digest !== 'sha256') return false;
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations: Number(iters) },
      await importPw(password),
      256
    );
    const a = new Uint8Array(bits);
    const b = unb64(hashB64);
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
  } catch {
    return false;
  }
}

/* ---------- sessions ---------- */

const secret = (env) => {
  const s = env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error('AUTH_SECRET is missing or too short (need 32+ chars)');
  return new TextEncoder().encode(s);
};

export async function createSession(env, userId) {
  const sid = crypto.randomUUID();
  const now = new Date();
  const exp = new Date(now.getTime() + SESSION_DAYS * 86_400_000);

  await env.DB.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)')
    .bind(sid, userId, now.toISOString(), exp.toISOString())
    .run();

  const token = await new SignJWT({ sid })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(exp.getTime() / 1000))
    .sign(secret(env));

  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86_400}`;
}

export const clearSessionCookie = () =>
  `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;

/**
 * Resolves the requesting member from the session cookie.
 * Returns { id, email, display_name, tier, created_at, last_login, sid } or null.
 */
export async function getSession(request, env) {
  const raw = request.headers.get('cookie') || '';
  const match = raw.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!match) return null;

  let payload;
  try {
    ({ payload } = await jwtVerify(match[1], secret(env), { algorithms: ['HS256'] }));
  } catch {
    return null;
  }

  return (
    (await env.DB.prepare(
      `SELECT s.id AS sid, u.id, u.email, u.display_name, u.tier, u.created_at, u.last_login
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id = ?1 AND s.expires_at > ?2`
    )
      .bind(payload.sid, new Date().toISOString())
      .first()) || null
  );
}

/* ---------- input ---------- */

export const emailOk = (email) =>
  typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

export async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/* ---------- throttle ---------- */

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown';
}

/** true when the caller is still under `limit` events of `kind` in `minutes`. */
export async function withinLimit(env, request, kind, limit, minutes) {
  const ip = clientIp(request);
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  const row = await env.DB.prepare('SELECT COUNT(*) AS c FROM auth_events WHERE ip = ?1 AND kind = ?2 AND at > ?3')
    .bind(ip, kind, since)
    .first();
  return !row || row.c < limit;
}

export async function recordEvent(env, request, kind) {
  await env.DB.prepare('INSERT INTO auth_events (ip, kind, at) VALUES (?1, ?2, ?3)')
    .bind(clientIp(request), kind, new Date().toISOString())
    .run();
}

export const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  display_name: u.display_name,
  tier: u.tier,
  created_at: u.created_at,
  last_login: u.last_login,
});
