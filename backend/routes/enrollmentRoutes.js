const express = require('express');
const router = express.Router();
const { getEnrollments, createEnrollment, deleteEnrollment } = require('../controllers/enrollmentController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.use(requireAdmin);
router.get('/', getEnrollments);
router.post('/', createEnrollment);
router.delete('/:id', deleteEnrollment);

module.exports = router;
