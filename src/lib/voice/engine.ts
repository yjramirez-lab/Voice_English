import { EventEmitter } from 'events';
import { getLLMStream } from '../llm';

/**
 * Interface for any worker in the Voice AI pipeline.
 */
export interface VoiceWorker {
    id: string;
    active: boolean;
    start(): void;
    terminate(): void;
}

/**
 * Base class for pipeline workers using an async queue pattern.
 */
export abstract class BaseVoiceWorker<TIn, TOut> extends EventEmitter implements VoiceWorker {
    public active = false;

    constructor(
        public id: string,
        protected inputQueue: TIn[] = [],
        protected outputQueue: TOut[] = []
    ) {
        super();
    }

    start() {
        this.active = true;
        this.runLoop();
    }

    terminate() {
        this.active = false;
    }

    /**
     * Main processing loop that keeps the worker alive and reactive.
     */
    private async runLoop() {
        while (this.active) {
            if (this.inputQueue.length > 0) {
                const item = this.inputQueue.shift();
                if (item) {
                    try {
                        await this.process(item);
                    } catch (error) {
                        this.emit('error', { worker: this.id, error });
                    }
                }
            } else {
                // Wait for next tick if queue is empty
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        }
    }

    abstract process(item: TIn): Promise<void>;

    public pushInput(item: TIn) {
        this.inputQueue.push(item);
    }
}

/**
 * Worker for converting audio buffers to text (STT).
 */
export class TranscriptionsWorker extends BaseVoiceWorker<Buffer, string> {
    async process(chunk: Buffer) {
        // In a real implementation with API keys:
        // this.deepgram.send(chunk);
        // For baseline architecture, we emit the raw audio processed event
        this.emit('audio_chunk', chunk);
    }

    // Manual injection of transcription (from speech recognition)
    onTranscription(text: string) {
        this.emit('transcription', text);
    }
}

/**
 * Worker for processing text and generating AI responses (LLM).
 */
export class AgentWorker extends BaseVoiceWorker<string, string> {
    async process(text: string) {
        this.emit('thinking');

        let fullResponse = "";
        this.emit('response_start');

        try {
            await getLLMStream(text, (token) => {
                if (!this.active) return;

                fullResponse += token;
                this.emit('token', token);

                // If token ends a sentence, we trigger a sentence_ready event
                if (token.match(/[.!?]/)) {
                    this.emit('sentence_ready', fullResponse);
                }
            });

            this.emit('response_complete', fullResponse);
        } catch (error) {
            this.emit('error', { worker: this.id, error });
        }
    }
}

/**
 * Worker for converting text responses back to audio (TTS).
 */
export class SynthesisWorker extends BaseVoiceWorker<string, Buffer> {
    async process(text: string) {
        // Real implementation: ElevenLabs streaming
        // For now, we simulate the start of synthesis to trigger UI/State
        if (text) {
            this.emit('synthesis_start', text);
        }
    }
}

/**
 * Manages the full lifecycle of a voice conversation.
 */
export class StreamingConversation extends EventEmitter {
    public transcriber: TranscriptionsWorker;
    public agent: AgentWorker;
    public synthesizer: SynthesisWorker;

    public isHumanSpeaking = false;
    public isBotSpeaking = false;

    constructor() {
        super();
        this.transcriber = new TranscriptionsWorker('transcriber');
        this.agent = new AgentWorker('agent');
        this.synthesizer = new SynthesisWorker('synthesizer');

        // Wire the internal pipeline
        this.transcriber.on('transcription', (text) => {
            this.isHumanSpeaking = false;
            this.agent.pushInput(text);
        });

        this.agent.on('response_start', () => {
            this.isBotSpeaking = true;
        });

        // Interrupt logic: If human starts speaking, stop the synthesizer
        this.on('human_speech_detected', () => {
            this.broadcastInterrupt();
        });
    }

    start() {
        this.transcriber.start();
        this.agent.start();
        this.synthesizer.start();
        this.emit('started');
    }

    terminate() {
        this.transcriber.terminate();
        this.agent.terminate();
        this.synthesizer.terminate();
        this.emit('terminated');
    }

    broadcastInterrupt() {
        if (this.isBotSpeaking) {
            this.isBotSpeaking = false;
            this.emit('interrupt');
            this.synthesizer.terminate();
            this.synthesizer.start(); // Reset for next response
        }
    }

    receiveAudio(chunk: Buffer) {
        this.transcriber.pushInput(chunk);
    }
}
