const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true'
    ? { rejectUnauthorized: false }
    : undefined,
});

// Test the connection once on startup
pool.query('SELECT 1').catch((err) => {
  console.error('[database] Unable to connect to PostgreSQL:', err.message);
  console.error('[database] Check your DATABASE_URL in .env');
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
