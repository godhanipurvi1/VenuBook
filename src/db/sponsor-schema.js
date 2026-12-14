module.exports = `
CREATE TABLE IF NOT EXISTS sponsor_campaigns (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  sponsor_user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT    NOT NULL,
  type             TEXT    NOT NULL,
  landing_url      TEXT    NOT NULL DEFAULT '',
  start_date       TEXT    NOT NULL DEFAULT '',
  end_date         TEXT    NOT NULL DEFAULT '',
  status           TEXT    NOT NULL DEFAULT 'Pending approval',
  created_at       INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sponsor_messages (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  sponsor_user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject          TEXT    NOT NULL,
  body             TEXT    NOT NULL,
  direction        TEXT    NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  read_at          INTEGER,
  created_at       INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sponsor_support (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  sponsor_user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category         TEXT    NOT NULL,
  priority         TEXT    NOT NULL,
  description      TEXT    NOT NULL,
  status           TEXT    NOT NULL DEFAULT 'Open',
  created_at       INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sponsor_assets (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  sponsor_user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT    NOT NULL,
  type             TEXT    NOT NULL,
  file_name        TEXT    NOT NULL,
  file_size        INTEGER NOT NULL DEFAULT 0,
  created_at       INTEGER NOT NULL
);
`;
