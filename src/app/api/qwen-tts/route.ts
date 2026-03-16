import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Schema validation
const QwenTTSRequestSchema = z.object({
    text: z.string().min(1),
    modelType: z.enum(['CustomVoice', 'VoiceDesign', 'VoiceClone']).optional().default('CustomVoice'),
    speaker: z.string().optional().default('ryan'),
    language: z.string().optional().default('English'),
    instruct: z.string().optional(),
    refAudio: z.string().optional(), // Base64 encoded
    refText: z.string().optional(),
});

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const validationResult = QwenTTSRequestSchema.safeParse(body);

        if (!validationResult.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validationResult.error.flatten() },
                { status: 400 }
            );
        }

        const { text, modelType, speaker, language, instruct, refAudio, refText } = validationResult.data;

        const apiKey = process.env.NEXT_PUBLIC_DASHSCOPE_API_KEY;
        if (!apiKey) {
            return NextResponse.json(
                { error: 'DashScope API key not configured' },
                { status: 500 }
            );
        }

        // Build request body for DashScope API
        const dashScopeBody: Record<string, unknown> = {
            model: `qwen-tts-${modelType.toLowerCase()}`,
            input: { text },
            parameters: {
                language,
            },
        };

        if (modelType === 'CustomVoice') {
            dashScopeBody.parameters.speaker = speaker;
        }

        if (instruct) {
            dashScopeBody.parameters.instruct = instruct;
        }

        if (modelType === 'VoiceClone' && refAudio && refText) {
            dashScopeBody.parameters.ref_audio = refAudio;
            dashScopeBody.parameters.ref_text = refText;
        }

        // Call DashScope API from backend (no CORS issues)
        const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/audio/text-to-speech/generation', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'X-DashScope-DataInspection': 'enable',
            },
            body: JSON.stringify(dashScopeBody),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[DashScope API Error]:', response.status, errorText);
            return NextResponse.json(
                { error: `DashScope API error: ${response.status}`, details: errorText },
                { status: response.status }
            );
        }

        // Get audio blob
        const audioBlob = await response.blob();
        const arrayBuffer = await audioBlob.arrayBuffer();
        const base64Audio = Buffer.from(arrayBuffer).toString('base64');

        return NextResponse.json({
            success: true,
            audio: base64Audio,
            contentType: audioBlob.type,
            duration: arrayBuffer.byteLength / 48000 / 2, // Approximate duration
        });

    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('[Qwen-TTS API Error]:', errorMessage);
        return NextResponse.json(
            { error: 'Failed to generate speech', details: errorMessage },
            { status: 500 }
        );
    }
}
