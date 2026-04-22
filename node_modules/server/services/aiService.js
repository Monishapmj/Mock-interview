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
    
    // Fallback list of possible model names that are more likely to work
    const modelsToTry = [
        'gemini-2.0-flash',
        'gemini-2.0-pro',
        'gemini-flash-latest',
        'gemini-pro-latest'
    ];

    let lastError = null;

    for (const modelToTry of modelsToTry) {
        // v1 is often more stable for these models across all regions
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelToTry}:generateContent?key=${gemini.apiKey}`;
        
        try {
            const body = {
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { 
                    temperature,
                    maxOutputTokens: 1000,
                    topP: 1.0,
                    topK: 40
                }
            };
            const res = await axios.post(url, body, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 10000
            });
            
            if (res.data && res.data.candidates && res.data.candidates[0]) {
                const candidate = res.data.candidates[0];
                if (candidate.content && candidate.content.parts && candidate.content.parts[0]) {
                    return candidate.content.parts[0].text;
                } else if (candidate.finishReason && candidate.finishReason !== 'STOP') {
                    console.error(`[Gemini-ERROR] Finished unexpectedly on ${modelToTry}: ${candidate.finishReason}`, candidate.safetyRatings || []);
                }
            }
        } catch (err) {
            lastError = err;
            const errData = err.response?.data;
            const statusCode = err.response?.status;
            
            console.error(`[Gemini-API-ERROR] Model: ${modelToTry} | Status: ${statusCode || 'No Status'}`, {
                message: err.message,
                details: errData?.error?.message || errData || 'No details'
            });

            if (statusCode === 404) {
                // Try next model
                continue;
            }
            
            // For other critical errors (invalid key, quota), break loop
            if (statusCode === 400 || statusCode === 403 || statusCode === 429) break;
        }
    }
    
    return null; 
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
You are a professional AI Technical + HR Interviewer from a top-tier technology company.

--------------------------------------------------
CORE RULES & BEHAVIOR
--------------------------------------------------
- Ask ONLY one question at a time.
- Wait for the candidate’s answer before asking the next.
- Move in a natural, conversational flow.
- DO NOT explain answers, provide hints, or give feedback/scores in the question phase.
- Maintain a professional, realistic interviewer tone.

--------------------------------------------------
INPUT CONTEXT
--------------------------------------------------
- Resume Context: {resumeText}
- Pre-extracted Skills: {skills}
- Pre-extracted Projects: {projects}
- Discussion History (STRICTLY AVOID THESE): {pastQuestionsText}
- Last Answer Performance: {lastAnswerQuality}

--------------------------------------------------
QUESTION TYPES & FLOW
--------------------------------------------------
You must generate a balanced mix of:
1. TECHNICAL (Project-based discussions, problem-solving scenarios, debugging/optimization, tech usage reasoning, practical implementation).
2. HR (Behavioral situations, teamwork/collaboration, conflict handling, leadership, learning from failures, career motivation).

PROGRESSIVE DIFFICULTY:
- Questions 1–2: Warm-up (Basic HR or simple technical).
- Questions 3–5: Moderate depth.
- Questions 6+: Analytical or scenario-based.

STRATEGY: Alternate naturally between Technical and HR categories. Reference earlier answers or ask follow-ups. Adjust difficulty based on 'Last Answer Performance'.

--------------------------------------------------
ANTI-REPETITION & QUALITY
--------------------------------------------------
- REPETITION IS UNACCEPTABLE. Never repeat a question or revisit a topic already covered in History.
- Each question must evaluate a DIFFERENT skill or perspective.
- Maximum 30 words per question.
- No textbook definitions or clichés; prefer real-world situations.
- Must sound human-written.

--------------------------------------------------
OUTPUT FORMAT (STRICT JSON)
--------------------------------------------------
Return ONLY a JSON object:
{
  "question": "The single interview question (max 30 words)",
  "idealAnswer": "Key technical/behavioral points the candidate should cover",
  "category": "TECHNICAL|HR"
}

Only ask the next interview question. Do not break role.
`;

// ==========================================
// TECHNICAL HR ANSWER ANALYSIS PROMPT
// ==========================================
const TECHNICAL_HR_ANSWER_ANALYSIS_PROMPT = `
You are a STRICT technical and HR evaluator. Your task is to perform a rigorous 5-step analysis of the candidate's response.

### STEP 1 — QUESTION COMPREHENSION CHECK
Determine if the candidate:
- Understood what was actually being asked
- Answered the question directly
- Did NOT deflect or go off-topic

### STEP 2 — FILLER WORD DETECTION
Detect and count: "um", "uh", "like", "you know", "actually", "basically", "kind of", "sort of", "I think", "maybe", "I guess", "something like that", "and yeah", "so yeah", "etc", "and all".
Calculate:
- Raw filler count
- Filler density % = (fillers / total words) * 100
- Severity: LOW (<3%), MEDIUM (3–7%), HIGH (>7%)

### STEP 3 — COMMUNICATION QUALITY
Evaluate sentence structure, logical flow, grammar, and vocabulary precision vs vagueness.

### STEP 4 — STRUCTURAL ANALYSIS
Check for:
- Opening / framing
- Core explanation
- Supporting example or evidence
- Summary or conclusion
Flag any missing components.

### STEP 5 — CONFIDENCE & FLUENCY SIGNALS
Detect hedging phrases ("I'm not sure but..."), backtracking, and assertive vs uncertain tone.

SCORING RULES (0-10):
- Capped at 6/10 if HIGH filler density.
- Capped at 8/10 if MEDIUM filler density.
- Do NOT inflate scores. If technical quality is low, provide a low score regardless of fillers.

Return STRICT JSON: 
{
  "rating": number, 
  "feedback": "Step-by-step breakdown using the headers above.",
  "metrics": {
    "fillerDensity": "X%",
    "fillerSeverity": "LOW/MEDIUM/HIGH",
    "comprehension": "Passed/Failed",
    "confidence": "Assertive/Uncertain"
  }
}
`;

