const db = require('../../src/db');
let done = false;
function ensureEventColumns() {
  if (done) return;
  const cols = db.prepare('PRAGMA table_info(events)').all().map(c => c.name);
  if (!cols.includes('rejection_reason')) db.exec('ALTER TABLE events ADD COLUMN rejection_reason TEXT');
  done = true;
}
module.exports = { ensureEventColumns };
