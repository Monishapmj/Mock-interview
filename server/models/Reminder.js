const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    email: {
        type: String,
        required: true,
    },
    sendAt: {
        type: Date,
        required: true,
    },
    sent: {
        type: Boolean,
        default: false,
    },
    sentAt: {
        type: Date,
    },
    subject: String,
    message: String,
}, {
    timestamps: true,
});

module.exports = mongoose.model('Reminder', reminderSchema);
