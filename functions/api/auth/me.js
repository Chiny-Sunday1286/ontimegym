/*
 * GET   /api/auth/me  -> 200 { ok, user } | 401
 * PATCH /api/auth/me  { display_name } -> 200 { ok, user }
 */
import { json, fail, readBody, getSession, publicUser } from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  const user = await getSession(request, env);
  if (!user) return fail('Not signed in.', 401);
  return json({ ok: true, user: publicUser(user) });
}

export async function onRequestPatch({ request, env }) {
  const user = await getSession(request, env);
  if (!user) return fail('Not signed in.', 401);

  const body = await readBody(request);
  if (!body) return fail('Invalid JSON body');

  const displayName = String(body.display_name || '').trim().slice(0, 60) || null;
  await env.DB.prepare('UPDATE users SET display_name = ?1 WHERE id = ?2').bind(displayName, user.id).run();

  return json({ ok: true, user: publicUser({ ...user, display_name: displayName }) });
}

export function onRequestOptions() {
  return new Response(null, { headers: { Allow: 'GET, PATCH, OPTIONS' } });
}
