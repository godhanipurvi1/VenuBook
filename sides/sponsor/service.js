const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

const CAMPAIGN_TYPES = ['Event website banner', 'Email newsletter', 'Social post'];
const SUPPORT_CATEGORIES = ['Application', 'Payment', 'Campaign', 'Account', 'Other'];
const PRIORITIES = ['Low', 'Normal', 'High'];
const ASSET_TYPES = ['Company logo', 'Banner', 'Brochure'];

const now = () => Date.now();
const text = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const count = (sql, ...args) => db.prepare(sql).get(...args).n;

function dashboard(userId) {
  return {
    campaignsTotal: count('SELECT COUNT(*) AS n FROM sponsor_campaigns WHERE sponsor_user_id = ?', userId),
    campaignsPending: count("SELECT COUNT(*) AS n FROM sponsor_campaigns WHERE sponsor_user_id = ? AND status = 'Pending approval'", userId),
    supportOpen: count("SELECT COUNT(*) AS n FROM sponsor_support WHERE sponsor_user_id = ? AND status = 'Open'", userId),
    messagesUnread: count("SELECT COUNT(*) AS n FROM sponsor_messages WHERE sponsor_user_id = ? AND direction = 'inbound' AND read_at IS NULL", userId),
    // Applications, sponsorships and invoices are not stored yet. They stay null rather than guessed.
    applications: null,
    sponsorships: null,
    invoices: null,
  };
}

// Events are the organiser's listings. Packages are not stored yet, so each event has an empty list.
function opportunities() {
  return db.prepare(`
    SELECT id, title, city, venue, category, event_date AS date
    FROM events ORDER BY event_date`).all().map(e => ({ ...e, packages: [] }));
}

function listCampaigns(userId) {
  return db.prepare(`
    SELECT id, name, type, landing_url AS landingUrl, start_date AS startDate,
           end_date AS endDate, status
    FROM sponsor_campaigns WHERE sponsor_user_id = ? ORDER BY id DESC`).all(userId);
}

function createCampaign(userId, b) {
  const name = text(b.name, 120);
  const type = text(b.type, 60);
  const landing = text(b.landingUrl, 300);
  const start = text(b.startDate, 10);
  const end = text(b.endDate, 10);
  if (!name) throw new AppError(400, 'Enter a campaign name.');
  if (!CAMPAIGN_TYPES.includes(type)) throw new AppError(400, 'Choose a campaign type from the list.');
  if (!/^https:\/\/\S+/.test(landing)) throw new AppError(400, 'The landing page must start with https://.');
  if (start && end && end < start) throw new AppError(400, 'The end date cannot be before the start date.');
  db.prepare(`
    INSERT INTO sponsor_campaigns (sponsor_user_id, name, type, landing_url, start_date, end_date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(userId, name, type, landing, start, end, now());
}

function listMessages(userId) {
  return db.prepare(`
    SELECT id, subject, body, direction, read_at AS readAt, created_at AS createdAt
    FROM sponsor_messages WHERE sponsor_user_id = ? ORDER BY id DESC`).all(userId);
}

function markRead(userId, id) {
  const r = db.prepare(`
    UPDATE sponsor_messages SET read_at = ?
    WHERE id = ? AND sponsor_user_id = ? AND read_at IS NULL`).run(now(), id, userId);
  if (!r.changes) throw new AppError(404, 'Message not found or already read.');
}

function sendMessage(userId, b) {
  const subject = text(b.subject, 120);
  const body = text(b.body, 2000);
  if (!subject || !body) throw new AppError(400, 'Add a subject and a message.');
  db.prepare(`
    INSERT INTO sponsor_messages (sponsor_user_id, subject, body, direction, created_at)
    VALUES (?, ?, ?, 'outbound', ?)`).run(userId, subject, body, now());
}

function listSupport(userId) {
  return db.prepare(`
    SELECT id, category, priority, description, status, created_at AS createdAt
    FROM sponsor_support WHERE sponsor_user_id = ? ORDER BY id DESC`).all(userId);
}

function createSupport(userId, b) {
  const category = text(b.category, 40);
  const priority = text(b.priority, 20);
  const description = text(b.description, 2000);
  if (!SUPPORT_CATEGORIES.includes(category)) throw new AppError(400, 'Choose a category from the list.');
  if (!PRIORITIES.includes(priority)) throw new AppError(400, 'Choose a priority from the list.');
  if (!description) throw new AppError(400, 'Describe the problem.');
  db.prepare(`
    INSERT INTO sponsor_support (sponsor_user_id, category, priority, description, created_at)
    VALUES (?, ?, ?, ?, ?)`).run(userId, category, priority, description, now());
}

function listAssets(userId) {
  return db.prepare(`
    SELECT id, name, type, file_name AS fileName, file_size AS fileSize, created_at AS createdAt
    FROM sponsor_assets WHERE sponsor_user_id = ? ORDER BY id DESC`).all(userId);
}

// Records the file name and size only. Uploaded files are not stored in this build.
function addAsset(userId, b) {
  const name = text(b.name, 120);
  const type = text(b.type, 40);
  const fileName = text(b.fileName, 200);
  const fileSize = Number(b.fileSize) || 0;
  if (!name) throw new AppError(400, 'Enter an asset name.');
  if (!ASSET_TYPES.includes(type)) throw new AppError(400, 'Choose an asset type from the list.');
  if (!fileName) throw new AppError(400, 'Choose a file.');
  db.prepare(`
    INSERT INTO sponsor_assets (sponsor_user_id, name, type, file_name, file_size, created_at)
    VALUES (?, ?, ?, ?, ?, ?)`).run(userId, name, type, fileName, fileSize, now());
}

module.exports = {
  dashboard, opportunities,
  listCampaigns, createCampaign,
  listMessages, markRead, sendMessage,
  listSupport, createSupport,
  listAssets, addAsset,
};
