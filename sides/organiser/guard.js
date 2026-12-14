const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

// Only users with a row in the organisers table (an approved application) get through.
function requireOrganiser(req, _res, next) {
  if (!req.user) throw new AppError(401, 'Sign in first.');
  const row = db.prepare('SELECT 1 FROM organisers WHERE user_id = ?').get(req.user.id);
  if (!row) throw new AppError(403, 'Organiser access only.');
  next();
}

module.exports = { requireOrganiser };
