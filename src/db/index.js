const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config');
const { SCHEMA } = require('./schema');
const { migrateUsers } = require('./migrate');
const { migrateUserStatus } = require('./migrate-status');

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });

const db = new Database(config.dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(SCHEMA);
migrateUsers(db);
migrateUserStatus(db);
db.exec(require('./admin-schema'));
db.exec(require('./sponsor-schema'));
db.exec(require('./organiser-schema'));
require('./migrate-events-owner')(db);

// One row per signed-in browser. Logout, password reset and "log out everywhere" set revoked_at.
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id            TEXT    PRIMARY KEY,
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at    INTEGER NOT NULL,
    last_seen_at  INTEGER NOT NULL,
    expires_at    INTEGER NOT NULL,
    revoked_at    INTEGER,
    user_agent    TEXT    NOT NULL DEFAULT '',
    ip            TEXT    NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`);

module.exports = db;




