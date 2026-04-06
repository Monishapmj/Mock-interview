import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

const GlassCard = ({ children, className, ...props }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className={cn(
                "glass-panel rounded-2xl p-8 relative overflow-hidden",
                className
            )}
            {...props}
        >
            {/* Subtle top sheen */}
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            {children}
        </motion.div>
    );
};

export default GlassCard;
