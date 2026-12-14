const db = require('../db');
const { AppError } = require('../utils/errors');

const STATUSES = ['Under review', 'Approved', 'Rejected'];

// Changes an application's status and keeps the organisers table in step.
// Callers do their own permission check and audit log.
function applyApplicationStatus(applicationId, status) {
  if (!STATUSES.includes(status)) {
    throw new AppError(400, 'Status must be Under review, Approved or Rejected.');
  }
  const id = Number(applicationId);

  const run = db.transaction(() => {
    const row = db.prepare('SELECT id, user_id, org, status FROM organiser_applications WHERE id = ?').get(id);
    if (!row) throw new AppError(404, 'Application not found.');
    if (status === 'Approved' && !row.user_id) {
      throw new AppError(409, 'This application is not linked to a user account.');
    }

    db.prepare('UPDATE organiser_applications SET status = ? WHERE id = ?').run(status, id);

    if (row.user_id) {
      if (status === 'Approved') {
        db.prepare('INSERT OR IGNORE INTO organisers (user_id, org_name, created_at) VALUES (?, ?, ?)')
          .run(row.user_id, row.org, Date.now());
      } else {
        // Revoke organiser access unless the user has another approved application.
        const stillApproved = db.prepare(
          "SELECT 1 FROM organiser_applications WHERE user_id = ? AND status = 'Approved' LIMIT 1"
        ).get(row.user_id);
        if (!stillApproved) {
          db.prepare('DELETE FROM organisers WHERE user_id = ?').run(row.user_id);
        }
      }
    }

    return { id, org: row.org, from: row.status, to: status };
  });

  return run();
}

module.exports = { applyApplicationStatus, STATUSES };
