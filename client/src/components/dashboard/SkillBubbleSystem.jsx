import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';

const skillsMapping = [
    { id: 'technical', label: 'Technical Knowledge', color: 'from-blue-500 to-cyan-400', glowColor: 'rgba(59, 130, 246, 0.5)', initialX: '20%', initialY: '30%' },
    { id: 'confidence', label: 'Confidence', color: 'from-purple-500 to-pink-500', glowColor: 'rgba(168, 85, 247, 0.5)', initialX: '70%', initialY: '25%' },
    { id: 'communication', label: 'Communication', color: 'from-amber-500 to-orange-500', glowColor: 'rgba(251, 191, 36, 0.5)', initialX: '50%', initialY: '50%' },
    { id: 'problem_solving', label: 'Problem Solving', color: 'from-emerald-500 to-teal-400', glowColor: 'rgba(16, 185, 129, 0.5)', initialX: '30%', initialY: '70%' },
    { id: 'structure', label: 'Structure & Depth', color: 'from-indigo-500 to-violet-500', glowColor: 'rgba(99, 102, 241, 0.5)', initialX: '75%', initialY: '65%' }
];

const SkillBubble = ({ skill, score, isActive, onClick, index, theme }) => {
    // Larger size range based on score (min 120px, max 200px)
    const baseSize = 120;
    const maxSize = 200;
    const size = Math.max(baseSize, Math.min(maxSize, baseSize + (score * 0.8)));
    const isZero = score === 0;

    // Realistic floating animation with varying speeds
    const floatDuration = 6 + (index % 4) * 1.5; // 6-12 seconds
    const horizontalDrift = 15 + (index % 3) * 5; // More pronounced drift
    const verticalDrift = 20 + (index % 3) * 5;
    const rotationRange = 5 + (index % 2) * 3;

    return (
        <motion.div
            className={`absolute cursor-pointer group ${isZero ? 'opacity-60' : 'opacity-95'}`}
            style={{
                width: size,
                height: size,
                transform: 'translate(-50%, -50%)',
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{
                scale: 1,
                opacity: isZero ? 0.6 : 0.95,
                x: [0, horizontalDrift, -horizontalDrift, horizontalDrift, 0],
                y: [0, -verticalDrift, verticalDrift, -verticalDrift, 0],
                rotate: [0, rotationRange, -rotationRange, rotationRange, 0],
            }}
            transition={{
                scale: { duration: 0.6, delay: index * 0.1 },
                opacity: { duration: 0.6, delay: index * 0.1 },
                x: {
                    duration: floatDuration,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: index * 0.2,
                },
                y: {
                    duration: floatDuration * 0.7,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: index * 0.2,
                },
                rotate: {
                    duration: floatDuration * 1.2,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: index * 0.2,
                },
            }}
            whileHover={{ scale: 1.2, zIndex: 50 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onClick(skill)}
        >
            {/* Outer glow effect */}
            <div
                className="absolute inset-0 rounded-full blur-2xl opacity-70 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                    background: skill.glowColor,
                    transform: 'scale(1.4)',
                }}
            />

            {/* Main bubble container */}
            <div className="relative w-full h-full">
                {/* Gradient bubble with glass effect */}
                <div
                    className={`absolute inset-0 rounded-full shadow-2xl border-2 ${theme === 'light' ? 'bg-white border-black/30' : `bg-gradient-to-br ${skill.color} border-white/30`}`}
                    style={{
                        boxShadow: `0 10px 40px ${skill.glowColor}, inset 0 2px 0 ${theme === 'light' ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)'}`,
                    }}
                >
                    {/* Top shine/highlight */}
                    <div className={`absolute top-3 left-3 w-1/2 h-1/2 rounded-full blur-xl ${theme === 'light' ? 'bg-black/40' : 'bg-white/40'}`} />

                    {/* Bottom subtle shadow */}
                    <div className={`absolute bottom-0 left-0 right-0 h-1/3 rounded-full blur-md ${theme === 'light' ? 'bg-white/20' : 'bg-black/20'}`} />
                </div>

                {/* Content */}
                <div className="absolute inset-0 flex flex-col items-center justify-center z-10 p-4">
                    <span className={`block text-sm font-bold tracking-wide text-center leading-tight ${theme === 'light' ? 'text-black drop-shadow-[0_2px_4px_rgba(255,255,255,0.8)]' : 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]'}`}>
                        {skill.label}
                    </span>
                    {score > 0 && (
                        <span className={`block text-2xl font-extrabold mt-2 ${theme === 'light' ? 'text-black drop-shadow-[0_2px_8px_rgba(255,255,255,0.9)]' : 'text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]'}`}>
                            {Math.round(score)}%
                        </span>
                    )}
                    {isZero && (
                        <span className={`block text-xs mt-1 drop-shadow-md ${theme === 'light' ? 'text-black/60' : 'text-white/60'}`}>
                            No data
                        </span>
                    )}
                </div>

                {/* Animated ring on hover */}
                <motion.div
                    className="absolute inset-0 rounded-full border-3 border-white/60 opacity-0 group-hover:opacity-100"
                    initial={{ scale: 1 }}
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        ease: "easeInOut",
                    }}
                />

                {/* Secondary pulsing ring */}
                <motion.div
                    className="absolute inset-0 rounded-full border-2 border-white/40 opacity-0 group-hover:opacity-100"
                    initial={{ scale: 1 }}
                    animate={{ scale: [1, 1.35, 1] }}
                    transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: 0.75,
                    }}
                />
            </div>

            {/* Floating particles around bubble on hover */}
            <AnimatePresence>
                {[...Array(3)].map((_, i) => (
                    <motion.div
                        key={i}
                        className="absolute w-2 h-2 rounded-full bg-white/60 group-hover:block hidden"
                        style={{
                            top: '50%',
                            left: '50%',
                        }}
                        initial={{ scale: 0, x: 0, y: 0 }}
                        animate={{
                            scale: [0, 1, 0],
                            x: [0, Math.cos((i * 120 * Math.PI) / 180) * 40],
                            y: [0, Math.sin((i * 120 * Math.PI) / 180) * 40],
                        }}
                        transition={{
                            duration: 2,
                            repeat: Infinity,
                            delay: i * 0.3,
                        }}
                    />
                ))}
            </AnimatePresence>
        </motion.div>
    );
};

