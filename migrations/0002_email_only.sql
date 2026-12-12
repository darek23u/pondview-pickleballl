-- Reference migration for the original 0001 database.
-- The application applies these changes atomically on first staff access or signing.
-- Do not run manually after the application has upgraded the database.
CREATE TABLE IF NOT EXISTS waiver_signings (receipt TEXT NOT NULL REFERENCES waivers(receipt) ON DELETE CASCADE, participant TEXT NOT NULL, signer TEXT NOT NULL, role TEXT NOT NULL, contact TEXT NOT NULL, version TEXT NOT NULL, agreement TEXT NOT NULL, signed_at TEXT NOT NULL, confirmed_at TEXT);
UPDATE waivers SET contact=CASE WHEN instr(trim(contact),'@')>1 AND instr(substr(trim(contact),instr(trim(contact),'@')+1),'.')>1 THEN lower(trim(contact)) ELSE '' END;
UPDATE waiver_signings SET contact=CASE WHEN instr(trim(contact),'@')>1 AND instr(substr(trim(contact),instr(trim(contact),'@')+1),'.')>1 THEN lower(trim(contact)) ELSE '' END;
ALTER TABLE waivers RENAME COLUMN contact TO email;
ALTER TABLE waiver_signings RENAME COLUMN contact TO email;
CREATE TABLE IF NOT EXISTS email_dispatch (email TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(email,day,kind));
CREATE TABLE IF NOT EXISTS marketing_requests (email TEXT PRIMARY KEY, requested_at TEXT NOT NULL, consent TEXT NOT NULL);
