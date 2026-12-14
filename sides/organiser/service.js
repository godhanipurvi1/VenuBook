const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');
const { CATEGORIES } = require('../../src/services/eventService');
const { ensureEventColumns } = require('./migrate');
ensureEventColumns();

const COMMISSION_RATE = 0.10;
const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const today = () => new Date().toISOString().slice(0, 10);

function count(sql, userId) {
  return db.prepare(sql).get(userId).n;
}

// Figures come from confirmed bookings only. Gateway fees and taxes are not separated yet.
function dashboard(userId) {
  const gross = db.prepare(`
    SELECT COALESCE(SUM(b.subtotal), 0) AS v
    FROM bookings b JOIN events e ON e.id = b.event_id
    WHERE e.organiser_user_id = ? AND b.status = 'Confirmed'`).get(userId).v;
  const commission = Math.round(gross * COMMISSION_RATE);

  return {
    events: count("SELECT COUNT(*) AS n FROM events WHERE organiser_user_id = ? AND status != 'Archived'", userId),
    published: count("SELECT COUNT(*) AS n FROM events WHERE organiser_user_id = ? AND status = 'Published'", userId),
    awaitingApproval: count("SELECT COUNT(*) AS n FROM events WHERE organiser_user_id = ? AND status = 'Pending approval'", userId),
    confirmedBookings: count(`SELECT COUNT(*) AS n FROM bookings b JOIN events e ON e.id = b.event_id
      WHERE e.organiser_user_id = ? AND b.status = 'Confirmed'`, userId),
    ticketsSold: count(`SELECT COALESCE(SUM(b.qty), 0) AS n FROM bookings b JOIN events e ON e.id = b.event_id
      WHERE e.organiser_user_id = ? AND b.status = 'Confirmed'`, userId),
    grossBookingValue: gross,
    platformCommission: commission,
    availableBalance: gross - commission,
    upcoming: db.prepare(`
      SELECT e.id, e.title, e.city, e.event_date AS date, e.status,
             COALESCE((SELECT SUM(b.qty) FROM bookings b WHERE b.event_id = e.id AND b.status = 'Confirmed'), 0) AS sold
      FROM events e
      WHERE e.organiser_user_id = ? AND e.status != 'Archived' AND e.event_date >= date('now')
      ORDER BY e.event_date LIMIT 5`).all(userId),
  };
}

function listEvents(userId) {
  return db.prepare(`
    SELECT e.id, e.title, e.category, e.city, e.venue, e.event_date AS date, e.event_time AS time,
           e.seats, e.price, e.description, e.status, e.rejection_reason AS rejectionReason,
           COALESCE((SELECT SUM(b.qty) FROM bookings b WHERE b.event_id = e.id AND b.status = 'Confirmed'), 0) AS sold
    FROM events e WHERE e.organiser_user_id = ? ORDER BY e.event_date`).all(userId);
}

function getOwnEvent(userId, id) {
  return db.prepare(`
    SELECT id, title, category, city, venue, event_date AS date, event_time AS time,
           price, seats, description, status, rejection_reason AS rejectionReason
    FROM events WHERE id = ? AND organiser_user_id = ?`).get(id, userId);
}

function validateDraft(body) {
  const e = {
    title: str(body.title, 120),
    category: str(body.category, 40),
    city: str(body.city, 60),
    venue: str(body.venue, 120),
    date: str(body.date, 10),
    time: str(body.time, 5),
    description: str(body.description, 2000),
    seats: Number(body.seats),
    price: Number(body.price || 0),
  };
  if (!e.title) throw new AppError(400, 'Add an event title.');
  if (!CATEGORIES.includes(e.category)) throw new AppError(400, 'Choose a category.');
  if (!e.city || !e.venue) throw new AppError(400, 'Add a city and venue.');
  if (!DATE_RE.test(e.date) || Number.isNaN(Date.parse(e.date))) throw new AppError(400, 'Enter a valid date.');
  if (e.date < today()) throw new AppError(400, 'The event date must be today or later.');
  if (!TIME_RE.test(e.time)) throw new AppError(400, 'Enter a valid start time.');
  if (e.description.length < 20) throw new AppError(400, 'Describe the event in at least 20 characters.');
  if (!Number.isInteger(e.seats) || e.seats < 1 || e.seats > 100000) throw new AppError(400, 'Seats must be a whole number from 1 to 100000.');
  if (!Number.isInteger(e.price) || e.price < 0) throw new AppError(400, 'Price must be a whole number of rupees, 0 or more.');
  return e;
}

