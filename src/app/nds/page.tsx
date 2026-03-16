"use client";
// Last refresh: 2026-03-15T22:35

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSessionLog } from '@/hooks/useSessionLog';
import { gsap } from 'gsap';
import { useVoice } from '@/hooks/useVoice';

interface NDSPhrase {
    id: string;
    text: string;
    translation: string;
    level: string;
    focus: string;
}

const SAMPLE_PHRASES: NDSPhrase[] = [
    { id: '1', text: "I'd like to circle back on the strategic implications of this proposal.", translation: "Quiero retomar las implicaciones estratégicas de esta propuesta.", level: "C1", focus: "Hedging Language" },
    { id: '2', text: "We need to leverage our core competencies to drive sustainable growth.", translation: "Necesitamos aprovechar nuestras competencias clave para impulsar el crecimiento sostenible.", level: "C1", focus: "Business Jargon" },
    { id: '3', text: "Let me push back slightly — I think we're overlooking a critical dependency here.", translation: "Permíteme disentir levemente — creo que estamos pasando por alto una dependencia crítica.", level: "C2", focus: "Assertive Disagreement" },
    { id: '4', text: "The rollout trajectory looks promising, subject to final stakeholder sign-off.", translation: "La trayectoria de implementación parece prometedora, sujeta a la aprobación final de los stakeholders.", level: "C1", focus: "Conditional Framing" },
];

type Phase = 'ready' | 'listening' | 'recording' | 'analyzing' | 'result';

