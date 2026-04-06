import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../utils/cn";
import { Loader2 } from "lucide-react";

const variants = {
    primary: "bg-primary-blue hover:bg-primary-dark shadow-lg shadow-blue-900/20 text-white border-none",
    secondary: "bg-subtle-bg hover:bg-subtle-bg/80 text-text-primary border border-glass-border",
    ghost: "bg-transparent hover:bg-subtle-bg/50 text-text-secondary hover:text-text-primary",
    danger: "bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 hover:border-red-500/50",
};

const Button = ({ children, variant = "primary", size = "md", className, isLoading, disabled, ...props }) => {
    const sizes = {
        sm: "px-3 py-1.5 text-sm",
        md: "px-6 py-3 text-base",
        lg: "px-8 py-4 text-lg",
    };

    return (
        <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={cn(
                "relative rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
                variants[variant],
                sizes[size],
                className
            )}
            disabled={disabled || isLoading}
            {...props}
        >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {children}
        </motion.button>
    );
};

export default Button;
