const { Pool } = require('pg');
require('dotenv').config();

// Enable SSL automatically for Render-hosted databases,
// or when DATABASE_SSL=true is set explicitly.
const dbUrl = process.env.DATABASE_URL || '';
const needsSsl =
  process.env.DATABASE_SSL === 'true' ||
  dbUrl.includes('render.com') ||
  dbUrl.includes('onrender.com');

const pool = new Pool({
  connectionString: dbUrl,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
});

// Test the connection once on startup
pool.query('SELECT 1').catch((err) => {
  console.error('[database] Unable to connect to PostgreSQL:', err.message);
  console.error('[database] Check your DATABASE_URL in .env');
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
  pool,
};
