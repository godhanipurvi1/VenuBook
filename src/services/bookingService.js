const crypto = require('crypto');
const config = require('../config');
const db = require('../db');
const { AppError } = require('../utils/errors');
const { str, isEmail, toInt } = require('../utils/validate');
const eventService = require('./eventService');

const BOOKING_SQL = `
  SELECT b.*, e.title, e.emoji, e.hue, e.event_date, e.event_time, e.venue, e.city, e.category
  FROM bookings b
  JOIN events e ON e.id = b.event_id`;

const mapBooking = r => ({
  ref: r.ref,
  qty: r.qty,
  subtotal: r.subtotal,
  fee: r.fee,
  discount: r.discount,
  total: r.total,
  coupon: r.coupon,
  status: r.status,
  checkedInAt: r.checked_in_at,
  cancelledAt: r.cancelled_at,
  createdAt: r.created_at,
  attendeeName: r.attendee_name,
  attendeeEmail: r.attendee_email,
  event: {
    id: r.event_id,
    title: r.title,
    emoji: r.emoji,
    hue: r.hue,
    date: r.event_date,
    time: r.event_time,
    venue: r.venue,
    city: r.city,
    category: r.category,
  },
});

const timeIST = ms => new Date(ms).toLocaleTimeString('en-IN', {
  hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata',
});

// Coupon rules live here, on the server. The browser only previews them.
function evaluateCoupon(code, subtotal, userId) {
  const clean = str(code, 40).toUpperCase();
  const none = message => ({ code: null, discount: 0, message });
  if (!clean) return none('');

  const c = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(clean);
  if (!c) return none('That code is not valid.');
  if (c.min_subtotal && subtotal < c.min_subtotal) {
    return none(`Spend ₹${c.min_subtotal} or more to use ${clean}.`);
  }
  if (c.first_booking_only) {
    if (!userId) return none('Log in to use this code.');
    if (db.prepare('SELECT 1 FROM bookings WHERE user_id = ? LIMIT 1').get(userId)) {
      return none('This code is for first bookings only.');
    }
  }

  const discount = c.kind === 'pct'
    ? Math.round((subtotal * c.value) / 100)
    : Math.min(c.value, subtotal);
  return { code: clean, discount, message: `${clean} applied.` };
}

function priceOrder(event, qty, coupon, userId) {
  const subtotal = event.price * qty;
  const fee = event.price > 0 ? qty * config.bookingFeePerTicket : 0;
  const c = evaluateCoupon(coupon, subtotal, userId);
  return {
    subtotal,
    fee,
    discount: c.discount,
    total: subtotal - c.discount + fee,
    coupon: c.code,
    couponMessage: c.message,
  };
}

function parseQty(value) {
  const qty = Number(value);
  if (!Number.isInteger(qty) || qty < 1 || qty > config.maxTicketsPerOrder) {
    throw new AppError(400, `Choose between 1 and ${config.maxTicketsPerOrder} tickets.`);
  }
  return qty;
}

// Card details are checked and then dropped. They are never written to the database or logs.
function validateCard(body) {
  const digits = String(body.card || '').replace(/\s/g, '');
  if (!/^\d{16}$/.test(digits)) throw new AppError(400, 'Enter a 16-digit card number.');

  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(String(body.exp || ''));
  if (!m) throw new AppError(400, 'Use an expiry date in MM/YY format.');
  if (new Date(2000 + Number(m[2]), Number(m[1]), 1) < new Date()) {
    throw new AppError(400, 'This card has expired.');
  }

  if (!/^\d{3}$/.test(String(body.cvv || ''))) throw new AppError(400, 'CVV must be 3 digits.');
}

function newRef() {
  let ref;
  do {
    ref = `FDR${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  } while (db.prepare('SELECT 1 FROM bookings WHERE ref = ?').get(ref));
  return ref;
}

function getForUser(userId, ref) {
  const row = db.prepare(`${BOOKING_SQL} WHERE b.ref = ? AND b.user_id = ?`)
    .get(String(ref).toUpperCase(), userId);
  if (!row) throw new AppError(404, 'Booking not found.');
  return mapBooking(row);
}

const listForUser = userId =>
  db.prepare(`${BOOKING_SQL} WHERE b.user_id = ? ORDER BY b.created_at DESC, b.id DESC`)
    .all(userId)
    .map(mapBooking);

function quote({ eventId, qty, coupon, userId }) {
  const event = eventService.getEvent(toInt(eventId));
  const n = parseQty(qty);
  return { qty: n, ...priceOrder(event, n, coupon, userId) };
}

function create(user, body) {
  const eventId = toInt(body.eventId);
  const attendeeName = str(body.name, 80);
  const attendeeEmail = str(body.email, 254).toLowerCase();
  if (!attendeeName || !isEmail(attendeeEmail)) throw new AppError(400, 'Add your name and a valid email.');

  return db.transaction(() => {
    const event = eventService.getEvent(eventId);
    const qty = parseQty(body.qty);
    if (qty > event.seatsLeft) {
      throw new AppError(409, event.seatsLeft ? `Only ${event.seatsLeft} seats left.` : 'This event is sold out.');
    }
    if (event.price > 0) validateCard(body);

    const p = priceOrder(event, qty, body.coupon, user.id);
    if (str(body.coupon, 40) && !p.coupon) throw new AppError(400, p.couponMessage);

    const ref = newRef();
    db.prepare(`INSERT INTO bookings
                  (ref, user_id, event_id, qty, subtotal, fee, discount, total, coupon,
                   attendee_name, attendee_email, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(ref, user.id, event.id, qty, p.subtotal, p.fee, p.discount, p.total, p.coupon,
        attendeeName, attendeeEmail, Date.now());

    return getForUser(user.id, ref);
  })();
}

function cancel(userId, ref) {
  const b = getForUser(userId, ref);
  if (b.status !== 'Confirmed') throw new AppError(409, 'This booking is already cancelled.');

  const starts = new Date(`${b.event.date}T${b.event.time}:00+05:30`).getTime();
  if (starts - Date.now() < config.cancelCutoffHours * 3600e3) {
    throw new AppError(409, `Cancellations close ${config.cancelCutoffHours} hours before the event.`);
  }

  db.prepare("UPDATE bookings SET status = 'Cancelled', cancelled_at = ? WHERE ref = ?")
    .run(Date.now(), b.ref);
  return getForUser(userId, b.ref);
}

// Staff entry check. Returns admitted: true or false with a message for the staff screen.
function checkIn(input) {
  const ref = str(input, 20).toUpperCase();
  const row = db.prepare(`${BOOKING_SQL} WHERE b.ref = ?`).get(ref);

  if (!row) return { admitted: false, message: 'No booking matches that reference.' };
  if (row.status !== 'Confirmed') {
    return { admitted: false, message: `This booking is ${row.status.toLowerCase()}. Entry not allowed.` };
  }
  if (row.checked_in_at) {
    return { admitted: false, message: `Already checked in at ${timeIST(row.checked_in_at)}. Duplicate entry blocked.` };
  }

  db.prepare('UPDATE bookings SET checked_in_at = ? WHERE id = ?').run(Date.now(), row.id);
  return {
    admitted: true,
    message: `${row.qty} ticket${row.qty > 1 ? 's' : ''} for ${row.title} admitted.`,
  };
}

module.exports = { quote, create, listForUser, getForUser, cancel, checkIn };