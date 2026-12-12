const jwt = require('jsonwebtoken');
const config = require('../config');
const { getPublicUser } = require('../services/authService');
const { AppError } = require('../utils/errors');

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

module.exports = { attachUser, requireAuth, requireRole };