const { AppError } = require('../utils/errors');
const db = require('../db');
const { str } = require('../utils/validate');
const { getPublicUser } = require('./authService');
const bookingService = require('./bookingService');
const eventService = require('./eventService');

function updateProfile(userId, body = {}) {
  const name = str(body.name, 80);
  const phone = str(body.phone, 20);
  if (!name) throw new AppError(400, 'Add your full name.');
  if (phone && !/^[+\d\s()-]{7,20}$/.test(phone)) throw new AppError(400, 'Enter a valid phone number.');

  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(name, phone, userId);
  return getPublicUser(userId);
}

function dashboard(user) {
  const confirmed = bookingService.listForUser(user.id).filter(b => b.status === 'Confirmed');
  const savedEvents = db.prepare('SELECT COUNT(*) AS n FROM favourites WHERE user_id = ?').get(user.id).n;
  const remindersSet = db.prepare('SELECT COUNT(*) AS n FROM reminders WHERE user_id = ?').get(user.id).n;

  return {
    stats: {
      activeBookings: confirmed.length,
      totalSpent: confirmed.reduce((sum, b) => sum + b.total, 0),
      savedEvents,
      remindersSet,
    },
    upcoming: confirmed
      .slice()
      .sort((a, b) => a.event.date.localeCompare(b.event.date))
      .slice(0, 3),
  };
}

function listFavourites(userId) {
  const ids = db.prepare('SELECT event_id FROM favourites WHERE user_id = ?').all(userId).map(r => r.event_id);
  return eventService.listEvents({}).filter(e => ids.includes(e.id));
}

function notifications(user) {
  const row = db.prepare('SELECT notifications_seen_at FROM users WHERE id = ?').get(user.id);
  const items = [];

  for (const b of bookingService.listForUser(user.id)) {
    items.push({ at: b.createdAt, text: `Booking ${b.ref} confirmed for ${b.event.title}.`, href: `#/confirm/${b.ref}` });
    if (b.cancelledAt) {
      items.push({ at: b.cancelledAt, text: `Booking ${b.ref} was cancelled. Check Payment history for the refund.`, href: '#/payments' });
    }
    if (b.checkedInAt) {
      items.push({ at: b.checkedInAt, text: `Checked in for ${b.event.title}. Enjoy the event.`, href: '#/tickets' });
    }
  }

  items.sort((a, b) => b.at - a.at);
  return { seenAt: row.notifications_seen_at, items };
}

function markNotificationsRead(userId) {
  db.prepare('UPDATE users SET notifications_seen_at = ? WHERE id = ?').run(Date.now(), userId);
}

module.exports = { updateProfile, dashboard, listFavourites, notifications, markNotificationsRead };