const db = require('../db');
const { AppError } = require('../utils/errors');
const { str, toInt } = require('../utils/validate');

const CATEGORIES = ['Music', 'Business', 'Culture', 'Food', 'Film', 'Sports'];
const FLAG_TABLES = ['favourites', 'reminders'];
const SORTS = {
  date: 'e.event_date, e.event_time',
  price: 'e.price, e.event_date',
  popular: 'review_count DESC, e.event_date',
};

// seats_left is computed from confirmed bookings, so it is always current.
const SELECT_EVENTS = `
  SELECT e.*,
    e.seats - COALESCE((SELECT SUM(b.qty) FROM bookings b
                        WHERE b.event_id = e.id AND b.status = 'Confirmed'), 0) AS seats_left,
    (SELECT COUNT(*) FROM reviews r WHERE r.event_id = e.id) AS review_count,
    (SELECT AVG(r.stars) FROM reviews r WHERE r.event_id = e.id) AS avg_rating
  FROM events e
  WHERE e.status = 'Published'`;

const mapEvent = r => ({
  id: r.id,
  emoji: r.emoji,
  title: r.title,
  category: r.category,
  city: r.city,
  venue: r.venue,
  date: r.event_date,
  time: r.event_time,
  price: r.price,
  seats: r.seats,
  seatsLeft: Math.max(0, r.seats_left),
  featured: r.featured === 1,
  hue: r.hue,
  description: r.description,
  reviewCount: r.review_count,
  avgRating: r.avg_rating ? Math.round(r.avg_rating * 10) / 10 : 0,
});

function listEvents(filters = {}) {
  const where = [];
  const params = [];

  const q = str(filters.q, 100).toLowerCase();
  if (q) {
    const like = `%${q}%`;
    where.push('(LOWER(e.title) LIKE ? OR LOWER(e.city) LIKE ? OR LOWER(e.venue) LIKE ? OR LOWER(e.category) LIKE ?)');
    params.push(like, like, like, like);
  }
  if (filters.category && filters.category !== 'All') {
    where.push('e.category = ?');
    params.push(String(filters.category));
  }
  if (filters.city && filters.city !== 'All') {
    where.push('e.city = ?');
    params.push(String(filters.city));
  }
  if (filters.price === 'free') where.push('e.price = 0');
  if (filters.price === 'low') where.push('e.price > 0 AND e.price < 500');
  if (filters.price === 'high') where.push('e.price >= 500');
  if (String(filters.featured) === '1') where.push('e.featured = 1');

  const order = Object.hasOwn(SORTS, filters.sort) ? SORTS[filters.sort] : SORTS.date;
  const sql = `${SELECT_EVENTS}${where.length ? ` AND ${where.join(' AND ')}` : ''} ORDER BY ${order}`;
  return db.prepare(sql).all(...params).map(mapEvent);
}

function getEvent(id) {
  const row = db.prepare(`${SELECT_EVENTS} AND e.id = ?`).get(id);
  if (!row) throw new AppError(404, 'Event not found.');
  return mapEvent(row);
}

const listReviews = eventId =>
  db.prepare(`SELECT author_name AS name, stars, text, created_at AS createdAt
              FROM reviews WHERE event_id = ? ORDER BY id`).all(eventId);

const isSet = (table, userId, eventId) =>
  !!db.prepare(`SELECT 1 FROM ${table} WHERE user_id = ? AND event_id = ?`).get(userId, eventId);

function getDetail(id, userId) {
  const event = getEvent(id);
  const similar = listEvents({})
    .filter(e => e.id !== id)
    .sort((a, b) => (b.category === event.category) - (a.category === event.category))
    .slice(0, 3);

  return {
    event,
    reviews: listReviews(id),
    similar,
    saved: userId ? isSet('favourites', userId, id) : false,
    reminder: userId ? isSet('reminders', userId, id) : false,
  };
}

function addReview(user, eventId, body = {}) {
  getEvent(eventId);
  const booked = db
    .prepare("SELECT 1 FROM bookings WHERE user_id = ? AND event_id = ? AND status = 'Confirmed'")
    .get(user.id, eventId);
  if (!booked) throw new AppError(403, 'Only people with a confirmed booking can review this event.');

  const stars = Number(body.stars);
  const text = str(body.text, 1000);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new AppError(400, 'Choose a rating from 1 to 5.');
  if (text.length < 10) throw new AppError(400, 'Write at least 10 characters.');

  db.prepare('INSERT INTO reviews (event_id, user_id, author_name, stars, text, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(eventId, user.id, user.name, stars, text, Date.now());

  return listReviews(eventId);
}

function setFlag(table, userId, eventId, on) {
  if (!FLAG_TABLES.includes(table)) throw new Error(`Unknown flag table: ${table}`);
  getEvent(eventId);
  if (on) {
    db.prepare(`INSERT OR IGNORE INTO ${table} (user_id, event_id, created_at) VALUES (?, ?, ?)`)
      .run(userId, eventId, Date.now());
  } else {
    db.prepare(`DELETE FROM ${table} WHERE user_id = ? AND event_id = ?`).run(userId, eventId);
  }
}

function meta() {
  const cities = db.prepare("SELECT DISTINCT city FROM events WHERE status = 'Published' ORDER BY city").all().map(r => r.city);
  return { categories: CATEGORIES, cities };
}

module.exports = { CATEGORIES, listEvents, getEvent, getDetail, addReview, setFlag, meta };