// New events are always Draft. The organiser submits them for approval in a later step.
function createDraft(userId, body) {
  const e = validateDraft(body);
  const result = db.prepare(`
    INSERT INTO events (emoji, title, category, city, venue, event_date, event_time,
                        price, seats, featured, hue, description, organiser_user_id, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 'Draft')`)
    .run('🎫', e.title, e.category, e.city, e.venue, e.date, e.time,
         e.price, e.seats, '260', e.description, userId);
  return getOwnEvent(userId, result.lastInsertRowid);
}

// Only drafts can be edited. Published events need a change-request flow (not built yet).
function updateDraft(userId, id, body) {
  const ev = getOwnEvent(userId, id);
  if (!ev) throw new AppError(404, 'Event not found.');
  if (ev.status !== 'Draft') throw new AppError(409, 'Only drafts can be edited.');
  const e = validateDraft(body || {});
  db.prepare(`UPDATE events SET title = ?, category = ?, city = ?, venue = ?, event_date = ?, event_time = ?,
                     price = ?, seats = ?, description = ?
              WHERE id = ? AND organiser_user_id = ? AND status = 'Draft'`)
    .run(e.title, e.category, e.city, e.venue, e.date, e.time, e.price, e.seats, e.description, id, userId);
  return getOwnEvent(userId, id);
}

function submitForApproval(userId, id) {
  const ev = getOwnEvent(userId, id);
  if (!ev) throw new AppError(404, 'Event not found.');
  if (ev.status !== 'Draft') throw new AppError(409, 'Only drafts can be submitted.');
  if (ev.date < today()) throw new AppError(400, 'Update the event date before submitting.');
  db.prepare("UPDATE events SET status = 'Pending approval', rejection_reason = NULL WHERE id = ? AND organiser_user_id = ?").run(id, userId);
  return getOwnEvent(userId, id);
}

function transition(userId, id, from, to, message) {
  if (!getOwnEvent(userId, id)) throw new AppError(404, 'Event not found.');
  const res = db.prepare('UPDATE events SET status = ? WHERE id = ? AND organiser_user_id = ? AND status = ?')
    .run(to, id, userId, from);
  if (res.changes !== 1) throw new AppError(409, message);
  return getOwnEvent(userId, id);
}

const pauseSales = (userId, id) => transition(userId, id, 'Published', 'Paused', 'Only published events can be paused.');
const resumeSales = (userId, id) => transition(userId, id, 'Paused', 'Published', 'Only paused events can be resumed.');

function archiveEvent(userId, id) {
  const ev = getOwnEvent(userId, id);
  if (!ev) throw new AppError(404, 'Event not found.');
  if (!['Draft', 'Published', 'Paused'].includes(ev.status)) throw new AppError(409, 'This event cannot be archived.');
  const n = db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE event_id = ? AND status = 'Confirmed'").get(id).n;
  if (n > 0) throw new AppError(409, 'This event has confirmed bookings. Cancel or refund them before archiving.');
  db.prepare("UPDATE events SET status = 'Archived' WHERE id = ? AND organiser_user_id = ?").run(id, userId);
  return getOwnEvent(userId, id);
}

// A copy is always a new Draft with no bookings, reviews or featured flag.
function duplicateEvent(userId, id) {
  const src = db.prepare('SELECT * FROM events WHERE id = ? AND organiser_user_id = ?').get(id, userId);
  if (!src) throw new AppError(404, 'Event not found.');
  const title = (src.title + ' (copy)').slice(0, 120);
  const result = db.prepare(`
    INSERT INTO events (emoji, title, category, city, venue, event_date, event_time,
                        price, seats, featured, hue, description, organiser_user_id, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 'Draft')`)
    .run(src.emoji, title, src.category, src.city, src.venue, src.event_date, src.event_time,
         src.price, src.seats, src.hue, src.description, userId);
  return getOwnEvent(userId, result.lastInsertRowid);
}

module.exports = { dashboard, listEvents, createDraft, updateDraft, submitForApproval,
                   pauseSales, resumeSales, archiveEvent, duplicateEvent };
