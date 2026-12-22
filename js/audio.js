/**
 * Romantic "Merry Christmas, I Miss You" Audio Engine
 * - Built-in lush Felt Piano + Winter Strings + Celesta arrangement in D Major (D – A – Bm – G)
 *   with stereo winter-hall reverb, so it plays beautifully out-of-the-box on XAMPP & Vercel!
 * - Also supports a drop-in custom MP3 at ./audio/merry-christmas-i-miss-you.mp3
 *   or loading a local MP3 directly from the user's device.
 */

// D Major Pentatonic / Diatonic frequencies for in-key flower chimes
const D_MAJOR_CHIMES = [
  293.66, // D4
  329.63, // E4
  369.99, // F#4
  440.00, // A4
  493.88, // B4
  587.33, // D5
  659.25, // E5
  739.99, // F#5
  880.00, // A5
  987.77, // B5
  1174.66, // D6
];

// Note name -> Hz lookup (D Major palette)
const N = {
  G2: 98.00, A2: 110.00, B2: 123.47,
  D3: 146.83, E3: 164.81, Fs3: 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
  Cs4: 277.18, D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
  Cs5: 554.37, D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77,
  Cs6: 1108.73, D6: 1174.66,
};

// 16-bar romantic progression in D Major (D -> A -> Bm -> G) with dreamy arpeggio & wistful melody
const SONG_BARS = [
  // Section A — Gentle Winter Intro (4 bars)
  { bass: N.D3, pad: [N.D3, N.A3, N.Fs4], arp: [N.D4, N.A4, N.Fs4, N.E4, N.D4, N.A4, N.Fs4, N.A4], mel: [[0, N.Fs5, 2.2], [5, N.E5, 1.4]] },
  { bass: N.A2, pad: [N.A2, N.E3, N.Cs4], arp: [N.A3, N.E4, N.Cs5, N.A4, N.E4, N.A4, N.Cs5, N.E5], mel: [[0, N.E5, 2.4], [6, N.D5, 1.0]] },
  { bass: N.B2, pad: [N.B2, N.Fs3, N.D4], arp: [N.B3, N.Fs4, N.D5, N.A4, N.Fs4, N.D5, N.B4, N.Fs4], mel: [[0, N.D5, 2.2], [4, N.Cs5, 1.2], [6, N.B4, 1.2]] },
  { bass: N.G2, pad: [N.G2, N.D3, N.B3], arp: [N.G3, N.D4, N.B4, N.A4, N.G4, N.D4, N.B4, N.Fs4], mel: [[0, N.A4, 2.8], [6, N.B4, 1.0]] },

  // Section B — Romantic Verse ("Under quiet winter lights...")
  { bass: N.D3, pad: [N.D3, N.Fs3, N.A3, N.Cs4], arp: [N.D4, N.A4, N.Fs4, N.D5, N.A4, N.Fs4, N.E4, N.A4], mel: [[0, N.Fs5, 1.6], [3, N.Fs5, 0.9], [4, N.E5, 1.2], [6, N.D5, 1.2]] },
  { bass: N.A2, pad: [N.A2, N.E3, N.A3, N.Cs4], arp: [N.A3, N.E4, N.Cs5, N.E4, N.A4, N.Cs5, N.E5, N.A4], mel: [[0, N.E5, 1.8], [4, N.Cs5, 1.2], [6, N.A4, 1.4]] },
  { bass: N.B2, pad: [N.B2, N.Fs3, N.B3, N.D4], arp: [N.B3, N.Fs4, N.D5, N.Fs4, N.B4, N.D5, N.A4, N.Fs4], mel: [[0, N.D5, 1.8], [3, N.E5, 1.0], [4, N.Fs5, 1.6], [7, N.E5, 0.9]] },
  { bass: N.G2, pad: [N.G2, N.D3, N.G3, N.B3], arp: [N.G3, N.D4, N.B4, N.D4, N.G4, N.B4, N.D5, N.A4], mel: [[0, N.D5, 2.2], [4, N.B4, 1.6], [6, N.A4, 1.4]] },

  // Section C — Emotional Chorus ("Merry Christmas, I miss you...")
  { bass: N.D3, pad: [N.D3, N.A3, N.D4, N.Fs4], arp: [N.D4, N.A4, N.D5, N.Fs5, N.A4, N.D5, N.Fs5, N.A5], mel: [[0, N.A5, 1.8, true], [3, N.G5, 1.0], [4, N.Fs5, 1.6, true], [6, N.E5, 1.2]] },
  { bass: N.A2, pad: [N.A2, N.E3, N.Cs4, N.E4], arp: [N.A3, N.E4, N.A4, N.Cs5, N.E5, N.Cs5, N.A4, N.E4], mel: [[0, N.E5, 2.0, true], [4, N.Fs5, 1.2], [6, N.E5, 1.2]] },
  { bass: N.B2, pad: [N.B2, N.Fs3, N.D4, N.A4], arp: [N.B3, N.Fs4, N.B4, N.D5, N.Fs5, N.D5, N.B4, N.Fs4], mel: [[0, N.Fs5, 1.8, true], [3, N.E5, 1.0], [4, N.D5, 1.8, true], [7, N.B4, 1.0]] },
  { bass: N.G2, pad: [N.G2, N.D3, N.B3, N.Fs4], arp: [N.G3, N.D4, N.G4, N.B4, N.D5, N.B4, N.A4, N.Fs4], mel: [[0, N.B4, 1.4], [2, N.D5, 1.4, true], [4, N.E5, 1.6], [6, N.D5, 1.8, true]] },

  // Section D — Tender Outro / Resolution (4 bars)
  { bass: N.D3, pad: [N.D3, N.A3, N.Fs4], arp: [N.D4, N.A4, N.Fs4, N.D5, N.A4, N.Fs4, N.D4, N.A4], mel: [[0, N.Fs5, 2.4, true], [5, N.E5, 1.4]] },
  { bass: N.A2, pad: [N.A2, N.E3, N.Cs4], arp: [N.A3, N.E4, N.Cs5, N.A4, N.E4, N.Cs4, N.E4, N.A4], mel: [[0, N.Cs5, 2.4], [5, N.D5, 1.4]] },
  { bass: N.G2, pad: [N.G2, N.D3, N.B3], arp: [N.G3, N.D4, N.B4, N.D5, N.B4, N.G4, N.D4, N.B3], mel: [[0, N.B4, 2.0], [4, N.A4, 2.2]] },
  { bass: N.D3, pad: [N.D3, N.A3, N.D4, N.Fs4], arp: [N.D4, N.A4, N.D5, N.Fs5, N.A5, N.Fs5, N.D5, N.A4], mel: [[0, N.D5, 3.6, true]] },
];

