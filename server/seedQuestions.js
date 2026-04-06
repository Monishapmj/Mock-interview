const mongoose = require('mongoose');
const dotenv = require('dotenv');
const QuestionBank = require('./models/QuestionBank');

dotenv.config();

const questions = [
    // --- INTRODUCTION ---
    {
        text: "Tell me about yourself and your background.",
        category: "HR",
        topic: "Introduction",
        difficulty: "Beginner",
        keywords: ["intro", "background", "experience"],
        techStack: ["All"]
    },
    {
        text: "Walk me through your resume.",
        category: "HR",
        topic: "Introduction",
        difficulty: "Beginner",
        keywords: ["resume", "experience"],
        techStack: ["All"]
    },

    // --- TECHNICAL: REACT ---
    {
        text: "Explain the Virtual DOM and how it improves performance.",
        category: "Technical",
        topic: "React",
        difficulty: "Intermediate",
        keywords: ["virtual dom", "performance", "diffing"],
        techStack: ["MERN", "Frontend", "Full Stack Developer"]
    },
    {
        text: "What are React Hooks? Name a few built-in hooks.",
        category: "Technical",
        topic: "React",
        difficulty: "Beginner",
        keywords: ["hooks", "useState", "useEffect"],
        techStack: ["MERN", "Frontend", "Full Stack Developer"]
    },
    {
        text: "How does React handle state management? Compare Redux vs Context API.",
        category: "Technical",
        topic: "React",
        difficulty: "Advanced",
        keywords: ["redux", "context", "state"],
        techStack: ["MERN", "Frontend", "Full Stack Developer"]
    },

    // --- TECHNICAL: NODE/BACKEND ---
    {
        text: "Explain the Event Loop in Node.js.",
        category: "Technical",
        topic: "Node.js",
        difficulty: "Advanced",
        keywords: ["event loop", "async", "single threaded"],
        techStack: ["MERN", "Backend", "Full Stack Developer"]
    },
    {
        text: "Difference between SQL and NoSQL databases.",
        category: "Technical",
        topic: "Database",
        difficulty: "Intermediate",
        keywords: ["sql", "nosql", "mongodb", "postgres"],
        techStack: ["MERN", "Backend", "Full Stack Developer"]
    },
    {
        text: "What is middleware in Express?",
        category: "Technical",
        topic: "Node.js",
        difficulty: "Beginner",
        keywords: ["express", "middleware", "request", "response"],
        techStack: ["MERN", "Backend", "Full Stack Developer"]
    },

];

const seedDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to MongoDB");

        await QuestionBank.deleteMany({});
        console.log("Cleared old questions");

        await QuestionBank.insertMany(questions);
        console.log("Seeded Question Bank");

        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedDB();
