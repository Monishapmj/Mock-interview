const express = require('express');
const router = express.Router();
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage });
const { uploadResume } = require('../controllers/resumeController');
const { protect } = require('../middleware/authMiddleware');

// Accept form-data with field name `file` (PDF recommended)
router.post('/upload', protect, upload.single('file'), uploadResume);

module.exports = router;
