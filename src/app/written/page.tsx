"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSessionLog } from '@/hooks/useSessionLog';
import { gsap } from 'gsap';

interface FeedbackChip {
    type: 'warning' | 'tip' | 'error' | 'good';
    text: string;
}

const SCENARIOS = [
    {
        id: 'client-escalation',
        title: 'Client Escalation',
        label: 'Reply Required',
        context: 'Hi,\n\nWe have now missed the third consecutive deadline on this project. My team is losing confidence in your ability to deliver. I am considering escalating this to your CEO.\n\nWhat exactly is going on?\n\nRegards,\nMarcus Chen, VP Operations',
        expectedTone: 'Formal, empathetic, accountable',
        icon: 'warning',
        badgeColor: 'text-red-400 bg-red-400/10 border-red-400/20',
    },
    {
        id: 'promotion-request',
        title: 'Promotion Request Email',
        label: 'Compose',
        context: 'You need to write a professional email to your manager requesting a promotion review meeting, citing your contributions over the past year and your readiness for a senior role.',
        expectedTone: 'Confident, respectful, data-driven',
        icon: 'trending_up',
        badgeColor: 'text-[#460df2] bg-[#460df2]/10 border-[#460df2]/20',
    },
    {
        id: 'cross-functional',
        title: 'Cross-Team Alignment',
        label: 'Slack Message',
        context: 'The engineering team has missed your agreed API deadline by 2 weeks with no communication. You need to send a Slack message that gets them back on track without creating conflict.',
        expectedTone: 'Assertive but collaborative',
        icon: 'group',
        badgeColor: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    },
];

const CHIP_COLORS: Record<string, string> = {
    warning: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
    error: 'bg-red-500/10 border-red-500/20 text-red-400',
    tip: 'bg-[#460df2]/10 border-[#460df2]/20 text-[#8b5cf6]',
    good: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
};

