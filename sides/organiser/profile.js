const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

const TYPES = ['Individual Event Organizer','Event Management Company','Company','Partnership','Private Organization','Nonprofit Organization','Educational Institution','Community Organization','Other'];
const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);

db.exec(`CREATE TABLE IF NOT EXISTS organiser_profiles (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  type       TEXT NOT NULL,
  email      TEXT NOT NULL,
  phone      TEXT NOT NULL DEFAULT '',
  website    TEXT NOT NULL DEFAULT '',
  about      TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
);`);

function get(userId) {
  const row = db.prepare('SELECT name, type, email, phone, website, about FROM organiser_profiles WHERE user_id = ?').get(userId);
  if (row) return { profile: row, types: TYPES };
  const org = db.prepare('SELECT org_name FROM organisers WHERE user_id = ?').get(userId);
  const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId);
  return { profile: { name: org ? org.org_name : '', type: 'Event Management Company', email: user ? user.email : '', phone: '', website: '', about: '' }, types: TYPES };
}

function save(userId, body) {
  const p = {
    name: str(body.name, 120), type: str(body.type, 60), email: str(body.email, 120),
    phone: str(body.phone, 30), website: str(body.website, 200), about: str(body.about, 1000)
  };
  if (!p.name) throw new AppError(400, 'Enter your organization name.');
  if (!TYPES.includes(p.type)) throw new AppError(400, 'Choose a valid organization type.');
  if (!/^\S+@\S+\.\S+$/.test(p.email)) throw new AppError(400, 'Enter a valid business email.');
  if (p.phone && !/^[+\d][\d\s-]{6,19}$/.test(p.phone)) throw new AppError(400, 'Enter a valid phone number.');
  if (p.website && !/^https?:\/\/\S+\.\S+$/.test(p.website)) throw new AppError(400, 'Website must start with http:// or https://');
  db.prepare(`INSERT INTO organiser_profiles (user_id, name, type, email, phone, website, about, updated_at) VALUES (?,?,?,?,?,?,?,?)
              ON CONFLICT(user_id) DO UPDATE SET name=excluded.name, type=excluded.type, email=excluded.email,
              phone=excluded.phone, website=excluded.website, about=excluded.about, updated_at=excluded.updated_at`)
    .run(userId, p.name, p.type, p.email, p.phone, p.website, p.about, Date.now());
  db.prepare('UPDATE organisers SET org_name = ? WHERE user_id = ?').run(p.name, userId);
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(userId, 'profile.update', 'user', String(userId), JSON.stringify({ name: p.name }), Date.now());
  return get(userId).profile;
}

module.exports = { get, save };
