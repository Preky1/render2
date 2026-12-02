/**
 * Runs automatically before the server starts (see package.json "start").
 *
 * 1. Applies database/schema.sql (idempotent)
 * 2. Upserts the administrator — creates on first boot, resets password on
 *    every redeploy so ADMIN_PASSWORD is always the source of truth.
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

  // 2. Upsert admin — always syncs email + password from env vars
  const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminName = process.env.ADMIN_NAME || 'Administrator';

  if (adminEmail && adminPassword) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email)
       DO UPDATE SET password = EXCLUDED.password, name = EXCLUDED.name`,
      [adminName, adminEmail, hash]
    );
    console.log(`[migrate] admin upserted: ${adminEmail}`);
  } else {
    console.log('[migrate] ADMIN_EMAIL or ADMIN_PASSWORD not set — skipping admin upsert');
  }

  await pool.end();
}

run().catch((err) => {
  console.error('[migrate] FAILED:', err.message);
  process.exit(1);
});
