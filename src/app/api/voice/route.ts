import { NextRequest, NextResponse } from 'next/server';
import { getLLM } from '@/lib/llm';
import { z } from 'zod';

// Schema validation for voice streaming requests
const VoiceRequestSchema = z.object({
    transcript: z.string().min(1, 'Transcript is required'),
    context: z.string().optional(),
    primeId: z.string().optional(),
    temperature: z.number().min(0).max(1).optional().default(0.7),
});

/**
 * Voice API Route
 * Handles voice interaction processing and AI response generation
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        
        // Validate request body
        const validationResult = VoiceRequestSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validationResult.error.flatten() },
                { status: 400 }
            );
        }

        const { transcript, context, primeId, temperature } = validationResult.data;

        // Initialize LLM
        const llm = getLLM(temperature);

        // Build prompt based on context
        const prompt = context 
            ? `Context: ${context}\nPrime: ${primeId || 'general'}\nUser said: "${transcript}"\n\nRespond naturally as an AI conversation partner:`
            : `User said: "${transcript}"\n\nRespond naturally:`;

        // Generate response
        const response = await llm.invoke(prompt);
        const content = typeof response.content === 'string' 
            ? response.content 
            : JSON.stringify(response.content);

        return NextResponse.json({
            response: content,
            transcript,
            timestamp: new Date().toISOString(),
        });

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown voice processing error';
        console.error('[Voice API Error]:', errorMessage);
        return NextResponse.json(
            { error: 'Failed to process voice request' },
            { status: 500 }
        );
    }
}

/**
 * Health check endpoint
 */
export async function GET() {
    return NextResponse.json({
        status: 'ok',
        service: 'voice-api',
        timestamp: new Date().toISOString(),
    });
}
