import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { waiverPdf } from '../lib/waiver-pdf.js';
import { validName } from '../lib/names.js';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/waiver.js';
import { onRequest } from '../functions/api/checkin.js';
import { ensureEmailSchema } from '../lib/email-schema.js';
import agreement from '../waiver/agreement.json' with { type: 'json' };

const sql = new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../migrations/0001_waivers.sql', import.meta.url), 'utf8'));
sql.exec('PRAGMA foreign_keys=ON');
sql
  .prepare('INSERT INTO waivers VALUES (?,?,?,?,?,?,?,?,?)')
  .run(
    'PV1001',
    'Old Player',
    'Old Player',
    'adult',
    '09123456789',
    'PV-2026-12-11-3',
    'original snapshot',
    '2026-12-11T12:00:00Z',
    null,
  );
sql
  .prepare('INSERT INTO waivers VALUES (?,?,?,?,?,?,?,?,?)')
  .run(
    'PV1002',
    'Existing Player',
    'Existing Player',
    'adult',
    'EXISTING@example.test',
    'PV-2026-12-11-3',
    'original email snapshot',
    '2026-12-11T12:00:00Z',
    null,
  );
function prepared(query, args = []) {
  const execute = () => {
    const stmt = sql.prepare(query);
    const before = sql.prepare('select total_changes() as n').get().n;
    const results = stmt.columns().length ? stmt.all(...args) : (stmt.run(...args), []);
    return {
      results,
      meta: { changes: sql.prepare('select total_changes() as n').get().n - before },
    };
  };
  return {
    bind: (...args) => prepared(query, args),
    execute,
    all: async () => execute(),
    run: async () => execute(),
    first: async () => execute().results[0],
  };
}
const db = {
  prepare: prepared,
  batch: async (statements) => {
    sql.exec('BEGIN');
    try {
      const results = statements.map((s) => s.execute());
      sql.exec('COMMIT');
      return results;
    } catch (e) {
      sql.exec('ROLLBACK');
      throw e;
    }
  },
};
await ensureEmailSchema(db);
await ensureEmailSchema(db);
assert.equal(
  sql.prepare("select email,agreement from waivers where receipt='PV1001'").get().email,
  '',
);
assert.equal(
  sql.prepare("select agreement from waivers where receipt='PV1001'").get().agreement,
  'original snapshot',
);
assert.equal(
  sql.prepare("select email from waivers where receipt='PV1002'").get().email,
  'existing@example.test',
);
const env = {
  WAIVERS: db,
  TURNSTILE_SECRET_KEY: 'test',
  CHECKIN_PASSWORD: 'test-only',
  BREVO_API_KEY: 'mock',
  BREVO_MARKETING_LIST_ID: '123',
};
const calls = [];
function verifyToken(opts) {
  const token = JSON.parse(opts.body).response;
  return Response.json({ success: token !== 'bad', hostname: 'pondviewpb.com', action: token });
}
globalThis.fetch = async (url, opts) => {
  if (url.endsWith('/siteverify')) return verifyToken(opts);
  if (!opts.body) return new Response(null, { status: 404 });
  calls.push({ url, body: JSON.parse(opts.body) });
  return new Response('{}', { status: 201 });
};
const base = {
  'cf-turnstile-response': 'waiver',
  version: agreement.version,
  role: 'adult',
  signer: 'Mika Santos',
  email: 'MIKA@example.test',
  accept: 'on',
};
const sign = async (params, override = env) => {
  const res = await onRequestPost({
    request: new Request('https://pondviewpb.com/api/waiver', {
      method: 'POST',
      headers: { Origin: 'https://pondviewpb.com', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...base, ...params }),
    }),
    env: override,
  });
  return { status: res.status, ...(await res.json()) };
};
assert.equal((await sign({ email: '09123456789' })).status, 400);
for (const signer of ['Mika1 Santos', '1234', 'Mika@Santos', '<Mika>', '---']) {
  assert.equal((await sign({ signer })).status, 400);
}
assert.equal((await sign({ role: 'guardian', child: 'Child5' })).status, 400);
for (const name of [
  'María José Peña',
  'D’Angelo Reyes',
  'Anne-Marie Santos',
  'Juan dela Cruz Jr.',
  '李明',
])
  assert.ok(validName(name));

