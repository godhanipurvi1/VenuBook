const router = require('express').Router();
const { requireOrganiser } = require('./guard');
const svc = require('./service');
const fin = require('./finance');
const act = require('./activity');
const tsk = require('./tasks');
const prof = require('./profile');
const mgr = require('./managers');

router.use(requireOrganiser);

const id = (req) => Number(req.params.id);

router.get('/dashboard', (req, res) => {
  const d = svc.dashboard(req.user.id);
  const f = fin.summary(req.user.id);
  res.json(Object.assign(d, { grossBookingValue: f.gross, platformCommission: f.commission, availableBalance: f.availableBalance }));
});
router.get('/events', (req, res) => res.json(svc.listEvents(req.user.id)));
router.post('/events', (req, res) => res.status(201).json({ event: svc.createDraft(req.user.id, req.body || {}) }));
router.patch('/events/:id', (req, res) => res.json({ event: svc.updateDraft(req.user.id, id(req), req.body || {}) }));
router.post('/events/:id/submit', (req, res) => res.json({ event: svc.submitForApproval(req.user.id, id(req)) }));
router.post('/events/:id/pause', (req, res) => res.json({ event: svc.pauseSales(req.user.id, id(req)) }));
router.post('/events/:id/resume', (req, res) => res.json({ event: svc.resumeSales(req.user.id, id(req)) }));
router.post('/events/:id/archive', (req, res) => res.json({ event: svc.archiveEvent(req.user.id, id(req)) }));
router.post('/events/:id/duplicate', (req, res) => res.status(201).json({ event: svc.duplicateEvent(req.user.id, id(req)) }));

router.get('/bookings', (req, res) => res.json(fin.listBookings(req.user.id, req.query.eventId)));
router.get('/finance', (req, res) => res.json(fin.overview(req.user.id)));
router.put('/payout-account', (req, res) => res.json({ account: fin.saveAccount(req.user.id, req.body || {}) }));
router.post('/payouts', (req, res) => res.status(201).json({ payout: fin.requestPayout(req.user.id, req.body || {}) }));

router.get('/profile', (req, res) => res.json(prof.get(req.user.id)));
router.put('/profile', (req, res) => res.json({ profile: prof.save(req.user.id, req.body || {}) }));

router.get('/managers', (req, res) => res.json(mgr.overview(req.user.id)));
router.put('/managers/:id/assignments', (req, res) => res.json(mgr.save(req.user.id, req.params.id, req.body || {})));

router.get('/activity', (req, res) => res.json(act.list(req.user.id)));

router.get('/tasks', (req, res) => res.json(tsk.overview(req.user.id)));
router.post('/tasks', (req, res) => res.status(201).json(tsk.create(req.user.id, req.body || {})));

module.exports = router;
