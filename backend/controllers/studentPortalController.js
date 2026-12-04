const db = require('../config/database');

// GET /api/student/profile - Get current student's profile
async function getMyProfile(req, res) {
  try {
    const { rows } = await db.query(
      'SELECT * FROM students WHERE user_id = $1',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    return res.json(rows[0]);
  } catch (err) {
    console.error('[studentPortalController.getMyProfile]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/student/payments - Get current student's payments
async function getMyPayments(req, res) {
  try {
    // First get the student record
    const { rows: studentRows } = await db.query(
      'SELECT id FROM students WHERE user_id = $1',
      [req.user.id]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const studentId = studentRows[0].id;

    // Get payments
    const { rows } = await db.query(
      `SELECT * FROM payments
       WHERE student_id = $1
       ORDER BY payment_date DESC`,
      [studentId]
    );

    // Calculate totals
    const totalPaid = rows
      .filter((p) => p.status === 'PAID')
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const totalPending = rows
      .filter((p) => p.status === 'PENDING')
      .reduce((sum, p) => sum + Number(p.amount), 0);

    return res.json({
      payments: rows,
      summary: {
        total_paid: totalPaid,
        total_pending: totalPending,
        payment_count: rows.length,
      },
    });
  } catch (err) {
    console.error('[studentPortalController.getMyPayments]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/student/dashboard - Student dashboard stats
async function getDashboard(req, res) {
  try {
    const { rows: studentRows } = await db.query(
      'SELECT * FROM students WHERE user_id = $1',
      [req.user.id]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const student = studentRows[0];
    const studentId = student.id;

    // Get payment summary
    const { rows: paymentRows } = await db.query(
      `SELECT
         COUNT(*) AS payment_count,
         COALESCE(SUM(amount) FILTER (WHERE status = 'PAID'), 0) AS total_paid,
         COALESCE(SUM(amount) FILTER (WHERE status = 'PENDING'), 0) AS total_pending
       FROM payments
       WHERE student_id = $1`,
      [studentId]
    );

    const paymentSummary = paymentRows[0];

    // Get recent payments
    const { rows: recentPayments } = await db.query(
      `SELECT * FROM payments
       WHERE student_id = $1
       ORDER BY created_at DESC
       LIMIT 5`,
      [studentId]
    );

    return res.json({
      student,
      payments: {
        total_paid: Number(paymentSummary.total_paid),
        total_pending: Number(paymentSummary.total_pending),
        payment_count: Number(paymentSummary.payment_count),
      },
      recent_payments: recentPayments,
    });
  } catch (err) {
    console.error('[studentPortalController.getDashboard]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/student/courses - Get current student's enrolled courses
async function getMyCourses(req, res) {
  try {
    const { rows: sRows } = await db.query(
      'SELECT id FROM students WHERE user_id=$1', [req.user.id]
    );
    if (!sRows.length) return res.status(404).json({ message: 'Student not found' });
    const { rows } = await db.query(
      `SELECT e.status, e.enrolled_at, c.code, c.title, c.credits, c.faculty
       FROM enrollments e JOIN courses c ON c.id = e.course_id
       WHERE e.student_id = $1 ORDER BY e.enrolled_at DESC`,
      [sRows[0].id]
    );
    return res.json({ courses: rows });
  } catch (err) {
    console.error('[studentPortalController.getMyCourses]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getMyProfile, getMyPayments, getDashboard, getMyCourses };
