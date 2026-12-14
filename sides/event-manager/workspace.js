const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

db.exec(`
CREATE TABLE IF NOT EXISTS em_agenda (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL, item_date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '', speaker TEXT NOT NULL DEFAULT '',
  created_by INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS em_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL, dept TEXT NOT NULL, assignee TEXT NOT NULL DEFAULT '', priority TEXT NOT NULL, due_date TEXT,
  status TEXT NOT NULL DEFAULT 'Not started' CHECK (status IN ('Not started', 'In progress', 'Completed')),
  created_by INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS em_team (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, role TEXT NOT NULL, shift TEXT NOT NULL DEFAULT '',
  created_by INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS em_staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, counter TEXT NOT NULL DEFAULT '',
  created_by INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS em_incidents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL, category TEXT NOT NULL, priority TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Reported' CHECK (status IN ('Reported', 'In progress', 'Resolved')),
  created_by INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS em_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  type TEXT NOT NULL, proposed TEXT NOT NULL, reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Submitted',
  created_by INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS em_closure (
  event_id INTEGER PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  notes TEXT NOT NULL DEFAULT '', attendance INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER NOT NULL, created_at INTEGER NOT NULL
);`);

const OPT = {
  depts: ['Planning', 'Venue', 'Logistics', 'Speakers', 'Technical', 'Registration', 'Check-in', 'Safety', 'Hospitality', 'Post-event'],
  taskPriorities: ['Low', 'Medium', 'High', 'Urgent'],
  roles: ['Event Coordinator', 'Stage Manager', 'Registration Staff', 'Technical Staff', 'Security Coordinator', 'Volunteer'],
  categories: ['Venue issue', 'Technical issue', 'Speaker issue', 'Staff issue', 'Attendee issue', 'Check-in issue', 'Safety issue', 'Schedule delay', 'Other'],
  incidentPriorities: ['Low', 'Medium', 'High', 'Critical'],
  changeTypes: ['Date change', 'Time change', 'Venue change', 'Schedule change', 'Speaker change', 'Capacity change', 'Cancellation request', 'Rescheduling request']
};
const TASK_STATUS = ['Not started', 'In progress', 'Completed'];
const INCIDENT_STATUS = ['Reported', 'In progress', 'Resolved'];
const TABLES = { agenda: 'em_agenda', tasks: 'em_tasks', team: 'em_team', staff: 'em_staff' };
const TIME = /^\d{2}:\d{2}$/;
const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));
const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const today = () => new Date().toISOString().slice(0, 10);
const oneOf = (v, list, label) => { if (!list.includes(v)) throw new AppError(400, 'Choose a valid ' + label + '.'); return v; };
const rowId = (raw) => { const n = Number(raw); if (!Number.isInteger(n)) throw new AppError(404, 'Item not found.'); return n; };

function own(userId, rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || !db.prepare('SELECT 1 FROM event_manager_assignments WHERE manager_user_id = ? AND event_id = ?').get(userId, id)) throw new AppError(404, 'Event not found.');
  return id;
}
function audit(userId, action, eventId, details) {
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(userId, action, 'event', String(eventId), JSON.stringify(details || {}), Date.now());
}

function workspace(userId, rawId) {
  const eventId = own(userId, rawId);
  const event = require('./service').getAssigned(userId, eventId);
  const all = (sql) => db.prepare(sql).all(eventId);
  const t = today();
  return {
    event, options: OPT, today: t,
    agenda: all('SELECT id, title, item_date AS date, start_time AS start, end_time AS end, location, speaker FROM em_agenda WHERE event_id = ? ORDER BY item_date, start_time, id'),
    tasks: all("SELECT id, title, dept, assignee, priority, due_date AS due, status FROM em_tasks WHERE event_id = ? ORDER BY CASE status WHEN 'Completed' THEN 1 ELSE 0 END, due_date IS NULL, due_date, id"),
    team: all('SELECT id, name, role, shift FROM em_team WHERE event_id = ? ORDER BY id'),
    staff: all('SELECT id, name, counter FROM em_staff WHERE event_id = ? ORDER BY id'),
    incidents: all('SELECT id, title, category, priority, status, created_at AS at FROM em_incidents WHERE event_id = ? ORDER BY id DESC'),
    changes: all('SELECT id, type, proposed, reason, status, created_at AS at FROM em_changes WHERE event_id = ? ORDER BY id DESC'),
    closure: db.prepare('SELECT notes, attendance, created_at AS at FROM em_closure WHERE event_id = ?').get(eventId) || null,
    stats: {
      overdue: db.prepare("SELECT COUNT(*) AS n FROM em_tasks WHERE event_id = ? AND status <> 'Completed' AND due_date IS NOT NULL AND due_date < ?").get(eventId, t).n,
      openIncidents: db.prepare("SELECT COUNT(*) AS n FROM em_incidents WHERE event_id = ? AND status <> 'Resolved'").get(eventId).n
    }
  };
}

