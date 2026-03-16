"use client";

import { useCallback } from 'react';
import { useProfile } from './useProfile';

export type LoggableModule = 'nds' | 'hpas' | 'written' | 'fundamentals' | 'simulation' | 'coach' | 'challenge';

export function useSessionLog() {
    const { profile } = useProfile();

    const logSession = useCallback(async (
        module: LoggableModule,
        metrics: Record<string, number | string>,
        notes?: string
    ) => {
        try {
            await fetch('/api/session-log', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    module,
                    profile: {
                        role: profile.role,
                        industry: profile.industry,
                        cefr: profile.cefr,
                    },
                    metrics,
                    notes,
                }),
            });
        } catch (err) {
            // Silent fail — session logging is best-effort, never blocks UX
            console.warn('[session-log] Failed to log session:', err);
        }
    }, [profile]);

    return { logSession };
}
