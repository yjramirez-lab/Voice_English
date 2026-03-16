/**
 * AudioWorklet processor for Voice Activity Detection (VAD)
 * This file must be in the public folder to be loaded by AudioWorklet
 */

class VADProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.threshold = -45;
        this.silenceDelay = 800;
        this.isSpeaking = false;
        this.audioBuffer = [];
        this.silenceStartTime = 0;
        
        this.port.onmessage = (event) => {
            if (event.data.type === 'setOptions') {
                if (event.data.options.threshold !== undefined) {
                    this.threshold = event.data.options.threshold;
                }
                if (event.data.options.silenceDelay !== undefined) {
                    this.silenceDelay = event.data.options.silenceDelay;
                }
            } else if (event.data.type === 'reset') {
                this.isSpeaking = false;
                this.audioBuffer = [];
            }
        };
    }

    process(inputs) {
        const input = inputs[0];
        
        if (input.length === 0) return true;

        const channel0 = input[0];
        const now = currentTime * 1000;

        // Calculate RMS (Root Mean Square) for volume detection
        let sum = 0;
        for (let i = 0; i < channel0.length; i++) {
            sum += channel0[i] * channel0[i];
        }
        const rms = Math.sqrt(sum / channel0.length);
        
        // Convert to dB
        const db = 20 * Math.log10(Math.max(rms, 0.00001));

        // VAD Logic
        if (db > this.threshold) {
            if (!this.isSpeaking) {
                this.isSpeaking = true;
                this.port.postMessage({ type: 'speechStart' });
                this.audioBuffer = [];
            }
            this.silenceStartTime = now;
            this.audioBuffer.push(new Float32Array(channel0));
        } else {
            if (this.isSpeaking) {
                const silenceDuration = now - this.silenceStartTime;
                
                if (silenceDuration > this.silenceDelay) {
                    this.isSpeaking = false;
                    this.port.postMessage({ 
                        type: 'speechEnd', 
                        audioData: this.concatenateBuffer() 
                    });
                    this.audioBuffer = [];
                }
            }
        }

        return true;
    }

    concatenateBuffer() {
        const totalLength = this.audioBuffer.reduce((acc, chunk) => acc + chunk.length, 0);
        const result = new Float32Array(totalLength);
        let offset = 0;
        
        for (const chunk of this.audioBuffer) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        
        return result;
    }
}

registerProcessor('vad-processor', VADProcessor);