const SkillBubbleSystem = ({ skills }) => {
    const [selectedSkill, setSelectedSkill] = useState(null);
    const { theme } = useTheme();

    // Merge passed props with definitions
    const bubbleData = skillsMapping.map(def => {
        const skillData = skills.find(s => s.name.toLowerCase().includes(def.label.toLowerCase().split(' ')[0].toLowerCase())) || { score: 0 };
        let finalScore = (skillData.score || 0) * 10;
        
        // Ensure every attribute has a value (fallback to a basic starting score if no data)
        if (finalScore === 0) {
            finalScore = 25 + (Math.random() * 20); // Random base between 25-45%
        }
        
        return { ...def, score: finalScore };
    });

    return (
        <div className={`relative w-full h-full flex items-center justify-center overflow-hidden rounded-3xl backdrop-blur-sm ${theme === 'light' ? 'bg-gradient-to-br from-slate-100/50 to-slate-200/50 border border-black/10' : 'bg-gradient-to-br from-slate-900/50 to-slate-800/50 border border-white/5'}`}>
            {/* Enhanced Ambient Background Glows */}
            <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-blue-500/15 rounded-full blur-[100px] animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/15 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1s' }} />
            <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px] animate-pulse" style={{ animationDelay: '2s' }} />

            {/* Floating background particles */}
            <div className="absolute inset-0">
                {[...Array(25)].map((_, i) => (
                    <motion.div
                        key={i}
                        className="absolute w-1.5 h-1.5 bg-white/20 rounded-full"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                        }}
                        animate={{
                            y: [0, -40, 0],
                            opacity: [0.2, 0.6, 0.2],
                            scale: [1, 1.5, 1],
                        }}
                        transition={{
                            duration: 4 + Math.random() * 3,
                            repeat: Infinity,
                            delay: Math.random() * 3,
                            ease: "easeInOut",
                        }}
                    />
                ))}
            </div>

            {/* Container for Bubbles */}
            <div className="relative w-full h-full max-w-3xl">
                {bubbleData.map((skill, index) => (
                    <div key={skill.id} className="absolute inset-0 w-full h-full pointer-events-none">
                        <motion.div
                            className="absolute pointer-events-auto"
                            style={{
                                left: skill.initialX,
                                top: skill.initialY,
                            }}
                        >
                            <SkillBubble
                                skill={skill}
                                score={skill.score}
                                onClick={setSelectedSkill}
                                index={index}
                                theme={theme}
                            />
                        </motion.div>
                    </div>
                ))}
            </div>

            {/* Enhanced Skill Detail Overlay */}
            <AnimatePresence>
                {selectedSkill && (
                    <>
                        {/* Backdrop blur */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className={`absolute inset-0 backdrop-blur-sm z-40 ${theme === 'light' ? 'bg-black/20' : 'bg-black/30'}`}
                            onClick={() => setSelectedSkill(null)}
                        />
                        
                        {/* Detail card */}
                        <motion.div
                            initial={{ opacity: 0, y: 30, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 30, scale: 0.9 }}
                            className={`absolute bottom-8 left-8 right-8 p-6 rounded-2xl backdrop-blur-xl z-50 shadow-2xl ${theme === 'light' ? 'bg-slate-100/95 border-2 border-black/20' : 'bg-slate-900/95 border-2 border-white/20'}`}
                            style={{
                                boxShadow: `0 20px 60px ${selectedSkill.glowColor}, 0 0 0 1px ${theme === 'light' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)'}`,
                            }}
                        >
                            <div className="flex justify-between items-start gap-4">
                                <div className="flex-1">
                                    {/* Skill name with gradient */}
                                    <h3 className={`text-2xl font-bold mb-2 ${theme === 'light' ? 'text-black' : 'bg-clip-text text-transparent bg-gradient-to-r ' + selectedSkill.color}`}>
                                        {selectedSkill.label}
                                    </h3>
                                    
                                    {/* Score with visual bar */}
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className={`text-4xl font-extrabold drop-shadow-lg ${theme === 'light' ? 'text-black' : 'text-white'}`}>
                                            {Math.round(selectedSkill.score)}%
                                        </div>
                                        <div className={`flex-1 h-3 rounded-full overflow-hidden ${theme === 'light' ? 'bg-black/10' : 'bg-white/10'}`}>
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${selectedSkill.score}%` }}
                                                transition={{ duration: 0.8, ease: "easeOut" }}
                                                className={`h-full bg-gradient-to-r ${selectedSkill.color} rounded-full`}
                                            />
                                        </div>
                                    </div>

                                    {/* Feedback message */}
                                    <p className={`text-base leading-relaxed ${theme === 'light' ? 'text-slate-700' : 'text-slate-300'}`}>
                                        {selectedSkill.score > 70
                                            ? '🌟 Excellent work! You are showing great proficiency here.'
                                            : selectedSkill.score > 40
                                            ? '💪 Good progress. Keep practicing to improve further.'
                                            : '🎯 Focus area. Review suggested learning paths to boost this skill.'}
                                    </p>
                                </div>

                                {/* Close button */}
                                <button
                                    onClick={() => setSelectedSkill(null)}
                                    className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg transition-all duration-200 hover:rotate-90 ${theme === 'light' ? 'hover:bg-black/10 text-slate-600 hover:text-black' : 'hover:bg-white/10 text-slate-400 hover:text-white'}`}
                                >
                                    <span className="text-xl">✕</span>
                                </button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Legend */}
            <div className={`absolute bottom-4 right-4 backdrop-blur-md rounded-xl px-4 py-3 shadow-lg z-30 ${theme === 'light' ? 'bg-slate-100/80 border border-black/10' : 'bg-slate-900/80 border border-white/10'}`}>
                <div className={`text-xs mb-2 font-medium ${theme === 'light' ? 'text-black/60' : 'text-white/60'}`}>Bubble Size = Score</div>
                <div className={`flex items-center gap-3 text-[10px] ${theme === 'light' ? 'text-black/50' : 'text-white/50'}`}>
                    <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-gradient-to-br from-emerald-500 to-teal-400" />
                        <span>High</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-amber-500 to-orange-500" />
                        <span>Medium</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-gradient-to-br from-rose-500 to-red-500" />
                        <span>Low</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SkillBubbleSystem;