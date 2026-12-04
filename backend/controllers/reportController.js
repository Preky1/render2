const db = require('../config/database');

// GET /api/reports/payments
async function getPaymentReports(req, res) {
  try {
    const byProgram = await db.query(
      `SELECT s.program, COUNT(p.id) AS total, COALESCE(SUM(p.amount), 0) AS amount
       FROM payments p JOIN students s ON s.id = p.student_id
       GROUP BY s.program ORDER BY s.program`
    );

    const byYear = await db.query(
      `SELECT s.year, COUNT(p.id) AS total, COALESCE(SUM(p.amount), 0) AS amount
       FROM payments p JOIN students s ON s.id = p.student_id
       GROUP BY s.year ORDER BY s.year`
    );

    const byAcademicYear = await db.query(
      `SELECT EXTRACT(YEAR FROM payment_date)::text AS academic_year,
              COALESCE(SUM(amount), 0) AS amount
       FROM payments
       GROUP BY EXTRACT(YEAR FROM payment_date)
       ORDER BY EXTRACT(YEAR FROM payment_date)`
    );

    const byStatus = await db.query(
      `SELECT status, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount
       FROM payments GROUP BY status`
    );

    return res.json({
      by_program: byProgram.rows,
      by_year: byYear.rows,
      by_academic_year: byAcademicYear.rows.map((r) => ({
        academic_year: `FY ${r.academic_year}`,
        amount: r.amount,
      })),
      by_status: byStatus.rows,
    });
  } catch (err) {
    console.error('[reportController.getPaymentReports]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/reports/students
async function getStudentReports(req, res) {
  try {
    const byProgram = await db.query(
      `SELECT program, COUNT(*) AS count FROM students GROUP BY program ORDER BY program`
    );
    const byYear = await db.query(
      `SELECT year, COUNT(*) AS count FROM students GROUP BY year ORDER BY year`
    );
    const byCampus = await db.query(
      `SELECT campus, COUNT(*) AS count FROM students GROUP BY campus ORDER BY campus`
    );
    const byFaculty = await db.query(
      `SELECT COALESCE(faculty, 'Unassigned') AS faculty, COUNT(*) AS count
       FROM students GROUP BY faculty ORDER BY faculty`
    );

    return res.json({
      by_program: byProgram.rows,
      by_year: byYear.rows,
      by_campus: byCampus.rows,
      by_faculty: byFaculty.rows,
    });
  } catch (err) {
    console.error('[reportController.getStudentReports]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/reports/outstanding
async function getOutstandingReport(req, res) {
  try {
    const { rows } = await db.query(
      `SELECT s.student_id, s.full_name, s.program, s.year,
              COALESCE(SUM(p.amount) FILTER (WHERE p.status='PENDING'), 0) AS total_pending,
              MAX(p.payment_date) AS last_payment_date
       FROM students s
       LEFT JOIN payments p ON p.student_id = s.id
       GROUP BY s.id, s.student_id, s.full_name, s.program, s.year
       HAVING COUNT(p.id) FILTER (WHERE p.status='PAID') = 0
       ORDER BY s.full_name
       LIMIT 500`
    );
    return res.json({ students: rows });
  } catch (err) {
    console.error('[reportController.getOutstandingReport]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getPaymentReports, getStudentReports, getOutstandingReport };
