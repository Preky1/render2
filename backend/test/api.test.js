/**
 * End-to-end API test for the Student Tax MIS backend.
 *
 * Runs the real Express server against an in-memory PostgreSQL instance
 * (pg-mem) loaded with the production schema from database/schema.sql.
 * Verifies: server start, login, JWT protection, student CRUD,
 * payment CRUD, search, and dashboard statistics.
 *
 * Run from backend/:  npm test
 */
process.env.JWT_SECRET = 'test-secret';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.PORT = '5051';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/student_tax_mis_test';

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { newDb } = require('pg-mem');

// ---- Create in-memory Postgres and load the real schema ----
const mem = newDb();
let schema = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'schema.sql'), 'utf8');
// Strip comments
schema = schema.replace(/--.*$/gm, '');
// pg-mem doesn't support PL/pgSQL DO blocks, so remove them
schema = schema.replace(/DO \$\$.*?\$\$/gs, '');
mem.public.query(schema);

async function seedAdmin() {
  const hash = await bcrypt.hash('Admin123!', 10);
  await mem.public.query(
    `INSERT INTO users (name, email, password, role) VALUES ('Test Admin', 'admin@test.com', '${hash}', 'admin')`
  );
}
async function seedStudents() {
  const rows = [
    ['ST001', 'Alice Uwase', 'alice@test.com', '0788888881', 'Computer Science', 2],
    ['ST002', 'Bob Mugisha', 'bob@test.com', '0788888882', 'Law', 3],
    ['ST003', 'Claude Niyonkuru', 'claude@test.com', '0788888883', 'Nursing', 1],
  ];
  for (const r of rows) {
    await mem.public.query(
      `INSERT INTO students (student_id, full_name, email, phone, program, year) VALUES ('${r[0]}','${r[1]}','${r[2]}','${r[3]}','${r[4]}',${r[5]})`
    );
  }
}

