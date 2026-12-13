const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');
const now = () => Date.now();

function audit(actorId, action, targetType, targetId, details) {
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(actorId, action, targetType, String(targetId), JSON.stringify(details || {}), now());
}

function commissionPct() {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'commission_pct'").get();
  return row ? Number(JSON.parse(row.value)) : 10;
}

function dashboard() {
  const c = db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS gross, COALESCE(SUM(qty),0) AS tickets FROM bookings WHERE status = 'confirmed'").get();
  const pct = commissionPct();
  const commission = Math.round(c.gross * pct / 100);
  return {
    gross: c.gross,
    confirmed: c.n,
    ticketsSold: c.tickets,
    commission,
    commissionPct: pct,
    payable: c.gross - commission,
    refundsDone: 0,
    pendingRefunds: db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'cancelled'").get().n,
    pendingApplications: db.prepare("SELECT COUNT(*) AS n FROM organiser_applications WHERE LOWER(status) IN ('pending','under review')").get().n,
    checkins: db.prepare('SELECT COUNT(*) AS n FROM bookings WHERE checked_in_at IS NOT NULL').get().n,
    byEvent: db.prepare("SELECT e.title, COALESCE(SUM(b.qty),0) AS sold FROM events e LEFT JOIN bookings b ON b.event_id = e.id AND b.status = 'confirmed' GROUP BY e.id ORDER BY sold DESC, e.title").all(),
    recent: db.prepare('SELECT b.ref, b.total, e.title FROM bookings b LEFT JOIN events e ON e.id = b.event_id ORDER BY b.created_at DESC LIMIT 5').all()
  };
}

function listEvents() {
  return db.prepare("SELECT e.*, COALESCE((SELECT SUM(qty) FROM bookings WHERE event_id = e.id AND status = 'confirmed'), 0) AS sold FROM events e ORDER BY event_date, event_time").all()
    .map(e => ({ ...e, left: Math.max(0, e.seats - e.sold) }));
}

function listBookings() {
  return db.prepare('SELECT b.ref, b.qty, b.total, b.status, b.attendee_name, b.created_at, e.title FROM bookings b LEFT JOIN events e ON e.id = b.event_id ORDER BY b.created_at DESC LIMIT 200').all();
}

function listCheckins() {
  return db.prepare('SELECT b.ref, b.attendee_name, b.checked_in_at, e.title FROM bookings b LEFT JOIN events e ON e.id = b.event_id WHERE b.checked_in_at IS NOT NULL ORDER BY b.checked_in_at DESC LIMIT 200').all();
}

const APP_STATUSES = ['Under review', 'Approved', 'Rejected'];

function listApplications() {
  return db.prepare('SELECT * FROM organiser_applications ORDER BY created_at DESC').all();
}

function setApplicationStatus(actorId, id, status) {
  if (!APP_STATUSES.includes(status)) throw new AppError(400, 'Status must be Under review, Approved or Rejected.');
  const row = db.prepare('SELECT id, status FROM organiser_applications WHERE id = ?').get(id);
  if (!row) throw new AppError(404, 'Application not found.');
  db.prepare('UPDATE organiser_applications SET status = ? WHERE id = ?').run(status, id);
  audit(actorId, 'application.update', 'application', id, { from: row.status, to: status });
  return { id: Number(id), status };
}

function listCoupons() {
  return db.prepare('SELECT code, kind, value, min_subtotal, first_booking_only, active FROM coupons ORDER BY code').all();
}

function createCoupon(actorId, { code, type, value, minOrder, firstBookingOnly }) {
  const c = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(c)) throw new AppError(400, 'Code must be 3 to 20 letters or numbers.');
  if (!['percent', 'flat'].includes(type)) throw new AppError(400, 'Type must be percent or flat.');
  const v = Number(value);
  if (!(v > 0) || (type === 'percent' && v > 100)) throw new AppError(400, 'Enter a valid value.');
  if (db.prepare('SELECT 1 FROM coupons WHERE code = ?').get(c)) throw new AppError(409, 'Code already exists.');
  db.prepare('INSERT INTO coupons (code, kind, value, min_subtotal, first_booking_only, active) VALUES (?,?,?,?,?,1)')
    .run(c, type, v, Math.max(0, Number(minOrder) || 0), firstBookingOnly ? 1 : 0);
  audit(actorId, 'coupon.create', 'coupon', c, { type, value: v });
  return { code: c };
}

function updateCoupon(actorId, code, { active }) {
  const r = db.prepare('UPDATE coupons SET active = ? WHERE code = ?').run(active ? 1 : 0, code);
  if (!r.changes) throw new AppError(404, 'Coupon not found.');
  audit(actorId, 'coupon.update', 'coupon', code, { active: !!active });
  return { code, active: !!active };
}

function deleteCoupon(actorId, code) {
  const r = db.prepare('DELETE FROM coupons WHERE code = ?').run(code);
  if (!r.changes) throw new AppError(404, 'Coupon not found.');
  audit(actorId, 'coupon.delete', 'coupon', code, {});
  return { ok: true };
}

module.exports = {
  dashboard, listEvents, listBookings, listCheckins,
  listApplications, setApplicationStatus,
  listCoupons, createCoupon, updateCoupon, deleteCoupon
};
