const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const Reminder = require('../models/Reminder');
const quotes = require('../utils/quotes');
const sendEmail = require('../utils/sendEmail');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });

    if (userExists) {
        res.status(400).json({ message: 'User already exists' });
        return;
    }

    const user = await User.create({
        name,
        email,
        password,
    });

    if (user) {
        // Create scheduled reminders (every 8 hours for the first 48 hours)
        try {
            if (user.isEmailNotificationsEnabled) {
                const hours = [8, 16, 24, 32, 40, 48];
                const reminders = hours.map(h => ({
                    user: user._id,
                    email: user.email,
                    sendAt: new Date(Date.now() + h * 60 * 60 * 1000),
                    subject: 'Interview Preparation Reminder',
                    message: `<p>Hi ${user.name},</p><p>Keep practicing! Here's a little motivation to help you stay on track:</p><blockquote><i>"${quotes[Math.floor(Math.random() * quotes.length)]}"</i></blockquote><p>Log in and resume your preparation anytime.</p>`
                }));
                await Reminder.insertMany(reminders);
            }
        } catch (err) {
            console.error('Failed to schedule reminders:', err.message || err);
        }

        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            token: generateToken(user._id),
        });
    } else {
        res.status(400).json({ message: 'Invalid user data' });
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const authUser = async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
        // Ensure reminders exist (if none scheduled and notifications enabled)
        try {
            if (user.isEmailNotificationsEnabled) {
                const existing = await Reminder.findOne({ user: user._id, sent: false });
                if (!existing) {
                    const hours = [8, 16, 24, 32, 40, 48];
                    const reminders = hours.map(h => ({
                        user: user._id,
                        email: user.email,
                        sendAt: new Date(Date.now() + h * 60 * 60 * 1000),
                        subject: 'Interview Preparation Reminder',
                        message: `<p>Hi ${user.name},</p><p>Keep practicing! Here's a little motivation to help you stay on track:</p><blockquote><i>"${quotes[Math.floor(Math.random() * quotes.length)]}"</i></blockquote><p>Log in and resume your preparation anytime.</p>`
                    }));
                    await Reminder.insertMany(reminders);
                }
            }
        } catch (err) {
            console.error('Failed to ensure reminders on login:', err.message || err);
        }

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            token: generateToken(user._id),
        });
    } else {
        res.status(401).json({ message: 'Invalid email or password' });
    }
};

// @desc    Update user profile (notifications)
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        user.name = req.body.name || user.name;
        user.email = req.body.email || user.email;

        if (req.body.password) {
            user.password = req.body.password;
        }

        if (req.body.isEmailNotificationsEnabled !== undefined) {
            user.isEmailNotificationsEnabled = req.body.isEmailNotificationsEnabled;
        }

        const updatedUser = await user.save();

        res.json({
            _id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            isEmailNotificationsEnabled: updatedUser.isEmailNotificationsEnabled,
            token: generateToken(updatedUser._id),
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// @desc    Delete user account
// @route   DELETE /api/auth/profile
// @access  Private
const deleteAccount = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        await user.deleteOne();
        res.json({ message: 'User removed' });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// @desc    Send interview prep reminder
// @route   POST /api/auth/reminder
// @access  Private
const sendPrepReminder = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        if (!user.isEmailNotificationsEnabled) {
            return res.status(400).json({ message: 'Notifications are disabled for this user' });
        }

        // Select random quote
        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

        // Retrieve uncompleted tasks from task list or just generic 'Interview Prep'
        // For now, generic reminder with quote
        const message = `
            <h2>Interview Preparation Reminder</h2>
            <p>Hi ${user.name},</p>
            <p>This is a friendly reminder to keep practicing for your upcoming interviews!</p>
            <br/>
            <blockquote>
                <i>"${randomQuote}"</i>
            </blockquote>
            <br/>
            <p>Log in to your dashboard to continue your preparation.</p>
        `;

        try {
            await sendEmail({
                email: user.email,
                subject: 'Your Daily Interview Motivation',
                message: message,
            });
            res.json({ message: 'Email sent' });
        } catch (error) {
            res.status(500).json({ message: 'Email could not be sent' });
        }
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

module.exports = { registerUser, authUser, updateProfile, deleteAccount, sendPrepReminder };
