import { NextRequest, NextResponse } from 'next/server';
import { getDifficultyLevel } from '@/lib/adaptive-difficulty';
import { z } from 'zod';

const FundamentalsSchema = z.object({
    cefrLevel: z.string().optional(),
    industry: z.string().optional(),
    exerciseType: z.enum(['grammar', 'vocabulary']).optional(),
    difficulty: z.number().optional(),
    role: z.string().optional(),
});

interface Exercise {
    id: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
}

// Fallback exercises if AAKB fails entirely
const FALLBACK: Exercise[] = [
    {
        id: 'g1',
        question: "Choose the correct form: 'The project __ been approved.'",
        options: ['has', 'have', 'had have', 'is'],
        correctAnswer: 'has',
        explanation: "Use 'has' (present perfect) with singular subject 'project' to indicate recent completion."
    },
    {
        id: 'v1',
        question: "Which word best completes: 'We need to __ our Q3 targets to reflect current market conditions.'",
        options: ['calibrate', 'resize', 'fix', 're-say'],
        correctAnswer: 'calibrate',
        explanation: "'Calibrate' is precise C1 vocabulary for adjusting metrics or targets to match real conditions."
    },
];

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const validation = FundamentalsSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json({ error: validation.error.issues[0].message }, { status: 400 });
        }

        const { cefrLevel, industry, exerciseType, difficulty, role } = validation.data;

        // If caller supplies explicit difficulty, use it.
        // Otherwise pull from Elo map via adaptive-content.
        const resolvedDifficulty = difficulty ?? await getDifficultyLevel(role ?? 'Professional', 'grammar');

        // Delegate to /api/adaptive-content
        const baseUrl = req.nextUrl.origin;
        const res = await fetch(`${baseUrl}/api/adaptive-content`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                domain: exerciseType === 'vocabulary' ? 'vocabulary' : 'grammar',
                role: role ?? 'Professional',
                industry: industry ?? 'General',
                cefr: cefrLevel ?? 'B2',
                forceLevel: resolvedDifficulty,
            }),
        });

        if (res.ok) {
            const data = await res.json();
            return NextResponse.json({ exercises: data.exercises ?? FALLBACK, _meta: data._meta });
        }

        return NextResponse.json({ exercises: FALLBACK });
    } catch (error) {
        console.error('[fundamentals error]:', error);
        return NextResponse.json({ exercises: FALLBACK });
    }
}
