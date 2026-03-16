/**
 * Voice AI Engine - TypeScript Implementation
 * Based on: voice-ai-engine-development skill
 * 
 * Architecture: Async worker pipeline for real-time voice conversations
 * 
 * Pipeline: Audio In → Transcriber → Agent → Synthesizer → Audio Out
 * 
 * NEW: Integrated Qwen3-TTS support for high-quality synthesis
 * - 10 languages supported
 * - 9 premium speakers
 * - Voice cloning capability
 * - 97ms latency streaming
 */

import { EventEmitter } from 'events';
import type { QwenTTSLanguage } from './qwen3-tts';

// ============================================================================
// Data Models
// ============================================================================

export interface Transcription {
    message: string;
    confidence: number;
    isFinal: boolean;
    isInterrupt?: boolean;
}

export interface AgentResponse {
    message: string;
    isInterruptible: boolean;
    context?: Record<string, unknown>;
}

export interface SynthesisResult {
    audioChunks: Uint8Array[];
    getMessageUpTo: (seconds: number) => string;
    totalDuration: number;
}

export interface VoiceEngineConfig {
    transcriber: {
        provider: 'deepgram' | 'assemblyai' | 'azure' | 'google';
        apiKey: string;
        language: string;
        model: string;
    };
    agent: {
        provider: 'openai' | 'gemini' | 'anthropic';
        apiKey: string;
        model: string;
        temperature: number;
        maxTokens: number;
    };
    synthesizer: {
        provider: 'elevenlabs' | 'azure' | 'google' | 'amazon';
        apiKey: string;
        voice: string;
        language: string;
    };
    interrupt: {
        enabled: boolean;
        sensitivity: number; // 0-1, lower = more sensitive
    };
}

// ============================================================================
// Base Worker Pattern
// ============================================================================

export abstract class BaseWorker<TInput, TOutput> extends EventEmitter {
    protected inputQueue: TInput[] = [];
    protected outputQueue: TOutput[] = [];
    protected active = false;
    private processing = false;

    start(): void {
        this.active = true;
        this.processLoop();
    }

    private async processLoop(): Promise<void> {
        while (this.active) {
            if (this.inputQueue.length > 0 && !this.processing) {
                this.processing = true;
                const item = this.inputQueue.shift()!;
                try {
                    const result = await this.process(item);
                    if (result) {
                        this.outputQueue.push(result);
                        this.emit('output', result);
                    }
                } catch (error) {
                    console.error(`[Worker Error]:`, error);
                    this.emit('error', error);
                } finally {
                    this.processing = false;
                }
            }
            await this.sleep(10);
        }
    }

    protected abstract process(item: TInput): Promise<TOutput | null>;

    protected sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    terminate(): void {
        this.active = false;
        this.inputQueue = [];
        this.outputQueue = [];
    }

    sendInput(item: TInput): void {
        if (this.active) {
            this.inputQueue.push(item);
        }
    }

    getOutput(): TOutput | undefined {
        return this.outputQueue.shift();
    }
}

// ============================================================================
// Transcriber Component (Audio → Text)
// ============================================================================

export interface TranscriberConfig {
    provider: 'deepgram' | 'assemblyai' | 'azure' | 'google';
    apiKey: string;
    language: string;
    model: string;
}

export class TranscriberWorker extends BaseWorker<Uint8Array, Transcription> {
    private isMuted = false;
    private config: TranscriberConfig;
    private audioBuffer: Uint8Array[] = [];

    constructor(config: TranscriberConfig) {
        super();
        this.config = config;
    }

    sendAudio(chunk: Uint8Array): void {
        if (!this.isMuted) {
            this.sendInput(chunk);
        } else {
            // Send silence instead (prevents echo during bot speech)
            this.sendInput(this.createSilentChunk(chunk.length));
        }
    }

    mute(): void {
        this.isMuted = true;
        console.log('🔇 [TRANSCRIBER] Muted');
    }

    unmute(): void {
        this.isMuted = false;
        console.log('🔊 [TRANSCRIBER] Unmuted');
    }

    private createSilentChunk(size: number): Uint8Array {
        return new Uint8Array(size);
    }

