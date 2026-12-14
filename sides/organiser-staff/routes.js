const router = require('express').Router();
const { requireOrganiserStaff } = require('./guard');
const svc = require('./service');

router.use(requireOrganiserStaff);
router.get('/summary', (req, res) => res.json(svc.summary(req.user.id)));
router.get('/tasks', (req, res) => res.json(svc.list(req.user.id)));
router.get('/tasks/:id', (req, res) => res.json(svc.get(req.user.id, req.params.id)));
router.put('/tasks/:id/status', (req, res) => res.json(svc.setStatus(req.user.id, req.params.id, String((req.body || {}).status || ''))));

module.exports = router;
