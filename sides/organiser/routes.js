const router = require('express').Router();
const { requireOrganiser } = require('./guard');
const svc = require('./service');

router.use(requireOrganiser);

const id = (req) => Number(req.params.id);

router.get('/dashboard', (req, res) => res.json(svc.dashboard(req.user.id)));
router.get('/events', (req, res) => res.json(svc.listEvents(req.user.id)));
router.post('/events', (req, res) => res.status(201).json({ event: svc.createDraft(req.user.id, req.body || {}) }));
router.patch('/events/:id', (req, res) => res.json({ event: svc.updateDraft(req.user.id, id(req), req.body || {}) }));
router.post('/events/:id/submit', (req, res) => res.json({ event: svc.submitForApproval(req.user.id, id(req)) }));
router.post('/events/:id/pause', (req, res) => res.json({ event: svc.pauseSales(req.user.id, id(req)) }));
router.post('/events/:id/resume', (req, res) => res.json({ event: svc.resumeSales(req.user.id, id(req)) }));
router.post('/events/:id/archive', (req, res) => res.json({ event: svc.archiveEvent(req.user.id, id(req)) }));
router.post('/events/:id/duplicate', (req, res) => res.status(201).json({ event: svc.duplicateEvent(req.user.id, id(req)) }));

module.exports = router;
