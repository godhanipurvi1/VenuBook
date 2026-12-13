require('dotenv/config');
const path = require('path');

const env = process.env.NODE_ENV || 'development';
const secret = process.env.JWT_SECRET || '';

if (!secret) {
  throw new Error('JWT_SECRET must be set in .env');
}

module.exports = {
  env,
  port: Number(process.env.PORT) || 3000,
  jwtSecret: secret,
  dbFile: process.env.DB_FILE || path.join(__dirname, '..', 'data', 'foyer.db'),
  cookieName: 'foyer_session',
  sessionDays: 7,
  bookingFeePerTicket: 15,
  maxTicketsPerOrder: 8,
  cancelCutoffHours: 48,
};