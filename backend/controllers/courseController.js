const db = require('../config/database');

// GET /api/courses
async function getCourses(req, res) {
  try {
    const { faculty, program, year } = req.query;
    let conditions = [];
    let params = [];
    let idx = 1;

    if (faculty) {
      conditions.push(`c.faculty ILIKE $${idx}`);
      params.push(`%${faculty}%`);
      idx++;
    }
    if (program) {
      conditions.push(`c.program ILIKE $${idx}`);
      params.push(`%${program}%`);
      idx++;
    }
    if (year) {
      conditions.push(`c.year = $${idx}`);
      params.push(parseInt(year));
      idx++;
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const { rows } = await db.query(
      `SELECT c.*, s.name AS semester_name,
              COALESCE(e.enrollment_count, 0) AS enrollment_count
       FROM courses c
       LEFT JOIN semesters s ON s.id = c.semester_id
       LEFT JOIN (
         SELECT course_id, COUNT(*) AS enrollment_count
         FROM enrollments
         GROUP BY course_id
       ) e ON e.course_id = c.id
       ${where}
       ORDER BY c.created_at DESC`,
      params
    );
    return res.json({ courses: rows });
  } catch (err) {
    console.error('[courseController.getCourses]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/courses
async function createCourse(req, res) {
  try {
    const { code, title, faculty, program, year, credits, semester_id } = req.body;
    if (!code) return res.status(400).json({ message: 'code is required' });
    if (!title) return res.status(400).json({ message: 'title is required' });
    const cr = parseInt(credits);
    if (!cr || cr <= 0) return res.status(400).json({ message: 'credits must be > 0' });

    const { rows } = await db.query(
      `INSERT INTO courses (code, title, faculty, program, year, credits, semester_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [code, title, faculty || null, program || null, year ? parseInt(year) : null, cr, semester_id || null]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Course code already in use' });
    }
    console.error('[courseController.createCourse]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/courses/:id
async function updateCourse(req, res) {
  try {
    const { id } = req.params;
    const { code, title, faculty, program, year, credits, semester_id } = req.body;
    if (!code) return res.status(400).json({ message: 'code is required' });
    if (!title) return res.status(400).json({ message: 'title is required' });
    const cr = parseInt(credits);
    if (!cr || cr <= 0) return res.status(400).json({ message: 'credits must be > 0' });

    const { rows } = await db.query(
      `UPDATE courses SET code=$1, title=$2, faculty=$3, program=$4, year=$5, credits=$6, semester_id=$7
       WHERE id=$8 RETURNING *`,
      [code, title, faculty || null, program || null, year ? parseInt(year) : null, cr, semester_id || null, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Course not found' });
    return res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Course code already in use' });
    }
    console.error('[courseController.updateCourse]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/courses/:id
async function deleteCourse(req, res) {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM courses WHERE id=$1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Course not found' });
    return res.json({ message: 'Course deleted' });
  } catch (err) {
    console.error('[courseController.deleteCourse]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getCourses, createCourse, updateCourse, deleteCourse };
