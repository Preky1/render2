const bcrypt = require('bcryptjs');
const db = require('../config/database');

// GET /api/students
async function getStudents(req, res) {
  const { search, page = 1, limit = 20 } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  try {
    let baseWhere = '';
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      baseWhere = `WHERE s.student_id ILIKE $1 OR s.full_name ILIKE $1 OR s.email ILIKE $1`;
    }

    const countResult = await db.query(
      `SELECT COUNT(*) FROM students s ${baseWhere}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const paginationParams = [...params, Number(limit), offset];
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    const { rows } = await db.query(
      `SELECT * FROM students
       ${baseWhere.replace(/ s\./g, ' students.')}
       ORDER BY created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      paginationParams
    );

    // Payment aggregates per student (one simple grouped query)
    let aggregates = {};
    if (rows.length > 0) {
      const ids = rows.map((r) => r.id);
      const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
      const aggResult = await db.query(
        `SELECT student_id,
                COUNT(*) AS payment_count,
                SUM(CASE WHEN status = 'PAID' THEN amount ELSE 0 END) AS total_paid,
                COUNT(CASE WHEN status = 'PAID' THEN 1 END) AS paid_count
         FROM payments
         WHERE student_id IN (${placeholders})
         GROUP BY student_id`,
        ids
      );
      aggregates = Object.fromEntries(
        aggResult.rows.map((r) => [r.student_id, r])
      );
    }

    const students = rows.map((s) => {
      const agg = aggregates[s.id];
      return {
        ...s,
        total_paid: agg ? Number(agg.total_paid) : 0,
        payment_count: agg ? Number(agg.payment_count) : 0,
        payment_status: agg && Number(agg.paid_count) > 0 ? 'PAID' : 'UNPAID',
      };
    });

    return res.json({ students, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error('[studentController.getStudents]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/students/:id
async function getStudentById(req, res) {
  const { id } = req.params;

  try {
    const { rows } = await db.query(
      'SELECT * FROM students WHERE id = $1',
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Student not found' });

    const student = rows[0];

    // Payment summary
    const paymentResult = await db.query(
      `SELECT
         COUNT(*) AS payment_count,
         COALESCE(SUM(amount) FILTER (WHERE status = 'PAID'), 0) AS total_paid,
         MAX(payment_date) FILTER (WHERE status = 'PAID') AS latest_payment_date,
         CASE WHEN COUNT(*) FILTER (WHERE status = 'PAID') > 0 THEN 'PAID' ELSE 'UNPAID' END AS payment_status
       FROM payments
       WHERE student_id = $1`,
      [id]
    );

    // Individual payments
    const paymentsResult = await db.query(
      `SELECT * FROM payments WHERE student_id = $1 ORDER BY payment_date DESC`,
      [id]
    );

    return res.json({
      student,
      paymentSummary: paymentResult.rows[0],
      payments: paymentsResult.rows,
    });
  } catch (err) {
    console.error('[studentController.getStudentById]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/students
async function createStudent(req, res) {
  const {
    student_id, full_name, email, phone, program, year,
    campus, faculty, option_field,
    create_account, password,
  } = req.body;

  if (!student_id || !full_name || !email || !phone || !program || !year) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    let userId = null;

    // Optionally create a linked student user account
    if (create_account) {
      const pwd = password || student_id; // default password = student ID
      const hash = await bcrypt.hash(pwd, 10);
      const userResult = await client.query(
        `INSERT INTO users (name, email, password, role)
         VALUES ($1, $2, $3, 'student')
         RETURNING id`,
        [full_name.trim(), email.toLowerCase().trim(), hash]
      );
      userId = userResult.rows[0].id;
    }

    const { rows } = await client.query(
      `INSERT INTO students (user_id, student_id, full_name, email, phone, program, year, campus, faculty, option_field)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        userId,
        student_id.trim(),
        full_name.trim(),
        email.toLowerCase().trim(),
        phone.trim(),
        program.trim(),
        Number(year),
        campus || 'Main Campus',
        faculty || null,
        option_field || null,
      ]
    );

    await client.query('COMMIT');
    return res.status(201).json({
      ...rows[0],
      account_created: !!userId,
      default_password: create_account && !password ? student_id.trim() : undefined,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      const field = err.constraint && err.constraint.includes('email') ? 'email' : 'student ID';
      return res.status(409).json({ message: `A student with this ${field} already exists` });
    }
    console.error('[studentController.createStudent]', err);
    return res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
}

// PUT /api/students/:id
async function updateStudent(req, res) {
  const { id } = req.params;
  const { student_id, full_name, email, phone, program, year } = req.body;

  if (!student_id || !full_name || !email || !phone || !program || !year) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const { rows } = await db.query(
      `UPDATE students
       SET student_id = $1, full_name = $2, email = $3, phone = $4, program = $5, year = $6
       WHERE id = $7
       RETURNING *`,
      [student_id.trim(), full_name.trim(), email.toLowerCase().trim(), phone.trim(), program.trim(), Number(year), id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Student not found' });
    return res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      const field = err.constraint && err.constraint.includes('email') ? 'email' : 'student ID';
      return res.status(409).json({ message: `A student with this ${field} already exists` });
    }
    console.error('[studentController.updateStudent]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/students/:id
async function deleteStudent(req, res) {
  const { id } = req.params;
  try {
    const { rowCount } = await db.query('DELETE FROM students WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Student not found' });
    return res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    console.error('[studentController.deleteStudent]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getStudents, getStudentById, createStudent, updateStudent, deleteStudent };
