import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, HelpCircle, CheckCircle2 } from 'lucide-react';
import Button from './Button';
import GlassCard from './GlassCard';

const Modal = ({ 
    isOpen, 
    onClose, 
    onConfirm, 
    title, 
    message, 
    type = 'confirm', // 'alert' | 'confirm' | 'success' | 'error'
    confirmText = 'Confirm',
    cancelText = 'Cancel'
}) => {
    if (!isOpen) return null;

    const getIcon = () => {
        switch (type) {
            case 'success': return <CheckCircle2 className="text-emerald-500" size={32} />;
            case 'error': return <AlertCircle className="text-red-500" size={32} />;
            case 'confirm': return <HelpCircle className="text-blue-500" size={32} />;
            default: return <AlertCircle className="text-yellow-500" size={32} />;
        }
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    onClick={onClose}
                />

                {/* Modal Content */}
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className="relative w-full max-w-md z-10"
                >
                    <GlassCard className="p-6 border-2 border-white/10 shadow-2xl overflow-hidden relative">
                        <button 
                            onClick={onClose}
                            className="absolute top-4 right-4 p-1 hover:bg-white/10 rounded-full transition-colors text-text-secondary"
                        >
                            <X size={20} />
                        </button>

                        <div className="flex flex-col items-center text-center">
                            <div className="mb-4 p-3 bg-white/5 rounded-full ring-8 ring-white/5">
                                {getIcon()}
                            </div>
                            
                            <h3 className="text-xl font-bold text-text-primary mb-2">
                                {title}
                            </h3>
                            
                            <p className="text-text-secondary mb-8 leading-relaxed">
                                {message}
                            </p>

                            <div className="flex items-center gap-3 w-full">
                                {type === 'confirm' && (
                                    <Button 
                                        variant="secondary" 
                                        onClick={onClose}
                                        className="flex-1"
                                    >
                                        {cancelText}
                                    </Button>
                                )}
                                <Button 
                                    variant="primary" 
                                    onClick={onConfirm || onClose}
                                    className="flex-1"
                                >
                                    {type === 'confirm' ? confirmText : 'OK'}
                                </Button>
                            </div>
                        </div>
                    </GlassCard>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default Modal;
