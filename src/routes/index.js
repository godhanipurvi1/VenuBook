const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/events', require('./events.routes'));
router.use('/bookings', require('./bookings.routes'));
router.use('/me', require('./account.routes'));
router.use('/organiser', require('./organiser.routes'));
router.use('/sponsor', require('./sponsor.routes'));
router.use('/', require('./content.routes'));
router.use('/admin', require('../../sides/super-admin/routes'));
router.use('/ops', require('../../sides/website-ops/routes'));
router.use('/manager', require('../../sides/event-manager/routes'));
router.use('/staff', require('../../sides/organiser-staff/routes'));
router.use('/checkin', require('../../sides/checkin-staff/routes'));
router.use('/speaker', require('../../sides/speaker/routes'));

// Unknown API paths get JSON, not an HTML page.
router.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

module.exports = router;
