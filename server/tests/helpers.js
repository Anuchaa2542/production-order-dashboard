const request = require('supertest');
const { createApp } = require('../src/app');
const { openDatabase } = require('../src/db/connection');

const TODAY = '2027-01-10';
const CREDENTIALS = { username: 'tester', password: 'test-password' };

/** A fresh app on an in-memory database with a fixed "today". */
async function createTestApi() {
  const db = openDatabase(':memory:');
  const app = createApp({
    db,
    authConfig: { ...CREDENTIALS, jwtSecret: 'test-secret', jwtExpiresIn: '1h' },
    getToday: () => TODAY,
  });
  const login = await request(app).post('/api/auth/login').send(CREDENTIALS);
  const authed = (method, url) =>
    request(app)[method](url).set('Authorization', `Bearer ${login.body.token}`);

  return {
    app,
    db,
    get: (url) => authed('get', url),
    post: (url, body) => authed('post', url).send(body),
    patch: (url, body) => authed('patch', url).send(body),
  };
}

const newOrder = (overrides = {}) => ({
  productName: 'Gearbox housing',
  quantity: 100,
  dueDate: '2027-01-25',
  ...overrides,
});

module.exports = { createTestApi, newOrder, TODAY, CREDENTIALS };
