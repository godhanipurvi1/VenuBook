const router = require('express').Router();
const { requireEventManager } = require('./guard');
const svc = require('./service');
const ws = require('./workspace');

router.use(requireEventManager);
router.get('/events', (req, res) => res.json(svc.listAssigned(req.user.id)));
router.get('/events/:id', (req, res) => res.json(svc.getAssigned(req.user.id, req.params.id)));

router.get('/profile', (req, res) => res.json(svc.profile(req.user.id)));

const me = (req) => req.user.id;
const body = (req) => req.body || {};
router.get('/events/:id/workspace', (req, res) => res.json(ws.workspace(me(req), req.params.id)));
router.post('/events/:id/agenda', (req, res) => res.status(201).json(ws.addAgenda(me(req), req.params.id, body(req))));
router.delete('/events/:id/agenda/:item', (req, res) => res.json(ws.removeItem('agenda', me(req), req.params.id, req.params.item)));
router.post('/events/:id/tasks', (req, res) => res.status(201).json(ws.addTask(me(req), req.params.id, body(req))));
router.put('/events/:id/tasks/:item/status', (req, res) => res.json(ws.setTaskStatus(me(req), req.params.id, req.params.item, String(body(req).status || ''))));
router.delete('/events/:id/tasks/:item', (req, res) => res.json(ws.removeItem('tasks', me(req), req.params.id, req.params.item)));
router.post('/events/:id/team', (req, res) => res.status(201).json(ws.addTeam(me(req), req.params.id, body(req))));
router.delete('/events/:id/team/:item', (req, res) => res.json(ws.removeItem('team', me(req), req.params.id, req.params.item)));
router.post('/events/:id/staff', (req, res) => res.status(201).json(ws.addStaff(me(req), req.params.id, body(req))));
router.delete('/events/:id/staff/:item', (req, res) => res.json(ws.removeItem('staff', me(req), req.params.id, req.params.item)));
router.post('/events/:id/incidents', (req, res) => res.status(201).json(ws.addIncident(me(req), req.params.id, body(req))));
router.put('/events/:id/incidents/:item/status', (req, res) => res.json(ws.setIncidentStatus(me(req), req.params.id, req.params.item, String(body(req).status || ''))));
router.post('/events/:id/changes', (req, res) => res.status(201).json(ws.addChange(me(req), req.params.id, body(req))));
router.post('/events/:id/closure', (req, res) => res.status(201).json(ws.submitClosure(me(req), req.params.id, body(req))));

module.exports = router;
