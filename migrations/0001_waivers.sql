CREATE TABLE IF NOT EXISTS waivers(receipt TEXT PRIMARY KEY,participant TEXT NOT NULL,signer TEXT NOT NULL,role TEXT NOT NULL,contact TEXT NOT NULL,version TEXT NOT NULL,agreement TEXT NOT NULL,signed_at TEXT NOT NULL,confirmed_at TEXT);
CREATE INDEX IF NOT EXISTS waiver_lookup ON waivers(contact,version);
