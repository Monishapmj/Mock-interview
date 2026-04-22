const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const passport = require('passport');
const session = require('express-session');
const connectDB = require('./config/db');
const configurePassport = require('./config/passport');
const authRoutes = require('./routes/authRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const resumeRoutes = require('./routes/resumeRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

// Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());

// Session and Passport Middleware
app.use(
    session({
        secret: process.env.SESSION_SECRET || 'secret',
        resave: false,
        saveUninitialized: false,
    })
);
app.use(passport.initialize());
app.use(passport.session());
configurePassport(passport);

app.get('/api/test', (req, res) => res.json({ message: 'API is reachable' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/gd', require('./routes/gdRoutes'));

// 404 Handler for undefined routes
app.use((req, res, next) => {
  console.log(`404 Not Found: ${req.method} ${req.url}`);
  res.status(404).json({ message: `Route ${req.method} ${req.url} not found` });
});

app.get('/', (req, res) => {
  res.send('AI Mock Interviewer API is running');
});

// Background: Reminder worker (sends scheduled motivational emails)
const Reminder = require('./models/Reminder');
const quotes = require('./utils/quotes');
const sendEmail = require('./utils/sendEmail');

const reminderWorker = async () => {
  try {
    const now = new Date();
    const due = await Reminder.find({ sent: false, sendAt: { $lte: now } }).limit(50).populate('user');
    for (const r of due) {
      try {
        // Respect user's notification setting if possible
        if (r.user && r.user.isEmailNotificationsEnabled === false) {
          r.sent = true;
          r.sentAt = new Date();
          await r.save();
          continue;
        }

        await sendEmail({
          email: r.email,
          subject: r.subject || 'Interview Reminder',
          message: r.message || `<p>Hi ${r.user?.name || 'Candidate'},</p><p>Keep practicing—here's a thought:</p><blockquote><i>"${quotes[Math.floor(Math.random() * quotes.length)]}"</i></blockquote>`
        });

        r.sent = true;
        r.sentAt = new Date();
        await r.save();
      } catch (err) {
        console.error('Reminder send failed for', r._id, err.message || err);
      }
    }
  } catch (err) {
    console.error('Reminder worker failed:', err.message || err);
  }
};

// Run every 5 minutes
setInterval(reminderWorker, 5 * 60 * 1000);

// Database Connection
// mongoose.connect logic removed as it's handled in connectDB

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