(async () => {
  await seedAdmin();
  await seedStudents();

  // Patch the 'pg' module so the server talks to pg-mem
  const pgAdapter = mem.adapters.createPg();
  const pgPath = require.resolve('pg');
  require.cache[pgPath] = { id: pgPath, filename: pgPath, loaded: true, exports: pgAdapter };

  const BASE = `http://127.0.0.1:${process.env.PORT}`;

  const fetchFn = async (url, opts) => {
    const r = await fetch(url, opts);
    let data = null;
    try { data = await r.json(); } catch { /* no body */ }
    return { status: r.status, data };
  };

  let passed = 0;
  let failed = 0;
  const check = (name, cond, extra) => {
    if (cond) { passed++; console.log(`  PASS  ${name}`); }
    else { failed++; console.error(`  FAIL  ${name}`, extra ?? ''); }
  };

  // Start server
  require('../server.js');
  await new Promise((r) => setTimeout(r, 800));

  try {
    // 1. Health
    let res = await fetchFn(`${BASE}/api/health`);
    check('GET /api/health', res.status === 200 && res.data.status === 'ok');

    // 2. Protected route rejects without token
    res = await fetchFn(`${BASE}/api/students`);
    check('students protected without token (401)', res.status === 401);

    // 3. Login with wrong password
    res = await fetchFn(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@test.com', password: 'wrong' }),
    });
    check('login rejects wrong password (401)', res.status === 401);

    // 4. Login success
    res = await fetchFn(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@test.com', password: 'Admin123!' }),
    });
    check('login returns 200 + token', res.status === 200 && !!res.data.token);
    const token = res.data.token;

    const auth = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    // 5. JWT works on protected route
    res = await fetchFn(`${BASE}/api/auth/me`, { headers: auth });
    check('GET /api/auth/me with JWT', res.status === 200 && res.data.email === 'admin@test.com');

    // 6. Students list
    res = await fetchFn(`${BASE}/api/students`, { headers: auth });
    check('GET /api/students', res.status === 200 && res.data.total === 3);

    // 7. Create student
    res = await fetchFn(`${BASE}/api/students`, {
      method: 'POST', headers: auth,
      body: JSON.stringify({ student_id: 'ST004', full_name: 'Diane Ingabire', email: 'diane@test.com', phone: '0788888884', program: 'Accounting', year: 2 }),
    });
    check('POST /api/students', res.status === 201 && res.data.student_id === 'ST004');
    const student4Id = res.data.id;

    // 8. Duplicate student ID rejected
    res = await fetchFn(`${BASE}/api/students`, {
      method: 'POST', headers: auth,
      body: JSON.stringify({ student_id: 'ST004', full_name: 'Dup', email: 'dup@test.com', phone: '07', program: 'Law', year: 1 }),
    });
    check('duplicate student ID rejected (409)', res.status === 409);

    // 9. Update student
    res = await fetchFn(`${BASE}/api/students/${student4Id}`, {
      method: 'PUT', headers: auth,
      body: JSON.stringify({ student_id: 'ST004', full_name: 'Diane Ingabire U.', email: 'diane@test.com', phone: '0788888884', program: 'Accounting', year: 3 }),
    });
    check('PUT /api/students/:id', res.status === 200 && res.data.year === 3);

    // 10. Payments
    res = await fetchFn(`${BASE}/api/payments`, {
      method: 'POST', headers: auth,
      body: JSON.stringify({ student_id: 1, amount: 50000, payment_reference: 'PAY-001', payment_date: '2026-11-01', status: 'PAID' }),
    });
    check('POST /api/payments', res.status === 201 && Number(res.data.amount) === 50000);

    res = await fetchFn(`${BASE}/api/payments`, {
      method: 'POST', headers: auth,
      body: JSON.stringify({ student_id: 2, amount: 30000, payment_reference: 'PAY-002', payment_date: '2026-11-05', status: 'PAID' }),
    });
    check('POST /api/payments (2nd)', res.status === 201);

    res = await fetchFn(`${BASE}/api/payments`, {
      method: 'POST', headers: auth,
      body: JSON.stringify({ student_id: 3, amount: 20000, payment_reference: 'PAY-003', payment_date: '2026-11-10', status: 'PENDING' }),
    });
    check('POST /api/payments (3rd, pending)', res.status === 201);

    // 11. Duplicate payment reference rejected
    res = await fetchFn(`${BASE}/api/payments`, {
      method: 'POST', headers: auth,
      body: JSON.stringify({ student_id: 1, amount: 1000, payment_reference: 'PAY-001', payment_date: '2026-11-11', status: 'PENDING' }),
    });
    check('duplicate payment reference rejected (409)', res.status === 409);

    // 12. List payments + search
    res = await fetchFn(`${BASE}/api/payments`, { headers: auth });
    check('GET /api/payments', res.status === 200 && res.data.total === 3);

    res = await fetchFn(`${BASE}/api/payments?search=PAY-001`, { headers: auth });
    check('payment search by reference', res.status === 200 && res.data.total === 1 && res.data.payments[0].payment_reference === 'PAY-001');

    res = await fetchFn(`${BASE}/api/payments?search=Alice`, { headers: auth });
    check('payment search by student name', res.status === 200 && res.data.total === 1);

    // 13. Payment update
    res = await fetchFn(`${BASE}/api/payments/3`, {
      method: 'PUT', headers: auth,
      body: JSON.stringify({ student_id: 3, amount: 20000, payment_reference: 'PAY-003', payment_date: '2026-11-12', status: 'PAID' }),
    });
    check('PUT /api/payments/:id', res.status === 200 && res.data.status === 'PAID');

    // 14. Student detail with payment summary
    res = await fetchFn(`${BASE}/api/students/1`, { headers: auth });
    check(
      'GET /api/students/:id payment summary',
      res.status === 200 &&
        Number(res.data.paymentSummary.total_paid) === 50000 &&
        res.data.paymentSummary.payment_count === 1 &&
        res.data.paymentSummary.payment_status === 'PAID'
    );

    // 15. Student search
    res = await fetchFn(`${BASE}/api/students?search=bob`, { headers: auth });
    check('student search', res.status === 200 && res.data.total === 1);

    // 16. Dashboard stats
    res = await fetchFn(`${BASE}/api/dashboard/stats`, { headers: auth });
    check(
      'GET /api/dashboard/stats',
      res.status === 200 &&
        Number(res.data.stats.total_students) === 4 &&
        Number(res.data.stats.paid_students) === 3 &&
        Number(res.data.stats.unpaid_students) === 1 &&
        Number(res.data.stats.total_payments) === 3 &&
        Number(res.data.stats.total_collected) === 100000 &&
        res.data.recentPayments.length === 3,
      JSON.stringify(res.data)
    );

    // 17. Delete payment
    res = await fetchFn(`${BASE}/api/payments/2`, { method: 'DELETE', headers: auth });
    check('DELETE /api/payments/:id', res.status === 200);

    // 18. Delete student (cascades payments)
    res = await fetchFn(`${BASE}/api/students/${student4Id}`, { method: 'DELETE', headers: auth });
    check('DELETE /api/students/:id', res.status === 200);

    // 19. 404s
    res = await fetchFn(`${BASE}/api/students/9999`, { headers: auth });
    check('missing student returns 404', res.status === 404);

  } catch (err) {
    failed++;
    console.error('Test crashed:', err);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
