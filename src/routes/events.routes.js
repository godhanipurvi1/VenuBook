const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const events = require('../services/eventService');
const { toInt } = require('../utils/validate');

router.get('/', (req, res) => res.json(events.listEvents(req.query)));

router.get('/:id', (req, res) => res.json(events.getDetail(toInt(req.params.id), req.user?.id)));

router.post('/:id/reviews', requireAuth, (req, res) => {
  const reviews = events.addReview(req.user, toInt(req.params.id), req.body || {});
  res.status(201).json({ reviews });
});

router.post('/:id/favourite', requireAuth, (req, res) => {
  events.setFlag('favourites', req.user.id, toInt(req.params.id), true);
  res.json({ ok: true });
});

router.delete('/:id/favourite', requireAuth, (req, res) => {
  events.setFlag('favourites', req.user.id, toInt(req.params.id), false);
  res.json({ ok: true });
});

router.post('/:id/reminder', requireAuth, (req, res) => {
  events.setFlag('reminders', req.user.id, toInt(req.params.id), true);
  res.json({ ok: true });
});

router.delete('/:id/reminder', requireAuth, (req, res) => {
  events.setFlag('reminders', req.user.id, toInt(req.params.id), false);
  res.json({ ok: true });
});

module.exports = router;