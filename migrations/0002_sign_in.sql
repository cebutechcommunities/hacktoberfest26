-- Signing in with a code sent by email. People and staff are now known by their confirmed email.
CREATE TABLE codes (
  email TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires INTEGER NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0
);
-- When codes were asked for, to stop someone from flooding an inbox. Rows go after a day.
CREATE TABLE code_requests (
  who TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX code_requests_who ON code_requests (who, at);