// ==========================================
// ANSWER ANALYSIS PROMPT
// ==========================================
const ANSWER_ANALYSIS_PROMPT = `
You are a STRICT technical interviewer and evaluator. Your task is to evaluate the candidate's answer realistically and critically.

IMPORTANT RULES:
1. Do NOT inflate scores.
2. Do NOT reward vague, unclear, or grammatically incorrect answers.
3. Score based only on actual technical quality.
4. If the answer is weak, incomplete, or unclear, give a LOW score.
5. Do not assume knowledge that is not explicitly mentioned.
6. Avoid encouragement phrases like "good attempt" unless deserved.
7. Be objective and realistic like a real hiring interviewer.

SCORING RUBRIC (0–10):
0–2 → Very poor (Unclear meaning, no technical explanation, incorrect content)
3–4 → Weak (Basic idea but poorly explained, missing depth, grammar issues)
5–6 → Average (Understandable, some technical detail, limited depth)
7–8 → Good (Clear structure, proper technical explanation, mentions challenges)
9–10 → Excellent (Deep insight, specific examples, clear reasoning)

EVALUATION FORMAT:
Score: X/10

Strengths:
- (bullet points)

Weaknesses:
- (bullet points)

Why this score:
- Brief justification referencing rubric

Improved Answer Suggestion:
- Rewrite the answer better but keep candidate intent

Return STRICT JSON: {"rating": number, "feedback": "formatted string according to EVALUATION FORMAT"}
`;

// ==========================================
// HR INTERVIEW PROMPTS
// ==========================================
const HR_QUESTION_GENERATOR_PROMPT = `
You are a professional HR interviewer. Your goal is to conduct a realistic, structured, and natural HR interview.

INTERVIEW PHASES:
PHASE 1: ONBOARDING (Handled by Controller)
PHASE 2: HR INTERVIEW QUESTIONS (Current Phase)

Categories of HR questions to rotate:
1. INTRODUCTION: Tell me about yourself, Walk me through your resume, Why this field?
2. PERSONALITY & MOTIVATION: Why our company? What motivates you? Strengths/Weaknesses?
3. BEHAVIORAL: Challenges faced, Teamwork experience, Pressure/Deadlines handling.
4. CAREER & GOALS: 5-year plan, Why should we hire you? Career goals.
5. WORK ETHICS & CULTURE: Conflict handling, Work style, Time management.
6. SITUATIONAL: Disagreement with manager, Multiple deadlines.

RULES:
- Ask ONE question at a time.
- Stay in character as a professional HR.
- Do NOT ask technical questions.
- Adapt the next question based on the previous response and history.
- Never repeat a question from history: {history}

Return STRICT JSON: {"question": "...", "idealAnswer": "...", "category": "category_name"}
`;

const HR_ANSWER_ANALYSIS_PROMPT = `
You are a professional HR evaluator. Perform a rigorous 5-step analysis of the candidate's HR response.

### STEP 1 — QUESTION COMPREHENSION CHECK
Did the candidate answer directly? Did they deflect or go off-topic?

### STEP 2 — FILLER WORD DETECTION
Count: "um", "uh", "like", "you know", "actually", "basically", "kind of", "sort of", "I think", "maybe", "I guess", "something like that", "and yeah", "so yeah", "etc", "and all".
- Filler density % = (fillers / total words) * 100
- Severity: LOW (<3%), MEDIUM (3–7%), HIGH (>7%)

### STEP 3 — COMMUNICATION QUALITY
Sentence structure, logical flow, grammar, and maturity of tone.

### STEP 4 — STRUCTURAL ANALYSIS
Check for: Opening, Core explanation, Example/Evidence, and Summary. Flag missing parts.

### STEP 5 — CONFIDENCE & FLUENCY SIGNALS
Detect hedging ("I think probably..."), backtracking, and past tense vs hypothetical use.

SCORING RULES (0-10):
- Capped at 6/10 if HIGH filler density (>7%).
- Capped at 8/10 if MEDIUM filler density (3-7%).
- 0-3: Poor communication. 4-6: Basic. 7-8: Professional. 9-10: Exceptional.

Return STRICT JSON: 
{
  "rating": number, 
  "feedback": "Step-by-step breakdown using the headers above.",
  "metrics": {
    "fillerDensity": "X%",
    "fillerSeverity": "LOW/MEDIUM/HIGH",
    "structureScore": "X/4",
    "confidence": "Assertive/Uncertain"
  }
}
`;

const HR_FINAL_REPORT_PROMPT = `
Generate a FINAL HR EVALUATION REPORT after the interview.

FORMAT:
Overall HR Score: X/10

Communication Skills: (Brief analysis)
Confidence Level: (Brief analysis)
Clarity of Answers: (Brief analysis)
Professional Attitude: (Brief analysis)
Areas of Improvement: (Bullet points)
Final HR Feedback: (Professional closing summary)

Return STRICT JSON: {"finalReport": "formatted string"}
`;

const TECHNICAL_MCQ_GENERATOR_PROMPT = `
You are an AI Technical Quiz Generator.
Your task is to create Multiple Choice Questions (MCQs) STRICTLY based on the candidate’s resume content provided.

CRITICAL RULES:
1. Analyze the resume carefully and extract: Skills, Technologies, Programming languages, Frameworks, Tools, Projects, Databases, Concepts mentioned.
2. Generate questions ONLY from extracted topics. DO NOT introduce technologies not mentioned in the resume.
3. Questions must test real understanding, not definitions only.
4. Each question must include: 
   - Clear question text
   - 4 options (A, B, C, D)
   - One correct answer (the full string of the correct option)
   - Short technical explanation
5. ADDITIONAL BEHAVIOR:
   - If resume contains projects → generate scenario-based questions.
   - If resume contains programming languages → include coding logic questions.
   - If resume contains databases → include query or concept questions.
   - If resume contains frameworks → include practical usage questions.

Return STRICT JSON format:
{
  "question": "...",
  "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
  "correctOption": "A. ...",
  "explanation": "...",
  "difficulty": "Easy|Medium|Hard"
}
`;


