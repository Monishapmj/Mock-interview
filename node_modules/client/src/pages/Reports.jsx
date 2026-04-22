import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FileText,
    Calendar,
    Clock,
    ChevronDown,
    ChevronUp,
    Download,
    Award,
    CheckCircle,
    XCircle,
    BrainCircuit,
    Trash2,
    Mail
} from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { getHistory, deleteInterview, sendReportEmail, reviewIncompleteInterview } from '../services/api';
import Button from '../components/ui/Button';
import GlassCard from '../components/ui/GlassCard';
import Modal from '../components/ui/Modal';

const Reports = () => {
    const [interviews, setInterviews] = useState([]);
    const [expandedId, setExpandedId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'alert', onConfirm: null });
    const reportRef = useRef(null); // Ref for PDF generation content

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const { data } = await getHistory();
            setInterviews(data);
        } catch (error) {
            console.error("Failed to fetch history:", error);
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = (id) => {
        setExpandedId(expandedId === id ? null : id);
    };

    const handleDelete = async (e, id) => {
        e.stopPropagation(); // Prevent toggling accordion
        setModal({
            isOpen: true,
            title: 'Delete Interview',
            message: 'Are you sure you want to delete this interview history? This action cannot be undone.',
            type: 'confirm',
            onConfirm: async () => {
                try {
                    await deleteInterview(id);
                    setInterviews(prev => prev.filter(i => i._id !== id));
                    setModal(prev => ({ ...prev, isOpen: false }));
                } catch (error) {
                    console.error("Failed to delete interview:", error);
                    setModal({
                        isOpen: true,
                        title: 'Error',
                        message: 'Failed to delete interview. Please try again.',
                        type: 'error'
                    });
                }
            }
        });
    };

    const generatePDF = async (interview) => {
        try {
            let element = document.getElementById(`report-content-${interview._id}`);

            // If not expanded, expand first so the hidden container is rendered
            if (!element) {
                setExpandedId(interview._id);
                // Wait for DOM to render (includes animation); increase timeout and use multiple checks
                await new Promise(resolve => setTimeout(resolve, 600));
                element = document.getElementById(`report-content-${interview._id}`);
                // If still not found, abort
                if (!element) {
                    console.error('Report element not available for PDF generation');
                    setModal({
                        isOpen: true,
                        title: 'PDF Error',
                        message: 'Report content not found. Please try again.',
                        type: 'error'
                    });
                    return;
                }
            }

            // Ensure element has content and dimensions
            if (element.offsetHeight === 0) {
                console.error('Report element has no height');
                alert('Failed to generate PDF: Report content is empty. Please try again.');
                return;
            }

            console.log('Starting PDF generation for element:', element);

            // Use html2canvas with error handling
            const canvas = await html2canvas(element, {
                scale: 2, // Reduce scale for better performance
                backgroundColor: "#ffffff",
                useCORS: true,
                allowTaint: false,
                logging: false,
            });

            if (!canvas || canvas.width === 0 || canvas.height === 0) {
                console.error('Canvas generation failed');
                alert('Failed to generate PDF: Canvas creation failed. Please try again.');
                return;
            }

            console.log('Canvas created:', canvas.width, 'x', canvas.height);

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            // If content fits one page, add directly
            if (pdfHeight <= pdf.internal.pageSize.getHeight()) {
                pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            } else {
                // Multi-page support
                const pageHeight = pdf.internal.pageSize.getHeight();
                let remainingHeight = canvas.height;
                let position = 0;
                while (remainingHeight > 0) {
                    const canvasPage = document.createElement('canvas');
                    canvasPage.width = canvas.width;
                    canvasPage.height = Math.min(remainingHeight, Math.floor(canvas.width * (pageHeight / pdfWidth)));
                    const ctx = canvasPage.getContext('2d');
                    ctx.drawImage(canvas, 0, position, canvas.width, canvasPage.height, 0, 0, canvasPage.width, canvasPage.height);
                    const pageData = canvasPage.toDataURL('image/png');
                    const pagePdfHeight = (canvasPage.height * pdfWidth) / canvas.width;
                    pdf.addImage(pageData, 'PNG', 0, 0, pdfWidth, pagePdfHeight);
                    remainingHeight -= canvasPage.height;
                    position += canvasPage.height;
                    if (remainingHeight > 0) pdf.addPage();
                }
            }

            const fileName = `Interview_Report_${interview.jobRole}_${new Date(interview.createdAt).toLocaleDateString().replace(/\//g, '-')}.pdf`;
            pdf.save(fileName);
            console.log('PDF saved successfully:', fileName);

        } catch (error) {
            console.error('PDF generation failed:', error);
            setModal({
                isOpen: true,
                title: 'Export Error',
                message: 'Failed to generate PDF. Please try again.',
                type: 'error'
            });
        }
    };

    // Helper to format date
    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (loading) {
        return <div className="p-8 text-center text-text-secondary">Loading reports...</div>;
    }

    return (
        <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
            <div className="max-w-5xl mx-auto space-y-8 pb-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-text-primary mb-2">Performance Reports</h1>
                        <p className="text-text-secondary">Detailed analysis of your past interview sessions.</p>
                    </div>
                    <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20">
                        <BrainCircuit className="text-primary-blue" size={24} />
                    </div>
                </div>

                <div className="space-y-4">
                    {interviews.length === 0 ? (
                        <GlassCard className="p-8 text-center">
                            <p className="text-text-secondary">No interviews completed yet.</p>
                        </GlassCard>
                    ) : (
                        interviews.map((interview) => (
                            <div key={interview._id} className="bg-card-bg border border-glass-border rounded-2xl overflow-hidden shadow-lg transition-all hover:border-text-secondary/20 duration-300">
                                {/* Header Row */}
                                <div
                                    className="p-6 flex items-center justify-between cursor-pointer bg-gradient-to-r from-card-bg to-subtle-bg/50 hover:to-subtle-bg transition-colors duration-300"
                                    onClick={() => toggleExpand(interview._id)}
                                >
                                    <div className="flex items-center gap-6">
                                        <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${interview.overallScore >= 70 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                            interview.overallScore >= 40 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                                                'bg-red-500/10 text-red-500 border border-red-500/20'
                                            }`}>
                                            {Math.round(interview.overallScore || 0)}
                                        </div>

                                        <div>
                                            <h3 className="text-lg font-bold text-text-primary mb-1">{interview.jobRole}</h3>
                                            <div className="flex items-center gap-4 text-xs text-text-secondary">
                                                <span className="flex items-center gap-1.5"><Calendar size={12} /> {formatDate(interview.createdAt)}</span>
                                                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-subtle-bg border border-glass-border">{interview.techStack}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        {interview.status !== 'completed' && (
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={async (e) => {
                                                    e.stopPropagation();
                                                    setModal({
                                                        isOpen: true,
                                                        title: 'Review Interview',
                                                        message: 'This interview is not completed. Do you want to review and score it based on the questions already answered?',
                                                        type: 'confirm',
                                                        onConfirm: async () => {
                                                            try {
                                                                await reviewIncompleteInterview(interview._id);
                                                                fetchHistory();
                                                                setModal({
                                                                    isOpen: true,
                                                                    title: 'Success',
                                                                    message: 'Interview reviewed and scored successfully!',
                                                                    type: 'success'
                                                                });
                                                            } catch (err) {
                                                                console.error("Failed to review interview:", err);
                                                                setModal({
                                                                    isOpen: true,
                                                                    title: 'Error',
                                                                    message: 'Failed to review interview. Please try again.',
                                                                    type: 'error'
                                                                });
                                                            }
                                                        }
                                                    });
                                                }}
                                                className="px-3 py-1 text-xs h-auto"
                                            >
                                                Review & Score
                                            </Button>
                                        )}
                                        {interview.status === 'completed' && (
                                            <button
                                                type="button"
                                                onPointerDown={(e) => e.stopPropagation()}
                                                onMouseDown={(e) => e.stopPropagation()}
                                                onTouchStart={(e) => e.stopPropagation()}
                                                onClick={async (e) => {
                                                    e.stopPropagation();
                                                    try {
                                                        await sendReportEmail(interview._id);
                                                        setModal({
                                                            isOpen: true,
                                                            title: 'Email Sent',
                                                            message: 'Report sent successfully to your registered email!',
                                                            type: 'success'
                                                        });
                                                    } catch (error) {
                                                        console.error('Failed to send report:', error);
                                                        setModal({
                                                            isOpen: true,
                                                            title: 'Error',
                                                            message: 'Failed to send report via email. Please check your connection.',
                                                            type: 'error'
                                                        });
                                                    }
                                                }}
                                                className="p-2 hover:bg-blue-500/10 rounded-lg text-text-secondary hover:text-primary-blue transition-colors"
                                                title="Send Report via Email"
                                            >
                                                <Mail size={20} />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onPointerDown={(e) => e.stopPropagation()}
                                            onMouseDown={(e) => e.stopPropagation()}
                                            onTouchStart={(e) => e.stopPropagation()}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                generatePDF(interview);
                                            }}
                                            className="p-2 hover:bg-subtle-bg rounded-lg text-text-secondary hover:text-text-primary transition-colors"
                                            title="Download PDF"
                                        >
                                            <Download size={20} />
                                        </button>
                                        <button
                                            type="button"
                                            onPointerDown={(e) => e.stopPropagation()}
                                            onMouseDown={(e) => e.stopPropagation()}
                                            onTouchStart={(e) => e.stopPropagation()}
                                            onClick={(e) => handleDelete(e, interview._id)}
                                            className="p-2 hover:bg-red-500/10 rounded-lg text-text-secondary hover:text-red-500 transition-colors"
                                            title="Delete Interview"
                                        >
                                            <Trash2 size={20} />
                                        </button>
                                        {expandedId === interview._id ? <ChevronUp size={20} className="text-text-secondary" /> : <ChevronDown size={20} className="text-text-secondary" />}
                                    </div>
                                </div>

                                {/* Expandable Content */}
                                <AnimatePresence>
                                    {expandedId === interview._id && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.3 }}
                                            className="border-t border-glass-border bg-subtle-bg/10"
                                        >
                                            <div className="p-6 space-y-6">
                                                {/* Summary Section */}
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                                                    <div className="bg-card-bg/50 p-4 rounded-xl border border-glass-border border-r-4 border-r-blue-500">
                                                        <p className="text-xs text-text-secondary uppercase tracking-wider mb-1">Focus Area</p>
                                                        <p className="font-semibold text-text-primary">{interview.focusArea || "General"}</p>
                                                    </div>
                                                    <div className="bg-card-bg/50 p-4 rounded-xl border border-glass-border border-r-4 border-r-purple-500">
                                                        <p className="text-xs text-text-secondary uppercase tracking-wider mb-1">Duration</p>
                                                        <p className="font-semibold text-text-primary">{interview.duration || 15} mins</p>
                                                    </div>
                                                    <div className="bg-card-bg/50 p-4 rounded-xl border border-glass-border border-r-4 border-r-emerald-500">
                                                        <p className="text-xs text-text-secondary uppercase tracking-wider mb-1">Status</p>
                                                        <p className="font-semibold text-emerald-500 uppercase">{interview.status}</p>
                                                    </div>
                                                </div>

                                                {/* Questions List */}
                                                <div className="space-y-6">
                                                    <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wide border-b border-glass-border pb-2">Question Analysis</h4>
                                                    {interview.questions.map((q, idx) => (
                                                        <div key={idx} className="bg-card-bg rounded-xl p-5 border border-glass-border shadow-sm">
                                                            <div className="flex justify-between items-start mb-4">
                                                                <div className="flex gap-3">
                                                                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-subtle-bg flex items-center justify-center text-xs font-bold text-text-secondary">{idx + 1}</span>
                                                                    <p className="font-medium text-text-primary leading-relaxed">{q.question}</p>
                                                                </div>
                                                                <div className={`px-2 py-1 rounded text-xs font-bold ${(q.rating || 0) >= 8 ? 'bg-emerald-500/10 text-emerald-500' :
                                                                    (q.rating || 0) >= 5 ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400' : 'bg-red-500/10 text-red-500'
                                                                    }`}>
                                                                    {q.rating || 0}/10
                                                                </div>
                                                            </div>

                                                            <div className="ml-9 space-y-4">
                                                                <div>
                                                                    <p className="text-xs text-text-secondary mb-1">Your Answer:</p>
                                                                    <p className="text-sm text-text-primary bg-subtle-bg/30 p-3 rounded-lg border border-glass-border font-mono">
                                                                        {q.userAnswer || <span className="text-text-secondary italic">No answer provided</span>}
                                                                    </p>
                                                                </div>
                                                                <div>
                                                                    <p className="text-xs text-blue-500/80 mb-1 flex items-center gap-1"><BrainCircuit size={12} /> AI Feedback:</p>
                                                                    <p className="text-sm text-text-primary bg-blue-500/5 p-3 rounded-lg border border-blue-500/10">
                                                                        {q.aiFeedback}
                                                                    </p>
                                                                </div>

                                                                {q.flaws && q.flaws.length > 0 && (
                                                                    <div>
                                                                        <p className="text-xs text-red-500/80 mb-1 flex items-center gap-1"><XCircle size={12} /> Areas for Improvement:</p>
                                                                        <ul className="text-sm text-text-primary bg-red-500/5 p-3 rounded-lg border border-red-500/10 list-disc list-inside space-y-1">
                                                                            {q.flaws.map((flaw, fIdx) => (
                                                                                <li key={fIdx}>{flaw}</li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Hidden PDF Container (rendered only for export) */}
                                            <div id={`report-content-${interview._id}`} style={{
                                                position: 'fixed',
                                                top: '-9999px',
                                                left: '-9999px',
                                                width: '800px',
                                                backgroundColor: '#ffffff',
                                                color: '#0f172a',
                                                padding: '48px',
                                                fontFamily: 'sans-serif'
                                            }}>
                                                <div style={{
                                                    borderBottom: '2px solid #0f172a',
                                                    paddingBottom: '24px',
                                                    marginBottom: '32px',
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'flex-end'
                                                }}>
                                                    <div>
                                                        <h1 style={{
                                                            fontSize: '36px',
                                                            fontWeight: 'bold',
                                                            color: '#0f172a',
                                                            marginBottom: '8px'
                                                        }}>Interview Report</h1>
                                                        <p style={{ color: '#64748b' }}>AI Mock Interview Platform</p>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <p style={{
                                                            fontSize: '24px',
                                                            fontWeight: 'bold',
                                                            color: '#2563eb'
                                                        }}>{interview.jobRole}</p>
                                                        <p style={{
                                                            fontSize: '14px',
                                                            color: '#64748b'
                                                        }}>{formatDate(interview.createdAt)}</p>
                                                    </div>
                                                </div>

                                                <div style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(4, 1fr)',
                                                    gap: '24px',
                                                    marginBottom: '40px'
                                                }}>
                                                    <div style={{
                                                        padding: '16px',
                                                        backgroundColor: '#f8fafc',
                                                        borderRadius: '8px',
                                                        border: '1px solid #e2e8f0'
                                                    }}>
                                                        <p style={{
                                                            fontSize: '12px',
                                                            fontWeight: 'bold',
                                                            color: '#94a3b8',
                                                            textTransform: 'uppercase'
                                                        }}>Overall Score</p>
                                                        <p style={{
                                                            fontSize: '30px',
                                                            fontWeight: 'bold',
                                                            color: '#0f172a'
                                                        }}>{Math.round(interview.overallScore || 0)}<span style={{
                                                            fontSize: '18px',
                                                            color: '#94a3b8'
                                                        }}>/100</span></p>
                                                    </div>
                                                    <div style={{
                                                        padding: '16px',
                                                        backgroundColor: '#f8fafc',
                                                        borderRadius: '8px',
                                                        border: '1px solid #e2e8f0'
                                                    }}>
                                                        <p style={{
                                                            fontSize: '12px',
                                                            fontWeight: 'bold',
                                                            color: '#94a3b8',
                                                            textTransform: 'uppercase'
                                                        }}>Tech Stack</p>
                                                        <p style={{
                                                            fontSize: '18px',
                                                            fontWeight: 'bold',
                                                            color: '#0f172a'
                                                        }}>{interview.techStack}</p>
                                                    </div>
                                                    <div style={{
                                                        padding: '16px',
                                                        backgroundColor: '#f8fafc',
                                                        borderRadius: '8px',
                                                        border: '1px solid #e2e8f0'
                                                    }}>
                                                        <p style={{
                                                            fontSize: '12px',
                                                            fontWeight: 'bold',
                                                            color: '#94a3b8',
                                                            textTransform: 'uppercase'
                                                        }}>Difficulty</p>
                                                        <p style={{
                                                            fontSize: '18px',
                                                            fontWeight: 'bold',
                                                            color: '#0f172a'
                                                        }}>{interview.difficulty}</p>
                                                    </div>
                                                    <div style={{
                                                        padding: '16px',
                                                        backgroundColor: '#f8fafc',
                                                        borderRadius: '8px',
                                                        border: '1px solid #e2e8f0'
                                                    }}>
                                                        <p style={{
                                                            fontSize: '12px',
                                                            fontWeight: 'bold',
                                                            color: '#94a3b8',
                                                            textTransform: 'uppercase'
                                                        }}>Questions</p>
                                                        <p style={{
                                                            fontSize: '18px',
                                                            fontWeight: 'bold',
                                                            color: '#0f172a'
                                                        }}>{interview.questions.length}</p>
                                                    </div>
                                                </div>

                                                <div style={{ marginBottom: '32px' }}>
                                                    <h2 style={{
                                                        fontSize: '20px',
                                                        fontWeight: 'bold',
                                                        color: '#0f172a',
                                                        borderBottom: '1px solid #e2e8f0',
                                                        paddingBottom: '8px'
                                                    }}>Detailed Analysis</h2>
                                                    {interview.questions.map((q, idx) => (
                                                        <div key={idx} style={{
                                                            pageBreakInside: 'avoid',
                                                            marginTop: '32px'
                                                        }}>
                                                            <div style={{
                                                                display: 'flex',
                                                                justifyContent: 'space-between',
                                                                alignItems: 'baseline',
                                                                marginBottom: '8px'
                                                            }}>
                                                                <h3 style={{
                                                                    fontWeight: 'bold',
                                                                    fontSize: '18px',
                                                                    color: '#1e293b'
                                                                }}>Question {idx + 1}</h3>
                                                                <span style={{
                                                                    fontSize: '14px',
                                                                    fontWeight: 'bold',
                                                                    backgroundColor: '#f1f5f9',
                                                                    padding: '4px 8px',
                                                                    borderRadius: '4px',
                                                                    color: '#475569'
                                                                }}>Score: {q.rating}/10</span>
                                                            </div>
                                                            <p style={{
                                                                color: '#334155',
                                                                fontStyle: 'italic',
                                                                marginBottom: '16px',
                                                                backgroundColor: '#f8fafc',
                                                                padding: '12px',
                                                                borderRadius: '4px',
                                                                borderLeft: '4px solid #cbd5e1'
                                                            }}>{q.question}</p>

                                                            <div style={{ marginBottom: '16px' }}>
                                                                <p style={{
                                                                    fontSize: '12px',
                                                                    fontWeight: 'bold',
                                                                    color: '#94a3b8',
                                                                    textTransform: 'uppercase',
                                                                    marginBottom: '4px'
                                                                }}>Your Answer</p>
                                                                <p style={{
                                                                    fontSize: '14px',
                                                                    color: '#475569',
                                                                    fontFamily: 'monospace',
                                                                    backgroundColor: '#ffffff',
                                                                    border: '1px solid #e2e8f0',
                                                                    padding: '12px',
                                                                    borderRadius: '4px'
                                                                }}>{q.userAnswer || "No answer"}</p>
                                                            </div>

                                                            <div>
                                                                <p style={{
                                                                    fontSize: '12px',
                                                                    fontWeight: 'bold',
                                                                    color: '#3b82f6',
                                                                    textTransform: 'uppercase',
                                                                    marginBottom: '4px'
                                                                }}>AI Feedback</p>
                                                                <p style={{
                                                                    fontSize: '14px',
                                                                    color: '#1e293b',
                                                                    lineHeight: '1.5'
                                                                }}>{q.aiFeedback}</p>
                                                            </div>
                                                            <div style={{
                                                                margin: '24px 0',
                                                                borderBottom: '1px solid #f1f5f9'
                                                            }}></div>
                                                        </div>
                                                    ))}
                                                </div>

                                                <div style={{
                                                    marginTop: '48px',
                                                    textAlign: 'center',
                                                    fontSize: '12px',
                                                    color: '#94a3b8',
                                                    paddingTop: '32px',
                                                    borderTop: '1px solid #e2e8f0'
                                                }}>
                                                    Generated by AI Mock Interviewer • {new Date().getFullYear()}
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <Modal 
                {...modal} 
                onClose={() => setModal(prev => ({ ...prev, isOpen: false }))} 
            />
        </div >
    );
};


export default Reports;
