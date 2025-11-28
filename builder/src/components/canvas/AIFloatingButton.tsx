import React, { useState } from 'react';
import { Wand2 } from 'lucide-react';
import { AIChatPopover } from './AIChatPopover';

export const AIFloatingButton: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <AIChatPopover isOpen={isOpen} onClose={() => setIsOpen(false)} />

            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`absolute bottom-6 right-6 z-50 flex items-center justify-center w-12 h-12 bg-white dark:bg-zinc-800 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 border border-zinc-200 dark:border-zinc-700 group ${isOpen ? 'ring-2 ring-fuchsia-500 ring-offset-2 dark:ring-offset-zinc-900' : ''}`}
                aria-label="AI Assistant"
            >
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-fuchsia-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                <Wand2 className={`w-5 h-5 text-zinc-700 dark:text-zinc-300 transition-transform duration-200 ${isOpen ? 'rotate-12 scale-110' : ''}`} />
                <span className="absolute right-full mr-3 px-2 py-1 bg-zinc-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none">
                    AI Assistant
                </span>
            </button>
        </>
    );
};
