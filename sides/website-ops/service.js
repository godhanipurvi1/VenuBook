const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');
const { str } = require('../../src/utils/validate');
const events = require('../../src/services/eventService');

// Permissions for the website-ops admin, matching the Profile page.
// The Super Admin changes these later.
const ALL_PERMS = [
  'organizers.view', 'organizers.review', 'organizers.approve',
  'events.view', 'bookings.view', 'refunds.request', 'refunds.approve',
  'cms.edit', 'cms.publish', 'commission.configure',
];
const GRANTED = new Set([
  'organizers.view', 'organizers.review', 'events.view', 'bookings.view', 'refunds.request', 'cms.edit',
]);
const APPLICATION_STATUSES = {
  Reviewed: 'organizers.review',
  Approved: 'organizers.approve',
  Rejected: 'organizers.approve',
};

const now = () => Date.now();
const count = sql => db.prepare(sql).get().n;

function requirePerm(perm) {
  if (!GRANTED.has(perm)) {
    throw new AppError(403, `${perm} is not granted for your role. Only the Super Admin can change it.`);
  }
}

function audit(actorId, action, targetType, targetId, details = '') {
  db.prepare(`INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at)
              VALUES (?, ?, ?, ?, ?, ?)`)
    .run(actorId, action, targetType, String(targetId), details, now());
}

function me(user) {
  return {
    name: user.name,
    email: user.email,
    role: 'Admin (website operations)',
    permissions: ALL_PERMS.map(p => ({ name: p, granted: GRANTED.has(p) })),
  };
}

function dashboard() {
  return {
    totalBookings: count('SELECT COUNT(*) AS n FROM bookings'),
    confirmedBookings: count("SELECT COUNT(*) AS n FROM bookings WHERE status = 'Confirmed'"),
    ticketsIssued: count("SELECT COALESCE(SUM(qty), 0) AS n FROM bookings WHERE status = 'Confirmed'"),
    checkins: count('SELECT COUNT(*) AS n FROM bookings WHERE checked_in_at IS NOT NULL'),
    applicationsAwaiting: count("SELECT COUNT(*) AS n FROM organiser_applications WHERE status = 'Under review'"),
    refundsAwaiting: count("SELECT COUNT(*) AS n FROM refunds WHERE status = 'Requested'"),
    events: count('SELECT COUNT(*) AS n FROM events'),
    faqDraft: count('SELECT COUNT(*) AS n FROM faq_drafts'),
  };
}

// Organiser review

function listApplications() {
  requirePerm('organizers.view');
  return db.prepare('SELECT * FROM organiser_applications ORDER BY id DESC').all().map(a => ({
    id: a.id,
    org: a.org,
    contactName: a.contact_name,
    email: a.email,
    orgType: a.org_type,
    status: a.status,
    createdAt: a.created_at,
  }));
}

function setApplicationStatus(actor, id, status) {
  const perm = APPLICATION_STATUSES[status];
  if (!perm) throw new AppError(400, 'Unknown status.');
  requirePerm(perm);
  const row = db.prepare('SELECT * FROM organiser_applications WHERE id = ?').get(id);
  if (!row) throw new AppError(404, 'Application not found.');
  db.prepare('UPDATE organiser_applications SET status = ? WHERE id = ?').run(status, id);
  audit(actor.id, 'Set application status', 'organiser_application', id, `${row.org} to ${status}`);
}

// Bookings and refunds

function listBookings() {
  requirePerm('bookings.view');
  return db.prepare(`
    SELECT b.id, b.ref, b.attendee_name AS buyer, b.qty AS tickets, b.total AS amount,
           b.status, b.checked_in_at, e.title AS event, COALESCE(r.status, 'None') AS refund
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    LEFT JOIN refunds r ON r.booking_id = b.id
    ORDER BY b.id DESC`).all();
}

