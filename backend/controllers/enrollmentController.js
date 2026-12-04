const db = require('../config/database');

// GET /api/enrollments
async function getEnrollments(req, res) {
  try {
    const { course_id, student_id } = req.query;
    if (!course_id && !student_id) {
      return res.status(400).json({ message: 'course_id or student_id is required' });
    }

    let conditions = [];
    let params = [];
    let idx = 1;

    if (course_id) {
      conditions.push(`e.course_id = $${idx}`);
      params.push(course_id);
      idx++;
    }
    if (student_id) {
      conditions.push(`e.student_id = $${idx}`);
      params.push(student_id);
      idx++;
    }

    const where = 'WHERE ' + conditions.join(' AND ');
    const { rows } = await db.query(
      `SELECT e.*, s.full_name AS student_name, s.student_id AS student_code,
              c.code AS course_code, c.title AS course_title
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       JOIN courses c ON c.id = e.course_id
       ${where}
       ORDER BY e.enrolled_at DESC`,
      params
    );
    return res.json({ enrollments: rows });
  } catch (err) {
    console.error('[enrollmentController.getEnrollments]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/enrollments
async function createEnrollment(req, res) {
  try {
    const { student_id, course_id, academic_year_id, status } = req.body;
    if (!student_id || !course_id) {
      return res.status(400).json({ message: 'student_id and course_id are required' });
    }
    const st = status || 'enrolled';

    const { rows } = await db.query(
      `INSERT INTO enrollments (student_id, course_id, academic_year_id, status)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [student_id, course_id, academic_year_id || null, st]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23503') {
      return res.status(400).json({ message: 'Referenced student or course not found' });
    }
    console.error('[enrollmentController.createEnrollment]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/enrollments/:id
async function deleteEnrollment(req, res) {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM enrollments WHERE id=$1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Enrollment not found' });
    return res.json({ message: 'Enrollment deleted' });
  } catch (err) {
    console.error('[enrollmentController.deleteEnrollment]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getEnrollments, createEnrollment, deleteEnrollment };
