/**
 * Qwen3-TTS Service - Fluidez Profesional
 * 
 * Integration of Qwen3-TTS for high-quality text-to-speech synthesis
 * Supports: Custom Voice, Voice Design, Voice Clone
 * 
 * Features:
 * - 10 languages (English, Spanish, French, German, etc.)
 * - 9 premium speakers for Custom Voice
 * - Voice cloning from 3-second reference
 * - Voice design via natural language
 * - Streaming support (97ms latency)
 * - Instruction control for emotion/tone
 * 
 * Installation:
 * ```bash
 * # Backend service required - Python 3.12
 * conda create -n qwen-tts python=3.12 -y
 * conda activate qwen-tts
 * pip install -U qwen-tts flash-attn --no-build-isolation
 * 
 * # Or use DashScope API (no local GPU needed)
 * ```
 */

"use client";

import { EventEmitter } from 'events';

// ============================================================================
// Types & Interfaces
// ============================================================================

export type QwenTTSModelType =
    | 'CustomVoice'      // 9 premium speakers
    | 'VoiceDesign'      // Create custom voices via text
    | 'VoiceClone';      // Clone from reference audio

export type QwenTTSLanguage =
    | 'English'
    | 'Spanish'
    | 'French'
    | 'German'
    | 'Italian'
    | 'Portuguese'
    | 'Russian'
    | 'Japanese'
    | 'Korean'
    | 'Chinese';

export interface QwenTTSSpeaker {
    id: string;
    name: string;
    description: string;
    gender: 'male' | 'female';
    nativeLanguage: QwenTTSLanguage;
}

export interface QwenTTSConfig {
    /** Model type to use */
    modelType: QwenTTSModelType;

    /** TTS model variant */
    modelVariant: '1.7B' | '0.6B';

    /** Language for synthesis */
    language: QwenTTSLanguage;

    /** Speaker ID (for CustomVoice) */
    speaker?: string;

    /** Emotion/tone instruction */
    instruct?: string;

    /** Reference audio for voice cloning */
    refAudio?: string | Uint8Array;

    /** Reference transcript for voice cloning */
    refText?: string;

    /** Use DashScope API instead of local inference */
    useDashScope?: boolean;

    /** DashScope API key */
    dashScopeApiKey?: string;

    /** Backend URL (Python service) */
    backendUrl?: string;

    /** Enable streaming */
    streaming?: boolean;
}

export interface QwenTTSResult {
    /** Audio samples (PCM 16-bit) */
    audioSamples: Float32Array;

    /** Sample rate (typically 24000 Hz) */
    sampleRate: number;

    /** Duration in seconds */
    duration: number;

    /** Audio as Blob for playback */
    audioBlob: Blob;
}

export interface QwenTTSSpeakers {
    /** Custom Voice speakers */
    customVoice: QwenTTSSpeaker[];
}

// ============================================================================
// Speaker Database
// ============================================================================

export const QWEN_SPEAKERS: QwenTTSSpeakers = {
    customVoice: [
        {
            id: 'vivian',
            name: 'Vivian',
            description: 'Bright, edgy young female',
            gender: 'female',
            nativeLanguage: 'Chinese',
        },
        {
            id: 'serena',
            name: 'Serena',
            description: 'Warm, gentle young female',
            gender: 'female',
            nativeLanguage: 'Chinese',
        },
        {
            id: 'uncle_fu',
            name: 'Uncle_Fu',
            description: 'Seasoned male, low mellow',
            gender: 'male',
            nativeLanguage: 'Chinese',
        },
        {
            id: 'dylan',
            name: 'Dylan',
            description: 'Youthful Beijing male',
            gender: 'male',
            nativeLanguage: 'Chinese',
        },
        {
            id: 'eric',
            name: 'Eric',
            description: 'Lively Chengdu male',
            gender: 'male',
            nativeLanguage: 'Chinese',
        },
        {
            id: 'ryan',
            name: 'Ryan',
            description: 'Dynamic male, strong rhythm',
            gender: 'male',
            nativeLanguage: 'English',
        },
        {
            id: 'aiden',
            name: 'Aiden',
            description: 'Sunny American male',
            gender: 'male',
            nativeLanguage: 'English',
        },
        {
            id: 'ono_anna',
            name: 'Ono_Anna',
            description: 'Playful Japanese female',
            gender: 'female',
            nativeLanguage: 'Japanese',
        },
        {
            id: 'sohee',
            name: 'Sohee',
            description: 'Warm Korean female',
            gender: 'female',
            nativeLanguage: 'Korean',
        },
    ],
};

// ============================================================================
// Qwen3 TTS Service Class
// ============================================================================

export class Qwen3TTSService extends EventEmitter {
    private config: QwenTTSConfig;
    private isInitialized = false;

    constructor(config: QwenTTSConfig) {
        super();
        this.config = {
            modelType: 'CustomVoice',
            modelVariant: '1.7B',
            language: 'English',
            speaker: 'ryan',
            streaming: true,
            ...config,
        };
    }

    /**
     * Initialize the TTS service
     */
    async initialize(): Promise<boolean> {
        console.log('[Qwen3-TTS] Initializing service...');

        // No need to validate API key here - it's done in the API route
        this.isInitialized = true;
        this.emit('initialized');
        return true;
    }

