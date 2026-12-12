const bcrypt = require('bcryptjs');

const EVENTS = [
  { id: 1, emoji: '🎷', title: 'Monsoon Jazz Nights', category: 'Music', city: 'Ahmedabad', venue: 'Riverfront Amphitheatre', event_date: '2027-01-14', event_time: '19:00', price: 799, seats: 120, featured: 1, hue: '#0F766E', description: 'Live jazz fusion under open sky, with a riverside food lineup and a late set for early risers.' },
  { id: 2, emoji: '💡', title: 'Startup Pitch Arena', category: 'Business', city: 'Gandhinagar', venue: 'Innovation Hall, GIFT City', event_date: '2027-01-22', event_time: '10:00', price: 0, seats: 200, featured: 1, hue: '#1B1733', description: 'Ten early-stage founders pitch to a live panel of investors. Free entry, but you still book a seat.' },
  { id: 3, emoji: '🪔', title: 'Garba Fusion Night', category: 'Culture', city: 'Ahmedabad', venue: 'Old City Ground', event_date: '2027-02-05', event_time: '20:00', price: 499, seats: 14, featured: 1, hue: '#B45309', description: 'Traditional garba with a modern beat, sunset dance workshops and a live dhol section.' },
  { id: 4, emoji: '🍢', title: 'Street Food Sunday', category: 'Food', city: 'Surat', venue: 'Dumas Road Market Lane', event_date: '2027-02-07', event_time: '12:00', price: 299, seats: 85, featured: 0, hue: '#C2410C', description: 'Forty stalls, one lane, and a tasting card that gets you a bite from every stall.' },
  { id: 5, emoji: '🎬', title: 'Indie Film Weekend', category: 'Film', city: 'Vadodara', venue: 'Sayaji Cinema Hall', event_date: '2027-02-13', event_time: '16:30', price: 350, seats: 60, featured: 0, hue: '#4C1D95', description: 'Six independent short and feature films, each followed by a filmmaker Q&A.' },
  { id: 6, emoji: '🏃', title: 'Night Run for Good', category: 'Sports', city: 'Ahmedabad', venue: 'Kankaria Lake Loop', event_date: '2027-01-31', event_time: '21:00', price: 0, seats: 300, featured: 0, hue: '#065F46', description: 'A five-kilometre community run after dark. Donations fund a neighbourhood sports school.' },
];

const REVIEWS = [
  { event_id: 1, author_name: 'Riya S.', stars: 5, text: 'Gorgeous sunset set, and the food stalls were great.' },
  { event_id: 1, author_name: 'Kunal M.', stars: 4, text: 'Sound was excellent. Arrive early for seats.' },
  { event_id: 2, author_name: 'Dev P.', stars: 4, text: 'Sharp questions from the panel.' },
  { event_id: 3, author_name: 'Hetal J.', stars: 5, text: 'Best garba night of the year.' },
  { event_id: 4, author_name: 'Amit R.', stars: 5, text: 'The tasting card is a brilliant idea.' },
  { event_id: 5, author_name: 'Neha K.', stars: 4, text: 'Loved the short films block.' },
  { event_id: 6, author_name: 'Sanjay T.', stars: 5, text: 'Well organised route with water points.' },
];

const COUPONS = [
  { code: 'FOYER10', kind: 'pct', value: 10, min_subtotal: 0, first_booking_only: 0 },
  { code: 'SAVE100', kind: 'flat', value: 100, min_subtotal: 999, first_booking_only: 0 },
  { code: 'WELCOME20', kind: 'pct', value: 20, min_subtotal: 0, first_booking_only: 1 },
];

const FAQS = [
  ['How do I get my ticket?', 'Once payment clears, your ticket appears under My tickets with a QR code. Show it at the entrance.'],
  ['Can I cancel a booking?', 'Yes. Open My tickets and select Cancel. Cancellations close 48 hours before the event. Refund timelines depend on the organiser.'],
  ['Are free events really free?', 'Yes. You still reserve a seat so organisers can plan capacity.'],
  ['Do you store my card details?', 'No. Card details are checked and discarded. A live version would use a certified payment provider.'],
  ['Can I use a coupon?', 'Yes. Try FOYER10 for 10 percent off, SAVE100 for ₹100 off orders of ₹999 or more, or WELCOME20 for 20 percent off your first booking.'],
];

const DEMO_USERS = [
  { name: 'Aarav Shah', email: 'demo@foyer.test', phone: '+91 98765 43210', role: 'customer' },
  { name: 'Gate Staff', email: 'staff@foyer.test', phone: '', role: 'staff' },
];
const DEMO_PASSWORD = 'password123';

// Inserts demo data only when the events table is empty. Returns true if it seeded.
function seedIfEmpty(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM events').get().n > 0) return false;

  const now = Date.now();
  const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);

  db.transaction(() => {
    const insert = (sql, rows) => {
      const stmt = db.prepare(sql);
      rows.forEach(row => stmt.run(row));
    };

    insert(`INSERT INTO events (id, emoji, title, category, city, venue, event_date, event_time, price, seats, featured, hue, description)
            VALUES (@id, @emoji, @title, @category, @city, @venue, @event_date, @event_time, @price, @seats, @featured, @hue, @description)`, EVENTS);

    insert(`INSERT INTO users (name, email, password_hash, phone, role, created_at)
            VALUES (@name, @email, @password_hash, @phone, @role, @created_at)`,
      DEMO_USERS.map(u => ({ name: u.name, email: u.email, password_hash: hash, phone: u.phone, role: u.role, created_at: now })));

    insert(`INSERT INTO reviews (event_id, user_id, author_name, stars, text, created_at)
            VALUES (@event_id, NULL, @author_name, @stars, @text, @created_at)`,
      REVIEWS.map(r => ({ event_id: r.event_id, author_name: r.author_name, stars: r.stars, text: r.text, created_at: now })));

    insert(`INSERT INTO coupons (code, kind, value, min_subtotal, first_booking_only, active)
            VALUES (@code, @kind, @value, @min_subtotal, @first_booking_only, 1)`, COUPONS);

    insert(`INSERT INTO faqs (position, question, answer) VALUES (@position, @question, @answer)`,
      FAQS.map(([question, answer], i) => ({ position: i + 1, question, answer })));
  })();

  return true;
}

if (require.main === module) {
  const db = require('./index');
  console.log(seedIfEmpty(db)
    ? `Seeded demo data. Log in with demo@foyer.test / ${DEMO_PASSWORD} (staff: staff@foyer.test).`
    : 'Database already has events. Nothing to do.');
}

module.exports = { seedIfEmpty };