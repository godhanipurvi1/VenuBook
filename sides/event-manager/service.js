const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');
require('../organiser/tasks'); // makes sure the staff_tasks table exists

const SELECT = `SELECT e.id, e.title, e.category, e.city, e.venue, e.event_date AS date, e.event_time AS time, e.seats, e.status,
  COALESCE((SELECT SUM(b.qty) FROM bookings b WHERE b.event_id = e.id AND b.status = 'Confirmed'), 0) AS sold,
  COALESCE((SELECT SUM(b.qty) FROM bookings b WHERE b.event_id = e.id AND b.status = 'Confirmed' AND b.checked_in_at IS NOT NULL), 0) AS checkedIn,
  (COALESCE((SELECT COUNT(*) FROM staff_tasks st WHERE st.event_id = e.id AND st.status <> 'Done'), 0) + COALESCE((SELECT COUNT(*) FROM em_tasks mt WHERE mt.event_id = e.id AND mt.status <> 'Completed'), 0)) AS openTasks`;
const FROM = ' FROM events e JOIN event_manager_assignments a ON a.event_id = e.id WHERE a.manager_user_id = ?';

function listAssigned(userId) {
  return db.prepare(SELECT + FROM + ' ORDER BY e.event_date, e.id').all(userId);
}

function getAssigned(userId, rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id)) throw new AppError(404, 'Event not found.');
  const row = db.prepare(SELECT + ', e.description' + FROM + ' AND e.id = ?').get(userId, id);
  if (!row) throw new AppError(404, 'Event not found.');
  return row;
}

function profile(userId) {
  const u = db.prepare('SELECT name, email FROM users WHERE id = ?').get(userId);
  if (!u) throw new AppError(404, 'Account not found.');
  const n = db.prepare('SELECT COUNT(*) AS n FROM event_manager_assignments WHERE manager_user_id = ?').get(userId).n;
  return { name: u.name, email: u.email, assigned: n };
}

module.exports = { listAssigned, getAssigned, profile };
