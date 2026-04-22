const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { conductGD, evaluateGD } = require('../controllers/gdController');

router.post('/conduct', protect, conductGD);
router.post('/evaluate', protect, evaluateGD);

module.exports = router;
