const jwt = require('jsonwebtoken');
const request = require('supertest');
const { loadConfig } = require('../src/config');
const { createTestApi, CREDENTIALS } = require('./helpers');

let api;
beforeEach(async () => {
  api = await createTestApi();
});
afterEach(() => api.db.close());

test('orders cannot be read without a token', async () => {
  expect((await request(api.app).get('/api/orders')).status).toBe(401);
});

test.each([
  ['a token signed with another secret', jwt.sign({}, 'other-secret')],
  ['an expired token', jwt.sign({}, 'test-secret', { expiresIn: -10 })],
  ['an unsigned token', jwt.sign({}, '', { algorithm: 'none' })],
])('refuses %s', async (_case, token) => {
  const res = await request(api.app).get('/api/orders').set('Authorization', `Bearer ${token}`);
  expect(res.status).toBe(401);
});

test('a wrong password gets no token', async () => {
  const res = await request(api.app)
    .post('/api/auth/login')
    .send({ ...CREDENTIALS, password: 'nope' });
  expect(res.status).toBe(401);
  expect(res.body.token).toBeUndefined();
});

test('repeated wrong passwords are blocked', async () => {
  const attempt = () =>
    request(api.app).post('/api/auth/login').send({ ...CREDENTIALS, password: 'nope' });
  for (let i = 0; i < 10; i += 1) await attempt();
  expect((await attempt()).status).toBe(429);
});

test('production refuses to start without a JWT secret', () => {
  expect(() => loadConfig({ NODE_ENV: 'production', DEMO_PASSWORD: 'x' })).toThrow('JWT_SECRET');
});
