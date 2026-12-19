// Short-lived counters, shared across Pages instances. Never store raw IPs.
export async function allow(env, request, action, limit, seconds, increment = true) {
  const db = env.WAIVERS;
  const now = Math.floor(Date.now() / 1000);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const input = [env.TURNSTILE_SECRET_KEY, action, ip, Math.floor(now / seconds)].join(':');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  const id = btoa(String.fromCharCode(...new Uint8Array(hash)));
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS abuse_limits (id TEXT PRIMARY KEY, attempts INTEGER, expires INTEGER)',
    )
    .run();
  if (!increment) {
    const { results } = await db
      .prepare('SELECT attempts FROM abuse_limits WHERE id=?')
      .bind(id)
      .all();
    return (results[0]?.attempts ?? 0) < limit;
  }
  await db.prepare('DELETE FROM abuse_limits WHERE expires <= ?').bind(now).run();
  const result = await db
    .prepare(
      `INSERT INTO abuse_limits VALUES (?,1,?)
    ON CONFLICT(id) DO UPDATE SET attempts=attempts+1 WHERE attempts < ?`,
    )
    .bind(id, now + seconds, limit)
    .run();
  return result.meta.changes === 1;
}

export async function verify(env, request, data, action) {
  const token = data['cf-turnstile-response'];
  if (data._honey || typeof token !== 'string' || !token || token.length > 2048) return 403;
  if (!env.TURNSTILE_SECRET_KEY || !env.WAIVERS) return 503;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return 503;
    const result = await response.json();
    if (
      !result.success ||
      result.action !== action ||
      result.hostname !== new URL(request.url).hostname
    )
      return 403;
    const permitted =
      action === 'waiver'
        ? await allow(env, request, action, 60, 600)
        : await allow(env, request, action, 5, 600);
    return permitted ? 0 : 429;
  } catch {
    return 503;
  }
}
