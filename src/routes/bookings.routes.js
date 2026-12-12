const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const bookings = require('../services/bookingService');

// Price preview for checkout. Works logged out, but first-booking coupons need a login.
router.post('/quote', (req, res) => {
  const { eventId, qty, coupon } = req.body || {};
  res.json(bookings.quote({ eventId, qty, coupon, userId: req.user?.id }));
});

router.get('/', requireAuth, (req, res) => res.json(bookings.listForUser(req.user.id)));

router.post('/', requireAuth, (req, res) => {
  res.status(201).json({ booking: bookings.create(req.user, req.body || {}) });
});

router.get('/:ref', requireAuth, (req, res) => {
  res.json({ booking: bookings.getForUser(req.user.id, req.params.ref) });
});

router.post('/:ref/cancel', requireAuth, (req, res) => {
  res.json({ booking: bookings.cancel(req.user.id, req.params.ref) });
});

// Staff only: scan or type a booking reference at the gate.
router.post('/checkin', requireRole('staff', 'admin'), (req, res) => {
  res.json(bookings.checkIn((req.body || {}).ref));
});

module.exports = router;