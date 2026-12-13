const router = require('express').Router();
const svc = require('./service');
const { requireRole } = require('../../src/middleware/auth');

router.use(requireRole('admin'));

router.get('/dashboard', (req, res) => res.json(svc.dashboard()));
router.get('/users', (req, res) => res.json(svc.listUsers(req.query)));
router.post('/users', (req, res) => res.status(201).json(svc.createUser(req.user.id, req.body)));
router.get('/users/:id', (req, res) => res.json(svc.getUser(req.params.id)));
router.patch('/users/:id', (req, res) => res.json(svc.updateUser(req.user.id, req.params.id, req.body)));
router.patch('/users/:id/role', (req, res) => res.json(svc.setRole(req.user.id, req.params.id, req.body.role)));
router.patch('/users/:id/status', (req, res) => res.json(svc.setStatus(req.user.id, req.params.id, req.body.status)));
router.get('/roles', (_req, res) => res.json(svc.listRoles()));
router.get('/audit-log', (req, res) => res.json(svc.auditLog(req.query)));
router.get('/settings', (_req, res) => res.json(svc.getSettings()));
router.patch('/settings', (req, res) => res.json(svc.updateSettings(req.user.id, req.body)));
router.get('/reports', (req, res) => res.json(svc.report(req.query)));

module.exports = router;