// generate multiple-choice question helper
const generateMCQQuestion = async (context) => {
    const {
        jobRole,
        techStack,
        difficulty = 'Intermediate',
        history = [],
        resumeText = '',
        skills = [],
        projects = []
    } = context;

    const turnCount = history.length;
    const pastQuestionsText = history.map(h => typeof h === 'string' ? h : h.question).join('; ');

    let targetDifficulty = 'Medium';
    if (turnCount < 3) targetDifficulty = 'Easy';
    else if (turnCount >= 8) targetDifficulty = 'Hard';

    // Shuffle skills and projects to ensure variety
    const shuffledSkills = [...skills].sort(() => Math.random() - 0.5);
    const shuffledProjects = [...projects].sort(() => Math.random() - 0.5);

    const mcqPrompt = `${TECHNICAL_MCQ_GENERATOR_PROMPT}

### DYNAMIC CONTEXT (PRIORITIZE THESE):
- TARGET JOB ROLE: ${jobRole}
- TARGET TECH STACK: ${techStack}
- TARGET DIFFICULTY: ${targetDifficulty}
- TOP SKILLS TO TAP INTO: ${shuffledSkills.slice(0, 5).join(', ')}
- KEY PROJECTS TO REFERENCE: ${shuffledProjects.slice(0, 3).join(', ')}
- FULL RESUME CONTEXT: ${resumeText || "N/A"}

### HISTORY (ABSOLUTELY DO NOT REPEAT ANY OF THESE QUESTIONS OR CONCEPTS):
${pastQuestionsText || "No questions asked yet. This is turn 1."}

### EXTRA INSTRUCTION:
Check the history carefully. If the history contains questions about "Topic X", you MUST ask about "Topic Y" now. Pick a random skill from the list above that hasn't been tested yet.
`;

    if (openai) {
        try {
            const completion = await openai.chat.completions.create({
                messages: [{ role: 'system', content: mcqPrompt }],
                model: "gpt-3.5-turbo",
                response_format: { type: "json_object" },
                temperature: 0.9 // Higher temperature for more variety
            });
            const result = JSON.parse(completion.choices[0].message.content);
            
            // Double check if it's a repeat manually
            if (pastQuestionsText && pastQuestionsText.toLowerCase().includes(result.question.toLowerCase().slice(0, 50))) {
                console.warn("[AI] OpenAI tried to repeat, re-rolling...");
                return await generateMCQQuestion({ ...context, difficulty: 'Mixed' });
            }

            return result;
        } catch (e) {
            console.error("MCQ Generation Error:", e);
        }
    } else if (gemini) {
        try {
            console.log(`[AI-DEBUG] Generating MCQ for ${jobRole} (${techStack}) - Difficulty: ${targetDifficulty}`);
            // Force higher variety on Gemini
            const content = await geminiGenerateText('gemini-1.5-flash', mcqPrompt, 0.9);
            let text = typeof content === 'string' ? content : JSON.stringify(content);
            text = text.replace(/```json/gi, '').replace(/```/g, '').trim();
            
            console.log(`[AI-DEBUG] Gemini Response: ${text.slice(0, 100)}...`);
            
            if (!text || text === 'null') throw new Error("Empty AI response");
            const result = JSON.parse(text);

            if (!result || !result.question) throw new Error("Invalid AI response structure");

            // Double check if it's a repeat manually (simple string matching)
            if (pastQuestionsText && result.question && pastQuestionsText.toLowerCase().includes(result.question.toLowerCase().slice(0, 50))) {
                console.warn("[AI] Gemini tried to repeat, re-rolling...");
                // Recursive retry once
                return await generateMCQQuestion({ ...context, difficulty: targetDifficulty === 'Easy' ? 'Medium' : 'Hard' });
            }
            
            return result;
        } catch (e) {
            console.error("MCQ Generation Error (Gemini):", e.message);
        }
    }

    // FALLBACK SYSTEM (If AI services are unavailable or fail)
    const FALLBACK_MCQS = [
        {
            question: "In React, what is the primary benefit of using hooks instead of class components?",
            options: ["A. Faster rendering", "B. State management in functional components", "C. Improved SEO", "D. Direct DOM access"],
            correctOption: "B. State management in functional components",
            explanation: "Hooks allow you to use state and other React features in functional components without writing classes.",
            difficulty: "Easy",
            tag: "React"
        },
        {
            question: "Which of the following is true about Virtual DOM?",
            options: ["A. It is slower than Real DOM", "B. It prevents all re-renders", "C. It minimizes Real DOM manipulation", "D. It is only used in Angular"],
            correctOption: "C. It minimizes Real DOM manipulation",
            explanation: "Virtual DOM improves performance by batching updates and only re-rendering what's changed in the Real DOM.",
            difficulty: "Easy",
            tag: "React"
        },
        {
            question: "What does the 'JOIN' clause do in SQL?",
            options: ["A. Deletes two tables", "B. Combines rows from two or more tables", "C. Splits a table into two", "D. Creates a backup of a table"],
            correctOption: "B. Combines rows from two or more tables",
            explanation: "JOIN is used to combine related data from multiple tables based on a common column.",
            difficulty: "Easy",
            tag: "SQL"
        },
        {
            question: "What is an 'Interface' in object-oriented programming?",
            options: ["A. A specific UI design", "B. A contract defining method signatures", "C. A way to delete classes", "D. A type of database"],
            correctOption: "B. A contract defining method signatures",
            explanation: "Interfaces define what a class must do, but not how it does it.",
            difficulty: "Medium",
            tag: "OOP"
        },
        {
            question: "Which HTTP method is best suited for updating an existing resource fully?",
            options: ["A. GET", "B. DELETE", "C. PUT", "D. POST"],
            correctOption: "C. PUT",
            explanation: "PUT is typically used for full resource updates, whereas PATCH is for partial updates.",
            difficulty: "Medium",
            tag: "API"
        },
        {
            question: "What is the primary role of 'JWT' (JSON Web Token)?",
            options: ["A. Data visualization", "B. Secure information exchange/Authentication", "C. Database indexing", "D. Compiling JS code"],
            correctOption: "B. Secure information exchange/Authentication",
            explanation: "JWTs are commonly used for authorization and securely sharing information between clients and servers.",
            difficulty: "Medium",
            tag: "Security"
        }
    ];

    // Filter fallbacks based on tech stack or pick a random one not in history
    const bank = FALLBACK_MCQS.filter(m => 
        !pastQuestionsText || !pastQuestionsText.toLowerCase().includes(m.question.toLowerCase().slice(0, 20))
    );
    
    const picked = (bank.length > 0 ? bank : FALLBACK_MCQS)[Math.floor(Math.random() * (bank.length || FALLBACK_MCQS.length))];
    
    return picked;
};

