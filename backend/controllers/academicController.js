const db = require('../config/database');

// GET /api/academic/years
async function getAcademicYears(req, res) {
  try {
    const { rows } = await db.query('SELECT * FROM academic_years ORDER BY created_at DESC');
    return res.json({ academic_years: rows });
  } catch (err) {
    console.error('[academicController.getAcademicYears]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/academic/years
async function createAcademicYear(req, res) {
  try {
    const { name, start_date, end_date, is_current } = req.body;
    if (!name || !start_date || !end_date) {
      return res.status(400).json({ message: 'name, start_date, and end_date are required' });
    }
    const { rows } = await db.query(
      `INSERT INTO academic_years (name, start_date, end_date, is_current)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, start_date, end_date, is_current || false]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[academicController.createAcademicYear]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/academic/years/:id
async function updateAcademicYear(req, res) {
  const client = await db.getClient();
  try {
    const { id } = req.params;
    const { name, start_date, end_date, is_current } = req.body;
    if (!name || !start_date || !end_date) {
      client.release();
      return res.status(400).json({ message: 'name, start_date, and end_date are required' });
    }

    await client.query('BEGIN');
    if (is_current) {
      await client.query('UPDATE academic_years SET is_current = false');
    }
    const { rows } = await client.query(
      `UPDATE academic_years SET name=$1, start_date=$2, end_date=$3, is_current=$4
       WHERE id=$5 RETURNING *`,
      [name, start_date, end_date, is_current || false, id]
    );
    if (rows.length === 0) {
      await client.query('ROLLBACK');
      client.release();
      return res.status(404).json({ message: 'Academic year not found' });
    }
    await client.query('COMMIT');
    client.release();
    return res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    client.release();
    console.error('[academicController.updateAcademicYear]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/academic/years/:id
async function deleteAcademicYear(req, res) {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM academic_years WHERE id=$1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Academic year not found' });
    return res.json({ message: 'Academic year deleted' });
  } catch (err) {
    console.error('[academicController.deleteAcademicYear]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/academic/semesters
async function getSemesters(req, res) {
  try {
    const { academic_year_id } = req.query;
    let query = `SELECT s.*, a.name AS academic_year_name
                 FROM semesters s
                 LEFT JOIN academic_years a ON a.id = s.academic_year_id`;
    const params = [];
    if (academic_year_id) {
      query += ' WHERE s.academic_year_id = $1';
      params.push(academic_year_id);
    }
    query += ' ORDER BY s.created_at DESC';
    const { rows } = await db.query(query, params);
    return res.json({ semesters: rows });
  } catch (err) {
    console.error('[academicController.getSemesters]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/academic/semesters
async function createSemester(req, res) {
  try {
    const { academic_year_id, name, start_date, end_date, is_current } = req.body;
    if (!academic_year_id || !name || !start_date || !end_date) {
      return res.status(400).json({ message: 'academic_year_id, name, start_date, and end_date are required' });
    }
    const { rows } = await db.query(
      `INSERT INTO semesters (academic_year_id, name, start_date, end_date, is_current)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [academic_year_id, name, start_date, end_date, is_current || false]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[academicController.createSemester]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/academic/semesters/:id
async function updateSemester(req, res) {
  const client = await db.getClient();
  try {
    const { id } = req.params;
    const { academic_year_id, name, start_date, end_date, is_current } = req.body;
    if (!academic_year_id || !name || !start_date || !end_date) {
      client.release();
      return res.status(400).json({ message: 'academic_year_id, name, start_date, and end_date are required' });
    }

    await client.query('BEGIN');
    if (is_current) {
      await client.query(
        'UPDATE semesters SET is_current = false WHERE academic_year_id = $1',
        [academic_year_id]
      );
    }
    const { rows } = await client.query(
      `UPDATE semesters SET academic_year_id=$1, name=$2, start_date=$3, end_date=$4, is_current=$5
       WHERE id=$6 RETURNING *`,
      [academic_year_id, name, start_date, end_date, is_current || false, id]
    );
    if (rows.length === 0) {
      await client.query('ROLLBACK');
      client.release();
      return res.status(404).json({ message: 'Semester not found' });
    }
    await client.query('COMMIT');
    client.release();
    return res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    client.release();
    console.error('[academicController.updateSemester]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/academic/semesters/:id
async function deleteSemester(req, res) {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM semesters WHERE id=$1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Semester not found' });
    return res.json({ message: 'Semester deleted' });
  } catch (err) {
    console.error('[academicController.deleteSemester]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  getAcademicYears, createAcademicYear, updateAcademicYear, deleteAcademicYear,
  getSemesters, createSemester, updateSemester, deleteSemester,
};
