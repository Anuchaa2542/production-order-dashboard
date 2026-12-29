const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ENV_FILE = path.join(__dirname, '..', '.env');

/** Loads server/.env when it exists. Variables that are already set win. */
function loadEnvFile() {
  if (fs.existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
}

/** Reads settings from the environment once, so other modules never touch process.env. */
function loadConfig(env = process.env) {
  const isProduction = env.NODE_ENV === 'production';

  if (isProduction && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set when NODE_ENV=production');
  }
  if (isProduction && !env.DEMO_PASSWORD) {
    throw new Error('DEMO_PASSWORD must be set when NODE_ENV=production');
  }

  return {
    port: Number(env.PORT) || 3000,
    databaseFile: path.resolve(__dirname, '..', env.DATABASE_FILE || './data/orders.db'),
    businessTimezone: env.BUSINESS_TIMEZONE || 'Asia/Kuala_Lumpur',
    auth: {
      username: env.DEMO_USERNAME || 'manager',
      password: env.DEMO_PASSWORD || 'manager123',
      // Without a configured secret, a random one is used: tokens stop working after a restart.
      jwtSecret: env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
      jwtExpiresIn: env.JWT_EXPIRES_IN || '8h',
    },
  };
}

module.exports = { loadConfig, loadEnvFile };
