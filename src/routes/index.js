const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/events', require('./events.routes'));
router.use('/bookings', require('./bookings.routes'));
router.use('/me', require('./account.routes'));
router.use('/organiser', require('./organiser.routes'));
router.use('/', require('./content.routes'));

// Unknown API paths get JSON, not an HTML page.
router.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

module.exports = router;