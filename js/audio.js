/**
 * Real MP3 Audio Player ("Merry Christmas, I Miss You") + Interactive D-Major Chimes
 * Primary track: ./audio/merry-christmas-i-miss-you.mp3 (works locally in XAMPP & deployed on Vercel).
 */

const D_MAJOR_CHIMES = [
  293.66, 329.63, 369.99, 440.0, 493.88,
  587.33, 659.25, 739.99, 880.0, 987.77, 1174.66,
];

export class FloralAudio {
  constructor() {
    this.el = new Audio('./audio/merry-christmas-i-miss-you.mp3');
    this.el.loop = true;
    this.el.preload = 'auto';
    this.el.volume = 0.0;

    this.enabled = false;
    this.fadeInterval = null;
    this.ctx = null;
    this.master = null;
    this.usingCustomMp3 = true;
  }

  _initChimeCtx() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.22;
    this.master.connect(this.ctx.destination);
  }

  async start(fromBeginning = false) {
    if (fromBeginning) {
      this.el.currentTime = 0;
    }
    this._initChimeCtx();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    try {
      this.el.volume = 0.02;
      await this.el.play();
      this.enabled = true;
      this._fadeVolume(0.84, 1100);
      return true;
    } catch {
      this.enabled = false;
      return false;
    }
  }

  stop() {
    this.enabled = false;
    this._fadeVolume(0.0, 350, () => {
      if (!this.enabled) this.el.pause();
    });
  }

  async toggle() {
    if (this.enabled && !this.el.paused) {
      this.stop();
      return false;
    }
    return await this.start(false);
  }

  resetSong() {
    this.el.currentTime = 0;
    if (this.enabled && this.el.paused) {
      this.el.play().catch(() => {});
    }
  }

  loadUserMp3File(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    this.el.src = url;
    this.el.currentTime = 0;
    this.start(true);
  }

  getCurrentTime() {
    return this.el.currentTime || 0;
  }

  isPlaying() {
    return this.enabled && !this.el.paused;
  }

  _fadeVolume(target, ms, onDone) {
    if (this.fadeInterval) clearInterval(this.fadeInterval);
    const startVol = this.el.volume;
    const steps = 20;
    const stepMs = Math.max(16, ms / steps);
    let i = 0;
    this.fadeInterval = setInterval(() => {
      i++;
      const t = Math.min(1, i / steps);
      this.el.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
      if (t >= 1) {
        clearInterval(this.fadeInterval);
        this.fadeInterval = null;
        if (onDone) onDone();
      }
    }, stepMs);
  }

  // Subtle interactive D-Major chimes when tapping flowers or summoning butterflies
  playBloomChime(normX = 0.5) {
    if (!this.enabled) return;
    this._initChimeCtx();
    if (!this.ctx || !this.master) return;
    const idx = Math.floor(Math.max(0, Math.min(0.99, normX)) * (D_MAJOR_CHIMES.length - 3));
    this._playBell(D_MAJOR_CHIMES[idx + 2], 0.08, 1.3);
    setTimeout(() => {
      if (this.enabled) this._playBell(D_MAJOR_CHIMES[idx + 4] || 1174.66, 0.055, 1.2);
    }, 90);
  }

  playButterflyFlutter() {
    if (!this.enabled) return;
    this._initChimeCtx();
    if (!this.ctx || !this.master) return;
    [739.99, 880.0, 987.77, 1174.66].forEach((f, i) => {
      setTimeout(() => {
        if (this.enabled) this._playBell(f, 0.045, 0.9);
      }, i * 60);
    });
  }

  playDisperse(dispersing) {
    if (!this.enabled) return;
    this._initChimeCtx();
    if (!this.ctx || !this.master) return;
    const notes = dispersing
      ? [1174.66, 880.0, 739.99, 587.33]
      : [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((f, i) => {
      setTimeout(() => {
        if (this.enabled) this._playBell(f, 0.05, 1.0);
      }, i * 65);
    });
  }

  _playBell(freq, peakGain, duration) {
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
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }
}
