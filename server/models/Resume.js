const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    name: String,
    description: String,
    techs: [String]
}, { _id: false });

const resumeSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    originalFileName: String,
    text: String,
    skills: [String],
    projects: [projectSchema],
    education: String,
    experience: String,
    parsedAt: Date
}, {
    timestamps: true
});

const Resume = mongoose.model('Resume', resumeSchema);
module.exports = Resume;
