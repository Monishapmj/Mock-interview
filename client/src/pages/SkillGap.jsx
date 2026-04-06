import { motion } from 'framer-motion';
import { Target, TrendingUp, BookOpen, AlertCircle } from 'lucide-react';

const SkillGap = () => {
    return (
        <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="pb-8"
            >
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400 mb-2">
                    Skill Gap & Roadmap
                </h1>
                <p className="text-gray-400 mb-8">Analyze your weak areas and follow a personalized learning path.</p>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1 }}
                        className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-8 text-center py-20"
                    >
                        <div className="w-20 h-20 bg-neon-blue/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <TrendingUp size={40} className="text-neon-blue" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">Not Enough Data</h2>
                        <p className="text-gray-400 max-w-md mx-auto mb-6">
                            Complete at least 3 interviews to generate a personalized skill gap analysis and learning roadmap.
                        </p>
                    </motion.div>

                    <div className="space-y-6">
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <Target className="text-purple-400" size={24} />
                                <h3 className="font-semibold text-white">Target Role</h3>
                            </div>
                            <div className="p-3 bg-black/20 rounded-xl text-center border border-white/5 border-dashed">
                                <span className="text-gray-500 text-sm">No role selected</span>
                            </div>
                        </div>

                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <BookOpen className="text-green-400" size={24} />
                                <h3 className="font-semibold text-white">Recommended Resources</h3>
                            </div>
                            <p className="text-sm text-gray-500 text-center py-4">
                                Resources will appear here based on your performance.
                            </p>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default SkillGap;
