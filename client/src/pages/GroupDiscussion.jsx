import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Users, Clock, TrendingUp, MessageSquare, BarChart3 } from 'lucide-react';

const GroupDiscussion = () => {
  const [gdState, setGdState] = useState('setup'); // setup, ongoing, completed
  const [topic, setTopic] = useState(null);
  const [category, setCategory] = useState('');
  const [messages, setMessages] = useState([]);
  const [userInput, setUserInput] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(600); // 10 minutes
  const [isRecording, setIsRecording] = useState(false);
  const [aiParticipants, setAiParticipants] = useState([]);
  const [userParticipationCount, setUserParticipationCount] = useState(0);
  const [evaluation, setEvaluation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const categories = [
    'Technology',
    'Social Issues',
    'Business & Economy',
    'Education',
    'Ethics'
  ];

  const participantProfiles = [
    { name: 'Alex', stance: 'supporting', avatar: '👤', color: 'bg-blue-100 text-blue-700' },
    { name: 'Jordan', stance: 'opposing', avatar: '👥', color: 'bg-red-100 text-red-700' },
    { name: 'Sam', stance: 'neutral', avatar: '👨', color: 'bg-green-100 text-green-700' },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (gdState === 'ongoing' && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            endDiscussion();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gdState, timeRemaining]);

  const generateTopic = async () => {
    if (!category) {
      alert('Please select a category first');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: `Generate a single, current, and relevant group discussion topic for the category: ${category}. 
            
The topic should be:
- Debatable with multiple viewpoints
- Current and relevant to 2025-2026
- Suitable for a 10-minute discussion
- Clear and concise

Respond with ONLY a JSON object in this exact format (no markdown, no backticks):
{
  "topic": "the topic statement",
  "type": "opinion-based/analytical/case-based",
  "brief": "one sentence context"
}`
          }]
        })
      });

      const data = await response.json();
      const content = data.content.find(item => item.type === 'text')?.text || '';
      const cleaned = content.replace(/```json|```/g, '').trim();
      const topicData = JSON.parse(cleaned);
      
      setTopic(topicData);
      setAiParticipants(participantProfiles);
      setGdState('ongoing');
      
      // AI participants start the discussion
      setTimeout(() => addAiResponse(0), 2000);
    } catch (error) {
      console.error('Error generating topic:', error);
      alert('Failed to generate topic. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const addAiResponse = async (participantIndex) => {
    if (gdState !== 'ongoing') return;

    const participant = aiParticipants[participantIndex];
    const conversationHistory = messages.map(msg => ({
      role: msg.isUser ? 'user' : 'assistant',
      content: msg.text
    }));

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: `You are ${participant.name}, an AI participant in a group discussion with a ${participant.stance} stance.

Topic: ${topic.topic}
Context: ${topic.brief}
Your stance: ${participant.stance}

Previous discussion:
${conversationHistory.map(msg => msg.content).join('\n')}

Provide a brief, natural response (2-3 sentences) that:
- Reflects your ${participant.stance} stance
- Adds a new point or responds to previous points
- Is conversational and professional
- May politely challenge or support others' views

Respond with ONLY your statement, no preamble or JSON.`
          }]
        })
      });

      const data = await response.json();
      const aiText = data.content.find(item => item.type === 'text')?.text || '';

      setMessages(prev => [...prev, {
        id: Date.now(),
        text: aiText,
        participant: participant.name,
        isUser: false,
        timestamp: new Date(),
        avatar: participant.avatar,
        color: participant.color
      }]);

      // Randomly trigger next AI response or wait for user
      if (Math.random() > 0.4 && messages.length < 20) {
        const nextParticipant = (participantIndex + 1) % aiParticipants.length;
        setTimeout(() => addAiResponse(nextParticipant), 3000 + Math.random() * 4000);
      }
    } catch (error) {
      console.error('Error generating AI response:', error);
    }
  };

  const handleUserSubmit = async () => {
    if (!userInput.trim() || gdState !== 'ongoing') return;

    const userMessage = {
      id: Date.now(),
      text: userInput,
      participant: 'You',
      isUser: true,
      timestamp: new Date(),
      avatar: '🧑',
      color: 'bg-purple-100 text-purple-700'
    };

    setMessages(prev => [...prev, userMessage]);
    setUserInput('');
    setUserParticipationCount(prev => prev + 1);

    // Evaluate user's contribution
    await evaluateUserContribution(userInput);

    // AI responds after user
    const randomParticipant = Math.floor(Math.random() * aiParticipants.length);
    setTimeout(() => addAiResponse(randomParticipant), 2000 + Math.random() * 3000);
  };

  const evaluateUserContribution = async (contribution) => {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: `Evaluate this contribution to a group discussion.

Topic: ${topic.topic}
User's contribution: "${contribution}"

Rate the following (0-5 scale):
- content_relevance: Points related to topic
- logical_flow: Clear reasoning
- communication: Fluency and clarity
- confidence: Assertiveness without aggression

Respond ONLY with JSON (no markdown):
{
  "content_relevance": score,
  "logical_flow": score,
  "communication": score,
  "confidence": score,
  "brief_note": "one sentence feedback"
}`
          }]
        })
      });

      const data = await response.json();
      const evalText = data.content.find(item => item.type === 'text')?.text || '';
      const cleaned = evalText.replace(/```json|```/g, '').trim();
      const evalData = JSON.parse(cleaned);

      setEvaluation(prev => {
        if (!prev) {
          return {
            contributions: [evalData],
            total_points: 1
          };
        }
        return {
          contributions: [...prev.contributions, evalData],
          total_points: prev.total_points + 1
        };
      });
    } catch (error) {
      console.error('Error evaluating contribution:', error);
    }
  };

  const endDiscussion = async () => {
    setGdState('completed');
    
    if (userParticipationCount === 0) {
      setEvaluation({
        final_score: 0,
        interpretation: 'No participation observed',
        feedback: 'No participation observed. You must actively contribute to group discussions.',
        strengths: [],
        improvements: ['Participate in the discussion', 'Share your viewpoints', 'Engage with others\' opinions']
      });
      return;
    }

    setIsLoading(true);
    try {
      const userMessages = messages.filter(msg => msg.isUser).map(msg => msg.text);
      
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: `Generate final GD evaluation report.

Topic: ${topic.topic}
Number of user contributions: ${userParticipationCount}
User's points: ${userMessages.join(' | ')}

Evaluation scores so far:
${JSON.stringify(evaluation)}

Provide comprehensive feedback with:
- Overall score (0-5)
- Interpretation
- Honest feedback
- Strengths (array)
- Areas for improvement (array)

Respond ONLY with JSON (no markdown):
{
  "final_score": number,
  "interpretation": "string",
  "feedback": "detailed honest feedback",
  "strengths": ["strength1", "strength2"],
  "improvements": ["area1", "area2"]
}`
          }]
        })
      });

      const data = await response.json();
      const reportText = data.content.find(item => item.type === 'text')?.text || '';
      const cleaned = reportText.replace(/```json|```/g, '').trim();
      const finalEval = JSON.parse(cleaned);

      setEvaluation(prev => ({ ...prev, ...finalEval }));
    } catch (error) {
      console.error('Error generating final report:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const resetGD = () => {
    setGdState('setup');
    setTopic(null);
    setMessages([]);
    setUserInput('');
    setTimeRemaining(600);
    setUserParticipationCount(0);
    setEvaluation(null);
  };

  // Setup Screen
  if (gdState === 'setup') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <Users className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
              <h1 className="text-4xl font-bold text-gray-800 mb-2">Group Discussion</h1>
              <p className="text-gray-600">Practice with AI participants in a realistic GD environment</p>
            </div>

            <div className="mb-8">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Select Discussion Category
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      category === cat
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-gray-200 hover:border-indigo-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={generateTopic}
              disabled={!category || isLoading}
              className="w-full bg-indigo-600 text-white py-4 rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Generating Topic...' : 'Start Group Discussion'}
            </button>

            <div className="mt-8 bg-blue-50 rounded-lg p-6">
              <h3 className="font-semibold text-gray-800 mb-3">How it works:</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>• AI generates a relevant, current topic in your chosen category</li>
                <li>• 2-3 AI participants with different viewpoints join the discussion</li>
                <li>• You have 10 minutes to present your views and engage</li>
                <li>• Evaluation based on relevance, logic, communication, and teamwork</li>
                <li>• Get honest, detailed feedback on your performance</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Ongoing Discussion Screen
  if (gdState === 'ongoing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <MessageSquare className="w-6 h-6 text-indigo-600" />
                <div>
                  <h2 className="text-xl font-bold text-gray-800">{topic.topic}</h2>
                  <p className="text-sm text-gray-600">{topic.brief}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-lg">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <span className="font-mono font-semibold text-blue-700">
                    {formatTime(timeRemaining)}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-green-50 px-4 py-2 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  <span className="font-semibold text-green-700">
                    {userParticipationCount} contributions
                  </span>
                </div>
              </div>
            </div>

            {/* Participants */}
            <div className="flex gap-2">
              {aiParticipants.map(p => (
                <div key={p.name} className={`px-3 py-1 rounded-full text-sm ${p.color}`}>
                  {p.avatar} {p.name}
                </div>
              ))}
              <div className="px-3 py-1 rounded-full text-sm bg-purple-100 text-purple-700">
                🧑 You
              </div>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-4 h-96 overflow-y-auto">
            {messages.map(msg => (
              <div key={msg.id} className={`mb-4 ${msg.isUser ? 'text-right' : 'text-left'}`}>
                <div className={`inline-block max-w-2xl ${msg.isUser ? 'ml-auto' : 'mr-auto'}`}>
                  <div className={`px-3 py-1 rounded-full text-sm inline-block mb-1 ${msg.color}`}>
                    {msg.avatar} {msg.participant}
                  </div>
                  <div className={`p-4 rounded-2xl ${
                    msg.isUser 
                      ? 'bg-indigo-600 text-white rounded-tr-none' 
                      : 'bg-gray-100 text-gray-800 rounded-tl-none'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="bg-white rounded-2xl shadow-xl p-4">
            <div className="flex gap-3">
              <button
                onClick={() => setIsRecording(!isRecording)}
                className={`p-3 rounded-lg transition-colors ${
                  isRecording 
                    ? 'bg-red-500 text-white' 
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleUserSubmit()}
                placeholder="Share your thoughts on the topic..."
                className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-indigo-600 focus:outline-none"
              />
              <button
                onClick={handleUserSubmit}
                disabled={!userInput.trim()}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>

          <button
            onClick={endDiscussion}
            className="w-full mt-4 bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 transition-colors"
          >
            End Discussion & Get Feedback
          </button>
        </div>
      </div>
    );
  }

  // Completed Screen with Results
  if (gdState === 'completed') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <BarChart3 className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
              <h1 className="text-4xl font-bold text-gray-800 mb-2">Discussion Complete</h1>
              <p className="text-gray-600">Topic: {topic.topic}</p>
            </div>

            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Analyzing your performance...</p>
              </div>
            ) : evaluation ? (
              <div className="space-y-6">
                {/* Score */}
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-8 text-white text-center">
                  <div className="text-6xl font-bold mb-2">{evaluation.final_score}/5</div>
                  <div className="text-xl">{evaluation.interpretation}</div>
                </div>

                {/* Feedback */}
                <div className="bg-blue-50 rounded-xl p-6">
                  <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Detailed Feedback
                  </h3>
                  <p className="text-gray-700 leading-relaxed">{evaluation.feedback}</p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-green-700">{userParticipationCount}</div>
                    <div className="text-sm text-green-600">Total Contributions</div>
                  </div>
                  <div className="bg-purple-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-purple-700">
                      {formatTime(600 - timeRemaining)}
                    </div>
                    <div className="text-sm text-purple-600">Time Utilized</div>
                  </div>
                </div>

                {/* Strengths */}
                {evaluation.strengths && evaluation.strengths.length > 0 && (
                  <div className="bg-green-50 rounded-xl p-6">
                    <h3 className="font-semibold text-gray-800 mb-3">✅ Strengths</h3>
                    <ul className="space-y-2">
                      {evaluation.strengths.map((strength, idx) => (
                        <li key={idx} className="text-gray-700">• {strength}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Improvements */}
                {evaluation.improvements && evaluation.improvements.length > 0 && (
                  <div className="bg-orange-50 rounded-xl p-6">
                    <h3 className="font-semibold text-gray-800 mb-3">🎯 Areas for Improvement</h3>
                    <ul className="space-y-2">
                      {evaluation.improvements.map((improvement, idx) => (
                        <li key={idx} className="text-gray-700">• {improvement}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  onClick={resetGD}
                  className="w-full bg-indigo-600 text-white py-4 rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
                >
                  Start New Discussion
                </button>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-600">
                Unable to generate evaluation. Please try again.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default GroupDiscussion;