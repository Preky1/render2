const db = require('../config/database');

const ALLOWED_KEYS = {
  hero: ['title', 'subtitle'],
  about: ['text1', 'text2'],
  stats: ['students', 'staff', 'programs', 'years'],
  contact: ['address', 'phone', 'email', 'hours'],
};

// GET /api/content/public — no auth
async function getPublicContent(req, res) {
  try {
    const { rows } = await db.query('SELECT section, key, value FROM site_content');
    const result = {};
    for (const row of rows) {
      if (!result[row.section]) result[row.section] = {};
      result[row.section][row.key] = row.value;
    }
    return res.json(result);
  } catch (err) {
    console.error('[contentController.getPublicContent]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/content — admin
async function getAllContent(req, res) {
  try {
    const { rows } = await db.query('SELECT * FROM site_content ORDER BY section, key');
    return res.json({ content: rows });
  } catch (err) {
    console.error('[contentController.getAllContent]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/content/:section/:key — admin
async function upsertContent(req, res) {
  try {
    const { section, key } = req.params;
    const { value } = req.body;

    if (!ALLOWED_KEYS[section] || !ALLOWED_KEYS[section].includes(key)) {
      return res.status(400).json({ message: 'Invalid section or key' });
    }
    if (!value) return res.status(400).json({ message: 'value is required' });

    const { rows } = await db.query(
      `INSERT INTO site_content (section, key, value, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (section, key) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW()
       RETURNING *`,
      [section, key, value]
    );
    return res.json(rows[0]);
  } catch (err) {
    console.error('[contentController.upsertContent]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getPublicContent, getAllContent, upsertContent };
