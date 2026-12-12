const config = require('./src/config');
const db = require('./src/db');
const { seedIfEmpty } = require('./src/db/seed');
const { createApp } = require('./src/app');

seedIfEmpty(db);

createApp().listen(config.port, () => {
  console.log(`Foyer is running at http://localhost:${config.port}`);
});