for (const fields of [
  { _honey: 'spam' },
  { 'cf-turnstile-response': '' },
  { 'cf-turnstile-response': 'contact' },
  { 'cf-turnstile-response': 'bad' },
]) {
  assert.equal((await sign(fields)).status, 403);
}
assert.equal(calls.length, 0);
let result = await sign({});
assert.equal(result.status, 201);
assert.match(result.receipt, /^PV\d{4}$/);
assert.equal(result.emailStatus, 'accepted');
assert.equal(calls.length, 1);
assert.equal(calls[0].body.to[0].email, 'mika@example.test');
assert.match(calls[0].body.subject, /Welcome to Pondview/);
assert.match(calls[0].body.htmlContent, /Your first visit/);
assert.ok(calls[0].body.attachment[0].content);
const attachment = calls[0].body.attachment[0];
assert.equal(attachment.name, 'Pondview-waiver-' + result.receipt + '.pdf');
const firstPdf = Buffer.from(attachment.content, 'base64');
assert.equal(firstPdf.subarray(0, 8).toString(), '%PDF-1.4');
const firstRecord = sql.prepare('SELECT * FROM waivers WHERE receipt=?').get(result.receipt);
assert.deepEqual(firstPdf, Buffer.from(waiverPdf(firstRecord)));

await new Promise((resolve) => setTimeout(resolve, 5));
const renew = await sign({ email: 'mika@example.test', marketing: 'on' });
assert.equal(renew.status, 200);
assert.equal(renew.receipt, result.receipt);
assert.equal(renew.renewed, true);
assert.equal(calls.length, 3);
assert.match(calls[1].body.subject, /Waiver renewed/);
assert.doesNotMatch(calls[1].body.htmlContent, /Your first visit/);
assert.ok(calls[2].url.endsWith('/contacts'));
assert.deepEqual(calls[2].body.listIds, [123]);
assert.equal(sql.prepare('select count(*) n from waiver_signings').get().n, 1);
assert.equal(sql.prepare('select count(*) n from marketing_requests').get().n, 1);
const child = await sign({ role: 'guardian', child: 'Other Player' });
assert.notEqual(child.receipt, result.receipt);
assert.doesNotMatch(calls[3].body.subject, /Welcome/);
const existing = await sign({ signer: 'Existing Player', email: 'existing@example.test' });
assert.equal(existing.receipt, 'PV1002');
assert.equal(
  (
    await sign(
      { signer: 'No Config', email: 'unconfigured@example.test' },
      { WAIVERS: db, TURNSTILE_SECRET_KEY: 'test' },
    )
  ).emailStatus,
  'not_configured',
);
globalThis.fetch = async (url, opts) =>
  url.endsWith('/siteverify') ? verifyToken(opts) : new Response('{}', { status: 429 });
assert.equal(
  (await sign({ signer: 'Delivery Failure', email: 'fail@example.test' })).emailStatus,
  'failed',
);
const request = new Request('https://pondviewpb.com/api/checkin', {
  method: 'POST',
  headers: { Origin: 'https://pondviewpb.com', Authorization: 'Basic ' + btoa('staff:test-only') },
  body: new URLSearchParams({ q: 'MIKA@example.test' }),
});
const response = await onRequest({ request, env });
assert.equal(response.status, 200);
const deskHtml = await response.text();
assert.match(deskHtml, /Mika Santos/);
assert.match(deskHtml, /View PDF/);
const desk = async (data, auth = true) =>
  onRequest({
    env,
    request: new Request('https://pondviewpb.com/api/checkin', {
      method: 'POST',
      headers: {
        Origin: 'https://pondviewpb.com',
        ...(auth ? { Authorization: 'Basic ' + btoa('staff:test-only') } : {}),
      },
      body: new URLSearchParams(data),
    }),
  });
const list = await desk({ list: 'current' });
assert.match(await list.text(), /View PDF/);
const latestRecord = sql.prepare('SELECT * FROM waivers WHERE receipt=?').get(result.receipt);
const pdfRequest = { action: 'pdf', id: result.receipt, stamp: latestRecord.signed_at };
assert.equal((await desk(pdfRequest, false)).status, 401);
const pdfResponse = await desk(pdfRequest);
assert.equal(pdfResponse.status, 200);
assert.equal(pdfResponse.headers.get('Content-Type'), 'application/pdf');
assert.match(pdfResponse.headers.get('Cache-Control'), /no-store/);
assert.deepEqual(
  Buffer.from(await pdfResponse.arrayBuffer()),
  Buffer.from(calls[1].body.attachment[0].content, 'base64'),
);
const archived = await desk({ ...pdfRequest, stamp: firstRecord.signed_at });
assert.deepEqual(Buffer.from(await archived.arrayBuffer()), firstPdf);
assert.equal((await desk({ ...pdfRequest, stamp: 'not-a-record' })).status, 404);
const legacy = await desk({ action: 'pdf', id: 'PV1001', stamp: '2026-12-11T12:00:00Z' });
assert.equal(legacy.status, 200);
assert.equal(legacy.headers.get('Content-Type'), 'application/pdf');