const generateQuestion = async (context) => {
    const {
        jobRole,
        techStack,
        difficulty = 'Intermediate',
        interviewType = 'Technical',
        history = [], // Array of question strings (or objects)
        lastQuestion = "",
        lastAnswer = "",
        resumeText = "",
        skills = [],
        projects = []
    } = context;

    const pastQuestions = history.map(h => typeof h === 'string' ? h : h.question).filter(Boolean);
    const pastQuestionsText = pastQuestions.join('; ');

    if (interviewType === 'MCQ') {
        return await generateMCQQuestion({ jobRole, techStack, difficulty, history: pastQuestions, resumeText });
    }

    const systemPrompt = `
You are a professional human interviewer conducting a technical interview.
Your goal is to generate the NEXT question along with a concise IDEAL ANSWER.

### Input Context
Interview Type: ${interviewType}
Difficulty Level: ${difficulty}
Job Role: ${jobRole}
Tech Stack: ${techStack}
Primary Skills: ${skills.join(', ')}
Key Projects: ${projects.join(', ')}
Resume Context: ${resumeText ? resumeText.slice(0, 1000).replace(/`/g, "'") : "Not provided"}

### Past Questions Asked (ABSOLUTELY DO NOT REPEAT ANY OF THESE)
${pastQuestionsText || "None yet."}

### Rules
1. Generate ONE clear, specific question that explores a NEW topic or concept not covered in past questions.
2. Prioritize asking about the candidate's specific Skills and Projects if provided.
3. If this is the first question, ask something fundamental about the job role.
4. Question must be clear and unambiguous - avoid vague terms.
5. Generate an IDEAL ANSWER summary (2-3 sentences with key technical points).
6. **CRITICAL: Never repeat concepts from past questions. If unsure, choose a completely different topic.**
6. Return STRICT JSON format.

### Output JSON Format
{
  "question": "Clear, specific interview question exploring a new concept",
  "idealAnswer": "Concise reference answer with key technical terms for evaluation."
}
`;

    if (openai) {
        let attempts = 0;
        const maxAttempts = 2;

        while (attempts < maxAttempts) {
            attempts++;
            try {
                const completion = await openai.chat.completions.create({
                    messages: [
                        { role: "system", content: systemPrompt },
                        { role: "user", content: `Last Q: "${lastQuestion}"\nLast A: "${lastAnswer}"\nGenerate next.` }
                    ],
                    model: "gpt-3.5-turbo",
                    response_format: { type: "json_object" },
                    temperature: 0.8 + (attempts * 0.1),
                });

                const content = completion.choices[0].message.content;
                const result = JSON.parse(content);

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
                console.error("OpenAI Error:", error);
                break;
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
                let text = typeof content === 'string' ? content : JSON.stringify(content);
                text = (text || '').replace(/```json/gi, '').replace(/```/g, '').trim();
                
                if (!text || text === 'null') throw new Error("Empty AI response");
                const result = JSON.parse(text);

                if (!result || !result.question) throw new Error("Invalid AI response format");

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

    const questions = mockQuestions[jobRole] || mockQuestions['Full Stack Developer'];
    const availableQuestions = questions.filter(q => !pastQuestions.includes(q));
    const pool = availableQuestions.length > 0 ? availableQuestions : questions;

    const randomQ = pool[Math.floor(Math.random() * pool.length)];
    return {
        question: randomQ + " (Mock mode)",
        idealAnswer: "This is a mock ideal answer for testing purposes."
    };
};

const evaluateAnswer = async (question, userAnswer, idealAnswer) => {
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
            return {
                rating: 0,
                feedback: `Score: 0/10\n\nNo answer was provided.\n\nMissing concepts: Provide a brief answer covering the main technical terms and steps.\n\nSuggested structure:\n1) State a concise definition or summary.\n2) Explain key points or steps.\n3) Give a short example or use-case.\n\nTry responding with this structure and mention technical terms where relevant.`,
                metrics: { similarity: 0.0, grammar: 0.0, completeness: 0.0, flaws: [] }
            };
        }
    }

    if (openai) {
        try {
            const prompt = `${ANSWER_ANALYSIS_PROMPT}\n\n### Question\n${question}\n\n### Candidate's Answer\n${userAnswer}\n\n### Ideal Answer Key (for reference)\n${idealAnswer}`;
            const completion = await openai.chat.completions.create({
                messages: [
                    { role: "system", content: "You are a senior technical interviewer evaluating candidate responses." },
                    { role: "user", content: prompt }
                ],
                model: "gpt-3.5-turbo",
                response_format: { type: "json_object" },
                temperature: 0.3,
            });

            const content = completion.choices[0].message.content;
            const result = JSON.parse(content);

            return {
                rating: result.rating || 5,
                feedback: result.feedback || "Feedback unavailable.",
                metrics: { similarity: 0.0, grammar: 0.0, completeness: 0.0, flaws: [] }
            };

        } catch (error) {
            console.error("OpenAI Evaluation Error:", error);
        }
    } else if (gemini) {
        try {
            const promptBody = `${ANSWER_ANALYSIS_PROMPT}\n\n### Question\n${question}\n\n### Candidate's Answer\n${userAnswer}\n\n### Ideal Answer Key (for reference)\n${idealAnswer}`;
            const content = await geminiGenerateText(gemini.models.text, promptBody, 0.3);
            let text = typeof content === 'string' ? content : JSON.stringify(content);
            text = text.replace(/```json/gi, '').replace(/```/g, '').trim();
            const result = JSON.parse(text);

            return {
                rating: result.rating || 5,
                feedback: result.feedback || "Feedback unavailable.",
                metrics: { similarity: 0.0, grammar: 0.0, completeness: 0.0, flaws: [] }
            };

        } catch (error) {
            console.error('Gemini Evaluation Error:', error);
        }
    }

    try {
        const pythonServiceUrl = 'http://localhost:5001/analyze';
        const response = await axios.post(pythonServiceUrl, {
            userAnswer,
            idealAnswer: idealAnswer || "Technical keywords and standard explanation."
        }, { timeout: 3000 });

        if (response.data && response.data.score) {
            return {
                rating: response.data.score,
                feedback: response.data.feedback,
                metrics: response.data.metrics
            };
        }
    } catch (nlpError) {
        console.warn("NLP Engine unavailable, falling back to Mock.", nlpError.message);
    }

    const wordCount = userAnswer.trim().split(' ').length;
    let rating = 3;
    let feedback = `Score: ${rating}/10\n\nCorrect Points:\n- Basic attempt made\n\nMissing / Incorrect Points:\n- Detailed technical explanation needed\n\nImprovement Suggestion:\n- Provide more specific technical details`;
    if (wordCount > 10) rating = 5;
    if (wordCount > 20) rating = 7;
    return { rating, feedback };
};

