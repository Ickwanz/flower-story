/**
 * Generative Web Audio Chimes & Ambient Dreamy Pad
 * Zero external audio assets — pure crystalline Web Audio synthesis.
 */

const PENTATONIC = [
  261.63, 293.66, 329.63, 392.0, 440.0,
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66,
];

export class FloralAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.ambientTimer = null;
    this.noteIdx = 0;
  }

  _init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.24;
    this.master.connect(this.ctx.destination);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this._init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.playChord([523.25, 659.25, 783.99, 1046.5], 0.14);
      this._startAmbient();
    } else {
      this._stopAmbient();
    }
    return this.enabled;
  }

  _startAmbient() {
    this._stopAmbient();
    const melody = [5, 7, 9, 8, 7, 5, 4, 7, 9, 10, 9, 7, 6, 4, 5];
    const step = () => {
      if (!this.enabled || !this.ctx) return;
      const idx = melody[this.noteIdx % melody.length];
      this.noteIdx++;
      const freq = PENTATONIC[idx] || 523.25;
      this._playBell(freq, 0.06, 2.4);
      if (this.noteIdx % 4 === 1) {
        this._playPad(freq * 0.5, 0.035, 3.6);
      }
      this.ambientTimer = setTimeout(step, 1350 + Math.random() * 550);
    };
    this.ambientTimer = setTimeout(step, 800);
  }

  _stopAmbient() {
    if (this.ambientTimer) {
      clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  playBloomChime(normX = 0.5) {
    if (!this.enabled) return;
    this._init();
    if (!this.ctx) return;
    const base = Math.floor(Math.max(0, Math.min(0.99, normX)) * (PENTATONIC.length - 3));
    this._playBell(PENTATONIC[base + 2], 0.12, 1.5);
    setTimeout(() => {
      if (this.enabled) this._playBell(PENTATONIC[base + 4] || 1046.5, 0.08, 1.4);
    }, 90);
  }

  playButterflyFlutter() {
    if (!this.enabled) return;
    this._init();
    if (!this.ctx) return;
    [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
      setTimeout(() => {
        if (this.enabled) this._playBell(f, 0.06, 0.9);
      }, i * 55);
    });
  }

  playDisperse(dispersing) {
    if (!this.enabled) return;
    this._init();
    if (!this.ctx) return;
    const notes = dispersing
      ? [1046.5, 880.0, 659.25, 523.25]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      setTimeout(() => {
        if (this.enabled) this._playBell(f, 0.08, 1.2);
      }, i * 65);
    });
  }

  playChord(freqs, gain = 0.09) {
    freqs.forEach((f, i) => {
      setTimeout(() => this._playBell(f, gain, 2.0), i * 60);
    });
  }

  _playBell(freq, peakGain, duration) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.16, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.master);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  _playPad(freq, peakGain, duration) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.value = 900;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);

    osc.start(now);
    osc.stop(now + duration + 0.08);
  }
}
