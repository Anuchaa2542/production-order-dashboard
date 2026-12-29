const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

/** Opens the database and makes sure the schema exists. Use ':memory:' in tests. */
function openDatabase(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL'); // readers are not blocked while a write is in progress
  db.exec('PRAGMA busy_timeout = 5000'); // wait for another process instead of failing at once
  db.exec(SCHEMA);
  return db;
}

module.exports = { openDatabase };
