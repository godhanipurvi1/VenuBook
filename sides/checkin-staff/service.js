const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

const clean = (r) => String(r == null ? '' : r).trim().toUpperCase().slice(0, 40);

function lookup(rawRef) {
  const ref = clean(rawRef);
  if (!ref) throw new AppError(400, 'Enter a booking reference.');
  const row = db.prepare(`SELECT b.id, b.ref, b.qty, b.status, b.attendee_name AS attendee, b.checked_in_at AS checkedInAt, e.title AS event,
      EXISTS (SELECT 1 FROM refunds r WHERE r.booking_id = b.id AND r.status = 'Approved') AS refunded
    FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.ref = ?`).get(ref);
  if (!row) throw new AppError(404, 'No booking found with that reference.');
  return row;
}

function publicView(r) {
  return { ref: r.ref, event: r.event, attendee: r.attendee, qty: r.qty, status: r.status, refunded: !!r.refunded, checkedInAt: r.checkedInAt };
}

function find(ref) { return publicView(lookup(ref)); }

function checkIn(userId, ref) {
  const r = lookup(ref);
  if (r.status !== 'Confirmed') throw new AppError(409, 'This booking is cancelled.');
  if (r.refunded) throw new AppError(409, 'This booking was refunded.');
  const now = Date.now();
  const res = db.prepare('UPDATE bookings SET checked_in_at = ? WHERE id = ? AND checked_in_at IS NULL').run(now, r.id);
  if (res.changes !== 1) throw new AppError(409, 'Already checked in.');
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(userId, 'checkin.scan', 'booking', r.ref, JSON.stringify({ qty: r.qty }), now);
  return publicView(Object.assign({}, r, { checkedInAt: now }));
}

function recent() {
  return db.prepare(`SELECT b.ref, b.qty, b.attendee_name AS attendee, b.checked_in_at AS checkedInAt, e.title AS event
    FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.checked_in_at IS NOT NULL
    ORDER BY b.checked_in_at DESC LIMIT 10`).all();
}

module.exports = { find, checkIn, recent };
