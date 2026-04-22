import React from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";

const SecureBadge = () => {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full w-fit mx-auto"
        >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-emerald-200 font-medium">
                Secure Session: Audio & Video is encrypted
            </span>
        </motion.div>
    );
};

export default SecureBadge;
