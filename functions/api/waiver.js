import { verify } from '../../lib/guard.js';
import { dates } from '../../lib/validity.js';
import { ensureEmailSchema } from '../../lib/email-schema.js';
import { sendSigningEmails, marketingConsent } from '../../lib/email.js';
import agreement from '../../lib/agreement.js';
import { validName } from '../../lib/names.js';
export async function onRequestPost({ request, env }) {
  const reply = (body, status) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  if (
    request.headers.get('Origin') !== new URL(request.url).origin ||
    !request.headers.get('Content-Type')?.startsWith('application/json')
  )
    return reply({}, 403);
  if (!env.WAIVERS) return reply({}, 503);
  let d;
  try {
    const raw = await request.text();
    if (raw.length > 8192) return reply({}, 413);
    d = JSON.parse(raw);
  } catch {
    return reply({}, 400);
  }
  if (!d || d.version !== agreement.version) return reply({}, 409);
  if (
    !validName(d.signer) ||
    !['adult', 'guardian'].includes(d.role) ||
    (d.role === 'guardian' && !validName(d.child)) ||
    d.accept !== 'on' ||
    typeof d.email !== 'string'
  )
    return reply({}, 400);
  const email = d.email.trim().toLowerCase();
  if (
    email.length > 254 ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
    /[\x00-\x1f]/.test(email)
  )
    return reply({}, 400);
  const blocked = await verify(env, request, d, 'waiver');
  if (blocked) return reply({}, blocked);
  const clean = (x) => x.trim().replace(/\s+/gu, ' ');
  const participant = clean(d.role === 'adult' ? d.signer : d.child),
    signer = clean(d.signer);
  const match =
    'SELECT receipt FROM waivers WHERE email=? AND lower(trim(participant))=lower(?) ORDER BY signed_at DESC,receipt LIMIT 1';
  const key = [email, participant];
  const db = env.WAIVERS;
  try {
    await ensureEmailSchema(db);
  } catch {
    return reply({}, 503);
  }
  const signed = new Date().toISOString();
  for (let attempt = 0; attempt < 12; attempt++) {
    const digits = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
    const receipt = 'PV' + String(digits).padStart(4, '0');
    try {
      const terms = JSON.stringify(agreement);
      const [previousEmail, , updated, inserted] = await db.batch([
        db
          .prepare(
            'SELECT 1 AS seen FROM waivers WHERE email=? UNION ALL SELECT 1 FROM waiver_signings WHERE email=? LIMIT 1',
          )
          .bind(email, email),
        db
          .prepare(
            'INSERT INTO waiver_signings SELECT receipt,participant,signer,role,email,version,agreement,signed_at,confirmed_at FROM waivers WHERE receipt=(' +
              match +
              ')',
          )
          .bind(...key),
        db
          .prepare(
            'UPDATE waivers SET participant=?,signer=?,role=?,email=?,version=?,agreement=?,signed_at=?,confirmed_at=NULL WHERE receipt=(' +
              match +
              ') RETURNING receipt',
          )
          .bind(participant, signer, d.role, email, agreement.version, terms, signed, ...key),
        db
          .prepare(
            'INSERT INTO waivers(receipt,participant,signer,role,email,version,agreement,signed_at) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (' +
              match +
              ') ON CONFLICT(receipt) DO NOTHING RETURNING receipt',
          )
          .bind(
            receipt,
            participant,
            signer,
            d.role,
            email,
            agreement.version,
            terms,
            signed,
            ...key,
          ),
      ]);
      const existing = updated.results[0],
        record = existing || inserted.results[0];
      if (record) {
        const info = { receipt: record.receipt, renewed: !!existing, ...dates(signed) };
        let optIn = d.marketing === 'on';
        if (optIn)
          await db
            .prepare(
              'INSERT INTO marketing_requests(email,requested_at,consent) VALUES (?,?,?) ON CONFLICT(email) DO UPDATE SET requested_at=excluded.requested_at,consent=excluded.consent',
            )
            .bind(email, signed, marketingConsent)
            .run()
            .catch(() => {
              optIn = false;
            });
        const delivery = await sendSigningEmails(
          env,
          {
            ...info,
            signed_at: signed,
            version: agreement.version,
            participant,
            signer,
            role: d.role,
            email,
            agreement,
            firstVisit: !previousEmail.results.length,
          },
          optIn,
        );
        return reply({ ...info, ...delivery }, existing ? 200 : 201);
      }
    } catch {
      return reply({}, 503);
    }
  }
  return reply({}, 503);
}
