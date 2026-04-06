const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { startInterview, getInterview, submitAnswer, getUserInterviews, deleteInterview, endInterview, sendReportEmail, reviewIncompleteInterview } = require('../controllers/interviewController');

router.route('/start').post(protect, startInterview);
router.route('/user/history').get(protect, getUserInterviews);
router.route('/:id').get(protect, getInterview).delete(protect, deleteInterview);
router.route('/:id/answer').post(protect, submitAnswer);
router.route('/:id/end').post(protect, endInterview);
router.route('/:id/review').post(protect, reviewIncompleteInterview);
router.route('/:id/send-report').post(protect, sendReportEmail);

module.exports = router;