function requestRefund(actor, bookingId) {
  requirePerm('refunds.request');
  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  if (!b) throw new AppError(404, 'Booking not found.');
  if (b.status !== 'Confirmed') throw new AppError(409, 'Only confirmed bookings can be refunded.');
  if (db.prepare('SELECT 1 FROM refunds WHERE booking_id = ?').get(bookingId)) {
    throw new AppError(409, 'A refund is already requested for this booking.');
  }
  db.prepare(`INSERT INTO refunds (booking_id, status, requested_by, requested_at)
              VALUES (?, 'Requested', ?, ?)`).run(bookingId, actor.id, now());
  audit(actor.id, 'Requested refund', 'booking', b.ref, `${b.attendee_name}, ${b.total}`);
}

function decideRefund(actor, bookingId, approve) {
  requirePerm('refunds.approve');
  const r = db.prepare('SELECT * FROM refunds WHERE booking_id = ?').get(bookingId);
  if (!r || r.status !== 'Requested') throw new AppError(409, 'No refund is waiting for a decision.');
  const ref = db.prepare('SELECT ref FROM bookings WHERE id = ?').get(bookingId).ref;
  db.transaction(() => {
    db.prepare('UPDATE refunds SET status = ?, decided_by = ?, decided_at = ? WHERE booking_id = ?')
      .run(approve ? 'Approved' : 'Rejected', actor.id, now(), bookingId);
    if (approve) {
      db.prepare("UPDATE bookings SET status = 'Cancelled', cancelled_at = ? WHERE id = ?").run(now(), bookingId);
    }
  })();
  audit(actor.id, approve ? 'Approved refund' : 'Rejected refund', 'booking', ref);
}

// Events

function listEvents() {
  requirePerm('events.view');
  return events.listEvents({ sort: 'date' }).map(e => ({
    id: e.id,
    title: e.title,
    meta: `${e.category} · ${e.city}`,
    date: e.date,
    price: e.price,
    sold: e.seats - e.seatsLeft,
    seats: e.seats,
    status: 'Upcoming',
  }));
}

// FAQ content

function getFaqDraft() {
  requirePerm('cms.edit');
  return db.prepare('SELECT question AS q, answer AS a FROM faq_drafts ORDER BY position').all();
}

function saveFaqDraft(actor, items) {
  requirePerm('cms.edit');
  if (!Array.isArray(items)) throw new AppError(400, 'Send the FAQ items as a list.');
  if (items.length > 50) throw new AppError(400, 'Keep the FAQ to 50 items or fewer.');
  const clean = items.map(i => ({ question: str(i.q, 200), answer: str(i.a, 1000) }));
  if (clean.some(i => !i.question || !i.answer)) throw new AppError(400, 'Every question needs an answer.');
  db.transaction(() => {
    db.prepare('DELETE FROM faq_drafts').run();
    const insert = db.prepare('INSERT INTO faq_drafts (position, question, answer) VALUES (?, ?, ?)');
    clean.forEach((item, n) => insert.run(n + 1, item.question, item.answer));
  })();
  audit(actor.id, 'Saved FAQ draft', 'faq', 'draft', `${clean.length} items`);
}

function publishFaq(actor) {
  requirePerm('cms.publish');
  db.transaction(() => {
    db.prepare('DELETE FROM faqs').run();
    db.prepare(`INSERT INTO faqs (position, question, answer)
                SELECT position, question, answer FROM faq_drafts ORDER BY position`).run();
  })();
  audit(actor.id, 'Published FAQ', 'faq', 'live', 'Public FAQ page');
}

// Activity

function activity(actor) {
  return db.prepare(`
    SELECT created_at AS at, action, COALESCE(details, target_type) AS target
    FROM audit_log WHERE actor_id = ? ORDER BY id DESC LIMIT 200`).all(actor.id);
}

module.exports = {
  me, dashboard, listApplications, setApplicationStatus,
  listBookings, requestRefund, decideRefund,
  listEvents, getFaqDraft, saveFaqDraft, publishFaq, activity,
};