console.log(
  'Migration, validation, renewal/history, family records, receipt attachment, optional confirmation, missing config, provider failure, staff email search: PASS',
);

// Mailing list requests are private and never assumed to be confirmed subscribers.
const noAuth = await desk({ list: 'marketing' }, false);
assert.equal(noAuth.status, 401);
assert.doesNotMatch(await noAuth.text(), /mika@example.test/);
const crossOrigin = await onRequest({
  env,
  request: new Request('https://pondviewpb.com/api/checkin', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa('staff:test-only'), Origin: 'https://example.test' },
    body: new URLSearchParams({ list: 'marketing' }),
  }),
});
assert.equal(crossOrigin.status, 403);
const requests = await desk({ list: 'marketing' });
const requestsHTML = await requests.text();
assert.equal(requests.status, 200);
assert.match(requests.headers.get('Cache-Control'), /no-store/);
assert.match(requestsHTML, /1<\/strong> unique email opt-in requests/);
assert.match(requestsHTML, /Mika Santos/);
assert.match(requestsHTML, /mika@example.test/);
assert.match(requestsHTML, />Requested<\/span>/);
assert.doesNotMatch(requestsHTML, /existing@example.test/);
assert.equal((await desk({ list: 'marketing', offset: '-1' })).status, 400);

globalThis.fetch = async (url, opts) => {
  assert.equal(opts.method, 'GET');
  assert.match(url, /\/contacts\/lists\/123\/contacts\?limit=50&offset=0$/);
  assert.equal(opts.headers['api-key'], 'mock');
  return Response.json({
    count: 3,
    contacts: [
      { email: 'MIKA@example.test', emailBlacklisted: false },
      { email: 'blocked@example.test', emailBlacklisted: true },
      { email: 'unknown@example.test' },
    ],
  });
};
const live = await desk({ list: 'brevo' });
const liveHTML = await live.text();
assert.match(liveHTML, /Mika Santos/);
assert.match(liveHTML, />On mailing list<\/span>/);
assert.match(liveHTML, />Email blocked<\/span>/);
assert.match(liveHTML, />Status unknown<\/span>/);
assert.match(liveHTML, /3<\/strong> contacts on the Brevo list/);
assert.doesNotMatch(liveHTML, /api-key|test-only/);
globalThis.fetch = async () => new Response('{}', { status: 403 });
assert.match(await (await desk({ list: 'brevo' })).text(), /could not be loaded/);
const missingConfig = await onRequest({
  env: { ...env, BREVO_API_KEY: undefined },
  request: new Request('https://pondviewpb.com/api/checkin', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + btoa('staff:test-only'),
      Origin: 'https://pondviewpb.com',
    },
    body: new URLSearchParams({ list: 'brevo' }),
  }),
});
assert.match(await missingConfig.text(), /not configured/);
console.log('Staff subscriber privacy, request history, live list status and fallback: PASS');

const { onRequestPost: contact } = await import('../functions/api/contact.js');
const origin = 'https://pondviewpb.com';
const inquiry = async (token, reason = 'Questions') =>
  contact({
    env,
    request: new Request(origin + '/api/contact', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test',
        email: 'user@example.test',
        reason,
        message: 'Hello',
        'cf-turnstile-response': token,
      }),
    }),
  });
let delivered = 0;
globalThis.fetch = async (url, opts) => {
  if (url.endsWith('/siteverify')) return verifyToken(opts);
  assert.equal(JSON.parse(opts.body).to[0].email, 'contact@pondviewpb.com');
  delivered++;
  return Response.json({});
};
assert.equal((await inquiry('waiver')).status, 403);
assert.equal((await inquiry('contact', 'Invalid')).status, 400);
assert.equal((await inquiry('contact', 'Feedback')).status, 200);
for (let i = 0; i < 4; i++) assert.equal((await inquiry('contact')).status, 200);
assert.equal((await inquiry('contact')).status, 429);
assert.equal(delivered, 5);
const login = async (auth) =>
  onRequest({
    env,
    request: new Request(origin + '/api/checkin', {
      headers: { Authorization: 'Basic ' + btoa('staff:' + auth) },
    }),
  });
for (let i = 0; i < 10; i++) assert.equal((await login('wrong')).status, 401);
assert.equal((await login('test-only')).status, 429);
console.log('Turnstile, honeypot, contact routing and rate limits: PASS');
