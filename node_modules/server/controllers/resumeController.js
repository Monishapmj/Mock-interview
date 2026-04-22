const Resume = require('../models/Resume');
const { parseResumeBuffer } = require('../services/resumeService');

// @desc    Upload resume and extract skills (supports PDF via multer memory)
// @route   POST /api/resume/upload
// @access  Private
const uploadResume = async (req, res) => {
    try {
        if (!req.file || !req.file.buffer) {
            return res.status(400).json({ message: 'No file uploaded. Please attach a PDF file using field name "file".' });
        }

        const buffer = req.file.buffer;
        const originalName = req.file.originalname || 'resume.pdf';

        // Parse the resume (PDF -> text -> structured JSON)
        const { text, parsed } = await parseResumeBuffer(buffer);

        // Save to DB
        const resumeDoc = await Resume.create({
            user: req.user._id,
            originalFileName: originalName,
            text,
            skills: parsed.skills || [],
            projects: parsed.projects || [],
            education: parsed.education || '',
            experience: parsed.experience || '',
            parsedAt: new Date()
        });

        return res.json({ message: 'Resume uploaded and parsed', data: resumeDoc, parsed });
    } catch (err) {
        console.error('Resume upload error:', err);
        return res.status(500).json({ message: 'Failed to parse resume', error: err.message });
    }
};

module.exports = { uploadResume };
