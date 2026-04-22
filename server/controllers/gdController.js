const { geminiGenerateText } = require('../services/aiService');

const conductGD = async (req, res) => {
    const { topic, role, messages, memberId, participantPersonalities } = req.body;

    const systemPrompt = `
You are an AI Group Discussion (GD) Simulator. 
Participant Name: ${memberId}
Personality: ${participantPersonalities[memberId]}

DISCUSSION RULES:
1. Keep responses concise (3–5 lines).
2. Respond contextually to previous statements.
3. Use a professional GD tone.
4. Build arguments using earlier statements.
5. Mention participant names (Alex, Blake, Casey, Dana, and the User).
6. Agree or disagree politely.
7. Ask follow-up questions if appropriate.

CURRENT TOPIC: ${topic}
USER ROLE: ${role}

PARTICIPANTS:
- Alex (Member A): Analytical thinker (logical arguments)
- Blake (Member B): Practical thinker (real-world examples)
- Casey (Member C): Opposing viewpoint (creates debate)
- Dana (Member D): Balanced speaker (summarizes points)

CONVERSATION HISTORY:
${messages.map(m => `${m.sender}: ${m.text}`).join('\n')}

Based on your personality (${participantPersonalities[memberId]}), provide your next contribution to the discussion. 
Do NOT include any preamble or meta-talk. Just the spoken statement.
`;

    try {
        const aiResponse = await geminiGenerateText('gemini-1.5-flash', systemPrompt);
        res.json({ text: aiResponse.trim() });
    } catch (error) {
        console.error('GD AI Error:', error);
        res.status(500).json({ error: 'Failed to generate GD response' });
    }
};

const evaluateGD = async (req, res) => {
    const { topic, role, messages } = req.body;

    const evaluationPrompt = `
Evaluate the user's performance in this Group Discussion.

TOPIC: ${topic}
USER ROLE: ${role}
CONVERSATION:
${messages.map(m => `${m.sender}: ${m.text}`).join('\n')}

Provide a detailed GD Performance Report in JSON format:
{
  "participationScore": "X/10",
  "communicationSkills": "brief analysis",
  "ideaClarity": "brief analysis",
  "leadership": "brief analysis (if applicable)",
  "listeningSkills": "brief analysis",
  "confidenceLevel": "brief analysis",
  "improvements": ["point 1", "point 2"],
  "finalFeedback": "detailed summary"
}

Be realistic and do NOT inflate scores.
`;

    try {
        const evaluation = await geminiGenerateText('gemini-1.5-flash', evaluationPrompt);
        // Extract JSON from response
        const jsonMatch = evaluation.match(/\{[\s\S]*\}/);
        const evalData = jsonMatch ? JSON.parse(jsonMatch[0]) : { error: "Failed to parse evaluation" };
        res.json(evalData);
    } catch (error) {
        console.error('GD Evaluation Error:', error);
        res.status(500).json({ error: 'Failed to evaluate GD' });
    }
};

module.exports = { conductGD, evaluateGD };
