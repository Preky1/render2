const db = require('../config/database');

// GET /api/dashboard/stats
async function getStats(req, res) {
  try {
    const totals = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM students)                                           AS total_students,
         (SELECT COUNT(DISTINCT student_id) FROM payments WHERE status = 'PAID')  AS paid_students,
         (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'PAID')    AS total_collected,
         (SELECT COUNT(*) FROM payments)                                           AS total_payments,
         (SELECT COUNT(*) FROM users)                                              AS total_users,
         (SELECT COUNT(*) FROM staff)                                              AS total_staff,
         (SELECT COUNT(*) FROM announcements)                                      AS active_announcements,
         (SELECT name FROM academic_years WHERE is_current = true LIMIT 1)        AS current_academic_year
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
    stats.total_users = parseInt(stats.total_users, 10);
    stats.total_staff = parseInt(stats.total_staff, 10);
    stats.active_announcements = parseInt(stats.active_announcements, 10);

    // Recent payments
    const recent = await db.query(
      `SELECT p.id, p.amount, p.payment_reference, p.payment_date, p.status,
              s.full_name AS student_name, s.student_id AS student_code
       FROM payments p
       JOIN students s ON s.id = p.student_id
       ORDER BY p.created_at DESC
       LIMIT 10`
    );

    // Activity feed
    const activity = await db.query(
      `SELECT 'student' AS type, s.full_name AS label, 'created' AS action, s.created_at AS ts
       FROM students s
       UNION ALL
       SELECT 'payment' AS type, p.payment_reference AS label, 'recorded' AS action, p.created_at AS ts
       FROM payments p
       ORDER BY ts DESC LIMIT 10`
    );

    return res.json({
      stats,
      recentPayments: recent.rows,
      activityFeed: activity.rows,
    });
  } catch (err) {
    console.error('[dashboardController.getStats]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getStats };
