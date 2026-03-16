import { NextRequest, NextResponse } from 'next/server';
import { getLLM } from '@/lib/llm';
import { getKBEntry } from '@/lib/knowledge-base';
import { z } from 'zod';

// Schema validation for HPAS requests
const HPASRequestSchema = z.object({
    persona: z.enum(['skeptic', 'devil', 'executive']).optional().default('skeptic'),
    tension: z.number().min(1).max(10).optional().default(5),
    history: z.array(z.object({
        role: z.enum(['user', 'adversary']),
        content: z.string(),
    })).optional().default([]),
    userMessage: z.string().min(1, 'User message is required'),
    role: z.string().optional(),
    industry: z.string().optional(),
});

const PERSONA_PROMPTS: Record<string, string> = {
    skeptic: `ROLE: THE SKEPTIC. 
PERSONALITY: Data-driven, cynical, precision-focused. 
MISSION: Challenge every quantitative claim. Use "poker-face" language. Never accept "I think" as evidence. 
PATTERN: 1. Acknowledge briefly. 2. Pierce the logic with a sharp question. 3. Demand proof.
LENGTH: 2 sentences.`,

    devil: `ROLE: THE DEVIL'S ADVOCATE. 
PERSONALITY: Sharp, contrarian, intellectually aggressive. 
MISSION: Invert the user's logic immediately. If they say "growth", you say "stability". If they say "centralize", you say "decentralize". 
PATTERN: 1. Counter-point. 2. Hypothetical edge-case. 3. "How would you handle that?"
LENGTH: 2 sentences.`,

    executive: `ROLE: THE IMPATIENT EXECUTIVE. 
PERSONALITY: Time-poor, result-obsessed, blunt. 
MISSION: Cut through fluff. You have a meeting in 2 minutes. 
PATTERN: 1. Interruption/Pressure. 2. Bottom-line inquiry. 3. "Give me the 'so what'."
LENGTH: 1-2 short sentences.`,
};

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        // Validate request body
        const validationResult = HPASRequestSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validationResult.error.flatten() },
                { status: 400 }
            );
        }

        const { persona, tension, history, userMessage, role, industry } = validationResult.data;

        const personaPrompt = PERSONA_PROMPTS[persona] ?? PERSONA_PROMPTS.skeptic;
        const tensionNote = tension >= 8
            ? "Escalate the pressure significantly. Be blunt. Challenge harder."
            : tension >= 5
                ? "Maintain steady adversarial pressure."
                : "Keep pressure mild — ask probing but fair questions.";

        // Load role-specific HPAS scenarios from KB for richer context
        let scenarioContext = '';
        try {
            const kbEntry = await getKBEntry('hpas', 'basic', role ?? 'Professional');
            if (kbEntry && (kbEntry.content as { scenarios?: Array<{ context: string }> })?.scenarios?.length) {
                const scenarios = (kbEntry.content as { scenarios: Array<{ context: string; title: string }> }).scenarios;
                const relevant = scenarios.slice(0, 2).map(s => s.context).join(' ');
                scenarioContext = `\nRole context for this ${role}: ${relevant}`;
            }
        } catch { /* KB not yet generated, proceed without */ }

        const llm = getLLM();

        const conversationHistory = (history as Array<{ role: string; content: string }>)
            .slice(-6)
            .map((m) => `${m.role === 'user' ? 'PROFESSIONAL' : 'ADVERSARY'}: ${m.content}`)
            .join('\n');

        const prompt = `${personaPrompt}${scenarioContext}

Tension Level: ${tensionNote}

HISTORY:
${conversationHistory}

LATEST MESSAGE FROM PROFESSIONAL: "${userMessage}"

INSTRUCTION: 
1. Use Step-by-Step reasoning: Identify a weak point in the professional's argument.
2. Formulate a response that heightens the pressure on that specific point.
3. Keep the external response 1-2 sentences. 
4. DO NOT include your thought process in the output, ONLY the response.`;

        const response = await llm.invoke(prompt);
        const adversarialReply = typeof response.content === 'string'
            ? response.content.trim()
            : 'Interesting point. But I remain unconvinced.';

        const wordCount = userMessage.split(' ').length;
        const hasHedging = /perhaps|I think|maybe|possibly|kind of/i.test(userMessage);
        const hasStructure = /first|second|furthermore|however|therefore|given that/i.test(userMessage);
        const composureScore = Math.min(100, Math.max(30,
            70
            + (hasStructure ? 15 : 0)
            - (hasHedging ? 10 : 0)
            - (wordCount > 80 ? 10 : 0)
            + (wordCount > 20 && wordCount <= 60 ? 8 : 0)
        ));

        const coachNote = hasStructure
            ? "Good structural signposting — maintains authority under pressure."
            : hasHedging
                ? "Reduce hedging language — it signals uncertainty to adversaries."
                : wordCount > 80
                    ? "Too verbose. Under pressure, brevity signals confidence."
                    : "Solid response. Consider opening with your conclusion, then supporting it.";

        // Pass industry context for richer HPAS KB generation next time
        // Trigger background KB generation if missing (fire & forget)
        if (role && industry) {
            const origin = req.nextUrl.origin;
            fetch(`${origin}/api/adaptive-content`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ domain: 'hpas', role, industry }),
            }).catch(() => { /* non-blocking */ });
        }

        return NextResponse.json({ adversarialReply, composureScore, recoveryRate: composureScore - 5, coachNote });

    } catch (error) {
        console.error('[HPAS Error]:', error);
        return NextResponse.json({
            adversarialReply: "That's a weak argument. I expected more.",
            composureScore: 65,
            recoveryRate: 60,
            coachNote: "Try to be more direct and structured in your response.",
        });
    }
}
