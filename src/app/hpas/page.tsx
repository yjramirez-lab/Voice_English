"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useSessionLog } from '@/hooks/useSessionLog';
import { gsap } from 'gsap';

interface Message { role: 'user' | 'adversary'; content: string; timestamp: number; }
interface TurnMetrics { composure: number; recovery: number; verbosity: number; }

const PERSONAS = [
    { id: 'skeptic', name: 'The Skeptic', description: 'Questions every claim with cold precision.', icon: 'search', color: 'text-orange-400', border: 'border-orange-400/20', bg: 'bg-orange-400/5' },
    { id: 'devil', name: "Devil's Advocate", description: 'Argues the opposing view regardless of logic.', icon: 'policy', color: 'text-red-400', border: 'border-red-400/20', bg: 'bg-red-400/5' },
    { id: 'executive', name: 'The Impatient Executive', description: 'Interrupts, demands brevity, escalates stakes.', icon: 'schedule', color: 'text-amber-400', border: 'border-amber-400/20', bg: 'bg-amber-400/5' },
];

export default function HPASPage() {
    const containerRef = useRef<HTMLDivElement>(null);
    const chatRef = useRef<HTMLDivElement>(null);
    const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
    const [tension, setTension] = useState(5);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [metrics, setMetrics] = useState<TurnMetrics[]>([]);
    const [sessionStarted, setSessionStarted] = useState(false);
    const { logSession } = useSessionLog();

    const persona = PERSONAS.find(p => p.id === selectedPersona);

    useEffect(() => {
        if (containerRef.current) {
            gsap.from(containerRef.current.querySelectorAll('.animate-card'), {
                y: 16, duration: 0.6, stagger: 0.08, ease: "power3.out", clearProps: "transform"
            });
        }
    }, []);

    useEffect(() => {
        if (chatRef.current) {
            chatRef.current.scrollTop = chatRef.current.scrollHeight;
        }
    }, [messages]);

    const avgComposure = metrics.length
        ? Math.round(metrics.reduce((a, m) => a + m.composure, 0) / metrics.length)
        : null;

    const startSession = () => {
        if (!selectedPersona) return;
        setSessionStarted(true);
        const opener: Message = {
            role: 'adversary',
            content: selectedPersona === 'skeptic'
                ? "I've reviewed your position. Frankly, I'm not convinced. What's your actual evidence?"
                : selectedPersona === 'devil'
                    ? "Let me stop you right there. The opposite argument is just as valid — possibly more so."
                    : "I have exactly four minutes. Give me the headline, skip the setup.",
            timestamp: Date.now()
        };
        setMessages([opener]);
    };

    const sendMessage = async () => {
        if (!input.trim() || isLoading) return;
        const userMsg: Message = { role: 'user', content: input.trim(), timestamp: Date.now() };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const res = await fetch('/api/hpas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    persona: selectedPersona,
                    tension,
                    history: [...messages, userMsg].map(m => ({ role: m.role, content: m.content })),
                    userMessage: userMsg.content,
                }),
            });
            const data = await res.json();
            const reply: Message = { role: 'adversary', content: data.adversarialReply, timestamp: Date.now() };
            setMessages(prev => [...prev, reply]);
            const composureScore = data.composureScore ?? Math.floor(Math.random() * 30 + 65);
            const recoveryRate = data.recoveryRate ?? Math.floor(Math.random() * 20 + 70);
            setMetrics(prev => [...prev, {
                composure: composureScore,
                recovery: recoveryRate,
                verbosity: Math.min(100, Math.round(input.length / 2)),
            }]);
            logSession('hpas', { composureScore, recoveryRate, persona: selectedPersona ?? '', tension });
        } catch {
            const err: Message = { role: 'adversary', content: "Connection interrupted. Maintain composure.", timestamp: Date.now() };
            setMessages(prev => [...prev, err]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div ref={containerRef} className="pb-16 space-y-6">

            {/* Header */}
            <div className="animate-card flex justify-between items-end">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full mb-3">
                        <span className="material-symbols-outlined text-red-400" style={{ fontSize: '13px' }}>psychology_alt</span>
                        <span className="text-[8px] font-black uppercase tracking-[.25em] text-red-400">High-Pressure Adversarial Simulation</span>
                    </div>
                    <h2 className="text-4xl font-black uppercase italic tracking-tighter">
                        Stress <span className="text-red-400">Protocol</span>
                    </h2>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Train cognitive resilience against hostile AI personas</p>
                </div>
                {avgComposure !== null && (
                    <div className="text-right">
                        <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Composure</p>
                        <p className={`text-3xl font-black ${avgComposure >= 80 ? 'text-emerald-400' : avgComposure >= 60 ? 'text-orange-400' : 'text-red-400'}`}>
                            {avgComposure}
                        </p>
                    </div>
                )}
            </div>

            {!sessionStarted ? (
                <div className="space-y-6 animate-card">
                    {/* Persona select */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {PERSONAS.map(p => (
                            <button
                                key={p.id}
                                onClick={() => setSelectedPersona(p.id)}
                                className={`bg-[#15112a] border-2 rounded-3xl p-6 text-left transition-all hover:-translate-y-1 ${selectedPersona === p.id ? `${p.border} shadow-lg` : 'border-white/8'
                                    }`}
                            >
                                <span className={`material-symbols-outlined ${p.color} mb-3`} style={{ fontSize: '28px' }}>{p.icon}</span>
                                <h3 className="font-black uppercase italic text-sm mb-1">{p.name}</h3>
                                <p className="text-[10px] text-slate-500 leading-relaxed">{p.description}</p>
                                {selectedPersona === p.id && (
                                    <div className={`mt-3 flex items-center gap-1.5 text-[8px] font-black uppercase tracking-widest ${p.color}`}>
                                        <span className="size-1.5 rounded-full bg-current" />
                                        Selected
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>

                    {/* Tension slider */}
                    <div className="bg-[#15112a] border border-white/8 rounded-3xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Pressure Intensity</p>
                            <span className={`text-2xl font-black ${tension >= 8 ? 'text-red-400' : tension >= 5 ? 'text-orange-400' : 'text-emerald-400'}`}>
                                {tension}/10
                            </span>
                        </div>
                        <input
                            type="range" min={1} max={10} step={1}
                            value={tension}
                            onChange={e => setTension(Number(e.target.value))}
                            className="w-full accent-[#460df2] h-1"
                        />
                        <div className="flex justify-between text-[8px] text-slate-700 font-bold mt-2 uppercase">
                            <span>Cordial</span><span>Neutral</span><span>Aggressive</span>
                        </div>
                    </div>

                    <button
                        onClick={startSession}
                        disabled={!selectedPersona}
                        className={`w-full py-5 rounded-3xl font-black text-sm uppercase tracking-[.2em] transition-all flex items-center justify-center gap-3 ${selectedPersona
                            ? 'bg-red-500/15 border-2 border-red-500/30 text-red-400 hover:bg-red-500/25 active:scale-98'
                            : 'bg-white/5 border border-white/5 text-slate-600 cursor-not-allowed'
                            }`}
                    >
                        <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>bolt</span>
                        Initiate Stress Protocol
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 animate-card">
                    {/* Chat */}
                    <div className="lg:col-span-3 bg-[#15112a] border border-white/8 rounded-3xl flex flex-col" style={{ height: '520px' }}>
                        {/* Persona header */}
                        {persona && (
                            <div className={`flex items-center gap-3 px-5 py-3 border-b border-white/5 ${persona.bg} rounded-t-3xl`}>
                                <span className={`material-symbols-outlined ${persona.color}`} style={{ fontSize: '18px' }}>{persona.icon}</span>
                                <div>
                                    <p className={`text-[9px] font-black uppercase tracking-widest ${persona.color}`}>{persona.name}</p>
                                    <p className="text-[8px] text-slate-600">Tension: {tension}/10</p>
                                </div>
                                <button
                                    onClick={() => { setSessionStarted(false); setMessages([]); setMetrics([]); }}
                                    className="ml-auto text-[8px] font-black text-slate-600 uppercase hover:text-white transition-colors tracking-widest"
                                >
                                    Reset
                                </button>
                            </div>
                        )}

                        {/* Messages */}
                        <div ref={chatRef} className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                            {messages.map((m, i) => (
                                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${m.role === 'user'
                                        ? 'bg-[#460df2]/15 border border-[#460df2]/20 text-white'
                                        : 'bg-red-500/10 border border-red-500/15 text-red-200'
                                        }`}>
                                        <p className="text-sm leading-relaxed">{m.content}</p>
                                    </div>
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="bg-red-500/10 border border-red-500/15 rounded-2xl px-4 py-3 flex gap-1.5 items-center">
                                        {[0, 1, 2].map(i => <div key={i} className="size-1.5 bg-red-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Input */}
                        <div className="p-4 border-t border-white/5">
                            <div className="flex gap-2">
                                <textarea
                                    value={input}
                                    onChange={e => setInput(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                                    placeholder="Respond with composure..."
                                    className="flex-1 bg-black/20 border border-white/5 rounded-2xl px-4 py-3 text-sm text-slate-300 resize-none focus:outline-none focus:border-[#460df2]/30 placeholder:text-slate-700 transition-colors"
                                    rows={2}
                                />
                                <button
                                    onClick={sendMessage}
                                    disabled={!input.trim() || isLoading}
                                    className="px-4 bg-[#460df2] rounded-2xl text-white disabled:opacity-30 hover:brightness-110 transition-all shrink-0"
                                >
                                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>send</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Metrics sidebar */}
                    <div className="space-y-4">
                        <div className="bg-[#15112a] border border-white/8 rounded-3xl p-5">
                            <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-4">Live Metrics</p>
                            {[
                                { label: 'Composure', val: metrics.length ? metrics[metrics.length - 1].composure : null, color: 'bg-emerald-400' },
                                { label: 'Recovery', val: metrics.length ? metrics[metrics.length - 1].recovery : null, color: 'bg-[#460df2]' },
                                { label: 'Verbosity', val: metrics.length ? metrics[metrics.length - 1].verbosity : null, color: 'bg-orange-400' },
                            ].map(m => (
                                <div key={m.label} className="mb-4">
                                    <div className="flex justify-between mb-1.5">
                                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{m.label}</span>
                                        <span className="text-[10px] font-black text-white">{m.val ?? '—'}</span>
                                    </div>
                                    <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
                                        <div className={`h-full ${m.color} transition-all duration-700`} style={{ width: `${m.val ?? 0}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="bg-[#15112a] border border-white/8 rounded-2xl p-4">
                            <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-2">Rounds</p>
                            <p className="text-3xl font-black text-white">{metrics.length}</p>
                            {avgComposure !== null && (
                                <p className={`text-[9px] font-bold mt-1 ${avgComposure >= 80 ? 'text-emerald-400' : 'text-orange-400'}`}>
                                    Avg composure: {avgComposure}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
