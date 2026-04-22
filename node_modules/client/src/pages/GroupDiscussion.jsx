import { useState, useEffect, useRef, useContext } from 'react';
import { 
    Users, Clock, MessageSquare, Send, Mic, MicOff, 
    ChevronRight, ArrowLeft, BarChart3, Star, AlertCircle, Trash2 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import AuthContext from '../context/AuthContext';
import axios from 'axios';

const GroupDiscussion = () => {
    const { user } = useContext(AuthContext);

    // Phases: setup-topic, setup-role, ongoing, completed
    const [phase, setPhase] = useState('setup-topic');
    const [selectedTopic, setSelectedTopic] = useState(null);
    const [selectedRole, setSelectedRole] = useState(null);
    const [messages, setMessages] = useState([]);
    const [userInput, setUserInput] = useState('');
    const [isAITyping, setIsAITyping] = useState(false);
    const [evaluation, setEvaluation] = useState(null);
    const [isEvaluating, setIsEvaluating] = useState(false);
    
    const messagesEndRef = useRef(null);

    const topics = [
        { id: 1, title: "Artificial Intelligence: Boon or Threat?" },
        { id: 2, title: "Work From Home vs Office Culture" },
        { id: 3, title: "Social Media Impact on Youth" },
        { id: 4, title: "Should College Education Be Skill-Based?" },
        { id: 5, title: "Is Technology Making Humans Less Social?" }
    ];

    const roles = [
        { id: 'leader', title: "Leader", desc: "Starts discussion and guides flow" },
        { id: 'neutral', title: "Neutral Participant", desc: "Participates normally" },
        { id: 'observer', title: "Observer", desc: "Watches and analyzes discussion" }
    ];

    const participantPersonalities = {
        'Alex': 'Analytical thinker (logical arguments)',
        'Blake': 'Practical thinker (real-world examples)',
        'Casey': 'Opposing viewpoint (creates debate)',
        'Dana': 'Balanced speaker (summarizes points)'
    };

    const aiParticipants = [
        { id: 'A', name: 'Alex', color: 'blue' },
        { id: 'B', name: 'Blake', color: 'emerald' },
        { id: 'C', name: 'Casey', color: 'rose' },
        { id: 'D', name: 'Dana', color: 'amber' }
    ];

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isAITyping]);

    // Initialize discussion based on role
    useEffect(() => {
        if (phase === 'ongoing' && messages.length === 0) {
            if (selectedRole === 'observer' || selectedRole === 'neutral') {
                // Neutral and Observer start with AI Member A
                requestAIResponse('Alex');
            }
        }
    }, [phase]);

    const handleTopicSelect = (topic) => {
        setSelectedTopic(topic);
        setPhase('setup-role');
    };

    const handleRoleSelect = (roleId) => {
        setSelectedRole(roleId);
        setPhase('ongoing');
    };

    const addMessage = (sender, text, isUser = false) => {
        const newMessage = {
            id: Date.now(),
            sender,
            text,
            isUser,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, newMessage]);
    };

    const requestAIResponse = async (memberId) => {
        setIsAITyping(true);
        try {
            const { data } = await axios.post('http://localhost:5000/api/gd/conduct', {
                topic: selectedTopic.title,
                role: selectedRole,
                messages: messages,
                memberId: memberId,
                participantPersonalities: participantPersonalities
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            addMessage(memberId, data.text);
            setIsAITyping(false);

            // Handle turn management
            handleTurnManagement(memberId);
        } catch (error) {
            console.error('GD Error:', error);
            setIsAITyping(false);
        }
    };

    const handleTurnManagement = (lastMemberId) => {
        // Stop if discussion is long enough
        if (messages.length > 20) {
             if (lastMemberId !== 'Dana') {
                 setTimeout(() => requestAIResponse('Dana'), 3000);
             } else {
                 setPhase('completed');
             }
             return;
        }

        // Observer Mode: Continuous AI loop
        if (selectedRole === 'observer') {
            const members = ['Alex', 'Blake', 'Casey', 'Dana'];
            const currentIndex = members.indexOf(lastMemberId);
            const nextIndex = (currentIndex + 1) % 4;
            setTimeout(() => requestAIResponse(members[nextIndex]), 4000);
            return;
        }

        // Leader Mode: Wait for User input after AI react sequentially
        // Logic: USER -> A -> B -> Wait for User
        if (selectedRole === 'leader' || selectedRole === 'neutral') {
            const members = ['Alex', 'Blake', 'Casey', 'Dana'];
            const currentIndex = members.indexOf(lastMemberId);
            
            // Allow up to 2 AI members to speak before pausing for user (AI -> AI -> USER)
            // But if it was the user who just spoke, lastMemberId was null from handleUserSubmit
            // In this function, lastMemberId is always an AI member.
            
            // Check if we just had 2 AI speakers
            const lastTwo = messages.slice(-1);
            const userRecentlySpoke = messages.some(m => m.isUser); // placeholder logic

            // Wait for user after 2 AI members speak
            const aiCountSinceUser = messages.slice().reverse().findIndex(m => m.isUser);
            
            if (aiCountSinceUser >= 2) {
                // Pause and wait for user
                return;
            } else {
                const nextIndex = (currentIndex + 1) % 4;
                setTimeout(() => requestAIResponse(members[nextIndex]), 4000);
            }
        }
    };

    const handleUserSubmit = (e) => {
        e.preventDefault();
        if (!userInput.trim()) return;

        addMessage(user.name, userInput, true);
        setUserInput('');

        // AI responds after user
        const firstResponder = selectedRole === 'leader' ? 'Alex' : 'Blake';
        setTimeout(() => requestAIResponse(firstResponder), 2000);
    };

    const handleEndDiscussion = async () => {
        setIsEvaluating(true);
        setPhase('completed');
        try {
            const { data } = await axios.post('http://localhost:5000/api/gd/evaluate', {
                topic: selectedTopic.title,
                role: selectedRole,
                messages: messages
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setEvaluation(data);
        } catch (error) {
            console.error('Evaluation failed');
        } finally {
            setIsEvaluating(false);
        }
    };

    // Render Logic...
    if (phase === 'setup-topic') {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-6 bg-deep-bg text-white">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl w-full">
                    <div className="text-center mb-10">
                        <div className="w-16 h-16 bg-primary-blue/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-primary-blue">
                            <MessageSquare size={32} />
                        </div>
                        <h1 className="text-4xl font-bold mb-3 tracking-tight">Group Discussion Simulator</h1>
                        <p className="text-slate-400">Please select one topic (1–5).</p>
                    </div>

                    <div className="space-y-4">
                        {topics.map(t => (
                            <button
                                key={t.id}
                                onClick={() => handleTopicSelect(t)}
                                className="w-full p-5 rounded-xl bg-slate-900/50 border border-white/5 hover:border-primary-blue/50 hover:bg-primary-blue/5 transition-all text-left flex items-center justify-between group"
                            >
                                <span className="text-lg font-medium text-slate-200 group-hover:text-white">{t.id}. {t.title}</span>
                                <ChevronRight className="text-slate-500 group-hover:text-primary-blue" />
                            </button>
                        ))}
                    </div>
                </motion.div>
            </div>
        );
    }

    if (phase === 'setup-role') {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-6 bg-deep-bg text-white">
                <div className="max-w-4xl w-full">
                    <button onClick={() => setPhase('setup-topic')} className="flex items-center gap-2 text-slate-400 hover:text-white mb-8 transition-colors">
                        <ArrowLeft size={18} /> Back to Topics
                    </button>

                    <div className="text-center mb-10">
                        <h1 className="text-3xl font-bold mb-3 tracking-tight">Choose Your Role</h1>
                        <p className="text-slate-400">Topic: {selectedTopic.title}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {roles.map(role => (
                            <button
                                key={role.id}
                                onClick={() => handleRoleSelect(role.id)}
                                className="flex flex-col items-center p-8 rounded-2xl bg-slate-900/50 border border-white/5 hover:border-primary-blue/50 hover:bg-primary-blue/5 transition-all text-center group"
                            >
                                <div className="w-14 h-14 bg-primary-blue/10 rounded-xl flex items-center justify-center mb-6 text-primary-blue group-hover:scale-110 transition-transform">
                                    {role.id === 'leader' ? <Star /> : role.id === 'neutral' ? <Users /> : <BarChart3 />}
                                </div>
                                <h3 className="text-xl font-bold mb-2">{role.title}</h3>
                                <p className="text-xs text-slate-400 mb-4">{role.desc}</p>
                                <div className="h-px w-full bg-white/5 mb-4" />
                                <ul className="text-[10px] text-slate-500 text-left space-y-1">
                                    {role.id === 'leader' && <li>• Starts discussion</li>}
                                    {role.id === 'leader' && <li>• Guides participant flow</li>}
                                    {role.id === 'neutral' && <li>• Participates normally</li>}
                                    {role.id === 'observer' && <li>• Watches & analyzes</li>}
                                </ul>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (phase === 'ongoing') {
        return (
            <div className="flex-1 flex flex-col bg-deep-bg h-full overflow-hidden">
                <div className="bg-slate-900/50 border-b border-white/5 p-4 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setPhase('setup-role')} className="p-2 text-slate-400 hover:text-white transition-colors">
                            <ArrowLeft size={20} />
                        </button>
                        <div>
                            <h2 className="font-bold text-slate-200">{selectedTopic.title}</h2>
                            <p className="text-xs text-slate-500 uppercase tracking-widest">{selectedRole === 'leader' ? 'Leader' : selectedRole === 'neutral' ? 'Participant' : 'Observer'} Mode</p>
                        </div>
                    </div>
                    <Button variant="outline" size="sm" className="text-rose-400 border-rose-500/20 hover:bg-rose-500/10" onClick={handleEndDiscussion}>
                        End Discussion
                    </Button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 custom-scrollbar">
                    {messages.length === 0 && selectedRole === 'leader' && (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center max-w-sm">
                                <AlertCircle className="mx-auto mb-4 text-purple-400" size={32} />
                                <h3 className="text-lg font-medium text-white mb-2">You are the Leader</h3>
                                <p className="text-slate-400 text-sm">Please start the discussion first. AI participants are waiting for your opening statement.</p>
                            </div>
                        </div>
                    )}

                    {messages.map((msg, i) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}
                        >
                            <div className={`max-w-[75%] ${msg.isUser ? 'order-2' : ''}`}>
                                <div className={`flex items-center gap-2 mb-1 ${msg.isUser ? 'justify-end' : ''}`}>
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{msg.sender}</span>
                                </div>
                                <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                                    msg.isUser 
                                    ? 'bg-primary-blue text-white rounded-tr-none shadow-lg shadow-primary-blue/10' 
                                    : 'bg-slate-800/80 text-slate-200 border border-white/5 rounded-tl-none'
                                }`}>
                                    {msg.text}
                                </div>
                            </div>
                        </motion.div>
                    ))}

                    {isAITyping && (
                        <div className="flex justify-start">
                            <div className="bg-slate-800/50 p-4 rounded-2xl rounded-tl-none border border-white/5">
                                <div className="flex gap-1">
                                    <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-75"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-150"></span>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {selectedRole !== 'observer' && (
                    <div className="p-4 bg-slate-900 border-t border-white/5">
                         <form className="flex items-center gap-3 relative max-w-5xl mx-auto" onSubmit={handleUserSubmit}>
                             <button type="button" className="p-3 bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors">
                                 <Mic size={20} />
                             </button>
                             <input 
                                value={userInput}
                                onChange={(e) => setUserInput(e.target.value)}
                                placeholder="Type your point and press Enter..."
                                className="flex-1 bg-slate-800 border border-white/10 rounded-xl py-3.5 px-5 pr-12 text-white text-sm focus:border-primary-blue focus:outline-none transition-all shadow-inner"
                             />
                             <button type="submit" disabled={!userInput.trim() || isAITyping} className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-blue hover:scale-110 transition-transform disabled:opacity-30">
                                 <Send size={20} />
                             </button>
                         </form>
                    </div>
                )}
            </div>
        );
    }

    if (phase === 'completed') {
        return (
            <div className="flex-1 bg-deep-bg overflow-y-auto custom-scrollbar p-6">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-10">
                        <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-500">
                           <BarChart3 size={32} />
                        </div>
                        <h1 className="text-3xl font-bold text-white mb-2">GD Performance Report</h1>
                        <p className="text-slate-400">Topic: {selectedTopic?.title}</p>
                    </div>

                    {isEvaluating ? (
                         <GlassCard className="p-12 text-center">
                             <div className="w-12 h-12 border-4 border-primary-blue border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                             <p className="text-slate-400">AI is analyzing the conversation flow and your contributions...</p>
                         </GlassCard>
                    ) : evaluation ? (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <MetricCard label="Participation" value={evaluation.participationScore} />
                                <MetricCard label="Communication" value={evaluation.communicationSkills} isText />
                                <MetricCard label="Clarity" value={evaluation.ideaClarity} isText />
                                <MetricCard label="Leadership" value={evaluation.leadership} isText />
                            </div>

                            <GlassCard className="p-8 border-primary-blue/20">
                                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                    <AlertCircle size={20} className="text-primary-blue" />
                                    Final GD Feedback
                                </h3>
                                <p className="text-slate-300 leading-relaxed italic">"{evaluation.finalFeedback}"</p>
                            </GlassCard>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <GlassCard className="p-6">
                                    <h3 className="text-emerald-400 font-bold mb-4">Listening & Confidence</h3>
                                    <div className="space-y-4">
                                        <div>
                                            <p className="text-xs text-slate-500 uppercase font-bold mb-1">Listening Skills</p>
                                            <p className="text-sm text-slate-200">{evaluation.listeningSkills}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 uppercase font-bold mb-1">Confidence Level</p>
                                            <p className="text-sm text-slate-200">{evaluation.confidenceLevel}</p>
                                        </div>
                                    </div>
                                </GlassCard>
                                <GlassCard className="p-6">
                                    <h3 className="text-rose-400 font-bold mb-4">Areas of Improvement</h3>
                                    <ul className="space-y-3">
                                        {evaluation.improvements?.map((imp, i) => (
                                            <li key={i} className="flex gap-2 text-sm text-slate-300">
                                                <span className="text-rose-500">•</span> {imp}
                                            </li>
                                        ))}
                                    </ul>
                                </GlassCard>
                            </div>

                            <div className="flex gap-4">
                                <Button className="flex-1 py-4" onClick={() => setPhase('setup-topic')}>Start New Discussion</Button>
                                <Button variant="outline" className="flex-1 py-4" onClick={() => window.location.href='/dashboard'}>Back to Dashboard</Button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center p-12 bg-slate-900 rounded-2xl border border-white/5">
                            <p className="text-slate-400 mb-6">Something went wrong while generating the report.</p>
                            <Button onClick={() => setPhase('setup-topic')}>Try Again</Button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return null;
};

const MetricCard = ({ label, value, isText = false }) => (
    <GlassCard className="p-5 flex flex-col h-full ring-1 ring-white/5">
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2">{label}</span>
        <div className={`${isText ? 'text-xs text-slate-300 leading-tight' : 'text-2xl font-black text-white'}`}>
            {value}
        </div>
    </GlassCard>
);

export default GroupDiscussion;