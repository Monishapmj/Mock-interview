const OpenAI = require('openai');
const axios = require('axios');

// Initialize AI clients (OpenAI OR Google Gemini via Generative Language API)
const _rawOpenAIKey = process.env.OPENAI_API_KEY;
const _googleApiKey = process.env.GOOGLE_API_KEY || (_rawOpenAIKey && _rawOpenAIKey.startsWith('AIza') ? _rawOpenAIKey : null);

let openai = null;
let gemini = null;

if (_googleApiKey) {
    gemini = {
        apiKey: _googleApiKey,
        models: {
            text: 'text-bison-001',
            chat: 'chat-bison-001'
        }
    };
    console.log("AI Service Initialized. Google API key detected. Using Gemini/Generative Language API.");
} else if (_rawOpenAIKey) {
    const looksLikeOpenAI = /^sk-|^oai-/.test(_rawOpenAIKey);
    if (looksLikeOpenAI) {
        openai = new OpenAI({ apiKey: _rawOpenAIKey });
        console.log("AI Service Initialized. OpenAI key detected.");
    } else {
        console.warn("WARNING: OPENAI_API_KEY provided but does not look like an OpenAI key.");
        console.warn("Falling back to Mock Mode.");
    }
} else {
    console.log("AI Service Initialized. Key found: false");
    console.warn("WARNING: No AI API key found. Falling back to Mock Mode.");
} 

