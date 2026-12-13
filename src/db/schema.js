// All tables are created on boot. There are no migrations yet: if you change
// this schema, run `npm run reset-db` during development.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  name                  TEXT    NOT NULL,
  email                 TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash         TEXT    NOT NULL,
  phone                 TEXT    NOT NULL DEFAULT '',
  role                  TEXT    NOT NULL DEFAULT 'customer'
                        CHECK (role IN ('customer', 'staff', 'admin')),
  notifications_seen_at INTEGER NOT NULL DEFAULT 0,
  created_at            INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sponsors (
  user_id      INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  company_name TEXT    NOT NULL DEFAULT '',
  category     TEXT    NOT NULL DEFAULT '',
  website      TEXT    NOT NULL DEFAULT '',
  email        TEXT    NOT NULL DEFAULT '',
  phone        TEXT    NOT NULL DEFAULT '',
  city         TEXT    NOT NULL DEFAULT '',
  description  TEXT    NOT NULL DEFAULT '',
  docs         TEXT    NOT NULL DEFAULT '[]',
  created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  emoji       TEXT    NOT NULL,
  title       TEXT    NOT NULL,
  category    TEXT    NOT NULL,
  city        TEXT    NOT NULL,
  venue       TEXT    NOT NULL,
  event_date  TEXT    NOT NULL,
  event_time  TEXT    NOT NULL,
  price       INTEGER NOT NULL DEFAULT 0,
  seats       INTEGER NOT NULL CHECK (seats > 0),
  featured    INTEGER NOT NULL DEFAULT 0,
  hue         TEXT    NOT NULL,
  description TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS coupons (
  code                TEXT    PRIMARY KEY,
  kind                TEXT    NOT NULL CHECK (kind IN ('pct', 'flat')),
  value               INTEGER NOT NULL,
  min_subtotal        INTEGER NOT NULL DEFAULT 0,
  first_booking_only  INTEGER NOT NULL DEFAULT 0,
  active              INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS bookings (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  ref             TEXT    NOT NULL UNIQUE,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id        INTEGER NOT NULL REFERENCES events(id),
  qty             INTEGER NOT NULL CHECK (qty BETWEEN 1 AND 8),
  subtotal        INTEGER NOT NULL,
  fee             INTEGER NOT NULL,
  discount        INTEGER NOT NULL,
  total           INTEGER NOT NULL,
  coupon          TEXT,
  attendee_name   TEXT    NOT NULL,
  attendee_email  TEXT    NOT NULL,
  status          TEXT    NOT NULL DEFAULT 'Confirmed'
                  CHECK (status IN ('Confirmed', 'Cancelled')),
  checked_in_at   INTEGER,
  cancelled_at    INTEGER,
  created_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings(event_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_user  ON bookings(user_id);

CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id    INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT    NOT NULL,
  stars       INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  text        TEXT    NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reviews_event ON reviews(event_id);

CREATE TABLE IF NOT EXISTS favourites (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id   INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, event_id)
);

CREATE TABLE IF NOT EXISTS reminders (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id   INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, event_id)
);

CREATE TABLE IF NOT EXISTS organiser_applications (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER REFERENCES users(id) ON DELETE CASCADE,
  org          TEXT    NOT NULL,
  contact_name TEXT    NOT NULL,
  email        TEXT    NOT NULL,
  org_type     TEXT    NOT NULL,
  website      TEXT    NOT NULL DEFAULT '',
  about        TEXT    NOT NULL,
  status       TEXT    NOT NULL DEFAULT 'Under review',
  created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS subscribers (
  email      TEXT    PRIMARY KEY COLLATE NOCASE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  email      TEXT    NOT NULL,
  topic      TEXT    NOT NULL,
  message    TEXT    NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS faqs (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  position INTEGER NOT NULL,
  question TEXT    NOT NULL,
  answer   TEXT    NOT NULL
);
`;

module.exports = { SCHEMA };