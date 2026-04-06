import React from "react";
import { cn } from "../../utils/cn";

const Input = ({ label, icon: Icon, error, className, ...props }) => {
    return (
        <div className="w-full flex flex-col gap-2">
            {label && <label className="text-sm font-medium text-gray-300 ml-1">{label}</label>}
            <div className="relative group">
                {Icon && (
                    <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-blue transition-colors w-5 h-5" />
                )}
                <input
                    className={cn(
                        "input-field",
                        Icon && "!pl-14",
                        error && "border-red-500/50 focus:border-red-500 focus:ring-red-500/20",
                        className
                    )}
                    {...props}
                />
            </div>
            {error && <p className="text-red-400 text-xs ml-1 font-medium">{error}</p>}
        </div>
    );
};

export default Input;
