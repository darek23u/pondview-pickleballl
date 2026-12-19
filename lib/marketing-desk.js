import { marketingList } from './mailing.js';
// Staff-only mailing-list views. The local table records requests, not confirmed consent.
import { dates } from './validity.js';
const escape = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const pageSize = 50;
const button = (view, label, offset = 0) =>
  '<form method="post"><input type="hidden" name="list" value="' +
  view +
  '"><input type="hidden" name="offset" value="' +
  offset +
  '"><button class="secondary">' +
  label +
  '</button></form>';
export const subscribersButton = () => button('marketing', 'Promotion / news subscribers');
const navigation = (view) => {
  const actions =
    view === 'brevo'
      ? button('marketing', 'View recorded requests') + button('brevo', 'Refresh mailing list')
      : button('brevo', 'View live mailing list') + button('marketing', 'Refresh requests');
  return '<div class="desk-links marketing-nav">' + actions + '</div>';
};
const date = (value) =>
  value && Number.isFinite(Date.parse(value)) ? dates(value).signedDate : '—';
const table = (rows) =>
  '<div class="scroll"><table class="marketing-table"><thead><tr><th>Latest signer</th><th>Email</th><th>Requested (PH)</th><th>Status</th></tr></thead><tbody>' +
  rows +
  '</tbody></table></div>';
const row = (name, email, requested, status, style) =>
  '<tr><td>' +
  escape(name || '—') +
  '</td><td>' +
  escape(email) +
  '</td><td>' +
  escape(date(requested)) +
  '</td><td><span class="marketing-status ' +
  style +
  '">' +
  escape(status) +
  '</span></td></tr>';
const paging = (view, offset, more) =>
  '<div class="desk-links">' +
  (offset ? button(view, 'Previous 50', Math.max(0, offset - pageSize)) : '') +
  (more ? button(view, 'Next 50', offset + pageSize) : '') +
  '</div>';
const signer =
  '(SELECT signer FROM waivers WHERE waivers.email=m.email ORDER BY signed_at DESC,receipt LIMIT 1)';
export async function marketingView(env, view, offset) {
  const intro = '<h2>Promotion / news subscribers</h2>' + navigation(view);
  if (view === 'marketing') {
    const db = env.WAIVERS;
    // Also supports older databases that were already migrated before this table existed.
    await db
      .prepare(
        'CREATE TABLE IF NOT EXISTS marketing_requests (email TEXT PRIMARY KEY, requested_at TEXT NOT NULL, consent TEXT NOT NULL)',
      )
      .run();
    const [count, page] = await db.batch([
      db.prepare('SELECT count(*) AS total FROM marketing_requests'),
      db
        .prepare(
          'SELECT m.email,m.requested_at,' +
            signer +
            ' AS signer FROM marketing_requests m ORDER BY m.requested_at DESC,m.email LIMIT ? OFFSET ?',
        )
        .bind(pageSize + 1, offset),
    ]);
    const rows = page.results
      .slice(0, pageSize)
      .map((r) => row(r.signer, r.email, r.requested_at, 'Requested', 'requested'))
      .join('');
    return (
      intro +
      '<p class="marketing-count"><strong>' +
      escape(count.results[0].total) +
      '</strong> unique email opt-in requests</p><p class="marketing-note">These are recorded requests from the waiver form. Use the live mailing list to check current subscription and email-blocking status before sending news or offers.</p>' +
      (rows ? table(rows) : '<p>No promotion or news requests found.</p>') +
      paging(view, offset, page.results.length > pageSize)
    );
  }
  const listId = marketingList(env);
  if (!env.BREVO_API_KEY || !Number.isSafeInteger(listId) || listId <= 0)
    return (
      intro +
      '<p class="marketing-note">The live mailing list is not configured. Recorded opt-in requests are still available.</p>'
    );
  try {
    const response = await fetch(
      'https://api.brevo.com/v3/contacts/lists/' +
        listId +
        '/contacts?limit=' +
        pageSize +
        '&offset=' +
        offset,
      {
        method: 'GET',
        headers: { 'api-key': env.BREVO_API_KEY, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) throw Error('Mailing list unavailable');
    const data = await response.json();
    if (
      !Array.isArray(data.contacts) ||
      !Number.isSafeInteger(data.count) ||
      data.count < 0 ||
      data.contacts.length > pageSize
    )
      throw Error('Invalid mailing list response');
    const contacts = data.contacts.filter((c) => typeof c.email === 'string' && c.email.trim());
    const emails = contacts.map((c) => c.email.trim().toLowerCase());
    const local = new Map();
    if (emails.length) {
      await env.WAIVERS.prepare(
        'CREATE TABLE IF NOT EXISTS marketing_requests (email TEXT PRIMARY KEY, requested_at TEXT NOT NULL, consent TEXT NOT NULL)',
      ).run();
      const { results } = await env.WAIVERS.prepare(
        'SELECT m.email,m.requested_at,' +
          signer +
          ' AS signer FROM marketing_requests m WHERE m.email IN (' +
          emails.map(() => '?').join(',') +
          ')',
      )
        .bind(...emails)
        .all();
      for (const record of results) local.set(record.email, record);
    }
    const rows = contacts
      .map((c) => {
        const request = local.get(c.email.trim().toLowerCase());
        const status =
          c.emailBlacklisted === true
            ? 'Email blocked'
            : c.emailBlacklisted === false
              ? 'On mailing list'
              : 'Status unknown';
        const style =
          c.emailBlacklisted === true
            ? 'blocked'
            : c.emailBlacklisted === false
              ? 'subscribed'
              : 'requested';
        return row(request?.signer, c.email, request?.requested_at, status, style);
      })
      .join('');
    return (
      intro +
      '<p class="marketing-count"><strong>' +
      escape(data.count) +
      '</strong> contacts on the Brevo list (including blocked contacts)</p><p class="marketing-note">Live membership and email-blocking status from Brevo. Only send promotional emails to contacts with valid marketing consent; blocked contacts must be excluded. A missing request date means no matching local request was found.</p>' +
      (rows ? table(rows) : '<p>No email contacts on this page.</p>') +
      paging(
        view,
        offset,
        offset + data.contacts.length < data.count && data.contacts.length === pageSize,
      )
    );
  } catch {
    return (
      intro +
      '<p role="status" class="marketing-note">The live mailing list could not be loaded. Try again or check Brevo. Recorded requests are still available.</p>'
    );
  }
}
