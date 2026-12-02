const db = require('../config/database');

// GET /api/payments
async function getPayments(req, res) {
  const { search, status, page = 1, limit = 20 } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  try {
    const conditions = [];
    const params = [];
    let idx = 1;

    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(s.student_id ILIKE $${idx} OR s.full_name ILIKE $${idx} OR p.payment_reference ILIKE $${idx})`
      );
      idx++;
    }

    if (status && (status === 'PAID' || status === 'PENDING')) {
      params.push(status);
      conditions.push(`p.status = $${idx}`);
      idx++;
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const countResult = await db.query(
      `SELECT COUNT(*) FROM payments p
       JOIN students s ON s.id = p.student_id
       ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    params.push(Number(limit), offset);
    const limitIdx = idx;
    const offsetIdx = idx + 1;

    const { rows } = await db.query(
      `SELECT p.*,
              s.full_name AS student_name,
              s.student_id AS student_code,
              s.program,
              s.year
       FROM payments p
       JOIN students s ON s.id = p.student_id
       ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params
    );

    return res.json({ payments: rows, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error('[paymentController.getPayments]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/payments/:id
async function getPaymentById(req, res) {
  const { id } = req.params;
  try {
    const { rows } = await db.query(
      `SELECT p.*,
              s.full_name AS student_name,
              s.student_id AS student_code,
              s.program,
              s.year
       FROM payments p
       JOIN students s ON s.id = p.student_id
       WHERE p.id = $1`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Payment not found' });
    return res.json(rows[0]);
  } catch (err) {
    console.error('[paymentController.getPaymentById]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/payments
async function createPayment(req, res) {
  const { student_id, amount, payment_reference, payment_date, status } = req.body;

  if (!student_id || !amount || !payment_reference || !payment_date || !status) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  if (!['PAID', 'PENDING'].includes(status)) {
    return res.status(400).json({ message: 'Status must be PAID or PENDING' });
  }

  try {
    // Verify student exists
    const { rows: studentRows } = await db.query('SELECT id FROM students WHERE id = $1', [student_id]);
    if (studentRows.length === 0) return res.status(404).json({ message: 'Student not found' });

    const { rows } = await db.query(
      `INSERT INTO payments (student_id, amount, payment_reference, payment_date, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [Number(student_id), Number(amount), payment_reference.trim(), payment_date, status]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'A payment with this reference already exists' });
    }
    console.error('[paymentController.createPayment]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/payments/:id
async function updatePayment(req, res) {
  const { id } = req.params;
  const { student_id, amount, payment_reference, payment_date, status } = req.body;

  if (!student_id || !amount || !payment_reference || !payment_date || !status) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  if (!['PAID', 'PENDING'].includes(status)) {
    return res.status(400).json({ message: 'Status must be PAID or PENDING' });
  }

  try {
    const { rows } = await db.query(
      `UPDATE payments
       SET student_id = $1, amount = $2, payment_reference = $3, payment_date = $4, status = $5
       WHERE id = $6
       RETURNING *`,
      [Number(student_id), Number(amount), payment_reference.trim(), payment_date, status, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Payment not found' });
    return res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'A payment with this reference already exists' });
    }
    console.error('[paymentController.updatePayment]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/payments/:id
async function deletePayment(req, res) {
  const { id } = req.params;
  try {
    const { rowCount } = await db.query('DELETE FROM payments WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Payment not found' });
    return res.json({ message: 'Payment deleted successfully' });
  } catch (err) {
    console.error('[paymentController.deletePayment]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getPayments, getPaymentById, createPayment, updatePayment, deletePayment };
