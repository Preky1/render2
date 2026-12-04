const express = require('express');
const { requireStudent } = require('../middleware/authMiddleware');
const {
  getMyProfile,
  getMyPayments,
  getDashboard,
  getMyCourses,
} = require('../controllers/studentPortalController');
const { getMyAnnouncements } = require('../controllers/announcementController');

const router = express.Router();

router.use(requireStudent); // All routes require student role

router.get('/profile', getMyProfile);
router.get('/payments', getMyPayments);
router.get('/dashboard', getDashboard);
router.get('/courses', getMyCourses);
router.get('/announcements', getMyAnnouncements);

module.exports = router;
