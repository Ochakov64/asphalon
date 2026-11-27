/**
 * ASPHALON: AudioWorklet processor for real-time PCM extraction from calls.
 * Accumulates audio samples into 3-second windows and posts them to the main thread.
 *
 * Usage:
 *   const audioCtx = new AudioContext();
 *   await audioCtx.audioWorklet.addModule('/workers/audio-processor.js');
 *   const workletNode = new AudioWorkletNode(audioCtx, 'asphalon-pcm-extractor');
 *   workletNode.port.onmessage = (e) => { /* e.data = Float32Array of 3s of PCM */ };
 */

class AsphalonPCMExtractor extends AudioWorkletProcessor {
  constructor() {
    super();
    // 3 seconds at 48kHz = 144000 samples. We'll dynamically detect the sample rate.
    this._windowDuration = 3; // seconds
    this._buffer = [];
    this._sampleRate = 48000; // Will be set from sampleRate global
    this._windowSize = this._windowDuration * this._sampleRate;
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;

    // Use first channel (mono)
    const channelData = input[0];
    if (!channelData || channelData.length === 0) return true;

    // Update sample rate from the global (AudioWorklet provides this)
    if (typeof sampleRate !== 'undefined' && sampleRate !== this._sampleRate) {
      this._sampleRate = sampleRate;
      this._windowSize = this._windowDuration * this._sampleRate;
    }

    // Accumulate samples
    for (let i = 0; i < channelData.length; i++) {
      this._buffer.push(channelData[i]);
    }

    // When we have a full window, send it and reset
    if (this._buffer.length >= this._windowSize) {
      const window = new Float32Array(this._buffer.slice(0, this._windowSize));
      this._buffer = this._buffer.slice(this._windowSize);

      this.port.postMessage({
        type: 'pcm-window',
        samples: window,
        sampleRate: this._sampleRate,
        duration: this._windowDuration,
      }, [window.buffer]);
    }

    return true;
  }
}

registerProcessor('asphalon-pcm-extractor', AsphalonPCMExtractor);
