const db = require('../../src/db');

function list(userId) {
  return db.prepare(`SELECT action, target_type AS targetType, target_id AS targetId, created_at AS at
                     FROM audit_log WHERE actor_id = ? ORDER BY created_at DESC, id DESC LIMIT 100`).all(userId);
}
module.exports = { list };
