"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { GlassCard } from '@/components/common/GlassCard';
import { useVoice } from '@/hooks/useVoice';
import { useProfile } from '@/hooks/useProfile';

type BossScenario = 'Interview' | 'Board Meeting' | 'Presentation';

interface WeeklyBossData {
    bossName: string;
    role: string;
    scenario: BossScenario;
    objective: string;
    initials: string;
    openingPrompt: string;
}

// Dynamic Boss Roster — rotates weekly
const BOSS_ROSTER: WeeklyBossData[] = [
    {
        bossName: 'Cynthia Vance',
        role: 'Managing Director, Global Operations',
        scenario: 'Board Meeting',
        initials: 'CV',
        objective: 'Defend the technical feasibility of the cross-platform integration to a skeptical board.',
        openingPrompt: 'Cynthia: "The implementation costs are higher than projected. Why shouldn\'t we stick with our current monolith?"'
    },
    {
        bossName: 'Marcus Chen',
        role: 'VP of Product, SaaS Division',
        scenario: 'Interview',
        initials: 'MC',
        objective: 'Demonstrate strategic alignment and leadership potential for the Senior Director role.',
        openingPrompt: 'Marcus: "Walk me through a time you led a cross-functional team through ambiguity. What was your decision framework?"'
    },
    {
        bossName: 'Elena Ruiz',
        role: 'Chief Revenue Officer',
        scenario: 'Presentation',
        initials: 'ER',
        objective: 'Present the Q4 go-to-market strategy and address CRO challenges on acquisition cost.',
        openingPrompt: 'Elena: "Your CAC is trending 20% above target. Before you continue — what\'s the corrective plan?"'
    },
    {
        bossName: 'David Park',
        role: 'Head of Engineering, FAANG Division',
        scenario: 'Interview',
        initials: 'DP',
        objective: 'Navigate a high-pressure system design interview for a distributed services architecture role.',
        openingPrompt: 'David: "Design a globally distributed cache with sub-10ms read latency and 99.99% availability. Starting now."'
    },
];

// Deterministic weekly rotation — changes every 7 days
const getWeekBoss = () => {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 0);
    const weekOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / (7 * 24 * 60 * 60 * 1000));
    return BOSS_ROSTER[weekOfYear % BOSS_ROSTER.length];
};

