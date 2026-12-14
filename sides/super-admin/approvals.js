const router = require('express').Router();
const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');
const { ensureEventColumns } = require('../organiser/migrate');
ensureEventColumns();

function audit(actorId, action, id, details) {
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(actorId, action, 'event', String(id), JSON.stringify(details || {}), Date.now());
}

function listPending() {
  return db.prepare(`
    SELECT e.id, e.title, e.category, e.city, e.venue, e.event_date AS date, e.event_time AS time,
           e.price, e.seats, e.status, e.organiser_user_id,
           (SELECT o.org_name FROM organisers o WHERE o.user_id = e.organiser_user_id) AS organiser
    FROM events e WHERE e.status = 'Pending approval' ORDER BY e.id`).all();
}

function decide(actorId, rawId, toStatus, reason, action) {
  const id = Number(rawId);
  if (!Number.isInteger(id)) throw new AppError(400, 'Invalid event id.');
  const ev = db.prepare('SELECT id, title, status FROM events WHERE id = ?').get(id);
  if (!ev) throw new AppError(404, 'Event not found.');
  const res = db.prepare("UPDATE events SET status = ?, rejection_reason = ? WHERE id = ? AND status = 'Pending approval'")
    .run(toStatus, reason, id);
  if (res.changes !== 1) throw new AppError(409, 'Only events awaiting approval can be approved or rejected.');
  audit(actorId, action, id, { title: ev.title, from: ev.status, to: toStatus, reason });
  return db.prepare('SELECT id, title, status FROM events WHERE id = ?').get(id);
}

router.get('/events/pending', (_req, res) => res.json(listPending()));
router.post('/events/:id/approve', (req, res) =>
  res.json({ event: decide(req.user.id, req.params.id, 'Published', null, 'event.approve') }));
router.post('/events/:id/reject', (req, res) => {
  const reason = String((req.body || {}).reason || '').trim().slice(0, 500);
  if (reason.length < 3) throw new AppError(400, 'Give a reason for rejecting (at least 3 characters).');
  res.json({ event: decide(req.user.id, req.params.id, 'Draft', reason, 'event.reject') });
});

module.exports = router;
