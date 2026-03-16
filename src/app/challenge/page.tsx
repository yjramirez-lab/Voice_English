"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useProfile } from '@/hooks/useProfile';
import type { GradeResult } from '@/app/api/grade/route';

/* ─────────────────────────────────────────────
   TYPES
───────────────────────────────────────────── */
type GameState = 'intro' | 'active' | 'summary';

interface Round {
    roundNum: number;
    question: string;
    userAnswer: string;
    grade: GradeResult | null;
}

const TOTAL_ROUNDS = 5;

const BOSS_QUESTIONS = [
    "Walk me through how you've handled a situation where you disagreed with senior leadership on a critical product decision.",
    "Our team is behind on deliverables and the client is escalating. How do you communicate this to the board while preserving confidence?",
    "You've identified a systemic flaw in a project that's already 80% complete. What's your recommendation and how do you frame it?",
    "A high-performing team member has been consistently missing deadlines. How do you address this without losing their engagement?",
    "You're presenting to the C-suite and they challenge your data mid-presentation. How do you handle this without losing authority?",
];

export default function WeeklyBossPage() {
    const { profile } = useProfile();
    const [gameState, setGameState] = useState<GameState>('intro');
    const [currentRound, setCurrentRound] = useState(0);
    const [rounds, setRounds] = useState<Round[]>([]);
    const [currentAnswer, setCurrentAnswer] = useState('');
    const [isGrading, setIsGrading] = useState(false);
    const [timeLeft, setTimeLeft] = useState(300); // 5 min per round
    const [isTimerActive, setIsTimerActive] = useState(false);
    const [bossHP, setBossHP] = useState(100); // New Boss HP state

    // Timer countdown
    useEffect(() => {
        if (!isTimerActive || timeLeft <= 0) return;
        const t = setInterval(() => setTimeLeft(prev => Math.max(0, prev - 1)), 1000);
        return () => clearInterval(t);
    }, [isTimerActive, timeLeft]);

    const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

    const startChallenge = useCallback(() => {
        setGameState('active');
        setIsTimerActive(true);
        setBossHP(100);
    }, []);

    const submitAnswer = async () => {
        if (!currentAnswer.trim() || isGrading) return;
        setIsGrading(true);

        const question = BOSS_QUESTIONS[currentRound];
        let grade: GradeResult | null = null;

        try {
            const res = await fetch('/api/grade', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userResponse: currentAnswer,
                    scenario: question,
                    industry: profile.industry || 'General',
                    difficulty: 'Stress',
                })
            });
            if (res.ok) grade = await res.json();

            // Damage logic: High scores (>=80) do 20-25 damage. Low scores do 5-10.
            if (grade) {
                const damage = Math.max(5, Math.floor((grade.score / 100) * 25));
                setBossHP(prev => Math.max(0, prev - damage));
            }
        } catch {
            // silent fail
        }

        const newRound: Round = {
            roundNum: currentRound + 1,
            question,
            userAnswer: currentAnswer,
            grade,
        };

        setRounds(prev => [...prev, newRound]);
        setCurrentAnswer('');
        setIsGrading(false);
        setTimeLeft(300); // reset timer for next round

        if (currentRound + 1 >= TOTAL_ROUNDS) {
            setGameState('summary');
            setIsTimerActive(false);
        } else {
            setCurrentRound(prev => prev + 1);
        }
    };

    const totalScore = rounds.reduce((sum, r) => sum + (r.grade?.score ?? 0), 0);
    const avgScore = rounds.length > 0 ? Math.round(totalScore / rounds.length) : 0;

    const resetChallenge = () => {
        setGameState('intro');
        setCurrentRound(0);
        setRounds([]);
        setCurrentAnswer('');
        setTimeLeft(300);
        setIsTimerActive(false);
    };

    /* ── INTRO SCREEN ── */
    if (gameState === 'intro') {
        return (
            <div className="max-w-2xl mx-auto py-12 space-y-8">
                <div className="text-center space-y-3">
                    <p className="text-[10px] text-red-400 font-black uppercase tracking-[0.4em]">Weekly Boss Challenge</p>
                    <h2 className="text-4xl font-black italic uppercase tracking-tighter">The Interrogation</h2>
                    <p className="text-sm text-slate-500 max-w-md mx-auto">5 rounds. 5 minutes each. John &ldquo;The Hammer&rdquo; Doe, SVP Global Engineering, will push your executive communication to its limits.</p>
                </div>

                {/* Boss card */}
                <div className="bg-gradient-to-b from-red-950/40 to-[#15112a] border border-red-500/20 rounded-3xl p-8 flex flex-col items-center gap-6">
                    <div className="size-28 rounded-full bg-gradient-to-br from-red-500/30 to-transparent border-2 border-red-500/40 flex items-center justify-center relative">
                        <span className="material-symbols-outlined text-red-400" style={{ fontSize: '48px' }}>face_6</span>
                        <div className="absolute -bottom-1 -right-1 size-6 rounded-full bg-red-500 flex items-center justify-center">
                            <span className="material-symbols-outlined text-white" style={{ fontSize: '12px' }}>mic</span>
                        </div>
                    </div>
                    <div className="text-center">
                        <h3 className="text-xl font-black italic">John &ldquo;The Hammer&rdquo; Doe</h3>
                        <p className="text-[10px] text-red-400 font-black uppercase tracking-widest mt-1">SVP Global Engineering · Threat Level: MAX</p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 w-full text-center">
                        {[
                            { label: 'Rounds', val: `${TOTAL_ROUNDS}` },
                            { label: 'Per Round', val: '5 min' },
                            { label: 'CEFR Target', val: 'C1+' },
                        ].map(stat => (
                            <div key={stat.label} className="bg-white/5 border border-white/8 rounded-2xl p-3">
                                <p className="text-xl font-black text-white">{stat.val}</p>
                                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-0.5">{stat.label}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-3xl p-5">
                    <div className="flex gap-3">
                        <span className="material-symbols-outlined text-yellow-400 shrink-0" style={{ fontSize: '18px' }}>warning</span>
                        <p className="text-xs text-slate-400 leading-relaxed">High-stakes simulation. Each answer is graded for CEFR level, vocabulary density, and strategic framing. Your session score is tracked in real-time. <span className="text-yellow-400 font-bold">Do not break persona.</span></p>
                    </div>
                </div>

                <button
                    onClick={startChallenge}
                    className="w-full py-5 bg-red-500 text-white rounded-3xl font-black text-sm uppercase tracking-[.3em] hover:brightness-110 active:scale-98 transition-all shadow-2xl shadow-red-500/30 flex items-center justify-center gap-3"
                >
                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>play_arrow</span>
                    Accept Evaluation
                </button>
            </div>
        );
    }

    /* ── SUMMARY SCREEN ── */
    if (gameState === 'summary') {
        const topCefr = rounds.reduce((best, r) => {
            const score = r.grade?.score ?? 0;
            return score > (best.grade?.score ?? 0) ? r : best;
        }, rounds[0]);

        return (
            <div className="max-w-2xl mx-auto py-8 space-y-6 pb-12">
                <div className="text-center space-y-2">
                    <p className="text-[10px] text-red-400 font-black uppercase tracking-[0.4em]">Session Complete</p>
                    <h2 className="text-3xl font-black italic uppercase tracking-tighter">Debrief</h2>
                </div>

                {/* Overall score */}
                <div className="bg-[#15112a] border border-white/10 rounded-3xl p-8 text-center space-y-4">
                    <div className={`size-28 rounded-[32px] mx-auto flex flex-col items-center justify-center border-2 ${avgScore >= 80 ? 'border-emerald-500 bg-emerald-500/15' :
                        avgScore >= 60 ? 'border-[#460df2] bg-[#460df2]/10' :
                            'border-orange-500 bg-orange-500/10'
                        }`}>
                        <p className="text-5xl font-black">{avgScore}</p>
                        <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">avg score</p>
                    </div>
                    <div>
                        <h3 className="text-2xl font-black italic uppercase">
                            {avgScore >= 80 ? 'Executive Caliber 🏆' : avgScore >= 60 ? 'Developing 💪' : 'Ground Up Needed 📚'}
                        </h3>
                        {topCefr?.grade && (
                            <p className="text-xs text-slate-500 mt-1">Best CEFR Level: <span className="text-[#460df2] font-black">{topCefr.grade.cefrLevel}</span></p>
                        )}
                    </div>
                </div>

                {/* Round breakdown */}
                <div className="space-y-3">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Round Breakdown</p>
                    {rounds.map((r, i) => (
                        <div key={i} className="bg-[#15112a] border border-white/8 rounded-2xl p-5">
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <p className="text-xs font-bold text-slate-400 leading-relaxed flex-1">{r.question}</p>
                                <div className={`size-12 shrink-0 rounded-2xl flex items-center justify-center text-lg font-black border ${(r.grade?.score ?? 0) >= 80 ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10' :
                                    (r.grade?.score ?? 0) >= 60 ? 'border-[#460df2]/50 text-[#8b5cf6] bg-[#460df2]/10' :
                                        'border-orange-500/50 text-orange-400 bg-orange-500/10'
                                    }`}>
                                    {r.grade?.score ?? '—'}
                                </div>
                            </div>
                            {r.grade?.coachNote && (
                                <p className="text-[9px] text-slate-500 italic border-t border-white/5 pt-2 mt-2">&ldquo;{r.grade.coachNote}&rdquo;</p>
                            )}
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <button onClick={resetChallenge} className="py-4 bg-white/5 border border-white/10 rounded-3xl font-black text-[10px] uppercase tracking-widest text-slate-400 hover:bg-white/10 transition-all">
                        Play Again
                    </button>
                    <a href="/analysis">
                        <button className="w-full py-4 bg-[#460df2] text-white rounded-3xl font-black text-[10px] uppercase tracking-widest hover:brightness-110 transition-all">
                            View Analytics →
                        </button>
                    </a>
                </div>
            </div>
        );
    }

    /* ── ACTIVE ROUND ── */
    const wordCount = currentAnswer.trim().split(/\s+/).filter(x => x.length > 0).length;
    const minWords = 50;
    const currentQuestion = BOSS_QUESTIONS[currentRound];

    return (
        <div className="max-w-3xl mx-auto py-6 space-y-6 pb-12">
            {/* Header HUD */}
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-[10px] text-red-400 font-black uppercase tracking-[0.4em]">Round {currentRound + 1} / {TOTAL_ROUNDS}</p>
                    <div className="flex gap-1.5 mt-1.5">
                        {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => (
                            <div key={i} className={`h-1 flex-1 rounded-full ${i < rounds.length ? 'bg-emerald-500' :
                                i === currentRound ? 'bg-red-500 animate-pulse' :
                                    'bg-white/10'
                                }`} />
                        ))}
                    </div>
                </div>
                <div className={`tabular-nums text-3xl font-mono font-black ${timeLeft < 60 ? 'text-red-500 animate-pulse' : timeLeft < 120 ? 'text-orange-400' : 'text-slate-300'}`}>
                    {formatTime(timeLeft)}
                </div>
            </div>

            {/* Boss question */}
            <div className="bg-gradient-to-br from-red-950/30 to-[#15112a] border border-red-500/20 rounded-3xl p-6 relative overflow-hidden group">
                {/* Background pulse for damage */}
                <div className="absolute inset-0 bg-red-500/5 opacity-0 group-active:opacity-100 transition-opacity pointer-events-none"></div>

                <div className="flex items-center gap-3 mb-4">
                    <div className="size-10 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-red-400" style={{ fontSize: '18px' }}>face_6</span>
                    </div>
                    <div className="flex-1">
                        <div className="flex justify-between items-end mb-1">
                            <div>
                                <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">John &ldquo;The Hammer&rdquo; Doe</p>
                                <p className="text-[8px] text-slate-600">SVP Global Engineering</p>
                            </div>
                            <p className="text-[10px] font-black text-red-500 italic uppercase">Neural HP: {bossHP}%</p>
                        </div>
                        {/* HP Bar */}
                        <div className="h-1.5 w-full bg-red-950/50 rounded-full overflow-hidden border border-red-900/30">
                            <div
                                className="h-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] transition-all duration-700 ease-out"
                                style={{ width: `${bossHP}%` }}
                            />
                        </div>
                    </div>
                </div>
                <p className="text-base font-bold text-white leading-relaxed italic relative z-10">&ldquo;{currentQuestion}&rdquo;</p>
            </div>

            {/* Answer area */}
            <div className="bg-[#15112a] border border-white/10 rounded-3xl p-6 space-y-4">
                <div className="flex justify-between items-center">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Your Response</p>
                    <p className={`text-[9px] font-bold uppercase tracking-widest ${wordCount >= minWords ? 'text-emerald-400' : 'text-slate-600'}`}>
                        {wordCount} / {minWords} words
                    </p>
                </div>
                <textarea
                    value={currentAnswer}
                    onChange={e => setCurrentAnswer(e.target.value)}
                    disabled={isGrading}
                    placeholder="Frame your response with executive authority and strategic clarity..."
                    className="w-full h-44 bg-black/20 border border-white/5 rounded-2xl p-5 text-sm text-slate-200 resize-none focus:outline-none focus:border-[#460df2]/40 placeholder:text-slate-700 transition-colors"
                />
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[9px] text-slate-600 font-bold uppercase tracking-widest">
                        <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>psychology</span>
                        Think strategically, not defensively
                    </div>
                    <button
                        onClick={submitAnswer}
                        disabled={wordCount < minWords || isGrading}
                        className={`px-8 py-3 rounded-2xl font-black text-[11px] uppercase tracking-[.2em] transition-all ${wordCount >= minWords && !isGrading
                            ? 'bg-red-500 text-white shadow-2xl shadow-red-500/30 hover:brightness-110 active:scale-95'
                            : 'bg-white/5 border border-white/5 text-slate-600 cursor-not-allowed'
                            }`}
                    >
                        {isGrading ? (
                            <span className="flex items-center gap-2">
                                <span className="size-3 border-2 border-white/30 border-t-white animate-spin rounded-full" />
                                Grading...
                            </span>
                        ) : `Submit Round ${currentRound + 1}`}
                    </button>
                </div>
            </div>

            {/* Round history */}
            {rounds.length > 0 && (
                <div className="space-y-2">
                    <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Previous Rounds</p>
                    {rounds.map((r, i) => (
                        <div key={i} className="flex items-center gap-4 bg-[#15112a] border border-white/5 rounded-2xl px-4 py-3">
                            <span className={`text-lg font-black w-10 text-center ${(r.grade?.score ?? 0) >= 80 ? 'text-emerald-400' : (r.grade?.score ?? 0) >= 60 ? 'text-[#8b5cf6]' : 'text-orange-400'}`}>
                                {r.grade?.score ?? '—'}
                            </span>
                            <p className="text-[10px] text-slate-500 flex-1 line-clamp-1">{r.question}</p>
                            <span className="text-[9px] font-black text-slate-600 uppercase">{r.grade?.cefrLevel ?? ''}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
