const router = require('express').Router();
const { requireStaff } = require('./guard');
const svc = require('./service');

router.use(requireStaff);
router.get('/recent', (_req, res) => res.json(svc.recent()));
router.get('/bookings/:ref', (req, res) => res.json(svc.find(req.params.ref)));
router.post('/bookings/:ref/checkin', (req, res) => res.json(svc.checkIn(req.user.id, req.params.ref)));

module.exports = router;
