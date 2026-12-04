const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const { rows } = await db.query(
      'SELECT id, name, email, password, role, active FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.active === false) {
      return res.status(401).json({ message: 'Account deactivated' });
    }

    // If student, also fetch their student record
    let studentData = null;
    if (user.role === 'student') {
      const { rows: sRows } = await db.query(
        'SELECT * FROM students WHERE user_id = $1',
        [user.id]
      );
      if (sRows.length > 0) studentData = sRows[0];
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      student: studentData,
    });
  } catch (err) {
    console.error('[authController.login]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/auth/me
async function getMe(req, res) {
  try {
    const { rows } = await db.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'User not found' });

    const user = rows[0];
    let studentData = null;

    if (user.role === 'student') {
      const { rows: sRows } = await db.query(
        'SELECT * FROM students WHERE user_id = $1',
        [user.id]
      );
      if (sRows.length > 0) studentData = sRows[0];
    }

    return res.json({ ...user, student: studentData });
  } catch (err) {
    console.error('[authController.getMe]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { login, getMe };
