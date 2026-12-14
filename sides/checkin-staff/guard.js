const { AppError } = require('../../src/utils/errors');

function requireStaff(req, _res, next) {
  if (!req.user) throw new AppError(401, 'Sign in first.');
  if (req.user.role !== 'staff') throw new AppError(403, 'Check-in staff access only.');
  next();
}

module.exports = { requireStaff };