export default function NDSPage() {
    const containerRef = useRef<HTMLDivElement>(null);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [phase, setPhase] = useState<Phase>('ready');
    const [score, setScore] = useState<number | null>(null);
    const [feedback, setFeedback] = useState('');
    const [sessionScores, setSessionScores] = useState<number[]>([]);

    // Global Voice OS
    const { isActive, lastTranscript, lastError, lastAudioBlob, startVoice, speak, resetTranscript } = useVoice();
    const { logSession } = useSessionLog();

    // Debug logger
    const log = useCallback((message: string) => {
        console.log(message);
    }, []);

    useEffect(() => {
        if (containerRef.current) {
            gsap.from(containerRef.current.querySelectorAll('.animate-card'), {
                y: 16, duration: 0.6, stagger: 0.08, ease: "power3.out", clearProps: "transform"
            });
        }
        log('🎯 NDS Page ready');
    }, [log]);

    const currentPhrase = SAMPLE_PHRASES[currentIdx];
    const [analysis, setAnalysis] = useState<{
        communication: Record<string, number>,
        voice: Record<string, number>,
        professionalism: Record<string, number>,
        performance: Record<string, number>,
        similarity: number
    } | null>(null);

    // Browser Speech Synthesis
    const [isBrowserSpeechReady, setIsBrowserSpeechReady] = useState(false);
    const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

    useEffect(() => {
        const loadVoices = () => {
            const voices = speechSynthesis.getVoices();
            setAvailableVoices(voices);
            setIsBrowserSpeechReady(voices.length > 0);

            const englishVoices = voices.filter(v => v.lang.startsWith('en'));
            if (englishVoices.length > 0) {
                log(`✅ TTS Active (${englishVoices.length} voices)`);
            }
        };

        loadVoices();
        if (typeof speechSynthesis !== 'undefined') {
            speechSynthesis.onvoiceschanged = loadVoices;
        }

        return () => {
            if (typeof speechSynthesis !== 'undefined') speechSynthesis.onvoiceschanged = null;
        };
    }, [log]);

    const processShadowingResult = useCallback(async () => {
        log('🔍 Analyzing your speech...');
        setPhase('analyzing');

        let finalTranscript = lastTranscript.replace(/\.\.\.$/, '').trim();

        // FALLBACK: If browser STT failed (empty transcript) but we have audio, use API
        if (!finalTranscript && lastAudioBlob) {
            log('🛰️ Browser STT empty, attempting server-side transcription fallback...');
            try {
                const formData = new FormData();
                formData.append('file', lastAudioBlob, 'recording.webm');

                const response = await fetch('/api/voice/transcribe', {
                    method: 'POST',
                    body: formData
                });

                if (response.ok) {
                    const data = await response.json();
                    if (data.transcript) {
                        log(`✅ API Transcription: "${data.transcript}"`);
                        finalTranscript = data.transcript;
                    }
                } else {
                    console.warn('[Transcription Fallback Failed]');
                }
            } catch (error) {
                console.error('[Transcription Fallback Error]:', error);
            }
        }

        // Allow some time for UI to show "Analyzing"
        await new Promise(r => setTimeout(r, 600));

        const modelText = currentPhrase.text.toLowerCase();
        const yourText = finalTranscript.toLowerCase();

        log(`📝 Final Text to Compare: "${yourText}"`);

        // Basic comparison logic
        const modelWords = modelText.split(/\s+/).filter(w => w.length > 3);
        const yourWords = yourText.split(/\s+/).filter(w => w.length > 3);

        const matchedWords = modelWords.filter(word =>
            yourWords.some(y => y.includes(word) || word.includes(y))
        );
        const wordSimilarity = modelWords.length > 0 ? matchedWords.length / modelWords.length : 0;
        const lengthSimilarity = modelText.length > 0 ? 1 - Math.abs(modelText.length - yourText.length) / Math.max(modelText.length, yourText.length) : 0;
        const similarityScore = Math.round(((wordSimilarity * 0.7) + (lengthSimilarity * 0.3)) * 100);

        const mockAnalysis = {
            communication: { fluency: 70 + Math.random() * 25, clarity: 70 + Math.random() * 25 },
            voice: { confidence: 60 + Math.random() * 35, speed: 70 + Math.random() * 20 },
            professionalism: { context: 80, impact: 75 },
            performance: { accuracy: similarityScore },
            similarity: similarityScore
        };

        const totalScore = Math.round((mockAnalysis.communication.fluency + similarityScore) / 2);

        setScore(totalScore);
        setAnalysis(mockAnalysis);
        setSessionScores(s => [...s, totalScore]);
        setFeedback(similarityScore >= 80 ? 'Excellent pronunciation!' : similarityScore >= 60 ? 'Good effort, keep it up!' : 'Try to speak more clearly.');

        logSession('nds', { score: totalScore, similarity: similarityScore });
        setPhase('result');
    }, [currentPhrase.text, lastTranscript, lastAudioBlob, log, logSession]);

    const playModel = useCallback(async () => {
        log('▶️ Playing model...');
        setPhase('listening');
        resetTranscript();

        if (isBrowserSpeechReady && availableVoices.length > 0) {
            const pref = ['Google', 'Microsoft', 'Natural', 'Neural', 'Premium'];
            const ev = availableVoices.filter(v => v.lang.startsWith('en'));
            const voice = ev.find(v => pref.some(k => v.name.includes(k)) && v.lang.includes('US')) || ev[0];

            log(`🔊 Voice: ${voice.name}`);

            const utt = new SpeechSynthesisUtterance(currentPhrase.text);
            utt.voice = voice;
            utt.rate = 0.85;
            utt.onstart = () => { resetTranscript(); };
            utt.onend = () => {
                setPhase('recording');
                log('🎤 Your turn! Speak now...');
            };
            utt.onerror = () => {
                setPhase('recording');
                log('⚠️ TTS Error, starting recorder anyway');
            };
            speechSynthesis.speak(utt);
        } else {
            await speak(currentPhrase.text);
            setPhase('recording');
        }
    }, [currentPhrase.text, isBrowserSpeechReady, availableVoices, speak, log, resetTranscript]);

    const nextPhrase = () => {
        setCurrentIdx(i => (i + 1) % SAMPLE_PHRASES.length);
        setPhase('ready');
        setScore(null);
        setAnalysis(null);
        setFeedback('');
        resetTranscript();
    };

    return (
        <div ref={containerRef} className="max-w-4xl mx-auto py-8 space-y-6 pb-16">
            {/* Header */}
            <div className="animate-card flex justify-between items-end">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#460df2]/10 border border-[#460df2]/20 rounded-full mb-3">
                        <span className="material-symbols-outlined text-[#460df2]" style={{ fontSize: '14px' }}>graphic_eq</span>
                        <span className="text-[8px] font-black uppercase tracking-[.25em] text-[#460df2]">Neural Shadowing</span>
                    </div>
                    <h2 className="text-4xl font-black uppercase italic tracking-tighter text-white">
                        Voice <span className="text-[#460df2]">Shadowing</span>
                    </h2>
                </div>
                {sessionScores.length > 0 && (
                    <div className="text-right">
                        <p className="text-[8px] font-black uppercase tracking-widest text-white/40">Avg Score</p>
                        <p className="text-3xl font-black text-emerald-400">
                            {Math.round(sessionScores.reduce((a, b) => a + b, 0) / sessionScores.length)}%
                        </p>
                    </div>
                )}
            </div>

            {/* Phrase Card */}
            <div className="animate-card bg-[#15112a] border border-white/10 rounded-3xl p-8 space-y-5">
                <div className="flex gap-2">
                    <span className="px-2.5 py-1 bg-[#460df2]/10 border border-[#460df2]/15 rounded-lg text-[9px] font-black text-[#8b5cf6] uppercase tracking-widest">
                        {currentPhrase.level}
                    </span>
                    <span className="px-2.5 py-1 bg-white/5 border border-white/5 rounded-lg text-[9px] font-black text-slate-500 uppercase tracking-widest">
                        {currentPhrase.focus}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-6">
                    <div className="flex-1">
                        <p className="text-2xl font-bold text-white leading-tight mb-2 italic">
                            &ldquo;{currentPhrase.text}&rdquo;
                        </p>
                        <p className="text-sm text-slate-500 italic">{currentPhrase.translation}</p>
                    </div>
                    <button
                        onClick={playModel}
                        disabled={phase === 'listening' || phase === 'recording'}
                        className="size-16 rounded-2xl bg-[#460df2] border-b-4 border-[#3009b0] flex items-center justify-center hover:brightness-110 active:border-b-0 active:translate-y-1 transition-all disabled:opacity-30"
                    >
                        <span className="material-symbols-outlined text-3xl text-white">
                            {phase === 'listening' ? 'volume_up' : 'play_arrow'}
                        </span>
                    </button>
                </div>
            </div>

            {/* FLOATING REAL-TIME SPEECH BUBBLE */}
            {(phase === 'recording' || lastTranscript || lastError) && isActive && (
                <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-xl px-6 z-50 animate-in fade-in slide-in-from-bottom-10 duration-500">
                    <div className={`${lastError ? 'bg-amber-600' : 'bg-[#460df2]'} border-2 border-white/20 rounded-[32px] p-8 shadow-[0_20px_80px_-15px_rgba(70,13,242,0.6)] backdrop-blur-2xl relative transition-colors duration-500`}>
                        {/* Glow effect */}
                        {!lastError && <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-600 rounded-[34px] blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>}

                        <div className="relative flex flex-col items-center gap-4">
                            <div className="flex items-center gap-3">
                                {lastError ? (
                                    <span className="material-symbols-outlined text-white text-sm">warning</span>
                                ) : (
                                    <span className="size-3 rounded-full bg-red-500 animate-ping" />
                                )}
                                <span className="text-[10px] font-black text-white/70 uppercase tracking-[.4em]">
                                    {lastError ? 'Voice System Alert' : 'Live Captions'}
                                </span>
                            </div>

                            <div className="min-h-[60px] flex items-center justify-center w-full">
                                {lastError ? (
                                    <div className="text-center space-y-2">
                                        <p className="text-lg font-bold text-white leading-tight uppercase tracking-tighter">
                                            {lastError === 'network' ? 'Voice Connection Blocked' : `Voice Error: ${lastError}`}
                                        </p>
                                        <p className="text-[10px] text-white/90 font-medium uppercase tracking-widest max-w-sm mx-auto leading-relaxed">
                                            {lastError === 'network'
                                                ? 'Brave restricts this feature. For the best experience, use Google Chrome or Microsoft Edge, or enable "Google Services for Speech" in Settings.'
                                                : 'Something went wrong with the microphone service. Please refresh the page.'}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-2xl md:text-3xl font-black text-white text-center leading-tight italic drop-shadow-sm">
                                        {lastTranscript ? `&ldquo;${lastTranscript}&rdquo;` : "Ready... Start speaking!"}
                                    </p>
                                )}
                            </div>

                            {phase === 'recording' && (
                                <button
                                    onClick={processShadowingResult}
                                    className="mt-4 px-12 py-4 bg-white text-[#460df2] rounded-2xl text-[12px] font-bold uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-2xl"
                                >
                                    Finish & Analyze
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Main Activation */}
            {!isActive && phase === 'ready' && (
                <button
                    onClick={startVoice}
                    className="animate-card w-full py-6 bg-slate-800 border border-white/10 text-white rounded-3xl font-black text-sm uppercase tracking-[.3em] hover:bg-slate-700 active:scale-98 transition-all"
                >
                    Connect Voice OS
                </button>
            )}

            {/* Results Grid */}
            {phase === 'result' && analysis && (
                <div className="animate-card space-y-4">
                    <div className="bg-[#460df2]/10 border-2 border-[#460df2]/30 rounded-3xl p-8 text-center">
                        <p className="text-[10px] font-black text-[#8b5cf6] uppercase tracking-widest mb-2">Shadowing Accuracy</p>
                        <p className="text-7xl font-black text-white italic mb-4">{score}%</p>
                        <p className="text-slate-400 font-medium italic text-lg">&ldquo;{feedback}&rdquo;</p>

                        <div className="mt-8 flex justify-center gap-4">
                            <button onClick={playModel} className="px-6 py-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black text-slate-300 uppercase tracking-widest hover:bg-white/10">Retry Phrase</button>
                            <button onClick={nextPhrase} className="px-6 py-2.5 bg-[#460df2] rounded-xl text-[10px] font-black text-white uppercase tracking-widest hover:brightness-110">Next Strategy</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
