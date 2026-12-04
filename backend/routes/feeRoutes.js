const express = require('express');
const router = express.Router();
const { getFees, createFee, updateFee, deleteFee } = require('../controllers/feeController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.use(requireAdmin);
router.get('/', getFees);
router.post('/', createFee);
router.put('/:id', updateFee);
router.delete('/:id', deleteFee);

module.exports = router;