export default function WeeklyBossPage() {
    const [boss] = useState<WeeklyBossData>(getWeekBoss);
    const [presence, setPresence] = useState(100);
    const [elapsed, setElapsed] = useState(0);
    const [currentPrompt, setCurrentPrompt] = useState(boss.openingPrompt);

    // Global Voice OS
    const { isActive, isListening, isSpeaking, lastTranscript, startVoice, stopVoice, speak, resetTranscript } = useVoice();
    const { profile } = useProfile();

    useEffect(() => {
        if (isActive) {
            const timer = setInterval(() => setElapsed(e => e + 1), 1000);
            return () => clearInterval(timer);
        } else {
            setElapsed(0);
        }
    }, [isActive]);

    const triggerBossResponse = useCallback(async () => {
        const textToProcess = lastTranscript.trim();
        resetTranscript();

        try {
            const res = await fetch('/api/coach', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    primeId: profile.contextPrime,
                    corporateNotebookId: profile.corporateNotebookId, // NEW: Grounding
                    tension: Math.round(10 - (presence / 10)), // Dynamic tension based on presence
                    messages: [
                        { content: `SCENARIO: ${boss.scenario}. OBJECTIVE: ${boss.objective}. USER STATEMENT: ${textToProcess}. Generate a high-pressure follow-up question.` }
                    ]
                })
            });
            const data = await res.json();
            const nextPrompt = data.content;

            setCurrentPrompt(nextPrompt);
            speak(nextPrompt);

            // Slightly increase presence if user is engaging
            setPresence(p => Math.min(p + 5, 100));
        } catch {
            const fallback = "I need more clarity on that point. How does this align with our primary strategic KPIs?";
            setCurrentPrompt(fallback);
            speak(fallback);
        }
    }, [lastTranscript, resetTranscript, speak, profile.contextPrime, profile.corporateNotebookId, presence, boss.scenario, boss.objective]);

    // Handle Interjection/Response Cycle
    useEffect(() => {
        // When user STOPS speaking (and session is active)
        if (isActive && !isListening && lastTranscript.trim().length > 10 && !isSpeaking) {
            triggerBossResponse();
        }
    }, [isListening, lastTranscript, isActive, triggerBossResponse, isSpeaking]);

    // Cleanup: Simulate Presence decay if silence persists or weak arguments
    useEffect(() => {
        if (isActive && elapsed > 30 && elapsed % 5 === 0) {
            setPresence(p => Math.max(p - 2, 0));
        }
    }, [isActive, elapsed]);

    const toggleVoiceOS = () => {
        if (isActive) stopVoice();
        else startVoice();
    };

    return (
        <div className="h-[calc(100vh-140px)] flex flex-col gap-8 p-12 animate-in zoom-in-95 duration-1000">
            {/* TOP BAR: Boss Status */}
            <header className="flex justify-between items-start">
                <div className="space-y-1">
                    <h1 className="text-4xl font-black italic uppercase tracking-tighter text-white">Weekly Boss</h1>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[.4em]">Evaluation Phase: High Intensity</p>
                </div>

                <div className="w-96 space-y-3">
                    <div className="flex justify-between items-end">
                        <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Boss Presence</span>
                        <span className="text-lg font-black italic text-red-500">{presence}%</span>
                    </div>
                    <div className="w-full h-3 bg-red-950/40 rounded-full border border-red-500/20 overflow-hidden shadow-[0_0_20px_-5px_rgba(239,68,68,0.3)]">
                        <div
                            className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-1000"
                            style={{ width: `${presence}%` }}
                        />
                    </div>
                </div>
            </header>

            <div className="flex-1 flex gap-12 min-h-0">
                {/* LEFT: Boss Portal */}
                <main className="flex-1 flex flex-col items-center justify-center relative">
                    {/* Boss Avatar/Entity */}
                    <div className="relative group">
                        <div className={`absolute -inset-8 bg-red-600/5 rounded-full blur-3xl transition-all ${isSpeaking ? 'bg-red-600/20 scale-125 duration-300' : 'animate-pulse'}`} />
                        <div className={`size-64 rounded-full bg-slate-900 border-2 transition-all duration-500 flex items-center justify-center relative z-10 overflow-hidden ${isSpeaking ? 'border-primary shadow-[0_0_40px_rgba(var(--primary-rgb),0.3)]' : 'border-red-500/20'}`}>
                            <span className="text-7xl font-black text-slate-800">{boss.initials}</span>
                            <div className="absolute inset-0 bg-gradient-to-t from-red-500/5 to-transparent" />
                        </div>
                        {/* Status Ring */}
                        <div className={`absolute -inset-2 border rounded-full animate-[spin_10s_linear_infinite] ${isSpeaking ? 'border-primary/40' : 'border-red-500/20'}`} />
                    </div>

                    <div className="mt-12 text-center space-y-4 max-w-2xl">
                        <h2 className="text-xl font-black text-white uppercase tracking-widest">{boss.bossName}</h2>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[.2em]">{boss.role}</p>

                        <div className="bg-white/3 border border-white/5 p-8 rounded-[48px] mt-8 backdrop-blur-md relative">
                            <p className="text-lg font-medium text-slate-200 italic leading-relaxed">
                                &ldquo;{currentPrompt}&rdquo;
                            </p>
                            {isSpeaking && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-32 h-1 bg-primary shadow-[0_0_10px_#460df2]" />}
                        </div>
                    </div>
                </main>

                {/* RIGHT: User Response / Voice HUD */}
                <aside className="w-[400px] flex flex-col gap-6">
                    <GlassCard className={`flex-1 flex flex-col items-center justify-center p-8 transition-all duration-500 ${isActive ? 'border-accent/30 bg-accent/5' : 'border-primary/20 bg-primary/5'}`}>
                        <p className="text-[10px] font-black text-primary uppercase tracking-[.3em] mb-12">Voice Engagement</p>

                        {/* Waveform Visualizer */}
                        <div className="h-32 flex items-center gap-1.5 px-4 mb-12">
                            {Array.from({ length: 24 }).map((_, i) => (
                                <div
                                    key={i}
                                    className={`w-1 rounded-full bg-primary/40 transition-all duration-300 ${isListening ? 'bg-accent h-3/4 animate-pulse' : 'h-2'}`}
                                    style={{
                                        height: isListening ? `${20 + Math.random() * 80}%` : (isActive ? '8px' : '2px'),
                                        animationDelay: `${i * 50}ms`
                                    }}
                                />
                            ))}
                        </div>

                        <button
                            onClick={toggleVoiceOS}
                            className={`size-24 rounded-full flex flex-col items-center justify-center transition-all duration-500 ${isActive
                                ? 'bg-accent text-white scale-110 shadow-[0_0_40px_#10b981]'
                                : 'bg-slate-900 border border-white/10 text-slate-500 hover:border-primary/40 hover:text-primary'
                                }`}
                        >
                            <span className="material-symbols-outlined text-4xl">{isActive ? 'power_settings_new' : 'mic'}</span>
                            <p className="text-[8px] font-black uppercase mt-1">{isActive ? 'ACTIVE' : 'START'}</p>
                        </button>

                        <div className="mt-8 text-center px-4">
                            <p className={`text-[10px] font-black uppercase tracking-widest ${isListening ? 'text-accent' : 'text-slate-500'}`}>
                                {isListening ? 'Capturing Intelligence...' : (isActive ? 'System Online: Speak Now' : 'Awaiting Verbal Response')}
                            </p>
                            {lastTranscript && (
                                <p className="mt-3 text-[10px] text-slate-400 italic line-clamp-2">
                                    &ldquo;{lastTranscript}&rdquo;
                                </p>
                            )}
                            {elapsed > 0 && (
                                <p className="text-xs font-mono font-bold text-white mt-2">
                                    Capture: {Math.floor(elapsed / 60)}:{(elapsed % 60).toString().padStart(2, '0')}
                                </p>
                            )}
                        </div>
                    </GlassCard>

                    {/* Performance Metrics */}
                    <GlassCard className="border-white/5 space-y-4">
                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Real-time Sentiment</p>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-[8px] font-bold text-slate-500 uppercase mb-1">Poise</p>
                                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                                    <div className="h-full bg-accent w-4/5" />
                                </div>
                            </div>
                            <div>
                                <p className="text-[8px] font-bold text-slate-500 uppercase mb-1">Logic</p>
                                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                                    <div className="h-full bg-primary w-2/3" />
                                </div>
                            </div>
                        </div>
                    </GlassCard>

                    {/* Objective Recap */}
                    <GlassCard className="border-accent/10 bg-accent/3 p-6">
                        <div className="flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-accent text-sm">target</span>
                            <p className="text-[9px] font-black text-accent uppercase tracking-widest">Master Objective</p>
                        </div>
                        <p className="text-[11px] font-medium text-slate-300 leading-relaxed italic">
                            &ldquo;{boss.objective}&rdquo;
                        </p>
                    </GlassCard>

                    <button className="w-full py-4 bg-red-600 text-white rounded-3xl font-black text-xs uppercase tracking-[.3em] shadow-xl shadow-red-600/20 hover:bg-red-500 transition-all active:scale-95">
                        Submit for Grading
                    </button>
                </aside>
            </div>
        </div>
    );
}
