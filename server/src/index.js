const { createApp } = require('./app');
const { loadConfig, loadEnvFile } = require('./config');
const { todayIn } = require('./dates');
const { openDatabase } = require('./db/connection');

loadEnvFile();
const config = loadConfig();
const db = openDatabase(config.databaseFile);
const app = createApp({
  db,
  authConfig: config.auth,
  getToday: () => todayIn(config.businessTimezone),
});

const server = app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${config.port}`);
});

function shutDown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);