    protected async process(_audioChunk: Uint8Array): Promise<Transcription | null> {
        // Buffer audio chunks
        this.audioBuffer.push(_audioChunk);

        // Process every 1 second of audio (adjust based on your needs)
        const totalBytes = this.audioBuffer.reduce((acc, chunk) => acc + chunk.length, 0);
        if (totalBytes < 16000 * 2) { // 1 second at 16kHz, 16-bit
            return null;
        }

        // Combine buffered audio
        const combinedAudio = this.combineAudioChunks();
        this.audioBuffer = [];

        // Call transcription API (mock implementation - replace with real API)
        const transcription = await this.transcribe(combinedAudio);

        if (transcription) {
            console.log(`🎤 [TRANSCRIBER] Received: "${transcription.message}"`);
        }

        return transcription;
    }

    private combineAudioChunks(): Uint8Array {
        const totalLength = this.audioBuffer.reduce((acc, chunk) => acc + chunk.length, 0);
        const combined = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of this.audioBuffer) {
            combined.set(chunk, offset);
            offset += chunk.length;
        }
        return combined;
    }

    private async transcribe(audio: Uint8Array): Promise<Transcription | null> {
        // TODO: Implement real transcription API call
        // For now, return mock transcription

        // Example Deepgram API call:
        // const response = await fetch('https://api.deepgram.com/v1/listen', {
        //     method: 'POST',
        //     headers: {
        //         'Authorization': `Token ${this.config.apiKey}`,
        //         'Content-Type': 'audio/wav',
        //     },
        //     body: audio,
        // });
        // const data = await response.json();
        // return {
        //     message: data.results.channels[0].alternatives[0].transcript,
        //     confidence: data.results.channels[0].alternatives[0].confidence,
        //     isFinal: true,
        // };

        // Mock for now
        return {
            message: 'Hello, how can I help you?',
            confidence: 0.95,
            isFinal: true,
        };
    }
}

// ============================================================================
// Agent Component (Text → Response)
// ============================================================================

export interface AgentConfig {
    provider: 'openai' | 'gemini' | 'anthropic';
    apiKey: string;
    model: string;
    temperature: number;
    maxTokens: number;
    systemPrompt?: string;
}

export class AgentWorker extends BaseWorker<Transcription, AgentResponse> {
    private config: AgentConfig;
    private conversationHistory: Array<{ role: string; content: string }> = [];

    constructor(config: AgentConfig) {
        super();
        this.config = config;
    }

    protected async process(transcription: Transcription): Promise<AgentResponse | null> {
        // Add user message to history
        this.conversationHistory.push({
            role: 'user',
            content: transcription.message,
        });

        // Keep only last 10 messages to avoid context overflow
        if (this.conversationHistory.length > 10) {
            this.conversationHistory = this.conversationHistory.slice(-10);
        }

        // Call LLM API (mock implementation - replace with real API)
        const response = await this.generateResponse(transcription.message);

        if (response) {
            // Add assistant response to history
            this.conversationHistory.push({
                role: 'assistant',
                content: response.message,
            });

            console.log(`🤖 [AGENT] Response: "${response.message}"`);
        }

        return response;
    }

    private async generateResponse(userMessage: string): Promise<AgentResponse | null> {
        // TODO: Implement real LLM API call
        // Example OpenAI API call:
        // const response = await fetch('https://api.openai.com/v1/chat/completions', {
        //     method: 'POST',
        //     headers: {
        //         'Authorization': `Bearer ${this.config.apiKey}`,
        //         'Content-Type': 'application/json',
        //     },
        //     body: JSON.stringify({
        //         model: this.config.model,
        //         messages: [
        //             { role: 'system', content: this.config.systemPrompt || 'You are a helpful assistant.' },
        //             ...this.conversationHistory,
        //         ],
        //         temperature: this.config.temperature,
        //         max_tokens: this.config.maxTokens,
        //         stream: true,
        //     }),
        // });

        // Mock for now
        return {
            message: 'I understand. Let me help you with that.',
            isInterruptible: true,
        };
    }

    clearHistory(): void {
        this.conversationHistory = [];
    }

    getHistory(): Array<{ role: string; content: string }> {
        return [...this.conversationHistory];
    }
}

// ============================================================================
// Synthesizer Component (Text → Audio)
// ============================================================================

export interface SynthesizerConfig {
    provider: 'elevenlabs' | 'azure' | 'google' | 'amazon' | 'qwen3-tts';
    apiKey: string;
    voice: string;
    language: string;
    // Qwen3-TTS specific options
    qwen?: {
        modelType?: 'CustomVoice' | 'VoiceDesign' | 'VoiceClone';
        modelVariant?: '1.7B' | '0.6B';
        speaker?: string;
        instruct?: string;
        refAudio?: Uint8Array;
        refText?: string;
        useDashScope?: boolean;
        backendUrl?: string;
    };
}

