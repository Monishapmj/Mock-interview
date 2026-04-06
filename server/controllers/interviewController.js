const Interview = require('../models/Interview');
const { generateQuestion, generateMCQQuestion, evaluateAnswer, generateFinalReport, generateTechnicalHRQuestion, evaluateTechnicalHRAnswer, generateTechnicalHRFinalReport } = require('../services/aiService');
const sendEmail = require('../utils/sendEmail');
const generatePdfBuffer = require('../utils/generatePdf');

// @desc    Start a new interview
// @route   POST /api/interview/start
// @access  Private
const startInterview = async (req, res) => {
    const { jobRole, techStack, difficulty, focusArea, duration, resumeId } = req.body;

    // Validate resume for Technical HR and MCQ interviews
    if ((focusArea === 'Technical HR' || focusArea === 'MCQ') && !resumeId) {
        return res.status(400).json({ message: 'Resume is required for this interview type' });
    }

    // Parse duration from string like "15 min" to number
    console.log('Received duration:', duration, typeof duration);
    let durationMinutes = 30; // default
    if (duration && typeof duration === 'string') {
        const match = duration.match(/(\d+)/);
        if (match) durationMinutes = parseInt(match[1], 10);
    } else if (typeof duration === 'number') {
        durationMinutes = duration;
    }
    console.log('Parsed durationMinutes:', durationMinutes);

    // If a resume was uploaded, fetch its text to provide context to the AI
    let resumeText = '';
    if (resumeId) {
        const Resume = require('../models/Resume');
        try {
            const resumeDoc = await Resume.findById(resumeId);
            if (resumeDoc) resumeText = resumeDoc.text || '';
        } catch (err) {
            console.warn('Failed to fetch resume for seeding:', err.message);
        }
    }

    // Generate first question
    let qData;
    if (focusArea === 'Technical HR') {
        qData = await generateTechnicalHRQuestion({
            resumeText,
            history: [],
            lastAnswerQuality: "unknown",
            jobRole,
            techStack
        });
    } else if (focusArea === 'MCQ') {
        qData = await generateMCQQuestion({
            jobRole,
            techStack,
            difficulty,
            interviewType: 'MCQ',
            resumeText,
            history: []
        });
    } else {
        qData = await generateQuestion({
            jobRole,
            techStack,
            difficulty,
            interviewType: focusArea === 'HR' ? 'HR' : 'Technical',
            resumeText
        });
    }

    const firstQ = {
        question: qData.question,
        idealAnswer: qData.idealAnswer
    };
    if (qData.options) firstQ.options = qData.options;
    if (qData.correctOption) firstQ.correctOption = qData.correctOption;

    const interview = await Interview.create({
        user: req.user._id,
        jobRole,
        techStack,
        difficulty,
        focusArea,
        durationMinutes,
        resume: resumeId || undefined,
        // seed first question
        questions: [firstQ],
        status: 'pending',
    });

    res.status(201).json(interview);
};

// @desc    Get mock interview details
// @route   GET /api/interview/:id
// @access  Private
const getInterview = async (req, res) => {
    const interview = await Interview.findById(req.params.id);

    if (interview && interview.user.toString() === req.user._id.toString()) {
        res.json(interview);
    } else {
        res.status(404).json({ message: 'Interview not found' });
    }
};

