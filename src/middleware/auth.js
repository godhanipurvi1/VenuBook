const jwt = require('jsonwebtoken');
const config = require('../config');
const { getPublicUser } = require('../services/authService');
const { AppError } = require('../utils/errors');
const db = require('../db');

// Reads the session cookie on every API request and sets req.user (or null).
function attachUser(req, _res, next) {
  req.user = null;
  const token = req.cookies && req.cookies[config.cookieName];
  if (token) {
    try {
      const payload = jwt.verify(token, config.jwtSecret);
      req.user = getPublicUser(payload.sub);
    } catch (_) {
      req.user = null;
    }
  }
  next();
}

function requireAuth(req, _res, next) {
  if (!req.user) return next(new AppError(401, 'Log in to continue.'));
  next();
}

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'Log in to continue.'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'Staff only.'));
    next();
  };
}

// Only accounts with a row in the sponsors table may use sponsor routes.
function requireSponsor(req, _res, next) {
  if (!req.user) return next(new AppError(401, 'Log in to continue.'));
  const row = db.prepare('SELECT 1 FROM sponsors WHERE user_id = ?').get(req.user.id);
  if (!row) return next(new AppError(403, 'Sponsor accounts only.'));
  next();
}

module.exports = { attachUser, requireAuth, requireRole, requireSponsor };