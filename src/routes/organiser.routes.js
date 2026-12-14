const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const content = require('../services/contentService');

router.use(requireAuth);

router.get('/mine', (req, res) => res.json({ application: content.latestApplication(req.user.id) }));

router.post('/', (req, res) => {
  res.status(201).json({ application: content.submitOrganiser(req.user, req.body || {}) });
});

router.use(require('../../sides/organiser/routes'));

module.exports = router;
