const db = require('../config/database');

// GET /api/announcements — admin view
async function getAnnouncements(req, res) {
  try {
    const { rows } = await db.query(
      `SELECT a.id, a.title, a.body, a.target_role, a.created_at,
              u.name AS created_by_name
       FROM announcements a
       LEFT JOIN users u ON u.id = a.created_by
       ORDER BY a.created_at DESC`
    );
    return res.json({ announcements: rows });
  } catch (err) {
    console.error('[announcementController.getAnnouncements]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/student/announcements — student view
async function getMyAnnouncements(req, res) {
  try {
    const { rows } = await db.query(
      `SELECT id, title, body, created_at
       FROM announcements
       WHERE target_role IN ('all', 'student')
       ORDER BY created_at DESC`
    );
    return res.json({ announcements: rows });
  } catch (err) {
    console.error('[announcementController.getMyAnnouncements]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/announcements
async function createAnnouncement(req, res) {
  try {
    const { title, body, target_role } = req.body;
    if (!title || !body) {
      return res.status(400).json({ message: 'title and body are required' });
    }
    const role = target_role || 'all';
    if (!['all', 'student', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'target_role must be all, student, or admin' });
    }

    const { rows } = await db.query(
      `INSERT INTO announcements (title, body, target_role, created_by)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [title, body, role, req.user.id]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[announcementController.createAnnouncement]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/announcements/:id
async function deleteAnnouncement(req, res) {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query('DELETE FROM announcements WHERE id=$1', [id]);
    if (rowCount === 0) return res.status(404).json({ message: 'Announcement not found' });
    return res.json({ message: 'Announcement deleted' });
  } catch (err) {
    console.error('[announcementController.deleteAnnouncement]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getAnnouncements, getMyAnnouncements, createAnnouncement, deleteAnnouncement };
