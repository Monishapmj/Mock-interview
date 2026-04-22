const express = require('express');
const router = express.Router();
const passport = require('passport');
const { registerUser, authUser, updateProfile, deleteAccount, sendPrepReminder } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const generateToken = require('../utils/generateToken');

router.post('/register', registerUser);
router.post('/login', authUser);
router.route('/profile').put(protect, updateProfile).delete(protect, deleteAccount);
router.route('/reminder').post(protect, sendPrepReminder);

// Google OAuth routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get(
    '/google/callback',
    passport.authenticate('google', { failureRedirect: '/login' }),
    (req, res) => {
        const token = generateToken(req.user._id);
        const userData = {
            _id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            token: token
        };
        // Redirect to frontend with token/user data
        res.redirect(`${process.env.CLIENT_URL}/oauth-success?data=${encodeURIComponent(JSON.stringify(userData))}`);
    }
);

module.exports = router;
