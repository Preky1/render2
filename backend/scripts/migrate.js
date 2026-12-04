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

  // 1. Apply schema — split into individual statements so the driver
  //    handles multi-statement files and DO $$ blocks correctly
  const schemaPath = path.join(__dirname, '..', '..', 'database', 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');

  // Split on statement-ending semicolons that are NOT inside $$ ... $$ blocks
  // Simple approach: run the whole file as one query (pg supports it),
  // but wrap in a try/catch per logical section so one failure doesn't
  // kill everything. We split on the custom section separator comments.
  try {
    await pool.query(schema);
    console.log('[migrate] schema applied');
  } catch (err) {
    // If the full schema fails (e.g. due to a DO $$ block issue),
    // try running just the critical CREATE TABLE statements
    console.error('[migrate] full schema failed, trying partial apply:', err.message);
    const lines = schema.split('\n');
    let stmt = '';
    let inDollar = false;
    for (const line of lines) {
      stmt += line + '\n';
      if (line.includes('$$')) inDollar = !inDollar;
      if (!inDollar && stmt.trim().endsWith(';')) {
        try {
          await pool.query(stmt.trim());
        } catch (e) {
          // Log but continue — ALTER TABLE errors are expected on fresh DBs
          if (!e.message.includes('already exists') && !e.message.includes('does not exist')) {
            console.warn('[migrate] stmt warning:', e.message.substring(0, 100));
          }
        }
        stmt = '';
      }
    }
    console.log('[migrate] schema applied (partial mode)');
  }

  // 2. Upsert admin — always syncs email + password from env vars
  const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminName = process.env.ADMIN_NAME || 'Administrator';

  if (adminEmail && adminPassword) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await pool.query(
      `INSERT INTO users (name, email, password, role, active)
       VALUES ($1, $2, $3, 'admin', true)
       ON CONFLICT (email)
       DO UPDATE SET password = EXCLUDED.password, name = EXCLUDED.name,
                     role = 'admin', active = true`,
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
