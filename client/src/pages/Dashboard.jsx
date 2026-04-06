import React, { useState, useEffect } from 'react';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import DashboardStats from '../components/dashboard/DashboardStats';
import SkillBubbleSystem from '../components/dashboard/SkillBubbleSystem';
import { Play, Calendar, Zap, ArrowRight, Mic as Microphone, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats } from '../services/api';

const InterviewItem = ({ role, date, score, color }) => (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-card-bg border border-glass-border hover:border-text-secondary/30 transition-all cursor-pointer group shadow-sm">
        <div className={`w-12 h-12 rounded-full ${color} bg-opacity-20 flex items-center justify-center text-text-primary font-bold`}>
            {score}
        </div>
        <div className="flex-1">
            <h4 className="font-semibold text-text-primary group-hover:text-primary-blue transition-colors">{role}</h4>
            <div className="flex items-center text-xs text-text-secondary gap-2 mt-0.5">
                <Calendar size={12} /> <span>{new Date(date).toLocaleDateString()}</span>
            </div>
        </div>
        <ArrowRight className="text-text-secondary group-hover:text-primary-blue transition-colors" size={18} />
    </div>
);

const Dashboard = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        stats: { totalInterviews: 0, avgScore: 0, readinessScore: 0, hoursPracticed: 0 },
        skillStats: [],
        activityChart: [],
        recentInterviews: []
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await getDashboardStats();
                setData(res.data);
            } catch (error) {
                console.error("Failed to fetch dashboard stats", error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const hasData = data.stats.totalInterviews > 0;

    if (loading) return <div className="p-8 text-center text-text-secondary">Loading analytics...</div>;

    return (
        <div className="h-full flex flex-col pb-2 overflow-hidden">
            {/* Header */}
            <header className="flex-none flex items-center justify-between mb-4">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
                    <p className="text-text-secondary text-sm">
                        {hasData ? "Welcome back! Here's your overview." : "Start your journey to interview mastery."}
                    </p>
                </div>
                <Button variant="primary" size="sm" onClick={() => navigate('/interview/new')}>
                    <Play size={16} /> New Interview
                </Button>
            </header>

            {/* Main Content Grid - Fills remaining height */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">

                {/* Left Column: Stats & Recent Activity */}
                <div className="lg:col-span-4 flex flex-col gap-4 h-full min-h-0">
                    {/* Stats - Takes slightly more than half */}
                    <div className="h-[55%] min-h-0">
                        <DashboardStats stats={data.stats} />
                    </div>

                    {/* Recent Activity - Takes remaining space */}
                    <GlassCard className="flex-1 flex flex-col min-h-0 p-4 overflow-hidden">
                        <div className="flex items-center justify-between mb-3 shrink-0">
                            <h3 className="text-md font-semibold text-text-primary">Recent Activity</h3>
                            <Button variant="ghost" size="sm" onClick={() => navigate('/history')}>
                                View All
                            </Button>
                        </div>

                        <div className="flex-1 overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                            {data.recentInterviews.length > 0 ? (
                                data.recentInterviews.slice(0, 10).map((interview) => (
                                    <InterviewItem
                                        key={interview._id}
                                        role={interview.jobRole}
                                        date={interview.createdAt}
                                        score={interview.overallScore}
                                        color={interview.overallScore >= 7 ? 'text-emerald-400' : 'text-yellow-400'}
                                    />
                                ))
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-center opacity-70">
                                    <p className="text-sm text-text-secondary mb-2">No interviews yet</p>
                                    <Button variant="outline" size="sm" onClick={() => navigate('/interview/new')}>
                                        Start Now
                                    </Button>
                                </div>
                            )}
                        </div>
                    </GlassCard>
                </div>

                {/* Right Column: Skill Ecosystem - Full Height */}
                <div className="lg:col-span-8 h-full min-h-0">
                    <GlassCard className="h-full flex flex-col p-0 overflow-hidden">
                        <div className="p-4 z-10 flex justify-between items-start shrink-0 absolute top-0 left-0 w-full pointer-events-none">
                            <div className="pointer-events-auto">
                                <h2 className="text-lg font-bold text-text-primary mb-0.5">Skill Ecosystem</h2>
                                <p className="text-xs text-text-secondary">Interactive visualization.</p>
                            </div>
                            {!hasData && null}
                        </div>
                        <div className="flex-1 relative w-full h-full">
                            <SkillBubbleSystem skills={data.skillStats} />
                        </div>
                    </GlassCard>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
