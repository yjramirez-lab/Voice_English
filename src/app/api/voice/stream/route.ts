import { NextRequest } from 'next/server';
import { StreamingConversation } from '@/lib/voice/engine';

export async function POST(req: NextRequest) {
    const { text, context } = await req.json();

    const conversation = new StreamingConversation();

    const stream = new ReadableStream({
        async start(controller) {
            const encoder = new TextEncoder();

            const sendEvent = (event: string, data: Record<string, unknown>) => {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ event, ...data, context })}\n\n`));
            };

            // Wire conversation events to stream
            conversation.agent.on('thinking', () => sendEvent('thinking', { status: 'AI is processing...' }));
            conversation.agent.on('token', (token) => sendEvent('token', { token }));
            conversation.agent.on('response_complete', (fullText) => {
                sendEvent('complete', { text: fullText });
                // In a real TTS setup, we would stream audio chunks here too
            });

            conversation.on('interrupt', () => sendEvent('interrupt', { message: 'Interrupted by user' }));

            // Start the engine
            conversation.start();

            // Trigger the first input
            conversation.transcriber.onTranscription(text);

            // We maintain the stream open for the duration of the response
            conversation.agent.on('response_complete', () => {
                // Keep alive for a bit or close based on logic
                setTimeout(() => {
                    conversation.terminate();
                    controller.close();
                }, 1000);
            });
        }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        },
    });
}
