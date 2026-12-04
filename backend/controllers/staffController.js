const db = require('../config/database');

// GET /api/staff
async function getStaff(req, res) {
  try {
    const { search, department, faculty, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let conditions = [];
    let params = [];
    let idx = 1;

    if (search) {
      conditions.push(`(st.staff_id ILIKE $${idx} OR st.full_name ILIKE $${idx} OR st.email ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }
    if (department) {
      conditions.push(`st.department ILIKE $${idx}`);
      params.push(`%${department}%`);
      idx++;
    }
    if (faculty) {
      conditions.push(`st.faculty ILIKE $${idx}`);
      params.push(`%${faculty}%`);
      idx++;
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const countRes = await db.query(`SELECT COUNT(*) FROM staff st ${where}`, params);
    const total = parseInt(countRes.rows[0].count);

    params.push(parseInt(limit));
    params.push(offset);
    const { rows } = await db.query(
      `SELECT st.*, u.email AS user_email
       FROM staff st
       LEFT JOIN users u ON u.id = st.user_id
       ${where}
       ORDER BY st.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      params
    );
    return res.json({ staff: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error('[staffController.getStaff]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/staff
async function createStaff(req, res) {
  try {
    const { staff_id, full_name, email, phone, department, position, faculty, user_id } = req.body;
    if (!staff_id || !full_name || !email) {
      return res.status(400).json({ message: 'staff_id, full_name, and email are required' });
    }

    const { rows } = await db.query(
      `INSERT INTO staff (staff_id, full_name, email, phone, department, position, faculty, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [staff_id, full_name, email, phone || null, department || null, position || null, faculty || null, user_id || null]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      const detail = err.detail || '';
      if (detail.includes('email')) return res.status(409).json({ message: 'Email already in use' });
      return res.status(409).json({ message: 'Staff ID already in use' });
    }
    console.error('[staffController.createStaff]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/staff/:id
async function updateStaff(req, res) {
  try {
    const { id } = req.params;
    const { staff_id, full_name, email, phone, department, position, faculty, user_id } = req.body;
    if (!staff_id || !full_name || !email) {
      return res.status(400).json({ message: 'staff_id, full_name, and email are required' });
    }

    const { rows } = await db.query(
      `UPDATE staff SET staff_id=$1, full_name=$2, email=$3, phone=$4, department=$5, position=$6, faculty=$7, user_id=$8
       WHERE id=$9 RETURNING *`,
      [staff_id, full_name, email, phone || null, department || null, position || null, faculty || null, user_id || null, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Staff not found' });
    return res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      const detail = err.detail || '';
      if (detail.includes('email')) return res.status(409).json({ message: 'Email already in use' });
      return res.status(409).json({ message: 'Staff ID already in use' });
    }
    console.error('[staffController.updateStaff]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/staff/:id
async function deleteStaff(req, res) {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM staff WHERE id=$1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Staff not found' });
    return res.json({ message: 'Staff deleted' });
  } catch (err) {
    console.error('[staffController.deleteStaff]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getStaff, createStaff, updateStaff, deleteStaff };