function addAgenda(userId, rawId, b) {
  const eventId = own(userId, rawId);
  const title = str(b.title, 120), date = str(b.date, 10), start = str(b.start, 5), end = str(b.end, 5);
  const location = str(b.location, 80), speaker = str(b.speaker, 80);
  if (!title) throw new AppError(400, 'Enter an agenda title.');
  if (!validDate(date)) throw new AppError(400, 'Enter a valid date.');
  if (!TIME.test(start) || !TIME.test(end)) throw new AppError(400, 'Enter a start and end time.');
  if (end <= start) throw new AppError(400, 'End time must be after the start time.');
  const clash = db.prepare('SELECT title FROM em_agenda WHERE event_id = ? AND item_date = ? AND lower(location) = lower(?) AND start_time < ? AND end_time > ?').get(eventId, date, location, end, start);
  if (clash && !b.force) throw new AppError(409, '"' + clash.title + '" overlaps with this item at ' + (location || 'the same location') + '.');
  const info = db.prepare('INSERT INTO em_agenda (event_id, title, item_date, start_time, end_time, location, speaker, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(eventId, title, date, start, end, location, speaker, userId, Date.now());
  audit(userId, 'em.agenda.create', eventId, { item: Number(info.lastInsertRowid) });
  return { id: Number(info.lastInsertRowid) };
}

function addTask(userId, rawId, b) {
  const eventId = own(userId, rawId);
  const title = str(b.title, 120), assignee = str(b.assignee, 80), due = str(b.due, 10);
  if (!title) throw new AppError(400, 'Enter a task title.');
  const dept = oneOf(str(b.dept, 40), OPT.depts, 'department');
  const priority = oneOf(str(b.priority, 20), OPT.taskPriorities, 'priority');
  if (due && !validDate(due)) throw new AppError(400, 'Enter a valid due date.');
  const now = Date.now();
  const info = db.prepare('INSERT INTO em_tasks (event_id, title, dept, assignee, priority, due_date, status, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(eventId, title, dept, assignee, priority, due || null, 'Not started', userId, now, now);
  audit(userId, 'em.task.create', eventId, { item: Number(info.lastInsertRowid) });
  return { id: Number(info.lastInsertRowid) };
}

function setTaskStatus(userId, rawId, rawItem, status) {
  const eventId = own(userId, rawId), id = rowId(rawItem);
  oneOf(status, TASK_STATUS, 'status');
  const r = db.prepare('UPDATE em_tasks SET status = ?, updated_at = ? WHERE id = ? AND event_id = ?').run(status, Date.now(), id, eventId);
  if (r.changes === 0) throw new AppError(404, 'Task not found.');
  audit(userId, 'em.task.status', eventId, { item: id, to: status });
  return { ok: true };
}

function addTeam(userId, rawId, b) {
  const eventId = own(userId, rawId);
  const name = str(b.name, 80), shift = str(b.shift, 40) || 'Shift not set';
  if (!name) throw new AppError(400, 'Enter the team member name.');
  const role = oneOf(str(b.role, 40), OPT.roles, 'role');
  const info = db.prepare('INSERT INTO em_team (event_id, name, role, shift, created_by, created_at) VALUES (?,?,?,?,?,?)').run(eventId, name, role, shift, userId, Date.now());
  audit(userId, 'em.team.create', eventId, { item: Number(info.lastInsertRowid) });
  return { id: Number(info.lastInsertRowid) };
}

function addStaff(userId, rawId, b) {
  const eventId = own(userId, rawId);
  const name = str(b.name, 80), counter = str(b.counter, 40) || 'Counter not set';
  if (!name) throw new AppError(400, 'Enter the staff name.');
  const info = db.prepare('INSERT INTO em_staff (event_id, name, counter, created_by, created_at) VALUES (?,?,?,?,?)').run(eventId, name, counter, userId, Date.now());
  audit(userId, 'em.staff.create', eventId, { item: Number(info.lastInsertRowid) });
  return { id: Number(info.lastInsertRowid) };
}

function addIncident(userId, rawId, b) {
  const eventId = own(userId, rawId);
  const title = str(b.title, 120);
  if (!title) throw new AppError(400, 'Enter an incident title.');
  const category = oneOf(str(b.category, 40), OPT.categories, 'category');
  const priority = oneOf(str(b.priority, 20), OPT.incidentPriorities, 'priority');
  const now = Date.now();
  const info = db.prepare("INSERT INTO em_incidents (event_id, title, category, priority, status, created_by, created_at, updated_at) VALUES (?,?,?,?,'Reported',?,?,?)").run(eventId, title, category, priority, userId, now, now);
  audit(userId, 'em.incident.create', eventId, { item: Number(info.lastInsertRowid) });
  return { id: Number(info.lastInsertRowid) };
}

function setIncidentStatus(userId, rawId, rawItem, status) {
  const eventId = own(userId, rawId), id = rowId(rawItem);
  oneOf(status, INCIDENT_STATUS, 'status');
  const r = db.prepare('UPDATE em_incidents SET status = ?, updated_at = ? WHERE id = ? AND event_id = ?').run(status, Date.now(), id, eventId);
  if (r.changes === 0) throw new AppError(404, 'Incident not found.');
  audit(userId, 'em.incident.status', eventId, { item: id, to: status });
  return { ok: true };
}

function addChange(userId, rawId, b) {
  const eventId = own(userId, rawId);
  const type = oneOf(str(b.type, 40), OPT.changeTypes, 'request type');
  const proposed = str(b.proposed, 1000), reason = str(b.reason, 1000);
  if (!proposed) throw new AppError(400, 'Describe the proposed change.');
  if (!reason) throw new AppError(400, 'Give the reason and operational impact.');
  const info = db.prepare("INSERT INTO em_changes (event_id, type, proposed, reason, status, created_by, created_at) VALUES (?,?,?,?,'Submitted',?,?)").run(eventId, type, proposed, reason, userId, Date.now());
  audit(userId, 'em.change.create', eventId, { item: Number(info.lastInsertRowid), type });
  return { id: Number(info.lastInsertRowid) };
}

function submitClosure(userId, rawId, b) {
  const eventId = own(userId, rawId);
  if (db.prepare('SELECT 1 FROM em_closure WHERE event_id = ?').get(eventId)) throw new AppError(409, 'The closure report was already submitted.');
  const total = db.prepare('SELECT COUNT(*) AS n FROM em_tasks WHERE event_id = ?').get(eventId).n;
  const open = db.prepare("SELECT COUNT(*) AS n FROM em_tasks WHERE event_id = ? AND status <> 'Completed'").get(eventId).n;
  const inc = db.prepare("SELECT COUNT(*) AS n FROM em_incidents WHERE event_id = ? AND status <> 'Resolved'").get(eventId).n;
  if (total === 0 || open > 0 || inc > 0) throw new AppError(400, 'Complete all tasks and resolve all incidents before submitting.');
  const attendance = db.prepare("SELECT COALESCE(SUM(qty), 0) AS n FROM bookings WHERE event_id = ? AND status = 'Confirmed' AND checked_in_at IS NOT NULL").get(eventId).n;
  db.prepare('INSERT INTO em_closure (event_id, notes, attendance, created_by, created_at) VALUES (?,?,?,?,?)').run(eventId, str(b.notes, 2000), attendance, userId, Date.now());
  audit(userId, 'em.closure.submit', eventId, { attendance });
  return { ok: true };
}

function removeItem(kind, userId, rawId, rawItem) {
  const table = TABLES[kind];
  const eventId = own(userId, rawId), id = rowId(rawItem);
  if (!table || db.prepare('DELETE FROM ' + table + ' WHERE id = ? AND event_id = ?').run(id, eventId).changes === 0) throw new AppError(404, 'Item not found.');
  audit(userId, 'em.' + kind + '.remove', eventId, { item: id });
  return { ok: true };
}

module.exports = { workspace, addAgenda, addTask, setTaskStatus, addTeam, addStaff, addIncident, setIncidentStatus, addChange, submitClosure, removeItem };
