// Upgrade the original D1 schema once, preserving all signed agreement snapshots.
export async function ensureEmailSchema(db) {
  const columns = () => db.prepare('PRAGMA table_info(waivers)').all();
  const current = await columns();
  if (current.results.some((c) => c.name === 'email')) return;
  if (!current.results.some((c) => c.name === 'contact')) throw Error('Waiver schema unavailable');
  try {
    await db.batch([
      db.prepare(
        'CREATE TABLE IF NOT EXISTS waiver_signings (receipt TEXT NOT NULL REFERENCES waivers(receipt) ON DELETE CASCADE, participant TEXT NOT NULL, signer TEXT NOT NULL, role TEXT NOT NULL, contact TEXT NOT NULL, version TEXT NOT NULL, agreement TEXT NOT NULL, signed_at TEXT NOT NULL, confirmed_at TEXT)',
      ),
      db.prepare(
        "UPDATE waivers SET contact=CASE WHEN instr(trim(contact),'@')>1 AND instr(substr(trim(contact),instr(trim(contact),'@')+1),'.')>1 THEN lower(trim(contact)) ELSE '' END",
      ),
      db.prepare(
        "UPDATE waiver_signings SET contact=CASE WHEN instr(trim(contact),'@')>1 AND instr(substr(trim(contact),instr(trim(contact),'@')+1),'.')>1 THEN lower(trim(contact)) ELSE '' END",
      ),
      db.prepare('ALTER TABLE waivers RENAME COLUMN contact TO email'),
      db.prepare('ALTER TABLE waiver_signings RENAME COLUMN contact TO email'),
      db.prepare(
        'CREATE TABLE IF NOT EXISTS email_dispatch (email TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(email,day,kind))',
      ),
      db.prepare(
        'CREATE TABLE IF NOT EXISTS marketing_requests (email TEXT PRIMARY KEY, requested_at TEXT NOT NULL, consent TEXT NOT NULL)',
      ),
    ]);
  } catch (e) {
    // A concurrent request may already have completed the atomic migration.
    if (!(await columns()).results.some((c) => c.name === 'email')) throw e;
  }
}
