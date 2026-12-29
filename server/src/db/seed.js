const { loadConfig, loadEnvFile } = require('../config');
const { todayIn, addDays } = require('../dates');
const { openDatabase } = require('./connection');

const SAMPLE_ORDERS = [
  ['Gearbox housing GH-200', 850, 'In Progress', 2],
  ['Conveyor roller 60 mm', 1200, 'Pending', 5],
  ['Hydraulic pump HP-15', 40, 'Pending', -1],
  ['Control panel CP-8', 75, 'In Progress', 9],
  ['Stainless bracket SB-3', 3000, 'Pending', 21],
  ['Bearing block UCP-205', 500, 'Completed', -4],
  ['Motor mount plate', 260, 'Pending', 14],
  ['Packaging film 500 mm', 90, 'Completed', -10],
  ['Sensor cable M12 5 m', 640, 'In Progress', 4],
  ['Drive shaft DS-40', 120, 'Pending', 30],
  ['Rubber seal kit RS-9', 2200, 'Pending', 7],
  ['Cooling fan 120 mm', 310, 'Pending', 45],
];

/** Fills an empty table with sample orders. Due dates are relative to today. */
function seedOrders(db, today) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM orders').get();
  if (count > 0) return 0;

  const insert = db.prepare(
    'INSERT INTO orders (product_name, quantity, status, due_date) VALUES (?, ?, ?, ?)',
  );
  db.exec('BEGIN');
  try {
    for (const [name, quantity, status, dueInDays] of SAMPLE_ORDERS) {
      insert.run(name, quantity, status, addDays(today, dueInDays));
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return SAMPLE_ORDERS.length;
}

if (require.main === module) {
  loadEnvFile();
  const config = loadConfig();
  const db = openDatabase(config.databaseFile);
  const added = seedOrders(db, todayIn(config.businessTimezone));
  db.close();
  console.log(added ? `Added ${added} sample orders.` : 'Orders already exist, nothing was added.');
}

module.exports = { seedOrders };
