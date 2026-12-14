const db = require('../../src/db');
const { AppError } = require('../../src/utils/errors');

const COMMISSION_RATE = 0.10;
const MIN_PAYOUT = 500;
const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);

db.exec(`
CREATE TABLE IF NOT EXISTS organiser_payout_accounts (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  holder      TEXT    NOT NULL,
  bank        TEXT    NOT NULL,
  last4       TEXT    NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS payout_requests (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL REFERENCES users(id),
  amount         INTEGER NOT NULL CHECK (amount > 0),
  status         TEXT    NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested', 'Approved', 'Rejected')),
  account_holder TEXT    NOT NULL,
  bank           TEXT    NOT NULL,
  account_last4  TEXT    NOT NULL,
  note           TEXT,
  requested_at   INTEGER NOT NULL,
  decided_by     INTEGER REFERENCES users(id),
  decided_at     INTEGER
);`);

function audit(actorId, action, targetType, targetId, details) {
  db.prepare('INSERT INTO audit_log (actor_id, action, target_type, target_id, details, created_at) VALUES (?,?,?,?,?,?)')
    .run(actorId, action, targetType, String(targetId), JSON.stringify(details || {}), Date.now());
}

const one = (sql, ...p) => db.prepare(sql).get(...p).v;

// Gross counts Confirmed bookings only, and skips any booking with an approved refund.
function summary(userId) {
  const gross = one(`
    SELECT COALESCE(SUM(b.subtotal), 0) AS v
    FROM bookings b JOIN events e ON e.id = b.event_id
    WHERE e.organiser_user_id = ? AND b.status = 'Confirmed'
      AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.booking_id = b.id AND r.status = 'Approved')`, userId);
  const refundsCompleted = one(`
    SELECT COALESCE(SUM(b.subtotal), 0) AS v
    FROM refunds r JOIN bookings b ON b.id = r.booking_id JOIN events e ON e.id = b.event_id
    WHERE e.organiser_user_id = ? AND r.status = 'Approved'`, userId);
  const requestedOrPaid = one(
    "SELECT COALESCE(SUM(amount), 0) AS v FROM payout_requests WHERE user_id = ? AND status IN ('Requested', 'Approved')", userId);
  const commission = Math.round(gross * COMMISSION_RATE);
  const netEarnings = gross - commission;
  return { gross, commission, refundsCompleted, netEarnings, requestedOrPaid,
           availableBalance: Math.max(0, netEarnings - requestedOrPaid) };
}

function listBookings(userId, eventId) {
  const params = [userId];
  let sql = `
    SELECT b.ref, b.event_id AS eventId, e.title AS event, b.attendee_name AS attendee, b.qty,
           b.subtotal AS amount, b.status, r.status AS refundStatus,
           b.created_at AS bookedAt, b.checked_in_at AS checkedInAt
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    LEFT JOIN refunds r ON r.booking_id = b.id
    WHERE e.organiser_user_id = ?`;
  if (eventId) { sql += ' AND b.event_id = ?'; params.push(Number(eventId)); }
  return db.prepare(sql + ' ORDER BY b.created_at DESC, b.id DESC LIMIT 200').all(...params);
}

function getAccount(userId) {
  return db.prepare('SELECT holder, bank, last4, updated_at AS updatedAt FROM organiser_payout_accounts WHERE user_id = ?').get(userId) || null;
}

// The full account number is checked here and then dropped. Only the last four digits are stored or logged.
function saveAccount(userId, body) {
  const holder = str(body.holder, 80), bank = str(body.bank, 80);
  const digits = String(body.accountNumber == null ? '' : body.accountNumber).replace(/[\s-]/g, '');
  if (!holder || !bank) throw new AppError(400, 'Add the account holder and bank name.');
  if (!/^\d{6,18}$/.test(digits)) throw new AppError(400, 'Account number must be 6 to 18 digits.');
  const last4 = digits.slice(-4);
  db.prepare(`INSERT INTO organiser_payout_accounts (user_id, holder, bank, last4, updated_at) VALUES (?,?,?,?,?)
              ON CONFLICT(user_id) DO UPDATE SET holder = excluded.holder, bank = excluded.bank,
              last4 = excluded.last4, updated_at = excluded.updated_at`)
    .run(userId, holder, bank, last4, Date.now());
  audit(userId, 'payout_account.update', 'user', userId, { bank, last4 });
  return getAccount(userId);
}

function listPayouts(userId) {
  return db.prepare(`SELECT id, amount, status, bank, account_last4 AS last4, note,
                            requested_at AS requestedAt, decided_at AS decidedAt
                     FROM payout_requests WHERE user_id = ? ORDER BY requested_at DESC, id DESC`).all(userId);
}

function requestPayout(userId, body) {
  const account = getAccount(userId);
  if (!account) throw new AppError(400, 'Add a payout account first.');
  const amount = Number(body.amount);
  if (!Number.isInteger(amount)) throw new AppError(400, 'Enter the payout amount in whole rupees.');
  if (amount < MIN_PAYOUT) throw new AppError(400, 'Minimum payout is \u20b9' + MIN_PAYOUT + '.');
  if (amount > summary(userId).availableBalance) throw new AppError(400, 'That is more than your available balance.');
  const info = db.prepare(`INSERT INTO payout_requests (user_id, amount, status, account_holder, bank, account_last4, requested_at)
                           VALUES (?, ?, 'Requested', ?, ?, ?, ?)`)
    .run(userId, amount, account.holder, account.bank, account.last4, Date.now());
  audit(userId, 'payout.request', 'payout', info.lastInsertRowid, { amount });
  return db.prepare(`SELECT id, amount, status, bank, account_last4 AS last4, requested_at AS requestedAt
                     FROM payout_requests WHERE id = ?`).get(info.lastInsertRowid);
}

function overview(userId) {
  return { summary: summary(userId), commissionPct: COMMISSION_RATE * 100, minPayout: MIN_PAYOUT,
           account: getAccount(userId), payouts: listPayouts(userId) };
}

module.exports = { summary, listBookings, saveAccount, requestPayout, overview };
