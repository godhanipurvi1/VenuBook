const db = require('../../src/db');

const now = () => Date.now();

function audit(actorId, action, targetType, targetId, details) {
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(actorId, action, targetType, String(targetId), JSON.stringify(details || {}), now());
}

function dashboard() {
  const q = (sql) => db.prepare(sql).get().n;
  return {
    users: q('SELECT COUNT(*) AS n FROM users'),
    events: q('SELECT COUNT(*) AS n FROM events'),
    bookings: q('SELECT COUNT(*) AS n FROM bookings'),
    revenuePaise: db.prepare("SELECT COALESCE(SUM(total),0) AS n FROM bookings WHERE status IN ('confirmed','checked_in')").get().n,
  };
}

function listUsers({ role, status, q } = {}) {
  let sql = 'SELECT id, name, email, phone, role, status, created_at FROM users WHERE 1=1';
  const params = [];
  if (role) { sql += ' AND role = ?'; params.push(role); }
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (q) { sql += ' AND (name LIKE ? OR email LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  return db.prepare(sql + ' ORDER BY created_at DESC LIMIT 200').all(...params);
}

function getUser(id) {
  return db.prepare('SELECT id, name, email, phone, role, status, created_at FROM users WHERE id = ?').get(id);
}

function createUser(actorId, { name, email, role = 'customer', password_hash }) {
  const info = db.prepare('INSERT INTO users (name, email, role, status, password_hash, created_at) VALUES (?,?,?,?,?,?)')
    .run(name, email, role, 'active', password_hash || '', now());
  audit(actorId, 'user.create', 'user', info.lastInsertRowid, { email, role });
  return getUser(info.lastInsertRowid);
}

function updateUser(actorId, id, { name, email, phone }) {
  db.prepare('UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone) WHERE id = ?')
    .run(name ?? null, email ?? null, phone ?? null, id);
  audit(actorId, 'user.update', 'user', id, { name, email, phone });
  return getUser(id);
}

function setRole(actorId, id, role) {
  const before = getUser(id);
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  audit(actorId, 'user.role.update', 'user', id, { from: before.role, to: role });
  return getUser(id);
}

function setStatus(actorId, id, status) {
  const before = getUser(id);
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
  audit(actorId, 'user.status.update', 'user', id, { from: before.status, to: status });
  return getUser(id);
}

function listRoles() {
  return db.prepare('SELECT name, label, permissions FROM roles').all()
    .map(r => ({ ...r, permissions: JSON.parse(r.permissions) }));
}

function auditLog({ limit = 50 } = {}) {
  return db.prepare('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?').all(Number(limit));
}

function getSettings() {
  return db.prepare('SELECT key, value FROM settings').all()
    .reduce((acc, r) => ({ ...acc, [r.key]: JSON.parse(r.value) }), {});
}

function updateSettings(actorId, body) {
  const up = db.prepare('INSERT INTO settings (key, value, updated_by, updated_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=excluded.updated_at');
  for (const [key, value] of Object.entries(body)) {
    up.run(key, JSON.stringify(value), actorId, now());
  }
  audit(actorId, 'settings.update', 'setting', Object.keys(body).join(','), body);
  return getSettings();
}

function report({ type = 'bookings', from = 0, to = Date.now() } = {}) {
  if (type === 'revenue') {
    return db.prepare("SELECT DATE(created_at/1000,'unixepoch') AS day, SUM(total) AS paise FROM bookings WHERE status IN ('confirmed','checked_in') AND created_at BETWEEN ? AND ? GROUP BY day").all(Number(from), Number(to));
  }
  if (type === 'users') {
    return db.prepare('SELECT role, COUNT(*) AS count FROM users WHERE created_at BETWEEN ? AND ? GROUP BY role').all(Number(from), Number(to));
  }
  return db.prepare('SELECT status, COUNT(*) AS count FROM bookings WHERE created_at BETWEEN ? AND ? GROUP BY status').all(Number(from), Number(to));
}

module.exports = { dashboard, listUsers, getUser, createUser, updateUser, setRole, setStatus, listRoles, auditLog, getSettings, updateSettings, report };
