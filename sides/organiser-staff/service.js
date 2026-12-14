const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

const STATUSES = ['Open', 'In progress', 'Done'];
const COLS = `t.id, t.title, t.details, t.due_date AS due, t.status, e.title AS event, e.venue, e.city, e.event_date AS eventDate`;
const FROM = ' FROM staff_tasks t JOIN events e ON e.id = t.event_id WHERE t.assignee_user_id = ?';

function summary(userId) {
  const rows = db.prepare('SELECT status, COUNT(*) AS n FROM staff_tasks WHERE assignee_user_id = ? GROUP BY status').all(userId);
  const out = { open: 0, inProgress: 0, done: 0 };
  rows.forEach((r) => { if (r.status === 'Open') out.open = r.n; else if (r.status === 'In progress') out.inProgress = r.n; else out.done = r.n; });
  return out;
}

function list(userId) {
  return db.prepare('SELECT ' + COLS + FROM + " ORDER BY CASE t.status WHEN 'Done' THEN 1 ELSE 0 END, t.due_date IS NULL, t.due_date, t.id").all(userId);
}

function get(userId, rawId) {
  const id = Number(rawId);
  const row = Number.isInteger(id) ? db.prepare('SELECT ' + COLS + FROM + ' AND t.id = ?').get(userId, id) : null;
  if (!row) throw new AppError(404, 'Task not found.');
  return row;
}

function setStatus(userId, rawId, status) {
  if (!STATUSES.includes(status)) throw new AppError(400, 'Status must be Open, In progress or Done.');
  const task = get(userId, rawId);
  const now = Date.now();
  db.prepare('UPDATE staff_tasks SET status = ?, updated_at = ? WHERE id = ? AND assignee_user_id = ?').run(status, now, task.id, userId);
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(userId, 'task.status', 'task', String(task.id), JSON.stringify({ to: status }), now);
  return get(userId, task.id);
}

module.exports = { summary, list, get, setStatus };
