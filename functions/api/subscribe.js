/* POST /api/subscribe  { name?, email }  ->  { ok } | 4xx error
   Stores one row per email in D1 (upserts so re-signups refresh the name). */
export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); }
  catch { return err(400, 'Invalid JSON body'); }

  // honeypot: bots fill hidden fields, humans never see them
  if (body.company) return json({ ok: true }, 201);

  const email = String(body.email || '').trim().toLowerCase();
  const name  = String(body.name  || '').trim().slice(0, 80);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return err(400, 'Invalid email');
  if (email.length > 254) return err(400, 'Invalid email');

  // naive per-IP rate limit: max 10 signups/min
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rl = await env.ontimegym_leads
    .prepare("SELECT COUNT(*) AS c FROM (SELECT 1 FROM leads WHERE ip = ?1 AND created_at > datetime('now','-1 minute'))")
    .bind(ip).first();
  if (rl && rl.c >= 10) return err(429, 'Too many signups — try again shortly');

  await env.ontimegym_leads
    .prepare(`INSERT INTO leads (email, name, ip) VALUES (?1, ?2, ?3)
              ON CONFLICT(email) DO UPDATE SET name = COALESCE(NULLIF(excluded.name,''), leads.name)`)
    .bind(email, name, ip).run();

  return json({ ok: true }, 201);
}

export function onRequestOptions() {
  return new Response(null, { headers: {
    'Allow': 'POST, OPTIONS',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }});
}

const json = (o, s) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const err  = (s, m) => json({ ok: false, error: m }, s);
