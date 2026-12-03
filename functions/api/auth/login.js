/* POST /api/auth/login  { email, password } -> 200 { ok, user } + session cookie */
import {
  json,
  fail,
  readBody,
  verifyPassword,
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

  if (!(await withinLimit(env, request, 'login', 20, 10))) {
    return fail('Too many attempts — wait a few minutes and try again.', 429);
  }
  await recordEvent(env, request, 'login');

  const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?1').bind(email).first();
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return fail('Email or password is incorrect.', 401);
  }

  const now = new Date().toISOString();
  await env.DB.prepare('UPDATE users SET last_login = ?1 WHERE id = ?2').bind(now, user.id).run();

  const cookie = await createSession(env, user.id);

  return json({ ok: true, user: publicUser({ ...user, last_login: now }) }, 200, { 'set-cookie': cookie });
}

export function onRequestOptions() {
  return new Response(null, { headers: { Allow: 'POST, OPTIONS' } });
}
