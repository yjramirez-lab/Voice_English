"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSessionLog } from '@/hooks/useSessionLog';
import { gsap } from 'gsap';
import { useProfile } from '@/hooks/useProfile';

type ExerciseType = 'grammar' | 'vocabulary' | 'sentence';
type Difficulty = 'easy' | 'medium' | 'hard';

interface Exercise {
    id: string;
    question: string;
    options?: string[];
    correctAnswer: string;
    explanation: string;
}

interface SessionStats { correct: number; total: number; streak: number; }

const EXERCISE_DESCRIPTIONS: Record<ExerciseType, { title: string; icon: string; desc: string }> = {
    grammar: { title: 'Grammar', icon: 'edit_note', desc: 'Error correction & fill-in-the-blank' },
    vocabulary: { title: 'Vocabulary', icon: 'abc', desc: 'C1 business lexicon & collocations' },
    sentence: { title: 'Structure', icon: 'format_quote', desc: 'Reorder & rebuild executive sentences' },
};

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
    easy: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    medium: 'text-[#8b5cf6] bg-[#460df2]/10 border-[#460df2]/20',
    hard: 'text-red-400 bg-red-400/10 border-red-400/20',
};

// Fallback exercises if API is unavailable
const FALLBACK: Record<ExerciseType, Exercise[]> = {
    grammar: [
        { id: 'g1', question: "Choose the correct form: 'The project __ been approved.' ", options: ['has', 'have', 'had have', 'is'], correctAnswer: 'has', explanation: "Use 'has' (present perfect) with singular subject 'project' to indicate recent completion." },
        { id: 'g2', question: "Correct the error: 'The team are working very hardly on the deliverable.'", options: ['The team is working very hard on the deliverable.', 'The team are working very hard on the deliverable.', 'The team is working very hardly on the deliverable.', 'No error.'], correctAnswer: 'The team is working very hard on the deliverable.', explanation: "'Team' takes singular verb in formal English. 'Hardly' means 'scarcely'; 'hard' is the correct adverb for effort." },
    ],
    vocabulary: [
        { id: 'v1', question: "Which word best completes: 'We need to __ our Q3 targets to reflect current market conditions.'", options: ['calibrate', 'resize', 'fix', 're-say'], correctAnswer: 'calibrate', explanation: "'Calibrate' is precise C1 vocabulary for adjusting metrics or targets to match real conditions." },
    ],
    sentence: [
        { id: 's1', question: "Rearrange: [stakeholder / prior / approval / any / to / obtaining / announcement / is / launch]", options: ['Prior to any announcement, obtaining stakeholder approval is launch.', 'Prior to any launch announcement, obtaining stakeholder approval is essential.', 'Obtaining stakeholder approval is to prior any launch announcement.', 'Any announcement is prior to obtaining stakeholder approval launch.'], correctAnswer: 'Prior to any launch announcement, obtaining stakeholder approval is essential.', explanation: "The executive structure leads with the condition (Prior to…), then states the imperative clearly." },
    ],
};