export class SynthesizerWorker extends BaseWorker<AgentResponse, SynthesisResult> {
    private config: SynthesizerConfig;

    constructor(config: SynthesizerConfig) {
        super();
        this.config = config;
    }

    protected async process(response: AgentResponse): Promise<SynthesisResult | null> {
        // Call TTS API (mock implementation - replace with real API)
        const synthesisResult = await this.synthesize(response.message);

        if (synthesisResult) {
            console.log(`🔊 [SYNTHESIZER] Generated ${synthesisResult.totalDuration}s audio`);
        }

        return synthesisResult;
    }

    private async synthesize(_text: string): Promise<SynthesisResult | null> {
        // Qwen3-TTS integration
        if (this.config.provider === 'qwen3-tts' && this.config.qwen) {
            return await this.synthesizeWithQwen(_text);
        }

        // Call other TTS API (mock implementation - replace with real API)
        const synthesisResult = await this.synthesizeWithProvider(_text);

        if (synthesisResult) {
            console.log(`🔊 [SYNTHESIZER] Generated ${synthesisResult.totalDuration}s audio`);
        }

        return synthesisResult;
    }

    private async synthesizeWithQwen(text: string): Promise<SynthesisResult | null> {
        // Import Qwen3-TTS service
        const { Qwen3TTSService } = await import('./qwen3-tts');

        const qwenConfig = {
            modelType: this.config.qwen?.modelType || 'CustomVoice',
            modelVariant: this.config.qwen?.modelVariant || '1.7B',
            language: (this.config.qwen?.modelType === 'CustomVoice' &&
                ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Russian', 'Japanese', 'Korean', 'Chinese'].includes(this.config.language)
                ? this.config.language as QwenTTSLanguage
                : 'English') as QwenTTSLanguage,
            speaker: this.config.qwen?.speaker || this.config.voice,
            instruct: this.config.qwen?.instruct,
            refAudio: this.config.qwen?.refAudio,
            refText: this.config.qwen?.refText,
            useDashScope: this.config.qwen?.useDashScope ?? true,
            dashScopeApiKey: this.config.apiKey,
            backendUrl: this.config.qwen?.backendUrl,
        };

        const service = new Qwen3TTSService(qwenConfig);
        const initialized = await service.initialize();

        if (!initialized) {
            console.error('[Qwen3-TTS] Failed to initialize');
            return null;
        }

        const result = await service.generateSpeech(text);

        if (result) {
            console.log(`🔊 [QWEN3-TTS] Generated ${result.duration.toFixed(2)}s audio`);
            return {
                audioChunks: [new Uint8Array(result.audioSamples.buffer)],
                getMessageUpTo: (seconds: number) => text.substring(0, Math.floor(text.length * (seconds / result.duration))),
                totalDuration: result.duration,
            };
        }

        return null;
    }

    private async synthesizeWithProvider(text: string): Promise<SynthesisResult | null> {
        // Mock for other providers - implement real API calls as needed
        return {
            audioChunks: [new Uint8Array(44100 * 2 * 3)], // 3 seconds of audio
            getMessageUpTo: (seconds: number) => text.substring(0, Math.floor(text.length * (seconds / 3))),
            totalDuration: 3,
        };
    }
}

// ============================================================================
// Voice Engine (Orchestrator)
// ============================================================================

export class VoiceEngine extends EventEmitter {
    private transcriber: TranscriberWorker;
    private agent: AgentWorker;
    private synthesizer: SynthesizerWorker;
    private config: VoiceEngineConfig;
    private isRunning = false;
    private currentAudioPlayback: HTMLAudioElement | null = null;

    constructor(config: VoiceEngineConfig) {
        super();
        this.config = config;

        // Initialize workers
        this.transcriber = new TranscriberWorker(config.transcriber);
        this.agent = new AgentWorker(config.agent);
        this.synthesizer = new SynthesizerWorker(config.synthesizer);

        // Wire up the pipeline
        this.transcriber.on('output', (transcription) => {
            this.agent.sendInput(transcription);
        });

        this.agent.on('output', (response) => {
            this.synthesizer.sendInput(response);
        });

        this.synthesizer.on('output', (synthesisResult) => {
            this.playAudio(synthesisResult);
        });
    }

