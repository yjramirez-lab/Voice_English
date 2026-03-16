"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { GlassCard } from '@/components/common/GlassCard';
import { useProfile } from '@/hooks/useProfile';
import { WhisperCoach } from '@/components/voice/WhisperCoach';

type RoleplayDifficulty = 'Easy' | 'Normal' | 'Stress';

interface RoleplayScenario {
    id: string;
    title: string;
    description: string;
    participants: Participant[];
    initialTip: string;
    targetMinutes: number;
}

interface Participant {
    id: string;
    name: string;
    role: string;
    avatar?: string;
    isSpeaking?: boolean;
}

const SAMPLE_SCENARIO: RoleplayScenario = {
    id: 'rp-1',
    title: 'Product Pivot Alignment',
    description: 'Discuss the shift from monolithic to microservices with the engineering board.',
    participants: [
        { id: 'p1', name: 'Sarah Miller', role: 'Director of Engineering', isSpeaking: true },
        { id: 'p2', name: 'You', role: 'Lead Architect' },
        { id: 'p3', name: 'James Chen', role: 'DevOps Lead' }
    ],
    initialTip: 'Use "Scalability" and "Core Dependencies" to win over Sarah.',
    targetMinutes: 10
};

export default function SmartRoleplayPage() {
    const { profile } = useProfile();
    const [difficulty, setDifficulty] = useState<RoleplayDifficulty>(
        (profile.difficulty as RoleplayDifficulty) || 'Normal'
    );
    const [isActive, setIsActive] = useState(false);
    const [showSubtitles, setShowSubtitles] = useState(true);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [currentDialogue, setCurrentDialogue] = useState('Sarah: "We need clarity on the migration timeline. Can you walk us through the risk factors?"');
    const [lastHumanInputTime, setLastHumanInputTime] = useState(Date.now());
    const [isThinking, setIsThinking] = useState(false);

    // AI Voice Stream Handler
    const triggerAIResponse = useCallback(async (userText: string) => {
        setIsThinking(true);
        setLastHumanInputTime(Date.now());

        try {
            const response = await fetch('/api/voice/stream', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: userText,
                    context: 'meeting-simulation',
                    provider: 'auto'
                })
            });

            if (!response.body) return;

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let accumulatedText = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = JSON.parse(line.substring(6));
                        if (data.event === 'thinking') setIsThinking(true);
                        if (data.event === 'token') {
                            setIsThinking(false);
                            accumulatedText += data.token;
                            setCurrentDialogue(`Sarah: "${accumulatedText}"`);
                        }
                        if (data.event === 'interrupt') {
                            console.log("AI was interrupted");
                        }
                    }
                }
            }
        } catch (error) {
            console.error("Voice Stream Error:", error);
        } finally {
            setIsThinking(false);
        }
    }, []);

    // Sync global difficulty preference on mount and profile changes
    useEffect(() => {
        if (profile.difficulty) {
            setDifficulty(profile.difficulty as RoleplayDifficulty);
        }
    }, [profile.difficulty]);

    useEffect(() => {
        if (isActive) {
            const timer = setInterval(() => {
                setElapsedSeconds(prev => prev + 1);
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [isActive]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="h-[calc(100vh-140px)] flex flex-col gap-6 p-8 animate-in fade-in duration-700">
            {/* TOP HEADER: Session Status */}
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-black italic uppercase tracking-tighter text-white">Smart Roleplay</h1>
                    <div className="flex items-center gap-4 mt-1">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                            Scenario: {SAMPLE_SCENARIO.title}
                        </span>
                        <div className="size-1.5 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-xs font-mono font-bold text-red-500 uppercase tracking-widest">Live: {formatTime(elapsedSeconds)}</span>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex bg-black/40 border border-white/10 rounded-2xl p-1">
                        {(['Easy', 'Normal', 'Stress'] as RoleplayDifficulty[]).map(mode => (
                            <button
                                key={mode}
                                onClick={() => setDifficulty(mode)}
                                className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${difficulty === mode
                                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                                    : 'text-slate-500 hover:text-slate-300'
                                    }`}
                            >
                                {mode}
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={() => setIsActive(!isActive)}
                        className={`px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${isActive ? 'bg-red-500/20 text-red-500 border border-red-500/40' : 'bg-primary text-white shadow-xl shadow-primary/30'
                            }`}
                    >
                        {isActive ? 'End Session' : 'Begin Meeting'}
                    </button>
                </div>
            </header>

            {/* MAIN AREA: Zoom Grid */}
            <div className="flex-1 flex gap-6 min-h-0">
                <main className="flex-1 bg-black/20 rounded-[48px] border border-white/5 relative overflow-hidden flex flex-col">
                    {/* Participant Grid */}
                    <div className="flex-1 grid grid-cols-2 gap-4 p-8">
                        {SAMPLE_SCENARIO.participants.map(p => (
                            <div key={p.id} className={`relative rounded-3xl overflow-hidden border-2 transition-all duration-500 ${p.isSpeaking ? 'border-primary bg-primary/5' : 'border-white/5 bg-white/3'
                                }`}>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="size-24 rounded-full bg-slate-800 flex items-center justify-center text-3xl font-black text-slate-500">
                                        {p.name[0]}
                                    </div>
                                </div>
                                <div className="absolute bottom-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-xl">
                                    {p.isSpeaking && (
                                        <div className="flex gap-0.5">
                                            <div className="size-1 bg-primary animate-bounce" />
                                            <div className="size-1 bg-primary animate-bounce delay-75" />
                                            <div className="size-1 bg-primary animate-bounce delay-150" />
                                        </div>
                                    )}
                                    <span className="text-[10px] font-black text-white uppercase tracking-wider">{p.name} ({p.role})</span>
                                </div>
                            </div>
                        ))}
                        {/* Placeholder for local video or 4th participant */}
                        <div className="relative rounded-3xl overflow-hidden border-2 border-dashed border-white/10 bg-black/40 flex flex-col items-center justify-center gap-3">
                            <span className="material-symbols-outlined text-slate-700 text-4xl">videocam_off</span>
                            <p className="text-[9px] font-black text-slate-700 uppercase tracking-widest">Awaiting Link...</p>
                        </div>
                    </div>

                    {/* Subtitles Overlay */}
                    {showSubtitles && (
                        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[80%] bg-black/80 backdrop-blur-xl border border-white/10 px-8 py-4 rounded-3xl animate-in slide-in-from-bottom-8">
                            <p className="text-sm font-medium text-slate-200 leading-relaxed text-center">
                                {currentDialogue}
                            </p>
                        </div>
                    )}

                    {/* Zoom Control Bar */}
                    <div className="h-20 bg-black/40 backdrop-blur-3xl border-t border-white/10 flex items-center justify-center gap-6 px-12">
                        <button
                            onClick={() => triggerAIResponse("I think we should proceed with microservices.")}
                            className={`size-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-all ${isThinking ? 'animate-pulse bg-primary/20' : ''}`}
                        >
                            <span className="material-symbols-outlined text-white text-xl">mic</span>
                        </button>
                        <button className="size-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-all">
                            <span className="material-symbols-outlined text-white text-xl">videocam</span>
                        </button>
                        <button
                            onClick={() => setShowSubtitles(!showSubtitles)}
                            className={`size-12 rounded-full border flex items-center justify-center transition-all ${showSubtitles ? 'border-primary text-primary bg-primary/10' : 'border-white/10 text-white hover:bg-white/5'
                                }`}
                        >
                            <span className="material-symbols-outlined text-xl text-inherit">closed_caption</span>
                        </button>
                        <button
                            onClick={() => setIsActive(false)}
                            className="px-6 h-12 rounded-[24px] bg-red-600 text-white font-black text-[10px] uppercase tracking-widest hover:bg-red-500 transition-colors shadow-lg shadow-red-600/20"
                        >
                            Leave
                        </button>
                    </div>

                    {/* Real-time Whisper Coach Overlay */}
                    <WhisperCoach lastHumanInputTime={lastHumanInputTime} isActive={isActive} />
                </main>

                {/* SIDEBAR: Session Data */}
                <aside className="w-80 flex flex-col gap-6">
                    <GlassCard className="border-accent/20 bg-accent/5">
                        <div className="flex items-center gap-2 mb-4">
                            <span className="material-symbols-outlined text-accent text-sm">psychology</span>
                            <h3 className="text-[10px] font-black text-accent uppercase tracking-widest">Coach Briefing</h3>
                        </div>
                        <p className="text-[11px] font-bold text-slate-400 leading-relaxed italic">
                            &ldquo;{SAMPLE_SCENARIO.initialTip}&rdquo;
                        </p>
                    </GlassCard>

                    {/* Progress Tracker */}
                    <GlassCard className="border-white/5">
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Daily Minute Goal</span>
                            <span className="text-[10px] font-black text-white">{elapsedSeconds > 0 ? Math.ceil(elapsedSeconds / 60) : 0} / {SAMPLE_SCENARIO.targetMinutes}m</span>
                        </div>
                        <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-primary transition-all duration-1000"
                                style={{ width: `${Math.min((elapsedSeconds / (SAMPLE_SCENARIO.targetMinutes * 60)) * 100, 100)}%` }}
                            />
                        </div>
                    </GlassCard>

                    {/* Difficulty Specific UI Aids */}
                    <div className="flex-1 flex flex-col gap-4">
                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-[.3em] pl-1">Neural Aids</p>

                        {difficulty === 'Easy' && (
                            <GlassCard className="border-white/5 bg-white/2 animate-in slide-in-from-right-4">
                                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-3">Suggested Structure</p>
                                <div className="space-y-4">
                                    <p className="text-[11px] font-bold text-slate-300">
                                        &quot;While the monolithic scale served us well, the migration to microservices ensures <span className="text-primary italic">scalable architecture</span>...&quot;
                                    </p>
                                    <p className="text-[11px] font-bold text-slate-300 opacity-50">
                                        &quot;By isolating <span className="text-primary italic">core dependencies</span>, we can increase deployment velocity...&quot;
                                    </p>
                                </div>
                            </GlassCard>
                        )}

                        {difficulty === 'Normal' && (
                            <div className="flex flex-wrap gap-2 animate-in slide-in-from-right-4">
                                {['Scalability', 'Fault Tolerance', 'Micro-dependencies', 'Agility'].map(tag => (
                                    <span key={tag} className="px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-xl text-[9px] font-black text-primary uppercase tracking-wider">
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        )}

                        {difficulty === 'Stress' && (
                            <div className="flex-1 flex items-center justify-center opacity-20 text-center flex-col gap-4 p-8 border-2 border-dashed border-white/5 rounded-[48px]">
                                <span className="material-symbols-outlined text-4xl">visibility_off</span>
                                <p className="text-[9px] font-black uppercase tracking-widest leading-relaxed">
                                    Zero Aids in Stress Mode.<br />Rely on professional instinct.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Live Sentiment HUD */}
                    <GlassCard className="border-emerald-500/20 bg-emerald-500/5 mt-auto">
                        <div className="flex justify-between items-center">
                            <span className="text-[9px] font-black text-emerald-500/80 uppercase tracking-widest">Audience Sentiment</span>
                            <span className="text-xs font-black text-emerald-400 italic">POSITIVE</span>
                        </div>
                        <div className="flex gap-1 mt-3 h-4">
                            {[0.8, 0.4, 0.9, 0.6, 0.7, 0.5, 0.9].map((h, i) => (
                                <div key={i} className="flex-1 bg-emerald-500/40 rounded-full self-end animate-pulse" style={{ height: `${h * 100}%`, animationDelay: `${i * 100}ms` }} />
                            ))}
                        </div>
                    </GlassCard>
                </aside>
            </div>
        </div>
    );
}
