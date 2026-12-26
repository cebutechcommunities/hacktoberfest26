-- One October. Personal details are deleted on December 31; see README.
CREATE TABLE people (
  id TEXT PRIMARY KEY,               -- who they are at the sign-in service
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  adult INTEGER NOT NULL,
  guardian_email TEXT,               -- only when under 18
  guardian_ok INTEGER NOT NULL DEFAULT 0,
  photos INTEGER NOT NULL,
  code TEXT NOT NULL UNIQUE,         -- what the pass's QR code says
  code_hash TEXT NOT NULL UNIQUE,    -- what volunteers' phones get instead of the code
  created_at TEXT NOT NULL
);
CREATE TABLE days (
  person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  gathering TEXT NOT NULL,
  PRIMARY KEY (person_id, gathering)
);
CREATE TABLE checkins (
  id TEXT PRIMARY KEY,               -- made on the volunteer's phone, so sending twice is harmless
  gathering TEXT NOT NULL,
  person_id TEXT REFERENCES people(id) ON DELETE CASCADE,
  walk_in TEXT,                      -- a walk-in's name
  at TEXT NOT NULL,
  by_id TEXT NOT NULL
);
CREATE UNIQUE INDEX one_checkin_each ON checkins (gathering, person_id) WHERE person_id IS NOT NULL;
CREATE TABLE staff (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('volunteer', 'organizer'))
);
