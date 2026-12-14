const router = require('express').Router();
const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');
require('../organiser/finance'); // makes sure the payout tables exist

function audit(actorId, action, id, details) {
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(actorId, action, 'payout', String(id), JSON.stringify(details || {}), Date.now());
}

function list() {
  return db.prepare(`
    SELECT p.id, p.amount, p.status, p.account_holder AS holder, p.bank, p.account_last4 AS last4, p.note,
           p.requested_at AS requestedAt, p.decided_at AS decidedAt,
           (SELECT o.org_name FROM organisers o WHERE o.user_id = p.user_id) AS organiser
    FROM payout_requests p
    ORDER BY CASE p.status WHEN 'Requested' THEN 0 ELSE 1 END, p.requested_at DESC LIMIT 200`).all();
}

function decide(actorId, rawId, toStatus, note, action) {
  const id = Number(rawId);
  if (!Number.isInteger(id)) throw new AppError(400, 'Invalid payout id.');
  const p = db.prepare('SELECT id, amount, status FROM payout_requests WHERE id = ?').get(id);
  if (!p) throw new AppError(404, 'Payout request not found.');
  const res = db.prepare("UPDATE payout_requests SET status = ?, note = ?, decided_by = ?, decided_at = ? WHERE id = ? AND status = 'Requested'")
    .run(toStatus, note, actorId, Date.now(), id);
  if (res.changes !== 1) throw new AppError(409, 'Only requested payouts can be approved or rejected.');
  audit(actorId, action, id, { amount: p.amount, to: toStatus, note });
  return db.prepare('SELECT id, amount, status, note FROM payout_requests WHERE id = ?').get(id);
}

router.get('/payouts', (_req, res) => res.json(list()));
router.post('/payouts/:id/approve', (req, res) =>
  res.json({ payout: decide(req.user.id, req.params.id, 'Approved', null, 'payout.approve') }));
router.post('/payouts/:id/reject', (req, res) => {
  const reason = String((req.body || {}).reason || '').trim().slice(0, 500);
  if (reason.length < 3) throw new AppError(400, 'Give a reason for rejecting (at least 3 characters).');
  res.json({ payout: decide(req.user.id, req.params.id, 'Rejected', reason, 'payout.reject') });
});

module.exports = router;
