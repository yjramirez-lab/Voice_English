"use client";

/**
 * Audio Pipeline Utilities for Fluidez Profesional.
 * Implements modern AudioWorklet-based VAD (Voice Activity Detection)
 * Replaces deprecated ScriptProcessorNode with AudioWorklet API
 */

export interface VADOptions {
    onSpeechStart?: () => void;
    onSpeechEnd?: (audioBlob: Blob) => void;
    onInterruption?: () => void;
    threshold?: number;   // dB threshold for speech detection
    silenceDelay?: number; // ms to Wait before declaring silence
}

export class AudioPipeline {
    private audioContext: AudioContext | null = null;
    private stream: MediaStream | null = null;
    private workletNode: AudioWorkletNode | null = null;
    private mediaRecorder: MediaRecorder | null = null;
    private audioChunks: Blob[] = [];
    private analyser: AnalyserNode | null = null;

    private isSpeaking = false;
    private lastActiveTime = 0;
    private options: VADOptions;
    private initialized = false;

    constructor(options: VADOptions) {
        this.options = options;
    }

    async start(): Promise<boolean> {
        try {
            // Request microphone access
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                }
            });

            // Create audio context
            this.audioContext = new AudioContext({
                sampleRate: 48000,
                latencyHint: 'interactive',
            });

            // Create analyser for fallback VAD
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 256;

            // Create media source
            const source = this.audioContext.createMediaStreamSource(this.stream);
            source.connect(this.analyser);

            // Try to load AudioWorklet (modern browsers)
            try {
                await this.audioContext.audioWorklet.addModule('/audio-worklet.js');

                this.workletNode = new AudioWorkletNode(this.audioContext, 'vad-processor');
                source.connect(this.workletNode);

                // Handle worklet messages
                this.workletNode.port.onmessage = (event) => {
                    if (event.data.type === 'speechStart') {
                        this.isSpeaking = true;
                        this.startRecording();
                        this.options.onSpeechStart?.();
                    } else if (event.data.type === 'speechEnd') {
                        this.isSpeaking = false;
                        this.stopRecording();
                    }
                };

                // Set options
                this.workletNode.port.postMessage({
                    type: 'setOptions',
                    options: {
                        threshold: this.options.threshold || -45,
                        silenceDelay: this.options.silenceDelay || 800,
                    }
                });

                this.initialized = true;
                return true;
            } catch (workletError) {
                console.warn('[AudioPipeline] AudioWorklet not available, falling back to analyser-based VAD:', workletError);
                // Fallback to analyser-based VAD
                this.setupFallbackVAD();
                this.initialized = true;
                return true;
            }

        } catch (error) {
            console.error('[AudioPipeline Error]:', error);
            return false;
        }
    }

    private setupFallbackVAD(): void {
        // Fallback VAD using analyser (for browsers without AudioWorklet support)
        const bufferLength = this.analyser!.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const checkVolume = () => {
            if (!this.analyser || !this.audioContext) return;

            this.analyser.getByteFrequencyData(dataArray);

            // Calculate average volume
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
                sum += dataArray[i];
            }
            const average = sum / bufferLength;
            const db = 20 * Math.log10(average / 255);

            const threshold = this.options.threshold || -40;
            const now = Date.now();

            if (db > threshold) {
                if (!this.isSpeaking) {
                    this.isSpeaking = true;
                    this.startRecording();
                    this.options.onSpeechStart?.();
                }
                this.lastActiveTime = now;
            } else {
                const silenceDelay = this.options.silenceDelay || 1000;
                if (this.isSpeaking && (now - this.lastActiveTime > silenceDelay)) {
                    this.isSpeaking = false;
                    this.stopRecording();
                }
            }

            // Continue monitoring
            if (this.audioContext?.state === 'running') {
                requestAnimationFrame(checkVolume);
            }
        };

        checkVolume();
    }

    private startRecording(): void {
        if (!this.stream) return;

        this.audioChunks = [];

        // Use webm format with proper MIME type detection
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : MediaRecorder.isTypeSupported('audio/webm')
                ? 'audio/webm'
                : 'audio/ogg';

        try {
            this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    this.audioChunks.push(e.data);
                }
            };
            this.mediaRecorder.start(100); // Collect data every 100ms
        } catch (error) {
            console.error('[AudioPipeline] MediaRecorder error:', error);
        }
    }

    private stopRecording(): void {
        if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') return;

        this.mediaRecorder.onstop = () => {
            const audioBlob = new Blob(this.audioChunks, { type: this.mediaRecorder?.mimeType || 'audio/webm' });
            this.options.onSpeechEnd?.(audioBlob);
        };

        this.mediaRecorder.stop();
    }

    stop(): void {
        // Stop worklet
        if (this.workletNode) {
            this.workletNode.port.postMessage({ type: 'reset' });
            this.workletNode.disconnect();
            this.workletNode = null;
        }

        // Stop media recorder
        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();
            this.mediaRecorder = null;
        }

        // Stop stream
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }

        // Close audio context
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }

        this.analyser = null;
        this.isSpeaking = false;
        this.initialized = false;
    }

    /**
     * Check if pipeline is initialized and running
     */
    isInitialized(): boolean {
        return this.initialized && this.audioContext?.state === 'running';
    }

    /**
     * Update VAD options dynamically
     */
    updateOptions(options: Partial<VADOptions>): void {
        this.options = { ...this.options, ...options };

        if (this.workletNode) {
            this.workletNode.port.postMessage({
                type: 'setOptions',
                options: {
                    threshold: options.threshold,
                    silenceDelay: options.silenceDelay,
                }
            });
        }
    }

    /**
     * Helper to speak text with interruption support
     */
    static async speak(
        text: string,
        onStart?: () => void,
        onEnd?: () => void,
        options?: { lang?: string; rate?: number; pitch?: number; volume?: number }
    ): Promise<SpeechSynthesisUtterance> {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = options?.lang || 'en-US';
        utterance.rate = options?.rate ?? 1.05;
        utterance.pitch = options?.pitch ?? 1.0;
        utterance.volume = options?.volume ?? 1.0;
        utterance.onstart = onStart || null;
        utterance.onend = onEnd || null;
        utterance.onerror = (e) => console.warn('[TTS Error]:', e.error);

        window.speechSynthesis.speak(utterance);
        return utterance;
    }

    static interrupt(): void {
        window.speechSynthesis.cancel();
    }

    /**
     * Check if speech synthesis is supported
     */
    static isSpeechSynthesisSupported(): boolean {
        return 'speechSynthesis' in window;
    }

    /**
     * Check if speech recognition is supported
     */
    static isSpeechRecognitionSupported(): boolean {
        return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    }

    /**
     * Get available voices for TTS
     */
    static getVoices(): SpeechSynthesisVoice[] {
        return window.speechSynthesis?.getVoices() || [];
    }
}
