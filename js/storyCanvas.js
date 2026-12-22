/**
 * Interactive 5-Chapter Romantic ASCII Story Renderer + Finale Holding-Hands Overlay
 * Matches the exact luminous obsidian-and-ASCII aesthetic of the 3D WebGL Flower Bouquet.
 *
 * Chapters:
 *   0 — Di Tengah Keramaian (Boy & Girl lock eyes amidst a bustling ASCII crowd)
 *   1 — Hari-Hari yang Selalu Sama (Weekly calendar constellation: always crossing paths on certain days)
 *   2 — Satu Pesan Lewat Chat (Confession via chat -> accepted -> heart sparkle burst)
 *   3 — Plot Twist: Pertama Kali Pacaran (Blushing mixed feelings -> calm glowing "proses" orbit)
 *   4 — Masih Bersama Sekarang (Boy & Girl holding hands -> stardust & blue butterfly rise into bouquet)
 *   5 — Finale (WebGL 3D Interactive ASCII Flower Bouquet blooms + subtle holding-hands silhouette)
 */

export const STORY_CHAPTERS = [
  {
    id: 0,
    tag: 'BAB 01 • DI TENGAH KERAMAIAN',
    title: 'Pertemuan di Antara Ramainya Dunia',
    caption:
      'Awalnya cuma satu tatapan di tengah ramainya orang. Entah kenapa, di antara begitu banyak langkah yang lewat, mata kita selalu menemukan satu sama lain.',
    startTime: 0.0,
    endTime: 16.0,
  },
  {
    id: 1,
    tag: 'BAB 02 • HARI YANG SELALU SAMA',
    title: 'Selalu Bertemu di Hari Tertentu',
    caption:
      'Lucunya, di hari-hari tertentu dalam seminggu kita pasti selalu ketemu lagi. Dari sekadar kebetulan, pelan-pelan jadi momen yang diam-diam selalu ditunggu.',
    startTime: 16.0,
    endTime: 32.0,
  },
  {
    id: 2,
    tag: 'BAB 03 • LEWAT SATU CHAT',
    title: 'Nembak Lewat Chat — Dan Kamu Terima',
    caption:
      'Akhirnya berani juga nembak kamu lewat chatan dengan perasaan deg-degan… dan nggak disangka, ternyata kamu terima.',
    startTime: 32.0,
    endTime: 51.0,
  },
  {
    id: 3,
    tag: 'BAB 04 • PLOT TWIST',
    title: 'Sama-Sama Baru Pertama Kali Pacaran',
    caption:
      'Plot twist-nya, kita berdua baru pertama kali pacaran. Perasaan campur aduk—senang, canggung, bingung cara pacaran. Tapi kita sepakat: jalanin aja dulu, semua ada prosesnya.',
    startTime: 51.0,
    endTime: 68.0,
  },
  {
    id: 4,
    tag: 'BAB 05 • MASIH BERSAMA SEKARANG',
    title: 'Tangan yang Masih Saling Menggenggam',
    caption:
      'Pelan-pelan kita belajar bareng. Dari canggung jadi nyaman—dan sampai sekarang kita masih bersama, berpegangan tangan, merayakan proses ini.',
    startTime: 68.0,
    endTime: 81.0,
  },
  {
    id: 5,
    tag: 'FINALE • UNTUKMU',
    title: 'Merry Christmas, I Miss You',
    caption:
      'Dan bunga ini mekar khusus untukmu—putar 360°, zoom dekat, dan sentuh kelopaknya ✨',
    startTime: 81.0,
    endTime: 9999.0,
  },
];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function easeOutCubic(t) {
  const k = clamp(t, 0, 1);
  return 1 - Math.pow(1 - k, 3);
}

function easeInOutQuad(t) {
  const k = clamp(t, 0, 1);
  return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
}

// ASCII character lookup by brightness
const ASCII_RAMP = ' .,:;+*#%@';
function asciiChar(v) {
  const i = Math.floor(clamp(v, 0, 0.999) * ASCII_RAMP.length);
  return ASCII_RAMP[i];
}