    /**
     * Generate speech from text using backend API
     */
    async generateSpeech(text: string, options?: Partial<QwenTTSConfig>): Promise<QwenTTSResult | null> {
        const config = { ...this.config, ...options };

        try {
            // Use our backend API route (avoids CORS issues)
            const response = await fetch('/api/qwen-tts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text,
                    modelType: config.modelType,
                    speaker: config.speaker,
                    language: config.language,
                    instruct: config.instruct,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'API request failed');
            }

            const data = await response.json();

            // Convert base64 audio to Float32Array
            const binaryString = atob(data.audio);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }

            const audioBuffer = new Float32Array(bytes.buffer);
            const audioBlob = new Blob([bytes], { type: data.contentType || 'audio/wav' });

            return {
                audioSamples: audioBuffer,
                sampleRate: 24000,
                duration: data.duration || audioBuffer.length / 24000,
                audioBlob,
            };
        } catch (error) {
            console.error('[Qwen3-TTS] Generation failed:', error);
            this.emit('error', error);
            return null;
        }
    }

    /**
     * Get available speakers for Custom Voice
     */
    getSpeakers(): QwenTTSSpeaker[] {
        return QWEN_SPEAKERS.customVoice;
    }

    /**
     * Get speaker by ID
     */
    getSpeakerById(id: string): QwenTTSSpeaker | undefined {
        return QWEN_SPEAKERS.customVoice.find(s => s.id === id);
    }

    /**
     * Check if service is initialized
     */
    isReady(): boolean {
        return this.isInitialized;
    }

    /**
     * Update configuration
     */
    updateConfig(config: Partial<QwenTTSConfig>): void {
        this.config = { ...this.config, ...config };
    }
}

// ============================================================================
// React Hook for Qwen3-TTS
// ============================================================================

import { useState, useCallback, useEffect } from 'react';

export interface UseQwenTTSReturn {
    /** TTS service instance */
    service: Qwen3TTSService | null;

    /** Whether service is initialized */
    isReady: boolean;

    /** Whether currently generating speech */
    isGenerating: boolean;

    /** Generate speech from text */
    generateSpeech: (text: string, options?: Partial<QwenTTSConfig>) => Promise<HTMLAudioElement | null>;

    /** Update service configuration */
    updateConfig: (config: Partial<QwenTTSConfig>) => void;

    /** Get available speakers */
    getSpeakers: () => QwenTTSSpeaker[];

    /** Current error if any */
    error: Error | null;
}

/**
 * React hook for using Qwen3-TTS
 * 
 * @param config - Initial TTS configuration
 * @returns TTS controls and state
 * 
 * @example
 * ```tsx
 * const { generateSpeech, isReady, getSpeakers } = useQwenTTS({
 *   modelType: 'CustomVoice',
 *   speaker: 'ryan',
 *   language: 'English',
 *   useDashScope: true,
 *   dashScopeApiKey: process.env.NEXT_PUBLIC_DASHSCOPE_API_KEY,
 * });
 * 
 * const handleSpeak = async () => {
 *   const audio = await generateSpeech('Hello, how can I help you?');
 *   audio?.play();
 * };
 * ```
 */
export function useQwenTTS(config: QwenTTSConfig): UseQwenTTSReturn {
    const [service, setService] = useState<Qwen3TTSService | null>(null);
    const [isReady, setIsReady] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        console.log('🎙️ [Qwen3-TTS Hook] Initializing with config:', {
            ...config,
            dashScopeApiKey: config.dashScopeApiKey ? '***' + config.dashScopeApiKey.slice(-4) : 'MISSING'
        });

        const ttsService = new Qwen3TTSService(config);

        ttsService.on('initialized', () => {
            console.log('✅ [Qwen3-TTS Hook] Service initialized successfully');
            setIsReady(true);
        });

        ttsService.on('error', (err: Error) => {
            console.error('❌ [Qwen3-TTS Hook] Service error:', err);
            setError(err);
        });

        ttsService.initialize().catch((err) => {
            console.error('❌ [Qwen3-TTS Hook] Initialization failed:', err);
            setError(err);
        });

        setService(ttsService);

        return () => {
            ttsService.removeAllListeners();
        };
    }, []);

    const generateSpeech = useCallback(async (
        text: string,
        options?: Partial<QwenTTSConfig>
    ): Promise<HTMLAudioElement | null> => {
        if (!service) return null;

        setIsGenerating(true);
        setError(null);

        try {
            const result = await service.generateSpeech(text, options);

            if (!result) {
                setIsGenerating(false);
                return null;
            }

            // Create audio element for playback
            const url = URL.createObjectURL(result.audioBlob);
            const audio = new Audio(url);

            audio.onended = () => {
                URL.revokeObjectURL(url);
            };

            setIsGenerating(false);
            return audio;
        } catch (err) {
            setError(err as Error);
            setIsGenerating(false);
            return null;
        }
    }, [service]);

    const updateConfig = useCallback((newConfig: Partial<QwenTTSConfig>) => {
        service?.updateConfig(newConfig);
    }, [service]);

    const getSpeakers = useCallback(() => {
        return service?.getSpeakers() || [];
    }, [service]);

    return {
        service,
        isReady,
        isGenerating,
        generateSpeech,
        updateConfig,
        getSpeakers,
        error,
    };
}

// ============================================================================
// Example Usage - See QWEN3_TTS_INTEGRATION.md for complete code examples
// ============================================================================
