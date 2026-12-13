const config = require('../config');

// Express error handler. Keep all four parameters so Express treats it as one.
module.exports = function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.', code: 'BAD_JSON' });
  }
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  const hide = status >= 500 && config.env === 'production';
  res.status(status).json({
    error: hide ? 'Something went wrong.' : err.message,
    code: hide ? 'SERVER_ERROR' : err.code || 'ERROR',
  });
};
