const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const { createAuth } = require('./auth/auth');
const { ApiError, errorHandler } = require('./http/errors');
const { createOrderRepository } = require('./orders/order.repository');
const { createOrderRouter } = require('./orders/order.routes');
const { createOrderService } = require('./orders/order.service');

const CLIENT_BUILD = path.join(__dirname, '..', '..', 'client', 'dist');

/** Wires the app together. Everything it needs is passed in, which keeps tests isolated. */
function createApp({ db, authConfig, getToday }) {
  const auth = createAuth(authConfig);
  const orderService = createOrderService({ repository: createOrderRepository(db), getToday });

  const app = express();
  // Safari would rewrite http://localhost assets to https with this directive on.
  // Behind HTTPS, the proxy should handle the redirect.
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', auth.router);
  app.use('/api/orders', auth.requireAuth, createOrderRouter({ orderService, getToday }));
  app.use('/api', (req, res, next) => next(ApiError.notFound('This API route does not exist.')));

  // After `npm run build`, one process serves both the API and the dashboard.
  if (fs.existsSync(CLIENT_BUILD)) app.use(express.static(CLIENT_BUILD));

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
