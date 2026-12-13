// Adds google_id and is_guest to users, and lets password_hash be empty.
// Runs once. Skips itself if the columns already exist.
function migrateUsers(db) {
  const cols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  if (cols.includes('google_id')) return;

  // Turn off FK checks so dropping the old table does not cascade-delete bookings.
  db.pragma('foreign_keys = OFF');
  try {
    db.exec('BEGIN');
    db.exec(`
      CREATE TABLE users_new (
        id                    INTEGER PRIMARY KEY AUTOINCREMENT,
        name                  TEXT    NOT NULL,
        email                 TEXT    NOT NULL UNIQUE COLLATE NOCASE,
        password_hash         TEXT    NOT NULL DEFAULT '',
        phone                 TEXT    NOT NULL DEFAULT '',
        role                  TEXT    NOT NULL DEFAULT 'customer'
                              CHECK (role IN ('customer', 'staff', 'admin')),
        notifications_seen_at INTEGER NOT NULL DEFAULT 0,
        google_id             TEXT    UNIQUE,
        is_guest              INTEGER NOT NULL DEFAULT 0,
        created_at            INTEGER NOT NULL
      );
      INSERT INTO users_new (id, name, email, password_hash, phone, role, notifications_seen_at, created_at)
        SELECT id, name, email, password_hash, phone, role, notifications_seen_at, created_at FROM users;
      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;
    `);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

module.exports = { migrateUsers };
