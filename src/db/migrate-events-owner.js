// Adds events.organiser_user_id (NULL = platform catalogue event) and events.status.
// Existing events become Published so the public catalogue keeps working.
module.exports = function migrateEvents(db) {
  const cols = db.prepare('PRAGMA table_info(events)').all().map(c => c.name);
  if (!cols.includes('organiser_user_id')) {
    db.exec('ALTER TABLE events ADD COLUMN organiser_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
  }
  if (!cols.includes('status')) {
    db.exec("ALTER TABLE events ADD COLUMN status TEXT NOT NULL DEFAULT 'Published'");
  }
};