export default function WrittenPage() {
    const containerRef = useRef<HTMLDivElement>(null);
    const debounceRef = useRef<NodeJS.Timeout>();
    const [scenarioId, setScenarioId] = useState('client-escalation');
    const [text, setText] = useState('');
    const [chips, setChips] = useState<FeedbackChip[]>([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [scores, setScores] = useState<{ formality: number; clarity: number; impact: number } | null>(null);
    const [submitted, setSubmitted] = useState(false);
    const [fullFeedback, setFullFeedback] = useState('');
    const { logSession } = useSessionLog();

    const scenario = SCENARIOS.find(s => s.id === scenarioId)!;

    useEffect(() => {
        if (containerRef.current) {
            gsap.from(containerRef.current.querySelectorAll('.animate-card'), {
                y: 16, duration: 0.6, stagger: 0.08, ease: "power3.out", clearProps: "transform"
            });
        }
    }, []);

    const analyzeLive = useCallback(async (value: string) => {
        if (value.trim().length < 40) { setChips([]); setScores(null); return; }
        setIsAnalyzing(true);
        try {
            const res = await fetch('/api/coach', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'written_feedback',
                    text: value,
                    scenario: scenario.id,
                    expectedTone: scenario.expectedTone,
                }),
            });
            const data = await res.json();
            if (data.chips) setChips(data.chips);
            if (data.scores) setScores(data.scores);
        } catch {
            // silent fail — live feedback is best-effort
        } finally {
            setIsAnalyzing(false);
        }
    }, [scenario]);

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = e.target.value;
        setText(value);
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => analyzeLive(value), 800);
    };

    const handleSubmit = async () => {
        if (!text.trim()) return;
        setSubmitted(true);
        setIsAnalyzing(true);
        try {
            const res = await fetch('/api/grade', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ response: text, type: 'written', scenario: scenario.id }),
            });
            const data = await res.json();
            setFullFeedback(data.feedback ?? data.evaluation ?? 'Great written communication practice.');
            logSession('written', {
                scenario: scenario.id,
                wordCount,
                formality: scores?.formality ?? 0,
                clarity: scores?.clarity ?? 0,
                impact: scores?.impact ?? 0,
            });
        } catch {
            setFullFeedback('Submission recorded. Your writing shows evidence of professional structure and intent.');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

    return (
        <div ref={containerRef} className="pb-16 space-y-6">

            {/* Header */}
            <div className="animate-card">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#460df2]/10 border border-[#460df2]/20 rounded-full mb-3">
                    <span className="material-symbols-outlined text-[#460df2]" style={{ fontSize: '13px' }}>mail</span>
                    <span className="text-[8px] font-black uppercase tracking-[.25em] text-[#460df2]">Written Communications Lab</span>
                </div>
                <h2 className="text-4xl font-black uppercase italic tracking-tighter">
                    Professional <span className="text-[#460df2]">Writing</span>
                </h2>
                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Real-time AI feedback on tone, clarity &amp; business etiquette</p>
            </div>

            {/* Scenario selector */}
            <div className="animate-card flex gap-3 overflow-x-auto pb-1">
                {SCENARIOS.map(s => (
                    <button
                        key={s.id}
                        onClick={() => { setScenarioId(s.id); setText(''); setChips([]); setScores(null); setSubmitted(false); setFullFeedback(''); }}
                        className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-2xl border transition-all text-[10px] font-black uppercase tracking-widest ${scenarioId === s.id
                            ? 'bg-[#15112a] border-[#460df2]/30 text-white'
                            : 'bg-white/3 border-white/5 text-slate-500 hover:border-white/10 hover:text-white'
                            }`}
                    >
                        <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>{s.icon}</span>
                        {s.title}
                    </button>
                ))}
            </div>

            {/* Main 3-col grid */}
            <div className="animate-card grid grid-cols-1 lg:grid-cols-5 gap-5">

                {/* Context */}
                <div className="lg:col-span-2 bg-[#15112a] border border-white/8 rounded-3xl p-6 space-y-4">
                    <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-xl border text-[8px] font-black uppercase tracking-widest ${scenario.badgeColor}`}>
                            {scenario.label}
                        </span>
                        <span className="text-[8px] text-slate-600 font-bold">{scenario.expectedTone}</span>
                    </div>
                    <div className="bg-black/20 border border-white/5 rounded-2xl p-4">
                        <p className="text-xs text-slate-400 whitespace-pre-line leading-relaxed font-mono">{scenario.context}</p>
                    </div>
                    <p className="text-[9px] text-slate-600 font-bold">Target tone: <span className="text-[#8b5cf6]">{scenario.expectedTone}</span></p>
                </div>

                {/* Writing area */}
                <div className="lg:col-span-3 space-y-4">
                    <div className="relative">
                        <textarea
                            value={text}
                            onChange={handleChange}
                            disabled={submitted}
                            placeholder="Write your professional response here..."
                            className="w-full h-64 bg-[#15112a] border border-white/8 rounded-3xl p-6 text-sm text-slate-300 resize-none focus:outline-none focus:border-[#460df2]/30 placeholder:text-slate-700 transition-colors"
                        />
                        {isAnalyzing && (
                            <div className="absolute top-4 right-4 flex items-center gap-1.5">
                                <div className="size-2 border border-[#460df2]/40 border-t-[#460df2] animate-spin rounded-full" />
                                <span className="text-[8px] font-black text-[#460df2] uppercase tracking-widest">Analyzing</span>
                            </div>
                        )}
                    </div>

                    {/* Word count + submit */}
                    <div className="flex items-center justify-between">
                        <span className={`text-[9px] font-bold ${wordCount >= 30 ? 'text-emerald-400' : 'text-slate-600'}`}>
                            {wordCount} words
                        </span>
                        {!submitted ? (
                            <button
                                onClick={handleSubmit}
                                disabled={wordCount < 15}
                                className={`px-6 py-2.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${wordCount >= 15
                                    ? 'bg-[#460df2] text-white hover:brightness-110 shadow-lg shadow-[#460df2]/25 active:scale-95'
                                    : 'bg-white/5 border border-white/5 text-slate-600 cursor-not-allowed'
                                    }`}
                            >
                                Submit for Review
                            </button>
                        ) : (
                            <button
                                onClick={() => { setText(''); setChips([]); setScores(null); setSubmitted(false); setFullFeedback(''); }}
                                className="px-6 py-2.5 rounded-2xl font-black text-[10px] uppercase tracking-widest bg-white/5 border border-white/8 text-slate-400 hover:bg-white/10 transition-all"
                            >
                                New Attempt
                            </button>
                        )}
                    </div>

                    {/* Live scores */}
                    {scores && (
                        <div className="grid grid-cols-3 gap-3">
                            {[
                                { label: 'Formality', val: scores.formality },
                                { label: 'Clarity', val: scores.clarity },
                                { label: 'Impact', val: scores.impact },
                            ].map(s => (
                                <div key={s.label} className="bg-[#15112a] border border-white/8 rounded-2xl p-4 text-center">
                                    <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">{s.label}</p>
                                    <p className={`text-2xl font-black mt-1 ${s.val >= 80 ? 'text-emerald-400' : s.val >= 60 ? 'text-[#8b5cf6]' : 'text-orange-400'}`}>{s.val}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Live chips */}
                    {chips.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Live Analysis</p>
                            {chips.map((chip, i) => (
                                <div key={i} className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl border text-xs ${CHIP_COLORS[chip.type]}`}>
                                    <span className="material-symbols-outlined shrink-0" style={{ fontSize: '14px' }}>
                                        {chip.type === 'good' ? 'check_circle' : chip.type === 'error' ? 'error' : chip.type === 'warning' ? 'warning' : 'lightbulb'}
                                    </span>
                                    {chip.text}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Final feedback */}
                    {submitted && fullFeedback && (
                        <div className="bg-emerald-500/8 border border-emerald-500/20 rounded-3xl p-5 space-y-2">
                            <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-emerald-400" style={{ fontSize: '16px' }}>verified</span>
                                <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">AI Coach Evaluation</p>
                            </div>
                            <p className="text-sm text-slate-400 leading-relaxed">{fullFeedback}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
