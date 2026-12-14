const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');
require('../organiser/tasks'); // makes sure the tables exist

function requireOrganiserStaff(req, _res, next) {
  if (!req.user) throw new AppError(401, 'Sign in first.');
  const row = db.prepare('SELECT 1 FROM organiser_staff WHERE user_id = ?').get(req.user.id);
  if (!row) throw new AppError(403, 'Organizer staff access only.');
  next();
}

module.exports = { requireOrganiserStaff };
