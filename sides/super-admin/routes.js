const router = require('express').Router();
const svc = require('./service');
const data = require('./data');
const { requireRole } = require('../../src/middleware/auth');

router.use(requireRole('admin'));

router.get('/dashboard', (_req, res) => res.json(data.dashboard()));

router.get('/users', (req, res) => res.json(svc.listUsers(req.query)));
router.post('/users', (req, res) => res.status(201).json(svc.createUser(req.user.id, req.body)));
router.get('/users/:id', (req, res) => res.json(svc.requireUser(req.params.id)));
router.patch('/users/:id', (req, res) => res.json(svc.updateUser(req.user.id, req.params.id, req.body)));
router.patch('/users/:id/role', (req, res) => res.json(svc.setRole(req.user.id, req.params.id, (req.body || {}).role)));
router.patch('/users/:id/status', (req, res) => res.json(svc.setStatus(req.user.id, req.params.id, (req.body || {}).status)));

router.get('/applications', (_req, res) => res.json(data.listApplications()));
router.patch('/applications/:id', (req, res) => res.json(data.setApplicationStatus(req.user.id, req.params.id, (req.body || {}).status)));

router.get('/bookings', (_req, res) => res.json(data.listBookings()));
router.get('/events', (_req, res) => res.json(data.listEvents()));
router.get('/checkins', (_req, res) => res.json(data.listCheckins()));

router.get('/coupons', (_req, res) => res.json(data.listCoupons()));
router.post('/coupons', (req, res) => res.status(201).json(data.createCoupon(req.user.id, req.body || {})));
router.patch('/coupons/:code', (req, res) => res.json(data.updateCoupon(req.user.id, req.params.code, req.body || {})));
router.delete('/coupons/:code', (req, res) => res.json(data.deleteCoupon(req.user.id, req.params.code)));

router.get('/roles', (_req, res) => res.json(svc.listRoles()));
router.get('/audit-log', (req, res) => res.json(svc.auditLog(req.query)));
router.get('/settings', (_req, res) => res.json(svc.getSettings()));
router.patch('/settings', (req, res) => res.json(svc.updateSettings(req.user.id, req.body)));
router.get('/reports', (req, res) => res.json(svc.report(req.query)));

router.use(require('./approvals'));
router.use(require('./payouts'));

module.exports = router;
