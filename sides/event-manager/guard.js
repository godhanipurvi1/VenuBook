const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

// Only users with a row in event_managers get through.
function requireEventManager(req, _res, next) {
  if (!req.user) throw new AppError(401, 'Sign in first.');
  const row = db.prepare('SELECT 1 FROM event_managers WHERE user_id = ?').get(req.user.id);
  if (!row) throw new AppError(403, 'Event Manager access only.');
  next();
}

module.exports = { requireEventManager };
