const db = require('../../src/db');

const COMMISSION_RATE = 0.10;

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
    events: count('SELECT COUNT(*) AS n FROM events WHERE organiser_user_id = ?', userId),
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
      WHERE e.organiser_user_id = ? AND e.event_date >= date('now')
      ORDER BY e.event_date LIMIT 5`).all(userId),
  };
}

function listEvents(userId) {
  return db.prepare(`
    SELECT e.id, e.title, e.category, e.city, e.venue, e.event_date AS date, e.event_time AS time,
           e.seats, e.status,
           COALESCE((SELECT SUM(b.qty) FROM bookings b WHERE b.event_id = e.id AND b.status = 'Confirmed'), 0) AS sold
    FROM events e WHERE e.organiser_user_id = ? ORDER BY e.event_date`).all(userId);
}

module.exports = { dashboard, listEvents };
