const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { attachUser } = require('./middleware/auth');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());
  app.use('/api', attachUser, routes);
  app.get('/hub', (_req, res) => res.type('html').send(require('./hub-page')()));
  app.use('/sides', express.static(path.join(__dirname, '..', 'sides')));
  app.use(express.static(PUBLIC_DIR));
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };

