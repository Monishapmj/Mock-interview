import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle, BarChart2, BookOpen } from 'lucide-react';

const Feedback = () => {
    const { id } = useParams();
    const [interview, setInterview] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInterview = async () => {
            try {
                const token = JSON.parse(localStorage.getItem('userInfo')).token;
                const config = { headers: { Authorization: `Bearer ${token}` } };
                const { data } = await axios.get(`http://localhost:5000/api/interview/${id}`, config);
                setInterview(data);
                setLoading(false);
            } catch (error) {
                console.error(error);
                setLoading(false);
            }
        };
        fetchInterview();
    }, [id]);

    if (loading) return <div className="p-8">Loading feedback...</div>;
    if (!interview) return <div className="p-8">Interview not found</div>;

    return (
        <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
            <div className="max-w-4xl mx-auto py-8">
                <div className={`rounded-2xl p-8 mb-8 text-white relative overflow-hidden ${interview.overallScore >= 7 ? 'bg-gradient-to-br from-green-900/50 to-green-600/50 border border-green-500/30' : 'bg-gradient-to-br from-yellow-900/50 to-yellow-600/50 border border-yellow-500/30'}`}>
                    <div className="relative z-10 flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold mb-2">Interview Feedback</h1>
                            <p className="text-white/80 text-lg">{interview.jobRole} - {interview.techStack}</p>
                        </div>
                        <div className="text-center bg-black/20 p-4 rounded-2xl backdrop-blur-md border border-white/10">
                            <p className="text-xs font-bold uppercase tracking-wider mb-1 opacity-70">Overall Score</p>
                            <p className="text-4xl font-bold">{interview.overallScore.toFixed(1)}<span className="text-xl opacity-60">/10</span></p>
                        </div>
                    </div>
                    <div className="relative z-10 mt-6 pt-6 border-t border-white/10">
                        <p className="font-medium text-lg leading-relaxed">{interview.feedback}</p>
                    </div>
                </div>

                <div className="space-y-6">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        <BookOpen className="text-neon-blue" />
                        Detailed Analysis
                    </h2>

                    {interview.questions.map((q, index) => (
                        <div key={index} className="glass-card rounded-2xl overflow-hidden">
                            <div className="bg-white/5 px-6 py-4 border-b border-white/10">
                                <h3 className="text-lg font-bold text-white">Question {index + 1}</h3>
                            </div>
                            <div className="p-6">
                                <p className="text-white font-medium text-lg mb-6 leading-relaxed">"{q.question}"</p>

                                <div className="mb-6">
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Your Answer</h4>
                                    <div className="bg-white/5 p-4 rounded-xl text-gray-300 border border-white/5">
                                        {q.userAnswer}
                                    </div>
                                </div>

                                <div className="flex flex-col md:flex-row gap-4 bg-neon-blue/10 p-5 rounded-xl border border-neon-blue/20">
                                    <div className="flex-1">
                                        <h4 className="text-xs font-bold text-neon-blue uppercase tracking-wider mb-2">AI Feedback</h4>
                                        <p className="text-blue-100 leading-relaxed">{q.aiFeedback}</p>
                                    </div>
                                    <div className="flex-shrink-0 flex flex-col items-center justify-center bg-black/20 p-4 rounded-xl border border-white/10 min-w-[100px]">
                                        <span className="text-3xl font-bold text-neon-blue">{q.rating}</span>
                                        <span className="text-xs text-gray-400">/ 10</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-12 flex justify-center">
                    <Link to="/dashboard" className="bg-white/10 hover:bg-white/20 text-white px-8 py-4 rounded-xl font-medium transition-all duration-300 border border-white/10 hover:border-white/20">
                        Back to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Feedback;
