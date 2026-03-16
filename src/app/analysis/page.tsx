"use client";

import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useProfile } from '@/hooks/useProfile';

interface SPRCInsight {
    strength: string;
    action: string;
    insight: string;
    focusMetric: { name: string; currentValue: string; target: string };
}

const weeklyData = [72, 75, 68, 80, 85, 88, 92]; // Mon–Sun scores
const moduleUsage = [
    { module: 'Simulation', sessions: 14, icon: 'hub', color: 'bg-[#460df2]' },
    { module: 'NDS Shadow', sessions: 8, icon: 'graphic_eq', color: 'bg-emerald-400' },
    { module: 'HPAS', sessions: 5, icon: 'psychology_alt', color: 'bg-red-400' },
    { module: 'Written', sessions: 6, icon: 'mail', color: 'bg-orange-400' },
    { module: 'Fundamentals', sessions: 11, icon: 'menu_book', color: 'bg-[#8b5cf6]' },
    { module: 'Coach', sessions: 9, icon: 'psychology', color: 'bg-sky-400' },
];

export default function AnalysisHubPage() {
    const containerRef = useRef<HTMLDivElement>(null);
    const { profile, stats } = useProfile();
    const [sprc, setSPRC] = useState<SPRCInsight | null>(null);
    const [sprcLoading, setSPRCLoading] = useState(true);

    useEffect(() => {
        if (containerRef.current) {
            // Master Entrance: Staggered Spatial Rise
            const ctx = gsap.context(() => {
                gsap.from('.animate-card', {
                    y: 40,
                    opacity: 0,
                    duration: 0.8,
                    stagger: 0.12,
                    ease: "expo.out",
                });

                // Radar "Self-Assembly" Animation
                gsap.from('.radar-axis', {
                    scale: 0,
                    opacity: 0,
                    duration: 1.5,
                    stagger: 0.1,
                    ease: "elastic.out(1, 0.75)",
                    delay: 0.4
                });

                gsap.from('.radar-blob', {
                    scale: 0.8,
                    opacity: 0,
                    duration: 2,
                    ease: "power4.out",
                    delay: 1
                });
            }, containerRef);
            return () => ctx.revert();
        }
    }, []);

    // Magnetic Hover Effect for Stat Cards
    const handleStatHover = (e: React.MouseEvent<HTMLDivElement>) => {
        gsap.to(e.currentTarget, {
            y: -8,
            boxShadow: '0 20px 40px -12px rgba(70,13,242,0.25)',
            borderColor: 'rgba(70,13,242,0.4)',
            duration: 0.4,
            ease: "power2.out"
        });
    };

    const handleStatLeave = (e: React.MouseEvent<HTMLDivElement>) => {
        gsap.to(e.currentTarget, {
            y: 0,
            boxShadow: 'none',
            borderColor: 'rgba(255,255,255,0.08)',
            duration: 0.4,
            ease: "power2.inOut"
        });
    };

    useEffect(() => {
        const fetchSPRC = async () => {
            setSPRCLoading(true);
            try {
                const res = await fetch('/api/sprc-insight', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ profileData: { role: profile.role, industry: profile.industry, skills: profile.skills, cefr: profile.cefr, mri: profile.mri } }),
                });
                const data = await res.json();
                setSPRC(data);
            } catch {
                setSPRC({
                    strength: "High-impact sentence phrasing.",
                    action: "Implement the 'Conclusion-Evidence-Conclusion' loop in meetings.",
                    insight: "Referencing the Principle of Least Effort (Zipf), professional clarity is achieved when cognitive load for the listener is minimized via structured signposting.",
                    focusMetric: { name: "Pragmatic Resonance", currentValue: "78%", target: "85%" }
                });
            } finally {
                setSPRCLoading(false);
            }
        };
        fetchSPRC();
    }, [profile]);

    const maxSessions = Math.max(...moduleUsage.map(m => m.sessions));
    const svgW = 220; const svgH = 60; const pts = weeklyData.length;
    const sparkPath = weeklyData
        .map((v, i) => `${(i / (pts - 1)) * svgW},${svgH - ((v - 60) / 45) * svgH}`)
        .join(' ');

    return (
        <div ref={containerRef} className="space-y-6 pb-12">

            {/* Header */}
            <div className="animate-card flex justify-between items-end">
                <div>
                    <h2 className="text-4xl font-black tracking-tight uppercase italic drop-shadow-[0_0_15px_rgba(70,13,242,0.3)]">
                        SPRC <span className="text-[#460df2] text-5xl">Analytics</span>
                    </h2>
                    <p className="text-slate-500 text-[10px] font-black tracking-[0.3em] uppercase mt-2">
                        Semantic-Pragmatic Real-time Coach · <span className="text-white italic">{profile.role || 'Executive Professional'}</span>
                    </p>
                </div>
                <div className="text-right">
                    <span className="text-[9px] font-black text-slate-600 uppercase tracking-[.4em]">Audit Status</span>
                    <p className="text-xs font-bold text-white uppercase italic flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        SYNCHRONIZED
                    </p>
                </div>
            </div>

            {/* Row 1: Radar + CEFR + Velocity */}
            <div className="animate-card grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Executive Radar - Spatial UI Refinement */}
                <div className="lg:col-span-2 bg-[#15112a] border border-white/10 rounded-[32px] p-8 min-h-[420px] flex flex-col relative overflow-hidden group">
                    {/* Background Glow */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-[#460df2]/10 blur-[100px] pointer-events-none group-hover:bg-[#460df2]/20 transition-all duration-1000" />

                    <div className="flex justify-between items-center mb-8 relative z-10">
                        <div>
                            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Executive Radar</h3>
                            <p className="text-[10px] text-[#460df2] font-bold uppercase mt-1">Deep Linguistic Mapping</p>
                        </div>
                        <div className="size-10 rounded-2xl bg-[#460df2]/10 border border-[#460df2]/20 flex items-center justify-center">
                            <span className="material-symbols-outlined text-[#460df2] text-[20px]">filter_center_focus</span>
                        </div>
                    </div>

                    <div className="flex-1 flex items-center justify-center relative min-h-[260px] z-10">
                        <svg className="w-[300px] h-[300px] absolute opacity-10" viewBox="0 0 100 100">
                            {[20, 40, 60, 80, 100].map(r => (
                                <circle key={r} cx="50" cy="50" r={r / 2} fill="none" stroke="white" strokeWidth="0.5" strokeDasharray="1 3" className="radar-axis" />
                            ))}
                            <line x1="50" y1="0" x2="50" y2="100" stroke="white" strokeWidth="0.2" className="radar-axis" />
                            <line x1="0" y1="50" x2="100" y2="50" stroke="white" strokeWidth="0.2" className="radar-axis" />
                        </svg>

                        <div className="absolute inset-0 flex items-center justify-center">
                            <svg className="w-full h-full p-12 drop-shadow-[0_0_25px_rgba(70,13,242,0.4)] radar-blob" viewBox="0 0 100 100">
                                <defs>
                                    <linearGradient id="blobGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#460df2" stopOpacity="0.4" />
                                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.1" />
                                    </linearGradient>
                                </defs>
                                <polygon points="50,10 85,35 75,75 25,75 15,35" fill="url(#blobGrad)" stroke="#460df2" strokeWidth="1.2" strokeLinejoin="round" />
                                {[{ cx: 50, cy: 10 }, { cx: 85, cy: 35 }, { cx: 75, cy: 75 }, { cx: 25, cy: 75 }, { cx: 15, cy: 35 }].map((pt, i) => (
                                    <circle key={i} cx={pt.cx} cy={pt.cy} r="2" fill="white" className="drop-shadow-[0_0_5px_#460df2]" />
                                ))}
                            </svg>
                        </div>

                        {/* Axis Labels */}
                        <div className="absolute top-2 w-full text-center"><p className="font-black text-[9px] text-white/40 uppercase tracking-widest">Assertiveness</p><p className="text-[#460df2] font-black text-sm">92.4%</p></div>
                        <div className="absolute right-2 top-1/3 text-right"><p className="font-black text-[9px] text-white/40 uppercase tracking-widest">Jargon</p><p className="text-white/80 font-black text-sm">84%</p></div>
                        <div className="absolute bottom-2 w-full text-center"><p className="font-black text-[9px] text-white/40 uppercase tracking-widest">Stability</p><p className="text-white/80 font-black text-sm">78%</p></div>
                        <div className="absolute left-2 top-1/3 text-left"><p className="font-black text-[9px] text-white/40 uppercase tracking-widest">Fluency</p><p className="text-white/80 font-black text-sm">91%</p></div>
                        <div className="absolute top-1/2 -translate-y-4 w-full flex justify-center pointer-events-none">
                            <div className="bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                                <p className="font-black text-[9px] text-[#460df2] uppercase tracking-widest text-center">Clarity Index 8.8</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right: CEFR + Velocity */}
                <div className="space-y-6">
                    {/* CEFR Hierarchy */}
                    <div className="bg-[#15112a]/50 backdrop-blur-xl border border-white/5 rounded-[32px] p-6">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-6 text-center">CEFR Mastery Matrix</p>
                        <div className="space-y-4">
                            {[
                                { level: "A1–A2", val: 100, active: false, color: 'bg-slate-400' },
                                { level: "B1–B2", val: 82, active: true, color: 'bg-[#460df2]' },
                                { level: "C1–C2", val: 41, active: false, color: 'bg-[#8b5cf6]' },
                            ].map(tier => (
                                <div key={tier.level} className={`p-4 rounded-3xl border transition-all duration-500 ${tier.active ? 'bg-[#460df2]/10 border-[#460df2]/30 ring-1 ring-[#460df2]/20 shadow-[0_10px_20px_-10px_rgba(70,13,242,0.3)]' : 'bg-black/20 border-white/5 opacity-40'}`}>
                                    <div className="flex justify-between items-baseline mb-2">
                                        <p className="text-xs font-black text-white">{tier.level}</p>
                                        <p className={`text-sm font-black ${tier.active ? 'text-[#460df2]' : 'text-slate-600'}`}>{tier.val}%</p>
                                    </div>
                                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                        <div className={`h-full ${tier.color} transition-all duration-1000`} style={{ width: `${tier.val}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    {/* Weekly Momentum */}
                    <div className="bg-emerald-500/[0.03] border border-emerald-500/10 rounded-[32px] p-6 relative overflow-hidden group">
                        <div className="absolute -bottom-8 -right-8 size-32 bg-emerald-500/5 blur-3xl rounded-full" />
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-1">Weekly Momentum</p>
                        <div className="flex items-baseline gap-2 mb-4">
                            <p className="text-4xl font-black italic text-emerald-400">+{weeklyData[weeklyData.length - 1] - weeklyData[0]}%</p>
                            <span className="text-[10px] font-bold text-emerald-500/60 uppercase">Net Growth</span>
                        </div>
                        <svg width={svgW} height={svgH} className="w-full opacity-60 group-hover:opacity-100 transition-opacity duration-500 pt-2" viewBox={`0 0 ${svgW} ${svgH}`}>
                            <path d={`M 0,${svgH} ${sparkPath.split(' ').map((p, i) => i === 0 ? `M ${p}` : `L ${p}`).join(' ')}`} fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                            <circle cx={(6 / (pts - 1)) * svgW} cy={svgH - ((weeklyData[6] - 60) / 45) * svgH} r="4" fill="#34d399" className="animate-ping opacity-50" />
                            <circle cx={(6 / (pts - 1)) * svgW} cy={svgH - ((weeklyData[6] - 60) / 45) * svgH} r="3" fill="#34d399" />
                        </svg>
                    </div>
                </div>
            </div>

            {/* Row 2: Elite KPIs */}
            <div className="animate-card grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                    { label: "Lexical Reach", val: "88%", color: "text-[#8b5cf6]", detail: "Top 12% in Industry" },
                    { label: "Pragmatic Force", val: "94%", color: "text-emerald-400", detail: "Assertive Patterns" },
                    { label: "Structural Authority", val: "C1+", color: "text-white", detail: "Official Audit" },
                    { label: "Cognitive Load", val: `${stats.avgLatency}ms`, color: "text-orange-400", detail: "Response Velocity" },
                ].map(s => (
                    <div
                        key={s.label}
                        onMouseEnter={handleStatHover}
                        onMouseLeave={handleStatLeave}
                        className="bg-[#1a1330] border border-white/8 p-7 rounded-[35px] flex flex-col gap-3 relative overflow-hidden"
                    >
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.4em]">{s.label}</span>
                        <p className={`text-4xl font-black ${s.color} italic drop-shadow-sm`}>{s.val}</p>
                        <p className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">{s.detail}</p>
                    </div>
                ))}
            </div>

            {/* Row 3: Module Heatmap + Coach Insight */}
            <div className="animate-card grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Module Usage Hierarchy */}
                <div className="bg-[#15112a] border border-white/10 rounded-[35px] p-8">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-8">Training Allocation · Professional Path</p>
                    <div className="space-y-6">
                        {moduleUsage.map(m => (
                            <div key={m.module} className="flex items-center gap-5 group">
                                <div className={`size-8 rounded-xl ${m.color} flex items-center justify-center opacity-30 group-hover:opacity-100 transition-opacity`}>
                                    <span className="material-symbols-outlined text-white text-[16px]">{m.icon}</span>
                                </div>
                                <p className="text-[10px] font-black text-slate-400 uppercase w-28 shrink-0">{m.module}</p>
                                <div className="flex-1 bg-white/[0.03] h-2 rounded-full overflow-hidden">
                                    <div className={`h-full ${m.color} transition-all duration-1000 ease-out`} style={{ width: `${(m.sessions / maxSessions) * 100}%` }} />
                                </div>
                                <span className="text-[10px] font-black text-slate-500 w-8 text-right underline decoration-[#460df2]/30">{m.sessions}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* SPRC Elite Coach - Refined Feedback */}
                <div className="bg-[#15112a] border border-[#460df2]/20 rounded-[35px] p-8 space-y-6 relative overflow-hidden">
                    <div className="absolute -top-10 -left-10 size-40 bg-[#460df2]/5 blur-3xl" />

                    <div className="flex items-center gap-4 relative z-10">
                        <div className="size-12 rounded-2xl bg-gradient-to-br from-[#460df2] to-[#8b5cf6] flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(70,13,242,0.4)]">
                            <span className="material-symbols-outlined text-white text-[22px]">psychology</span>
                        </div>
                        <div>
                            <p className="text-[11px] font-black text-white uppercase tracking-[0.4em]">SPRC Elite <span className="text-[#460df2]">Intelligence</span></p>
                            <p className="text-[9px] text-slate-500 uppercase font-black tracking-widest mt-1">Linguistic Pattern Synthesis</p>
                        </div>
                        {sprcLoading && <div className="ml-auto size-4 border-2 border-[#460df2]/20 border-t-[#460df2] animate-spin rounded-full" />}
                    </div>

                    {sprc ? (
                        <div className="space-y-5 relative z-10">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-[#10b981]/[0.03] border border-emerald-500/10 rounded-[28px] p-5 hover:bg-[#10b981]/[0.05] transition-colors">
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="size-1.5 rounded-full bg-emerald-400" />
                                        <p className="text-[10px] font-black text-emerald-400/80 uppercase tracking-widest">Strength</p>
                                    </div>
                                    <p className="text-[13px] text-slate-300 leading-relaxed font-medium">{sprc.strength}</p>
                                </div>
                                <div className="bg-[#460df2]/[0.03] border border-[#460df2]/15 rounded-[28px] p-5 hover:bg-[#460df2]/[0.05] transition-colors">
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="size-1.5 rounded-full bg-[#8b5cf6]" />
                                        <p className="text-[10px] font-black text-[#8b5cf6] uppercase tracking-widest">Action</p>
                                    </div>
                                    <p className="text-[13px] text-slate-300 leading-relaxed font-medium">{sprc.action}</p>
                                </div>
                            </div>

                            <div className="bg-white/[0.02] border border-white/5 rounded-[28px] p-6 border-l-[#460df2] border-l-2">
                                <div className="flex items-center gap-2 mb-3">
                                    <span className="material-symbols-outlined text-[14px] text-slate-500">menu_book</span>
                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Research Context</p>
                                </div>
                                <p className="text-[12px] text-slate-400 leading-relaxed italic pr-4">&ldquo;{sprc.insight}&rdquo;</p>
                            </div>

                            {sprc.focusMetric && (
                                <div className="flex items-center justify-between px-6 py-5 bg-gradient-to-r from-orange-400/5 to-transparent border border-orange-400/10 rounded-3xl group">
                                    <div>
                                        <p className="text-[10px] font-black text-orange-400 uppercase tracking-[0.4em]">Target Metric</p>
                                        <p className="text-sm font-black text-white mt-1 uppercase italic tracking-wider">{sprc.focusMetric.name}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-black text-orange-400 drop-shadow-[0_0_10px_rgba(251,146,60,0.2)]">{sprc.focusMetric.currentValue}</p>
                                        <p className="text-[9px] text-slate-600 uppercase font-black">Velocity Target: {sprc.focusMetric.target}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-48 gap-4">
                            <div className="size-8 border-2 border-slate-800 border-t-[#460df2] animate-spin rounded-full" />
                            <p className="text-[10px] text-slate-600 font-black uppercase tracking-[0.4em]">Synthesizing Executive Audit...</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
