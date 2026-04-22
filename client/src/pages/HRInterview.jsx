import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mic,
    MicOff,
    PhoneOff,
    Video as VideoIcon,
    VideoOff,
    MessageSquare,
    Clock,
    CheckCircle2,
    ChevronRight,
    User,
    Briefcase,
    GraduationCap,
    Clock3,
    Compass,
    Zap,
    Scale
} from 'lucide-react';
import Button from '../components/ui/Button';
import GlassCard from '../components/ui/GlassCard';
import useSpeechToText from '../hooks/useSpeechToText';
import { getInterview, submitAnswer } from '../services/api';
import { INTERVIEWER_MODELS } from '../constants/avatars';
import Modal from '../components/ui/Modal';

const ONBOARDING_STEPS = [
    { id: 0, label: "Full Name", icon: User },
    { id: 1, label: "Target Role", icon: Briefcase },
    { id: 2, label: "Education", icon: GraduationCap },
    { id: 3, label: "Experience", icon: Clock3 },
    { id: 4, label: "Industry", icon: Compass },
    { id: 5, label: "Ready?", icon: Zap }
];

const HRInterview = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Steps: 'mic-check' | 'interview'
    const [step, setStep] = useState('mic-check');
    const [isProcessing, setIsProcessing] = useState(false);
    
    // Core State
    const [interviewData, setInterviewData] = useState(null);
    const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'alert', onConfirm: null });

    // Avatar State
    const [avatarQueue, setAvatarQueue] = useState([]);
    const [currentAvatar, setCurrentAvatar] = useState(null);

    // Media State
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const [isCameraOn, setIsCameraOn] = useState(true);

    // Timer
    const [timer, setTimer] = useState(0);

    // Speech & Audio State
    const { isListening, transcript, interimTranscript, startListening, stopListening, resetTranscript } = useSpeechToText();
    const [isSpeaking, setIsSpeaking] = useState(false);
    const synth = useRef(window.speechSynthesis);

    useEffect(() => {
        const shuffled = [...INTERVIEWER_MODELS].sort(() => Math.random() - 0.5);
        setAvatarQueue(shuffled);
        setCurrentAvatar(shuffled[0]);
    }, []);

    useEffect(() => {
        const fetchInterview = async () => {
            try {
                const { data } = await getInterview(id);
                setInterviewData(data);
                
                // Onboarding phase logic depends on data.questions.length
                if (data.questions && data.questions.length > 0) {
                    setTimeout(() => startMicCheck(), 800);
                }
            } catch (error) {
                console.error("Failed to load interview:", error);
            }
        };
        fetchInterview();
        startCamera();

        return () => {
            if (synth.current) synth.current.cancel();
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, [id]);

    useEffect(() => {
        let interval;
        if (step === 'interview') {
            interval = setInterval(() => setTimer(t => t + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [step]);

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            streamRef.current = mediaStream;
            if (videoRef.current) videoRef.current.srcObject = mediaStream;
        } catch (err) {
            console.error("Camera error:", err);
            setModal({
                isOpen: true,
                title: "Media Error",
                message: "Please allow camera and microphone access to proceed.",
                type: 'alert'
            });
        }
    };

    const startMicCheck = () => {
        setStep('mic-check');
        const instruction = "Welcome to your professional HR Interview. Before we begin, I'm checking your audio. Can you hear me clearly? Click Start to begin the onboarding phase.";
        speakQuestion(instruction);
    };

    const startInterview = () => {
        setStep('interview');
        if (interviewData?.questions) {
            const firstQ = interviewData.questions[0].question;
            speakQuestion(firstQ);
        }
    };

    const speakQuestion = (text) => {
        if (!text) return;
        setIsSpeaking(true);
        if (synth.current) synth.current.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.1;
        utterance.pitch = 1.0;
        
        utterance.onend = () => {
            setIsSpeaking(false);
            startListening(); // Auto-start listening after AI speaks
        };
        
        synth.current.speak(utterance);
    };

    const handleNextQuestion = async () => {
        const content = transcript.trim();
        if (!content) {
            setModal({
                isOpen: true,
                title: "No Answer?",
                message: "You haven't spoken any answer yet. Would you like to try again or submit an empty response?",
                type: 'confirm',
                onConfirm: () => processSubmission("")
            });
            return;
        }
        processSubmission(content);
    };

    const processSubmission = async (answer) => {
        stopListening();
        setIsProcessing(true);
        try {
            const { data } = await submitAnswer(id, answer);
            setInterviewData(data);
            resetTranscript();

            if (data.status === 'completed') {
                navigate(`/reports/${id}`);
            } else {
                // Next Q
                const lastQ = data.questions[data.questions.length - 1];
                
                // Professional Avatar Rotation
                let nextAvatar = currentAvatar;
                if (avatarQueue.length > 0) {
                    const currentIndex = avatarQueue.findIndex(a => a.id === currentAvatar?.id);
                    const nextIndex = (currentIndex + 1) % avatarQueue.length;
                    nextAvatar = avatarQueue[nextIndex];
                    setCurrentAvatar(nextAvatar);
                }

                setTimeout(() => speakQuestion(lastQ.question), 800);
            }
        } catch (err) {
            console.error("Submission error:", err);
        } finally {
            setIsProcessing(false);
        }
    };

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const isPhase1 = interviewData?.questions?.length <= 6;
    const currentOnboardingIndex = (interviewData?.questions?.length || 1) - 1;

    return (
        <div className="h-full w-full bg-slate-950 flex flex-col overflow-hidden text-white relative">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,#3b82f633,transparent_60%)] pointer-events-none" />
            
            {/* Header */}
            <header className="h-16 shrink-0 border-b border-white/5 flex items-center justify-between px-6 bg-slate-950/50 backdrop-blur-xl z-20">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-blue to-purple-600 flex items-center justify-center font-bold">HR</div>
                    <div>
                        <h2 className="text-sm font-semibold text-slate-100">Professional HR Interview</h2>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-medium">Session ID: {id?.slice(-6)}</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2 bg-slate-900/80 px-4 py-2 rounded-xl border border-white/5">
                        <Clock className="text-primary-blue" size={16} />
                        <span className="font-mono text-slate-100">{formatTime(timer)}</span>
                    </div>
                    <Button variant="outline" size="sm" className="border-red-500/20 text-red-400 hover:bg-red-500/10" onClick={() => navigate('/dashboard')}>
                        <PhoneOff size={16} className="mr-2" /> Exit
                    </Button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 flex overflow-hidden p-6 gap-6 z-10">
                
                {/* Left: Interviewer & Status */}
                <div className="flex-[4] flex flex-col gap-6">
                    {/* Interviewer View */}
                    <GlassCard className="flex-1 relative flex flex-col items-center justify-center overflow-hidden border-white/10 group shadow-2xl">
                        {currentAvatar && (
                            <div className="w-full h-full flex items-center justify-center relative">
                                <motion.div 
                                    className="w-[80%] h-[80%] rounded-full bg-primary-blue/10 blur-[100px] absolute"
                                    animate={{ 
                                        scale: isSpeaking ? [1, 1.2, 1] : 1,
                                        opacity: isSpeaking ? [0.1, 0.3, 0.1] : 0.1
                                    }}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                />
                                <div className="z-10 w-full h-full flex flex-col items-center justify-center">
                                    <div className="relative mb-6">
                                        <div className={`absolute inset-0 rounded-full bg-primary-blue/20 transition-all duration-500 ${isSpeaking ? 'animate-ping scale-110 opacity-70' : 'opacity-0'}`} />
                                        <img 
                                            src={currentAvatar.image} 
                                            alt="Interviewer" 
                                            className="w-48 h-48 rounded-full border-4 border-slate-800 object-cover relative z-10 shadow-2xl"
                                        />
                                    </div>
                                    <motion.div 
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        key={currentAvatar.name}
                                        className="text-center"
                                    >
                                        <h3 className="text-xl font-bold text-white mb-1">{currentAvatar.name}</h3>
                                        <p className="text-xs text-primary-blue font-medium tracking-widest uppercase">{currentAvatar.role}</p>
                                    </motion.div>
                                    
                                    <div className="mt-8 flex gap-2">
                                        {[1, 2, 3].map(i => (
                                            <motion.div 
                                                key={i}
                                                className="w-1 h-8 bg-primary-blue/40 rounded-full"
                                                animate={isSpeaking ? { height: [8, 32, 16, 24, 8] } : { height: 8 }}
                                                transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-60" />
                        
                        {/* Current Phase Badge */}
                        <div className="absolute top-6 left-6 flex gap-3">
                            <div className={`px-4 py-1.5 rounded-full flex items-center gap-2 backdrop-blur-md border ${isPhase1 ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'bg-primary-blue/10 border-primary-blue/30 text-primary-blue'}`}>
                                {isPhase1 ? <User size={14} /> : <Scale size={14} />}
                                <span className="text-xs font-bold uppercase tracking-wider">
                                    {isPhase1 ? 'Phase 1: Profile Alignment' : 'Phase 2: HR Assessment'}
                                </span>
                            </div>
                        </div>
                    </GlassCard>

                    {/* Question Box */}
                    <GlassCard className="h-40 shrink-0 bg-slate-900/40 border-white/5 flex items-center px-8 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary-blue" />
                        <MessageSquare className="absolute right-6 top-6 text-white/5" size={80} />
                        <AnimatePresence mode="wait">
                            <motion.p 
                                key={interviewData?.questions?.length}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="text-xl font-medium text-slate-100 leading-relaxed z-10"
                            >
                                {interviewData?.questions?.[interviewData.questions.length - 1].question}
                            </motion.p>
                        </AnimatePresence>
                    </GlassCard>
                </div>

                {/* Right: User & Progress */}
                <div className="flex-[3.5] flex flex-col gap-6">
                    {/* User Feed */}
                    <GlassCard className="flex-[5.5] relative rounded-3xl overflow-hidden border-white/10 bg-slate-900/60 shadow-xl">
                        <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover transform scale-x-[-1] ${isCameraOn ? 'opacity-100' : 'opacity-0'}`} />
                        {!isCameraOn && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                                <VideoOff size={64} className="mb-4 opacity-20" />
                                <span className="text-sm font-medium">Camera is disabled</span>
                            </div>
                        )}

                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3">
                           <button 
                                onClick={() => setIsCameraOn(!isCameraOn)}
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center backdrop-blur-xl border transition-all ${isCameraOn ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' : 'bg-red-500/20 border-red-500/40 text-red-500'}`}
                           >
                                {isCameraOn ? <VideoIcon size={20} /> : <VideoOff size={20} />}
                           </button>
                           <button className={`w-12 h-12 rounded-2xl flex items-center justify-center backdrop-blur-xl border transition-all ${isListening ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-500 active:scale-95' : 'bg-white/10 border-white/20 text-white'}`}>
                                {isListening ? <Mic size={20} /> : <MicOff size={20} />}
                           </button>
                        </div>

                        <SecureBadge className="absolute top-4 right-4" />
                    </GlassCard>

                    {/* Progress Tracker / Transcript */}
                    <GlassCard className="flex-[4.5] flex flex-col p-6 min-h-0 relative overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">
                                {isPhase1 ? 'Onboarding Checklist' : 'Live Transcript'}
                            </h3>
                            {isPhase1 && <span className="text-xs text-primary-blue font-bold">{currentOnboardingIndex + 1}/6</span>}
                        </div>

                        {isPhase1 ? (
                            <div className="space-y-3 overflow-y-auto pr-2 custom-scrollbar flex-1">
                                {ONBOARDING_STEPS.map((step, idx) => {
                                    const isCompleted = idx < currentOnboardingIndex;
                                    const isCurrent = idx === currentOnboardingIndex;
                                    return (
                                        <div 
                                            key={step.id} 
                                            className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${isCurrent ? 'bg-primary-blue/10 border-primary-blue/30 scale-[1.02]' : isCompleted ? 'bg-emerald-500/5 border-emerald-500/10' : 'bg-white/5 border-white/5 opacity-40'}`}
                                        >
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isCompleted ? 'bg-emerald-500/20 text-emerald-400' : isCurrent ? 'bg-primary-blue/20 text-primary-blue' : 'bg-slate-800 text-slate-500'}`}>
                                                {isCompleted ? <CheckCircle2 size={16} /> : <step.icon size={16} />}
                                            </div>
                                            <span className={`text-sm font-medium ${isCurrent ? 'text-white' : 'text-slate-400'}`}>{step.label}</span>
                                            {isCurrent && <motion.div animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 1.5 }} className="ml-auto w-2 h-2 rounded-full bg-primary-blue shadow-[0_0_10px_#3b82f6]" />}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex-1 bg-black/20 rounded-xl p-4 overflow-y-auto custom-scrollbar relative">
                                {transcript || interimTranscript ? (
                                    <div className="text-slate-200 text-sm leading-relaxed">
                                        {transcript}
                                        <span className="text-slate-500 italic">{interimTranscript}</span>
                                        <motion.span 
                                            animate={{ opacity: [0, 1, 0] }} 
                                            transition={{ repeat: Infinity, duration: 1 }}
                                            className="inline-block w-1.5 h-4 ml-1 bg-primary-blue translate-y-0.5"
                                        />
                                    </div>
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-slate-600 opacity-50">
                                        <Mic size={32} className="mb-2" />
                                        <p className="text-xs">Listening for your response...</p>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="mt-4 shrink-0">
                            <Button 
                                onClick={handleNextQuestion} 
                                disabled={isProcessing || isSpeaking}
                                variant="primary" 
                                className="w-full py-4 rounded-2xl flex items-center justify-center gap-2 group shadow-xl"
                            >
                                {isProcessing ? 'Analyzing...' : 'Submit Answer'}
                                {!isProcessing && <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />}
                            </Button>
                        </div>
                    </GlassCard>
                </div>
            </main>

            {/* Mic Check Overlay */}
            <AnimatePresence>
                {step === 'mic-check' && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-2xl flex items-center justify-center p-6"
                    >
                        <GlassCard className="max-w-xl w-full p-10 text-center border-white/10 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-blue/10 rounded-full blur-3xl" />
                            <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-600/10 rounded-full blur-3xl" />
                            
                            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary-blue to-purple-600 flex items-center justify-center mx-auto mb-8 shadow-2xl">
                                <Zap className="text-white" size={32} />
                            </div>
                            
                            <h2 className="text-3xl font-bold text-white mb-4">Ready to Begin?</h2>
                            <p className="text-slate-400 mb-8 leading-relaxed">
                                We will start with a brief profile alignment phase followed by the formal behavioral assessment. Make sure you are in a quiet room and your microphone is working correctly.
                            </p>
                            
                            <div className="flex gap-4">
                                <Button variant="outline" className="flex-1 py-4 border-white/10" onClick={() => navigate('/dashboard')}>
                                    Go Back
                                </Button>
                                <Button variant="primary" className="flex-1 py-4 shadow-blue-500/20 shadow-lg" onClick={startInterview}>
                                    Start Onboarding
                                </Button>
                            </div>
                        </GlassCard>
                    </motion.div>
                )}
            </AnimatePresence>

            <Modal 
                isOpen={modal.isOpen} 
                title={modal.title} 
                message={modal.message} 
                type={modal.type}
                onConfirm={modal.onConfirm}
                onClose={() => setModal({ ...modal, isOpen: false })}
            />
        </div>
    );
};

export default HRInterview;
