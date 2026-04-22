import React from 'react';
import PerformanceRing from './PerformanceRing';
import GlassCard from '../ui/GlassCard';
import { TrendingUp, Award, Zap } from 'lucide-react';

const StatRow = ({ icon: Icon, label, value, trend, color }) => (
    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-subtle-bg/50 transition-colors">
        <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${color} bg-opacity-10 text-text-primary`}>
                <Icon size={18} />
            </div>
            <span className="text-sm text-text-secondary font-medium">{label}</span>
        </div>
        <div className="text-right">
            <span className="block text-lg font-bold text-text-primary">{value}</span>
            {trend && <span className="text-xs text-emerald-500">{trend}</span>}
        </div>
    </div>
);

const DashboardStats = ({ stats }) => {
    // Determine overall percentage (using readiness or avg score normalized)
    const overallPercentage = stats.readinessScore || Math.round((stats.avgScore / 10) * 100) || 0;

    return (
        <GlassCard className="h-full flex flex-col p-5 lg:p-6 overflow-hidden">
            <h2 className="text-xl font-bold text-text-primary mb-2 shrink-0">Performance</h2>

            <div className="flex-1 flex flex-col items-center justify-center min-h-0 relative">
                <div className="scale-90 lg:scale-100 origin-center">
                    <PerformanceRing
                        percentage={overallPercentage}
                        totalInterviews={stats.totalInterviews}
                    />
                </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-glass-border pt-4 shrink-0">
                <StatRow
                    icon={Award}
                    label="Current Level"
                    value={overallPercentage > 80 ? "Pro" : overallPercentage > 50 ? "Intermediate" : "Beginner"}
                    color="bg-purple-500"
                />
                <StatRow
                    icon={TrendingUp}
                    label="Avg Score"
                    value={`${stats.avgScore || 0}/10`}
                    color="bg-emerald-500"
                />
                <StatRow
                    icon={Zap}
                    label="Readiness"
                    value={`${stats.readinessScore || 0}%`}
                    color="bg-yellow-500"
                />
            </div>
        </GlassCard>
    );
};

export default DashboardStats;
