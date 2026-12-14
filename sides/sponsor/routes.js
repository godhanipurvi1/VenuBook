const router = require('express').Router();
const { requireSponsor } = require('../../src/middleware/auth');
const svc = require('./service');

// Every route here needs a sponsor account. Each query only reads the signed-in sponsor's rows.
router.get('/dashboard', requireSponsor, (req, res) => res.json(svc.dashboard(req.user.id)));
router.get('/opportunities', requireSponsor, (_req, res) => res.json(svc.opportunities()));

router.get('/campaigns', requireSponsor, (req, res) => res.json(svc.listCampaigns(req.user.id)));
router.post('/campaigns', requireSponsor, (req, res) => {
  svc.createCampaign(req.user.id, req.body || {});
  res.status(201).json({ ok: true });
});

router.get('/messages', requireSponsor, (req, res) => res.json(svc.listMessages(req.user.id)));
router.post('/messages', requireSponsor, (req, res) => {
  svc.sendMessage(req.user.id, req.body || {});
  res.status(201).json({ ok: true });
});
router.post('/messages/:id/read', requireSponsor, (req, res) => {
  svc.markRead(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});

router.get('/support', requireSponsor, (req, res) => res.json(svc.listSupport(req.user.id)));
router.post('/support', requireSponsor, (req, res) => {
  svc.createSupport(req.user.id, req.body || {});
  res.status(201).json({ ok: true });
});

router.get('/assets', requireSponsor, (req, res) => res.json(svc.listAssets(req.user.id)));
router.post('/assets', requireSponsor, (req, res) => {
  svc.addAsset(req.user.id, req.body || {});
  res.status(201).json({ ok: true });
});

module.exports = router;