    start(): void {
        if (this.isRunning) return;

        console.log('🚀 [VOICE ENGINE] Starting...');
        this.transcriber.start();
        this.agent.start();
        this.synthesizer.start();
        this.isRunning = true;
        this.emit('start');
    }

    stop(): void {
        if (!this.isRunning) return;

        console.log('🛑 [VOICE ENGINE] Stopping...');
        this.transcriber.terminate();
        this.agent.terminate();
        this.synthesizer.terminate();
        this.isRunning = false;
        this.emit('stop');
    }

    sendAudio(chunk: Uint8Array): void {
        if (this.isRunning) {
            this.transcriber.sendAudio(chunk);
        }
    }

    private async playAudio(synthesisResult: SynthesisResult): Promise<void> {
        // Stop any ongoing playback (for interrupt support)
        this.stopAudioPlayback();

        // Create audio blob from chunks
        const blob = new Blob(synthesisResult.audioChunks, { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);

        // Play audio
        const audio = new Audio(url);
        this.currentAudioPlayback = audio;

        // Mute transcriber while bot speaks (prevents echo)
        this.transcriber.mute();

        audio.onend = () => {
            // Unmute transcriber when bot finishes
            this.transcriber.unmute();
            URL.revokeObjectURL(url);
            this.emit('audioEnd');
        };

        audio.onerror = (error) => {
            console.error('[Audio Playback Error]:', error);
            this.transcriber.unmute();
            this.emit('error', error);
        };

        await audio.play().catch((error) => {
            console.error('[Audio Play Error]:', error);
        });
    }

    private stopAudioPlayback(): void {
        if (this.currentAudioPlayback) {
            this.currentAudioPlayback.pause();
            this.currentAudioPlayback = null;
        }
    }

    interrupt(): void {
        // Stop audio playback
        this.stopAudioPlayback();

        // Unmute transcriber
        this.transcriber.unmute();

        this.emit('interrupt');
    }

    clearConversation(): void {
        this.agent.clearHistory();
        this.emit('conversationCleared');
    }

    getConversationHistory(): Array<{ role: string; content: string }> {
        return this.agent.getHistory();
    }

    isSpeaking(): boolean {
        return this.currentAudioPlayback !== null && !this.currentAudioPlayback.paused;
    }
}

// ============================================================================
// Usage Example
// ============================================================================

/**
 * Example: Using VoiceEngine in a React component
 * 
 * ```tsx
 * import { VoiceEngine } from '@/lib/voice-engine';
 * 
 * const config: VoiceEngineConfig = {
 *   transcriber: {
 *     provider: 'deepgram',
 *     apiKey: process.env.NEXT_PUBLIC_DEEPGRAM_API_KEY!,
 *     language: 'en-US',
 *     model: 'nova-2',
 *   },
 *   agent: {
 *     provider: 'openai',
 *     apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY!,
 *     model: 'gpt-4o-mini',
 *     temperature: 0.7,
 *     maxTokens: 500,
 *     systemPrompt: 'You are a helpful English language tutor.',
 *   },
 *   synthesizer: {
 *     provider: 'elevenlabs',
 *     apiKey: process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY!,
 *     voice: 'rachel',
 *     language: 'en-US',
 *   },
 *   interrupt: {
 *     enabled: true,
 *     sensitivity: 0.5,
 *   },
 * };
 * 
 * const engine = new VoiceEngine(config);
 * 
 * engine.on('start', () => console.log('Engine started'));
 * engine.on('stop', () => console.log('Engine stopped'));
 * engine.on('interrupt', () => console.log('Conversation interrupted'));
 * engine.on('error', (error) => console.error('Engine error:', error));
 * 
 * // Start the engine
 * engine.start();
 * 
 * // Send audio chunks (from microphone)
 * navigator.mediaDevices.getUserMedia({ audio: true })
 *   .then(stream => {
 *     const mediaRecorder = new MediaRecorder(stream);
 *     mediaRecorder.ondataavailable = (e) => {
 *       e.data.arrayBuffer().then(buffer => {
 *         engine.sendAudio(new Uint8Array(buffer));
 *       });
 *     };
 *     mediaRecorder.start(1000); // Send audio every second
 *   });
 * 
 * // Interrupt (when user speaks while bot is talking)
 * engine.interrupt();
 * 
 * // Clear conversation
 * engine.clearConversation();
 * 
 * // Stop the engine
 * engine.stop();
 * ```
 */
