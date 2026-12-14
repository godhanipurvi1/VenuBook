const router = require('express').Router();
const { requireOrganiser } = require('./guard');
const svc = require('./service');

router.use(requireOrganiser);

router.get('/dashboard', (req, res) => res.json(svc.dashboard(req.user.id)));
router.get('/events', (req, res) => res.json(svc.listEvents(req.user.id)));

module.exports = router;