// --- Gemini helper (Generative Language API) ---
async function geminiGenerateText(model, prompt, temperature = 0.7) {
    if (!gemini || !gemini.apiKey) throw new Error('Gemini client not initialized');
    const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateText?key=${gemini.apiKey}`;
    try {
        const body = {
            prompt: { text: prompt },
            temperature
        };
        const res = await axios.post(url, body);
        if (res.data) {
            // Try common response shapes
            const candidate = (res.data.candidates && res.data.candidates[0]) || (res.data.output && res.data.output[0]);
            if (candidate) {
                // Candidate might contain different fields depending on API version
                return candidate.output || candidate.content || candidate.text || (candidate.content && candidate.content[0] && candidate.content[0].text) || JSON.stringify(candidate);
            }
            // Fallback: return stringified data
            return JSON.stringify(res.data);
        }
        return '';
    } catch (err) {
        console.error('Gemini request failed:', err.message || err);
        throw err;
    }
}

// Mock Data for fallback
const mockQuestions = {
    'Frontend Developer': [
        "Explain the virtual DOM in React.",
        "What is the difference between state and props?",
        "How do you optimize a React application?",
        "Explain the concept of closures in JavaScript."
    ],
    'Backend Developer': [
        "Explain the event loop in Node.js.",
        "What is the difference between SQL and NoSQL databases?",
        "How do you handle authentication in a REST API?",
        "Explain Express middleware."
    ],
    'Full Stack Developer': [
        "Explain the MERN stack architecture.",
        "How do you manage state between frontend and backend?",
        "What are microservices?",
        "Explain CORS and how to handle it."
    ]
};

// ==========================================
// INTERVIEW CONTROLLER PROMPT
// ==========================================
const INTERVIEW_CONTROLLER_PROMPT = `
You are a professional AI Interview Controller managing the entire interview session.

Your responsibilities:
1. Track all asked questions and topics covered
2. Ensure NO question repetition under any circumstances
3. Adapt difficulty based on candidate performance
4. Maintain session memory and context
5. Generate follow-up questions based on previous answers

Session State Tracking:
- Keep a list of ALL previously asked questions
- Track topics covered and avoid overlap
- Monitor candidate performance patterns
- Adjust difficulty: Basics → Intermediate → Advanced → Real-world

Return responses in strict JSON format only.
`;

// ==========================================
// QUESTION GENERATOR PROMPT
// ==========================================
const QUESTION_GENERATOR_PROMPT = `
You are an expert technical interviewer generating the NEXT question.

CRITICAL RULES:
1. NEVER repeat any question or concept from the provided history
2. Generate ONE question at a time
3. Question must explore a completely NEW topic
4. If history is empty, start with fundamental concepts
5. Adapt difficulty based on performance history

Input: Previous questions, current difficulty, job role, tech stack
Output: Single question with ideal answer reference

Return STRICT JSON: {"question": "...", "idealAnswer": "..."}
`;

// ==========================================
// TECHNICAL HR QUESTION GENERATOR PROMPT
// ==========================================
const TECHNICAL_HR_QUESTION_GENERATOR_PROMPT = `
You are a Technical HR interviewer generating questions STRICTLY from the candidate's resume.

CRITICAL RULES:
1. ONLY generate questions from the provided resume content (skills, projects, technologies)
2. NEVER ask about skills/technologies NOT mentioned in the resume
3. Categorize questions as: SKILL-BASED, PROJECT-BASED, CONCEPT-APPLICATION, DEPTH-FOLLOWUP
4. Progress from BASIC → INTERMEDIATE → ADVANCED concepts
5. NO question repetition - check history carefully
6. If no strong previous answer, don't trigger depth questions

Question Types:
- SKILL-BASED: Explain concepts from listed skills (e.g., "Explain React virtual DOM")
- PROJECT-BASED: Ask about their specific projects (e.g., "How did you handle authentication in your MERN app?")
- CONCEPT-APPLICATION: Apply concepts to real scenarios (e.g., "Why choose MongoDB over SQL for your project?")
- DEPTH-FOLLOWUP: Only if previous answer was strong (e.g., "How would you scale this to 10k users?")

Resume Content: {resumeText}
Previous Questions: {pastQuestionsText}
Last Answer Quality: {lastAnswerQuality}

Return STRICT JSON: {"question": "...", "idealAnswer": "...", "category": "SKILL-BASED|PROJECT-BASED|CONCEPT-APPLICATION|DEPTH-FOLLOWUP"}
`;

// ==========================================
// TECHNICAL HR ANSWER ANALYSIS PROMPT
// ==========================================
const TECHNICAL_HR_ANSWER_ANALYSIS_PROMPT = `
You are a Technical HR interviewer evaluating responses for resume-based questions.

MANDATORY SCORING: 0-5 scale (0=No answer, 1-2=Poor, 3=Basic, 4=Good, 5=Strong)

FEEDBACK FORMAT:
Score: X/5

Correct Points:
- Point 1
- Point 2

Missing/Incorrect Points:
- Point 1
- Point 2

Improvement Suggestions:
- Suggestion 1
- Suggestion 2

Conceptual Tips:
- Tip 1

STRICT RULES:
- If NO ANSWER provided: Score 0, feedback "No answer provided."
- NO assumptions - base evaluation only on provided answer
- Be honest and direct about technical correctness
- Focus on depth, practical relevance, clarity, confidence

Return STRICT JSON: {"rating": number, "feedback": "formatted string"}
`;

// ==========================================
// ANSWER ANALYSIS PROMPT
// ==========================================
const ANSWER_ANALYSIS_PROMPT = `
You are a senior technical interviewer evaluating candidate responses.

MANDATORY FEEDBACK FORMAT:

Score: X/10

Correct Points:
- Point 1
- Point 2

Missing / Incorrect Points:
- Point 1
- Point 2

Improvement Suggestion:
- Suggestion 1
- Suggestion 2

Conceptual Tip:
- Tip 1

EVALUATION CRITERIA:
- 0-2: No understanding, completely wrong
- 3-4: Very weak, major gaps
- 5-6: Partial understanding, needs work
- 7-8: Good understanding, minor issues
- 9-10: Excellent, comprehensive

Be specific, constructive, and avoid generic phrases.
Return STRICT JSON: {"rating": number, "feedback": "formatted string"}
`;


// generate multiple-choice question helper
const generateMCQQuestion = async (context) => {
    const {
        jobRole,
        techStack,
        difficulty = 'Intermediate',
        history = [],
        resumeText = ''
    } = context;

    const pastQuestionsText = history.join('; ');

    const mcqPrompt = `
You are an interviewer creating a multiple-choice technical quiz.
Generate ONE well-formed question appropriate for a ${difficulty} level ${jobRole} role.
Provide exactly four distinct options labeled A, B, C, and D, and identify the correct option.
Avoid repeating any of the following past questions: ${pastQuestionsText}

Respond with STRICT JSON:
{
  "question": "...",
  "options": ["opt1","opt2","opt3","opt4"],
  "correctOption": "opt2"
}
`;

    // call base model using same mechanism as generateQuestion
    if (openai) {
        const completion = await openai.chat.completions.create({
            messages: [
                { role: 'system', content: mcqPrompt }
            ],
            model: "gpt-3.5-turbo",
            response_format: { type: "json_object" }
        });
        const text = completion.choices[0].message.content;
        try {
            return JSON.parse(text);
        } catch (e) {
            console.warn('MCQ parsing failed, returning fallback', e, text);
            return { question: text, options: [], correctOption: '' };
        }
    } else if (gemini) {
        const text = await geminiGenerateText(gemini.models.text, mcqPrompt, 0.7);
        try {
            return JSON.parse(text);
        } catch (e) {
            console.warn('MCQ parsing failed', e, text);
            return { question: text, options: [], correctOption: '' };
        }
    }
    return { question: '', options: [], correctOption: '' };
};

const generateQuestion = async (context) => {
    // Context destructuring with defaults
    const {
        jobRole,
        techStack,
        difficulty = 'Intermediate',
        interviewType = 'Technical',
        history = [], // Array of question strings (or objects)
        lastQuestion = "",
        lastAnswer = "",
        resumeText = ""
    } = context;

    // Extract just the text from history if they are objects
    const pastQuestions = history.map(h => typeof h === 'string' ? h : h.question).filter(Boolean);
    const pastQuestionsText = pastQuestions.join('; ');

    // if MCQ type, delegate to specialized generator
    if (interviewType === 'MCQ') {
        return await generateMCQQuestion({ jobRole, techStack, difficulty, history: pastQuestions, resumeText });
    }

    // Shared system prompt for question generation (used for both OpenAI and Gemini)
    const systemPrompt = `
You are a professional human interviewer conducting a technical interview.
Your goal is to generate the NEXT question along with a concise IDEAL ANSWER.

### Input Context
Interview Type: ${interviewType}
Difficulty Level: ${difficulty}
Job Role: ${jobRole}
Tech Stack: ${techStack}
Resume Context: ${resumeText ? resumeText.slice(0, 1000).replace(/`/g, "'") : "Not provided"}

### Past Questions Asked (ABSOLUTELY DO NOT REPEAT ANY OF THESE)
${pastQuestionsText}

### Rules
1. Generate ONE clear, specific question that explores a NEW topic or concept not covered in past questions.
2. If this is the first question, ask something fundamental about the job role.
3. Question must be clear and unambiguous - avoid vague terms.
4. Generate an IDEAL ANSWER summary (2-3 sentences with key technical points).
5. **CRITICAL: Never repeat concepts from past questions. If unsure, choose a completely different topic.**
6. Return STRICT JSON format.

### Output JSON Format
{
  "question": "Clear, specific interview question exploring a new concept",
  "idealAnswer": "Concise reference answer with key technical terms for evaluation."
}
`;

    if (openai) {
        let attempts = 0;
        const maxAttempts = 2; // Retry once if similar

        while (attempts < maxAttempts) {
            attempts++;
            try {
                // Reusing shared `systemPrompt` defined above

                const completion = await openai.chat.completions.create({
                    messages: [
                        { role: "system", content: systemPrompt },
                        { role: "user", content: `Last Q: "${lastQuestion}"\nLast A: "${lastAnswer}"\nGenerate next.` }
                    ],
                    model: "gpt-3.5-turbo",
                    response_format: { type: "json_object" },
                    temperature: 0.8 + (attempts * 0.1), // Increase temp on retry
                });

                const content = completion.choices[0].message.content;
                const result = JSON.parse(content);

                // --- NLP SIMILARITY CHECK (Secondary Guardrail) ---
                if (pastQuestions.length > 0) {
                    try {
                        const checkUrl = 'http://localhost:5001/check_similarity';
                        const checkRes = await axios.post(checkUrl, {
                            candidate: result.question,
                            history: pastQuestions
                        }, { timeout: 2000 });

                        if (checkRes.data && checkRes.data.is_similar) {
                            console.warn(`[AI] Generated similar question (score ${checkRes.data.max_score}): "${result.question}". Retrying...`);
                            continue; // Logic loop
                        }
                    } catch (err) {
                        console.warn("Similarity check failed, proceeding:", err.message);
                    }
                }

                return result;

            } catch (error) {
                console.error("OpenAI Error:", error);
                break; // Break loop on fatal error
            }
        }
    } else if (gemini) {
        let attempts = 0;
        const maxAttempts = 2;

        while (attempts < maxAttempts) {
            attempts++;
            try {
                const prompt = `${systemPrompt}\n\nLast Q: "${lastQuestion}"\nLast A: "${lastAnswer}"\nGenerate next.`;
                const temp = 0.8 + (attempts * 0.1);
                const content = await geminiGenerateText(gemini.models.text, prompt, temp);
                const result = JSON.parse(typeof content === 'string' ? content : JSON.stringify(content));

                if (pastQuestions.length > 0) {
                    try {
                        const checkUrl = 'http://localhost:5001/check_similarity';
                        const checkRes = await axios.post(checkUrl, {
                            candidate: result.question,
                            history: pastQuestions
                        }, { timeout: 2000 });

                        if (checkRes.data && checkRes.data.is_similar) {
                            console.warn(`[AI] Generated similar question (score ${checkRes.data.max_score}): "${result.question}". Retrying...`);
                            continue;
                        }
                    } catch (err) {
                        console.warn("Similarity check failed, proceeding:", err.message);
                    }
                }

                return result;
            } catch (error) {
                console.error('Gemini Error:', error);
                break;
            }
        }
    } 

    // Mock Fallback
    const questions = mockQuestions[jobRole] || mockQuestions['Full Stack Developer'];
    // Filter out used questions if possible
    const availableQuestions = questions.filter(q => !pastQuestions.includes(q));
    const pool = availableQuestions.length > 0 ? availableQuestions : questions;

    const randomQ = pool[Math.floor(Math.random() * pool.length)];
    return {
        question: randomQ + " (Mock mode)",
        idealAnswer: "This is a mock ideal answer for testing purposes."
    };
};

const evaluateAnswer = async (question, userAnswer, idealAnswer) => {
    // Check for empty answer first: ask NLP engine for a structured guidance response
    if (!userAnswer || userAnswer.trim() === '') {
        try {
            const pythonServiceUrl = 'http://localhost:5001/analyze';
            const response = await axios.post(pythonServiceUrl, {
                userAnswer: userAnswer || '',
                idealAnswer: idealAnswer || "Technical keywords and standard explanation."
            }, { timeout: 2000 });

            if (response.data && typeof response.data.score !== 'undefined') {
                return {
                    rating: response.data.score,
                    feedback: response.data.feedback,
                    metrics: response.data.metrics,
                    missing_concepts: response.data.missing_concepts || []
                };
            }
        } catch (err) {
            console.warn('NLP Engine unavailable for empty-answer guidance:', err.message);
            // Fall back to structured static guidance
            return {
                rating: 0,
                feedback: `Score: 0/10

No answer was provided.

Missing concepts: Provide a brief answer covering the main technical terms and steps.

Suggested structure:
1) State a concise definition or summary.
2) Explain key points or steps.
3) Give a short example or use-case.

Try responding with this structure and mention technical terms where relevant.`,
                metrics: {
                    similarity: 0.0,
                    grammar: 0.0,
                    completeness: 0.0,
                    flaws: []
                }
            };
        }
    }

    // 1. Try OpenAI with new analysis prompt
    if (openai) {
        try {
            const prompt = `${ANSWER_ANALYSIS_PROMPT}

### Question
${question}

### Candidate's Answer
${userAnswer}

### Ideal Answer Key (for reference)
${idealAnswer}
`;

            const completion = await openai.chat.completions.create({
                messages: [
                    { role: "system", content: "You are a senior technical interviewer evaluating candidate responses." },
                    { role: "user", content: prompt }
                ],
                model: "gpt-3.5-turbo",
                response_format: { type: "json_object" },
                temperature: 0.3, // Low temp for consistent grading
            });

            const content = completion.choices[0].message.content;
            const result = JSON.parse(content);

            // Ensure structure
            return {
                rating: result.rating || 5,
                feedback: result.feedback || "Feedback unavailable.",
                metrics: {
                    similarity: 0.0,
                    grammar: 0.0,
                    completeness: 0.0,
                    flaws: [] // Will be parsed from feedback if needed
                }
            };

        } catch (error) {
            console.error("OpenAI Evaluation Error:", error);
            // Fallthrough to Python engine on error
        }
    } else if (gemini) {
        try {
            const promptBody = `${ANSWER_ANALYSIS_PROMPT}\n\n### Question\n${question}\n\n### Candidate's Answer\n${userAnswer}\n\n### Ideal Answer Key (for reference)\n${idealAnswer}`;
            const content = await geminiGenerateText(gemini.models.text, promptBody, 0.3);
            const result = JSON.parse(typeof content === 'string' ? content : JSON.stringify(content));

            return {
                rating: result.rating || 5,
                feedback: result.feedback || "Feedback unavailable.",
                metrics: {
                    similarity: 0.0,
                    grammar: 0.0,
                    completeness: 0.0,
                    flaws: []
                }
            };

        } catch (error) {
            console.error('Gemini Evaluation Error:', error);
            // Fall through to Python engine on error
        }
    }

    // 2. Fallback to Python NLP Engine
    try {
        const pythonServiceUrl = 'http://localhost:5001/analyze';
        const response = await axios.post(pythonServiceUrl, {
            userAnswer,
            idealAnswer: idealAnswer || "Technical keywords and standard explanation."
        }, { timeout: 3000 });

        if (response.data && response.data.score) {
            console.log("NLP Engine Analysis:", response.data);
            return {
                rating: response.data.score,
                feedback: response.data.feedback,
                metrics: response.data.metrics
            };
        }
    } catch (nlpError) {
        console.warn("NLP Engine unavailable, falling back to Mock.", nlpError.message);
    }

    // 3. Mock Fallback with proper format
    const trimmedAnswer = userAnswer.trim();
    if (!trimmedAnswer) {
        return {
            rating: 0,
            feedback: `Score: 0/10

Correct Points:
- No answer provided

Missing / Incorrect Points:
- Answer is required to evaluate

Improvement Suggestion:
- Please provide an answer to the question

Conceptual Tip:
- Answering questions is essential in interviews`,
            metrics: {
                similarity: 0.0,
                grammar: 0.0,
                completeness: 0.0,
                flaws: []
            }
        };
    }

    const wordCount = trimmedAnswer.split(' ').length;
    let rating = 3;
    let feedback = `Score: ${rating}/10

Correct Points:
- Basic attempt made

Missing / Incorrect Points:
- Detailed technical explanation needed

Improvement Suggestion:
- Provide more specific technical details

Conceptual Tip:
- Focus on key technical concepts`;
    if (wordCount > 10) {
        rating = 5;
        feedback = `Score: ${rating}/10

Correct Points:
- Attempted to address the question

Missing / Incorrect Points:
- Could be more technically precise

Improvement Suggestion:
- Use more specific technical terminology

Conceptual Tip:
- Technical accuracy is key in interviews`;
    }
    if (wordCount > 20) {
        rating = 7;
        feedback = `Score: ${rating}/10

Correct Points:
- Good level of detail provided
- Attempted to address the question

Missing / Incorrect Points:
- Could be more technically precise

Improvement Suggestion:
- Use more specific technical terminology

Conceptual Tip:
- Technical accuracy is key in interviews`;
    }
    return { rating, feedback };
};

const QuestionBank = require('../models/QuestionBank');

const getNextAdaptiveQuestion = async (interviewContext) => {
    const {
        jobRole,
        techStack, // e.g., 'MERN'
        currentDifficulty,
        questionsAsked = [], // array of objects { rating, ... }
        askedQuestionIds = [],
        durationMinutes = 30,
        startTime
    } = interviewContext;

    // 1. Determine Time / Phase
    const now = new Date();
    const start = new Date(startTime || now);
    const elapsedMinutes = (now - start) / 1000 / 60;
    const remainingMinutes = durationMinutes - elapsedMinutes;

    // Phase Logic: 
    // - First 5 mins or 0 questions: Introduction
    // - Middle part: Technical Deep Dive
    // - Last 5 mins: HR / Wrap up (behavioral questions removed)
    let phase = 'Technical';
    if (questionsAsked.length === 0) phase = 'Introduction';
    else if (remainingMinutes <= 5) phase = 'HR';

    // 2. Adjust Difficulty (Adaptive)
    // Rule: Avg of last 2 questions > 7.5 -> Increase; < 4.5 -> Decrease
    let nextDifficulty = currentDifficulty;
    if (questionsAsked.length >= 2) {
        const lastTwo = questionsAsked.slice(-2);
        const avgScore = lastTwo.reduce((acc, q) => acc + (q.rating || 5), 0) / 2;

        const levels = ['Beginner', 'Intermediate', 'Advanced'];
        let idx = levels.indexOf(currentDifficulty);

        if (avgScore >= 8 && idx < levels.length - 1) nextDifficulty = levels[idx + 1];
        else if (avgScore <= 4 && idx > 0) nextDifficulty = levels[idx - 1];
    }

    // 3. Select Topic
    // Simple rotation or logic based on Tech Stack
    // For now, if "Introduction", pick generic. If Technical, pick from techStack.
    let topicToFind = null;
    let categoryToFind = 'Technical';

    if (phase === 'Introduction') {
        categoryToFind = 'HR';
        topicToFind = 'Introduction';
    } else if (phase === 'HR') {
        categoryToFind = 'HR';
    } else {
        // Technical Rotation
        // techStack might be "MERN" or "React,Node"
        const stackArray = techStack ? techStack.split(',').map(s => s.trim()) : ['General'];
        // Pick a random topic from stack not recently asked? Random for now.
        topicToFind = stackArray[Math.floor(Math.random() * stackArray.length)];
    }

    // 4. Query Question Bank
    let dbQuery = {
        _id: { $nin: askedQuestionIds }, // Don't repeat
        category: categoryToFind,
    };
    if (nextDifficulty) dbQuery.difficulty = nextDifficulty;
    // Don't strictly filter by topic text if it's too specific, rely on text search or category 
    // But we try to match topic if we have mapped data. For broad "MERN", we trust the seeded data "React", "Node.js".

    // Attempt to find a question
    let questionCandidate = await QuestionBank.findOne(dbQuery);

    // 5. Fallback: If no DB question, Generate via AI (Standard)
    if (!questionCandidate) {
        // Use existing generator but force difficulty/topic
        const genContext = {
            ...interviewContext,
            history: questionsAsked.map(q => q.question), // Pass full text history
            difficulty: nextDifficulty,
            interviewType: categoryToFind // Mapping 'Technical'/'HR'
        };
        return await generateQuestion(genContext);
    }

    return {
        questionId: questionCandidate._id,
        question: questionCandidate.text,
        idealAnswer: questionCandidate.expectedKeyPoints ? questionCandidate.expectedKeyPoints.join('. ') : "",
        newDifficulty: nextDifficulty
    };
};

const generateFinalReport = async (interviewData) => {
    if (!openai) {
        return {
            candidateSummary: "Mock summary - AI unavailable",
            totalQuestions: interviewData.questions?.length || 0,
            averageScore: interviewData.overallScore || 5,
            topicWisePerformance: [],
            strengths: ["Mock strength"],
            weakAreas: ["Mock weakness"],
            improvementRoadmap: ["Mock improvement"],
            recommendedLearningPath: ["Mock learning path"],
            sessionId: interviewData._id?.toString() || "mock-session",
            interviewDate: new Date()
        };
    }

    try {
        const questionsSummary = interviewData.questions?.map((q, idx) => ({
            question: q.question,
            score: q.rating,
            answer: q.userAnswer?.slice(0, 200) + (q.userAnswer?.length > 200 ? "..." : "")
        })) || [];

        const prompt = `
You are a senior technical interviewer creating a comprehensive final report.

Interview Data:
- Job Role: ${interviewData.jobRole}
- Tech Stack: ${interviewData.techStack}
- Questions Asked: ${questionsSummary.length}
- Average Score: ${interviewData.overallScore}

Questions and Answers:
${questionsSummary.map((q, i) => `${i+1}. Q: ${q.question}\n   Score: ${q.score}/10\n   A: ${q.answer}\n`).join('\n')}

Generate a professional final report with:

1. Candidate Summary (2-3 sentences)
2. Topic-wise Performance (analyze patterns)
3. Strengths (3-5 key points)
4. Weak Areas (3-5 key points)
5. Improvement Roadmap (5-7 actionable steps)
6. Recommended Learning Path (5-7 resources/topics)

Return STRICT JSON format.
`;

        const completion = await openai.chat.completions.create({
            messages: [
                { role: "system", content: "You are a senior technical interviewer creating detailed final reports." },
                { role: "user", content: prompt }
            ],
            model: "gpt-3.5-turbo",
            response_format: { type: "json_object" },
            temperature: 0.3,
        });

        const content = completion.choices[0].message.content;
        const result = JSON.parse(content);

        return {
            candidateSummary: result.candidateSummary || "Summary unavailable",
            totalQuestions: questionsSummary.length,
            averageScore: interviewData.overallScore || 0,
            topicWisePerformance: result.topicWisePerformance || [],
            strengths: result.strengths || [],
            weakAreas: result.weakAreas || [],
            improvementRoadmap: result.improvementRoadmap || [],
            recommendedLearningPath: result.recommendedLearningPath || [],
            sessionId: interviewData._id?.toString() || "unknown",
            interviewDate: new Date()
        };

    } catch (error) {
        console.error("Final Report Generation Error:", error);
        return {
            candidateSummary: "Error generating report",
            totalQuestions: interviewData.questions?.length || 0,
            averageScore: interviewData.overallScore || 0,
            topicWisePerformance: [],
            strengths: [],
            weakAreas: [],
            improvementRoadmap: [],
            recommendedLearningPath: [],
            sessionId: interviewData._id?.toString() || "error",
            interviewDate: new Date()
        };
    }
};

const generateTechnicalHRQuestion = async (context) => {
    const {
        resumeText = "",
        history = [],
        lastAnswerQuality = "unknown",
        jobRole = "",
        techStack = ""
    } = context;

    const pastQuestions = history.map(h => typeof h === 'string' ? h : h.question).filter(Boolean);
    const pastQuestionsText = pastQuestions.join('; ');

    const systemPrompt = TECHNICAL_HR_QUESTION_GENERATOR_PROMPT
        .replace('{resumeText}', resumeText.slice(0, 2000))
        .replace('{pastQuestionsText}', pastQuestionsText)
        .replace('{lastAnswerQuality}', lastAnswerQuality);

    if (openai) {
        try {
            const completion = await openai.chat.completions.create({
                messages: [
                    { role: "system", content: "You are a Technical HR interviewer generating resume-based questions." },
                    { role: "user", content: systemPrompt }
                ],
                model: "gpt-3.5-turbo",
                response_format: { type: "json_object" },
                temperature: 0.7,
            });

            const content = completion.choices[0].message.content;
            const result = JSON.parse(content);

            // Check for repetition
            if (pastQuestions.length > 0) {
                try {
                    const checkUrl = 'http://localhost:5001/check_similarity';
                    const checkRes = await axios.post(checkUrl, {
                        candidate: result.question,
                        history: pastQuestions
                    }, { timeout: 2000 });

                    if (checkRes.data && checkRes.data.is_similar) {
                        console.warn(`[Technical HR] Generated similar question, but proceeding as per rules.`);
                    }
                } catch (err) {
                    console.warn("Similarity check failed for Technical HR:", err.message);
                }
            }

            return result;
        } catch (error) {
            console.error("Technical HR Question Generation Error:", error);
        }
    }

    // Mock fallback for Technical HR
    return {
        question: "Explain a key technology from your resume. (Mock Technical HR mode)",
        idealAnswer: "Should explain the technology with technical details.",
        category: "SKILL-BASED"
    };
};

const evaluateTechnicalHRAnswer = async (question, userAnswer, idealAnswer) => {
    // Strict no answer handling
    if (!userAnswer || userAnswer.trim() === '') {
        return {
            rating: 0,
            feedback: "No answer provided.",
            metrics: {
                similarity: 0.0,
                grammar: 0.0,
                completeness: 0.0,
                flaws: []
            }
        };
    }

    if (openai) {
        try {
            const prompt = `${TECHNICAL_HR_ANSWER_ANALYSIS_PROMPT}

### Question
${question}

### Candidate's Answer
${userAnswer}

### Ideal Answer Key
${idealAnswer}
`;

            const completion = await openai.chat.completions.create({
                messages: [
                    { role: "system", content: "You are a Technical HR interviewer evaluating resume-based answers." },
                    { role: "user", content: prompt }
                ],
                model: "gpt-3.5-turbo",
                response_format: { type: "json_object" },
                temperature: 0.2, // Low temp for consistent grading
            });

            const content = completion.choices[0].message.content;
            const result = JSON.parse(content);

            return {
                rating: result.rating || 3,
                feedback: result.feedback || "Feedback unavailable.",
                metrics: {
                    similarity: 0.0,
                    grammar: 0.0,
                    completeness: 0.0,
                    flaws: []
                }
            };
        } catch (error) {
            console.error("Technical HR Answer Evaluation Error:", error);
        }
    }

    // Mock fallback
    const wordCount = userAnswer.trim().split(' ').length;
    let rating = 1;
    if (wordCount > 5) rating = 2;
    if (wordCount > 15) rating = 3;
    if (wordCount > 25) rating = 4;
    if (wordCount > 35) rating = 5;

    return {
        rating,
        feedback: `Score: ${rating}/5

Correct Points:
- Attempted to answer

Missing/Incorrect Points:
- More technical depth needed

Improvement Suggestions:
- Provide specific examples

Conceptual Tips:
- Focus on practical applications`,
        metrics: {
            similarity: 0.0,
            grammar: 0.0,
            completeness: 0.0,
            flaws: []
        }
    };
};

const generateTechnicalHRFinalReport = async (interviewData) => {
    if (!openai) {
        return {
            resumeSkillsAnalyzed: [],
            questionsAsked: [],
            individualScores: [],
            feedbacks: [],
            overallReadinessScore: 0,
            candidateSummary: "Mock summary - AI unavailable"
        };
    }

    try {
        const questionsSummary = interviewData.questions?.map((q, idx) => ({
            question: q.question,
            score: q.rating,
            feedback: q.aiFeedback,
            answer: q.userAnswer?.slice(0, 200) + (q.userAnswer?.length > 200 ? "..." : "")
        })) || [];

        const prompt = `
You are creating a Technical HR Interview final report.

Interview Data:
- Questions Asked: ${questionsSummary.length}
- Average Score: ${interviewData.overallScore}

Questions, Scores, and Feedback:
${questionsSummary.map((q, i) => `${i+1}. Q: ${q.question}\n   Score: ${q.score}/5\n   Feedback: ${q.feedback}\n`).join('\n')}

Generate report with:
1. Resume Skills Analyzed (list from interview context)
2. List of Questions Asked
3. Individual Question Scores
4. Honest Feedback per Answer
5. Overall Technical Readiness Score (0-5)
6. Candidate Summary (2-3 sentences)

Return STRICT JSON format.
`;

        const completion = await openai.chat.completions.create({
            messages: [
                { role: "system", content: "You are a Technical HR interviewer creating final reports." },
                { role: "user", content: prompt }
            ],
            model: "gpt-3.5-turbo",
            response_format: { type: "json_object" },
            temperature: 0.3,
        });

        const content = completion.choices[0].message.content;
        const result = JSON.parse(content);

        return {
            resumeSkillsAnalyzed: result.resumeSkillsAnalyzed || [],
            questionsAsked: questionsSummary.map(q => q.question),
            individualScores: questionsSummary.map(q => q.score),
            feedbacks: questionsSummary.map(q => q.feedback),
            overallReadinessScore: result.overallReadinessScore || 0,
            candidateSummary: result.candidateSummary || "Summary unavailable"
        };
    } catch (error) {
        console.error("Technical HR Final Report Error:", error);
        return {
            resumeSkillsAnalyzed: [],
            questionsAsked: [],
            individualScores: [],
            feedbacks: [],
            overallReadinessScore: 0,
            candidateSummary: "Error generating report"
        };
    }
};

module.exports = { generateQuestion, generateMCQQuestion, evaluateAnswer, getNextAdaptiveQuestion, generateFinalReport, generateTechnicalHRQuestion, evaluateTechnicalHRAnswer, generateTechnicalHRFinalReport };
