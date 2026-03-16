"use client";

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { AudioPipeline } from '@/lib/audio-pipeline';

interface VoiceContextType {
    isActive: boolean;
    isListening: boolean;
    isSpeaking: boolean;
    lastTranscript: string;
    lastError: string | null;
    lastAudioBlob: Blob | null;
    startVoice: () => Promise<void>;
    stopVoice: () => void;
    speak: (text: string) => Promise<void>;
    interrupt: () => void;
    resetTranscript: () => void;
}

const VoiceContext = createContext<VoiceContextType | null>(null);

interface ISpeechRecognitionEvent extends Event {
    results: {
        [index: number]: {
            isFinal: boolean;
            [index: number]: {
                transcript: string;
            };
        };
        length: number;
    };
    resultIndex: number;
}

interface ISpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onresult: (event: ISpeechRecognitionEvent) => void;
    onerror: (event: { error: string }) => void;
    onend: () => void;
    onstart: () => void;
    onaudiostart: () => void;
    onspeechstart: () => void;
    start: () => void;
    stop: () => void;
}

export const VoiceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isActive, setIsActive] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [lastTranscript, setLastTranscript] = useState('');
    const [lastError, setLastError] = useState<string | null>(null);
    const [lastAudioBlob, setLastAudioBlob] = useState<Blob | null>(null);

    const pipelineRef = useRef<AudioPipeline | null>(null);
    const recognitionRef = useRef<ISpeechRecognition | null>(null);

    const onSpeechStart = useCallback(() => {
        setIsListening(true);
        console.log('🎤 [VoiceProvider] Speech started by user');
        setIsSpeaking(false);
    }, []);

    const onSpeechEnd = useCallback(async (audioBlob: Blob) => {
        setIsListening(false);
        console.log("[VoiceProvider] Audio capture complete:", audioBlob.size, "bytes");
        setLastAudioBlob(audioBlob);
    }, []);

    const startVoice = useCallback(async () => {
        // Prevent multiple simultaneous starts
        if (isActive) return;

        // Initialize Pipeline (for VAD/Audio capture)
        if (!pipelineRef.current) {
            pipelineRef.current = new AudioPipeline({
                onSpeechStart,
                onSpeechEnd,
                threshold: -45,
                silenceDelay: 1200
            });
        }

        // Initialize Browser STT (for real-time text)
        if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
            // Clean up old instance if exists
            if (recognitionRef.current) {
                try { recognitionRef.current.stop(); } catch { /* ignore */ }
            }

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const SpeechRecClass = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
            const recognition = new SpeechRecClass() as ISpeechRecognition;
            recognitionRef.current = recognition;

            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            // We use a local variable to keep track of previous "final" chunks 
            // because event.results might be cleared on restarts
            let persistentFinals = '';

            recognition.onstart = () => console.log('🟢 [STT] Service started');
            recognition.onend = () => {
                console.log('🔴 [STT] Service ended');
                if (isActive) {
                    console.log('🔄 [STT] Auto-restarting in 1s...');
                    setTimeout(() => {
                        try { recognition.start(); } catch { /* ignore */ }
                    }, 1000);
                }
            };

            recognition.onerror = (err) => {
                console.error("❌ [STT Error]:", err.error);
                setLastError(err.error);
                if (err.error === 'network') {
                    console.warn('⚠️ BRAVE/CHROME ALERT: This usually means "Google Services for Speech" is disabled or blocked by firewall.');
                }
                if (err.error === 'not-allowed') {
                    console.error('🚫 [STT] Permission denied');
                }
            };

            recognition.onresult = (event: ISpeechRecognitionEvent) => {
                let currentInterim = '';
                let currentFinals = '';

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    const result = event.results[i];
                    if (result.isFinal) {
                        currentFinals += result[0].transcript + ' ';
                    } else {
                        currentInterim += result[0].transcript;
                    }
                }

                if (currentFinals) persistentFinals += currentFinals;

                // Show everything combined
                const display = (persistentFinals + (currentInterim ? currentInterim + '...' : '')).trim();
                if (display) setLastTranscript(display);
            };

            try {
                recognition.start();
            } catch (e) {
                console.error("❌ [STT Start Exception]:", e);
            }
        }

        const success = await pipelineRef.current.start();
        if (success) {
            setIsActive(true);
            setLastTranscript(''); // Clear only on fresh start
            setLastError(null); // Reset error state
            setLastAudioBlob(null); // Reset audio blob
        }
    }, [isActive, onSpeechStart, onSpeechEnd]);

    const stopVoice = useCallback(() => {
        pipelineRef.current?.stop();
        recognitionRef.current?.stop();
        setIsActive(false);
        setIsListening(false);
    }, []);

    const speak = useCallback(async (text: string) => {
        console.log('🔊 [useVoice] speak() called with:', text);
        setIsSpeaking(true);
        try {
            await AudioPipeline.speak(
                text,
                () => {
                    console.log('🔊 [useVoice] Speech started');
                    setIsSpeaking(true);
                },
                () => {
                    console.log('✅ [useVoice] Speech ended');
                    setIsSpeaking(false);
                }
            );
        } catch (error) {
            console.error('❌ [useVoice] speak() error:', error);
            setIsSpeaking(false);
        }
    }, []);

    const interrupt = useCallback(() => {
        AudioPipeline.interrupt();
        setIsSpeaking(false);
    }, []);

    const resetTranscript = useCallback(() => {
        setLastTranscript('');
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            pipelineRef.current?.stop();
            recognitionRef.current?.stop();
        };
    }, []);

    return (
        <VoiceContext.Provider value={{
            isActive,
            isListening,
            isSpeaking,
            lastTranscript,
            lastError,
            lastAudioBlob,
            startVoice,
            stopVoice,
            speak,
            interrupt,
            resetTranscript
        }}>
            {children}
        </VoiceContext.Provider>
    );
};

export const useVoice = () => {
    const context = useContext(VoiceContext);
    if (!context) {
        throw new Error("useVoice must be used within a VoiceProvider");
    }
    return context;
};
