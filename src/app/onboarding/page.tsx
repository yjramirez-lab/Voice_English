"use client";

import React, { useState, useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { useProfile } from '@/hooks/useProfile';
import { useRouter } from 'next/navigation';
import type { ExtractedProfile } from '@/app/api/extract-skills/route';

export default function OnboardingPage() {
    const { updateProfile } = useProfile();
    const router = useRouter();

    const [step, setStep] = useState<'upload' | 'scanning' | 'results'>('upload');
    const [textInput, setTextInput] = useState('');
    const [extractedProfile, setExtractedProfile] = useState<ExtractedProfile | null>(null);
    const [filename, setFilename] = useState<string | null>(null);
    const [isExtracting, setIsExtracting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const containerRef = useRef<HTMLDivElement>(null);
    const scanLineRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Y-only entrance — NEVER opacity:0 (causes dark flash)
    useEffect(() => {
        if (containerRef.current) {
            gsap.from(containerRef.current.querySelectorAll('.animate-card'), {
                y: 18, duration: 0.7, stagger: 0.08, ease: "power3.out", clearProps: "transform"
            });
        }
    }, []);

    const runScanAnimation = () => {
        setStep('scanning');
        if (scanLineRef.current) {
            gsap.to(scanLineRef.current, {
                top: '100%', duration: 2.5, repeat: 2, yoyo: true, ease: "sine.inOut"
            });
        }
    };

    const extractProfile = async (text: string) => {
        setIsExtracting(true);
        setError(null);
        runScanAnimation();
        try {
            const res = await fetch('/api/extract-skills', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cvText: text }),
            });
            const profile: ExtractedProfile = await res.json();
            setExtractedProfile(profile);
            updateProfile({
                role: profile.role,
                industry: profile.industry,
                skills: profile.skills,
            });
            setStep('results');
        } catch {
            setError('Extraction failed. Please try again.');
            setStep('upload');
        } finally {
            setIsExtracting(false);
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setFilename(file.name);

        const reader = new FileReader();
        reader.onload = (ev) => {
            const text = ev.target?.result as string;
            if (text && text.trim().length > 0) {
                extractProfile(text);
            }
        };
        reader.readAsText(file);
    };

    const handleTextSubmit = () => {
        if (textInput.trim().length < 20) {
            setError('Please enter at least 20 characters.');
            return;
        }
        extractProfile(textInput);
    };

    return (
        <div ref={containerRef} className="max-w-4xl mx-auto py-8 space-y-8 pb-16">

            {/* Header */}
            <div className="animate-card text-center space-y-3">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#460df2]/10 border border-[#460df2]/20 rounded-full">
                    <span className="size-1.5 rounded-full bg-[#460df2] animate-ping" />
                    <span className="text-[9px] font-black uppercase tracking-[.2em] text-[#460df2]">Knowledge Alignment Protocol</span>
                </div>
                <h2 className="text-5xl font-black tracking-tighter uppercase italic">
                    Neural <span className="text-[#460df2]">Immersion</span>
                </h2>
                <p className="text-slate-500 font-bold uppercase tracking-widest text-xs max-w-md mx-auto leading-loose">
                    Upload your CV or paste your professional summary. Our AI will extract your skills and calibrate your learning path.
                </p>
            </div>

            {/* Step: Upload */}
            {step === 'upload' && (
                <div className="animate-card space-y-5">
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl px-5 py-3 text-xs text-red-400 font-bold">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* CV File Upload */}
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="bg-[#15112a] border-2 border-dashed border-[#460df2]/25 rounded-3xl p-10 flex flex-col items-center text-center group hover:border-[#460df2]/50 transition-colors cursor-pointer"
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".txt,.pdf,.doc,.docx"
                                className="hidden"
                                onChange={handleFileUpload}
                            />
                            <div className="size-20 rounded-2xl bg-[#460df2]/10 border border-[#460df2]/20 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                                <span className="material-symbols-outlined text-[#460df2]" style={{ fontSize: '36px' }}>upload_file</span>
                            </div>
                            <h3 className="text-xl font-black uppercase italic tracking-tight mb-1">Upload CV</h3>
                            <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest mb-4">TXT, PDF, DOCX</p>
                            {filename && (
                                <div className="text-[9px] text-emerald-400 font-black uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-1">
                                    {filename}
                                </div>
                            )}
                            {!filename && (
                                <span className="text-[10px] text-slate-600 font-bold">Click or drop file here</span>
                            )}
                        </div>

                        {/* Direct Text Input */}
                        <div className="bg-[#15112a] border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
                            <div className="flex items-center gap-3">
                                <div className="size-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                                    <span className="material-symbols-outlined text-slate-400" style={{ fontSize: '18px' }}>edit_note</span>
                                </div>
                                <div>
                                    <h3 className="font-black uppercase italic tracking-tight text-sm">Direct Input</h3>
                                    <p className="text-[9px] text-slate-500 uppercase tracking-widest">Paste professional summary</p>
                                </div>
                            </div>
                            <textarea
                                value={textInput}
                                onChange={e => { setTextInput(e.target.value); setError(null); }}
                                className="flex-1 min-h-[140px] bg-black/20 border border-white/5 rounded-2xl p-4 text-sm text-slate-300 resize-none focus:outline-none focus:border-[#460df2]/30 placeholder:text-slate-700 transition-colors"
                                placeholder="e.g. Senior Product Manager with 8 years in B2B SaaS, specializing in enterprise integrations and cross-functional leadership..."
                            />
                            <div className="flex items-center justify-between">
                                <span className={`text-[9px] font-bold ${textInput.length >= 20 ? 'text-emerald-400' : 'text-slate-600'}`}>
                                    {textInput.length} / 20+ chars
                                </span>
                                <button
                                    onClick={handleTextSubmit}
                                    disabled={textInput.length < 20 || isExtracting}
                                    className={`px-6 py-2.5 rounded-2xl font-black text-[10px] uppercase tracking-[.2em] transition-all ${textInput.length >= 20 && !isExtracting
                                            ? 'bg-[#460df2]/15 border border-[#460df2]/30 text-[#8b5cf6] hover:bg-[#460df2]/25'
                                            : 'bg-white/5 border border-white/5 text-slate-600 cursor-not-allowed'
                                        }`}
                                >
                                    Analyze &rarr;
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Example / hint */}
                    <div className="bg-white/3 border border-white/5 rounded-2xl px-5 py-4 flex items-start gap-3">
                        <span className="material-symbols-outlined text-slate-500 shrink-0" style={{ fontSize: '16px' }}>info</span>
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                            Your CV text is processed by AI and never stored on our servers. The extracted skills calibrate your Market Readiness Index and personalize every simulation.
                        </p>
                    </div>
                </div>
            )}

            {/* Step: Scanning */}
            {step === 'scanning' && (
                <div className="animate-card flex flex-col items-center space-y-8 py-10">
                    <div className="relative w-64 h-80 bg-[#15112a] border border-[#460df2]/30 rounded-[40px] overflow-hidden shadow-2xl scanning">
                        <div ref={scanLineRef} className="scan-line z-40" />
                        <div className="p-8 space-y-5 opacity-20 relative z-10">
                            {[75, 50, 90, 60, 40].map((w, i) => (
                                <div key={i} className="h-3 bg-white/40 rounded-full" style={{ width: `${w}%` }} />
                            ))}
                            <div className="h-24 bg-white/20 rounded-3xl" />
                        </div>
                        <div className="absolute inset-x-0 bottom-6 text-center z-20">
                            <p className="text-[8px] font-black text-[#460df2] uppercase tracking-[.5em] animate-pulse">Extracting Knowledge Spikes</p>
                        </div>
                    </div>
                    <div className="text-center space-y-3">
                        <div className="flex items-center justify-center gap-3 mb-2">
                            <div className="size-4 border-2 border-[#460df2]/30 border-t-[#460df2] animate-spin rounded-full" />
                            <h4 className="text-xl font-black italic uppercase tracking-tighter">Synthesizing Profile...</h4>
                        </div>
                        <div className="w-64 bg-white/5 h-1.5 rounded-full overflow-hidden mx-auto">
                            <div className="bg-[#460df2] h-full shadow-[0_0_12px_#460df2] animate-pulse" style={{ width: '80%' }} />
                        </div>
                        <p className="text-[9px] text-slate-500 uppercase tracking-widest">AI is analyzing your professional DNA</p>
                    </div>
                </div>
            )}

            {/* Step: Results */}
            {step === 'results' && extractedProfile && (
                <div className="space-y-6 animate-card">
                    {/* Success banner */}
                    <div className="bg-emerald-500/8 border-2 border-emerald-500/30 rounded-3xl p-7 text-center space-y-3">
                        <div className="size-16 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.4)]">
                            <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>verified</span>
                        </div>
                        <h3 className="text-3xl font-black uppercase italic tracking-tighter">Alignment Verified</h3>
                        <p className="text-slate-400 text-sm">{extractedProfile.summary}</p>
                    </div>

                    {/* Profile details */}
                    <div className="grid grid-cols-3 gap-4">
                        {[
                            { label: 'Role', value: extractedProfile.role, icon: 'badge' },
                            { label: 'Industry', value: extractedProfile.industry, icon: 'corporate_fare' },
                            { label: 'Level', value: extractedProfile.experienceLevel, icon: 'trending_up' },
                        ].map(item => (
                            <div key={item.label} className="bg-[#15112a] border border-white/10 rounded-2xl p-4 text-center">
                                <span className="material-symbols-outlined text-[#460df2] mb-2" style={{ fontSize: '18px' }}>{item.icon}</span>
                                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{item.label}</p>
                                <p className="text-sm font-black text-white mt-1 italic">{item.value}</p>
                            </div>
                        ))}
                    </div>

                    {/* Extracted skills */}
                    <div className="bg-[#15112a] border border-white/10 rounded-3xl p-6">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Extracted Skills</p>
                        <div className="flex flex-wrap gap-3">
                            {extractedProfile.skills.map(skill => (
                                <div
                                    key={skill}
                                    className="bg-[#460df2]/10 border border-[#460df2]/25 rounded-xl px-4 py-2 text-[10px] font-black text-[#8b5cf6] uppercase tracking-widest hover:bg-[#460df2]/20 transition-colors cursor-default"
                                >
                                    {skill}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* CTA */}
                    <button
                        onClick={() => router.push('/')}
                        className="w-full py-5 bg-[#460df2] text-white rounded-[32px] font-black text-lg uppercase tracking-[.2em] hover:brightness-110 transition-all shadow-2xl shadow-[#460df2]/40 active:scale-98 flex items-center justify-center gap-4 group"
                    >
                        Enter Professional Immersion
                        <span className="material-symbols-outlined group-hover:translate-x-2 transition-transform" style={{ fontSize: '22px' }}>arrow_forward</span>
                    </button>

                    <button
                        onClick={() => { setStep('upload'); setExtractedProfile(null); setFilename(null); setTextInput(''); }}
                        className="w-full py-3 bg-white/5 border border-white/8 rounded-2xl text-[10px] font-black text-slate-500 uppercase tracking-widest hover:bg-white/10 transition-all"
                    >
                        Re-upload Profile
                    </button>
                </div>
            )}
        </div>
    );
}
