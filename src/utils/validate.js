const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Trims and limits a string. Anything that is not a string becomes ''.
const str = (value, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

const isEmail = value => typeof value === 'string' && value.length <= 254 && EMAIL.test(value);

const toInt = (value, fallback = 0) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
};

module.exports = { str, isEmail, toInt };