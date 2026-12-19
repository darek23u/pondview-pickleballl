import { copyrightYear } from '../../lib/copyright.js';
import { waiverPdf } from '../../lib/waiver-pdf.js';
import { allow } from '../../lib/guard.js';
import { dates, expirySQL } from '../../lib/validity.js';
import { ensureEmailSchema } from '../../lib/email-schema.js';
import agreement from '../../lib/agreement.js';
import { marketingView, subscribersButton } from '../../lib/marketing-desk.js';
// An authenticated form; player details never appear in URLs or shared caches.
export async function onRequest({ request, env }) {
  // Keep Cloudflare from replacing staff-only emails with links that require a script.
  const headers = {
    'Cache-Control': 'no-store, no-transform',
    'Referrer-Policy': 'same-origin',
    'Content-Type': 'text/html;charset=utf-8',
    'Content-Security-Policy':
      "default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'",
  };
  const respond = (s, status = 200) =>
    new Response(
      s +
        (s.startsWith('<!doctype html>')
          ? '</main><footer><strong><em>© ' +
            copyrightYear() +
            ' Pondview Pickleball - All rights reserved.</em></strong></footer>'
          : ''),
      { headers, status },
    );
  if (!env.WAIVERS || !env.CHECKIN_PASSWORD) return respond('Staff access is not configured.', 503);
  const credentials = request.headers.get('Authorization');
  if (credentials) {
    try {
      const failed = credentials !== 'Basic ' + btoa('staff:' + env.CHECKIN_PASSWORD);
      if (!(await allow(env, request, 'desk', 10, 300, failed))) {
        headers['Retry-After'] = '300';
        return respond('Too many failed sign-ins. Try again in five minutes.', 429);
      }
    } catch {
      return respond('Staff sign-in is temporarily unavailable.', 503);
    }
  }
  if (credentials !== 'Basic ' + btoa('staff:' + env.CHECKIN_PASSWORD)) {
    headers['WWW-Authenticate'] = 'Basic realm="Pondview staff"';
    return respond('Staff sign-in required.', 401);
  }
  try {
    await ensureEmailSchema(env.WAIVERS);
  } catch {
    return respond('Waiver database upgrade unavailable. Please contact support.', 503);
  }
  const esc = (x) =>
    String(x).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const code = (r) => '<code>' + esc(/^pondviewpb[0-9]{6}$/.test(r) ? r.slice(-6) : r) + '</code>';
  const identity = (r) =>
    '<input type="hidden" name="id" value="' +
    esc(r.receipt) +
    '"><input type="hidden" name="stamp" value="' +
    esc(r.signed_at) +
    '">';
  const pdfButton = (r) =>
    '<form method="post" target="_blank" rel="noopener">' +
    identity(r) +
    '<button class="pdf-view" name="action" value="pdf">View PDF</button></form>';
  const actions = (r) => '<div class="record-actions">' + pdfButton(r) + removeButton(r) + '</div>';
  const removeButton = (r) =>
    '<form method="post">' +
    identity(r) +
    '<button class="remove" name="action" value="review">Delete</button></form>';
  const listButton = (offset = 0) =>
    '<form method="post"><input type="hidden" name="list" value="current"><input type="hidden" name="offset" value="' +
    offset +
    '"><button class="secondary">' +
    (offset ? 'Next 50' : 'Show all current waivers') +
    '</button></form>';
  const base =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/staff-waivers.css?v=marketing1"><title>Waiver desk | Pondview</title><header><small>PONDVIEW PICKLEBALL · STAFF</small><h1>Waiver desk</h1></header><main><section><form method="post"><label for="q">Search waivers</label><div class="search"><input id="q" type="search" name="q" maxlength="254" placeholder="Name, code or email" required><button>Search</button></div></form><div class="desk-links">' +
    listButton() +
    subscribersButton() +
    '</div></section>';
  if (request.method === 'GET') return respond(base);
  if (
    request.method !== 'POST' ||
    !(
      request.headers.get('Origin') === new URL(request.url).origin ||
      (['null', null].includes(request.headers.get('Origin')) &&
        request.headers.get('Sec-Fetch-Site') === 'same-origin')
    )
  )
    return respond('Forbidden', 403);
  const f = await request.formData(),
    q = String(f.get('q') || '')
      .trim()
      .toLowerCase();
  if (['marketing', 'brevo'].includes(f.get('list'))) {
    const offset = Number(f.get('offset') || 0);
    if (!Number.isSafeInteger(offset) || offset < 0) return respond('Invalid page', 400);
    try {
      return respond(base + (await marketingView(env, f.get('list'), offset)));
    } catch {
      return respond(
        base + '<p role="status">Subscriber requests are temporarily unavailable.</p>',
        503,
      );
    }
  }
  const action = f.get('action');
  if (action === 'pdf') {
    const id = String(f.get('id') || ''),
      stamp = String(f.get('stamp') || '');
    if (!/^(?:PV[0-9]{4}|pondviewpb[0-9]{6})$/.test(id) || !stamp || stamp.length > 40)
      return respond('Invalid waiver', 400);
    const fields = 'receipt,participant,signer,role,email,version,agreement,signed_at';
    try {
      const r = await env.WAIVERS.prepare(
        'SELECT ' +
          fields +
          ' FROM waivers WHERE receipt=? AND signed_at=? UNION ALL SELECT ' +
          fields +
          ' FROM waiver_signings WHERE receipt=? AND signed_at=? LIMIT 1',
      )
        .bind(id, stamp, id, stamp)
        .first();
      if (!r)
        return respond('This signed waiver is no longer available. Refresh the Waiver Desk.', 404);
      return new Response(waiverPdf(r), {
        headers: {
          ...headers,
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'inline; filename="Pondview-waiver-' + id + '.pdf"',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch {
      return respond('The waiver PDF is temporarily unavailable.', 503);
    }
  }
  if (action === 'review' || action === 'delete') {
    const id = String(f.get('id') || ''),
      stamp = String(f.get('stamp') || '');
    const r = await env.WAIVERS.prepare(
      'SELECT receipt,signed_at,participant,signer FROM waivers WHERE receipt=? AND signed_at=?',
    )
      .bind(id, stamp)
      .first();
    if (!r) return respond(base + '<p>This waiver is no longer available.</p>', 404);
    if (action === 'review')
      return respond(
        base +
          '<section><h2>Delete this waiver?</h2><p><strong>' +
          esc(r.participant) +
          '</strong> · Code ' +
          code(id) +
          '</p><p>Signed by ' +
          esc(r.signer) +
          ' on ' +
          dates(stamp).signedDate +
          '. Deleting removes this signed agreement from the waiver desk. You cannot undo this here.</p><form method="post">' +
          identity(r) +
          '<button class="remove" name="action" value="delete">Permanently delete this waiver</button> <a href="/api/checkin">Cancel</a></form></section>',
      );
    const result = await env.WAIVERS.prepare('DELETE FROM waivers WHERE receipt=? AND signed_at=?')
      .bind(id, stamp)
      .run();
    return respond(
      base +
        (result.meta.changes === 1
          ? '<p role="status">Waiver deleted.</p>'
          : '<p>This waiver is no longer available.</p>'),
    );
  }
  if (f.get('list') === 'current') {
    const offset = Number(f.get('offset') || 0);
    if (!Number.isSafeInteger(offset) || offset < 0) return respond('Invalid page', 400);
    const { results } = await env.WAIVERS.prepare(
      `SELECT participant,email,signed_at,receipt FROM waivers WHERE version IN (?,?,?,?,?) AND ${expirySQL} >= date('now','+8 hours') ORDER BY signed_at DESC,receipt LIMIT 51 OFFSET ?`,
    )
      .bind(
        agreement.version,
        'PV-2026-12-11-3',
        'PV-2026-12-11-2',
        'PV-2026-12-11-1',
        'PV-2026-12-10-1',
        offset,
      )
      .all();
    const rows = results
      .slice(0, 50)
      .map(
        (r) =>
          '<tr><td>' +
          esc(r.participant) +
          '</td><td>' +
          esc(r.email || 'Email needed') +
          '</td><td>' +
          dates(r.signed_at).signedDate +
          '</td><td>' +
          dates(r.signed_at).expiresOn +
          '</td><td>' +
          code(r.receipt) +
          '</td><td>' +
          actions(r) +
          '</td></tr>',
      )
      .join('');
    return respond(
      base +
        '<h2>Current waivers</h2>' +
        (rows
          ? '<div class="scroll"><table><tr><th>Player</th><th>Email</th><th>Signed</th><th>Valid through (PH)</th><th>Code</th><th>Action</th></tr>' +
            rows +
            '</table></div>'
          : '<p>No current waivers on this page.</p>') +
        (results.length > 50 ? listButton(offset + 50) : ''),
    );
  }
  if (!q || q.length > 254) return respond('Invalid search', 400);
  const receipt = /^(pv)?[0-9]{4}$/.test(q)
    ? 'PV' + q.slice(-4)
    : /^[0-9]{6}$/.test(q)
      ? 'pondviewpb' + q
      : q;
  if (f.get('confirm') === 'yes')
    await env.WAIVERS.prepare(
      'UPDATE waivers SET confirmed_at=COALESCE(confirmed_at,CURRENT_TIMESTAMP) WHERE receipt=? AND ' +
        expirySQL +
        " >= date('now','+8 hours') AND version IN (?,?,?,?,?)",
    )
      .bind(
        receipt,
        agreement.version,
        'PV-2026-12-11-3',
        'PV-2026-12-11-2',
        'PV-2026-12-11-1',
        'PV-2026-12-10-1',
      )
      .run();
  const { results } = await env.WAIVERS.prepare(
    'SELECT participant,signer,email,version,signed_at,confirmed_at,receipt FROM waivers WHERE email=? OR receipt=? OR instr(lower(participant),?)>0 OR instr(lower(signer),?)>0 ORDER BY signed_at DESC LIMIT 50',
  )
    .bind(q, receipt, q, q)
    .all();
  return respond(
    base +
      results
        .map(
          (r) =>
            '<article><h3>' +
            esc(r.participant) +
            '</h3><p>' +
            esc(r.email || 'Legacy record · email needed on next signing') +
            '</p>Code: ' +
            code(r.receipt) +
            '<p>Signed by ' +
            esc(r.signer) +
            ' · ' +
            dates(r.signed_at).signedDate +
            ' · Valid through ' +
            dates(r.signed_at).expiresOn +
            ' · ' +
            (dates(r.signed_at).expiresOn < dates(new Date().toISOString()).signedDate ||
            ![
              agreement.version,
              'PV-2026-12-11-3',
              'PV-2026-12-11-2',
              'PV-2026-12-11-1',
              'PV-2026-12-10-1',
            ].includes(r.version)
              ? 'Renewal required'
              : r.confirmed_at
                ? 'Confirmed'
                : receipt === r.receipt
                  ? '<form method="post"><input type="hidden" name="q" value="' +
                    esc(q) +
                    '"><button name="confirm" value="yes">I checked the signer’s identity and code in person</button></form>'
                  : 'Ask for the signer’s code to confirm in person.') +
            '</p>' +
            actions(r) +
            '</article>',
        )
        .join('') +
      (results.length ? '' : '<p>No waiver found.</p>'),
  );
}
