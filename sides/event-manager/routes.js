const router = require('express').Router();
const { requireEventManager } = require('./guard');
const svc = require('./service');

router.use(requireEventManager);
router.get('/events', (req, res) => res.json(svc.listAssigned(req.user.id)));
router.get('/events/:id', (req, res) => res.json(svc.getAssigned(req.user.id, req.params.id)));

router.get('/profile', (req, res) => res.json(svc.profile(req.user.id)));

module.exports = router;
