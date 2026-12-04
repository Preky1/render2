const express = require('express');
const router = express.Router();
const {
  getAcademicYears, createAcademicYear, updateAcademicYear, deleteAcademicYear,
  getSemesters, createSemester, updateSemester, deleteSemester,
} = require('../controllers/academicController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.use(requireAdmin);
router.get('/years', getAcademicYears);
router.post('/years', createAcademicYear);
router.put('/years/:id', updateAcademicYear);
router.delete('/years/:id', deleteAcademicYear);
router.get('/semesters', getSemesters);
router.post('/semesters', createSemester);
router.put('/semesters/:id', updateSemester);
router.delete('/semesters/:id', deleteSemester);

module.exports = router;
