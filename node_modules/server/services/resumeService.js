const pdf = require('pdf-parse');
const OpenAI = require('openai');

const _rawOpenAIKey = process.env.OPENAI_API_KEY;
const _googleApiKey = process.env.GOOGLE_API_KEY || (_rawOpenAIKey && _rawOpenAIKey.startsWith('AIza') ? _rawOpenAIKey : null);

let openai = null;
let geminiKey = null;

if (_googleApiKey) {
    geminiKey = _googleApiKey;
    console.log("Resume Service: Gemini key detected.");
} else if (_rawOpenAIKey) {
    const looksLikeOpenAI = /^sk-|^oai-/.test(_rawOpenAIKey);
    if (looksLikeOpenAI) {
        openai = new OpenAI({ apiKey: _rawOpenAIKey });
        console.log("Resume Service: OpenAI key detected.");
    }
} 

async function geminiExtract(text) {
    const axios = require('axios');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`;
    const prompt = `You are a resume parsing assistant. Extract a JSON object with keys: skills (array of short technical strings), projects (array of objects {name, description, technologies}), education (string). Resume Text:\n${text.slice(0, 4000)}. Return STRICT JSON only.`;
    
    try {
        const res = await axios.post(url, {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0, response_mime_type: "application/json" }
        });
        const content = res.data.candidates[0].content.parts[0].text;
        return JSON.parse(content);
    } catch (err) {
        console.error('Gemini Resume Parse failed:', err.message);
        return null;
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
    let result = null;

    // 1. Try OpenAI
    if (openai) {
        try {
            const userPrompt = `You are a resume parsing assistant. Extract a JSON object with: skills (array), projects (array), education (string). Resume Text:\n${text.slice(0, 3000)}`;
            const completion = await openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'system', content: 'You extract JSON data' }, { role: 'user', content: userPrompt }],
                response_format: { type: 'json_object' }
            });
            result = JSON.parse(completion.choices[0].message.content);
        } catch (err) {
            console.warn('OpenAI parse failed:', err.message);
        }
    }

    // 2. Try Gemini (if AI key exists and OpenAI failed/missing)
    if (!result && geminiKey) {
        result = await geminiExtract(text);
    }

    // 3. Fallback to heuristics + result normalization
    const final = result || heuristicExtraction(text);
    final.skills = final.skills || [];
    final.projects = final.projects || [];
    final.education = final.education || '';
    final.experience = final.experience || '';

    console.log(`[Resume Service] Extracted ${final.skills.length} skills and ${final.projects.length} projects.`);
    return final;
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