// @desc    Submit answer and get next question
// @route   POST /api/interview/:id/answer
// @access  Private
const submitAnswer = async (req, res) => {
    const { userAnswer } = req.body;
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
        res.status(404).json({ message: 'Interview not found' });
        return;
    }

    // Get the last question which is currently being answered
    const currentQuestionIndex = interview.questions.length - 1;
    const currentQData = interview.questions[currentQuestionIndex];

    // Evaluate Answer
    let evaluation;
    if (interview.focusArea === 'MCQ') {
        // simple comparison
        const correct = currentQData.correctOption || currentQData.idealAnswer;
        const isCorrect = userAnswer === correct;
        evaluation = {
            rating: isCorrect ? 10 : 0,
            feedback: isCorrect ? 'Correct answer' : `Wrong answer, correct option: ${correct}`
        };
    } else {
        // Evaluate Answer using NLP Engine (passes User Answer + Ideal Answer)
        evaluation = await evaluateAnswer(
            currentQData.question,
            userAnswer,
            currentQData.idealAnswer
        );
    }

    // Update current question with answer and feedback
    interview.questions[currentQuestionIndex].userAnswer = userAnswer;
    interview.questions[currentQuestionIndex].aiFeedback = evaluation.feedback;
    interview.questions[currentQuestionIndex].rating = evaluation.rating;
    if (evaluation.metrics && evaluation.metrics.flaws) {
        interview.questions[currentQuestionIndex].flaws = evaluation.metrics.flaws;
    }

    // Generate Next Question (Adaptive + Time Check)
    const now = new Date();
    const start = new Date(interview.startTime || interview.createdAt);
    const elapsedMinutes = (now - start) / 1000 / 60;

    // Check if time is up (allow lenient finish)
    if (elapsedMinutes < (interview.durationMinutes || 30)) {
        let nextQData;
        if (interview.focusArea === 'Technical HR') {
            // Get resume text for Technical HR
            let resumeText = '';
            if (interview.resume) {
                const Resume = require('../models/Resume');
                try {
                    const resumeDoc = await Resume.findById(interview.resume);
                    if (resumeDoc) resumeText = resumeDoc.text || '';
                } catch (err) {
                    console.warn('Failed to fetch resume for next question:', err.message);
                }
            }

            // Determine last answer quality for depth questions
            const lastRating = evaluation.rating;
            let lastAnswerQuality = "poor";
            if (lastRating >= 4) lastAnswerQuality = "strong";
            else if (lastRating >= 3) lastAnswerQuality = "good";
            else if (lastRating >= 2) lastAnswerQuality = "basic";

            nextQData = await generateTechnicalHRQuestion({
                resumeText,
                history: interview.questions.map(q => q.question),
                lastAnswerQuality,
                jobRole: interview.jobRole,
                techStack: interview.techStack
            });
        } else if (interview.focusArea === 'MCQ') {
            nextQData = await generateMCQQuestion({
                jobRole: interview.jobRole,
                techStack: interview.techStack,
                difficulty: interview.currentDifficulty,
                history: interview.questions.map(q => q.question)
            });
        } else {
            const { getNextAdaptiveQuestion } = require('../services/aiService');
            nextQData = await getNextAdaptiveQuestion({
                jobRole: interview.jobRole,
                techStack: interview.techStack,
                currentDifficulty: interview.currentDifficulty,
                questionsAsked: interview.questions,
                askedQuestionIds: interview.questions.map(q => q.questionId).filter(Boolean),
                durationMinutes: interview.durationMinutes,
                startTime: start
            });

            // Update Difficulty Level
            if (nextQData.newDifficulty) {
                interview.currentDifficulty = nextQData.newDifficulty;
            }
        }

        const newQ = {
            questionId: nextQData.questionId, // Might be undefined if AI generated
            question: nextQData.question,
            idealAnswer: nextQData.idealAnswer
        };
        if (nextQData.options) newQ.options = nextQData.options;
        if (nextQData.correctOption) newQ.correctOption = nextQData.correctOption;
        interview.questions.push(newQ);
    } else {
        // Generate final report when interview ends
        let finalReport;
        if (interview.focusArea === 'Technical HR') {
            finalReport = await generateTechnicalHRFinalReport({
                ...interview.toObject(),
                questions: interview.questions,
                overallScore: interview.questions.reduce((acc, q) => acc + (q.rating || 0), 0) / interview.questions.length
            });
        } else {
            finalReport = await generateFinalReport({
                ...interview.toObject(),
                questions: interview.questions,
                overallScore: interview.questions.reduce((acc, q) => acc + (q.rating || 0), 0) / interview.questions.length
            });
        }

        interview.status = 'completed';
        interview.overallScore = finalReport.averageScore || finalReport.overallReadinessScore;
        interview.finalReport = finalReport;

        // Send report PDF to user's email immediately if notifications enabled
        try {
            const pdfBuffer = await generatePdfBuffer(interview);
            await sendEmail({
                email: req.user.email,
                subject: `Your Interview Report - ${interview.jobRole}`,
                message: `<p>Hi ${req.user.name || 'Candidate'},</p><p>Your interview report is attached. Keep practicing and good luck!</p>`,
                attachments: [
                    { filename: `Interview_Report_${interview._id}.pdf`, content: pdfBuffer }
                ]
            });
        } catch (err) {
            console.error('Failed to send interview report email:', err.message || err);
        }
    }

    await interview.save();
    res.json(interview);
};

// @desc    Get user interviews (history)
// @route   GET /api/interview/user/history
// @access  Private
const getUserInterviews = async (req, res) => {
    const interviews = await Interview.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(interviews);
};

// @desc    Delete an interview
// @route   DELETE /api/interview/:id
// @access  Private
const deleteInterview = async (req, res) => {
    const interview = await Interview.findById(req.params.id);

    if (interview && interview.user.toString() === req.user._id.toString()) {
        await interview.deleteOne();
        res.json({ message: 'Interview removed' });
    } else {
        res.status(404).json({ message: 'Interview not found' });
    }
};

