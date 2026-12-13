const crypto = require('crypto');
const db = require('../db');
const config = require('../config');

const now = () => Date.now();
const LIFETIME_MS = config.sessionDays * 24 * 60 * 60 * 1000;

function createSession(userId, req) {
  const id = crypto.randomBytes(24).toString('hex');
  db.prepare(`
    INSERT INTO sessions (id, user_id, created_at, last_seen_at, expires_at, user_agent, ip)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    now(),
    now(),
    now() + LIFETIME_MS,
    String(req.get('user-agent') || '').slice(0, 255),
    String(req.ip || '').slice(0, 64),
  );
  return id;
}

// Returns the user id for a live session, or null. Also refreshes last_seen_at.
function findLiveSession(id) {
  const row = db
    .prepare('SELECT user_id FROM sessions WHERE id = ? AND revoked_at IS NULL AND expires_at > ?')
    .get(id, now());
  if (!row) return null;
  db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').run(now(), id);
  return row.user_id;
}

function revokeSession(id) {
  db.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').run(now(), id);
}

// Revokes every live session for a user. Pass exceptId to keep the current one.
function revokeAllForUser(userId, exceptId = null) {
  db.prepare(`
    UPDATE sessions SET revoked_at = ?
    WHERE user_id = ? AND revoked_at IS NULL AND id IS NOT ?
  `).run(now(), userId, exceptId);
}

// Returns false when the session does not exist or belongs to someone else.
function revokeOwnSession(userId, id) {
  const result = db
    .prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL')
    .run(now(), id, userId);
  return result.changes > 0;
}

function listSessions(userId, currentId) {
  return db.prepare(`
    SELECT id, created_at, last_seen_at, expires_at, user_agent, ip
    FROM sessions
    WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?
    ORDER BY last_seen_at DESC
  `).all(userId, now()).map(s => ({ ...s, current: s.id === currentId }));
}

module.exports = {
  createSession,
  findLiveSession,
  revokeSession,
  revokeAllForUser,
  revokeOwnSession,
  listSessions,
};
