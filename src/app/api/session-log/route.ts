import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { recordScore } from '@/lib/adaptive-difficulty';
import type { KBDomain } from '@/lib/knowledge-base';
import { z } from 'zod';

const DATA_DIR = path.join(process.cwd(), 'data');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const NOTEBOOK_META_FILE = path.join(DATA_DIR, 'notebook_meta.json');

// Schema validation for session log requests
const SessionLogSchema = z.object({
    module: z.enum(['nds', 'hpas', 'written', 'fundamentals', 'simulation', 'coach', 'challenge']),
    profile: z.object({
        role: z.string().nullable(),
        industry: z.string().nullable(),
        cefr: z.string().nullable(),
    }).optional(),
    metrics: z.record(z.string(), z.union([z.number(), z.string()])).optional().default({}),
    detailedMetrics: z.record(z.string(), z.unknown()).optional(),
    transcript: z.string().optional(),
    notes: z.string().optional(),
});

export interface SessionEntry {
    id: string;
    timestamp: string;
    module: 'nds' | 'hpas' | 'written' | 'fundamentals' | 'simulation' | 'coach' | 'challenge';
    profile: { role: string | null; industry: string | null; cefr: string | null };
    metrics: Record<string, number | string>;
    detailedMetrics?: Record<string, unknown>; // Snapshots of Spider Charts / dimension objects
    transcript?: string;
    notes?: string;
}

const MODULE_DOMAIN_MAP: Record<string, KBDomain> = {
    nds: 'nds',
    hpas: 'hpas',
    written: 'written',
    fundamentals: 'grammar',
    simulation: 'grammar',
    coach: 'vocabulary',
    challenge: 'hpas',
};

async function ensureDataDir() {
    try { await fs.mkdir(DATA_DIR, { recursive: true }); } catch { /* exists */ }
}

async function readSessions(): Promise<SessionEntry[]> {
    try {
        const raw = await fs.readFile(SESSIONS_FILE, 'utf-8');
        return JSON.parse(raw);
    } catch {
        return [];
    }
}

export async function POST(req: NextRequest) {
    try {
        await ensureDataDir();
        const body = await req.json();

        // Validate request body
        const validationResult = SessionLogSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validationResult.error.flatten() },
                { status: 400 }
            );
        }

        const { module, profile, metrics, detailedMetrics, transcript, notes } = validationResult.data;

        const entry: SessionEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            timestamp: new Date().toISOString(),
            module,
            profile: profile ?? { role: null, industry: null, cefr: null },
            metrics,
            detailedMetrics,
            transcript,
            notes,
        };

        const sessions = await readSessions();
        sessions.push(entry);
        const trimmed = sessions.slice(-200);
        await fs.writeFile(SESSIONS_FILE, JSON.stringify(trimmed, null, 2));

        // Update notebook sync metadata
        let meta: { needsSync: boolean; lastSyncAt: string | null; totalSessions: number } = { needsSync: true, lastSyncAt: null, totalSessions: 0 };
        try { meta = JSON.parse(await fs.readFile(NOTEBOOK_META_FILE, 'utf-8')); } catch { /* first time */ }
        await fs.writeFile(NOTEBOOK_META_FILE, JSON.stringify({ ...meta, needsSync: true, totalSessions: trimmed.length }, null, 2));

        // Elo difficulty update (non-blocking)
        const role = entry.profile.role ?? 'Professional';
        const domain = MODULE_DOMAIN_MAP[entry.module] ?? 'grammar';
        const score = typeof entry.metrics.score === 'number'
            ? entry.metrics.score
            : typeof entry.metrics.composureScore === 'number'
                ? entry.metrics.composureScore
                : typeof entry.metrics.correct === 'number'
                    ? entry.metrics.correct * 100
                    : null;

        if (score !== null) {
            recordScore(role, domain, score).catch(() => { /* non-blocking */ });
        }

        return NextResponse.json({ ok: true, sessionId: entry.id, totalSessions: trimmed.length });
    } catch (error) {
        console.error('[session-log error]:', error);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}


export async function GET() {
    try {
        await ensureDataDir();
        const sessions = await readSessions();
        const last30 = sessions.slice(-30);

        // Build summary stats for SPRC
        const moduleCounts = last30.reduce<Record<string, number>>((acc, s) => {
            acc[s.module] = (acc[s.module] || 0) + 1;
            return acc;
        }, {});

        const avgMetrics: Record<string, number> = {};
        const numericKeys = new Set<string>();
        last30.forEach(s => Object.entries(s.metrics).forEach(([k, v]) => { if (typeof v === 'number') numericKeys.add(k); }));
        numericKeys.forEach(k => {
            const vals = last30.map(s => s.metrics[k]).filter(v => typeof v === 'number') as number[];
            if (vals.length) avgMetrics[k] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
        });

        let meta = { needsSync: false, lastSyncAt: null as string | null, notebookId: null as string | null, totalSessions: sessions.length };
        try { meta = JSON.parse(await fs.readFile(NOTEBOOK_META_FILE, 'utf-8')); } catch { /* ok */ }

        return NextResponse.json({ sessions: last30, moduleCounts, avgMetrics, meta });
    } catch {
        return NextResponse.json({ sessions: [], moduleCounts: {}, avgMetrics: {}, meta: { needsSync: false, lastSyncAt: null, notebookId: null, totalSessions: 0 } });
    }
}
