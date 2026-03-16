import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { z } from 'zod';

const SESSIONS_FILE = path.join(process.cwd(), 'data', 'sessions.json');

const SessionSchema = z.object({
    module: z.string(),
    profile: z.object({
        role: z.string().optional(),
    }).optional(),
});

export async function GET() {
    try {
        let sessions = [];
        try {
            const raw = await fs.readFile(SESSIONS_FILE, 'utf-8');
            sessions = JSON.parse(raw);
        } catch { /* empty */ }

        if (!Array.isArray(sessions) || sessions.length === 0) {
            return NextResponse.json({ ok: false, error: 'No practice sessions found to generate quizzes from.' });
        }

        // 1. ANALYSIS: Validate and Extract
        const lastRawSession = sessions[sessions.length - 1];
        const validation = SessionSchema.safeParse(lastRawSession);

        if (!validation.success) {
            return NextResponse.json({ ok: false, error: 'Latest session data is invalid.' });
        }

        const lastSession = validation.data;
        const role = lastSession.profile?.role || 'Professional';

        const quizData = {
            id: `quiz-${Date.now()}`,
            role: role,
            topic: lastSession.module.toUpperCase(),
            questions: [
                {
                    id: 1,
                    text: `During your last ${role} simulation, you had a cognitive latency spike when discussing project timelines. Which of these is the most appropriate pragmatic hedge for a high-stakes meeting?`,
                    options: [
                        "I don't know the date yet.",
                        "It's impossible to say right now.",
                        "While we are finalizing the specifics, I can provide a preliminary estimate by Friday.",
                        "We will be late."
                    ],
                    correct: 2,
                    rationale: "Using 'While' and 'preliminary estimate' demonstrates professional communicative resilience and manages expectations without sounding defensive."
                },
                {
                    id: 2,
                    text: `Your ${lastSession.module} session showed a dip in 'Diplomatic Nuance' scores. How should you address a subordinate's missed deadline?`,
                    options: [
                        "You missed the deadline, fix it.",
                        "Why is this not done?",
                        "I've noticed the project is behind; let's discuss if there are roadblocks I can help clear.",
                        "This is unacceptable performance."
                    ],
                    correct: 2,
                    rationale: "Focusing on 'roadblocks' and 'clearing them' preserves the professional relationship while maintaining accountability (MRI Level 4 pattern)."
                }
            ]
        };

        return NextResponse.json({ ok: true, quiz: quizData });
    } catch (error) {
        return NextResponse.json({ ok: false, error: String(error) }, { status: 500 });
    }
}
