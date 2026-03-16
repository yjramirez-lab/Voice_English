import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const audioFile = formData.get('file') as Blob;

        if (!audioFile) {
            return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
        }

        const apiKey = process.env.NEXT_PUBLIC_DASHSCOPE_API_KEY;
        if (!apiKey || apiKey.includes('your_')) {
            return NextResponse.json({ error: 'DashScope API Key not configured' }, { status: 500 });
        }

        // 1. Upload the file to DashScope (or send bytes directly if API supports it)
        // Note: DashScope's Paraformer usually requires a URL or uploading to their OSS first,
        // but some versions support direct POST. 
        // For simplicity and speed in this demo, we'll use their "Recognition" API.

        // Convert Blob to Buffer
        const arrayBuffer = await audioFile.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // DashScope SenseVoice/Paraformer API call
        // We'll use the "SenseVoiceSmall" which is fast and supports multiple languages
        const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/audio/asr/transcription', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'X-DashScope-Async': 'enable' // Wait for result
            },
            body: JSON.stringify({
                model: 'paraformer-v1',
                input: {
                    audio_resource_url: `data:audio/webm;base64,${buffer.toString('base64')}`
                },
                parameters: {
                    format: 'webm',
                    sample_rate: 48000
                }
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('[Transcription API Error]:', data);
            return NextResponse.json({ error: 'Transcription failed', details: data }, { status: response.status });
        }

        return NextResponse.json({
            transcript: data.output?.sentence?.[0]?.text || '',
            full_data: data
        });

    } catch (error: any) {
        console.error('[Transcribe Route Error]:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
