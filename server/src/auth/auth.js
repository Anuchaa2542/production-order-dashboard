const crypto = require('node:crypto');
const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const { ApiError } = require('../http/errors');

const sha256 = (text) => crypto.createHash('sha256').update(String(text)).digest();

/** Compares in constant time, so response time does not reveal how much of a guess was right. */
const safeEqual = (a, b) => crypto.timingSafeEqual(sha256(a), sha256(b));

function createAuth({ username, password, jwtSecret, jwtExpiresIn }) {
  const router = Router();

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many sign-in attempts. Try again later.')),
  });

  router.post('/login', loginLimiter, (req, res) => {
    const { username: givenName = '', password: givenPassword = '' } = req.body ?? {};
    const nameMatches = safeEqual(givenName, username);
    const passwordMatches = safeEqual(givenPassword, password);
    if (!nameMatches || !passwordMatches) {
      throw ApiError.unauthorized('Wrong username or password.');
    }
    const token = jwt.sign({}, jwtSecret, { subject: username, expiresIn: jwtExpiresIn });
    res.json({ token, user: { username } });
  });

  function requireAuth(req, res, next) {
    const [scheme, token] = (req.get('authorization') || '').split(' ');
    if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();
    try {
      req.user = { username: jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }).sub };
    } catch {
      throw ApiError.unauthorized('Your session has expired. Please sign in again.');
    }
    next();
  }

  return { router, requireAuth };
}

module.exports = { createAuth };
