const { createOrderRepository } = require('../src/orders/order.repository');
const { openDatabase } = require('../src/db/connection');

const TODAY = '2027-01-10';
let db;
let repository;
beforeEach(() => {
  db = openDatabase(':memory:');
  repository = createOrderRepository(db);
});
afterEach(() => db.close());

const scoreOf = (quantity, dueDate) => {
  const id = repository.create({ productName: 'Part', quantity, dueDate });
  return repository.findById(id, TODAY).priorityScore;
};

test.each([
  ['due today with full volume', 1000, '2027-01-10', 100],
   ['1 day overdue adds 5 points', 100, '2027-01-09', 78],
  ['4 days overdue adds 20 points', 100, '2027-01-06', 93],
  ['the total stops at 100', 1000, '2026-12-01', 100],
  ['halfway to the 30-day horizon, half volume', 500, '2027-01-25', 50],
  ['far away and small', 1, '2027-12-31', 0],
  ['volume points stop growing at 1,000 units', 50_000, '2027-12-31', 30],
])('%s', (_case, quantity, dueDate, expected) => {
  expect(scoreOf(quantity, dueDate)).toBe(expected);
});

test('completed orders score 0', () => {
  const id = repository.create({ productName: 'Part', quantity: 1000, dueDate: TODAY });
  repository.changeStatus(id, 'Pending', 'In Progress');
  repository.changeStatus(id, 'In Progress', 'Completed');
  expect(repository.findById(id, TODAY).priorityScore).toBe(0);
});

test('a status change based on stale data is refused', () => {
  const id = repository.create({ productName: 'Part', quantity: 1, dueDate: TODAY });
  expect(repository.changeStatus(id, 'Pending', 'In Progress')).toBe(true);
  expect(repository.changeStatus(id, 'Pending', 'In Progress')).toBe(false);
});
