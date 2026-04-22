const dotenv = require('dotenv');
dotenv.config();
const { generateTechnicalHRQuestion } = require('./services/aiService');

const mockContext = {
    resumeText: "Experienced React developer with Node.js and MongoDB knowledge. Worked on E-commerce portal.",
    skills: ["React", "Node.js", "MongoDB", "Redux"],
    projects: ["E-commerce Portal: Built with MERN stack"],
    history: [],
    lastAnswerQuality: "unknown",
    jobRole: "Frontend Developer",
    techStack: "React"
};

async function runTest() {
    console.log("--- Starting AI Test ---");
    try {
        const q1 = await generateTechnicalHRQuestion(mockContext);
        console.log("Q1:", JSON.stringify(q1, null, 2));

        const q2 = await generateTechnicalHRQuestion({
            ...mockContext,
            history: [{ question: q1.question }]
        });
        console.log("Q2:", JSON.stringify(q2, null, 2));
    } catch (err) {
        console.error("Test Failed:", err);
    }
}

runTest();
