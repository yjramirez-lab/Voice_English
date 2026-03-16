'use client';

import { useEffect, useState } from 'react';

export default function TestEnvPage() {
    const [envCheck, setEnvCheck] = useState<Record<string, string>>({});
    const [speechCheck, setSpeechCheck] = useState<string>('');

    useEffect(() => {
        // Check environment variables
        setEnvCheck({
            DASHSCOPE: process.env.NEXT_PUBLIC_DASHSCOPE_API_KEY ? '✅ Present (' + process.env.NEXT_PUBLIC_DASHSCOPE_API_KEY.slice(-4) + ')' : '❌ MISSING',
            OPENAI: process.env.NEXT_PUBLIC_OPENAI_API_KEY ? '✅ Present' : '❌ MISSING',
            LANGFUSE: process.env.NEXT_PUBLIC_LANGFUSE_PUBLIC_KEY ? '✅ Present' : '❌ MISSING',
        });

        // Check speech synthesis
        if ('speechSynthesis' in window) {
            const voices = speechSynthesis.getVoices();
            setSpeechCheck(`✅ Available (${voices.length} voices)`);

            // Test playback
            const utterance = new SpeechSynthesisUtterance('Testing NDS audio');
            utterance.lang = 'en-US';
            utterance.onend = () => console.log('✅ Speech test completed');
            utterance.onerror = (e) => console.error('❌ Speech test error:', e);
            speechSynthesis.speak(utterance);
        } else {
            setSpeechCheck('❌ Not supported');
        }
    }, []);

    const handleTestSpeak = () => {
        const utterance = new SpeechSynthesisUtterance('Hello! This is a test of the NDS audio system.');
        utterance.lang = 'en-US';
        utterance.rate = 1.0;
        speechSynthesis.speak(utterance);
    };

    return (
        <div className="min-h-screen bg-[#0c0916] text-white p-8">
            <h1 className="text-3xl font-black mb-8">NDS Environment Test</h1>

            {/* Environment Variables */}
            <div className="mb-8 p-6 bg-white/5 rounded-2xl border border-white/10">
                <h2 className="text-xl font-bold mb-4">Environment Variables</h2>
                <div className="space-y-2 font-mono text-sm">
                    {Object.entries(envCheck).map(([key, value]) => (
                        <div key={key} className="flex justify-between p-2 bg-black/20 rounded">
                            <span className="text-slate-400">{key}:</span>
                            <span className={value.includes('✅') ? 'text-emerald-400' : 'text-red-400'}>
                                {value}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Speech Synthesis */}
            <div className="mb-8 p-6 bg-white/5 rounded-2xl border border-white/10">
                <h2 className="text-xl font-bold mb-4">Speech Synthesis</h2>
                <p className="text-lg mb-4">{speechCheck}</p>
                <button
                    onClick={handleTestSpeak}
                    className="px-6 py-3 bg-[#460df2] text-white rounded-xl font-black uppercase tracking-widest hover:brightness-110"
                >
                    Test Audio Playback
                </button>
            </div>

            {/* Instructions */}
            <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                <h2 className="text-xl font-bold mb-4">Instructions</h2>
                <ol className="list-decimal list-inside space-y-2 text-slate-300">
                    <li>Check if DASHSCOPE is &quot;✅ Present&quot;</li>
                    <li>Check if Speech Synthesis is &quot;✅ Available&quot;</li>
                    <li>Click &quot;Test Audio Playback&quot; - you should hear audio</li>
                    <li>If all pass, go to <a href="/nds" className="text-[#460df2] underline">/nds</a></li>
                </ol>
            </div>
        </div>
    );
}
