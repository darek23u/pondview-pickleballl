import { CONTACT_EMAIL, reasons } from '../../lib/site.js';
import { verify } from '../../lib/guard.js';
import { brevo, sender } from '../../lib/email.js';

export async function onRequestPost({ request, env }) {
  const reply = (status) => Response.json({}, { status, headers: { 'Cache-Control': 'no-store' } });
  if (
    request.headers.get('Origin') !== new URL(request.url).origin ||
    !request.headers.get('Content-Type')?.startsWith('application/json')
  )
    return reply(403);
  let data;
  try {
    const raw = await request.text();
    if (raw.length > 32000) return reply(413);
    data = JSON.parse(raw);
  } catch {
    return reply(400);
  }
  const { name, email, reason, message } = data ?? {};
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 120 ||
    /[\r\n]/.test(name) ||
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
    !reasons.includes(reason) ||
    typeof message !== 'string' ||
    !message.trim() ||
    message.length > 5000
  )
    return reply(400);
  const blocked = await verify(env, request, data, 'contact');
  if (blocked) return reply(blocked);
  if (!env.BREVO_API_KEY) return reply(503);
  try {
    const sent = await brevo(env, 'smtp/email', {
      sender,
      to: [{ email: CONTACT_EMAIL }],
      replyTo: { email },
      subject: 'Pondview website inquiry: ' + reason,
      textContent: [name, email, reason, '', message].join('\n'),
    });
    return reply(sent ? 200 : 502);
  } catch {
    return reply(502);
  }
}