export default function FundamentalsPage() {
    const { profile } = useProfile();
    const containerRef = useRef<HTMLDivElement>(null);
    const [activeTab, setActiveTab] = useState<ExerciseType>('grammar');
    const [difficulty, setDifficulty] = useState<Difficulty>('medium');
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [stats, setStats] = useState<SessionStats>({ correct: 0, total: 0, streak: 0 });
    const [showExplanation, setShowExplanation] = useState(false);
    const { logSession } = useSessionLog();

    useEffect(() => {
        if (containerRef.current) {
            gsap.from(containerRef.current.querySelectorAll('.animate-card'), {
                y: 16, duration: 0.6, stagger: 0.08, ease: "power3.out", clearProps: "transform"
            });
        }
    }, []);

    const loadExercises = useCallback(async (type: ExerciseType, diff: Difficulty) => {
        setIsLoading(true);
        setCurrentIdx(0);
        setSelectedAnswer(null);
        setShowExplanation(false);
        try {
            const res = await fetch('/api/fundamentals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    cefrLevel: profile.cefr || 'B2',
                    industry: profile.industry || 'Technology',
                    exerciseType: type,
                    difficulty: diff,
                }),
            });
            const data = await res.json();
            if (data.exercises && data.exercises.length > 0) {
                setExercises(data.exercises);
            } else {
                setExercises(FALLBACK[type]);
            }
        } catch {
            setExercises(FALLBACK[type]);
        } finally {
            setIsLoading(false);
        }
    }, [profile.cefr, profile.industry]);

    useEffect(() => { loadExercises(activeTab, difficulty); }, [activeTab, difficulty, loadExercises]);

    const current = exercises[currentIdx];

    const handleAnswer = (answer: string) => {
        if (selectedAnswer) return;
        setSelectedAnswer(answer);
        setShowExplanation(true);
        const isCorrect = answer === current.correctAnswer;
        setStats(s => ({
            correct: s.correct + (isCorrect ? 1 : 0),
            total: s.total + 1,
            streak: isCorrect ? s.streak + 1 : 0,
        }));
        logSession('fundamentals', {
            exerciseType: activeTab,
            difficulty,
            correct: isCorrect ? 1 : 0,
            cefrTarget: profile.cefr ?? 'B2',
        });
    };

    const nextExercise = () => {
        if (currentIdx < exercises.length - 1) {
            setCurrentIdx(i => i + 1);
            setSelectedAnswer(null);
            setShowExplanation(false);
        } else {
            loadExercises(activeTab, difficulty);
        }
    };

    const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : null;

    /* ── SUB-COMPONENT: WORD REORDER (STRUCTURE) ── */
    const WordReorder = ({ exercise }: { exercise: Exercise }) => {
        const parts = exercise.question.replace(/[\[\]]/g, '').split(' / ');
        const [selectedParts, setSelectedParts] = useState<string[]>([]);
        const [availableParts, setAvailableParts] = useState<string[]>(parts.sort(() => Math.random() - 0.5));

        const togglePart = (part: string, mode: 'add' | 'remove') => {
            if (mode === 'add') {
                setSelectedParts([...selectedParts, part]);
                setAvailableParts(availableParts.filter(p => p !== part));
            } else {
                setAvailableParts([...availableParts, part]);
                setSelectedParts(selectedParts.filter(p => p !== part));
            }
        };

        const checkAnswer = () => {
            const result = selectedParts.join(' ');
            handleAnswer(result);
        };

        return (
            <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
                <div className="p-8 bg-black/40 border border-white/5 rounded-[40px] min-h-[120px] flex flex-wrap gap-2 items-center justify-center relative">
                    {selectedParts.length === 0 && <p className="text-[10px] text-slate-700 uppercase font-black tracking-widest absolute">Assemble strategy blocks</p>}
                    {selectedParts.map((p, i) => (
                        <button
                            key={i}
                            onClick={() => togglePart(p, 'remove')}
                            className="px-4 py-2 bg-[#460df2] border border-[#460df2]/40 rounded-xl text-xs font-bold text-white hover:brightness-110 active:scale-95 transition-all"
                        >
                            {p}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap gap-3 justify-center">
                    {availableParts.map((p, i) => (
                        <button
                            key={i}
                            onClick={() => togglePart(p, 'add')}
                            className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-white/10 transition-all active:scale-95"
                        >
                            {p}
                        </button>
                    ))}
                </div>

                {selectedParts.length > 0 && !selectedAnswer && (
                    <button
                        onClick={checkAnswer}
                        className="w-full py-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-3xl font-black text-[10px] uppercase tracking-[.3em] hover:bg-emerald-500/20 transition-all flex items-center justify-center gap-3"
                    >
                        Verify Connection
                        <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>bolt</span>
                    </button>
                )}
            </div>
        );
    };

    /* ── SUB-COMPONENT: FLASHCARD ── */
    const Flashcard = ({ exercise }: { exercise: Exercise }) => {
        const [flipped, setFlipped] = useState(false);
        return (
            <div
                onClick={() => setFlipped(!flipped)}
                className="perspective-1000 cursor-pointer h-64 group"
            >
                <div className={`relative w-full h-full transition-all duration-500 preserve-3d ${flipped ? 'rotate-y-180' : ''}`}>
                    {/* Front */}
                    <div className="absolute inset-0 backface-hidden bg-[#15112a] border border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 text-center group-hover:border-[#460df2]/40 transition-colors">
                        <span className="material-symbols-outlined text-[#460df2] mb-4" style={{ fontSize: '40px' }}>style</span>
                        <p className="text-xl font-bold tracking-tight">{exercise.question}</p>
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-6 italic">Click to reveal definition</p>
                    </div>
                    {/* Back */}
                    <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#15112a] border border-[#460df2]/30 rounded-3xl flex flex-col items-center justify-center p-8 text-center">
                        <p className="text-sm font-medium leading-relaxed text-slate-200 italic">&ldquo;{exercise.correctAnswer}&rdquo;</p>
                        <hr className="w-12 border-white/10 my-4" />
                        <p className="text-[10px] text-slate-500">{exercise.explanation}</p>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleAnswer(exercise.correctAnswer); }}
                            className="mt-6 px-6 py-2 bg-[#460df2]/20 border border-[#460df2]/40 rounded-xl text-[10px] font-black uppercase tracking-widest text-primary hover:bg-[#460df2]/40 transition-all"
                        >
                            Mastered
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div ref={containerRef} className="max-w-3xl mx-auto py-8 space-y-6 pb-16">
            <style jsx global>{`
                .perspective-1000 { perspective: 1000px; }
                .preserve-3d { transform-style: preserve-3d; }
                .backface-hidden { backface-visibility: hidden; }
                .rotate-y-180 { transform: rotateY(180deg); }
            `}</style>

            {/* Header */}
            <div className="animate-card flex justify-between items-end">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#460df2]/10 border border-[#460df2]/20 rounded-full mb-3">
                        <span className="material-symbols-outlined text-[#460df2]" style={{ fontSize: '13px' }}>menu_book</span>
                        <span className="text-[8px] font-black uppercase tracking-[.25em] text-[#460df2]">Fundamentals &amp; Structure</span>
                    </div>
                    <h2 className="text-4xl font-black uppercase italic tracking-tighter">
                        Language <span className="text-[#460df2]">Core</span>
                    </h2>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">
                        Adaptive {profile.cefr || 'B2'}→C1 exercises · {profile.industry || 'Professional'} context
                    </p>
                </div>
                {stats.total > 0 && (
                    <div className="text-right space-y-1">
                        {accuracy !== null && <p className={`text-3xl font-black ${accuracy >= 80 ? 'text-emerald-400' : accuracy >= 60 ? 'text-[#8b5cf6]' : 'text-orange-400'}`}>{accuracy}%</p>}
                        <p className="text-[8px] text-slate-600 uppercase font-black">{stats.correct}/{stats.total} correct</p>
                        {stats.streak >= 2 && <p className="text-[8px] text-orange-400 font-black uppercase">🔥 {stats.streak} streak</p>}
                    </div>
                )}
            </div>

            {/* Tab + Difficulty row */}
            <div className="animate-card flex flex-wrap gap-3 items-center justify-between">
                <div className="flex gap-2">
                    {(Object.keys(EXERCISE_DESCRIPTIONS) as ExerciseType[]).map(type => (
                        <button
                            key={type}
                            onClick={() => setActiveTab(type)}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl border text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === type
                                ? 'bg-[#15112a] border-[#460df2]/30 text-white'
                                : 'bg-white/3 border-white/5 text-slate-600 hover:text-white'
                                }`}
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>{EXERCISE_DESCRIPTIONS[type].icon}</span>
                            {EXERCISE_DESCRIPTIONS[type].title}
                        </button>
                    ))}
                </div>
                <div className="flex gap-1">
                    {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
                        <button
                            key={d}
                            onClick={() => setDifficulty(d)}
                            className={`px-3 py-1.5 rounded-xl border text-[8px] font-black uppercase tracking-widest transition-all ${difficulty === d ? DIFFICULTY_COLORS[d] : 'bg-white/3 border-white/5 text-slate-700'
                                }`}
                        >
                            {d}
                        </button>
                    ))}
                </div>
            </div>

            {/* Exercise Card */}
            <div className="animate-card min-h-[400px]">
                {isLoading ? (
                    <div className="bg-[#15112a] border border-white/5 rounded-3xl p-8 space-y-6 animate-pulse">
                        {/* Skeleton: Difficulty badge + counter */}
                        <div className="flex justify-between">
                            <div className="h-3 w-16 bg-white/5 rounded-full" />
                            <div className="h-3 w-8 bg-white/5 rounded-full" />
                        </div>
                        {/* Skeleton: Question text lines */}
                        <div className="space-y-3">
                            <div className="h-4 bg-white/5 rounded-full w-full" />
                            <div className="h-4 bg-white/5 rounded-full w-3/4" />
                        </div>
                        {/* Skeleton: 4 answer options */}
                        <div className="grid grid-cols-2 gap-3">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="h-12 bg-white/5 rounded-2xl" />
                            ))}
                        </div>
                        <p className="text-[9px] font-black text-primary/30 uppercase tracking-widest text-center">Generating adaptive exercises...</p>
                    </div>
                ) : activeTab === 'sentence' ? (
                    /* STRUCTURE MODE: WORD REORDER */
                    <div className="space-y-6">
                        <WordReorder exercise={current} />
                        {selectedAnswer && (
                            <button
                                onClick={nextExercise}
                                className="w-full py-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-3xl font-black text-[10px] uppercase tracking-[.3em] hover:bg-emerald-500/20 transition-all flex items-center justify-center gap-3"
                            >
                                Correct · Structure Stabilized
                                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>forward</span>
                            </button>
                        )}
                    </div>
                ) : activeTab === 'vocabulary' ? (
                    /* VOCABULARY MODE: FLASHCARDS */
                    <div className="space-y-6">
                        <Flashcard exercise={current} />
                        {selectedAnswer && (
                            <button
                                onClick={nextExercise}
                                className="w-full py-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-3xl font-black text-[10px] uppercase tracking-[.3em] hover:bg-emerald-500/20 transition-all flex items-center justify-center gap-3"
                            >
                                Correct · Load Next Rank
                                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>forward</span>
                            </button>
                        )}
                    </div>
                ) : current ? (
                    <div className="bg-[#15112a] border border-white/8 rounded-3xl p-7 space-y-6">
                        {/* Progress bar */}
                        <div className="flex items-center gap-3">
                            <div className="flex-1 bg-white/5 h-1 rounded-full overflow-hidden">
                                <div
                                    className="bg-[#460df2] h-full transition-all duration-500"
                                    style={{ width: `${((currentIdx + 1) / exercises.length) * 100}%` }}
                                />
                            </div>
                            <span className="text-[8px] font-black text-slate-600 uppercase">{currentIdx + 1}/{exercises.length}</span>
                        </div>

                        {/* Question */}
                        <div>
                            <div className="flex gap-2 mb-4">
                                <span className="px-2.5 py-1 bg-[#460df2]/10 border border-[#460df2]/15 rounded-lg text-[8px] font-black text-[#8b5cf6] uppercase tracking-widest">
                                    {EXERCISE_DESCRIPTIONS[activeTab].title}
                                </span>
                                <span className={`px-2.5 py-1 rounded-lg border text-[8px] font-black uppercase tracking-widest ${DIFFICULTY_COLORS[difficulty]}`}>
                                    {difficulty}
                                </span>
                            </div>
                            <p className="text-base font-semibold text-white leading-relaxed">{current.question}</p>
                        </div>

                        {/* Options */}
                        {current.options && (
                            <div className="space-y-2.5">
                                {current.options.map((opt) => {
                                    const isCorrect = opt === current.correctAnswer;
                                    const isSelected = opt === selectedAnswer;
                                    const revealed = selectedAnswer !== null;

                                    return (
                                        <button
                                            key={opt}
                                            onClick={() => handleAnswer(opt)}
                                            disabled={!!selectedAnswer}
                                            className={`w-full text-left px-5 py-3.5 rounded-2xl border text-sm transition-all ${!revealed
                                                ? 'bg-black/20 border-white/8 hover:border-[#460df2]/30 hover:bg-[#460df2]/5'
                                                : isCorrect
                                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                                    : isSelected
                                                        ? 'bg-red-500/10 border-red-500/25 text-red-300'
                                                        : 'bg-white/3 border-white/5 text-slate-600'
                                                }`}
                                        >
                                            <span className="flex items-center gap-3">
                                                {revealed && isCorrect && <span className="material-symbols-outlined text-emerald-400" style={{ fontSize: '16px' }}>check_circle</span>}
                                                {revealed && isSelected && !isCorrect && <span className="material-symbols-outlined text-red-400" style={{ fontSize: '16px' }}>cancel</span>}
                                                {opt}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Explanation */}
                        {showExplanation && (
                            <div className="bg-[#460df2]/8 border border-[#460df2]/15 rounded-2xl p-4 space-y-2">
                                <p className="text-[9px] font-black text-[#460df2] uppercase tracking-widest">Why?</p>
                                <p className="text-sm text-slate-400 leading-relaxed">{current.explanation}</p>
                            </div>
                        )}

                        {selectedAnswer && (
                            <button
                                onClick={nextExercise}
                                className="w-full py-3.5 bg-[#460df2] text-white rounded-2xl font-black text-[10px] uppercase tracking-[.2em] hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2"
                            >
                                {currentIdx < exercises.length - 1 ? 'Next Exercise' : 'New Set'}
                                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>arrow_forward</span>
                            </button>
                        )}
                    </div>
                ) : null}
            </div>
        </div>
    );
}
