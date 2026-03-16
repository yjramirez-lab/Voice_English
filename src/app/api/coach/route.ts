import { NextRequest, NextResponse } from 'next/server';
import { AutonomousCoach, CoachState } from '@/services/AutonomousCoach';
import { HumanMessage, BaseMessage } from '@langchain/core/messages';
import { z } from 'zod';

interface ProcessedCoachState extends CoachState {
    messages: BaseMessage[];
}

// Schema validation for coach requests
const CoachRequestSchema = z.object({
    primeId: z.string().optional().default('general'),
    tension: z.number().min(1).max(10).optional().default(5),
    messages: z.array(z.object({
        content: z.string().min(1, 'Message content is required'),
    })).optional().default([]),
    corporateNotebookId: z.string().optional(),
});

/**
 * AI Coach API Route
 * Handles stateful interrogation logic on the server to prevent client-side crashes.
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        // Validate request body
        const validationResult = CoachRequestSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validationResult.error.flatten() },
                { status: 400 }
            );
        }

        const { primeId, tension, messages, corporateNotebookId } = validationResult.data;

        // Reconstruct messages for LangGraph processing
        const inputMessages = messages && messages.length > 0
            ? messages.map((m: { content: string }) => new HumanMessage(m.content))
            : [new HumanMessage("Initiate session")];

        const coachInput: Partial<CoachState> = {
            primeId: primeId || 'general',
            tension: tension || 5,
            messages: inputMessages,
            corporateNotebookId: corporateNotebookId // NEW: Pass the grounding ID
        };

        const result = (await AutonomousCoach.process(coachInput)) as unknown as ProcessedCoachState;

        // Extract last AI response and grounding context (safely handling content)
        const lastAiMessage = result.messages[result.messages.length - 1];
        const content = typeof lastAiMessage.content === 'string'
            ? lastAiMessage.content
            : JSON.stringify(lastAiMessage.content);

        return NextResponse.json({
            content: content,
            groundingContext: result.groundingContext || [],
            tension: result.tension
        });

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : "Unknown intelligence error";
        console.error("[Coach API Error]:", errorMessage);
        return NextResponse.json({ error: "Failed to process intelligence request" }, { status: 500 });
    }
}
