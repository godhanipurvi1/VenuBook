const bcrypt = require('bcryptjs');
const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

const ROLES = ['customer', 'staff', 'admin'];
const STATUSES = ['active', 'suspended'];
const PERMS = {
  admin: ['Full platform access', 'Manage users and roles', 'Edit settings', 'View audit log'],
  staff: ['Check in tickets', 'Manage assigned tasks'],
  customer: ['Browse and book events', 'Manage own bookings']
};
const now = () => Date.now();

function audit(actorId, action, targetType, targetId, details) {
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(actorId, action, targetType, String(targetId), JSON.stringify(details || {}), now());
}

function getUser(id) {
  return db.prepare('SELECT id, name, email, phone, role, status, created_at FROM users WHERE id = ?').get(id) || null;
}

function requireUser(id) {
  const u = getUser(id);
  if (!u) throw new AppError(404, 'User not found.');
  return u;
}

function checkRole(role) {
  if (!ROLES.includes(role)) throw new AppError(400, 'Role must be one of: ' + ROLES.join(', ') + '.');
}

function checkStatus(status) {
  if (!STATUSES.includes(status)) throw new AppError(400, 'Status must be active or suspended.');
}

function dashboard() {
  const count = (sql) => db.prepare(sql).get().n;
  return {
    users: count('SELECT COUNT(*) AS n FROM users'),
    events: count('SELECT COUNT(*) AS n FROM events'),
    bookings: count('SELECT COUNT(*) AS n FROM bookings'),
    revenuePaise: count("SELECT COALESCE(SUM(total),0) AS n FROM bookings WHERE status != 'cancelled'")
  };
}

function listUsers({ role, status, q } = {}) {
  let sql = 'SELECT id, name, email, phone, role, status, created_at FROM users WHERE 1=1';
  const params = [];
  if (role) { sql += ' AND role = ?'; params.push(role); }
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (q) { sql += ' AND (name LIKE ? OR email LIKE ?)'; params.push('%' + q + '%', '%' + q + '%'); }
  return db.prepare(sql + ' ORDER BY created_at DESC LIMIT 200').all(...params);
}

function createUser(actorId, { name, email, role = 'customer', password, phone = '' } = {}) {
  if (!name || !email) throw new AppError(400, 'Name and email are required.');
  if (!password || password.length < 8) throw new AppError(400, 'Password must be at least 8 characters.');
  checkRole(role);
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new AppError(409, 'Email already in use.');
  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare('INSERT INTO users (name, email, phone, role, status, password_hash, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(name, email, phone, role, 'active', hash, now());
  audit(actorId, 'user.create', 'user', info.lastInsertRowid, { email, role });
  return getUser(info.lastInsertRowid);
}

function updateUser(actorId, id, { name, email, phone } = {}) {
  requireUser(id);
  if (email && db.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').get(email, id)) {
    throw new AppError(409, 'Email already in use.');
  }
  db.prepare('UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone) WHERE id = ?')
    .run(name ?? null, email ?? null, phone ?? null, id);
  audit(actorId, 'user.update', 'user', id, { name, email, phone });
  return getUser(id);
}

function setRole(actorId, id, role) {
  checkRole(role);
  const before = requireUser(id);
  if (Number(actorId) === Number(id) && role !== 'admin') {
    throw new AppError(400, 'You cannot remove your own admin role.');
  }
  if (before.role === role) return before;
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  audit(actorId, 'user.role.update', 'user', id, { from: before.role, to: role });
  return getUser(id);
}

function setStatus(actorId, id, status) {
  checkStatus(status);
  const before = requireUser(id);
  if (Number(actorId) === Number(id) && status !== 'active') {
    throw new AppError(400, 'You cannot suspend your own account.');
  }
  if (before.status === status) return before;
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
  audit(actorId, 'user.status.update', 'user', id, { from: before.status, to: status });
  return getUser(id);
}

function listRoles() {
  return ROLES.map(name => ({
    name,
    users: db.prepare('SELECT COUNT(*) AS n FROM users WHERE role = ?').get(name).n,
    permissions: PERMS[name]
  }));
}

function auditLog({ limit = 50 } = {}) {
  return db.prepare('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?').all(Math.min(Number(limit) || 50, 500));
}

function getSettings() {
  return db.prepare('SELECT key, value FROM settings ORDER BY key').all()
    .reduce((acc, r) => ({ ...acc, [r.key]: JSON.parse(r.value) }), {});
}

function updateSettings(actorId, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AppError(400, 'Send settings as an object.');
  const up = db.prepare('INSERT INTO settings (key, value, updated_by, updated_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at');
  for (const [key, value] of Object.entries(body)) {
    if (!/^[a-z_]{1,60}$/.test(key)) throw new AppError(400, 'Setting names use lowercase letters and underscores only: ' + key);
    up.run(key, JSON.stringify(value), actorId, now());
  }
  audit(actorId, 'settings.update', 'setting', Object.keys(body).join(','), body);
  return getSettings();
}

function report({ type = 'bookings', from = 0, to = Date.now() } = {}) {
  const f = Number(from) || 0;
  const t = Number(to) || Date.now();
  if (type === 'revenue') {
    return db.prepare("SELECT DATE(created_at/1000,'unixepoch') AS day, COUNT(*) AS bookings, COALESCE(SUM(total),0) AS paise FROM bookings WHERE status != 'cancelled' AND created_at BETWEEN ? AND ? GROUP BY day ORDER BY day").all(f, t);
  }
  if (type === 'users') {
    return db.prepare('SELECT role, COUNT(*) AS count FROM users WHERE created_at BETWEEN ? AND ? GROUP BY role').all(f, t);
  }
  return db.prepare('SELECT status, COUNT(*) AS count, COALESCE(SUM(total),0) AS paise FROM bookings WHERE created_at BETWEEN ? AND ? GROUP BY status').all(f, t);
}

module.exports = { dashboard, listUsers, getUser, requireUser, createUser, updateUser, setRole, setStatus, listRoles, auditLog, getSettings, updateSettings, report };
