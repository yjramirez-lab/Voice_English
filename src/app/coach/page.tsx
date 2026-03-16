"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { useProfile } from '@/hooks/useProfile';

interface Question {
    id: number;
    text: string;
    options: string[];
    correct: number;
    rationale: string;
}

interface Quiz {
    id: string;
    role: string;
    topic: string;
    questions: Question[];
}

export default function CoachPage() {
    const { addXP } = useProfile();
    const [quiz, setQuiz] = useState<Quiz | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selected, setSelected] = useState<number | null>(null);
    const [showRationale, setShowRationale] = useState(false);
    const [score, setScore] = useState(0);
    const [loading, setLoading] = useState(true);
    const [finished, setFinished] = useState(false);

    useEffect(() => {
        const fetchQuiz = async () => {
            try {
                const res = await fetch('/api/generate-quiz');
                const data = await res.json();
                if (data.ok) setQuiz(data.quiz);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchQuiz();
    }, []);

    useEffect(() => {
        gsap.fromTo(".quiz-card",
            { opacity: 0, y: 30, scale: 0.95 },
            { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" }
        );
    }, [currentIndex, loading]);

    const handleOptionSelect = (idx: number) => {
        if (selected !== null) return;
        setSelected(idx);
        setShowRationale(true);
        if (idx === quiz?.questions[currentIndex].correct) {
            setScore(s => s + 1);
            addXP(25); // Reward 25 XP per correct answer
        }
    };

    const nextQuestion = () => {
        if (!quiz) return;
        if (currentIndex < quiz.questions.length - 1) {
            setCurrentIndex(currentIndex + 1);
            setSelected(null);
            setShowRationale(false);
        } else {
            setFinished(true);
            addXP(50); // Finish bonus
        }
    };

    if (loading) return (
        <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center">
            <div className="animate-pulse text-xl font-light tracking-widest text-cyan-400/80">
                ANA-LIZING RECENT ERRORS...
            </div>
        </div>
    );

    if (finished) return (
        <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-900/10 via-black to-black">
            <div className="quiz-card p-12 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-3xl text-center max-w-lg w-full">
                <div className="text-5xl mb-6">🎯</div>
                <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                    Coach Audit Complete
                </h1>
                <p className="text-white/60 mb-8 leading-relaxed">
                    You&apos;ve successfully addressed 3 key linguistic weak spots identified in your last session.
                </p>
                <div className="flex justify-center gap-12 mb-8">
                    <div className="text-center">
                        <div className="text-2xl font-mono text-cyan-400">+{score * 25 + 50}</div>
                        <div className="text-[10px] uppercase tracking-widest text-white/40">Total XP</div>
                    </div>
                    <div className="text-center border-l border-white/10 pl-12">
                        <div className="text-2xl font-mono text-blue-400">{score}/{quiz?.questions.length}</div>
                        <div className="text-[10px] uppercase tracking-widest text-white/40">Accuracy</div>
                    </div>
                </div>
                <Link href="/" className="inline-block px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/10 rounded-full transition-all text-sm font-medium tracking-wide">
                    Return to Dashboard
                </Link>
            </div>
        </div>
    );

    const question = quiz?.questions[currentIndex];

    return (
        <main className="min-h-screen bg-[#050505] text-white p-6 md:p-12 relative overflow-hidden font-[family-name:var(--font-outfit)]">
            {/* Background Element */}
            <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-500/10 blur-[120px] rounded-full pointer-events-none"></div>

            <div className="max-w-4xl mx-auto flex flex-col items-center">
                {/* Header Info */}
                <div className="w-full flex justify-between items-center mb-12 opacity-60">
                    <div className="text-xs uppercase tracking-widest flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                        AI Coach: {quiz?.role} Phase
                    </div>
                    <div className="text-xs font-mono">
                        PEDAGOGICAL REINFORCEMENT: ITEM {currentIndex + 1}/{quiz?.questions.length}
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-[2px] bg-white/5 mb-16 relative overflow-hidden">
                    <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-700 ease-out"
                        style={{ width: `${((currentIndex + 1) / (quiz?.questions.length || 1)) * 100}%` }}
                    />
                </div>

                {/* Question Area */}
                <div className="quiz-card w-full p-10 md:p-16 rounded-[40px] bg-white/[0.03] border border-white/10 backdrop-blur-2xl relative">
                    <h2 className="text-2xl md:text-3xl font-medium leading-tight mb-12">
                        {question?.text}
                    </h2>

                    <div className="grid grid-cols-1 gap-4 mb-12">
                        {question?.options.map((opt, idx) => (
                            <button
                                key={idx}
                                onClick={() => handleOptionSelect(idx)}
                                className={`group p-6 rounded-2xl border transition-all text-left text-base ${selected === idx
                                    ? idx === question.correct
                                        ? 'bg-green-500/20 border-green-500/50 text-white'
                                        : 'bg-red-500/20 border-red-500/50 text-white'
                                    : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/20 text-white/70'
                                    }`}
                                disabled={selected !== null}
                            >
                                <div className="flex gap-4 items-center">
                                    <span className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-xs font-mono group-hover:border-white/30">
                                        {String.fromCharCode(65 + idx)}
                                    </span>
                                    {opt}
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Rationale View */}
                    {showRationale && (
                        <div className="animate-in fade-in slide-in-from-top-4 duration-500">
                            <div className={`p-6 rounded-2xl mb-8 ${selected === question?.correct ? 'bg-cyan-500/10 border-l-2 border-cyan-400' : 'bg-red-500/10 border-l-2 border-red-400'}`}>
                                <div className="text-xs uppercase tracking-widest mb-2 opacity-60">Coach Assessment</div>
                                <p className="text-sm font-light leading-relaxed text-white/80">
                                    {question?.rationale}
                                </p>
                            </div>
                            <button
                                onClick={nextQuestion}
                                className="w-full py-5 rounded-2xl bg-white text-black font-bold text-sm uppercase tracking-widest hover:bg-cyan-400 transition-colors shadow-2xl shadow-cyan-500/20"
                            >
                                Continue Reinforcement
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}
