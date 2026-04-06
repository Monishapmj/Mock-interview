const Interview = require('../models/Interview');

// @desc    Get dashboard analytics
// @route   GET /api/analytics/dashboard
// @access  Private
const getDashboardStats = async (req, res) => {
    try {
        const userId = req.user._id;

        // Fetch all interviews (completed and pending) for accurate dashboard analysis
        const interviews = await Interview.find({
            user: userId,
        }).sort({ createdAt: -1 });

        const totalInterviews = interviews.length;

        // Calculate Average Score
        let totalScore = 0;
        let skillMap = {};

        // Activity Data (last 7 days)
        const activityData = Array(7).fill(0); // [Sun, Mon, Tue, Wed, Thu, Fri, Sat] or relative days
        const today = new Date();

        interviews.forEach(interview => {
            totalScore += interview.overallScore;

            // Skill Breakdown
            if (!skillMap[interview.techStack]) {
                skillMap[interview.techStack] = { total: 0, count: 0 };
            }
            skillMap[interview.techStack].total += interview.overallScore;
            skillMap[interview.techStack].count += 1;

            // Activity
            const interviewDate = new Date(interview.createdAt);
            const diffTime = Math.abs(today - interviewDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays <= 7) {
                // simple mapping, just counting presence for now or map to day index
                // Let's do a simple mapping to Day of Week for the chart
                // Note: Real chart might want specific dates, but day of week is fine for "Activity"
                const dayIndex = interviewDate.getDay();
                activityData[dayIndex]++;
            }
        });

        const avgScore = totalInterviews > 0 ? (totalScore / totalInterviews).toFixed(1) : 0;

        // Readiness Score: Weighted by score and consistency (capped at 100)
        // Base: Avg Score * 10. Bonus: +2 per interview (max 20).
        let readinessScore = (avgScore * 10) + Math.min(totalInterviews * 2, 20);
        readinessScore = Math.min(Math.round(readinessScore), 100);

        // Format Skill Data
        const skillStats = Object.keys(skillMap).map(tech => ({
            name: tech,
            score: Math.round((skillMap[tech].total / skillMap[tech].count) * 10) // 0-100 scale
        }));

        // Recent Activity (Interviews by Day)
        // For chart, we typically want "Mon", "Tue", etc.
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const activityChart = days.map((day, index) => ({
            day,
            value: activityData[index]
        }));

        res.json({
            stats: {
                totalInterviews,
                avgScore,
                readinessScore,
                hoursPracticed: Math.round(totalInterviews * 0.5) // assuming 30 min per interview
            },
            skillStats,
            activityChart,
            recentInterviews: interviews.slice(0, 3) // Last 3
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { getDashboardStats };
