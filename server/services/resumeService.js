const pdf = require('pdf-parse');
const OpenAI = require('openai');

const _rawOpenAIKey = process.env.OPENAI_API_KEY;
let openai = null;
if (_rawOpenAIKey) {
    const looksLikeOpenAI = /^sk-|^oai-/.test(_rawOpenAIKey);
    const looksLikeGoogle = _rawOpenAIKey.startsWith('AIza');
    if (looksLikeOpenAI) {
        openai = new OpenAI({ apiKey: _rawOpenAIKey });
        console.log("Resume Service: OpenAI key detected.");
    } else {
        console.warn("Resume Service: OPENAI_API_KEY provided but doesn't look like an OpenAI key. Please set OPENAI_API_KEY to a valid key (starts with 'sk-' or 'oai-').");
    }
} 

async function parseResumeBuffer(buffer) {
    // Extract text from PDF (pdf-parse)
    try {
        const data = await pdf(buffer);
        const text = data?.text || '';
        const parsed = await extractStructuredData(text);
        return { text, parsed };
    } catch (err) {
        console.error('PDF parse error:', err);
        // Fallback to empty structure
        return { text: '', parsed: { skills: [], projects: [], education: '', experience: '' } };
    }
}

async function extractStructuredData(text) {
    // Prefer OpenAI-based parsing for structured JSON output
    if (openai) {
        try {
            const userPrompt = `
You are a resume parsing assistant. Extract a JSON object with the following keys: skills (array of short strings), projects (array of objects {name, description, technologies}), education (string), experience (string). Only return JSON. If a section is missing, return an empty array or empty string.

Resume Text:\n${text.slice(0, 3000)}
`;

            const completion = await openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: 'You extract structured JSON from resume text' },
                    { role: 'user', content: userPrompt }
                ],
                response_format: { type: 'json_object' },
                temperature: 0
            });

            const content = completion.choices[0].message.content;
            // The OpenAI 'json_object' format should already be a JSON string; robust parse below
            const parsed = typeof content === 'object' ? content : JSON.parse(content);
            // Normalize
            parsed.skills = parsed.skills || [];
            parsed.projects = parsed.projects || [];
            parsed.education = parsed.education || '';
            parsed.experience = parsed.experience || '';
            return parsed;
        } catch (err) {
            console.warn('OpenAI parse failed, falling back to heuristics:', err.message);
        }
    }

    // Heuristic fallback
    return heuristicExtraction(text);
}

function heuristicExtraction(text) {
    const lower = text.toLowerCase();
    // Basic skill detection
    const candidates = ['react', 'node', 'mongodb', 'express', 'javascript', 'python', 'java', 'spring', 'docker', 'kubernetes', 'aws', 'azure', 'redux'];
    const skills = [];
    for (const c of candidates) {
        if (lower.includes(c)) skills.push(c);
    }

    // Try to detect projects (lines containing "project")
    const projects = [];
    const lines = text.split('\n');
    for (const line of lines) {
        if (line.toLowerCase().includes('project')) {
            const trimmed = line.trim();
            projects.push({ name: trimmed.slice(0, 80), description: trimmed, techs: [] });
        }
    }

    return {
        skills,
        projects,
        education: '',
        experience: ''
    };
}

module.exports = { parseResumeBuffer, extractStructuredData };
