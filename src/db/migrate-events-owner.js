// Adds events.organiser_user_id. NULL means a platform catalogue event.
module.exports = function migrateEventOwner(db) {
  const cols = db.prepare('PRAGMA table_info(events)').all();
  if (cols.some(c => c.name === 'organiser_user_id')) return;
  db.exec('ALTER TABLE events ADD COLUMN organiser_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
};
