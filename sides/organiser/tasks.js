const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

db.exec(`
CREATE TABLE IF NOT EXISTS organiser_staff (
  user_id           INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  organiser_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at        INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS staff_tasks (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  organiser_user_id INTEGER NOT NULL REFERENCES users(id),
  event_id          INTEGER NOT NULL REFERENCES events(id),
  assignee_user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  details           TEXT NOT NULL DEFAULT '',
  due_date          TEXT,
  status            TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In progress', 'Done')),
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);`);

const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);

function overview(userId) {
  const events = db.prepare('SELECT id, title FROM events WHERE organiser_user_id = ? ORDER BY event_date, id').all(userId);
  const staff = db.prepare('SELECT u.id, u.name, u.email FROM users u JOIN organiser_staff s ON s.user_id = u.id WHERE s.organiser_user_id = ? ORDER BY u.name').all(userId);
  const tasks = db.prepare(`SELECT t.id, t.title, t.details, t.due_date AS due, t.status, e.title AS event, u.name AS assignee
    FROM staff_tasks t JOIN events e ON e.id = t.event_id JOIN users u ON u.id = t.assignee_user_id
    WHERE t.organiser_user_id = ? ORDER BY t.created_at DESC, t.id DESC LIMIT 200`).all(userId);
  return { events, staff, tasks };
}

function create(userId, body) {
  const title = str(body.title, 120), details = str(body.details, 1000), due = str(body.due, 10);
  const eventId = Number(body.eventId), assigneeId = Number(body.assigneeId);
  if (!title) throw new AppError(400, 'Enter a task title.');
  if (due && (!/^\d{4}-\d{2}-\d{2}$/.test(due) || isNaN(Date.parse(due)))) throw new AppError(400, 'Enter a valid due date.');
  if (!Number.isInteger(eventId) || !db.prepare('SELECT 1 FROM events WHERE id = ? AND organiser_user_id = ?').get(eventId, userId)) throw new AppError(400, 'Choose one of your own events.');
  if (!Number.isInteger(assigneeId) || !db.prepare('SELECT 1 FROM organiser_staff WHERE user_id = ? AND organiser_user_id = ?').get(assigneeId, userId)) throw new AppError(400, 'Choose one of your own staff members.');
  const now = Date.now();
  const info = db.prepare(`INSERT INTO staff_tasks (organiser_user_id, event_id, assignee_user_id, title, details, due_date, status, created_at, updated_at)
    VALUES (?,?,?,?,?,?, 'Open', ?, ?)`).run(userId, eventId, assigneeId, title, details, due || null, now, now);
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(userId, 'task.create', 'task', String(info.lastInsertRowid), JSON.stringify({ eventId, assigneeId }), now);
  return { id: info.lastInsertRowid };
}

module.exports = { overview, create };
