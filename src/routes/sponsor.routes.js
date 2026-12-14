const router = require('express').Router();
const db = require('../db');
const { requireAuth, requireSponsor } = require('../middleware/auth');
const { AppError } = require('../utils/errors');

const ALLOWED_DOCS = ['GST registration', 'Company registration', 'Company brochure'];
const text = (v, max) => String(v == null ? '' : v).trim().slice(0, max);

function docsOf(raw) {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
}

function profileOf(userId) {
  const r = db.prepare(
    'SELECT company_name, category, website, email, phone, city, description, docs FROM sponsors WHERE user_id = ?'
  ).get(userId);
  if (!r) return null;
  return {
    name: r.company_name, category: r.category, website: r.website, email: r.email,
    phone: r.phone, city: r.city, description: r.description, docs: docsOf(r.docs),
  };
}

// A signed-in customer turns their own account into a sponsor account.
router.post('/join', requireAuth, (req, res) => {
  if (req.user.is_guest) throw new AppError(403, 'Create an account first.');
  if (req.user.role !== 'customer') throw new AppError(403, 'Staff and admin accounts cannot become sponsors.');
  const company = text(req.body && req.body.company, 120);
  if (!company) throw new AppError(400, 'Enter your company name.');
  db.prepare('INSERT OR IGNORE INTO sponsors (user_id, company_name, email, created_at) VALUES (?, ?, ?, ?)')
    .run(req.user.id, company, req.user.email, Date.now());
  res.status(201).json({ profile: profileOf(req.user.id) });
});

router.get('/me', requireSponsor, (req, res) => res.json({ profile: profileOf(req.user.id) }));

router.patch('/profile', requireSponsor, (req, res) => {
  const b = req.body || {};
  const name = text(b.name, 120);
  if (!name) throw new AppError(400, 'Enter your company name.');
  db.prepare(
    'UPDATE sponsors SET company_name = ?, category = ?, website = ?, email = ?, phone = ?, city = ?, description = ? WHERE user_id = ?'
  ).run(name, text(b.category, 80), text(b.website, 200), text(b.email, 120), text(b.phone, 40), text(b.city, 80), text(b.description, 1000), req.user.id);
  res.json({ profile: profileOf(req.user.id) });
});

router.post('/documents', requireSponsor, (req, res) => {
  const wanted = Array.isArray(req.body && req.body.docs) ? req.body.docs : [];
  const docs = ALLOWED_DOCS.filter(d => wanted.includes(d));
  db.prepare('UPDATE sponsors SET docs = ? WHERE user_id = ?').run(JSON.stringify(docs), req.user.id);
  res.json({ profile: profileOf(req.user.id) });
});

router.use(require('../../sides/sponsor/routes'));
module.exports = router;
