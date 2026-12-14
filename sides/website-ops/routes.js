const router = require('express').Router();
const { requireRole } = require('../../src/middleware/auth');
const ops = require('./service');

// Every ops route needs a logged-in admin. Permissions are checked in service.js.
router.use(requireRole('admin'));

router.get('/me', (req, res) => res.json(ops.me(req.user)));
router.get('/dashboard', (_req, res) => res.json(ops.dashboard()));

router.get('/organisers', (_req, res) => res.json(ops.listApplications()));
router.post('/organisers/:id/status', (req, res) => {
  ops.setApplicationStatus(req.user, Number(req.params.id), req.body && req.body.status);
  res.json({ ok: true });
});

router.get('/bookings', (_req, res) => res.json(ops.listBookings()));
router.post('/bookings/:id/refund', (req, res) => {
  ops.requestRefund(req.user, Number(req.params.id));
  res.status(201).json({ ok: true });
});
router.post('/bookings/:id/refund-decision', (req, res) => {
  ops.decideRefund(req.user, Number(req.params.id), !!(req.body && req.body.approve === true));
  res.json({ ok: true });
});

router.get('/events', (_req, res) => res.json(ops.listEvents()));

router.get('/faq/draft', (_req, res) => res.json(ops.getFaqDraft()));
router.put('/faq/draft', (req, res) => {
  ops.saveFaqDraft(req.user, req.body && req.body.items);
  res.json({ ok: true });
});
router.post('/faq/publish', (req, res) => {
  ops.publishFaq(req.user);
  res.json({ ok: true });
});

router.get('/activity', (req, res) => res.json(ops.activity(req.user)));

module.exports = router;
