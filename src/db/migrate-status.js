// Adds a status column to users ("active" or "suspended"). Runs once.
function migrateUserStatus(db) {
  const cols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  if (cols.includes('status')) return;
  db.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
}

module.exports = { migrateUserStatus };
