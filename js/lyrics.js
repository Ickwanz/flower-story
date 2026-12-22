/**
 * Romantic Left-Side Word-by-Word Kinetic Poetry / Lyrics Engine
 * Reveals each word softly with blur-to-sharp glow, synced to the slow cinematic intro & winter melody.
 */

const DEFAULT_STANZAS = [
  {
    words: ['In', 'the', 'quiet', 'winter', 'light...'],
    highlight: [3, 4],
    duration: 4.8,
  },
  {
    words: ['every', 'spark', 'slowly', 'blooms', 'for', 'you.'],
    highlight: [3, 5],
    duration: 5.0,
  },
  {
    words: ['What', 'if', 'tonight', 'feels', 'a', 'little', 'colder,'],
    highlight: [2, 6],
    duration: 5.0,
  },
  {
    words: ['and', 'all', 'I', 'keep', 'wishing', 'for', 'is', 'your', 'smile...'],
    highlight: [4, 8],
    duration: 5.4,
  },
  {
    words: ['Merry', 'Christmas,', 'I', 'miss', 'you.'],
    highlight: [0, 1, 2, 3, 4],
    featured: true,
    duration: 6.2,
  },
  {
    words: ['Even', 'across', 'the', 'distance', 'and', 'snow,'],
    highlight: [3, 5],
    duration: 5.0,
  },
  {
    words: ['these', 'petals', 'still', 'remember', 'your', 'warmth.'],
    highlight: [1, 5],
    duration: 5.2,
  },
  {
    words: ['If', 'you', 'ever', 'feel', 'lonely', 'tonight,'],
    highlight: [4, 5],
    duration: 5.0,
  },
  {
    words: ['just', 'know', 'I', 'am', 'thinking', 'of', 'you', 'too.'],
    highlight: [4, 6, 7],
    duration: 5.4,
  },
  {
    words: ['Merry', 'Christmas,', 'I', 'miss', 'you', 'always.'],
    highlight: [0, 1, 3, 4, 5],
    featured: true,
    duration: 6.4,
  },
];

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class RomanticLyrics {
  constructor(prevEl, activeEl, progressEl) {
    this.prevEl = prevEl;
    this.activeEl = activeEl;
    this.progressEl = progressEl;
    this.stanzas = [...DEFAULT_STANZAS];
    this.index = 0;
    this.elapsed = 0;
    this.started = false;
    this.customMessage = '';
    this._renderCurrent();
  }

  setCustomMessage(msg) {
    this.customMessage = (msg || '').trim();
    this.stanzas = [...DEFAULT_STANZAS];
    if (this.customMessage) {
      const words = this.customMessage.split(/\s+/).filter(Boolean);
      if (words.length > 0) {
        // Insert personalized message right after the first "Merry Christmas, I miss you."
        this.stanzas.splice(5, 0, {
          words,
          highlight: words.map((_, i) => i),
          featured: true,
          duration: Math.max(5.5, Math.min(8.5, words.length * 0.55 + 2.5)),
        });
      }
    }
    this.reset();
  }

  reset() {
    this.index = 0;
    this.elapsed = 0;
    this._renderCurrent();
  }

  update(dt) {
    if (!this.activeEl) return;
    const current = this.stanzas[this.index % this.stanzas.length];
    this.elapsed += dt;

    if (this.progressEl) {
      const pct = Math.min(100, (this.elapsed / current.duration) * 100);
      this.progressEl.style.width = `${pct.toFixed(1)}%`;
    }

    if (this.elapsed >= current.duration) {
      this.elapsed = 0;
      const prevText = current.words.join(' ');
      if (this.prevEl) {
        this.prevEl.textContent = prevText;
        this.prevEl.classList.remove('show');
        // Force reflow so transition plays smoothly
        void this.prevEl.offsetWidth;
        this.prevEl.classList.add('show');
      }
      this.index = (this.index + 1) % this.stanzas.length;
      this._renderCurrent();
    }
  }

  _renderCurrent() {
    if (!this.activeEl) return;
    const stanza = this.stanzas[this.index % this.stanzas.length];
    const hlSet = new Set(stanza.highlight || []);
    const wordDelay = stanza.featured ? 0.36 : 0.28; // Slow, tender word-by-word pacing

    this.activeEl.classList.toggle('featured', Boolean(stanza.featured));
    this.activeEl.innerHTML = stanza.words
      .map((word, idx) => {
        const cls = hlSet.has(idx) ? 'lyric-word glow' : 'lyric-word';
        const delay = (idx * wordDelay + 0.15).toFixed(2);
        return `<span class="${cls}" style="animation-delay:${delay}s">${escapeHtml(word)}</span>`;
      })
      .join(' ');
  }
}
