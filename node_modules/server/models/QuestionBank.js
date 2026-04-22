const mongoose = require('mongoose');

const questionBankSchema = new mongoose.Schema({
    text: { type: String, required: true }, // The question itself
    category: {
        type: String,
        enum: ['Technical', 'HR'],
        required: true
    },
    topic: { type: String, required: true }, // e.g., 'React', 'Node.js', 'Introduction', 'Strength/Weakness'
    difficulty: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced'],
        default: 'Intermediate'
    },
    techStack: [String], // e.g., ['MERN', 'Frontend'] - relevant for tech questions
    keywords: [String], // for searching
    expectedKeyPoints: [String], // For AI evaluation
}, { timestamps: true });

const QuestionBank = mongoose.model('QuestionBank', questionBankSchema);
module.exports = QuestionBank;
