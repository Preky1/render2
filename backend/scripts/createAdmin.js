/**
 * Creates the first administrator account.
 *
 * Usage:
 *   1. Set DATABASE_URL in backend/.env
 *   2. Run:  node scripts/createAdmin.js
 *
 * Prompts are avoided on purpose (many hosting terminals do not support
 * interactive input). Pass values via environment variables instead:
 *
 *   ADMIN_NAME="Admin" ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="YourPassword" node scripts/createAdmin.js
 *
 * If not provided, the script asks you to type them here in the terminal.
 */
const readline = require('readline');
const bcrypt = require('bcryptjs');
const db = require('../config/database');

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => { rl.close(); resolve(answer); }));
}

async function main() {
  const name = process.env.ADMIN_NAME || (await ask('Admin name: ')).trim();
  const email = (process.env.ADMIN_EMAIL || (await ask('Admin email: '))).trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || (await ask('Admin password: ')).trim();

  if (!name || !email || !password) {
    console.error('Name, email and password are all required.');
    process.exit(1);
  }
  if (password.length < 6) {
    console.error('Password must be at least 6 characters.');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);

  try {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, name = EXCLUDED.name
       RETURNING id, name, email`,
      [name, email, hash]
    );
    console.log('Admin account saved:', rows[0]);
    console.log('You can now log in at /login with this email and password.');
  } catch (err) {
    console.error('Failed to create admin:', err.message);
  } finally {
    await db.pool.end();
  }
}

main();
