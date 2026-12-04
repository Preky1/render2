const express = require('express');
const router = express.Router();
const { getPublicContent, getAllContent, upsertContent } = require('../controllers/contentController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.get('/public', getPublicContent);
router.get('/', requireAdmin, getAllContent);
router.put('/:section/:key', requireAdmin, upsertContent);

module.exports = router;
