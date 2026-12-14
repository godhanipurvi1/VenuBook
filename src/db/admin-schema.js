module.exports = `
CREATE TABLE IF NOT EXISTS audit_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id     INTEGER NOT NULL REFERENCES users(id),
  action       TEXT NOT NULL,
  target_type  TEXT NOT NULL,
  target_id    TEXT,
  details      TEXT,
  created_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);

CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  updated_by  INTEGER REFERENCES users(id),
  updated_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS roles (
  name         TEXT PRIMARY KEY,
  label        TEXT NOT NULL,
  permissions  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS refunds (
  booking_id    INTEGER PRIMARY KEY REFERENCES bookings(id) ON DELETE CASCADE,
  status        TEXT    NOT NULL CHECK (status IN ('Requested', 'Approved', 'Rejected')),
  requested_by  INTEGER REFERENCES users(id),
  requested_at  INTEGER NOT NULL,
  decided_by    INTEGER REFERENCES users(id),
  decided_at    INTEGER
);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON refunds(status);

CREATE TABLE IF NOT EXISTS faq_drafts (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  position  INTEGER NOT NULL,
  question  TEXT    NOT NULL,
  answer    TEXT    NOT NULL
);
`;
