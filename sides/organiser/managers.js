const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

db.exec(`CREATE TABLE IF NOT EXISTS event_manager_assignments (
  organiser_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  manager_user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id          INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  created_at        INTEGER NOT NULL,
  PRIMARY KEY (manager_user_id, event_id)
);`);

const isManager = (id) => db.prepare("SELECT u.id, u.name, u.email FROM users u JOIN event_managers m ON m.user_id = u.id WHERE u.id = ?").get(id);

function overview(userId) {
  const events = db.prepare('SELECT id, title, status FROM events WHERE organiser_user_id = ? ORDER BY event_date, id').all(userId);
  const managers = db.prepare("SELECT u.id, u.name, u.email FROM users u JOIN event_managers m ON m.user_id = u.id ORDER BY u.name").all();
  const assigned = db.prepare('SELECT manager_user_id AS managerId, event_id AS eventId FROM event_manager_assignments WHERE organiser_user_id = ?').all(userId);
  return { events, managers, assigned };
}

function save(userId, rawManagerId, body) {
  const managerId = Number(rawManagerId);
  if (!Number.isInteger(managerId) || !isManager(managerId)) throw new AppError(404, 'Event Manager not found.');
  const ids = Array.isArray(body.eventIds) ? body.eventIds.map(Number) : [];
  const owned = new Set(db.prepare('SELECT id FROM events WHERE organiser_user_id = ?').all(userId).map((e) => e.id));
  if (ids.some((id) => !owned.has(id))) throw new AppError(403, 'You can only assign your own events.');
  const now = Date.now();
  db.transaction(() => {
    db.prepare('DELETE FROM event_manager_assignments WHERE organiser_user_id = ? AND manager_user_id = ?').run(userId, managerId);
    const ins = db.prepare('INSERT OR IGNORE INTO event_manager_assignments (organiser_user_id, manager_user_id, event_id, created_at) VALUES (?,?,?,?)');
    ids.forEach((id) => ins.run(userId, managerId, id, now));
  })();
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(userId, 'event_manager.assign', 'user', String(managerId), JSON.stringify({ events: ids }), now);
  return { managerId, eventIds: ids };
}

module.exports = { overview, save };
