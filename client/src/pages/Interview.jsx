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
} from 'lucide-react';
import Button from '../components/ui/Button';
import SecureBadge from '../components/ui/SecureBadge';
import AIAvatar from '../components/ui/AIAvatar';
import useSpeechToText from '../hooks/useSpeechToText';
import { getInterview, submitAnswer } from '../services/api';
import { INTERVIEWER_MODELS } from '../constants/avatars';

const Interview = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Steps: 'mic-check' | 'interview'
    const [step, setStep] = useState('mic-check');

    // Core State
    const [interviewData, setInterviewData] = useState(null);
    const [totalDuration, setTotalDuration] = useState(30);
    const [isProcessing, setIsProcessing] = useState(false);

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
    const [questionTimer, setQuestionTimer] = useState(30); // 30 seconds per MCQ
    const [isReviewing, setIsReviewing] = useState(false);
    const [selectedOption, setSelectedOption] = useState(null);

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

                const isMCQ = data.focusArea === 'MCQ';
                if (!isMCQ && data.questions && data.questions.length > 0) {
                    // START WITH MIC CHECK
                    // Don't speak Q1 yet.
                    setTimeout(() => startMicCheck(), 1000);
                } else if (isMCQ) {
                    setStep('interview');
                    // speak first MCQ question immediately
                    if (data.questions && data.questions.length > 0) {
                        const firstQ = data.questions[data.questions.length - 1]?.question;
                        if (firstQ) setTimeout(() => speakQuestion(firstQ), 800);
                    }
                }

                // start camera only if not MCQ
                if (!isMCQ) startCamera();
            } catch (error) {
                console.error("Failed to load interview:", error);
            }
        };
        fetchInterview();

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
        if (isListening || (interviewData?.focusArea === 'MCQ' && step === 'interview' && !isReviewing)) {
            interval = setInterval(() => {
                setTimer((prev) => prev + 1);
                if (interviewData?.focusArea === 'MCQ') {
                    setQuestionTimer((prev) => {
                        if (prev <= 1) {
                            handleMCQAnswer(null); // Timeout
                            return 30;
                        }
                        return prev - 1;
                    });
                }
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isListening, interviewData?.focusArea, step, isReviewing]);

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
        const greeting = "Hello! Before we begin the interview, let's check your audio. Please say 'Hello' so I can verify your microphone.";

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
        speakText("Great, I can hear you clearly. Let's begin the interview.", () => {
            setStep('interview');
            // Speak first question
                if (interviewData && interviewData.questions && interviewData.questions.length > 0) {
                    const lastQ = interviewData.questions[interviewData.questions.length - 1];
                    // Small delay for natural flow
                    if (lastQ?.question) {
                        setTimeout(() => {
                            speakQuestion(lastQ.question);
                        }, 500);
                    }
                }
        });
    };

    const speakQuestion = (text) => {
        // speak question regardless of interview type (MCQ can also be spoken)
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

    // MCQ answer handler (option selected)
    const handleMCQAnswer = async (option) => {
        setSelectedOption(option);
        setIsReviewing(true);
        // We will only call submitAnswer when user clicks "Continue" 
        // OR we can call it now but stay in review state.
    };

    const handleContinueMCQ = async () => {
        setIsProcessing(true);
        try {
            const { data } = await submitAnswer(id, selectedOption || "TIMEOUT");
            setInterviewData(data);
            setIsReviewing(false);
            setSelectedOption(null);
            setQuestionTimer(30);
            
            if (data.status === 'completed') {
                navigate('/reports');
            } else {
                // Prepare next question
                const nextQ = data.questions[data.questions.length - 1];
                if (nextQ?.question) {
                    setTimeout(() => speakQuestion(nextQ.question), 500);
                }
            }
        } catch (error) {
            console.error("Error submitting MCQ:", error);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleNextQuestion = async () => {
        if (step === 'mic-check') {
            handleMicCheckSubmission();
            return;
        }

        // If MCQ mode, submission happens via handleMCQAnswer when option clicked
        if (interviewData?.focusArea === 'MCQ') {
            return;
        }

        // Combine final and interim for the full answer
        const fullTranscript = (transcript + ' ' + (interimTranscript || '')).trim();

        if (!fullTranscript) {
            // If empty, warn the user
            if (window.confirm("I didn't catch that. Do you want to submit an empty answer? \n\nClick Cancel to try speaking again.")) {
                // User explicitly wants to send empty
            } else {
                // User wants to retry
                if (!isListening) startListening();
                return;
            }
        }

        stopListening();
        setIsProcessing(true);

        try {
            const { data } = await submitAnswer(id, fullTranscript);
            setInterviewData(data);

            if (data.status === 'completed') {
                if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
                if (synth.current) synth.current.cancel();
                navigate('/reports');
            } else {
                // Prepare Next State
                const nextQ = data.questions[data.questions.length - 1];
                // No more question count update needed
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
                if (nextQ?.question) {
                    setTimeout(() => speakQuestion(nextQ.question), 800);
                }
            }
        } catch (error) {
            console.error("Error submitting:", error);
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
        <div className="h-screen bg-dark-surface text-text-primary flex flex-col relative overflow-hidden transition-colors duration-300">
            {/* Header */}
            <header className="h-16 flex items-center justify-between px-6 z-20 border-b border-glass-border bg-card-bg/50 backdrop-blur-md transition-colors duration-300">
                <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-lg bg-primary-blue flex items-center justify-center shadow-md shadow-primary-blue/20">
                        <MessageSquare size={16} className="text-white" />
                    </div>
                    <div>
                        <h1 className="text-sm font-bold text-text-primary max-w-[200px] truncate">
                            {step === 'mic-check' ? "System Check" : (interviewData?.jobRole || "Interview")}
                        </h1>
                        <p className="text-xs text-text-secondary">
                            {step === 'mic-check' ? "Verify Audio" : (
                                <span className="flex items-center gap-1">
                                    <Clock size={10} />
                                    {totalDuration} mins session
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                {/* Skills Display */}
                {interviewData?.resume?.skills?.length > 0 && (
                <div className="hidden lg:flex items-center gap-2 max-w-md overflow-hidden">
                    <span className="text-[10px] uppercase font-bold text-text-secondary whitespace-nowrap">Focus:</span>
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
                        {interviewData.resume.skills.slice(0, 5).map((skill, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded bg-primary-blue/5 text-primary-blue border border-primary-blue/10 text-[10px] whitespace-nowrap">
                                {skill}
                            </span>
                        ))}
                        {interviewData.resume.skills.length > 5 && (
                            <span className="text-[10px] text-text-secondary">+{interviewData.resume.skills.length - 5}</span>
                        )}
                    </div>
                </div>
                )}

                <div className="flex items-center gap-6">
                    <div className="px-3 py-1.5 rounded-full bg-subtle-bg border border-glass-border flex items-center gap-2 text-xs font-mono text-text-secondary transition-colors duration-300">
                        <Clock size={12} className="text-primary-blue" />
                        {formatTime(timer)}
                    </div>
                    <SecureBadge />
                </div>
            </header>

            {/* Split Screen Layout */}
            <div className="flex-1 flex p-4 gap-4 overflow-hidden relative z-10">

                {/* Left Area: User Video OR MCQ Quiz */}
                {interviewData && interviewData.focusArea !== 'MCQ' ? (
                <div className="flex-1 flex flex-col relative rounded-2xl overflow-hidden bg-card-bg border border-glass-border shadow-2xl transition-colors duration-300">
                    <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-white border border-white/10">YOU</div>

                    {isCameraOn ? (
                        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-text-secondary bg-subtle-bg/30">
                            <VideoOff size={48} className="mb-4 opacity-50" />
                            <p>Camera Off</p>
                        </div>
                    )}

                    {/* Transcript Overlay */}
                    <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 backdrop-blur-md p-4 rounded-xl border border-white/10 min-h-[80px] flex flex-col justify-end transition-all shadow-lg">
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

                    {/* Mic Check Overlay */}
                    {step === 'mic-check' && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                            <div className="bg-slate-900/90 backdrop-blur-lg p-6 rounded-2xl border border-white/10 text-center max-w-sm mx-4 shadow-2xl">
                                {isListening ? (
                                    <Mic size={40} className="text-red-500 animate-pulse mx-auto mb-4" />
                                ) : (
                                    <MicOff size={40} className="text-slate-500 mx-auto mb-4" />
                                )}
                                <h3 className="text-xl font-bold text-white mb-2">Check Microphone</h3>
                                <p className="text-slate-300 text-sm mb-4">Please say <span className="text-blue-400 font-bold">"Hello"</span> clearly.</p>
                                <div className="text-xs font-mono bg-black/50 p-2 rounded text-slate-400 min-h-[40px] flex items-center justify-center">
                                    {transcript || interimTranscript || "Listening..."}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                ) : interviewData && (
                <div className="flex-[1.5] flex flex-col bg-card-bg border border-glass-border rounded-2xl relative shadow-2xl overflow-hidden animate-in fade-in slide-in-from-left-8 duration-500">
                    <div className="absolute top-4 left-4 z-10 bg-emerald-500/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-white border border-white/10">TECHNICAL QUIZ</div>
                    
                    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                        <div className="mt-8 mb-8">
                             {!isReviewing ? (
                                <div className="space-y-8">
                                    <div className="flex items-center gap-3 bg-red-500/10 w-fit px-4 py-2 rounded-full border border-red-500/20">
                                        <Clock size={18} className="text-red-500" />
                                        <span className="text-red-500 font-bold tabular-nums">Question Timer: {questionTimer}s</span>
                                    </div>
                                    <h2 className="text-2xl md:text-3xl font-bold text-text-primary leading-tight">
                                        {interviewData.questions && interviewData.questions.length > 0 
                                         ? interviewData.questions[interviewData.questions.length - 1]?.question 
                                         : "Loading question..."}
                                    </h2>
                                    <div className="grid grid-cols-1 gap-4">
                                        {interviewData.questions && interviewData.questions.length > 0 && 
                                         (interviewData.questions[interviewData.questions.length - 1]?.options || []).map(opt => (
                                            <button
                                                key={opt}
                                                className="group relative p-5 rounded-xl border border-glass-border bg-subtle-bg hover:bg-primary-blue/10 hover:border-primary-blue/50 transition-all text-left overflow-hidden active:scale-[0.98]"
                                                onClick={() => handleMCQAnswer(opt)}
                                                disabled={isProcessing}
                                            >
                                                <div className="relative z-10 flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-lg bg-card-bg flex items-center justify-center font-bold text-primary-blue border border-glass-border group-hover:bg-primary-blue group-hover:text-white transition-colors text-lg">
                                                        {opt.charAt(0)}
                                                    </div>
                                                    <span className="text-lg font-medium text-text-secondary group-hover:text-text-primary transition-colors">{opt.slice(3)}</span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    <div className={`p-6 rounded-2xl border ${
                                        selectedOption === interviewData.questions[interviewData.questions.length - 1]?.correctOption
                                        ? 'bg-emerald-500/10 border-emerald-500/50'
                                        : 'bg-red-500/10 border-red-500/50'
                                    }`}>
                                        <div className="flex items-center gap-4 mb-4">
                                            <div className={`p-2 rounded-full ${
                                                selectedOption === interviewData.questions[interviewData.questions.length - 1]?.correctOption
                                                ? 'bg-emerald-500 text-white'
                                                : 'bg-red-500 text-white'
                                            }`}>
                                                {selectedOption === interviewData.questions[interviewData.questions.length - 1]?.correctOption 
                                                 ? <CheckCircle2 size={24} /> 
                                                 : <PhoneOff size={24} className="rotate-45" />}
                                            </div>
                                            <div>
                                                <h4 className="text-xl font-bold">
                                                    {selectedOption === interviewData.questions[interviewData.questions.length - 1]?.correctOption 
                                                     ? "Correct!" 
                                                     : selectedOption === null ? "Time Out!" : "Incorrect Answer"}
                                                </h4>
                                                <p className="text-sm opacity-80">
                                                    Correct: {interviewData.questions[interviewData.questions.length - 1]?.correctOption}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="bg-white/5 p-5 rounded-xl mb-8">
                                            <h5 className="text-xs font-bold mb-3 uppercase tracking-widest text-text-secondary">Technical Explanation</h5>
                                            <p className="text-lg leading-relaxed text-text-primary">
                                                {interviewData.questions[interviewData.questions.length - 1]?.explanation}
                                            </p>
                                        </div>
                                        <Button 
                                            variant="primary" 
                                            onClick={handleContinueMCQ} 
                                            className="w-full py-4 text-xl font-bold rounded-xl shadow-xl shadow-primary-blue/20"
                                            disabled={isProcessing}
                                        >
                                            {isProcessing ? "Generating Next..." : "Next Question"}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                )}

                {/* Right Area: AI Avatar */}
                <div className={`flex-1 flex flex-col relative rounded-2xl overflow-hidden bg-card-bg border border-glass-border shadow-2xl transition-colors duration-300 ${interviewData?.focusArea === 'MCQ' ? 'hidden md:flex' : ''}`}>
                    <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-blue-400 border border-white/10">AI INTERVIEWER</div>
                    <AIAvatar
                        isSpeaking={isSpeaking}
                        isListening={isListening}
                        isProcessing={isProcessing}
                        avatar={currentAvatar}
                    />
                </div>
            </div>

            {/* Bottom Controls Bar (Hidden in MCQ mode as controls are built-in) */}
            <div className={`h-24 bg-card-bg border-t border-glass-border flex items-center justify-center gap-6 z-20 pb-4 transition-all duration-300 ${interviewData?.focusArea === 'MCQ' ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}>
                {interviewData && (
                    <>
                        <div className="flex items-center gap-4 bg-subtle-bg p-2 rounded-2xl border border-glass-border">
                            <Button
                                variant="ghost"
                                className={`rounded-xl w-14 h-14 p-0 flex items-center justify-center transition-all ${isListening ? 'bg-red-500 text-white' : 'text-text-primary'}`}
                                onClick={toggleMic}
                                disabled={isProcessing || isSpeaking}
                            >
                                {isListening ? <MicOff size={24} /> : <Mic size={24} />}
                            </Button>

                            <Button
                                variant="ghost"
                                className={`rounded-xl w-14 h-14 p-0 flex items-center justify-center transition-all ${!isCameraOn ? 'bg-red-500/10 text-red-500' : 'text-text-primary'}`}
                                onClick={toggleCamera}
                            >
                                {isCameraOn ? <VideoIcon size={24} /> : <VideoOff size={24} />}
                            </Button>
                        </div>

                        <Button
                            variant="primary"
                            className="h-14 px-8 rounded-xl font-semibold text-lg shadow-lg shadow-primary-blue/20"
                            onClick={handleNextQuestion}
                            disabled={isProcessing}
                        >
                            {isProcessing ? "..." : (
                                <span className="flex items-center gap-2">
                                    {step === 'mic-check' ? "Verify Audio" : "Submit Answer"}
                                    <ChevronRight size={20} />
                                </span>
                            )}
                        </Button>

                        <Button
                            variant="danger"
                            className="h-14 px-6 rounded-xl font-semibold opacity-80 hover:opacity-100 transition-opacity ml-4"
                            onClick={() => {
                                if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
                                stopListening();
                                navigate('/dashboard');
                            }}
                        >
                            <PhoneOff size={20} />
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
};

export default Interview;
