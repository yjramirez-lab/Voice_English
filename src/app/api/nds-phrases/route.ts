import { NextRequest, NextResponse } from 'next/server';
import { getLLM } from '@/lib/llm';
import { z } from 'zod';

// Schema validation
const NDSPhrasesRequestSchema = z.object({
    level: z.enum(['basic', 'intermediate', 'advanced']).optional().default('intermediate'),
    focus: z.string().optional().default('professional communication'),
    count: z.number().min(5).max(20).optional().default(10),
});

export interface NDSPhrase {
    id: string;
    text: string;
    translation: string;
    level: string;
    focus: string;
}

/**
 * GET - Fetch NDS shadowing phrases
 */
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const level = searchParams.get('level') || 'intermediate';
        const focus = searchParams.get('focus') || 'professional communication';
        const count = parseInt(searchParams.get('count') || '10', 10);

        // Validate parameters
        const validLevels = ['basic', 'intermediate', 'advanced'];
        const safeLevel = validLevels.includes(level) ? level : 'intermediate';
        const safeCount = Math.min(Math.max(count, 5), 20);

        // Generate dynamic phrases using LLM
        const llm = getLLM(0.7);

        const lengthRule = safeLevel === 'basic'
            ? '8-12 words'
            : safeLevel === 'intermediate'
                ? '13-18 words'
                : '19-25 words';

        const prompt = `Generate ${safeCount} English shadowing phrases for ${focus} at ${safeLevel} level.

Each phrase should:
- Be ${lengthRule} in length
- Focus on pronunciation, intonation, and stress patterns
- Be relevant to professional ${focus} contexts
- Include natural connected speech patterns

Return ONLY a valid JSON array with this exact structure:
[
  {
    "id": "1",
    "text": "The English phrase to shadow",
    "translation": "Spanish translation",
    "level": "${safeLevel}",
    "focus": "intonation|stress|rhythm|linking"
  }
]

Ensure variety in the focus areas (intonation, stress, rhythm, linking).`;

        const response = await llm.invoke(prompt);
        const rawContent = typeof response.content === 'string'
            ? response.content
            : JSON.stringify(response.content);

        // Extract JSON from response
        const jsonMatch = rawContent.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            // Fallback to default phrases
            return NextResponse.json({ phrases: getDefaultPhrases(), dynamic: false });
        }

        const phrases: NDSPhrase[] = JSON.parse(jsonMatch[0]);
        return NextResponse.json({ phrases, dynamic: true, level: safeLevel, focus });

    } catch (error) {
        console.error('[NDS Phrases API Error]:', error);
        // Return fallback phrases on error
        return NextResponse.json({ phrases: getDefaultPhrases(), fallback: true });
    }
}

/**
 * POST - Generate custom phrases
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const validationResult = NDSPhrasesRequestSchema.safeParse(body);

        if (!validationResult.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validationResult.error.flatten() },
                { status: 400 }
            );
        }

        const { level, focus, count } = validationResult.data;

        // Call GET logic with validated parameters
        const llm = getLLM(0.7);
        const lengthRule = level === 'basic'
            ? '8-12 words'
            : level === 'intermediate'
                ? '13-18 words'
                : '19-25 words';

        const prompt = `Generate ${count} English shadowing phrases for ${focus} at ${level} level.
Each phrase should be ${lengthRule} and focus on professional communication.
Return ONLY a valid JSON array matching the NDSPhrase interface.`;

        const response = await llm.invoke(prompt);
        const rawContent = typeof response.content === 'string'
            ? response.content
            : JSON.stringify(response.content);

        const jsonMatch = rawContent.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            return NextResponse.json({ phrases: getDefaultPhrases() });
        }

        const phrases: NDSPhrase[] = JSON.parse(jsonMatch[0]);
        return NextResponse.json({ phrases, dynamic: true });

    } catch (error) {
        console.error('[NDS Phrases POST Error]:', error);
        return NextResponse.json({ phrases: getDefaultPhrases(), fallback: true });
    }
}

/**
 * Fallback default phrases (previously hardcoded in NDS page)
 */
function getDefaultPhrases(): NDSPhrase[] {
    return [
        {
            id: '1',
            text: "I'd like to circle back on the strategic implications of this proposal.",
            translation: "Quiero retomar las implicaciones estratégicas de esta propuesta.",
            level: "C1",
            focus: "Hedging Language"
        },
        {
            id: '2',
            text: "We need to leverage our core competencies to drive sustainable growth.",
            translation: "Necesitamos aprovechar nuestras competencias clave para impulsar el crecimiento sostenible.",
            level: "C1",
            focus: "Business Jargon"
        },
        {
            id: '3',
            text: "Let me push back slightly — I think we're overlooking a critical dependency here.",
            translation: "Permíteme disentir levemente — creo que estamos pasando por alto una dependencia crítica.",
            level: "C2",
            focus: "Assertive Disagreement"
        },
        {
            id: '4',
            text: "The rollout trajectory looks promising, subject to final stakeholder sign-off.",
            translation: "La trayectoria de implementación parece prometedora, sujeta a la aprobación final de los stakeholders.",
            level: "C1",
            focus: "Conditional Framing"
        },
        {
            id: '5',
            text: "We should prioritize initiatives that deliver maximum value to our customers.",
            translation: "Deberíamos priorizar iniciativas que entreguen máximo valor a nuestros clientes.",
            level: "B2",
            focus: "Strategic Communication"
        },
        {
            id: '6',
            text: "I'd like to propose a paradigm shift in how we approach this challenge.",
            translation: "Me gustaría proponer un cambio de paradigma en cómo abordamos este desafío.",
            level: "C1",
            focus: "Innovation Language"
        },
        {
            id: '7',
            text: "Let's table this discussion until we have more comprehensive data.",
            translation: "Posterguemos esta discusión hasta tener datos más comprehensivos.",
            level: "C1",
            focus: "Meeting Management"
        },
        {
            id: '8',
            text: "The bottom line is we need to see measurable ROI by Q3.",
            translation: "En resumen, necesitamos ver ROI medible para el tercer trimestre.",
            level: "C1",
            focus: "Results-Oriented"
        },
        {
            id: '9',
            text: "I'm happy to take this offline and discuss the details separately.",
            translation: "Estoy dispuesto a tratar esto fuera de la reunión y discutir los detalles por separado.",
            level: "C1",
            focus: "Professional Diplomacy"
        },
        {
            id: '10',
            text: "We need to ensure alignment across all stakeholders before proceeding.",
            translation: "Necesitamos asegurar alineación con todos los stakeholders antes de proceder.",
            level: "C1",
            focus: "Consensus Building"
        },
    ];
}
