import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
    FileText,
} from 'lucide-react';
import Button from '../components/ui/Button';
import SecureBadge from '../components/ui/SecureBadge';
import AIAvatar from '../components/ui/AIAvatar';
import useSpeechToText from '../hooks/useSpeechToText';
import { getInterview, submitAnswer } from '../services/api';
import { INTERVIEWER_MODELS } from '../constants/avatars';
import Modal from '../components/ui/Modal';

const TechnicalHRInterview = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Steps: 'mic-check' | 'interview'
    const [step, setStep] = useState('mic-check');

    // Core State
    const [interviewData, setInterviewData] = useState(null);
    const [totalDuration, setTotalDuration] = useState(30);
    const [isProcessing, setIsProcessing] = useState(false);
    const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'alert', onConfirm: null });

    // Avatar State
    const [avatarQueue, setAvatarQueue] = useState([]);
    const [currentAvatar, setCurrentAvatar] = useState(null);

    // Media State
    const videoRef = useRef(null);
    const streamRef = useRef(null); // Ref for safe cleanup
    const [stream, setStream] = useState(null);
    const [isCameraOn, setIsCameraOn] = useState(true);

    // Timer
    const [timer, setTimer] = useState(0);

    // Speech & Audio State
    const { isListening, transcript, interimTranscript, startListening, stopListening, resetTranscript } = useSpeechToText();
    const [isSpeaking, setIsSpeaking] = useState(false);
    const synth = useRef(window.speechSynthesis);

    // Initialize Avatars on Mount
    useEffect(() => {
        // Shuffle the avatars randomly
        const shuffled = [...INTERVIEWER_MODELS].sort(() => Math.random() - 0.5);
        setAvatarQueue(shuffled);
        setCurrentAvatar(shuffled[0]);
    }, []);

    useEffect(() => {
        const fetchInterview = async () => {
            try {
                const { data } = await getInterview(id);
                setInterviewData(data);
                if (data.durationMinutes) setTotalDuration(data.durationMinutes);

                if (data.questions && data.questions.length > 0) {
                    // START WITH MIC CHECK
                    // Don't speak Q1 yet.
                    setTimeout(() => startMicCheck(), 1000);
                }
            } catch (error) {
                console.error("Failed to load interview:", error);
            }
        };
        fetchInterview();
        startCamera();

        return () => {
            if (synth.current) synth.current.cancel();

            // Cleanup stream using ref
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, [id]);

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            streamRef.current = mediaStream;
            setStream(mediaStream);

            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (err) {
            console.error("Camera Error:", err);
            setIsCameraOn(false);
        }
    };

    // Timer Tick
    useEffect(() => {
        let interval;
        if (isListening) {
            interval = setInterval(() => setTimer((prev) => prev + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [isListening]);

    // --- TTS Utils ---

    const speakText = (text, onEndCallback) => {
        if (!synth.current) return;
        synth.current.cancel();

        // Stop listening while AI is speaking
        if (isListening) stopListening();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        // Dynamic Voice Selection based on current Avatar
        const voices = synth.current.getVoices();
        let preferredVoice = null;

        if (currentAvatar && currentAvatar.voiceKeywords) {
            preferredVoice = voices.find(v =>
                currentAvatar.voiceKeywords.every(keyword => v.name.toLowerCase().includes(keyword))
            );
            if (!preferredVoice) {
                preferredVoice = voices.find(v =>
                    v.name.toLowerCase().includes(currentAvatar.voiceKeywords[0])
                );
            }
        }
        if (!preferredVoice) {
            preferredVoice = voices.find(v => v.name.includes("Google US English") || v.name.includes("Samantha"));
        }
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => {
            setIsSpeaking(false);
            if (onEndCallback) onEndCallback();
        };

        synth.current.speak(utterance);
    };

    // --- Mic Check Logic ---

    const startMicCheck = () => {
        // AI Greetings
        const greeting = "Hello! This is your Technical HR Interview. Before we begin, let's check your audio. Please say 'Hello' so I can verify your microphone.";

        speakText(greeting, () => {
            // Small delay to ensure TTS is fully stopped before starting recognition
            setTimeout(() => {
                resetTranscript();
                startListening();
            }, 500);
        });
    };

    const handleMicCheckSubmission = () => {
        const fullTranscript = (transcript + ' ' + (interimTranscript || '')).trim().toLowerCase();

        if (!fullTranscript) {
            speakText("Sorry, I can't hear your voice. Please check your microphone settings and try again.", () => {
                // Re-enable mic after saying error
                resetTranscript();
                startListening();
            });
            return;
        }

        // Success!
        stopListening();
        speakText("Great, I can hear you clearly. Let's begin the Technical HR Interview.", () => {
            setStep('interview');
            // Speak first question
            if (interviewData && interviewData.questions) {
                const lastQ = interviewData.questions[interviewData.questions.length - 1];
                // Small delay for natural flow
                setTimeout(() => {
                    speakQuestion(lastQ.question);
                }, 500);
            }
        });
    };

    const speakQuestion = (text) => {
        speakText(text, () => {
            resetTranscript();
            startListening();
        });
    };

    const toggleMic = () => {
        if (isListening) {
            stopListening();
        } else {
            resetTranscript();
            startListening();
        }
    };

    const toggleCamera = () => {
        if (stream) {
            stream.getVideoTracks().forEach(track => track.enabled = !isCameraOn);
            setIsCameraOn(!isCameraOn);
        }
    };

    const handleNextQuestion = async () => {
        if (step === 'mic-check') {
            handleMicCheckSubmission();
            return;
        }

        // Combine final and interim for the full answer
        const fullTranscript = (transcript + ' ' + (interimTranscript || '')).trim();

        if (!fullTranscript) {
            // If empty, warn the user via modern UI
            setModal({
                isOpen: true,
                title: 'Empty Answer?',
                message: "I couldn't hear your answer clearly. Would you like to submit an empty response or try speaking again?",
                type: 'confirm',
                confirmText: 'Submit Empty',
                cancelText: 'Try Again',
                onConfirm: () => {
                    setModal(prev => ({ ...prev, isOpen: false }));
                    processSubmission(""); // Call internal submission logic with empty string
                }
            });
            return;
        }

        processSubmission(fullTranscript);
    };

    const processSubmission = async (content) => {
        stopListening();
        setIsProcessing(true);

        try {
            const { data } = await submitAnswer(id, content);
            setInterviewData(data);
            
            if (data.status === 'completed') {
                if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
                if (synth.current) synth.current.cancel();
                navigate('/reports');
            } else {
                // Next Q
                const lastQ = data.questions[data.questions.length - 1];
                
                // Prepare Next State
                resetTranscript();

                // Rotate Avatar
                let nextAvatar = currentAvatar;
                if (avatarQueue.length > 0) {
                    // Get next index
                    const currentIndex = avatarQueue.findIndex(a => a.id === currentAvatar?.id);
                    const nextIndex = (currentIndex + 1) % avatarQueue.length;
                    nextAvatar = avatarQueue[nextIndex];
                    setCurrentAvatar(nextAvatar);
                }

                // Short delay to let UI switch avatar before speaking
                setTimeout(() => speakQuestion(lastQ.question), 800);
            }
        } catch (error) {
            console.error("Failed to submit answer:", error);
        } finally {
            setIsProcessing(false);
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="h-screen bg-slate-950 text-white flex flex-col relative overflow-hidden">
            {/* Header */}
            <header className="h-16 flex items-center justify-between px-6 z-20 border-b border-white/5 bg-slate-900/50 backdrop-blur-md">
                <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-lg bg-primary-blue flex items-center justify-center">
                        <FileText size={16} className="text-white" />
                    </div>
                    <div>
                        <h1 className="text-sm font-bold text-white max-w-[200px] truncate">
                            {step === 'mic-check' ? "System Check" : "Technical HR Interview"}
                        </h1>
                        <p className="text-xs text-slate-400">
                            {step === 'mic-check' ? "Verify Audio" : (
                                <span className="flex items-center gap-1">
                                    <Clock size={10} />
                                    {totalDuration} mins session
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                {/* Focus Skills */}
                {interviewData?.resume?.skills?.length > 0 && (
                <div className="hidden lg:flex items-center gap-2 max-w-sm overflow-hidden">
                    <span className="text-[10px] uppercase font-bold text-slate-500 whitespace-nowrap">Subject Focus:</span>
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
                        {interviewData.resume.skills.slice(0, 6).map((skill, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] whitespace-nowrap">
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>
                )}

                <div className="flex items-center gap-6">
                    <div className="px-3 py-1.5 rounded-full bg-slate-800 border border-white/5 flex items-center gap-2 text-xs font-mono text-slate-300">
                        <Clock size={12} className="text-primary-blue" />
                        {formatTime(timer)}
                    </div>
                    <SecureBadge />
                </div>
            </header>

            {/* Split Screen Layout */}
            <div className="flex-1 flex p-4 gap-4 overflow-hidden relative z-10">

                {/* Left: User Video */}
                <div className="flex-1 flex flex-col relative rounded-2xl overflow-hidden bg-slate-900 border border-white/5 shadow-2xl">
                    <div className="absolute top-4 left-4 z-10 bg-black/50 px-3 py-1 rounded-full text-xs font-bold text-white">YOU</div>

                    {isCameraOn ? (
                        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-500">
                            <VideoOff size={48} className="mb-4 opacity-50" />
                            <p>Camera Off</p>
                        </div>
                    )}

                    {/* Transcript Overlay */}
                    <div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-md p-4 rounded-xl border border-white/10 min-h-[80px] flex flex-col justify-end transition-all">
                        <div className="text-xs text-slate-400 mb-1 uppercase tracking-wider font-semibold">
                            {isListening ? "Listening..." : "Microphone Paused"}
                        </div>
                        <p className="text-lg text-slate-100 font-medium leading-relaxed">
                            {transcript || interimTranscript ? (
                                <>
                                    <span>{transcript}</span>
                                    <span className="text-blue-400 ml-1">{interimTranscript}</span>
                                </>
                            ) : (
                                <span className="text-slate-500 italic">
                                    {isListening ? "Start speaking your answer..." : "Waiting..."}
                                </span>
                            )}
                        </p>
                    </div>
                    {/* Mic Check Status Overlay */}
                    {step === 'mic-check' && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                            <div className="bg-black/70 backdrop-blur-md p-6 rounded-2xl border border-white/10 text-center max-w-sm mx-4">
                                {isListening ? (
                                    <Mic size={40} className="text-red-500 animate-pulse mx-auto mb-4" />
                                ) : (
                                    <MicOff size={40} className="text-slate-500 mx-auto mb-4" />
                                )}
                                <h3 className="text-xl font-bold text-white mb-2">Check Microphone</h3>
                                <p className="text-slate-300 text-sm mb-4">Please say <span className="text-blue-400 font-bold">"Hello"</span> clearly.</p>
                                <div className="text-xs font-mono bg-black/50 p-2 rounded text-slate-400 min-h-[40px]">
                                    {transcript || interimTranscript || "Listening..."}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right: AI Avatar */}
                <div className="flex-1 flex flex-col relative rounded-2xl overflow-hidden bg-slate-900 border border-white/5 shadow-2xl">
                    <div className="absolute top-4 left-4 z-10 bg-black/50 px-3 py-1 rounded-full text-xs font-bold text-blue-400">AI HR INTERVIEWER</div>
                    {/* Pass Dynamic Avatar */}
                    <AIAvatar
                        isSpeaking={isSpeaking}
                        isListening={isListening}
                        isProcessing={isProcessing}
                        avatar={currentAvatar}
                    />
                </div>
            </div>

            <Modal 
                {...modal} 
                onClose={() => {
                    setModal(prev => ({ ...prev, isOpen: false }));
                    if (!isListening && !isSpeaking) startListening();
                }} 
            />

            {/* Bottom Controls */}
            <div className="h-24 bg-slate-900 border-t border-white/5 flex items-center justify-center gap-6 z-20 pb-4">
                <div className="flex items-center gap-4 bg-slate-800/50 p-2 rounded-2xl border border-white/5">
                    <Button
                        variant="ghost"
                        className={`rounded-xl w-14 h-14 p-0 flex items-center justify-center transition-all ${isListening ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'hover:bg-white/5 text-white'}`}
                        onClick={toggleMic}
                        disabled={isProcessing || isSpeaking}
                    >
                        {isListening ? <MicOff size={24} /> : <Mic size={24} />}
                    </Button>

                    <Button
                        variant="ghost"
                        className={`rounded-xl w-14 h-14 p-0 flex items-center justify-center transition-all ${!isCameraOn ? 'bg-red-500/10 text-red-400' : 'hover:bg-white/5 text-white'}`}
                        onClick={toggleCamera}
                    >
                        {isCameraOn ? <VideoIcon size={24} /> : <VideoOff size={24} />}
                    </Button>
                </div>

                <Button
                    variant="primary"
                    className="h-14 px-8 rounded-xl font-semibold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                    onClick={handleNextQuestion}
                    // Enable always unless processing
                    disabled={isProcessing}
                >
                    {isProcessing ? "Processing..." : (
                        <span className="flex items-center gap-2">
                            {step === 'mic-check' ? "Verify Audio" : "Submit Answer"}
                            {step === 'mic-check' ? <CheckCircle2 size={20} /> : <ChevronRight size={20} />}
                        </span>
                    )}
                </Button>

                <Button
                    variant="danger"
                    className="h-14 px-6 rounded-xl font-semibold text-sm hover:brightness-110 ml-4"
                    onClick={() => {
                        if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
                        if (synth.current) synth.current.cancel();
                        stopListening();
                        navigate('/dashboard');
                    }}
                >
                    <PhoneOff size={20} />
                </Button>
            </div>
        </div>
    );
};

export default TechnicalHRInterview;
