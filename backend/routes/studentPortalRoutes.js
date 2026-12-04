const express = require('express');
const { requireStudent } = require('../middleware/authMiddleware');
const {
  getMyProfile,
  getMyPayments,
  getDashboard,
} = require('../controllers/studentPortalController');

const router = express.Router();

router.use(requireStudent); // All routes require student role

router.get('/profile', getMyProfile);
router.get('/payments', getMyPayments);
router.get('/dashboard', getDashboard);

module.exports = router;
