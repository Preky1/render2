/**
 * Runs automatically before the server starts (see package.json "start").
 *
 * 1. Applies database/schema.sql (idempotent: CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS)
 * 2. Creates the first administrator if the users table is empty and
 *    ADMIN_EMAIL / ADMIN_PASSWORD env vars are set.
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

async function run() {
  const dbUrl = process.env.DATABASE_URL || '';
  const needsSsl =
    process.env.DATABASE_SSL === 'true' ||
    dbUrl.includes('render.com') ||
    dbUrl.includes('onrender.com');

  const pool = new Pool({
    connectionString: dbUrl,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });

  // 1. Apply schema
  const schemaPath = path.join(__dirname, '..', '..', 'database', 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schema);
  console.log('[migrate] schema applied');

  // 2. Bootstrap admin
  const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminName = process.env.ADMIN_NAME || 'Administrator';

  if (adminEmail && adminPassword) {
    const { rows } = await pool.query('SELECT COUNT(*) FROM users');
    const count = parseInt(rows[0].count, 10);

    if (count === 0) {
      const hash = await bcrypt.hash(adminPassword, 10);
      await pool.query(
        'INSERT INTO users (name, email, password) VALUES ($1, $2, $3)',
        [adminName, adminEmail, hash]
      );
      console.log(`[migrate] first admin created: ${adminEmail}`);
    } else {
      const { rows: existing } = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [adminEmail]
      );
      if (existing.length === 0) {
        console.log('[migrate] admin users already exist; ADMIN_EMAIL not inserted (already have an admin)');
      } else {
        console.log('[migrate] admin user already exists');
      }
    }
  }

  await pool.end();
}

run().catch((err) => {
  console.error('[migrate] FAILED:', err.message);
  process.exit(1);
});
