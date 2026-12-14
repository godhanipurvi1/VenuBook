const router = require('express').Router();
const { requireOrganiser } = require('./guard');
const svc = require('./service');

router.use(requireOrganiser);

router.get('/dashboard', (req, res) => res.json(svc.dashboard(req.user.id)));
router.get('/events', (req, res) => res.json(svc.listEvents(req.user.id)));
router.post('/events', (req, res) => res.status(201).json({ event: svc.createDraft(req.user.id, req.body || {}) }));

router.post('/events/:id/submit', (req, res) =>
  res.json({ event: svc.submitForApproval(req.user.id, Number(req.params.id)) }));

module.exports = router;
