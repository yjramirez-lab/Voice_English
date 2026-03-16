"use client";

import { useState, useEffect, useCallback } from 'react';

export interface SkillMetrics {
    communication: number; // 0-100 avg
    voice: number;
    professionalism: number;
    performance: number;
}

export interface UserProfile {
    role: string | null;
    industry: string | null;
    contextPrime: string; // NEW: The selected industry prime ID
    corporateNotebookId?: string; // NEW: Active NotebookLM ID for corporate grounding
    difficulty: 'Easy' | 'Normal' | 'Stress';
    skills: string[];
    mri: number;
    cefr: string | null;
    metrics: SkillMetrics;
    activeGoals?: string[]; // New: Dynamic goals based on weak spots
}

export interface DashboardStats {
    dailySims: number;
    dailySimsTarget: number;
    neuralFlow: number;
    neuralFlowTarget: number;
    bossReview: number;
    bossReviewTarget: number;
    xp: number;
    xpProgress: number;
    mriTrend: string;
    avgLatency: number;
    totalSessions: number;
    metricAverages: SkillMetrics; // NEW
}

export const useProfile = () => {
    const [profile, setProfile] = useState<UserProfile>({
        role: null,
        industry: null,
        contextPrime: 'general',
        difficulty: 'Normal',
        skills: [],
        mri: 84.2,
        cefr: 'B2',
        metrics: { communication: 0, voice: 0, professionalism: 0, performance: 0 }
    });

    const [stats, setStats] = useState<DashboardStats>({
        dailySims: 0,
        dailySimsTarget: 3,
        neuralFlow: 0,
        neuralFlowTarget: 20,
        bossReview: 0,
        bossReviewTarget: 1,
        xp: 12500,
        xpProgress: 65,
        mriTrend: '+0.0% vs last week',
        avgLatency: 140,
        totalSessions: 0,
        metricAverages: { communication: 72, voice: 68, professionalism: 80, performance: 65 }
    });

    // Memoize stats fetch to prevent unnecessary re-renders
    useEffect(() => {
        const saved = localStorage.getItem('userProfile');
        if (saved) {
            setProfile(JSON.parse(saved));
        }

        const fetchStats = async () => {
            try {
                const res = await fetch('/api/session-log');
                const data = await res.json();

                interface RawSession {
                    timestamp: string;
                    module: string;
                    metrics: Record<string, unknown>;
                }

                const today = new Date().toISOString().split('T')[0];
                const activeSessions = (data.sessions as RawSession[]) || [];
                const todaysSessions = activeSessions.filter(s => s.timestamp.startsWith(today));

                const sims = todaysSessions.filter(s => s.module === 'simulation' || s.module === 'hpas').length;
                const neural = todaysSessions.filter(s => s.module === 'nds').length * 5;
                const boss = todaysSessions.filter(s => s.module === 'challenge').length;

                const totalSessionsCount = data.meta?.totalSessions || 0;
                const totalXP = totalSessionsCount * 550 + 12000;
                const progress = Math.min(Math.round((totalXP % 5000) / 5000 * 100), 100);

                const latencySessions = activeSessions.filter(s => typeof s.metrics.latency === 'number');
                const avgLatency = latencySessions.length > 0
                    ? Math.round(latencySessions.reduce((acc, s) => acc + (s.metrics.latency as number), 0) / latencySessions.length)
                    : 140;

                // Only update if values changed to prevent re-renders
                setStats(prev => {
                    const hasChanges =
                        prev.dailySims !== sims ||
                        prev.neuralFlow !== neural ||
                        prev.bossReview !== boss ||
                        prev.xp !== totalXP ||
                        prev.avgLatency !== avgLatency;

                    if (!hasChanges) return prev;

                    return {
                        ...prev,
                        dailySims: sims,
                        neuralFlow: neural,
                        bossReview: boss,
                        xp: totalXP,
                        xpProgress: progress,
                        avgLatency: avgLatency,
                        totalSessions: totalSessionsCount
                    };
                });
            } catch (err) {
                console.error("[useProfile] Failed to fetch real stats:", err);
            }
        };

        fetchStats();
    }, []);

    const updateProfile = useCallback((data: Partial<UserProfile>) => {
        setProfile(prev => {
            const next = { ...prev, ...data };
            localStorage.setItem('userProfile', JSON.stringify(next));
            return next;
        });
    }, []);

    const addXP = (amount: number) => {
        setStats(prev => ({
            ...prev,
            xp: prev.xp + amount,
            xpProgress: Math.min(Math.round(((prev.xp + amount) % 5000) / 5000 * 100), 100)
        }));
    };

    // Calculate Fluidez Index (Weighted Growth Metric)
    const fluidezIndex = Math.round(
        (stats.metricAverages.communication * 0.3) +
        (stats.metricAverages.voice * 0.3) +
        (stats.metricAverages.professionalism * 0.2) +
        (stats.metricAverages.performance * 0.2)
    );

    // Mastery Tier Logic: Tier = Floor(Sessions / 5) + Floor(Proficiency / 10)
    const tier = Math.floor(stats.totalSessions / 5) + Math.floor(fluidezIndex / 10) + 1;

    // Dynamic exercise suggestion logic
    const getRecommendedExercise = () => {
        const lowest = Object.entries(stats.metricAverages).reduce((a, b) => a[1] < b[1] ? a : b);
        if (lowest[0] === 'voice') return { title: 'NDS Shadowing', route: '/nds', reason: 'Focusing on your pronunciation & clarity.' };
        if (stats.bossReview < stats.bossReviewTarget) return { title: 'Weekly Boss', route: '/weekly-boss', reason: 'Critical performance evaluation pending.' };
        if (lowest[0] === 'communication') return { title: 'Smart Roleplay', route: '/roleplay', reason: 'Enhancing technical communication flow.' };
        return { title: 'Fundamentals', route: '/coach', reason: 'Reinforcing core industry vocabulary.' };
    };

    const recommendation = getRecommendedExercise();

    // Auto-update Profile Goals based on diagnostics
    useEffect(() => {
        const lowest = Object.entries(stats.metricAverages).reduce((a, b) => a[1] < b[1] ? a : b);
        const newGoal = lowest[0] === 'voice' ? "Increase tone stability by 15%" :
            lowest[0] === 'communication' ? "Master Executive technical vocabulary" :
                "Optimize Turnaround Time (TAT) to < 30s";

        if (!profile.activeGoals?.includes(newGoal)) {
            updateProfile({ activeGoals: [newGoal, "Maintain daily neural flow streak"] });
        }
    }, [stats.metricAverages, profile.activeGoals, updateProfile]);

    return {
        profile,
        updateProfile,
        stats,
        level: Math.floor(stats.xp / 5000) + 1,
        tier,
        addXP,
        fluidezIndex,
        recommendation
    };
};
