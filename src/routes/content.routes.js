const router = require('express').Router();
const content = require('../services/contentService');
const events = require('../services/eventService');

router.get('/meta', (_req, res) => res.json(events.meta()));

router.get('/faq', (_req, res) => res.json(content.faqs()));

router.post('/contact', (req, res) => {
  content.sendContact(req.body || {});
  res.status(201).json({ ok: true });
});

router.post('/newsletter', (req, res) => {
  content.subscribe(req.body || {});
  res.status(201).json({ ok: true });
});

module.exports = router;