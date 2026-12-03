/* POST /api/auth/signup  { email, password, display_name? } -> 201 { ok, user } + session cookie */
import {
  json,
  fail,
  readBody,
  emailOk,
  hashPassword,
  createSession,
  publicUser,
  withinLimit,
  recordEvent,
} from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  if (!body) return fail('Invalid JSON body');

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const displayName = String(body.display_name || '').trim().slice(0, 60) || null;

  if (!emailOk(email)) return fail('Enter a valid email address.');
  if (password.length < 8) return fail('Password must be at least 8 characters.');
  if (password.length > 200) return fail('Password is too long.');

  if (!(await withinLimit(env, request, 'signup', 5, 60))) {
    return fail('Too many sign-ups from this network — try again in a bit.', 429);
  }
  await recordEvent(env, request, 'signup');

  const exists = await env.DB.prepare('SELECT id FROM users WHERE email = ?1').bind(email).first();
  if (exists) return fail('An account with that email already exists. Sign in instead.', 409);

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO users (id, email, password_hash, display_name, tier, created_at, last_login)
     VALUES (?1, ?2, ?3, ?4, 'trial', ?5, ?5)`
  )
    .bind(id, email, await hashPassword(password), displayName, now)
    .run();

  const cookie = await createSession(env, id);

  return json(
    { ok: true, user: publicUser({ id, email, display_name: displayName, tier: 'trial', created_at: now, last_login: now }) },
    201,
    { 'set-cookie': cookie }
  );
}

export function onRequestOptions() {
  return new Response(null, { headers: { Allow: 'POST, OPTIONS' } });
}