export class FloralAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverbIn = null;
    this.enabled = false;
    this.stepTimer = null;
    this.barIdx = 0;
    this.stepIdx = 0;
    this.customAudio = null;
    this.usingCustomMp3 = false;
    this.checkedDefaultMp3 = false;
    this.bpm = 86; // Romantic slow winter feel (~0.349s per eighth note)
  }

  _initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    // Warm Stereo Winter-Hall Reverb (dual filtered feedback delay network)
    this.reverbIn = this.ctx.createGain();
    this.reverbIn.gain.value = 0.42;

    const delayL = this.ctx.createDelay(1.0);
    const delayR = this.ctx.createDelay(1.0);
    delayL.delayTime.value = 0.28;
    delayR.delayTime.value = 0.41;

    const fbL = this.ctx.createGain();
    const fbR = this.ctx.createGain();
    fbL.gain.value = 0.38;
    fbR.gain.value = 0.36;

    const dampL = this.ctx.createBiquadFilter();
    const dampR = this.ctx.createBiquadFilter();
    dampL.type = 'lowpass';
    dampR.type = 'lowpass';
    dampL.frequency.value = 1750;
    dampR.frequency.value = 1550;

    this.reverbIn.connect(delayL);
    this.reverbIn.connect(delayR);

    delayL.connect(dampL);
    dampL.connect(fbL);
    fbL.connect(delayR);
    dampL.connect(this.master);

    delayR.connect(dampR);
    dampR.connect(fbR);
    fbR.connect(delayL);
    dampR.connect(this.master);
  }

  async _tryDefaultMp3() {
    if (this.checkedDefaultMp3) return this.usingCustomMp3;
    this.checkedDefaultMp3 = true;
    try {
      const res = await fetch('./audio/merry-christmas-i-miss-you.mp3', { method: 'HEAD' });
      if (res.ok) {
        this._attachMp3Url('./audio/merry-christmas-i-miss-you.mp3');
        return true;
      }
    } catch {
      // No local MP3 placed — gracefully use built-in romantic D-Major arrangement!
    }
    return false;
  }

  _attachMp3Url(url) {
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    const el = new Audio(url);
    el.loop = true;
    el.volume = 0.72;
    this.customAudio = el;
    this.usingCustomMp3 = true;
  }

  loadUserMp3File(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    this._stopSequencer();
    this._attachMp3Url(url);
    this.enabled = true;
    this.customAudio.play().catch(() => {});
  }

  async start() {
    if (this.enabled) return true;
    this.enabled = true;
    this._initContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        this.enabled = false;
        return false;
      }
    }

    // If user already loaded a custom MP3 or explicitly enabled ./audio/merry-christmas-i-miss-you.mp3 via ?mp3=1
    const wantUrlMp3 = new URLSearchParams(window.location.search).get('mp3') === '1';
    if (wantUrlMp3 && !this.usingCustomMp3) {
      await this._tryDefaultMp3();
    }
    if (this.usingCustomMp3 && this.customAudio) {
      try {
        await this.customAudio.play();
        return true;
      } catch {
        // Fallback to Web Audio if MP3 blocked
      }
    }

    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
      this.master.gain.linearRampToValueAtTime(0.32, now + 1.4);
    }

    this._startSequencer();
    return true;
  }

  stop() {
    this.enabled = false;
    this._stopSequencer();
    if (this.customAudio) {
      this.customAudio.pause();
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.5);
    }
  }

  async toggle() {
    if (this.enabled) {
      this.stop();
      return false;
    }
    return await this.start();
  }

  resetSong() {
    this.barIdx = 0;
    this.stepIdx = 0;
    if (this.usingCustomMp3 && this.customAudio) {
      this.customAudio.currentTime = 0;
    }
  }

  _startSequencer() {
    this._stopSequencer();
    const eighthMs = (60 / this.bpm / 2) * 1000;

    const tickStep = () => {
      if (!this.enabled || !this.ctx || this.usingCustomMp3) return;
      const bar = SONG_BARS[this.barIdx % SONG_BARS.length];
      const step = this.stepIdx;

      // Downbeat: Warm Felt Piano Bass + Lush Winter Strings Pad
      if (step === 0) {
        this._playFeltPiano(bar.bass, 0.24, 3.2);
        bar.pad.forEach((f, idx) => {
          this._playWinterPad(f, 0.042 / (1 + idx * 0.15), 3.4);
        });
      }

      // Flowing Romantic Arpeggio
      const arpNote = bar.arp[step % bar.arp.length];
      if (arpNote) {
        const vel = step === 0 ? 0.12 : step % 2 === 0 ? 0.095 : 0.068;
        this._playFeltPiano(arpNote, vel, 1.85);
      }

      // Expressive Top Melody + Twinkling Celesta on emotional peaks
      for (let i = 0; i < bar.mel.length; i++) {
        const [mStep, mFreq, mDur, sparkle] = bar.mel[i];
        if (mStep === step) {
          this._playFeltPiano(mFreq, sparkle ? 0.16 : 0.13, mDur);
          if (sparkle) {
            this._playCelesta(mFreq * 2.0, 0.045, mDur * 0.9);
          }
        }
      }

      this.stepIdx++;
      if (this.stepIdx >= 8) {
        this.stepIdx = 0;
        this.barIdx = (this.barIdx + 1) % SONG_BARS.length;
      }

      this.stepTimer = setTimeout(tickStep, eighthMs);
    };

    tickStep();
  }

  _stopSequencer() {
    if (this.stepTimer) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
  }

  // Interactive In-Key D-Major Flower Chimes
  playBloomChime(normX = 0.5) {
    if (!this.enabled) return;
    this._initContext();
    if (!this.ctx) return;
    const idx = Math.floor(Math.max(0, Math.min(0.99, normX)) * (D_MAJOR_CHIMES.length - 3));
    this._playCelesta(D_MAJOR_CHIMES[idx + 2], 0.09, 1.6);
    setTimeout(() => {
      if (this.enabled) this._playCelesta(D_MAJOR_CHIMES[idx + 4] || N.D6, 0.065, 1.5);
    }, 95);
  }

  playButterflyFlutter() {
    if (!this.enabled) return;
    this._initContext();
    if (!this.ctx) return;
    [N.Fs5, N.A5, N.B5, N.D6].forEach((f, i) => {
      setTimeout(() => {
        if (this.enabled) this._playCelesta(f, 0.05, 1.1);
      }, i * 65);
    });
  }

  playDisperse(dispersing) {
    if (!this.enabled) return;
    this._initContext();
    if (!this.ctx) return;
    const notes = dispersing
      ? [N.D6, N.A5, N.Fs5, N.D5]
      : [N.D5, N.Fs5, N.A5, N.D6];
    notes.forEach((f, i) => {
      setTimeout(() => {
        if (this.enabled) this._playCelesta(f, 0.065, 1.3);
      }, i * 75);
    });
  }

  // =========================================================================
  // SYNTHESIS VOICES
  // =========================================================================
  _playFeltPiano(freq, peakGain, duration) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, now);
    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.14;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2400, freq * 3.8), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.45), now + duration * 0.75);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(g);

    g.connect(this.master);
    if (this.reverbIn) g.connect(this.reverbIn);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.08);
    osc2.stop(now + duration + 0.08);
  }

  _playWinterPad(freq, peakGain, duration) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq * 0.997, now);
    oscB.frequency.setValueAtTime(freq * 1.003, now);

    filter.type = 'lowpass';
    filter.frequency.value = 540;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(g);
    g.connect(this.master);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.1);
    oscB.stop(now + duration + 0.1);
  }

  _playCelesta(freq, peakGain, duration) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.master);
    if (this.reverbIn) g.connect(this.reverbIn);

    osc.start(now);
    osc.stop(now + duration + 0.06);
  }
}
