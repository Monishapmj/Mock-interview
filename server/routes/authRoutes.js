const express = require('express');
const router = express.Router();
const { registerUser, authUser, updateProfile, deleteAccount, sendPrepReminder } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', authUser);
router.route('/profile').put(protect, updateProfile).delete(protect, deleteAccount);
router.route('/reminder').post(protect, sendPrepReminder);

module.exports = router;