// @desc    End interview and generate final report
// @route   POST /api/interview/:id/end
// @access  Private
const endInterview = async (req, res) => {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
        res.status(404).json({ message: 'Interview not found' });
        return;
    }

    if (interview.user.toString() !== req.user._id.toString()) {
        res.status(403).json({ message: 'Not authorized' });
        return;
    }

    if (interview.status === 'completed') {
        res.json(interview);
        return;
    }

    // Generate final report
    let finalReport;
    if (interview.focusArea === 'Technical HR') {
        finalReport = await generateTechnicalHRFinalReport({
            ...interview.toObject(),
            questions: interview.questions,
            overallScore: interview.questions.reduce((acc, q) => acc + (q.rating || 0), 0) / interview.questions.length
        });
    } else {
        finalReport = await generateFinalReport({
            ...interview.toObject(),
            questions: interview.questions,
            overallScore: interview.questions.reduce((acc, q) => acc + (q.rating || 0), 0) / interview.questions.length
        });
    }

    interview.status = 'completed';
    interview.overallScore = finalReport.averageScore || finalReport.overallReadinessScore;
    interview.finalReport = finalReport;

    // Send PDF report immediately by email
    try {
        // req.user is available via auth middleware
        const pdfBuffer = await generatePdfBuffer(interview);
        await sendEmail({
            email: req.user.email,
            subject: `Your Interview Report - ${interview.jobRole}`,
            message: `<p>Hi ${req.user.name || 'Candidate'},</p><p>Your interview report is attached. Congratulations on completing your session!</p>`,
            attachments: [
                { filename: `Interview_Report_${interview._id}.pdf`, content: pdfBuffer }
            ]
        });
    } catch (err) {
        console.error('Failed to send interview report email:', err.message || err);
    }

    await interview.save();
    res.json(interview);
};

// @desc    Review/End incomplete interview (generate partial score)
// @route   POST /api/interview/:id/review
// @access  Private
const reviewIncompleteInterview = async (req, res) => {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
        res.status(404).json({ message: 'Interview not found' });
        return;
    }

    if (interview.user.toString() !== req.user._id.toString()) {
        res.status(403).json({ message: 'Not authorized' });
        return;
    }

    if (interview.status === 'completed') {
        res.json(interview);
        return;
    }

    // Filter out questions that have answers
    const answeredQuestions = interview.questions.filter(q => q.userAnswer && q.userAnswer.trim() !== '');

    if (answeredQuestions.length === 0) {
        interview.status = 'completed';
        interview.overallScore = 0;
        interview.finalReport = {
            candidateSummary: "Interview ended without answering any questions.",
            totalQuestions: 0,
            averageScore: 0,
            strengths: [],
            weakAreas: ["No participation"],
            improvementRoadmap: ["Start by answering the basic questions"],
            recommendedLearningPath: [],
            interviewDate: new Date()
        };
        await interview.save();
        return res.json(interview);
    }

    // Calculate partial score
    const totalAnsweredRating = answeredQuestions.reduce((acc, q) => acc + (q.rating || 0), 0);
    const partialAverage = totalAnsweredRating / answeredQuestions.length;

    // Generate partial report using AI service
    let finalReport;
    try {
        if (interview.focusArea === 'Technical HR') {
            finalReport = await generateTechnicalHRFinalReport({
                ...interview.toObject(),
                questions: answeredQuestions,
                overallScore: partialAverage
            });
        } else {
            finalReport = await generateFinalReport({
                ...interview.toObject(),
                questions: answeredQuestions,
                overallScore: partialAverage
            });
        }

        // Add note about partial completion
        if (finalReport) {
            finalReport.candidateSummary = `(Partial Interview) ${finalReport.candidateSummary || ''}`;
        }
    } catch (err) {
        console.error('AI Report Gen failed during review:', err);
        finalReport = {
            candidateSummary: "This was a partially completed interview session.",
            totalQuestions: answeredQuestions.length,
            averageScore: partialAverage,
            strengths: [],
            weakAreas: [],
            improvementRoadmap: ["Complete full interview sessions for better insights"],
            recommendedLearningPath: [],
            interviewDate: new Date()
        };
    }

    interview.status = 'completed';
    interview.overallScore = finalReport?.averageScore || finalReport?.overallReadinessScore || partialAverage.toFixed(1);
    interview.finalReport = finalReport;

    await interview.save();
    res.json(interview);
};

// @desc    Send report email for a completed interview
// @route   POST /api/interview/:id/send-report
// @access  Private
const sendReportEmail = async (req, res) => {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
        return res.status(404).json({ message: 'Interview not found' });
    }

    if (interview.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized' });
    }

    if (interview.status !== 'completed') {
        return res.status(400).json({ message: 'Interview is not completed yet' });
    }

    // Send PDF report by email
    try {
        const pdfBuffer = await generatePdfBuffer(interview);
        await sendEmail({
            email: req.user.email,
            subject: `Your Interview Report - ${interview.jobRole}`,
            message: `<p>Hi ${req.user.name || 'Candidate'},</p><p>Your interview report is attached. Keep practicing and good luck!</p>`,
            attachments: [
                { filename: `Interview_Report_${interview._id}.pdf`, content: pdfBuffer }
            ]
        });
        res.json({ message: 'Report sent successfully' });
    } catch (err) {
        console.error('Failed to send interview report email:', err.message || err);
        res.status(500).json({ message: 'Failed to send report' });
    }
};

module.exports = { startInterview, getInterview, submitAnswer, getUserInterviews, deleteInterview, endInterview, sendReportEmail, reviewIncompleteInterview };
