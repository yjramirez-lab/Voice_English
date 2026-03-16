"use client";

import React, { useEffect, useState } from 'react';

interface WhisperCoachProps {
    lastHumanInputTime: number;
    isActive: boolean;
}

/**
 * WhisperCoach: Provides subtle real-time AI suggestions during voice simulations.
 */
export const WhisperCoach: React.FC<WhisperCoachProps> = ({ lastHumanInputTime, isActive }) => {
    const [suggestion, setSuggestion] = useState<string | null>(null);

    useEffect(() => {
        if (!isActive) return;

        const checkInterval = setInterval(() => {
            const now = Date.now();
            const silenceDuration = now - lastHumanInputTime;

            if (silenceDuration > 4000) {
                // Suggestion logic based on context (mock for now)
                setSuggestion("Try using 'Core Scalability' to address her concerns...");
            } else if (silenceDuration < 1000) {
                setSuggestion(null);
            }
        }, 1000);

        return () => clearInterval(checkInterval);
    }, [lastHumanInputTime, isActive]);

    if (!suggestion) return null;

    return (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-2">
            <div className="bg-accent/10 backdrop-blur-md border border-accent/30 px-4 py-2 rounded-2xl flex items-center gap-2">
                <span className="material-symbols-outlined text-accent text-sm animate-pulse">psychology</span>
                <p className="text-[10px] font-black text-accent uppercase tracking-widest leading-none">
                    AI Whisper: <span className="text-white normal-case italic font-bold">{suggestion}</span>
                </p>
            </div>
        </div>
    );
};
