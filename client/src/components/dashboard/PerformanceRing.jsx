import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const PerformanceRing = ({ percentage, totalInterviews }) => {
    const [progress, setProgress] = useState(0);
    const radius = 42; 
    const circumference = 2 * Math.PI * radius;

    useEffect(() => {
        const timer = setTimeout(() => {
            setProgress(percentage);
        }, 500);
        return () => clearTimeout(timer);
    }, [percentage]);

    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div className="flex flex-col items-center justify-center p-2 relative">
            {/* Outer Glow */}
            <div className="absolute inset-0 bg-blue-500/10 blur-[40px] rounded-full transform scale-50" />

            {/* Smaller container */}
            <div className="relative w-32 h-32 flex items-center justify-center">
                {/* Background Circle SVG */}
                <svg className="w-full h-full transform -rotate-90">
                    <defs>
                        <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#EC4899" /> 
                            <stop offset="50%" stopColor="#A855F7" /> 
                            <stop offset="100%" stopColor="#3B82F6" /> 
                        </linearGradient>
                    </defs>

                    {/* Track */}
                    <circle
                        cx="64"
                        cy="64"
                        r={radius}
                        stroke="rgba(255,255,255,0.05)"
                        strokeWidth="6"
                        fill="transparent"
                    />

                    {/* Progress */}
                    <motion.circle
                        cx="64"
                        cy="64"
                        r={radius}
                        stroke="url(#ringGradient)"
                        strokeWidth="8"
                        fill="transparent"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                    />
                </svg>

                {/* Center Content Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none z-10">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.5, y: -2 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.5 }}
                    >
                        <span className="text-2xl lg:text-3xl font-extrabold text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.4)]">
                            {progress}%
                        </span>
                    </motion.div>
                    <p className="text-[8px] lg:text-[9px] text-slate-300 mt-0.5 uppercase tracking-widest font-bold opacity-80 max-w-[60px] leading-tight">
                        Readiness
                    </p>
                </div>
            </div>
        </div>
    );
};

export default PerformanceRing;
