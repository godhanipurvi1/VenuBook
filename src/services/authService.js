const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const config = require('../config');
const db = require('../db');
const sessions = require('./sessionService');
const { str, isEmail } = require('../utils/validate');

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RESET_TTL_MS = 30 * 60 * 1000;
const LOCK_AFTER = 5;
const LOCK_MS = 15 * 60 * 1000;

const now = () => Date.now();
const sha = value => crypto.createHash('sha256').update(String(value)).digest('hex');
const fail = (status, code, message) => Object.assign(new (require('../utils/errors').AppError)(status, message), { code });

// Never return password_hash to the client.
const getPublicUser = id =>
  db.prepare('SELECT id, name, email, phone, role, is_guest FROM users WHERE id = ?').get(id) || null;

const passwordOf = body => (typeof body.password === 'string' ? body.password : '');

// ---- Validation ----

// 8 to 72 characters, at least one letter and one number.
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

function checkPassword(password) {
  if (!PASSWORD_RULE.test(password)) {
    throw fail(400, 'WEAK_PASSWORD', 'Password needs 8 to 72 characters, with at least one letter and one number.');
  }
}

function cleanEmail(value) {
  const email = str(value, 254).toLowerCase();
  if (!isEmail(email)) throw fail(400, 'INVALID_EMAIL', 'Enter a valid email address.');
  return email;
}

// ---- Failed-login lockout (in memory; resets when the server restarts) ----

const failures = new Map(); // email -> { count, lockedUntil }

function assertNotLocked(email) {
  const entry = failures.get(email);
  if (entry && entry.lockedUntil > now()) {
    throw fail(429, 'ACCOUNT_LOCKED', 'Too many failed attempts. Try again in 15 minutes.');
  }
}

function recordFailure(email) {
  const entry = failures.get(email) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= LOCK_AFTER) {
    entry.count = 0;
    entry.lockedUntil = now() + LOCK_MS;
  }
  failures.set(email, entry);
}

// ---- Email and password ----

function register(body) {
  const name = str(body.name, 80);
  if (!name) throw fail(400, 'NAME_REQUIRED', 'Add your full name.');
  const email = cleanEmail(body.email);
  const password = passwordOf(body);
  checkPassword(password);

  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw fail(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
  }

  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .run(name, email, bcrypt.hashSync(password, 10), now());
  return getPublicUser(result.lastInsertRowid);
}

function login(body) {
  const email = cleanEmail(body.email);
  const password = passwordOf(body);
  if (!password) throw fail(400, 'PASSWORD_REQUIRED', 'Enter your password.');
  assertNotLocked(email);

  const row = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email);
  // Google and guest accounts have no password, so they cannot log in this way.
  if (!row || !row.password_hash || !bcrypt.compareSync(password, row.password_hash)) {
    recordFailure(email);
    throw fail(401, 'BAD_CREDENTIALS', 'Email or password is incorrect.');
  }
  if (db.prepare('SELECT status FROM users WHERE id = ?').get(row.id)?.status === 'suspended') {
    throw fail(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended. Contact support.');
  }
  failures.delete(email);
  return getPublicUser(row.id);
}

// ---- Email OTP ----

function requestOtp(value) {
  const email = cleanEmail(value);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  db.prepare(`
    INSERT INTO otp_codes (email, code_hash, expires_at, attempts, created_at)
    VALUES (?, ?, ?, 0, ?)
    ON CONFLICT(email) DO UPDATE SET
      code_hash = excluded.code_hash,
      expires_at = excluded.expires_at,
      attempts = 0,
      created_at = excluded.created_at
  `).run(email, sha(code), now() + OTP_TTL_MS, now());

  // Development only: replace with an email sender before going live.
  console.log(`[auth] OTP for ${email}: ${code}`);
}

function verifyOtp(value, code) {
  const email = cleanEmail(value);
  if (!/^\d{6}$/.test(String(code || ''))) throw fail(400, 'INVALID_CODE', 'Enter the 6-digit code.');

  const row = db.prepare('SELECT * FROM otp_codes WHERE email = ?').get(email);
  if (!row || row.expires_at < now()) {
    throw fail(400, 'CODE_EXPIRED', 'This code has expired. Request a new one.');
  }
  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    throw fail(429, 'TOO_MANY_ATTEMPTS', 'Too many wrong attempts. Request a new code.');
  }
  if (sha(code) !== row.code_hash) {
    db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE email = ?').run(email);
    throw fail(400, 'WRONG_CODE', 'That code is incorrect.');
  }

  db.prepare('DELETE FROM otp_codes WHERE email = ?').run(email);

  let user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!user) {
    const result = db
      .prepare("INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, '', ?)")
      .run(email.split('@')[0], email, now());
    user = { id: result.lastInsertRowid };
  }
  return getPublicUser(user.id);
}

// ---- Forgot password ----

// Always succeeds from the caller's point of view, so emails cannot be probed.
function requestPasswordReset(value) {
  const email = cleanEmail(value);
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!user) return;

  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(sha(token), user.id, now() + RESET_TTL_MS, now());

  // Development only: replace with an email containing this link.
  console.log(`[auth] reset link for ${email}: http://localhost:3000/#/reset?token=${token}`);
}

function resetPassword(token, password) {
  if (typeof token !== 'string' || !token) throw fail(400, 'INVALID_TOKEN', 'This reset link is invalid.');
  checkPassword(String(password || ''));

  const row = db.prepare('SELECT * FROM password_resets WHERE token_hash = ?').get(sha(token));
  if (!row || row.used_at || row.expires_at < now()) {
    throw fail(400, 'INVALID_TOKEN', 'This reset link is invalid or has expired.');
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), row.user_id);
  db.prepare('UPDATE password_resets SET used_at = ? WHERE user_id = ?').run(now(), row.user_id);
  // A reset means someone may have had the old password, so sign out every device.
  sessions.revokeAllForUser(row.user_id);

  const user = getPublicUser(row.user_id);
  failures.delete(user.email);
  return user;
}

// ---- Guest ----

function createGuest() {
  const id = crypto.randomBytes(6).toString('hex');
  const result = db
    .prepare("INSERT INTO users (name, email, password_hash, is_guest, created_at) VALUES ('Guest', ?, '', 1, ?)")
    .run(`guest-${id}@guest.local`, now());
  return getPublicUser(result.lastInsertRowid);
}

// ---- Tokens ----

// The token names a session (sid). Without a live session row, the token is useless.
function signToken(user, sid) {
  return jwt.sign({ sub: user.id, sid }, config.jwtSecret, { expiresIn: `${config.sessionDays}d` });
}

module.exports = {
  getPublicUser,
  register,
  login,
  requestOtp,
  verifyOtp,
  requestPasswordReset,
  resetPassword,
  createGuest,
  signToken,
};
