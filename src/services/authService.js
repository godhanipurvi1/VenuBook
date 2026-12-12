const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const { AppError } = require('../utils/errors');
const { str, isEmail } = require('../utils/validate');

// Never return password_hash to the client. Pick columns explicitly.
const getPublicUser = id =>
  db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(id) || null;

const passwordOf = body => (typeof body.password === 'string' ? body.password : '');

function register(body) {
  const name = str(body.name, 80);
  const email = str(body.email, 254).toLowerCase();
  const password = passwordOf(body);

  if (!name) throw new AppError(400, 'Add your full name.');
  if (!isEmail(email)) throw new AppError(400, 'Enter a valid email address.');
  if (password.length < 8 || password.length > 72) {
    throw new AppError(400, 'Password must be 8 to 72 characters.');
  }
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .run(name, email, bcrypt.hashSync(password, 10), Date.now());

  return getPublicUser(result.lastInsertRowid);
}

function login(body) {
  const email = str(body.email, 254).toLowerCase();
  const password = passwordOf(body);
  if (password.length < 8) throw new AppError(400, 'Password must be at least 8 characters.');

  const row = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    throw new AppError(401, 'Email or password is incorrect.');
  }
  return getPublicUser(row.id);
}

function signToken(user) {
  return jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: `${config.sessionDays}d` });
}

function requestPasswordReset(email) {
  const clean = str(email, 254).toLowerCase();
  if (!isEmail(clean)) throw new AppError(400, 'Enter a valid email address.');
  // Demo only. A production build would store a single-use token and email a link.
  // The response is the same whether or not the account exists, so emails cannot be probed.
  console.log(`[auth] password reset requested for ${clean}`);
}

module.exports = { getPublicUser, register, login, signToken, requestPasswordReset };