const express = require('express');
const router = express.Router();
const { getPaymentReports, getStudentReports, getOutstandingReport } = require('../controllers/reportController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.use(requireAdmin);
router.get('/payments', getPaymentReports);
router.get('/students', getStudentReports);
router.get('/outstanding', getOutstandingReport);

module.exports = router;
