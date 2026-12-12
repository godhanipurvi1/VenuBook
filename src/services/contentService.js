const db = require('../db');
const { AppError } = require('../utils/errors');
const { str, isEmail } = require('../utils/validate');

function sendContact(body = {}) {
  const name = str(body.name, 80);
  const email = str(body.email, 254).toLowerCase();
  const topic = str(body.topic, 60) || 'Something else';
  const message = str(body.message, 2000);

  if (!name) throw new AppError(400, 'Add your name.');
  if (!isEmail(email)) throw new AppError(400, 'Enter a valid email address.');
  if (!message) throw new AppError(400, 'Write a message.');

  db.prepare('INSERT INTO contact_messages (name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, topic, message, Date.now());
}

function subscribe(body = {}) {
  const email = str(body.email, 254).toLowerCase();
  if (!isEmail(email)) throw new AppError(400, 'Enter a valid email address.');
  db.prepare('INSERT OR IGNORE INTO subscribers (email, created_at) VALUES (?, ?)').run(email, Date.now());
}

const faqs = () => db.prepare('SELECT question, answer FROM faqs ORDER BY position').all();

const mapApplication = a => ({
  id: a.id,
  org: a.org,
  contactName: a.contact_name,
  email: a.email,
  orgType: a.org_type,
  website: a.website,
  about: a.about,
  status: a.status,
  createdAt: a.created_at,
});

function latestApplication(userId) {
  const row = db.prepare('SELECT * FROM organiser_applications WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(userId);
  return row ? mapApplication(row) : null;
}

function submitOrganiser(user, body = {}) {
  const org = str(body.org, 120);
  const contactName = str(body.name, 80);
  const email = str(body.email, 254).toLowerCase();
  const orgType = str(body.type, 60) || 'Company';
  const website = str(body.site, 200);
  const about = str(body.about, 2000);

  if (!org || !contactName) throw new AppError(400, 'Add your organisation and contact name.');
  if (!isEmail(email)) throw new AppError(400, 'Enter a valid email address.');
  if (about.length < 20) throw new AppError(400, 'Describe your events in at least 20 characters.');
  if (latestApplication(user.id)) throw new AppError(409, 'You already have an application under review.');

  db.prepare(`INSERT INTO organiser_applications
                (user_id, org, contact_name, email, org_type, website, about, status, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, 'Under review', ?)`)
    .run(user.id, org, contactName, email, orgType, website, about, Date.now());

  return latestApplication(user.id);
}

module.exports = { sendContact, subscribe, faqs, latestApplication, submitOrganiser };