const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const account = require('../services/accountService');
const bookings = require('../services/bookingService');

// Everything below requires a logged-in user.
router.use(requireAuth);

router.patch('/profile', (req, res) => {
  res.json({ user: account.updateProfile(req.user.id, req.body || {}) });
});

router.get('/dashboard', (req, res) => res.json(account.dashboard(req.user)));

router.get('/favourites', (req, res) => res.json(account.listFavourites(req.user.id)));

router.get('/notifications', (req, res) => res.json(account.notifications(req.user)));

router.post('/notifications/read', (req, res) => {
  account.markNotificationsRead(req.user.id);
  res.json({ ok: true });
});

router.get('/payments', (req, res) => res.json(bookings.listForUser(req.user.id)));

module.exports = router;