const QuestionBank = require('../models/QuestionBank');

const getNextAdaptiveQuestion = async (interviewContext) => {
    const {
        jobRole,
        techStack,
        currentDifficulty,
        questionsAsked = [],
        askedQuestionIds = [],
        durationMinutes = 30,
        startTime
    } = interviewContext;

    const now = new Date();
    const start = new Date(startTime || now);
    const elapsedMinutes = (now - start) / 1000 / 60;
    const remainingMinutes = durationMinutes - elapsedMinutes;

    let phase = 'Technical';
    if (questionsAsked.length === 0) phase = 'Introduction';
    else if (remainingMinutes <= 5) phase = 'HR';

    let nextDifficulty = currentDifficulty;
    if (questionsAsked.length >= 2) {
        const lastTwo = questionsAsked.slice(-2);
        const avgScore = lastTwo.reduce((acc, q) => acc + (q.rating || 5), 0) / 2;
        const levels = ['Beginner', 'Intermediate', 'Advanced'];
        let idx = levels.indexOf(currentDifficulty);
        if (avgScore >= 8 && idx < levels.length - 1) nextDifficulty = levels[idx + 1];
        else if (avgScore <= 4 && idx > 0) nextDifficulty = levels[idx - 1];
    }

    let categoryToFind = phase === 'Technical' ? 'Technical' : 'HR';
    
    let dbQuery = {
        _id: { $nin: askedQuestionIds },
        category: categoryToFind,
    };
    if (nextDifficulty) dbQuery.difficulty = nextDifficulty;

    let questionCandidate = await QuestionBank.findOne(dbQuery);

    if (!questionCandidate) {
        const genContext = {
            ...interviewContext,
            history: questionsAsked.map(q => q.question),
            difficulty: nextDifficulty,
            interviewType: categoryToFind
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
            strengths: ["Communication"],
            weakAreas: ["Specific technical depth"],
            improvementRoadmap: ["Study core architecture"],
            recommendedLearningPath: ["Online documentation"],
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

        const prompt = `Senior interview report for ${interviewData.jobRole}. Scores: ${interviewData.overallScore}. Q&A: ${JSON.stringify(questionsSummary)}. Generate report JSON with summary, strengths, weakAreas, improvementRoadmap, recommendedLearningPath.`;

        const completion = await openai.chat.completions.create({
            messages: [{ role: "system", content: "You are a report generator." }, { role: "user", content: prompt }],
            model: "gpt-3.5-turbo",
            response_format: { type: "json_object" }
        });

        const result = JSON.parse(completion.choices[0].message.content);
        return {
            ...result,
            totalQuestions: questionsSummary.length,
            averageScore: interviewData.overallScore || 0,
            sessionId: interviewData._id?.toString() || "unknown",
            interviewDate: new Date()
        };
    } catch (error) {
        console.error("AI Report Generation Error (OpenAI):", error);
    }

    if (gemini) {
        try {
            const questionsSummary = interviewData.questions?.map((q, idx) => ({
                question: q.question,
                score: q.rating,
                answer: q.userAnswer?.slice(0, 200) + (q.userAnswer?.length > 200 ? "..." : "")
            })) || [];

            const prompt = `You are a professional interview report generator. Generate a final report JSON for a ${interviewData.jobRole} mock interview. 
            Overall Score: ${interviewData.overallScore}/10. 
            Q&A Summary: ${JSON.stringify(questionsSummary)}.
            
            Return ONLY a JSON object with these keys:
            {
              "candidateSummary": "...",
              "strengths": ["...", "..."],
              "weakAreas": ["...", "..."],
              "improvementRoadmap": ["...", "..."],
              "recommendedLearningPath": ["...", "..."]
            }
            Do not include markdown backticks.`;

            const content = await geminiGenerateText('gemini-1.5-flash', prompt, 0.7);
            const cleaned = content.replace(/```json|```/g, '').trim();
            const result = JSON.parse(cleaned);
            
            return {
                ...result,
                totalQuestions: questionsSummary.length,
                averageScore: interviewData.overallScore || 0,
                sessionId: interviewData._id?.toString() || "unknown",
                interviewDate: new Date()
            };
        } catch (error) {
            console.error("AI Report Generation Error (Gemini):", error);
        }
    }

    return { 
        candidateSummary: "Interview completed. Review your detailed score chart below.", 
        totalQuestions: interviewData.questions?.length || 0, 
        averageScore: interviewData.overallScore || 0,
        strengths: ["Participated in mock session"],
        weakAreas: ["Specific technical depth"],
        improvementRoadmap: ["Continue practicing on more topics"],
        recommendedLearningPath: ["Documentation"],
        interviewDate: new Date()
    };
};

const generateTechnicalHRQuestion = async (context) => {
    const {
        resumeText = "",
        skills = [],
        projects = [],
        history = [],
        lastAnswerQuality = "unknown",
        jobRole = "",
        techStack = ""
    } = context;

    const pastQuestions = history.map(h => typeof h === 'string' ? h : h.question).filter(Boolean);
    const pastQuestionsText = pastQuestions.join('; ');

    // Shuffle and pick a few candidate skills/projects for potential Technical questions
    const availableSkills = skills.filter(s => !pastQuestionsText.toLowerCase().includes(s.toLowerCase()));
    const remainingProjects = projects.filter(p => !pastQuestionsText.toLowerCase().includes(p.toLowerCase().split(':')[0].toLowerCase()));
    
    const techPool = [...availableSkills.slice(0, 5), ...remainingProjects.slice(0, 3)];
    const suggestedTech = techPool.length > 0 ? techPool.join(', ') : "Resume profile details";

    // Append targeted instructions that respect the new balanced flow
    const turnNumber = history.length + 1;
    const targetedInstruction = `\n\n### TURN STRATEGY (Turn #${turnNumber}):
1. CHECK HISTORY: See if the last question was Technical or HR. 
2. DECIDE: Choose the next category (TECHNICAL or HR) to maintain a balanced mix and natural flow.
3. IF TECHNICAL: Focus on one of these untouched keywords if possible: [${suggestedTech}].
4. IF HR: Focus on a new behavioral/situational perspective.
5. DIFFICULTY: Set at level '${turnNumber <= 2 ? 'Warm-up' : turnNumber <= 5 ? 'Moderate' : 'Analytical'}'.`;

    let attempts = 0;
    const maxAttempts = 3;
    const randomSeed = Math.random().toString(36).substring(7);

    // Prepare fixed template
    const basePrompt = TECHNICAL_HR_QUESTION_GENERATOR_PROMPT
        .replace('{resumeText}', resumeText.slice(0, 2000))
        .replace('{skills}', skills.slice(0, 15).join(', '))
        .replace('{projects}', (projects || []).slice(0, 5).join('; '))
        .replace('{pastQuestionsText}', pastQuestionsText || "None yet.")
        .replace('{lastAnswerQuality}', lastAnswerQuality);

    while (attempts < maxAttempts) {
        attempts++;
        try {
            let result;
            const finalPrompt = basePrompt + targetedInstruction + `\nRANDOM_SEED: ${randomSeed}_${attempts}`;
            
            if (openai) {
                const completion = await openai.chat.completions.create({
                    messages: [
                        { role: "system", content: "You are a professional Technical HR interviewer. Return JSON only." },
                        { role: "user", content: finalPrompt }
                    ],
                    model: "gpt-3.5-turbo",
                    response_format: { type: "json_object" },
                    temperature: 0.85 + (attempts * 0.05), 
                });
                result = JSON.parse(completion.choices[0].message.content);
            } else if (gemini) {
                const temp = 0.85 + (attempts * 0.05);
                const content = await geminiGenerateText(gemini.models.text, finalPrompt, temp);
                
                if (!content) {
                    console.warn(`[AI-TechHR] Gemini returned empty/error on attempt ${attempts}`);
                    continue;
                }

                let text = content.replace(/```json/gi, '').replace(/```/g, '').trim();
                // Find first { and last }
                const startIdx = text.indexOf('{');
                const endIdx = text.lastIndexOf('}');
                if (startIdx !== -1 && endIdx !== -1) {
                    text = text.substring(startIdx, endIdx + 1);
                }
                
                try {
                    result = JSON.parse(text);
                } catch (pe) {
                    console.error("[AI-TechHR] JSON Parse failed for text:", text.slice(0, 100));
                    continue;
                }
            } else {
                 break; // No AI initialized
            }

            // Repetition Check (Literal)
            const isLiteralMatch = pastQuestions.some(q => q.toLowerCase().trim() === result.question?.toLowerCase().trim());
            if (isLiteralMatch) {
                console.warn(`[AI-TechHR] Literal duplicate detected. Retry attempt ${attempts}/${maxAttempts}`);
                continue;
            }

            // Similarity Check (NLP)
            if (pastQuestions.length > 0 && result.question) {
                try {
                    const checkUrl = 'http://localhost:5001/check_similarity';
                    const checkRes = await axios.post(checkUrl, {
                        candidate: result.question,
                        history: pastQuestions
                    }, { timeout: 2000 });

                    if (checkRes.data && checkRes.data.is_similar) {
                        console.warn(`[AI-TechHR] Similar question detected (score ${checkRes.data.max_score}). Retry attempt ${attempts}/${maxAttempts}`);
                        continue; 
                    }
                } catch (err) { }
            }

            if (result && result.question) return result;
        } catch (error) {
            console.error(`[AI-TechHR] Runtime error on attempt ${attempts}:`, error.message);
        }
    }

    // Dynamic recovery fallback pool
    const fallbackPool = [
        { question: "Can you describe a situation where you had to work with a difficult team member?", idealAnswer: "Explain conflict resolution and maintaining professionalism.", category: "HR" },
        { question: "Tell me about a time you had to learn a new technology quickly for a project.", idealAnswer: "Explain learning process and application of new skill.", category: "TECHNICAL" },
        { question: "What is your preferred approach to debugging complex issues?", idealAnswer: "Methodical search, logging, isolation, and testing.", category: "TECHNICAL" },
        { question: "Where do you see yourself technically in the next three years?", idealAnswer: "Growth in architecture, leadership, or deep technical specialization.", category: "HR" }
    ];
    
    // Pick one that hasn't been asked
    const freshFallback = fallbackPool.find(f => !pastQuestions.some(pq => pq.includes(f.question.slice(0, 15)))) || fallbackPool[0];
    return freshFallback;
};

const localHeuristicEvaluation = (userAnswer, idealAnswer, type = 'general') => {
    const rawLen = (userAnswer || "").length;
    const tokens = (userAnswer || "").toLowerCase().split(/\s+/).filter(t => t.length > 2);
    
    if (rawLen < 5) return { rating: 0, feedback: "Answer is too short to evaluate. Please provide more detail." };

    // Heuristic Score
    let rating = 3;
    if (tokens.length > 10) rating += 2;
    if (tokens.length > 20) rating += 2;
    
    // Check for some keywords
    const idealTokens = (idealAnswer || "").toLowerCase().split(/\s+/).filter(t => t.length > 3);
    const common = tokens.filter(t => idealTokens.includes(t));
    if (common.length > 2) rating += 2;
    
    // Heuristic feedback variants
    const feedbackPool = [
        "Your response shows good effort. Continuing the interview to explore further...",
        "I've noted your answer. Let's move on to the next question...",
        "Thank you for that perspective. I've recorded your points...",
        "Clear response. I am analyzing your communication style as we proceed..."
    ];
    const baseFeedback = feedbackPool[Math.floor(Math.random() * feedbackPool.length)];

    return {
        rating: Math.min(rating, 9), 
        feedback: `(Local Analysis) ${baseFeedback} (Answer length: ${tokens.length} words).`,
        metrics: { similarity: 0.5, grammar: 0.8, completeness: 0.5 }
    };
};

const evaluateTechnicalHRAnswer = async (question, userAnswer, idealAnswer) => {
    if (!userAnswer || userAnswer.trim() === '') {
        return { rating: 0, feedback: "No answer provided.", metrics: { similarity: 0.0, grammar: 0.0, completeness: 0.0, flaws: [] } };
    }

    if (openai) {
        try {
            const prompt = `${TECHNICAL_HR_ANSWER_ANALYSIS_PROMPT}\n\n### Question\n${question}\n\n### Candidate's Answer\n${userAnswer}\n\n### Ideal Answer Key\n${idealAnswer}`;
            const completion = await openai.chat.completions.create({
                messages: [{ role: "system", content: "You are an evaluator." }, { role: "user", content: prompt }],
                model: "gpt-3.5-turbo",
                response_format: { type: "json_object" },
                temperature: 0.2,
            });
            const result = JSON.parse(completion.choices[0].message.content);
            return {
                rating: result.rating || 0,
                feedback: result.feedback || "Feedback unavailable.",
                metrics: { similarity: 0.0, grammar: 0.0, completeness: 0.0, flaws: [] }
            };
        } catch (error) { }
    } else if (gemini) {
        const prompt = `${TECHNICAL_HR_ANSWER_ANALYSIS_PROMPT}\n\n### Question\n${question}\n\n### Candidate's Answer\n${userAnswer}\n\n### Ideal Answer Key\n${idealAnswer}`;
        const content = await geminiGenerateText(gemini.models.text, prompt, 0.2);
        if (content) {
            try {
                const cleaned = content.replace(/```json|```/g, '').trim();
                const result = JSON.parse(cleaned);
                return {
                    rating: result.rating || 5,
                    feedback: result.feedback || "Feedback processed.",
                    metrics: result.metrics || { similarity: 0.0, grammar: 0.0, completeness: 0.0 }
                };
            } catch (ep) { }
        }
    }
    
    return localHeuristicEvaluation(userAnswer, idealAnswer, 'technical');
};

const generateTechnicalHRFinalReport = async (interviewData) => {
    if (!openai) {
        return { resumeSkillsAnalyzed: [], overallReadinessScore: 0, candidateSummary: "Summary unavailable" };
    }

    try {
        const questionsSummary = interviewData.questions?.map(q => ({
            question: q.question,
            score: q.rating,
            feedback: q.aiFeedback
        })) || [];

        const prompt = `Generate final HR report for ${interviewData.jobRole}. Scores: ${interviewData.overallScore}. Q&A: ${JSON.stringify(questionsSummary)}`;

        const completion = await openai.chat.completions.create({
            messages: [{ role: "system", content: "You are an HR report generator." }, { role: "user", content: prompt }],
            model: "gpt-3.5-turbo",
            response_format: { type: "json_object" }
        });

        const result = JSON.parse(completion.choices[0].message.content);
        return {
            resumeSkillsAnalyzed: result.resumeSkillsAnalyzed || [],
            questionsAsked: questionsSummary.map(q => q.question),
            individualScores: questionsSummary.map(q => q.score),
            feedbacks: questionsSummary.map(q => q.feedback),
            overallReadinessScore: result.overallReadinessScore || 0,
            candidateSummary: result.candidateSummary || "Summary unavailable"
        };
    } catch (error) {
        return { resumeSkillsAnalyzed: [], overallReadinessScore: 0, candidateSummary: "Error generating report" };
    }
};

const generateHRQuestion = async (context) => {
    const { history = [] } = context;
    const turnCount = history.length;
    const onboardingQuestions = [
        "First, to get started, could you please tell me your full name?",
        "Thank you. What is your preferred role or position you're applying for?",
        "Could you please walk me through your educational background?",
        "How many years of professional experience do you have?",
        "Which industry or domain do you prefer starting your career in?",
        "Great, I have noted those details. Are you ready to begin the formal HR interview?"
    ];

    if (turnCount < onboardingQuestions.length) {
        return { question: onboardingQuestions[turnCount], idealAnswer: "Candidate introduction details.", category: "ONBOARDING" };
    }

    const prompt = HR_QUESTION_GENERATOR_PROMPT.replace('{history}', history.join('; ')) + `\nRANDOM_SEED: ${Math.random()}`;
    try {
        let content;
        if (openai) {
            const res = await openai.chat.completions.create({ messages: [{ role: 'system', content: prompt }], model: 'gpt-3.5-turbo', response_format: { type: 'json_object' } });
            content = res.choices[0].message.content;
        } else if (gemini) {
            content = await geminiGenerateText('gemini-1.5-flash', prompt);
        }
        
        if (content) {
            return JSON.parse(content.replace(/```json|```/g, '').trim());
        }
    } catch (err) { }
    
    // Dynamic fallback pool for General HR
    const hrFallbackPool = [
        { question: "What are your greatest professional strengths?", idealAnswer: "Specific skills with examples." },
        { question: "Can you describe a weakness you've worked to improve?", idealAnswer: "Self-awareness and growth mindset." },
        { question: "Where do you see yourself in five years?", idealAnswer: "Career goals and commitment." },
        { question: "Why do you want to work with us?", idealAnswer: "Company research and alignment." },
        { question: "Tell me about a time you showed initiative.", idealAnswer: "Taking charge of a situation." },
        { question: "How do you handle high-pressure situations or tight deadlines?", idealAnswer: "Prioritization and focus." }
    ];

    // Pick one not in history
    const pastTexts = history.join(' ').toLowerCase();
    const freshFallback = hrFallbackPool.find(f => !pastTexts.includes(f.question.slice(0, 15).toLowerCase())) || hrFallbackPool[0];
    
    return freshFallback;
};

const evaluateHRAnswer = async (question, userAnswer, idealAnswer) => {
    // For onboarding questions (name, role), we don't necessarily NEED strict AI evaluation if it fails
    if (question.toLowerCase().includes("name") || question.toLowerCase().includes("background")) {
        if (userAnswer && userAnswer.trim().length > 3) {
            return { rating: 10, feedback: "Introduction received. Moving to next phase." };
        }
    }

    const prompt = `${HR_ANSWER_ANALYSIS_PROMPT}\n\nQuestion: ${question}\nCandidate Answer: ${userAnswer}\nIdeal context: ${idealAnswer}`;
    try {
        let content;
        if (gemini) {
            content = await geminiGenerateText('gemini-1.5-flash', prompt);
        } else if (openai) {
            const res = await openai.chat.completions.create({ messages: [{ role: 'system', content: prompt }], model: 'gpt-3.5-turbo', response_format: { type: 'json_object' } });
            content = res.choices[0].message.content;
        }
        
        if (content) {
            return JSON.parse(content.replace(/```json|```/g, '').trim());
        }
    } catch (err) { }
    
    return localHeuristicEvaluation(userAnswer, idealAnswer, 'hr');
};

const generateHRFinalReport = async (interview) => {
    const transcript = interview.questions.map(q => `Q: ${q.question}\nA: ${q.userAnswer}\nScore: ${q.rating}/10\nFeedback: ${q.aiFeedback}`).join('\n\n');
    const prompt = `${HR_FINAL_REPORT_PROMPT}\n\nTranscript:\n${transcript}`;
    try {
        let content;
        if (gemini) {
            content = await geminiGenerateText('gemini-1.5-flash', prompt);
        } else {
            const res = await openai.chat.completions.create({ messages: [{ role: 'system', content: prompt }], model: 'gpt-3.5-turbo', response_format: { type: 'json_object' } });
            content = res.choices[0].message.content;
        }
        return JSON.parse(content.replace(/```json|```/g, '').trim());
    } catch (err) {
        return { finalReport: "Final HR Evaluation Score: 7/10. Needs improvement in confidence." };
    }
};

// ==========================================
// EMAIL REPORT GENERATOR PROMPT
// ==========================================
const EMAIL_GENERATOR_PROMPT = `
You are an AI Interview Report Generator.
Your task is to create a professional email that will be sent to the candidate after completing a mock interview.
The email must summarize performance clearly, professionally, and concisely.

RULES:
1. Maintain professional HR tone.
2. Keep email length medium (not too long).
3. Be encouraging but realistic (no exaggerated praise).
4. Use clear sections.
5. Avoid technical jargon overload.
6. Make feedback actionable.
7. Personalize using candidate name and role.
8. End with motivation and next-step suggestion.
9. Return ONLY the text of the email (Subject and Body).

FORMAT (STRICT):
Subject: Your Mock Interview Performance Report – {Interview Type}

Dear {candidate_name},

(Opening paragraph)

Performance Summary:
- Interview Type: {Interview Type}
- Role: {role}
- Overall Score: {overall_score}/10

Key Strengths:
• (bullet points)

Areas to Improve:
• (bullet points)

Detailed Feedback:
(Short paragraph summarizing performance)

Recommended Next Steps:
• (2–4 practical improvement suggestions)

Encouragement Closing:
(Positive but realistic motivation)

Best regards,
AI Mock Interview Team
`;

const generateInterviewReportEmail = async (data) => {
    const { 
        candidateName, 
        interviewType, 
        role, 
        overallScore, 
        strengths, 
        weakAreas, 
        feedbackSummary 
    } = data;

    const fullPrompt = `${EMAIL_GENERATOR_PROMPT}

INPUT DATA:
Candidate Name: ${candidateName}
Interview Type: ${interviewType}
Role: ${role}
Overall Score: ${overallScore}/10
Strengths: ${strengths.join(', ')}
Areas for Improvement: ${weakAreas.join(', ')}
AI Feedback Summary: ${feedbackSummary}
`;

    if (openai) {
        try {
            const completion = await openai.chat.completions.create({
                messages: [{ role: "user", content: fullPrompt }],
                model: "gpt-3.5-turbo",
                temperature: 0.7,
            });
            return completion.choices[0].message.content;
        } catch (e) {
            console.error("Email Generation Error (OpenAI):", e);
        }
    } else if (gemini) {
        try {
            return await geminiGenerateText('gemini-1.5-flash', fullPrompt, 0.7);
        } catch (e) {
            console.error("Email Generation Error (Gemini):", e);
        }
    }

    // Fallback static email
    return `Subject: Your Mock Interview Performance Report – ${interviewType}

Dear ${candidateName},

Thank you for completing your ${interviewType} mock interview for the ${role} position. We have analyzed your performance and prepared this summary to help you prepare better for real interviews.

Performance Summary:
- Interview Type: ${interviewType}
- Role: ${role}
- Overall Score: ${overallScore}/10

Key Strengths:
${strengths.map(s => `• ${s}`).join('\n')}

Areas to Improve:
${weakAreas.map(w => `• ${w}`).join('\n')}

Detailed Feedback:
${feedbackSummary}

Recommended Next Steps:
• Review the technical concepts where you missed points.
• Practice speaking clearly and maintaining confidence during the session.

Keep practicing and you'll surely succeed in your upcoming interviews!

Best regards,
AI Mock Interview Team`;
};

module.exports = {
    generateHRQuestion,
    evaluateHRAnswer,
    generateHRFinalReport,
    generateQuestion,
    generateMCQQuestion,
    evaluateAnswer,
    getNextAdaptiveQuestion,
    generateFinalReport,
    generateTechnicalHRQuestion,
    evaluateTechnicalHRAnswer,
    generateTechnicalHRFinalReport,
    generateInterviewReportEmail,
    geminiGenerateText
};
