/* POST /api/auth/logout -> 200 { ok } ; revokes the session server-side */
import { json, getSession, clearSessionCookie } from '../../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  const session = await getSession(request, env);
  if (session) {
    await env.DB.prepare('DELETE FROM sessions WHERE id = ?1').bind(session.sid).run();
  }
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() });
}

export function onRequestOptions() {
  return new Response(null, { headers: { Allow: 'POST, OPTIONS' } });
}
