const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const config = require('../config');
const auth = require('../services/authService');

// Limits password guessing and reset spam per IP address.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in 15 minutes.' },
});

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: config.env === 'production',
  maxAge: config.sessionDays * 24 * 60 * 60 * 1000,
  path: '/',
});

router.get('/me', (req, res) => res.json({ user: req.user }));

router.post('/register', limiter, (req, res) => {
  const user = auth.register(req.body || {});
  res.cookie(config.cookieName, auth.signToken(user), cookieOptions()).status(201).json({ user });
});

router.post('/login', limiter, (req, res) => {
  const user = auth.login(req.body || {});
  res.cookie(config.cookieName, auth.signToken(user), cookieOptions()).json({ user });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(config.cookieName, { path: '/' });
  res.json({ ok: true });
});

router.post('/forgot', limiter, (req, res) => {
  auth.requestPasswordReset((req.body || {}).email);
  res.status(202).json({ ok: true });
});

module.exports = router;