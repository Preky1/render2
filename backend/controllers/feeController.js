const db = require('../config/database');

// GET /api/fees
async function getFees(req, res) {
  try {
    const { program, academic_year } = req.query;
    let conditions = [];
    let params = [];
    let idx = 1;

    if (program) {
      conditions.push(`program ILIKE $${idx}`);
      params.push(`%${program}%`);
      idx++;
    }
    if (academic_year) {
      conditions.push(`academic_year = $${idx}`);
      params.push(academic_year);
      idx++;
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const countRes = await db.query(`SELECT COUNT(*) FROM fee_structures ${where}`, params);
    const total = parseInt(countRes.rows[0].count);

    params.push(100);
    const { rows } = await db.query(
      `SELECT * FROM fee_structures ${where} ORDER BY created_at DESC LIMIT $${idx}`,
      params
    );
    return res.json({ fees: rows, total });
  } catch (err) {
    console.error('[feeController.getFees]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/fees
async function createFee(req, res) {
  try {
    const { program, year, academic_year, amount, description } = req.body;
    if (!program) return res.status(400).json({ message: 'program is required' });
    if (!academic_year) return res.status(400).json({ message: 'academic_year is required' });
    const yr = parseInt(year);
    if (!yr || yr < 1 || yr > 8) return res.status(400).json({ message: 'year must be 1–8' });
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return res.status(400).json({ message: 'amount must be > 0' });

    const { rows } = await db.query(
      `INSERT INTO fee_structures (program, year, academic_year, amount, description)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [program, yr, academic_year, amt, description || null]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[feeController.createFee]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/fees/:id
async function updateFee(req, res) {
  try {
    const { id } = req.params;
    const { program, year, academic_year, amount, description } = req.body;
    if (!program) return res.status(400).json({ message: 'program is required' });
    if (!academic_year) return res.status(400).json({ message: 'academic_year is required' });
    const yr = parseInt(year);
    if (!yr || yr < 1 || yr > 8) return res.status(400).json({ message: 'year must be 1–8' });
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return res.status(400).json({ message: 'amount must be > 0' });

    const { rows } = await db.query(
      `UPDATE fee_structures SET program=$1, year=$2, academic_year=$3, amount=$4, description=$5
       WHERE id=$6 RETURNING *`,
      [program, yr, academic_year, amt, description || null, id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Fee structure not found' });
    return res.json(rows[0]);
  } catch (err) {
    console.error('[feeController.updateFee]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/fees/:id
async function deleteFee(req, res) {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM fee_structures WHERE id=$1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Fee structure not found' });
    return res.json({ message: 'Fee structure deleted' });
  } catch (err) {
    console.error('[feeController.deleteFee]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getFees, createFee, updateFee, deleteFee };
