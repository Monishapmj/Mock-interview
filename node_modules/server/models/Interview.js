const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    jobRole: {
        type: String,
        required: true,
    },
    techStack: {
        type: String,
    },
    difficulty: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Mixed'],
        default: 'Intermediate'
    },
    focusArea: {
        type: String,
        enum: ['General', 'HR', 'Technical', 'Technical HR', 'MCQ'],
        default: 'General'
    },
    durationMinutes: {
        type: Number,
        default: 30
    },
    startTime: {
        type: Date
    },
    currentDifficulty: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
        default: 'Intermediate'
    },
    questions: [{
        questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuestionBank' },
        question: String,
        idealAnswer: String,
        userAnswer: String,
        aiFeedback: String,
        flaws: [String],
        rating: Number,
        options: [String],          // for MCQ questions
        correctOption: String       // for MCQ correct answer
    }],
    topicsCovered: [String],
    // Optional reference to the uploaded parsed resume
    resume: {
        type: require('mongoose').Schema.Types.ObjectId,
        ref: 'Resume'
    },
    status: {
        type: String,
        enum: ['pending', 'completed'],
        default: 'pending',
    },
    overallScore: {
        type: Number,
        min: 0,
        max: 10,
    },
    finalReport: {
        candidateSummary: String,
        totalQuestions: Number,
        averageScore: Number,
        topicWisePerformance: [{
            topic: String,
            score: Number,
            questions: Number
        }],
        strengths: [String],
        weakAreas: [String],
        improvementRoadmap: [String],
        recommendedLearningPath: [String],
        sessionId: String,
        interviewDate: Date,
    },
}, {
    timestamps: true,
});

const Interview = mongoose.model('Interview', interviewSchema);
module.exports = Interview;
