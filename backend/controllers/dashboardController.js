const db = require('../config/database');

// GET /api/dashboard/stats
async function getStats(req, res) {
  try {
    const totals = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM students) AS total_students,
         (SELECT COUNT(DISTINCT student_id) FROM payments WHERE status = 'PAID') AS paid_students,
         (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'PAID') AS total_collected,
         (SELECT COUNT(*) FROM payments) AS total_payments
      `
    );

    const stats = totals.rows[0];

    // Unpaid = total - paid
    const totalStudents = parseInt(stats.total_students, 10);
    const paidStudents = parseInt(stats.paid_students, 10);
    stats.total_students = totalStudents;
    stats.paid_students = paidStudents;
    stats.unpaid_students = totalStudents - paidStudents;
    stats.total_collected = parseFloat(stats.total_collected);

    // Recent payments
    const recent = await db.query(
      `SELECT p.id, p.amount, p.payment_reference, p.payment_date, p.status,
              s.full_name AS student_name, s.student_id AS student_code
       FROM payments p
       JOIN students s ON s.id = p.student_id
       ORDER BY p.created_at DESC
       LIMIT 10`
    );

    return res.json({ stats, recentPayments: recent.rows });
  } catch (err) {
    console.error('[dashboardController.getStats]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getStats };
