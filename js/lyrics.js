/**
 * Synced Word-by-Word Left-Side Lyrics for "Merry Christmas, I Miss You"
 * Synchronized directly to audio.getCurrentTime() of merry-christmas-i-miss-you.mp3!
 */

const TIMED_LINES = [
  { t: 0.0,  end: 9.0,  text: '♪ Intro — Merry Christmas, I Miss You', highlight: [2, 3, 4, 5, 6], subtle: true },
  { t: 9.0,  end: 18.5, text: 'In the quiet winter glow, our story begins...', highlight: [3, 4, 6, 7], subtle: true },

  // Verse 1
  { t: 18.5, end: 27.5, text: 'You walked in the party, your coat was untied', highlight: [4, 7, 8] },
  { t: 27.5, end: 36.5, text: "Slammin' the door 'cause it's colder outside", highlight: [5, 6] },
  { t: 36.5, end: 45.5, text: "And I won't forget that moment like the blink of an eye", highlight: [3, 5, 8, 11] },
  { t: 45.5, end: 52.8, text: "You're off to the beach now 'til the weather gets nice", highlight: [4, 9, 10] },

  // Chorus 1
  { t: 52.8, end: 57.2, text: 'But what if I call', highlight: [1, 4] },
  { t: 57.2, end: 62.0, text: 'And you pick up the phone?', highlight: [2, 5] },
  { t: 62.0, end: 71.0, text: 'And I use this holiday to make my way to your ghost', highlight: [4, 8, 11] },
  { t: 71.0, end: 75.8, text: "Oh, what if you're lonely", highlight: [4] },
  { t: 75.8, end: 80.6, text: 'And you know I am too?', highlight: [3, 5] },
  { t: 80.6, end: 89.5, text: 'And I get the chance to say, "Merry Christmas, I miss you"', highlight: [7, 8, 9, 10, 11], featured: true },
  { t: 89.5, end: 95.8, text: 'I miss you...', highlight: [0, 1, 2], featured: true },

  // Verse 2
  { t: 95.8, end: 105.0, text: "So I'll hang the lights up, you'll see them from space", highlight: [4, 10] },
  { t: 105.0, end: 114.0, text: 'And all that I want on my list is that look on your face', highlight: [4, 10, 13] },
  { t: 114.0, end: 123.5, text: 'When I said November’s early to be playin’ these songs', highlight: [3, 9] },
  { t: 123.5, end: 130.8, text: 'Now when I look back, I can see I was wrong', highlight: [7, 10] },

  // Chorus 2
  { t: 130.8, end: 135.2, text: 'So what if I call', highlight: [1, 4] },
  { t: 135.2, end: 140.0, text: 'And you pick up the phone?', highlight: [2, 5] },
  { t: 140.0, end: 149.0, text: 'And I use this holiday to make my way to your ghost', highlight: [4, 8, 11] },
  { t: 149.0, end: 153.8, text: "Oh, what if you're lonely", highlight: [4] },
  { t: 153.8, end: 158.6, text: 'And you know I am too?', highlight: [3, 5] },
  { t: 158.6, end: 167.5, text: 'And I get the chance to say, "Merry Christmas, I miss you"', highlight: [7, 8, 9, 10, 11], featured: true },
  { t: 167.5, end: 171.8, text: 'I miss you...', highlight: [0, 1, 2], featured: true },

  // Bridge
  { t: 171.8, end: 176.5, text: "You know it's true", highlight: [1, 3] },
  { t: 176.5, end: 181.2, text: 'Yeah, I miss you', highlight: [1, 2, 3], featured: true },
  { t: 181.2, end: 185.8, text: "You know it's true...", highlight: [1, 3] },

  // Final Chorus
  { t: 185.8, end: 190.2, text: 'So what if I call', highlight: [1, 4] },
  { t: 190.2, end: 195.0, text: 'And you pick up the phone?', highlight: [2, 5] },
  { t: 195.0, end: 204.0, text: 'And I use this holiday to make my way to your ghost', highlight: [4, 8, 11] },
  { t: 204.0, end: 208.8, text: "Oh, what if you're lonely", highlight: [4] },
  { t: 208.8, end: 213.6, text: 'And you know I am too?', highlight: [3, 5] },
  { t: 213.6, end: 222.5, text: 'And I get the chance to say, "Merry Christmas, I miss you"', highlight: [7, 8, 9, 10, 11], featured: true },
  { t: 222.5, end: 230.0, text: 'I miss you...', highlight: [0, 1, 2], featured: true },
  { t: 230.0, end: 248.0, text: 'Merry Christmas — still holding your hand ♡', highlight: [0, 1, 4, 5, 6], featured: true },
];

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class RomanticLyrics {
  constructor(prevEl, activeEl, progressEl) {
    this.prevEl = prevEl;
    this.activeEl = activeEl;
    this.progressEl = progressEl;
    this.currentIdx = -1;
    this.customMessage = '';
    this.fallbackTime = 0;
  }

  setCustomMessage(msg) {
    this.customMessage = (msg || '').trim();
  }

  reset() {
    this.currentIdx = -1;
    this.fallbackTime = 0;
    if (this.prevEl) {
      this.prevEl.textContent = '';
      this.prevEl.classList.remove('show');
    }
    if (this.activeEl) {
      this.activeEl.innerHTML = '';
    }
  }

  update(dt, songTime, isPlaying) {
    if (!this.activeEl) return;

    const t = isPlaying ? songTime : (this.fallbackTime += dt);

    // Find active timed line
    let idx = 0;
    for (let i = TIMED_LINES.length - 1; i >= 0; i--) {
      if (t >= TIMED_LINES[i].t) {
        idx = i;
        break;
      }
    }

    const line = TIMED_LINES[idx];
    const span = Math.max(1.0, line.end - line.t);
    const pct = Math.max(0, Math.min(100, ((t - line.t) / span) * 100));
    if (this.progressEl) {
      this.progressEl.style.width = `${pct.toFixed(1)}%`;
    }

    if (idx !== this.currentIdx) {
      const prevLine = this.currentIdx >= 0 ? TIMED_LINES[this.currentIdx] : null;
      this.currentIdx = idx;

      if (this.prevEl && prevLine) {
        this.prevEl.textContent = prevLine.text;
        this.prevEl.classList.remove('show');
        void this.prevEl.offsetWidth;
        this.prevEl.classList.add('show');
      }

      this._renderLine(line, span);
    }
  }

  _renderLine(line, span) {
    const words = line.text.split(/\s+/);
    const hlSet = new Set(line.highlight || []);
    // Pace words gently across the vocal phrase
    const wordDelay = Math.min(0.32, Math.max(0.14, (span * 0.48) / Math.max(1, words.length)));

    this.activeEl.classList.toggle('featured', Boolean(line.featured));
    this.activeEl.classList.toggle('subtle', Boolean(line.subtle));
    this.activeEl.innerHTML = words
      .map((word, idx) => {
        const cls = hlSet.has(idx) ? 'lyric-word glow' : 'lyric-word';
        const delay = (idx * wordDelay + 0.05).toFixed(2);
        return `<span class="${cls}" style="animation-delay:${delay}s">${escapeHtml(word)}</span>`;
      })
      .join(' ');
  }
}
