import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    Code, Users, Zap, FileText,
    Check, ChevronRight, ChevronLeft, Upload, AlertTriangle,
    BarChart, Clock, Shield
} from 'lucide-react';
import Button from '../components/ui/Button';
import GlassCard from '../components/ui/GlassCard';
import { startInterview, uploadResume } from '../services/api';

const steps = [
    { id: 1, title: "Interview Type" },
    { id: 2, title: "Difficulty" },
    { id: 3, title: "Details" },
    { id: 4, title: "Review" }
];

const interviewTypes = [
    { id: 'technical', label: 'Technical HR Interview', icon: FileText, description: 'Resume-based technical questions, project discussions, and concept applications.', color: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    { id: 'hr', label: 'HR Interview', icon: Users, description: 'Culture fit and soft skills assessment.', color: 'text-purple-500 dark:text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
    { id: 'mcq', label: 'MCQ Tech Quiz', icon: BarChart, description: 'Multiple-choice technical quiz to test core knowledge.', color: 'text-blue-500 dark:text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
    { id: 'gd', label: 'Group Discussion', icon: Users, description: 'Simulated group dynamics and argumentation.', color: 'text-orange-500 dark:text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20' }
];

const difficultyLevels = [
    { id: 'Beginner', label: 'Beginner', description: 'Fundamental concepts, slower pace.' },
    { id: 'Intermediate', label: 'Intermediate', description: 'Standard industry level questions.' },
    { id: 'Advanced', label: 'Advanced', description: 'Deep tech, edge cases, rapid fire.' },
    { id: 'Mixed', label: 'Mixed (Real Mode)', description: 'Unpredictable difficulty curve.' },
];

const StartInterview = () => {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [permissionStatus, setPermissionStatus] = useState('idle'); // idle, requesting, granted, denied
    const [permissionError, setPermissionError] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        type: '',
        difficulty: 'Intermediate',
        duration: '30 min',
        // Technical
        resume: null,
        techStack: '',
        experience: '',
        // Case Study fields removed
        // HR metadata
        jobRole: '',
        companyType: '',
        // GD
        gdTopic: '',
        gdRole: 'Neutral'
    });

    const [parsedSkills, setParsedSkills] = useState([]);
    const [isUploading, setIsUploading] = useState(false);

    const fileInputRef = useRef(null);

    const handleFileChange = async (e, field) => {
        const file = e.target.files[0];
        if (file) {
            setFormData({ ...formData, [field]: file });
            
            // Immediate upload for parsing feedback
            if (field === 'resume') {
                setIsUploading(true);
                setPermissionError(null);
                try {
                    const uploadForm = new FormData();
                    uploadForm.append('file', file);
                    const uploadRes = await uploadResume(uploadForm);
                    if (uploadRes?.data?.data) {
                        setParsedSkills(uploadRes.data.data.skills || []);
                    }
                } catch (err) {
                    console.error("Resume parsing error:", err);
                    setPermissionError("Failed to extract skills. You can still proceed.");
                } finally {
                    setIsUploading(false);
                }
            }
        }
    };

    const handleNext = () => {
        if (currentStep < 4) setCurrentStep(prev => prev + 1);
        else handleStartInterview();
    };

    const handleBack = () => {
        if (currentStep > 1) setCurrentStep(prev => prev - 1);
    };

    const handleStartInterview = async () => {
        // MCQ flow doesn't need camera/audio permissions
        if (formData.type === 'mcq') {
            startSession();
            return;
        }

        setPermissionStatus('requesting');
        setPermissionError(null);

        try {
            // Request permissions directly
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });

            // If successful, stop immediately (we just wanted permission granted)
            stream.getTracks().forEach(track => track.stop());

            setPermissionStatus('granted');

            // Proceed to API and Navigation
            setTimeout(() => {
                startSession();
            }, 1000);

        } catch (err) {
            console.error("Permission denied", err);
            let errorMessage = "Camera and Microphone access are required to proceed.";

            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                errorMessage = "Permission denied. Please click the lock icon in your address bar to allow access.";
            } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
                errorMessage = "No camera or microphone found. Please connect a device and try again.";
            } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
                errorMessage = "Camera or microphone is already in use by another application.";
            } else {
                errorMessage = `Access error: ${err.message || "Unknown error"}`;
            }

            setPermissionError(errorMessage);
            setPermissionStatus('denied');
        }
    };

    const startSession = async () => {
        setLoading(true);
        try {
            // Map form data to API payload
            // Note: Currently API expects specific fields. We'll map best effort.
            const payload = {
                type: formData.type, // Custom field, backend will map to jobRole if available
                jobRole: formData.jobRole || formData.type, // Fallback
                techStack: formData.techStack || 'General',
                difficulty: formData.difficulty,
                duration: formData.duration,
                focusArea: formData.type === 'technical' ? 'Technical HR' : 
                          formData.type === 'mcq' ? 'MCQ' : 
                          formData.type === 'hr' ? 'HR' : 
                          formData.type === 'gd' ? 'General' : 'General',
                // Add metadata for AI
                meta: {
                    experience: formData.experience,
                    companyType: formData.companyType,
                    gdRole: formData.gdRole,
                    hasResume: !!formData.resume,
                }
            };

            // If a resume file has been provided, upload it first
            try {
                if (formData.resume) {
                    const uploadForm = new FormData();
                    uploadForm.append('file', formData.resume);
                    const uploadRes = await uploadResume(uploadForm);
                    if (uploadRes && uploadRes.data && uploadRes.data.data && uploadRes.data.data._id) {
                        payload.resumeId = uploadRes.data.data._id;
                        if (uploadRes.data.data.skills) {
                            payload.parsedSkills = uploadRes.data.data.skills.join(',');
                        }
                    } else {
                        throw new Error("Resume upload succeeded but no ID returned from server.");
                    }
                } else if (['technical', 'mcq'].includes(formData.type)) {
                    throw new Error("Resume is required for this interview type.");
                }
            } catch (uploadErr) {
                // If it was already uploaded successfully during parsing, we might be able to skip 
                // but for simplicity we re-upload or use existing ID if we had stored it.
                console.error('Resume upload failed:', uploadErr);
                const errorMessage = uploadErr.response?.data?.message || uploadErr.message || "Failed to upload resume";
                setPermissionError(`Upload failed: ${errorMessage}`);
                setPermissionStatus('denied');
                setLoading(false);
                return;
            }

            const { data } = await startInterview(payload);
            const interviewRoute = formData.type === 'technical' ? '/technical-hr-interview' : '/interview';
            // note: mcq will reuse the general interview viewer
            navigate(`${interviewRoute}/${data._id}`);
        } catch (error) {
            console.error("Failed to start interview", error);
            const serverMessage = error.response?.data?.message || "Failed to start interview. Check console for details.";
            setPermissionError(serverMessage);
            setPermissionStatus('denied');
            setLoading(false);
        }
    };

    // --- Render Helpers ---

    const renderStep1 = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-right-8 duration-500">
            {interviewTypes.map((t) => (
                <button
                    key={t.id}
                    onClick={() => setFormData({ ...formData, type: t.id })}
                    className={`relative p-6 rounded-xl border text-left transition-all duration-300 group overflow-hidden ${formData.type === t.id
                        ? `${t.bg} ${t.border} shadow-lg shadow-${t.color.split(' ')[0].replace('text-', '')}/10`
                        : 'bg-subtle-bg hover:bg-subtle-bg/80 border-glass-border'
                        }`}
                >
                    <div className={`p-3 rounded-lg w-fit mb-4 transition-colors ${formData.type === t.id ? t.color.replace('text', 'bg').split(' ')[0] + '/20 ' + t.color : 'bg-subtle-bg text-text-secondary group-hover:text-text-primary'
                        }`}>
                        <t.icon size={24} className={formData.type === t.id ? t.color : ''} />
                    </div>

                    <h3 className={`text-lg font-semibold mb-2 transition-colors ${formData.type === t.id ? 'text-text-primary' : 'text-text-primary'}`}>
                        {t.label}
                    </h3>
                    <p className="text-sm text-text-secondary leading-relaxed font-light">
                        {t.description}
                    </p>

                    {formData.type === t.id && (
                        <div className="absolute top-4 right-4">
                            <div className="bg-primary-blue text-white p-1 rounded-full">
                                <Check size={14} />
                            </div>
                        </div>
                    )}
                </button>
            ))}
        </div>
    );

    const renderStep2 = () => (
        <div className="max-w-xl mx-auto space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
            <div className="space-y-4">
                <h3 className="text-xl font-medium text-text-primary">Select Difficulty Level</h3>
                <div className="grid grid-cols-1 gap-3">
                    {difficultyLevels.map((lvl) => (
                        <button
                            key={lvl.id}
                            onClick={() => setFormData({ ...formData, difficulty: lvl.id })}
                            className={`p-4 rounded-xl border flex items-center justify-between transition-all ${formData.difficulty === lvl.id
                                ? 'bg-primary-blue/10 border-primary-blue'
                                : 'bg-subtle-bg border-glass-border hover:bg-subtle-bg/80'
                                }`}
                        >
                            <div>
                                <h4 className={`font-medium ${formData.difficulty === lvl.id ? 'text-primary-blue' : 'text-text-primary'}`}>
                                    {lvl.label}
                                </h4>
                                <p className="text-xs text-text-secondary mt-1">{lvl.description}</p>
                            </div>
                            {formData.difficulty === lvl.id && <BarChart className="text-primary-blue" size={20} />}
                        </button>
                    ))}
                </div>
            </div>

            <div className="pt-4 border-t border-glass-border">
                <h3 className="text-xl font-medium text-text-primary mb-4">Duration</h3>
                <div className="flex gap-4">
                    {['1 min', '15 min', '30 min', '45 min', '60 min'].map((dur) => (
                        <button
                            key={dur}
                            onClick={() => setFormData({ ...formData, duration: dur })}
                            className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium border transition-all ${formData.duration === dur
                                ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500'
                                : 'bg-subtle-bg border-glass-border text-text-secondary hover:bg-subtle-bg/80'
                                }`}
                        >
                            {dur}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );

    const renderStep3 = () => (
        <div className="max-w-xl mx-auto animate-in fade-in slide-in-from-right-8 duration-500">
            {(formData.type === 'technical' || formData.type === 'mcq') && (
                <div className="space-y-6">
                    <div className="bg-emerald-500/5 border border-emerald-500/10 p-6 rounded-xl">
                        <label className="block text-sm font-medium text-emerald-600 dark:text-emerald-200 mb-4 flex items-center gap-2">
                            <Upload size={16} /> Upload Resume (Required)
                        </label>
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-emerald-500/20 hover:border-emerald-500/40 rounded-lg p-8 text-center cursor-pointer transition-colors bg-emerald-500/5 hover:bg-emerald-500/10"
                        >
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept=".pdf,.doc,.docx"
                                onChange={(e) => handleFileChange(e, 'resume')}
                            />
                            {formData.resume ? (
                                <div className="text-emerald-500 dark:text-emerald-300 flex items-center justify-center gap-2">
                                    <FileText size={20} />
                                    {formData.resume.name}
                                </div>
                            ) : (
                                <div className="text-text-secondary text-sm">
                                    <span className="text-emerald-500">Click to upload</span> or drag and drop PDF/DOC
                                </div>
                            )}
                        </div>
                        {isUploading && (
                            <div className="mt-4 flex items-center justify-center gap-2 text-primary-blue">
                                <Zap size={14} className="animate-pulse" />
                                <span className="text-xs font-medium">Extracting keywords...</span>
                            </div>
                        )}
                        {!isUploading && parsedSkills.length > 0 && (
                            <div className="mt-4">
                                <label className="block text-[10px] uppercase tracking-wider font-bold text-emerald-600 mb-2">Extracted Keywords</label>
                                <div className="flex flex-wrap gap-1.5">
                                    {parsedSkills.slice(0, 12).map((skill, idx) => (
                                        <span key={idx} className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-[10px] font-medium">
                                            {skill}
                                        </span>
                                    ))}
                                    {parsedSkills.length > 12 && <span className="text-[10px] text-emerald-400">+{parsedSkills.length - 12} more</span>}
                                </div>
                            </div>
                        )}
                        {!formData.resume && (
                            <p className="text-xs text-red-400 mt-2">Resume is required for Technical HR interviews</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">Preferred Technologies</label>
                        <input
                            type="text"
                            value={formData.techStack}
                            onChange={(e) => setFormData({ ...formData, techStack: e.target.value })}
                            placeholder="e.g. React, Node.js, Python..."
                            className="w-full bg-subtle-bg/50 border border-glass-border rounded-lg px-4 py-3 text-text-primary focus:outline-none focus:border-emerald-500/50"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">Years of Experience</label>
                        <input
                            type="number"
                            value={formData.experience}
                            onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                            placeholder="e.g. 2"
                            className="w-full bg-subtle-bg/50 border border-glass-border rounded-lg px-4 py-3 text-text-primary focus:outline-none focus:border-emerald-500/50"
                        />
                    </div>
                </div>
            )}





            {formData.type === 'hr' && (
                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">Target Job Role</label>
                        <input
                            type="text"
                            value={formData.jobRole}
                            onChange={(e) => setFormData({ ...formData, jobRole: e.target.value })}
                            placeholder="e.g. Product Manager, Software Engineer..."
                            className="w-full bg-subtle-bg/50 border border-glass-border rounded-lg px-4 py-3 text-text-primary focus:outline-none focus:border-purple-500/50"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">Company Type</label>
                        <select
                            value={formData.companyType}
                            onChange={(e) => setFormData({ ...formData, companyType: e.target.value })}
                            className="w-full bg-subtle-bg/50 border border-glass-border rounded-lg px-4 py-3 text-text-primary focus:outline-none focus:border-purple-500/50"
                        >
                            <option value="">Select Type...</option>
                            <option value="Startup">Early Stage Startup</option>
                            <option value="Scaleup">High Growth Scaleup</option>
                            <option value="Corporate">Large Corporate</option>
                            <option value="MNC">MNC / FAANG</option>
                        </select>
                    </div>
                </div>
            )}

            {formData.type === 'gd' && (
                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">Discussion Topic (Optional)</label>
                        <input
                            type="text"
                            value={formData.gdTopic}
                            onChange={(e) => setFormData({ ...formData, gdTopic: e.target.value })}
                            placeholder="e.g. AI Ethics, Remote Work..."
                            className="w-full bg-subtle-bg/50 border border-glass-border rounded-lg px-4 py-3 text-text-primary focus:outline-none focus:border-orange-500/50"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">Your Role</label>
                        <div className="flex gap-4">
                            {['Leader', 'Neutral', 'Observer'].map(role => (
                                <button
                                    key={role}
                                    onClick={() => setFormData({ ...formData, gdRole: role })}
                                    className={`flex-1 py-3 rounded-lg text-sm font-medium border transition-all ${formData.gdRole === role
                                        ? 'bg-orange-500/10 border-orange-500 text-orange-500'
                                        : 'bg-subtle-bg border-glass-border text-text-secondary hover:bg-subtle-bg/80'
                                        }`}
                                >
                                    {role}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );

    const renderStep4 = () => (
        <div className="max-w-md mx-auto py-4 animate-in fade-in slide-in-from-right-8 duration-500">
            <h3 className="text-xl font-bold text-text-primary mb-6 text-center">Ready to Start?</h3>

            <div className="bg-card-bg/50 rounded-2xl p-6 mb-8 text-left space-y-4 border border-glass-border relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary-blue/5 rounded-full blur-2xl -mr-10 -mt-10" />

                <div className="flex justify-between items-center py-2 border-b border-glass-border relative z-10">
                    <span className="text-text-secondary">Interview Mode</span>
                    <span className="text-text-primary font-medium flex items-center gap-2">
                        {formData.type === 'technical' && <Code size={16} className="text-blue-500" />}
                        {formData.type === 'hr' && <Users size={16} className="text-purple-500" />}
                        {formData.type === 'mcq' && <BarChart size={16} className="text-blue-500" />}
                        <span className="capitalize">{interviewTypes.find(t => t.id === formData.type)?.label}</span>
                    </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-glass-border relative z-10">
                    <span className="text-text-secondary">Difficulty</span>
                    <div className="px-2 py-1 rounded bg-subtle-bg text-text-primary text-sm font-medium border border-glass-border">
                        {formData.difficulty}
                    </div>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-glass-border relative z-10">
                    <span className="text-text-secondary">Duration</span>
                    <span className="text-text-primary font-medium flex items-center gap-1">
                        <Clock size={14} className="text-emerald-500" />
                        {formData.duration}
                    </span>
                </div>
                <div className="flex justify-between items-center py-2 relative z-10">
                    <span className="text-text-secondary">AI Model</span>
                    <span className="text-primary-blue font-medium text-sm bg-primary-blue/10 px-2 py-1 rounded">Real-Time Adaptive</span>
                </div>
                {parsedSkills.length > 0 && (
                <div className="pt-2 border-t border-glass-border relative z-10">
                    <span className="text-[10px] uppercase font-bold text-text-secondary block mb-2">Focus Skills</span>
                    <div className="flex flex-wrap gap-1.5">
                        {parsedSkills.slice(0, 8).map((skill, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 text-[10px]">
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>
                )}
            </div>

            <div className="bg-subtle-bg/50 border border-glass-border rounded-xl p-4 flex gap-3 items-start mb-6">
                <Shield size={18} className="text-text-secondary mt-0.5" />
                <p className="text-sm text-text-secondary leading-relaxed">
                    Privacy First: Your camera and microphone will only be active during the interview session.
                </p>
            </div>
        </div>
    );

    return (
        <div className="h-full w-full flex flex-col overflow-hidden p-4">
            <div className="w-full max-w-5xl mx-auto flex flex-col h-full">
                <header className="shrink-0 mb-4 text-center">
                    <h1 className="text-2xl font-bold text-text-primary mb-1">
                        Configure Interview
                    </h1>
                    <p className="text-text-secondary text-sm">Customize your AI interview session</p>
                </header>

                {/* Stepper */}
                <div className="shrink-0 flex items-center justify-center mb-6 relative px-10">
                    <div className="hidden md:block absolute top-[20px] left-[20%] right-[20%] h-[2px] bg-subtle-bg -z-10" />
                    <div className="flex justify-between w-full max-w-2xl">
                        {steps.map((step) => (
                            <div key={step.id} className="flex flex-col items-center group">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 z-10 ${currentStep >= step.id
                                    ? 'bg-primary-blue border-primary-blue text-white shadow-lg shadow-blue-500/30'
                                    : 'bg-card-bg border-subtle-bg text-text-secondary'
                                    }`}>
                                    {currentStep > step.id ? <Check size={16} /> : <span className="text-xs">{step.id}</span>}
                                </div>
                                <span className={`mt-2 text-[10px] md:text-xs font-medium transition-colors ${currentStep >= step.id ? 'text-text-primary' : 'text-text-secondary'
                                    }`}>
                                    {step.title}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Content Area */}
                <AnimatePresence mode="wait">
                    <GlassCard className="flex-1 flex flex-col relative overflow-hidden min-h-0">
                        {/* Permission Overlay */}
                        {permissionStatus !== 'idle' && (
                            <motion.div
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="absolute inset-0 z-50 bg-slate-900/90 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-8 text-center"
                            >
                                {permissionStatus === 'requesting' && (
                                    <>
                                        <div className="w-16 h-16 rounded-full bg-primary-blue/20 flex items-center justify-center mb-6 animate-pulse">
                                            <div className="w-12 h-12 rounded-full bg-primary-blue/40 flex items-center justify-center">
                                                <Zap className="text-primary-blue" size={24} />
                                            </div>
                                        </div>
                                        <h3 className="text-2xl font-bold text-white mb-2">Requesting Access</h3>
                                        <p className="text-slate-400 max-w-md">
                                            Please allow camera and microphone access when prompted by your browser to start the session.
                                        </p>
                                    </>
                                )}
                                {permissionStatus === 'granted' && (
                                    <>
                                        <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-6">
                                            <Check className="text-emerald-500" size={32} />
                                        </div>
                                        <h3 className="text-2xl font-bold text-white mb-2">Access Granted</h3>
                                        <p className="text-emerald-400">Starting environment...</p>
                                    </>
                                )}
                                {permissionStatus === 'denied' && (
                                    <>
                                        <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-6">
                                            <AlertTriangle className="text-red-500" size={32} />
                                        </div>
                                        <h3 className="text-2xl font-bold text-white mb-2">Access Denied</h3>
                                        <p className="text-red-400 max-w-md mb-6">
                                            {permissionError || "Camera and Microphone access are required to proceed. Please check your browser permissions."}
                                        </p>
                                        <div className="flex gap-4">
                                            <Button variant="ghost" onClick={() => setPermissionStatus('idle')}>
                                                Cancel
                                            </Button>
                                            <Button variant="primary" onClick={handleStartInterview}>
                                                Try Again
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </motion.div>
                        )}

                        <div className="flex-1 overflow-y-auto px-1 custom-scrollbar">
                            {currentStep === 1 && renderStep1()}
                            {currentStep === 2 && renderStep2()}
                            {currentStep === 3 && renderStep3()}
                            {currentStep === 4 && renderStep4()}
                        </div>

                        <div className="shrink-0 flex justify-between mt-4 pt-4 border-t border-glass-border">
                            <Button
                                variant="ghost"
                                onClick={handleBack}
                                disabled={currentStep === 1}
                                className={`flex items-center gap-2 ${currentStep === 1 ? 'invisible' : 'text-text-secondary hover:text-text-primary'}`}
                            >
                                <ChevronLeft size={18} /> Back
                            </Button>

                            <Button
                                onClick={handleNext}
                                disabled={
                                    (currentStep === 1 && !formData.type) ||
                                    (currentStep === 3 && (['technical','mcq'].includes(formData.type) && !formData.resume))
                                }
                                variant="primary"
                                className="px-8 flex items-center gap-2"
                            >
                                {currentStep === 4 ? (loading ? 'Initializing...' : 'Start Interview') : 'Next Step'}
                                {!loading && currentStep !== 4 && <ChevronRight size={18} />}
                            </Button>
                        </div>
                    </GlassCard>
                </AnimatePresence>
            </div>
        </div>
    );
};

export default StartInterview;