export class StoryCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    // Pre-seed deterministic ambient crowd, stars, and snow
    this.crowd = [];
    for (let i = 0; i < 20; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      this.crowd.push({
        x: Math.random(),
        yOff: (Math.random() - 0.5) * 44,
        speed: (0.045 + Math.random() * 0.055) * dir,
        scale: 0.58 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
        isFemale: i % 3 === 0,
        alpha: 0.16 + Math.random() * 0.18,
      });
    }

    this.snow = [];
    for (let i = 0; i < 65; i++) {
      this.snow.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.025 + Math.random() * 0.045,
        sway: Math.random() * Math.PI * 2,
        ch: i % 3 === 0 ? '*' : i % 2 === 0 ? '·' : '.',
        alpha: 0.25 + Math.random() * 0.45,
      });
    }

    this.sparks = [];
    for (let i = 0; i < 42; i++) {
      this.sparks.push({
        angle: (i / 42) * Math.PI * 2,
        r: 0.2 + Math.random() * 1.0,
        speed: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        ch: i % 4 === 0 ? '♡' : i % 3 === 0 ? '✦' : i % 2 === 0 ? '+' : '*',
      });
    }

    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Computes stage center shifted nicely right-of-center on desktop so left lyrics stay 100% clear!
   */
  _stageBounds() {
    const isWide = this.width >= 860;
    const cx = isWide ? this.width * 0.63 : this.width * 0.50;
    const cy = isWide ? this.height * 0.47 : this.height * 0.52;
    const stageW = isWide ? Math.min(580, this.width * 0.54) : Math.min(420, this.width * 0.88);
    const stageH = Math.min(400, this.height * 0.56);
    return { cx, cy, stageW, stageH, isWide };
  }

  render(chapterIdx, sceneTime, globalTime, chapterFade) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Chapter 5 (Finale): Draw ONLY a subtle, poetic miniature holding-hands silhouette at bottom-right
    // so the 3D WebGL ASCII Flower Bouquet owns 100% of the stage!
    if (chapterIdx === 5) {
      this._renderFinaleCoupleBadge(ctx, globalTime, chapterFade);
      return;
    }

    const { cx, cy, stageW, stageH } = this._stageBounds();

    ctx.save();
    ctx.globalAlpha = clamp(chapterFade, 0, 1);

    // Soft obsidian radial backing behind story stage
    const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, stageW * 0.78);
    bgGrad.addColorStop(0, 'rgba(18, 12, 26, 0.55)');
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Ambient winter snowflakes across the whole canvas
    this._drawSnow(ctx, globalTime);

    // Dispatch chapter art
    if (chapterIdx === 0) {
      this._drawChapter1Crowd(ctx, cx, cy, stageW, stageH, sceneTime, globalTime);
    } else if (chapterIdx === 1) {
      this._drawChapter2WeeklyDays(ctx, cx, cy, stageW, stageH, sceneTime, globalTime);
    } else if (chapterIdx === 2) {
      this._drawChapter3ChatConfession(ctx, cx, cy, stageW, stageH, sceneTime, globalTime);
    } else if (chapterIdx === 3) {
      this._drawChapter4PlotTwist(ctx, cx, cy, stageW, stageH, sceneTime, globalTime);
    } else if (chapterIdx === 4) {
      this._drawChapter5HoldingHands(ctx, cx, cy, stageW, stageH, sceneTime, globalTime);
    }

    ctx.restore();
  }

  // =========================================================================
  // AMBIENT FALLING ASCII SNOW
  // =========================================================================
  _drawSnow(ctx, t) {
    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < this.snow.length; i++) {
      const s = this.snow[i];
      const y = ((s.y + t * s.speed) % 1.0) * this.height;
      const x = s.x * this.width + Math.sin(t * 0.9 + s.sway) * 18;
      ctx.fillStyle = `rgba(218, 232, 255, ${s.alpha * (0.65 + 0.35 * Math.sin(t * 2 + s.sway))})`;
      ctx.fillText(s.ch, x, y);
    }
    ctx.restore();
  }

  // =========================================================================
  // STYLED LUMINOUS ASCII HUMAN FIGURE (BOY / GIRL / PASSERBY)
  // =========================================================================
  _drawAsciiFigure(ctx, x, baseY, height, opts) {
    const {
      colorCore = '#7ee8ff',
      colorEdge = '#2c7ef8',
      isFemale = false,
      alpha = 1.0,
      armLeftAngle = 0.22,
      armRightAngle = -0.22,
      walkPhase = 0,
      glow = true,
      blush = false,
      holdingPhone = false,
    } = opts;

    const cell = Math.max(5.5, height / 24);
    const cols = 15;
    const rows = 24;
    const stride = Math.sin(walkPhase) * 0.85;

    ctx.save();
    ctx.globalAlpha *= alpha;

    // Soft romantic radial aura behind hero characters
    if (glow) {
      const aura = ctx.createRadialGradient(x, baseY - height * 0.56, 4, x, baseY - height * 0.56, height * 0.72);
      aura.addColorStop(0, isFemale ? 'rgba(255, 132, 190, 0.22)' : 'rgba(92, 214, 255, 0.22)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, baseY - height * 0.56, height * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = `700 ${Math.round(cell * 1.15)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Rasterize anatomical silhouette onto a crisp monospace ASCII grid
    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1); // 0 = top of head, 1 = feet
      const py = baseY - (1 - v) * height;

      for (let c = 0; c < cols; c++) {
        const u = (c / (cols - 1)) * 2 - 1; // -1 .. +1
        const px = x + u * (height * 0.34);

        let inside = 0;
        let highlight = 0;

        // 1. Head + Hair
        const headCy = 0.14;
        const headRx = isFemale ? 0.24 : 0.23;
        const headRy = 0.105;
        const hd = Math.pow(u / headRx, 2) + Math.pow((v - headCy) / headRy, 2);
        if (hd <= 1.0) {
          inside = Math.max(inside, 1.0 - hd * 0.45);
          highlight = 0.3;
        }
        // Flowing female hair silhouette around shoulders
        if (isFemale && v > 0.12 && v < 0.36 && Math.abs(u) < 0.34 + (v - 0.12) * 0.35) {
          const hairEdge = 1.0 - Math.abs(u) / (0.35 + (v - 0.12) * 0.35);
          if (Math.abs(u) > 0.14 || v < 0.16) {
            inside = Math.max(inside, 0.65 * hairEdge + 0.2);
          }
        }

        // 2. Neck
        if (v >= 0.23 && v <= 0.29 && Math.abs(u) < 0.10) {
          inside = Math.max(inside, 0.72);
        }

        // 3. Torso / Winter Coat / Dress
        if (v >= 0.27 && v <= 0.68) {
          const tv = (v - 0.27) / 0.41;
          const halfW = isFemale
            ? 0.24 + tv * tv * 0.26 // Graceful flared winter coat/skirt
            : 0.30 - tv * 0.04;    // Structured winter jacket
          if (Math.abs(u) <= halfW) {
            const centerShade = 1.0 - Math.pow(Math.abs(u) / halfW, 2) * 0.55;
            inside = Math.max(inside, 0.48 + 0.48 * centerShade);
          }
        }

        // 4. Legs (animated walk stride)
        if (v > 0.66 && v <= 0.99) {
          const lv = (v - 0.66) / 0.33;
          const legLX = -0.11 - stride * 0.14 * lv;
          const legRX = 0.11 + stride * 0.14 * lv;
          const legW = isFemale ? 0.085 : 0.10;
          if (Math.abs(u - legLX) < legW || Math.abs(u - legRX) < legW) {
            inside = Math.max(inside, 0.68 - lv * 0.12);
          }
        }

        // 5. Left & Right Articulated Arms (for holding hands / holding phone!)
        const shY = 0.32;
        const shLX = isFemale ? -0.24 : -0.29;
        const shRX = isFemale ? 0.24 : 0.29;
        const armLen = 0.28;

        for (const [sx, ang] of [
          [shLX, armLeftAngle],
          [shRX, armRightAngle],
        ]) {
          const ex = sx + Math.sin(ang) * armLen * 1.45;
          const ey = shY + Math.cos(ang) * armLen;
          // Distance from (u, v) to segment (sx, shY) -> (ex, ey)
          const dx = ex - sx;
          const dy = ey - shY;
          const len2 = dx * dx + dy * dy || 0.001;
          const proj = clamp(((u - sx) * dx + (v - shY) * dy) / len2, 0, 1);
          const dist = Math.hypot(u - (sx + dx * proj), (v - (shY + dy * proj)) * 1.6);
          if (dist < 0.095) {
            inside = Math.max(inside, 0.78);
            if (proj > 0.75) highlight = 0.45;
          }
        }

        if (inside > 0.24) {
          const lum = clamp(inside + highlight * 0.25, 0.25, 0.98);
          ctx.fillStyle = lum > 0.68 ? colorCore : colorEdge;
          ctx.fillText(asciiChar(lum), px, py);
        }
      }
    }

    // Cute warm rose blush glow for Chapter 4 Plot Twist
    if (blush) {
      const bGrad = ctx.createRadialGradient(x, baseY - height * 0.84, 1, x, baseY - height * 0.84, height * 0.14);
      bGrad.addColorStop(0, 'rgba(255, 110, 165, 0.55)');
      bGrad.addColorStop(1, 'rgba(255, 110, 165, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(x, baseY - height * 0.84, height * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft phone screen glow in Chapter 3
    if (holdingPhone) {
      const side = isFemale ? -1 : 1;
      const gx = x + side * height * 0.16;
      const gy = baseY - height * 0.56;
      const pGrad = ctx.createRadialGradient(gx, gy, 1, gx, gy, 24);
      pGrad.addColorStop(0, isFemale ? 'rgba(255, 190, 225, 0.7)' : 'rgba(155, 235, 255, 0.7)');
      pGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(gx, gy, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // CHAPTER 1: PERTEMUAN DI KERAMAIAN
  // =========================================================================
  _drawChapter1Crowd(ctx, cx, cy, stageW, stageH, st, gt) {
    const floorY = cy + stageH * 0.34;
    const heroH = Math.min(182, stageH * 0.52);

    // Subtle glowing ground horizon line in ASCII dots
    ctx.save();
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(255, 220, 235, 0.14)';
    ctx.textAlign = 'center';
    const dots = '· '.repeat(Math.floor(stageW / 14));
    ctx.fillText(dots, cx, floorY + 8);
    ctx.restore();

    // Warm winter streetlights glowing in bokeh background
    for (const sx of [-0.34, 0.0, 0.34]) {
      const lx = cx + stageW * sx;
      const ly = cy - stageH * 0.32;
      const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 58);
      g.addColorStop(0, 'rgba(255, 214, 154, 0.24)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, 58, 0, Math.PI * 2);
      ctx.fill();
    }

    // Passing crowd silhouettes drifting across the walkway
    for (let i = 0; i < this.crowd.length; i++) {
      const p = this.crowd[i];
      const normX = ((p.x + gt * p.speed) % 1.2 + 1.2) % 1.2 - 0.1;
      const px = cx - stageW * 0.56 + normX * stageW * 1.12;
      const py = floorY + p.yOff * 0.35;
      this._drawAsciiFigure(ctx, px, py, heroH * p.scale, {
        colorCore: 'rgba(135, 148, 178, 0.72)',
        colorEdge: 'rgba(72, 82, 108, 0.55)',
        isFemale: p.isFemale,
        alpha: p.alpha,
        walkPhase: gt * 4.2 + p.phase,
        glow: false,
      });
    }

    // Boy (left) and Girl (right) slow down & lock eyes amidst the crowd
    const approach = easeOutCubic(clamp(st / 5.5, 0, 1));
    const sep = stageW * (0.28 - 0.09 * approach);
    const boyX = cx - sep;
    const girlX = cx + sep;
    const walkAnim = approach < 0.96 ? gt * 3.8 : 0;

    this._drawAsciiFigure(ctx, boyX, floorY, heroH, {
      colorCore: '#8eeeff',
      colorEdge: '#2b88ff',
      isFemale: false,
      walkPhase: walkAnim,
      armLeftAngle: -0.18,
      armRightAngle: 0.16,
    });

    this._drawAsciiFigure(ctx, girlX, floorY, heroH * 0.91, {
      colorCore: '#ffb0d8',
      colorEdge: '#e8488c',
      isFemale: true,
      walkPhase: walkAnim + 1.4,
      armLeftAngle: -0.16,
      armRightAngle: 0.18,
    });

    // Shimmering gaze / destiny thread connecting their eyes once they notice each other!
    if (st > 2.8) {
      const gazeT = easeOutCubic((st - 2.8) / 2.6);
      const y1 = floorY - heroH * 0.85;
      const y2 = floorY - heroH * 0.78;
      ctx.save();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const steps = 16;
      for (let i = 1; i < steps; i++) {
        const u = i / steps;
        if (u > gazeT) break;
        const gx = boyX + (girlX - boyX) * u;
        const gy = y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * 18 + Math.sin(gt * 3 + u * 8) * 3;
        const a = Math.sin(u * Math.PI) * 0.85 * gazeT;
        ctx.fillStyle = i % 2 === 0 ? `rgba(255, 198, 224, ${a})` : `rgba(140, 238, 255, ${a})`;
        ctx.fillText(i === Math.floor(steps / 2) ? '✦' : '·', gx, gy);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // CHAPTER 2: SELALU KETEMU DI HARI-HARI TERTENTU DALAM 1 MINGGU
  // =========================================================================
  _drawChapter2WeeklyDays(ctx, cx, cy, stageW, stageH, st, gt) {
    const days = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];
    const specialDays = new Set([1, 3, 5]); // Sel, Kam, Sab — recurring meeting days!
    const activeDayFloat = (st * 1.45) % 7;
    const activeDay = Math.floor(activeDayFloat);
    const weekNum = Math.min(4, Math.floor((st * 1.45) / 7) + 1);
    const isMeetingDay = specialDays.has(activeDay);

    const calY = cy - stageH * 0.34;
    const spanW = stageW * 0.84;
    const startX = cx - spanW * 0.5;

    ctx.save();
    // Week counter badge
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 178, 214, 0.78)';
    ctx.fillText(`MINGGU KE-${weekNum}  •  HARI YANG SELALU mempertemukan KITA`.toUpperCase(), cx, calY - 34);

    // Draw the 7 day nodes along a subtle constellation arc
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      const dx = startX + u * spanW;
      const dy = calY + Math.pow((u - 0.5) * 2, 2) * 14;
      const isSpecial = specialDays.has(i);
      const isNow = i === activeDay;

      // Connecting constellation dash
      if (i < 6) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(dx + 20, dy);
        ctx.lineTo(startX + ((i + 1) / 6) * spanW - 20, calY + Math.pow((((i + 1) / 6) - 0.5) * 2, 2) * 14);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Highlight halo on recurring meeting days
      if (isSpecial) {
        const pulse = isNow ? 1.0 : 0.45 + 0.15 * Math.sin(gt * 3 + i);
        const rad = isNow ? 34 : 22;
        const g = ctx.createRadialGradient(dx, dy, 2, dx, dy, rad);
        g.addColorStop(0, `rgba(255, 134, 194, ${0.42 * pulse})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(dx, dy, rad, 0, Math.PI * 2);
        ctx.fill();

        // Soft vertical starlight beam when landing on a meeting day!
        if (isNow) {
          const beam = ctx.createLinearGradient(dx, dy, dx, cy + stageH * 0.34);
          beam.addColorStop(0, 'rgba(255, 168, 214, 0.24)');
          beam.addColorStop(1, 'rgba(255, 168, 214, 0.0)');
          ctx.fillStyle = beam;
          ctx.fillRect(dx - 20, dy + 14, 40, stageH * 0.62);
        }
      }

      // Pill outline & day label
      ctx.fillStyle = isNow
        ? isSpecial
          ? '#ff9ec8'
          : '#8eeeff'
        : isSpecial
        ? 'rgba(255, 178, 214, 0.82)'
        : 'rgba(255, 255, 255, 0.32)';
      ctx.font = `${isNow || isSpecial ? '700' : '500'} ${isNow ? 13 : 11}px "JetBrains Mono", monospace`;
      ctx.fillText(days[i], dx, dy);
      if (isSpecial) {
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(isNow ? '♡' : '✦', dx, dy + 16);
      }
    }
    ctx.restore();

    // Boy & Girl step closer and closer each meeting day!
    const floorY = cy + stageH * 0.36;
    const heroH = Math.min(176, stageH * 0.50);
    const closeness = easeInOutQuad(clamp(st / 13.0, 0, 1));
    const meetBoost = isMeetingDay ? 14 * Math.sin((activeDayFloat % 1) * Math.PI) : 0;
    const sep = stageW * (0.27 - 0.14 * closeness) - meetBoost;

    this._drawAsciiFigure(ctx, cx - sep, floorY, heroH, {
      colorCore: '#8eeeff',
      colorEdge: '#2b88ff',
      isFemale: false,
      walkPhase: gt * 2.8,
      armLeftAngle: -0.18,
      armRightAngle: isMeetingDay ? 0.42 : 0.20,
    });

    this._drawAsciiFigure(ctx, cx + sep, floorY, heroH * 0.91, {
      colorCore: '#ffb0d8',
      colorEdge: '#e8488c',
      isFemale: true,
      walkPhase: gt * 2.8 + 1.6,
      armLeftAngle: isMeetingDay ? -0.42 : -0.20,
      armRightAngle: 0.18,
    });

    // Little sparkle heart pulsing between them on recurring meeting days
    if (isMeetingDay) {
      ctx.save();
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 190, 224, 0.9)';
      ctx.fillText('✦  ♡  ✦', cx, floorY - heroH * 0.62 - Math.sin(gt * 6) * 5);
      ctx.restore();
    }
  }

  // =========================================================================
  // CHAPTER 3: NEMBAK LEWAT CHAT -> DITERIMA!
  // =========================================================================
  _drawChapter3ChatConfession(ctx, cx, cy, stageW, stageH, st, gt) {
    const floorY = cy + stageH * 0.40;
    const heroH = Math.min(156, stageH * 0.44);
    const sideOffset = stageW * 0.36;

    // Boy on left holding phone, Girl on right holding phone
    this._drawAsciiFigure(ctx, cx - sideOffset, floorY, heroH, {
      colorCore: '#8eeeff',
      colorEdge: '#2b88ff',
      isFemale: false,
      armLeftAngle: -0.15,
      armRightAngle: 0.72,
      holdingPhone: true,
    });

    this._drawAsciiFigure(ctx, cx + sideOffset, floorY, heroH * 0.91, {
      colorCore: '#ffb0d8',
      colorEdge: '#e8488c',
      isFemale: true,
      armLeftAngle: -0.72,
      armRightAngle: 0.15,
      holdingPhone: true,
    });

    // Floating Glass-Terminal Chat Window in the dark sky between them
    const chatW = Math.min(340, stageW * 0.68);
    const chatH = 210;
    const chatX = cx - chatW * 0.5;
    const chatY = cy - stageH * 0.42;

    ctx.save();
    this._roundRect(ctx, chatX, chatY, chatW, chatH, 16);
    ctx.fillStyle = 'rgba(10, 11, 20, 0.84)';
    ctx.fill();
    ctx.strokeStyle = st > 11.2 ? 'rgba(255, 134, 194, 0.55)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Chat header bar
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.textAlign = 'left';
    ctx.fillText('●  direct_message // malam_itu', chatX + 14, chatY + 20);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(chatX + 12, chatY + 30);
    ctx.lineTo(chatX + chatW - 12, chatY + 30);
    ctx.stroke();

    // Timed chat bubbles
    const messages = [
      {
        at: 1.4,
        from: 'boy',
        lines: ['Aku udah lama pengen bilang ini...', 'tiap minggu ketemu kamu rasanya beda.'],
      },
      {
        at: 5.2,
        from: 'boy',
        lines: ['Boleh nggak mulai hari ini,', 'kamu jadi pacarku?'],
      },
      {
        at: 10.8,
        from: 'girl',
        lines: ['Iya, aku mau ♡', 'Sebenarnya aku juga nunggu kamu bilang itu.'],
      },
    ];

    let curY = chatY + 44;
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (st < m.at) continue;
      const pop = easeOutCubic(clamp((st - m.at) / 0.55, 0, 1));
      const isGirl = m.from === 'girl';
      const bW = chatW * 0.78;
      const bH = m.lines.length * 16 + 14;
      const bx = isGirl ? chatX + chatW - bW - 12 : chatX + 12;
      const by = curY + (1 - pop) * 8;

      ctx.save();
      ctx.globalAlpha *= pop;
      this._roundRect(ctx, bx, by, bW, bH, 11);
      ctx.fillStyle = isGirl ? 'rgba(255, 118, 178, 0.24)' : 'rgba(72, 198, 255, 0.18)';
      ctx.fill();
      ctx.strokeStyle = isGirl ? 'rgba(255, 150, 202, 0.55)' : 'rgba(110, 224, 255, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#fff5fa';
      ctx.textAlign = 'left';
      m.lines.forEach((ln, li) => {
        ctx.fillText(ln, bx + 11, by + 17 + li * 16);
      });
      ctx.restore();

      curY += bH + 9;
    }

    // Typing indicator while waiting for next bubble
    const showBoyTyping = (st > 0.2 && st < 1.4) || (st > 3.6 && st < 5.2);
    const showGirlTyping = st > 7.8 && st < 10.8;
    if (showBoyTyping || showGirlTyping) {
      const dotsCount = (Math.floor(gt * 3.5) % 3) + 1;
      const tx = showGirlTyping ? chatX + chatW - 64 : chatX + 16;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillStyle = showGirlTyping ? '#ff9ec8' : '#7ee8ff';
      ctx.textAlign = 'left';
      ctx.fillText('•'.repeat(dotsCount) + ' typing', tx, curY + 12);
    }
    ctx.restore();

    // Heart & sparkle celebration once she accepts! (st > 11.2)
    if (st > 11.2) {
      const burstT = clamp((st - 11.2) / 3.5, 0, 1);
      ctx.save();
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < 24; i++) {
        const sp = this.sparks[i];
        const dist = 35 + burstT * 155 * sp.r;
        const sx = cx + Math.cos(sp.angle + gt * 0.4) * dist;
        const sy = cy - 10 + Math.sin(sp.angle + gt * 0.4) * dist * 0.65 - burstT * 24;
        const a = Math.sin(clamp(burstT * 1.4, 0, 1) * Math.PI) * 0.85 + 0.15;
        ctx.fillStyle = i % 2 === 0 ? `rgba(255, 148, 202, ${a})` : `rgba(128, 236, 255, ${a})`;
        ctx.fillText(sp.ch, sx, sy);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // CHAPTER 4: PLOT TWIST — SAMA-SAMA PERTAMA KALI PACARAN!
  // =========================================================================
  _drawChapter4PlotTwist(ctx, cx, cy, stageW, stageH, st, gt) {
    const floorY = cy + stageH * 0.36;
    const heroH = Math.min(184, stageH * 0.52);

    // Phase 1 (0..6.5s): nervous, blushing, swirling ? ! ♡ confusion
    // Phase 2 (6.5s+): calm glowing infinity ribbon ("jalanin aja dulu, semua ada prosesnya")
    const calmT = easeInOutQuad(clamp((st - 6.0) / 3.6, 0, 1));
    const sep = stageW * (0.16 - 0.045 * calmT);

    // Subtle glowing infinity (∞) process ribbon calming around both of them!
    if (calmT > 0.05) {
      ctx.save();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const pts = 44;
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2 + gt * 0.85;
        const scaleX = stageW * 0.34;
        const scaleY = stageH * 0.18;
        const denom = 1 + Math.sin(a) * Math.sin(a);
        const ix = cx + (scaleX * Math.cos(a)) / denom;
        const iy = floorY - heroH * 0.55 + (scaleY * Math.sin(a) * Math.cos(a)) / denom;
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(255, 162, 210, ${0.65 * calmT})`
            : `rgba(136, 234, 255, ${0.65 * calmT})`;
        ctx.fillText(i % 5 === 0 ? '✦' : '·', ix, iy);
      }
      ctx.restore();
    }

    // Both characters standing side by side, blushing!
    this._drawAsciiFigure(ctx, cx - sep, floorY, heroH, {
      colorCore: '#8eeeff',
      colorEdge: '#2b88ff',
      isFemale: false,
      blush: true,
      armLeftAngle: -0.22,
      armRightAngle: 0.25 + calmT * 0.30,
    });

    this._drawAsciiFigure(ctx, cx + sep, floorY, heroH * 0.91, {
      colorCore: '#ffb0d8',
      colorEdge: '#e8488c',
      isFemale: true,
      blush: true,
      armLeftAngle: -0.25 - calmT * 0.30,
      armRightAngle: 0.22,
    });

    // Cute orbiting mixed feelings above their heads: ?, !, ♡, "canggung", "pertama kali"
    const emotions = ['?', '♡', '!', '?', '✦', '♡', '...', '!'];
    ctx.save();
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < emotions.length; i++) {
      const a = gt * (1.2 - calmT * 0.5) + (i / emotions.length) * Math.PI * 2;
      const rx = stageW * (0.24 - 0.04 * calmT);
      const ry = 26;
      const ex = cx + Math.cos(a) * rx;
      const ey = floorY - heroH * 1.06 + Math.sin(a) * ry;
      const ch = calmT > 0.65 && (emotions[i] === '?' || emotions[i] === '!') ? '♡' : emotions[i];
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 168, 212, 0.88)' : 'rgba(138, 236, 255, 0.88)';
      ctx.fillText(ch, ex, ey);
    }

    // Plot twist floating micro-label
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = calmT > 0.55 ? 'rgba(255, 224, 240, 0.88)' : 'rgba(255, 166, 212, 0.85)';
    const pillText =
      calmT > 0.55
        ? '✦  "jalanin aja dulu — semua ada prosesnya"  ✦'
        : '⚡ PLOT TWIST: sama-sama baru pertama kali pacaran';
    ctx.fillText(pillText, cx, floorY - heroH * 1.28);
    ctx.restore();
  }

  // =========================================================================
  // CHAPTER 5: MASIH BERSAMA SEKARANG — BERPEGANGAN TANGAN -> BUNGA MUNCUL!
  // =========================================================================
  _drawChapter5HoldingHands(ctx, cx, cy, stageW, stageH, st, gt) {
    const floorY = cy + stageH * 0.36;
    const heroH = Math.min(200, stageH * 0.58);

    // Step gently together until their hands touch and intertwine!
    const holdT = easeOutCubic(clamp(st / 3.4, 0, 1));
    const sep = heroH * (0.34 - 0.135 * holdT);
    const armReach = 0.25 + 0.58 * holdT;

    // Boy & Girl standing close and HOLDING HANDS!
    this._drawAsciiFigure(ctx, cx - sep, floorY, heroH, {
      colorCore: '#98f2ff',
      colorEdge: '#3292ff',
      isFemale: false,
      armLeftAngle: -0.14,
      armRightAngle: armReach, // Reaching right hand to her!
    });

    this._drawAsciiFigure(ctx, cx + sep, floorY, heroH * 0.92, {
      colorCore: '#ffb8de',
      colorEdge: '#f05296',
      isFemale: true,
      armLeftAngle: -armReach, // Reaching left hand to him!
      armRightAngle: 0.14,
    });

    // Radiant golden-pink glow RIGHT at their intertwined hands!
    if (holdT > 0.55) {
      const glowStrength = clamp((holdT - 0.55) / 0.45, 0, 1);
      const hx = cx;
      const hy = floorY - heroH * 0.44;
      const pulse = 1.0 + 0.14 * Math.sin(gt * 4.5);

      const hGrad = ctx.createRadialGradient(hx, hy, 2, hx, hy, 44 * pulse);
      hGrad.addColorStop(0, `rgba(255, 240, 215, ${0.88 * glowStrength})`);
      hGrad.addColorStop(0.45, `rgba(255, 138, 198, ${0.42 * glowStrength})`);
      hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.arc(hx, hy, 44 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rising stardust spiral lifting up from their intertwined hands to birth the 3D Bouquet!
      ctx.save();
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.sparks.length; i++) {
        const sp = this.sparks[i];
        const rise = ((st * 0.28 * sp.speed + sp.phase) % 1.0);
        const spiralR = 14 + rise * stageW * 0.26;
        const ang = sp.angle + rise * 5.2 + gt * 0.9;
        const sx = hx + Math.cos(ang) * spiralR;
        const sy = hy - rise * stageH * 0.78;
        const a = Math.sin(rise * Math.PI) * 0.85 * glowStrength;
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(116, 236, 255, ${a})`
            : i % 3 === 1
            ? `rgba(255, 152, 206, ${a})`
            : `rgba(255, 244, 212, ${a})`;
        ctx.fillText(sp.ch, sx, sy);
      }

      // Flapping electric Blue Morpho Butterfly lifting up above them!
      const bx = cx + Math.sin(gt * 1.4) * 58;
      const by = floorY - heroH * 1.12 - Math.cos(gt * 2.1) * 14;
      const wingW = 14 + Math.sin(gt * 11.0) * 6;
      ctx.fillStyle = '#40e6ff';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(`«${'✦'}»`, bx, by);
      const bGlow = ctx.createRadialGradient(bx, by, 1, bx, by, wingW * 1.8);
      bGlow.addColorStop(0, 'rgba(64, 230, 255, 0.35)');
      bGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bGlow;
      ctx.beginPath();
      ctx.arc(bx, by, wingW * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // =========================================================================
  // CHAPTER 6 FINALE: MINIATURE HOLDING-HANDS SILHOUETTE BESIDE THE 3D BOUQUET
  // =========================================================================
  _renderFinaleCoupleBadge(ctx, gt, alpha) {
    if (alpha <= 0.02) return;
    // Place gracefully at lower-left under the lyrics on desktop, or bottom-right subtle on mobile,
    // NEVER overlapping the 3D flower bouquet!
    const isWide = this.width >= 860;
    const x = isWide ? clamp(this.width * 0.14, 95, 195) : this.width - 72;
    const baseY = isWide ? this.height - 54 : this.height - 62;
    const h = isWide ? 82 : 62;
    const sep = h * 0.21;

    ctx.save();
    ctx.globalAlpha = 0.78 * alpha;

    this._drawAsciiFigure(ctx, x - sep, baseY, h, {
      colorCore: '#98f2ff',
      colorEdge: '#3292ff',
      isFemale: false,
      armLeftAngle: -0.14,
      armRightAngle: 0.78,
    });

    this._drawAsciiFigure(ctx, x + sep, baseY, h * 0.92, {
      colorCore: '#ffb8de',
      colorEdge: '#f05296',
      isFemale: true,
      armLeftAngle: -0.78,
      armRightAngle: 0.14,
    });

    // Tiny warm golden glow at their joined hands
    const hy = baseY - h * 0.44;
    const g = ctx.createRadialGradient(x, hy, 1, x, hy, 18);
    g.addColorStop(0, `rgba(255, 232, 200, ${0.7 + 0.2 * Math.sin(gt * 3.5)})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, hy, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 214, 234, 0.70)';
    ctx.fillText('still together ♡', x, baseY + 14);
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
