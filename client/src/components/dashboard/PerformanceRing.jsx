import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const PerformanceRing = ({ percentage, totalInterviews }) => {
    const [progress, setProgress] = useState(0);
    const radius = 80;
    const circumference = 2 * Math.PI * radius;

    useEffect(() => {
        const timer = setTimeout(() => {
            setProgress(percentage);
        }, 500);
        return () => clearTimeout(timer);
    }, [percentage]);

    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div className="flex flex-col items-center justify-center p-6 relative">
            {/* Outer Glow */}
            <div className="absolute inset-0 bg-blue-500/10 blur-[60px] rounded-full transform scale-75" />

            <div className="relative w-64 h-64 flex items-center justify-center">
                {/* Background Circle */}
                <svg className="w-full h-full transform -rotate-90">
                    <defs>
                        <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#EC4899" /> {/* Pink */}
                            <stop offset="50%" stopColor="#A855F7" /> {/* Purple */}
                            <stop offset="100%" stopColor="#3B82F6" /> {/* Blue */}
                        </linearGradient>
                        <filter id="glow">
                            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Track */}
                    <circle
                        cx="128"
                        cy="128"
                        r={radius}
                        stroke="var(--color-subtle-bg)"
                        strokeWidth="12"
                        fill="transparent"
                        className="opacity-50"
                    />

                    {/* Progress with Gradient */}
                    <motion.circle
                        cx="128"
                        cy="128"
                        r={radius}
                        stroke="url(#ringGradient)"
                        strokeWidth="12"
                        fill="transparent"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        filter="url(#glow)"
                    />
                </svg>

                {/* Center Content */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.5, duration: 0.5 }}
                    >
                        <span className="text-5xl font-bold text-text-primary drop-shadow-md">
                            {progress}%
                        </span>
                    </motion.div>
                    <p className="text-sm text-text-secondary mt-2 font-medium tracking-wide uppercase">
                        Interview Readiness
                    </p>
                </div>
            </div>


        </div>
    );
};

export default PerformanceRing;
