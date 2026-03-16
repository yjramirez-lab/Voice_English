"use client";

import React, { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { GlassCard } from '@/components/common/GlassCard';
import { useProfile } from '@/hooks/useProfile';
import { EntonationHighlighter } from '@/components/common/EntonationHighlighter';
import { SpatialContainer } from '@/components/effects/SpatialContainer';
import { SpiderChart } from '@/components/analytics/SpiderChart';
import type { GradeResult } from '@/app/api/grade/route';
import { ENTERPRISE_PRIMES } from '@/config/primes';

interface Message {
    sender: string;
    content: string;
    timestamp: string;
}

interface Task {
    id: string;
    sender: string;
    subject: string;
    preview: string;
    type: 'Email' | 'Slack';
    urgent: boolean;
    penaltyPerMinute: number;  // points/min if ignored
    deadline?: string;         // Relative time or ISO
    thread?: Message[];        // Conversation history
    complexity: 'Standard' | 'Executive';
}

const INITIAL_TASKS: Task[] = [
    {
        id: '1',
        sender: 'Sarah (Director)',
        subject: 'Urgent: Project Pivot',
        preview: 'We need to discuss the architecture shift before the board meeting...',
        type: 'Email',
        urgent: true,
        penaltyPerMinute: 3,
        complexity: 'Executive',
        deadline: '10:00 AM',
        thread: [
            { sender: 'Sarah', content: "Hi Team, I'm reviewing the Q3 roadmap and I'm concerned about the legacy dependencies.", timestamp: "08:15 AM" },
            { sender: 'You', content: "Technically, we can migrate the core modules in 3 weeks, but we'd need to freeze feature development.", timestamp: "08:45 AM" },
            { sender: 'Sarah', content: "Freezing dev is a high-risk move. Can we find a hybrid approach? I need a detailed proposal by 10 AM.", timestamp: "09:05 AM" }
        ]
    },
    {
        id: '2',
        sender: 'Dev-Ops Team',
        subject: 'Inbound Request',
        preview: 'The deployment pipeline is failing nightly logic checks...',
        type: 'Slack',
        urgent: false,
        penaltyPerMinute: 1,
        complexity: 'Standard',
        thread: [
            { sender: 'Bot', content: "ALERT: Production build #492 failed: 'Uncaught TypeError: Cannot read property of undefined'.", timestamp: "02:00 AM" },
            { sender: 'Kevin (DevOps)', content: "Looks like a schema mismatch in the user-profile service. Can someone check the latest migration?", timestamp: "09:12 AM" }
        ]
    },
    {
        id: '3',
        sender: 'Client Lead',
        subject: 'Contract Negotiation',
        preview: 'Regarding the revised timeline for Phase 2 deliverables...',
        type: 'Email',
        urgent: true,
        penaltyPerMinute: 2,
        complexity: 'Executive',
        deadline: 'EOD',
        thread: [
            { sender: 'Client', content: "We're satisfied with Phase 1, but we need the analytics dashboard 2 weeks earlier than agreed.", timestamp: "Yesterday" }
        ]
    },
];

type SubmitState = 'idle' | 'grading' | 'done';

export default function JobSimulationPage() {
    const { profile, recommendation, fluidezIndex } = useProfile();

    // Core State
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [scenario, setScenario] = useState('');
    const [scenarioLoading, setScenarioLoading] = useState(false);
    const [userInput, setUserInput] = useState('');
    const [careerTrajectory, setCareerTrajectory] = useState<{ trajectory: string; reason: string } | null>(null);

    // Initial Executive Briefing Fetch
    useEffect(() => {
        fetch('/api/career-agent')
            .then(res => res.json())
            .then(data => setCareerTrajectory(data))
            .catch(err => console.error("Career Agent connection failed:", err));
    }, []);

    // Task tracking
    const [completedTaskIds, setCompletedTaskIds] = useState<Set<string>>(new Set());
    const [ignoredPenalties, setIgnoredPenalties] = useState<Record<string, number>>({}); // taskId -> accrued pts

    // Submission State
    const [submitState, setSubmitState] = useState<SubmitState>('idle');
    const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);
    const [sessionScore, setSessionScore] = useState(100);
    const [whisper, setWhisper] = useState<string | null>(null);

    // Dynamic Context Awareness
    const activePrimeData = ENTERPRISE_PRIMES[profile.contextPrime] || ENTERPRISE_PRIMES['general'];
    const mandatoryVocab = activePrimeData.vocabulary;

    const missingVocab = mandatoryVocab.filter((v: string) => !userInput.toLowerCase().includes(v.toLowerCase()));
    const vocabMet = missingVocab.length === 0;

    // Whisper Coaching Logic
    useEffect(() => {
        if (!userInput.trim()) {
            setWhisper(null);
            return;
        }

        const wc = userInput.trim().split(/\s+/).filter(x => x.length > 0).length;
        if (wc < 10) {
            setWhisper(`Pro-tip: Start with a strategic hook suitable for ${activePrimeData.label}.`);
        } else if (wc < 30) {
            setWhisper("Intelligence Note: You're halfway there. Ensure you address the core pressure points specified.");
        } else if (missingVocab.length > 0) {
            setWhisper(`Vocabulary Boost: Consider incorporating '${missingVocab[0]}' to demonstrate industry depth.`);
        } else {
            setWhisper("Executive Status: Draft looking solid. Ready for dispatch?");
        }
    }, [userInput, missingVocab, activePrimeData.label]);

    const [snoozedTaskIds, setSnoozedTaskIds] = useState<Set<string>>(new Set());

    const containerRef = useRef<HTMLDivElement>(null);
    const penaltyTimerRef = useRef<NodeJS.Timeout | null>(null);

    // GSAP entrance — y-only, NEVER opacity (causes dark flash on hydration)
    useEffect(() => {
        if (containerRef.current) {
            gsap.from(containerRef.current.querySelectorAll('.animate-stagger'), {
                y: 16, duration: 0.7, stagger: 0.08, ease: "power3.out", clearProps: "transform"
            });
        }
    }, []);

    // Penalty accumulation timer — runs every 60s and docks points for unaddressed urgent tasks
    useEffect(() => {
        penaltyTimerRef.current = setInterval(() => {
            const newPenalties: Record<string, number> = {};
            let totalDocked = 0;

            INITIAL_TASKS.forEach(task => {
                // Skip completed or snoozed tasks
                if (!completedTaskIds.has(task.id) && !snoozedTaskIds.has(task.id)) {
                    const current = ignoredPenalties[task.id] || 0;
                    const added = task.penaltyPerMinute;
                    newPenalties[task.id] = current + added;
                    totalDocked += added;
                }
            });

            setIgnoredPenalties(prev => ({ ...prev, ...newPenalties }));
            setSessionScore(prev => Math.max(0, prev - totalDocked));
        }, 60000);

        return () => { if (penaltyTimerRef.current) clearInterval(penaltyTimerRef.current); };
    }, [completedTaskIds, ignoredPenalties, snoozedTaskIds]);

    // Load AI scenario when task selected
    useEffect(() => {
        if (!selectedTask) return;
        setScenario('');
        setGradeResult(null);
        setUserInput('');
        setSubmitState('idle');

        const load = async () => {
            setScenarioLoading(true);
            try {
                const res = await fetch('/api/coach', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        primeId: profile.contextPrime,
                        corporateNotebookId: profile.corporateNotebookId, // NEW: Grounding
                        tension: profile.difficulty === 'Stress' ? 9 : profile.difficulty === 'Easy' ? 3 : 5,
                        messages: [{ content: `Generate a professional executive ${selectedTask.type} from ${selectedTask.sender} about: ${selectedTask.subject}. Context: ${selectedTask.preview}. Return ONLY the message body, no subject line.` }]
                    })
                });
                const data = await res.json();
                setScenario(data.content || selectedTask.preview);
            } catch {
                setScenario(selectedTask.preview);
            } finally {
                setScenarioLoading(false);
            }
        };

        load();
    }, [selectedTask, profile.contextPrime, profile.difficulty, profile.corporateNotebookId]);

    const handleDispatch = async () => {
        if (!userInput.trim() || !selectedTask || submitState !== 'idle') return;

        setSubmitState('grading');
        try {
            const res = await fetch('/api/grade', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userResponse: userInput,
                    scenario,
                    primeId: profile.contextPrime,
                    corporateNotebookId: profile.corporateNotebookId, // NEW: Grounding
                    difficulty: profile.difficulty
                })
            });
            const grade: GradeResult = await res.json();
            setGradeResult(grade);
            setSubmitState('done');
            setCompletedTaskIds(prev => new Set(Array.from(prev).concat([selectedTask.id])));

            // Persist session with deep intelligence
            fetch('/api/session-log', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    module: 'simulation',
                    profile,
                    metrics: { score: grade.score, cefr: grade.cefrLevel },
                    detailedMetrics: grade.dimensions,
                    transcript: userInput
                })
            }).catch(e => console.error("Failed to persist session:", e));

            // Add score bonus from grading
            setSessionScore(prev => Math.min(100, prev + Math.round(grade.score * 0.1)));
        } catch {
            setSubmitState('idle');
        }
    };

    const wordCount = userInput.trim().split(/\s+/).filter(x => x.length > 0).length;
    const minWords = profile.difficulty === 'Stress' ? 60 : profile.difficulty === 'Easy' ? 30 : 45;

    const totalPenalty = Object.values(ignoredPenalties).reduce((a, b) => a + b, 0);

    const handleSnooze = (taskId: string) => {
        setSnoozedTaskIds(prev => new Set(Array.from(prev).concat([taskId])));
        // Auto-unsnooze after 5 minutes
        setTimeout(() => {
            setSnoozedTaskIds(prev => {
                const next = new Set(Array.from(prev));
                next.delete(taskId);
                return next;
            });
        }, 5 * 60 * 1000);
    };

    return (
        <SpatialContainer className="h-[calc(100vh-140px)] flex gap-6 overflow-hidden">

            {/* LEFT: Inbox Cluster */}
            <aside className="w-72 flex flex-col gap-3 animate-stagger h-full overflow-y-auto pr-1">
                <div className="flex justify-between items-center px-1 mb-1">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Inbox Cluster</h3>
                    <div className="flex flex-col items-end">
                        <span className="text-[8px] text-slate-600 uppercase tracking-widest">Growth Index</span>
                        <span className={`text-sm font-black ${fluidezIndex < 50 ? 'text-red-500' : fluidezIndex < 80 ? 'text-yellow-400' : 'text-accent'}`}>
                            {fluidezIndex}
                        </span>
                    </div>
                </div>

                {/* Recommendation HUD */}
                {recommendation && (
                    <GlassCard
                        onClick={() => window.location.href = recommendation.route}
                        className="p-4 border-accent/20 bg-accent/5 mb-2 cursor-pointer hover:bg-accent/10 transition-colors"
                    >
                        <div className="flex justify-between items-start mb-2">
                            <span className="text-[8px] font-black text-accent uppercase tracking-widest">Recommended Training</span>
                            <span className="material-symbols-outlined text-accent text-xs">trending_up</span>
                        </div>
                        <p className="text-xs font-black italic uppercase tracking-tighter">{recommendation.title}</p>
                        <p className="text-[9px] text-slate-500 font-bold mt-1">{recommendation.reason}</p>
                    </GlassCard>
                )}

                {INITIAL_TASKS.map((task) => {
                    const isCompleted = completedTaskIds.has(task.id);
                    const penalty = ignoredPenalties[task.id] || 0;
                    const isActive = selectedTask?.id === task.id;

                    return (
                        <div
                            key={task.id}
                            onClick={() => !isCompleted && setSelectedTask(task)}
                            className={`p-4 rounded-3xl border cursor-pointer transition-all relative overflow-hidden ${isCompleted
                                ? 'opacity-40 border-white/5 bg-white/3 cursor-default'
                                : isActive
                                    ? 'bg-primary border-primary shadow-xl shadow-primary/20 scale-[1.02]'
                                    : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'
                                }`}
                        >
                            {/* Penalty badge */}
                            {penalty > 0 && !isCompleted && (
                                <div className="absolute top-2 right-2 bg-red-500/20 border border-red-500/40 rounded-full px-2 py-0.5">
                                    <span className="text-[8px] font-black text-red-400">-{penalty}pts</span>
                                </div>
                            )}
                            {isCompleted && (
                                <div className="absolute top-2 right-2">
                                    <span className="material-symbols-outlined text-accent text-sm">check_circle</span>
                                </div>
                            )}

                            <div className="flex flex-col gap-2 mb-2">
                                <div className="flex justify-between items-center">
                                    <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${isCompleted ? 'bg-white/5 text-slate-600' :
                                        task.urgent ? 'bg-red-500/80 text-white animate-pulse' :
                                            'bg-white/10 text-slate-400'
                                        }`}>
                                        {isCompleted ? 'Sent' : task.urgent ? 'Urgent' : task.type}
                                    </span>
                                    <div className="flex gap-1">
                                        {task.deadline && !isCompleted && (
                                            <span className="text-[7px] font-black bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded-full">
                                                {task.deadline}
                                            </span>
                                        )}
                                        <span className={`text-[7px] font-black px-1.5 py-0.5 rounded-full ${task.complexity === 'Executive' ? 'bg-amber-500/20 text-amber-500' : 'bg-white/5 text-slate-500'}`}>
                                            {task.complexity.substring(0, 4)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <p className={`text-xs font-black truncate ${isActive ? 'text-white' : 'text-slate-300'}`}>{task.sender}</p>
                            <p className={`text-[10px] font-bold truncate mt-0.5 ${isActive ? 'text-white/80' : 'text-slate-500'}`}>{task.subject}</p>
                        </div>
                    );
                })}

                {/* Total Penalty Meter */}
                {totalPenalty > 0 && (
                    <div className="mt-auto p-4 bg-red-500/5 border border-red-500/10 rounded-3xl">
                        <p className="text-[8px] font-black text-red-400 uppercase tracking-widest mb-2">Accrued Penalty</p>
                        <p className="text-xl font-black text-red-500 italic">-{totalPenalty} pts</p>
                        <p className="text-[8px] text-slate-600 mt-1">Resolve open tasks to stop decay</p>
                    </div>
                )}
            </aside>

            {/* CENTER: Thread / Response */}
            <div className="flex-1 flex flex-col gap-4 animate-stagger h-full border-r border-white/5 pr-6 overflow-y-auto">
                {!selectedTask ? (
                    <div className="flex-1 flex flex-col gap-6 animate-stagger py-2">
                        <GlassCard className="bg-primary/5 border-primary/20 p-8 flex flex-col items-center justify-center text-center gap-4">
                            <span className="material-symbols-outlined text-6xl text-primary animate-pulse">workspaces</span>
                            <div>
                                <h2 className="text-xl font-black uppercase tracking-tighter italic">Executive Briefing Terminal</h2>
                                <p className="text-xs text-slate-500 font-bold mt-1">Status: Operational | 3 Critical Threads Pending</p>
                            </div>
                            <p className="text-[11px] text-slate-400 max-w-sm leading-relaxed">
                                Welcome to the high-stakes practice terminal. Your objective is to resolve pending communications with maximum strategic alignment.
                                <br /><br />
                                <span className="text-white">Note:</span> Delayed responses will negatively affect your **Session Score** and reputation index.
                            </p>
                            <div className="flex gap-4 mt-2">
                                <div className="px-4 py-2 bg-white/5 rounded-2xl border border-white/5 flex items-center gap-2">
                                    <div className="size-2 rounded-full bg-red-500" />
                                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Urgent: 2</span>
                                </div>
                                <div className="px-4 py-2 bg-white/5 rounded-2xl border border-white/5 flex items-center gap-2">
                                    <div className="size-2 rounded-full bg-amber-500" />
                                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Executive: 2</span>
                                </div>
                            </div>

                            {/* Agent Intelligence Layer */}
                            <div className="mt-4 pt-6 border-t border-white/10 text-left w-full max-w-md mx-auto">
                                <div className="flex items-center gap-3 mb-3">
                                    <span className="material-symbols-outlined text-accent animate-pulse text-lg">psychology</span>
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50">Mission Trajectory</span>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <div className="text-white font-bold mb-1">{careerTrajectory?.trajectory || "Establishing Baseline..."}</div>
                                        <div className="text-[10px] text-white/40 leading-relaxed italic">
                                            &ldquo;{careerTrajectory?.reason || "Analyzing your neural performance signatures..."}&rdquo;
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </GlassCard>

                        {/* Quick Stats Grid */}
                        <div className="grid grid-cols-2 gap-4">
                            <GlassCard className="border-white/5 text-center p-6">
                                <p className="text-[8px] font-black text-slate-500 uppercase tracking-[.3em] mb-1">Target TAT</p>
                                <p className="text-2xl font-black italic">45s</p>
                                <p className="text-[7px] text-slate-600 mt-1 uppercase">Turnaround Time</p>
                            </GlassCard>
                            <GlassCard className="border-white/5 text-center p-6">
                                <p className="text-[8px] font-black text-slate-500 uppercase tracking-[.3em] mb-1">Goal Depth</p>
                                <p className="text-2xl font-black italic">60w</p>
                                <p className="text-[7px] text-slate-600 mt-1 uppercase">Words per response</p>
                            </GlassCard>
                        </div>
                    </div>
                ) : submitState === 'done' && gradeResult ? (
                    // --- GRADE RESULTS VIEW ---
                    <div className="space-y-6 py-2">
                        {/* Score Header */}
                        <div className="flex items-center gap-6">
                            <div className={`size-24 rounded-[32px] flex flex-col items-center justify-center border-2 ${gradeResult.score >= 80 ? 'border-accent bg-accent/10' :
                                gradeResult.score >= 60 ? 'border-primary bg-primary/10' :
                                    'border-red-500 bg-red-500/10'
                                }`}>
                                <p className="text-3xl font-black">{gradeResult.score}</p>
                                <p className="text-[9px] font-black text-slate-500 uppercase">{gradeResult.cefrLevel}</p>
                            </div>
                            <div>
                                <p className="text-2xl font-black italic uppercase tracking-tight">Dispatch Graded</p>
                                <p className="text-xs text-slate-500 font-bold mt-1 italic">&ldquo;{gradeResult.coachNote}&rdquo;</p>
                            </div>
                        </div>

                        {/* Dimension Breakdown Spider Charts */}
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { title: 'Communication', icon: 'chat_bubble', data: gradeResult.dimensions.communication, color: '#460df2' },
                                { title: 'Voice & Presence', icon: 'record_voice_over', data: gradeResult.dimensions.voice, color: '#ec4899' },
                                { title: 'Professionalism', icon: 'verified_user', data: gradeResult.dimensions.professionalism, color: '#10b981' },
                                { title: 'Performance', icon: 'bolt', data: gradeResult.dimensions.performance, color: '#f59e0b' }
                            ].map(pillar => (
                                <GlassCard key={pillar.title} className="p-4 flex flex-col items-center gap-4">
                                    <div className="flex items-center gap-2 w-full border-b border-white/5 pb-2">
                                        <span className="material-symbols-outlined text-[14px]" style={{ color: pillar.color }}>{pillar.icon}</span>
                                        <p className="text-[10px] font-black text-white uppercase tracking-widest">{pillar.title}</p>
                                    </div>
                                    <SpiderChart
                                        data={pillar.data}
                                        size={180}
                                        color={pillar.color}
                                    />
                                </GlassCard>
                            ))}
                        </div>

                        {/* Grammar Corrections */}
                        {gradeResult.corrections.length > 0 && (
                            <GlassCard className="border-yellow-500/10 bg-yellow-500/3">
                                <p className="text-[9px] font-black text-yellow-400 uppercase tracking-widest mb-4">Grammar Corrections</p>
                                <div className="space-y-4">
                                    {gradeResult.corrections.map((c, i) => (
                                        <div key={i} className="space-y-1">
                                            <div className="flex gap-3 items-start">
                                                <span className="text-red-400 text-[10px] font-mono line-through opacity-60">{c.original}</span>
                                                <span className="text-[9px] text-slate-600">→</span>
                                                <span className="text-accent text-[10px] font-mono font-bold">{c.corrected}</span>
                                            </div>
                                            <p className="text-[9px] text-slate-500 italic ml-6">{c.explanation}</p>
                                        </div>
                                    ))}
                                </div>
                            </GlassCard>
                        )}

                        {/* Model Answer */}
                        <GlassCard className="bg-primary/5 border-primary/20">
                            <p className="text-[9px] font-black text-primary uppercase tracking-widest mb-3">C1 Model Answer</p>
                            <p className="text-sm text-slate-200 leading-relaxed italic">&ldquo;{gradeResult.modelAnswer}&rdquo;</p>
                        </GlassCard>

                        {/* Entonation Highlighter */}
                        <div className="bg-[#15112a] border border-white/8 rounded-3xl p-5">
                            <p className="text-[9px] font-black text-orange-400 uppercase tracking-widest mb-3">Filler Word Analysis</p>
                            <EntonationHighlighter text={userInput} />
                        </div>

                        <div className="flex gap-4">
                            <button
                                onClick={() => { setSelectedTask(null); setGradeResult(null); setSubmitState('idle'); setUserInput(''); }}
                                className="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[.3em] hover:bg-white/10 transition-all"
                            >
                                Next Task →
                            </button>
                            <button
                                onClick={() => {
                                    if (!gradeResult) return;
                                    const d = gradeResult.dimensions;
                                    const avg = (obj: Record<string, number>) => Math.round(Object.values(obj).reduce((a, b) => a + b, 0) / Object.values(obj).length);

                                    const report = `# Fluidez Performance Briefing\n\nDate: ${new Date().toLocaleDateString()}\nScore: ${gradeResult.score} (${gradeResult.cefrLevel})\n\n## Coach Note\n"${gradeResult.coachNote}"\n\n## Technical Dimensions\n- Communication: ${avg(d.communication)}%\n- Voice: ${avg(d.voice)}%\n- Professionalism: ${avg(d.professionalism)}%\n- Performance: ${avg(d.performance)}%\n\n## Transcript\n${userInput}`;
                                    const blob = new Blob([report], { type: 'text/markdown' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = `Fluidez_Briefing_${Date.now()}.md`;
                                    a.click();
                                }}
                                className="px-6 bg-accent/20 border border-accent/30 rounded-2xl text-accent"
                            >
                                <span className="material-symbols-outlined text-sm">download</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    // --- WRITING VIEW ---
                    <>
                        <GlassCard className="flex-none p-6 space-y-4">
                            <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-white/5 pb-3">
                                <div className="flex items-center gap-3">
                                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-black ${selectedTask?.urgent ? 'bg-red-500/80 text-white' : 'bg-white/10'}`}>
                                        {selectedTask?.type}
                                    </span>
                                    <span>{selectedTask?.sender}</span>
                                    <span className="text-slate-700">/</span>
                                    <span>{selectedTask?.subject}</span>
                                </div>
                                <div className="flex gap-2">
                                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-black ${selectedTask?.complexity === 'Executive' ? 'text-amber-400 bg-amber-400/10' : 'text-slate-400 bg-white/5'}`}>
                                        {selectedTask?.complexity}
                                    </span>
                                    {selectedTask?.deadline && (
                                        <span className="px-2 py-0.5 rounded-full text-[8px] font-black text-red-400 bg-red-400/10 border border-red-500/20">
                                            Turnaround: {selectedTask.deadline}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Thread History */}
                            {selectedTask?.thread && selectedTask.thread.length > 0 && (
                                <div className="space-y-3 opacity-60 border-b border-white/5 pb-4 mb-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                                    <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest sticky top-0 bg-[#0a0a0b]/5 backdrop-blur pb-1">Previous Context</p>
                                    {selectedTask.thread.map((msg, i) => (
                                        <div key={i} className="space-y-1">
                                            <div className="flex justify-between text-[7px] font-bold uppercase">
                                                <span className={msg.sender === 'You' ? 'text-primary' : 'text-white'}>{msg.sender}</span>
                                                <span className="text-slate-700">{msg.timestamp}</span>
                                            </div>
                                            <p className="text-[11px] text-slate-400 leading-tight">&ldquo;{msg.content}&rdquo;</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="text-sm text-slate-200 leading-relaxed font-medium italic">
                                {scenarioLoading ? (
                                    <div className="flex items-center gap-3">
                                        <div className="size-4 border-2 border-primary/20 border-t-primary animate-spin rounded-full" />
                                        <span className="text-xs animate-pulse uppercase tracking-widest text-slate-500">Retrieving context...</span>
                                    </div>
                                ) : (
                                    <>&ldquo;{scenario}&rdquo;</>
                                )}
                            </div>
                        </GlassCard>

                        <div className="flex-1 flex flex-col gap-3 min-h-0">
                            <div className="flex justify-between items-end px-1">
                                <div className="flex items-center gap-4">
                                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Response</span>
                                    <span className={`text-[9px] font-bold ${wordCount >= minWords ? 'text-accent' : 'text-slate-600'}`}>
                                        {wordCount} / {minWords} words
                                    </span>
                                    {profile.difficulty !== 'Easy' && (
                                        <span className={`text-[9px] font-bold ${vocabMet ? 'text-emerald-400' : 'text-slate-600'}`}>
                                            {mandatoryVocab.length - missingVocab.length} / {mandatoryVocab.length} Keywords
                                        </span>
                                    )}
                                </div>
                                <span className="text-[10px] font-bold text-primary italic">Mode: {profile.difficulty}</span>
                            </div>
                            <textarea
                                value={userInput}
                                onChange={(e) => setUserInput(e.target.value)}
                                className="flex-1 min-h-[200px] bg-black/40 border border-white/10 rounded-[32px] p-8 text-sm focus:ring-primary focus:border-primary/40 transition-all resize-none placeholder:text-slate-700"
                                placeholder={`Frame your response... ${profile.difficulty !== 'Easy' ? `Must include: ${mandatoryVocab.join(', ')}` : ''}`}
                                disabled={submitState === 'grading'}
                            />

                            {missingVocab.length > 0 && profile.difficulty !== 'Easy' && userInput.length > 50 && (
                                <div className="px-6 py-2 bg-primary/10 border border-primary/20 rounded-xl">
                                    <p className="text-[9px] font-bold text-primary italic uppercase tracking-widest">
                                        Neural Guard: Missing keywords {missingVocab.join(', ')}
                                    </p>
                                </div>
                            )}

                            <div className="flex justify-between items-center pt-2">
                                <button
                                    onClick={() => selectedTask && handleSnooze(selectedTask.id)}
                                    disabled={selectedTask ? snoozedTaskIds.has(selectedTask.id) : true}
                                    className={`px-6 py-3 border rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all ${selectedTask && snoozedTaskIds.has(selectedTask.id)
                                        ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500 cursor-not-allowed'
                                        : 'bg-white/5 border-white/5 hover:bg-white/10'
                                        }`}
                                >
                                    {selectedTask && snoozedTaskIds.has(selectedTask.id)
                                        ? '⏱ Snoozed 5min'
                                        : `Snooze (-${selectedTask?.penaltyPerMinute ?? 0}pts/min)`
                                    }
                                </button>
                                <button
                                    onClick={handleDispatch}
                                    disabled={wordCount < minWords || (profile.difficulty !== 'Easy' && !vocabMet) || submitState === 'grading'}
                                    className={`px-10 py-4 rounded-2xl font-black text-[11px] uppercase tracking-[.2em] shadow-2xl transition-all ${wordCount >= minWords && (profile.difficulty === 'Easy' ? true : vocabMet) && submitState === 'idle'
                                        ? 'bg-primary text-white shadow-primary/30 hover:brightness-110 active:scale-95'
                                        : 'bg-white/5 text-slate-600 cursor-not-allowed border border-white/5'
                                        }`}
                                >
                                    {submitState === 'grading' ? (
                                        <span className="flex items-center gap-2">
                                            <span className="size-3 border-2 border-white/20 border-t-white animate-spin rounded-full" />
                                            Grading...
                                        </span>
                                    ) : 'Dispatch Final'}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* RIGHT: AI Coach */}
            <aside className="w-72 animate-stagger h-full overflow-y-auto flex flex-col gap-4 pl-1">
                <GlassCard className="border-accent/20 bg-accent/5">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="material-symbols-outlined text-accent text-sm">psychology</span>
                        <h3 className="text-[10px] font-black text-accent uppercase tracking-widest">Real-time Coach</h3>
                    </div>
                    <div className="space-y-3 text-[11px] font-bold leading-relaxed text-slate-400">
                        {submitState === 'done' && gradeResult ? (
                            <p className="text-accent animate-in fade-in">{gradeResult.coachNote}</p>
                        ) : userInput.length > 30 ? (
                            <div className="space-y-4">
                                <p>
                                    <span className="text-white">Signal:</span> {wordCount < minWords
                                        ? `${minWords - wordCount} more words needed for executive depth.`
                                        : 'Response length approved. Check vocabulary density before dispatching.'
                                    }
                                </p>
                                {whisper && (
                                    <div className="bg-primary/20 border border-primary/30 rounded-xl p-3 animate-in slide-in-from-right-4">
                                        <p className="text-[9px] text-primary italic">&ldquo;{whisper}&rdquo;</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="opacity-40 italic">Awaiting response depth to initiate feedback loop...</p>
                        )}
                    </div>
                </GlassCard>

                {/* Session Score HUD */}
                <GlassCard className={`border-2 ${sessionScore < 50 ? 'border-red-500/30 bg-red-500/5' : sessionScore < 80 ? 'border-yellow-500/20 bg-yellow-500/5' : 'border-accent/20 bg-accent/5'}`}>
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Session Score</p>
                    <p className={`text-4xl font-black italic ${sessionScore < 50 ? 'text-red-500' : sessionScore < 80 ? 'text-yellow-400' : 'text-accent'}`}>
                        {sessionScore}
                    </p>
                    <div className="w-full bg-white/5 h-1 rounded-full mt-3 overflow-hidden">
                        <div
                            className={`h-full transition-all ${sessionScore < 50 ? 'bg-red-500' : sessionScore < 80 ? 'bg-yellow-400' : 'bg-accent'}`}
                            style={{ width: `${sessionScore}%` }}
                        />
                    </div>
                    {totalPenalty > 0 && (
                        <p className="text-[8px] text-red-400 mt-2 font-bold">-{totalPenalty} accrued penalty</p>
                    )}
                </GlassCard>

                {/* Vocabulary Tags */}
                <GlassCard className="border-white/5">
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3">High-Impact Vocab</span>
                    <div className="flex flex-wrap gap-2">
                        {mandatoryVocab.map((tag: string) => (
                            <button
                                key={tag}
                                onClick={() => setUserInput(prev => prev + (prev ? ' ' : '') + tag)}
                                className="px-2.5 py-1 bg-white/5 border border-white/5 rounded-xl text-[8px] font-bold text-slate-300 hover:text-primary hover:border-primary/30 transition-colors"
                            >
                                + {tag}
                            </button>
                        ))}
                    </div>
                </GlassCard>

                {/* Completed Tasks Count */}
                <div className="mt-auto">
                    <GlassCard className="border-white/5">
                        <div className="flex justify-between items-center">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Tasks Resolved</span>
                            <span className="text-xl font-black text-accent">{completedTaskIds.size}/{INITIAL_TASKS.length}</span>
                        </div>
                        <div className="w-full bg-white/5 h-1 rounded-full mt-3 overflow-hidden">
                            <div className="bg-accent h-full transition-all" style={{ width: `${(completedTaskIds.size / INITIAL_TASKS.length) * 100}%` }} />
                        </div>
                    </GlassCard>
                </div>
            </aside>
        </SpatialContainer>
    );
}
