const bcrypt = require('bcryptjs');
const db = require('../config/database');

// GET /api/users
async function getUsers(req, res) {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let conditions = [];
    let params = [];
    let idx = 1;

    if (search) {
      conditions.push(`(name ILIKE $${idx} OR email ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }
    if (role) {
      conditions.push(`role = $${idx}`);
      params.push(role);
      idx++;
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const countRes = await db.query(`SELECT COUNT(*) FROM users ${where}`, params);
    const total = parseInt(countRes.rows[0].count);

    params.push(parseInt(limit));
    params.push(offset);
    const { rows } = await db.query(
      `SELECT id, name, email, role, active, created_at FROM users ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      params
    );

    return res.json({ users: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error('[userController.getUsers]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/users
async function createUser(req, res) {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'name, email, password, and role are required' });
    }
    if (!['admin', 'student', 'staff'].includes(role)) {
      return res.status(400).json({ message: 'role must be admin, student, or staff' });
    }

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, active, created_at`,
      [name, email.toLowerCase().trim(), hash, role]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Email already in use' });
    }
    console.error('[userController.createUser]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/users/:id
async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { name, email, role, active } = req.body;
    if (name === undefined || email === undefined || role === undefined || active === undefined) {
      return res.status(400).json({ message: 'name, email, role, and active are all required' });
    }
    if (!['admin', 'student', 'staff'].includes(role)) {
      return res.status(400).json({ message: 'role must be admin, student, or staff' });
    }

    const { rows } = await db.query(
      `UPDATE users SET name=$1, email=$2, role=$3, active=$4 WHERE id=$5
       RETURNING id, name, email, role, active, created_at`,
      [name, email.toLowerCase().trim(), role, active, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'User not found' });
    return res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Email already in use' });
    }
    console.error('[userController.updateUser]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/users/:id
async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM users WHERE id=$1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'User not found' });
    return res.json({ message: 'User deleted' });
  } catch (err) {
    console.error('[userController.deleteUser]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/users/:id/reset-password
async function resetPassword(req, res) {
  try {
    const { id } = req.params;
    const { password } = req.body;
    if (!password) return res.status(400).json({ message: 'password is required' });

    const hash = await bcrypt.hash(password, 10);
    const { rowCount } = await db.query('UPDATE users SET password=$1 WHERE id=$2', [hash, id]);
    if (rowCount === 0) return res.status(404).json({ message: 'User not found' });
    return res.json({ message: 'Password reset' });
  } catch (err) {
    console.error('[userController.resetPassword]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getUsers, createUser, updateUser, deleteUser, resetPassword };
