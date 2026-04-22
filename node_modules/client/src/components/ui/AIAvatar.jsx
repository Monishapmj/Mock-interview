import React from 'react';
import { motion } from 'framer-motion';

const AIAvatar = ({ isSpeaking, isListening, isProcessing, avatar }) => {

    // ----------------------------------------------------------------------
    // Visualizer Components
    // ----------------------------------------------------------------------

    const SpeakingVisualizer = () => (
        <div className="flex items-center justify-center gap-1.5 h-32">
            {[...Array(5)].map((_, i) => (
                <motion.div
                    key={i}
                    className="w-3 bg-blue-400 rounded-full"
                    animate={{
                        height: ["20%", "100%", "20%"],
                        opacity: [0.5, 1, 0.5],
                        backgroundColor: ["#60A5FA", "#3B82F6", "#60A5FA"]
                    }}
                    transition={{
                        duration: 0.4 + Math.random() * 0.2,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: i * 0.1,
                    }}
                />
            ))}
        </div>
    );

    const ListeningVisualizer = () => (
        <div className="relative flex items-center justify-center w-32 h-32">
            {/* Core */}
            <motion.div
                className="w-16 h-16 bg-red-500 rounded-full z-10 shadow-[0_0_20px_rgba(239,68,68,0.6)]"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
            />
            {/* Ripple 1 */}
            <motion.div
                className="absolute inset-0 rounded-full border-2 border-red-500/50"
                animate={{ scale: [1, 1.5], opacity: [1, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: 0 }}
            />
            {/* Ripple 2 */}
            <motion.div
                className="absolute inset-0 rounded-full border-2 border-red-500/30"
                animate={{ scale: [1, 1.5], opacity: [1, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: 1 }}
            />
        </div>
    );

    const ProcessingVisualizer = () => (
        <div className="relative flex items-center justify-center w-32 h-32">
            <motion.div
                className="absolute inset-0 rounded-full border-b-4 border-t-4 border-purple-500"
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            />
            <motion.div
                className="absolute inset-4 rounded-full border-r-4 border-l-4 border-blue-400 opacity-50"
                animate={{ rotate: -360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            />
            <div className="text-xs font-mono text-purple-300 animate-pulse">ANALYZING</div>
        </div>
    );

    const IdleVisualizer = () => (
        <div className="flex items-center justify-center w-full h-1 bg-slate-800/50 rounded-full overflow-hidden relative">
            <motion.div
                className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"
                animate={{ x: [-100, 400] }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            />
        </div>
    );

    // ----------------------------------------------------------------------
    // Main Render
    // ----------------------------------------------------------------------

    // Determine current state for display text/color
    let statusText = "IDLE";
    let statusColor = "bg-slate-500";
    let ActiveComponent = IdleVisualizer;

    if (isProcessing) {
        statusText = "REVIEWING RESPONSE";
        statusColor = "bg-purple-500";
        ActiveComponent = ProcessingVisualizer;
    } else if (isSpeaking) {
        statusText = "SPEAKING";
        statusColor = "bg-blue-500";
        ActiveComponent = SpeakingVisualizer;
    } else if (isListening) {
        statusText = "LISTENING";
        statusColor = "bg-red-500";
        ActiveComponent = ListeningVisualizer;
    }

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-card-bg relative overflow-hidden text-text-primary transition-colors duration-300">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-gradient-to-b from-card-bg via-subtle-bg/50 to-dark-surface opacity-50" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-blue-500/5 blur-[80px] rounded-full pointer-events-none" />

            {/* Central Visualizer Area */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-[300px]">
                <div className="w-full h-48 flex items-center justify-center">
                    <ActiveComponent />
                </div>
            </div>

            {/* Status Indicator */}
            <div className="absolute bottom-8 z-30 flex flex-col items-center gap-3">
                {/* Avatar Name Tag */}
                {avatar && (
                    <div className="flex flex-col items-center opacity-80 mb-2">
                        <span className="text-lg font-medium text-text-primary">{avatar.name}</span>
                        <span className="text-xs text-blue-400 uppercase tracking-widest">{avatar.role}</span>
                    </div>
                )}

                <div className="flex items-center gap-3 px-5 py-2 rounded-full bg-subtle-bg/80 border border-glass-border backdrop-blur-md shadow-xl transition-all duration-300">
                    <div className={`w-2.5 h-2.5 rounded-full ${statusColor} ${isListening || isSpeaking || isProcessing ? 'animate-pulse' : ''}`} />
                    <span className="text-xs font-bold text-text-primary tracking-widest">
                        {statusText}
                    </span>
                </div>
            </div>
        </div>
    );
};

export default AIAvatar;
