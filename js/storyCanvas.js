/**
 * Interactive 5-Chapter Romantic ASCII Story Renderer + Finale Holding-Hands Silhouette
 * Upgraded cinematic animations: parallax crowd spotlight, weekly shooting-star constellation,
 * flying chat-message light trails, blushing plot-twist infinity morph, and dual-butterfly holding-hands climax!
 */

export const STORY_CHAPTERS = [
  {
    id: 0,
    tag: 'BAB 01 / 05  •  DI TENGAH KERAMAIAN',
    title: 'Pertemuan di Antara Ramainya Dunia',
    caption:
      'Awalnya cuma satu tatapan di tengah ramainya orang. Entah kenapa, di antara begitu banyak langkah yang lewat, mata kita selalu menemukan satu sama lain.',
    minReadySec: 5.8,
  },
  {
    id: 1,
    tag: 'BAB 02 / 05  •  HARI YANG SELALU SAMA',
    title: 'Selalu Bertemu di Hari Tertentu',
    caption:
      'Lucunya, di hari-hari tertentu dalam seminggu kita pasti selalu ketemu lagi. Dari sekadar kebetulan, pelan-pelan jadi momen yang diam-diam selalu ditunggu.',
    minReadySec: 6.2,
  },
  {
    id: 2,
    tag: 'BAB 03 / 05  •  LEWAT SATU CHAT',
    title: 'Nembak Lewat Chat — Dan Kamu Terima',
    caption:
      'Akhirnya berani juga nembak kamu lewat chatan dengan jantung deg-degan… sempat ada jeda yang bikin takut, tapi ternyata kamu terima.',
    // Waits until she thinks -> pauses -> types -> accepts ("Iya, aku mau ♡") + celebration!
    minReadySec: 15.0,
  },
  {
    id: 3,
    tag: 'BAB 04 / 05  •  PLOT TWIST',
    title: 'Sama-Sama Baru Pertama Kali Pacaran',
    caption:
      'Plot twist-nya, kita berdua baru pertama kali pacaran. Campur aduk—senang, canggung, bingung cara pacaran. Tapi kita sepakat: jalanin aja dulu, semua ada prosesnya.',
    minReadySec: 7.4,
  },
  {
    id: 4,
    tag: 'BAB 05 / 05  •  MASIH BERSAMA SEKARANG',
    title: 'Tangan yang Masih Saling Menggenggam',
    caption:
      'Pelan-pelan kita belajar bareng. Dari canggung jadi nyaman—dan sampai sekarang kita masih bersama, berpegangan tangan, merayakan proses ini.',
    minReadySec: 6.0,
    nextLabel: 'Lihat Bunganya ✨ →',
  },
  {
    id: 5,
    tag: 'FINALE  •  UNTUKMU',
    title: 'Merry Christmas, I Miss You',
    caption: '',
    minReadySec: 0,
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

    // Parallax crowd passersby (depth 0 = far/slow, 1 = near/faster)
    this.crowd = [];
    for (let i = 0; i < 22; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const depth = i / 22;
      this.crowd.push({
        x: (i * 0.137) % 1.0,
        depth,
        yOff: (depth - 0.5) * 34,
        speed: (0.032 + depth * 0.048) * dir,
        scale: 0.50 + depth * 0.36,
        phase: i * 1.31,
        isFemale: i % 3 === 0,
        alpha: 0.12 + depth * 0.14,
      });
    }

    this.snow = [];
    for (let i = 0; i < 70; i++) {
      this.snow.push({
        x: (i * 0.6180339) % 1.0,
        y: (i * 0.381966) % 1.0,
        speed: 0.020 + (i % 7) * 0.006,
        sway: i * 0.9,
        ch: i % 4 === 0 ? '*' : i % 2 === 0 ? '·' : '.',
        alpha: 0.22 + (i % 5) * 0.10,
      });
    }

    this.sparks = [];
    for (let i = 0; i < 48; i++) {
      this.sparks.push({
        angle: (i / 48) * Math.PI * 2,
        r: 0.25 + ((i * 0.37) % 0.85),
        speed: 0.55 + ((i * 0.29) % 0.95),
        phase: (i * 0.73) % 1.0,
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
   * Mobile-aware stage bounds:
   * - Desktop (>= 860px): Right-center column (63%) cleanly beside the left song lyrics
   * - Mobile (< 860px): Clean dedicated middle band (22%..64% height) between top lyrics and bottom caption!
   */
  _stageBounds() {
    const isWide = this.width >= 860;
    const isMobile = this.width < 640;
    const cx = isWide ? this.width * 0.63 : this.width * 0.50;
    const cy = isWide ? this.height * 0.43 : this.height * 0.43;
    const stageW = isWide
      ? Math.min(580, this.width * 0.54)
      : Math.min(400, this.width - 28);
    const stageH = isMobile
      ? Math.min(310, this.height * 0.39)
      : Math.min(365, this.height * 0.48);
    return { cx, cy, stageW, stageH, isWide, isMobile };
  }

  _wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  render(chapterIdx, sceneTime, globalTime, chapterFade) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (chapterIdx === 5) {
      this._renderFinaleCoupleBadge(ctx, globalTime, chapterFade);
      return;
    }

    const { cx, cy, stageW, stageH } = this._stageBounds();

    ctx.save();
    ctx.globalAlpha = clamp(chapterFade, 0, 1);

    // Ambient soft starry glow behind right-center stage
    const bgGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, stageW * 0.76);
    bgGrad.addColorStop(0, 'rgba(22, 14, 34, 0.52)');
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    this._drawSnow(ctx, globalTime);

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

  _drawSnow(ctx, t) {
    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < this.snow.length; i++) {
      const s = this.snow[i];
      const y = ((s.y + t * s.speed) % 1.0) * this.height;
      const x = s.x * this.width + Math.sin(t * 0.85 + s.sway) * 18;
      ctx.fillStyle = `rgba(218, 232, 255, ${s.alpha * (0.65 + 0.35 * Math.sin(t * 2 + s.sway))})`;
      ctx.fillText(s.ch, x, y);
    }
    ctx.restore();
  }

  // =========================================================================
  // STYLED LUMINOUS ASCII HUMAN FIGURE
  // =========================================================================
  _drawAsciiFigure(ctx, x, baseY, height, opts) {
    const {
      colorCore = '#7ee8ff',
      colorEdge = '#2c7ef8',
      isFemale = false,
      alpha = 1.0,
      armLeftAngle = -0.20,
      armRightAngle = 0.20,
      walkPhase = 0,
      glow = true,
      blush = false,
      holdingPhone = false,
      swayX = 0,
    } = opts;

    const cell = Math.max(5.5, height / 24);
    const cols = 15;
    const rows = 24;
    const stride = Math.sin(walkPhase) * 0.85;

    ctx.save();
    ctx.globalAlpha *= alpha;

    if (glow) {
      const aura = ctx.createRadialGradient(
        x + swayX,
        baseY - height * 0.56,
        4,
        x + swayX,
        baseY - height * 0.56,
        height * 0.72
      );
      aura.addColorStop(0, isFemale ? 'rgba(255, 132, 190, 0.24)' : 'rgba(92, 214, 255, 0.24)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x + swayX, baseY - height * 0.56, height * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = `700 ${Math.round(cell * 1.15)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1);
      const py = baseY - (1 - v) * height;
      const upperSway = swayX * (1 - v);

      for (let c = 0; c < cols; c++) {
        const u = (c / (cols - 1)) * 2 - 1;
        const px = x + upperSway + u * (height * 0.34);

        let inside = 0;
        let highlight = 0;

        // Head + Hair
        const headCy = 0.14;
        const headRx = isFemale ? 0.24 : 0.23;
        const headRy = 0.105;
        const hd = Math.pow(u / headRx, 2) + Math.pow((v - headCy) / headRy, 2);
        if (hd <= 1.0) {
          inside = Math.max(inside, 1.0 - hd * 0.45);
          highlight = 0.3;
        }
        if (isFemale && v > 0.12 && v < 0.36 && Math.abs(u) < 0.34 + (v - 0.12) * 0.35) {
          const hairEdge = 1.0 - Math.abs(u) / (0.35 + (v - 0.12) * 0.35);
          if (Math.abs(u) > 0.14 || v < 0.16) {
            inside = Math.max(inside, 0.65 * hairEdge + 0.2);
          }
        }

        // Neck
        if (v >= 0.23 && v <= 0.29 && Math.abs(u) < 0.10) {
          inside = Math.max(inside, 0.72);
        }

        // Coat / Dress Torso
        if (v >= 0.27 && v <= 0.68) {
          const tv = (v - 0.27) / 0.41;
          const halfW = isFemale ? 0.24 + tv * tv * 0.26 : 0.30 - tv * 0.04;
          if (Math.abs(u) <= halfW) {
            const centerShade = 1.0 - Math.pow(Math.abs(u) / halfW, 2) * 0.55;
            inside = Math.max(inside, 0.48 + 0.48 * centerShade);
          }
        }

        // Legs
        if (v > 0.66 && v <= 0.99) {
          const lv = (v - 0.66) / 0.33;
          const legLX = -0.11 - stride * 0.14 * lv;
          const legRX = 0.11 + stride * 0.14 * lv;
          const legW = isFemale ? 0.085 : 0.10;
          if (Math.abs(u - legLX) < legW || Math.abs(u - legRX) < legW) {
            inside = Math.max(inside, 0.68 - lv * 0.12);
          }
        }

        // Articulated Arms
        const shY = 0.32;
        const shLX = isFemale ? -0.24 : -0.29;
        const shRX = isFemale ? 0.24 : 0.29;
        const armLen = 0.29;

        for (const [sx, ang] of [
          [shLX, armLeftAngle],
          [shRX, armRightAngle],
        ]) {
          const ex = sx + Math.sin(ang) * armLen * 1.48;
          const ey = shY + Math.cos(ang) * armLen;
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

    if (blush) {
      const pulse = 0.85 + 0.25 * Math.sin(performance.now() * 0.005);
      const bGrad = ctx.createRadialGradient(
        x + swayX,
        baseY - height * 0.84,
        1,
        x + swayX,
        baseY - height * 0.84,
        height * 0.15 * pulse
      );
      bGrad.addColorStop(0, 'rgba(255, 108, 168, 0.62)');
      bGrad.addColorStop(1, 'rgba(255, 108, 168, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(x + swayX, baseY - height * 0.84, height * 0.15 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    if (holdingPhone) {
      const side = isFemale ? -1 : 1;
      const gx = x + side * height * 0.17;
      const gy = baseY - height * 0.56;
      const pGrad = ctx.createRadialGradient(gx, gy, 1, gx, gy, 26);
      pGrad.addColorStop(0, isFemale ? 'rgba(255, 194, 228, 0.75)' : 'rgba(155, 238, 255, 0.75)');
      pGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(gx, gy, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // CHAPTER 1: PERTEMUAN DI KERAMAIAN (Parallax crowd + romantic spotlight!)
  // =========================================================================
  _drawChapter1Crowd(ctx, cx, cy, stageW, stageH, st, gt) {
    const floorY = cy + stageH * 0.36;
    const heroH = Math.min(182, stageH * 0.54);
    const gazeFocus = easeOutCubic(clamp((st - 2.6) / 2.8, 0, 1));

    // Glowing ASCII walkway horizon
    ctx.save();
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(255, 220, 235, 0.16)';
    ctx.textAlign = 'center';
    ctx.fillText('· '.repeat(Math.floor(stageW / 14)), cx, floorY + 10);
    ctx.restore();

    // Warm streetlights with subtle breathing bokeh
    for (const [idx, sx] of [-0.34, 0.0, 0.34].entries()) {
      const lx = cx + stageW * sx;
      const ly = cy - stageH * 0.34;
      const rad = 54 + 6 * Math.sin(gt * 1.4 + idx);
      const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
      g.addColorStop(0, 'rgba(255, 218, 160, 0.28)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crowd dims softly into poetic bokeh as their eyes meet!
    const crowdDim = 1.0 - gazeFocus * 0.45;
    for (let i = 0; i < this.crowd.length; i++) {
      const p = this.crowd[i];
      const normX = (((p.x + gt * p.speed) % 1.2) + 1.2) % 1.2 - 0.1;
      const px = cx - stageW * 0.55 + normX * stageW * 1.10;
      const py = floorY + p.yOff * 0.35;
      this._drawAsciiFigure(ctx, px, py, heroH * p.scale, {
        colorCore: 'rgba(138, 152, 184, 0.72)',
        colorEdge: 'rgba(72, 82, 108, 0.52)',
        isFemale: p.isFemale,
        alpha: p.alpha * crowdDim,
        walkPhase: gt * (3.6 + p.depth * 1.2) + p.phase,
        glow: false,
      });
    }

    const approach = easeOutCubic(clamp(st / 4.8, 0, 1));
    const sep = stageW * (0.29 - 0.10 * approach);
    const boyX = cx - sep;
    const girlX = cx + sep;
    const walkAnim = approach < 0.96 ? gt * 3.8 : 0;

    // Soft fading stardust footprints behind each of them
    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let f = 1; f <= 4; f++) {
      const a = (1 - f / 5) * 0.38 * approach;
      ctx.fillStyle = `rgba(128, 234, 255, ${a})`;
      ctx.fillText('·', boyX - f * 18, floorY + 2);
      ctx.fillStyle = `rgba(255, 166, 212, ${a})`;
      ctx.fillText('·', girlX + f * 18, floorY + 2);
    }
    ctx.restore();

    this._drawAsciiFigure(ctx, boyX, floorY, heroH, {
      colorCore: '#8eeeff',
      colorEdge: '#2b88ff',
      isFemale: false,
      walkPhase: walkAnim,
      armLeftAngle: -0.18,
      armRightAngle: 0.18,
    });

    this._drawAsciiFigure(ctx, girlX, floorY, heroH * 0.91, {
      colorCore: '#ffb0d8',
      colorEdge: '#e8488c',
      isFemale: true,
      walkPhase: walkAnim + 1.4,
      armLeftAngle: -0.18,
      armRightAngle: 0.18,
    });

    // Shimmering eye-contact stardust arc!
    if (gazeFocus > 0.02) {
      const y1 = floorY - heroH * 0.85;
      const y2 = floorY - heroH * 0.79;
      ctx.save();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const steps = 18;
      for (let i = 1; i < steps; i++) {
        const u = i / steps;
        if (u > gazeFocus) break;
        const gx = boyX + (girlX - boyX) * u;
        const gy = y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * 20 + Math.sin(gt * 3.2 + u * 8) * 3;
        const a = Math.sin(u * Math.PI) * 0.9 * gazeFocus;
        ctx.fillStyle = i % 2 === 0 ? `rgba(255, 198, 224, ${a})` : `rgba(140, 238, 255, ${a})`;
        ctx.fillText(i === Math.floor(steps / 2) ? '✦' : '·', gx, gy);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // CHAPTER 2: SELALU KETEMU DI HARI-HARI TERTENTU (Shooting-star calendar!)
  // =========================================================================
  _drawChapter2WeeklyDays(ctx, cx, cy, stageW, stageH, st, gt) {
    const days = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];
    const specialDays = new Set([1, 3, 5]);
    const activeDayFloat = (st * 1.42) % 7;
    const activeDay = Math.floor(activeDayFloat);
    const weekNum = Math.min(4, Math.floor((st * 1.42) / 7) + 1);
    const isMeetingDay = specialDays.has(activeDay);

    const calY = cy - stageH * 0.30;
    const spanW = stageW * (this.width < 520 ? 0.88 : 0.84);
    const startX = cx - spanW * 0.5;

    ctx.save();
    ctx.font = `600 ${this.width < 520 ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 184, 218, 0.82)';
    const weekHeader =
      this.width < 520
        ? `MINGGU KE-${weekNum}  •  HARI PERTEMUAN KITA`
        : `MINGGU KE-${weekNum}  •  HARI YANG SELALU MEMPERTEMUKAN KITA`;
    ctx.fillText(weekHeader, cx, calY - 30);

    // Smooth gliding comet dot traveling across the 7 days!
    const cometU = clamp(activeDayFloat / 6, 0, 1);
    const cometX = startX + cometU * spanW;
    const cometY = calY + Math.pow((cometU - 0.5) * 2, 2) * 14;
    const cGlow = ctx.createRadialGradient(cometX, cometY, 1, cometX, cometY, 24);
    cGlow.addColorStop(0, 'rgba(255, 220, 240, 0.55)');
    cGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cGlow;
    ctx.beginPath();
    ctx.arc(cometX, cometY, 24, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      const dx = startX + u * spanW;
      const dy = calY + Math.pow((u - 0.5) * 2, 2) * 14;
      const isSpecial = specialDays.has(i);
      const isNow = i === activeDay;

      if (i < 6) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(dx + 20, dy);
        ctx.lineTo(startX + ((i + 1) / 6) * spanW - 20, calY + Math.pow(((i + 1) / 6 - 0.5) * 2, 2) * 14);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (isSpecial) {
        const pulse = isNow ? 1.0 : 0.48 + 0.16 * Math.sin(gt * 3 + i);
        const rad = isNow ? 36 : 22;
        const g = ctx.createRadialGradient(dx, dy, 2, dx, dy, rad);
        g.addColorStop(0, `rgba(255, 134, 194, ${0.46 * pulse})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(dx, dy, rad, 0, Math.PI * 2);
        ctx.fill();

        if (isNow) {
          const beam = ctx.createLinearGradient(dx, dy, dx, cy + stageH * 0.36);
          beam.addColorStop(0, 'rgba(255, 168, 214, 0.28)');
          beam.addColorStop(1, 'rgba(255, 168, 214, 0.0)');
          ctx.fillStyle = beam;
          ctx.fillRect(dx - 22, dy + 14, 44, stageH * 0.64);
        }
      }

      ctx.fillStyle = isNow
        ? isSpecial
          ? '#ff9ec8'
          : '#8eeeff'
        : isSpecial
        ? 'rgba(255, 184, 218, 0.86)'
        : 'rgba(255, 255, 255, 0.34)';
      ctx.font = `${isNow || isSpecial ? '700' : '500'} ${isNow ? 13 : 11}px "JetBrains Mono", monospace`;
      ctx.fillText(days[i], dx, dy);
      if (isSpecial) {
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(isNow ? '♡' : '✦', dx, dy + 16);
      }
    }
    ctx.restore();

    const floorY = cy + stageH * 0.38;
    const heroH = Math.min(176, stageH * 0.52);
    const closeness = easeInOutQuad(clamp(st / 10.0, 0, 1));
    const meetWave = isMeetingDay ? Math.sin((activeDayFloat % 1) * Math.PI) : 0;
    const sep = stageW * (0.27 - 0.14 * closeness) - meetWave * 16;

    this._drawAsciiFigure(ctx, cx - sep, floorY, heroH, {
      colorCore: '#8eeeff',
      colorEdge: '#2b88ff',
      isFemale: false,
      walkPhase: gt * 2.8,
      armLeftAngle: -0.18,
      armRightAngle: 0.20 + meetWave * 0.52,
    });

    this._drawAsciiFigure(ctx, cx + sep, floorY, heroH * 0.91, {
      colorCore: '#ffb0d8',
      colorEdge: '#e8488c',
      isFemale: true,
      walkPhase: gt * 2.8 + 1.6,
      armLeftAngle: -0.20 - meetWave * 0.52,
      armRightAngle: 0.18,
    });

    if (meetWave > 0.15) {
      ctx.save();
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255, 196, 228, ${0.95 * meetWave})`;
      ctx.fillText('✦  ♡  ✦', cx, floorY - heroH * 0.64 - meetWave * 12);
      ctx.restore();
    }
  }

  // =========================================================================
  // CHAPTER 3: NEMBAK LEWAT CHAT -> CEWE MIKIR DULU -> JEDA NGETIK -> TERIMA!
  // Fully responsive for narrow phones (360-430px) & desktop (1280px+) with auto text wrapping!
  // =========================================================================
  _drawChapter3ChatConfession(ctx, cx, cy, stageW, stageH, st, gt) {
    const isNarrow = this.width < 640;
    const chatW = isNarrow ? Math.min(344, this.width - 26) : Math.min(372, stageW * 0.72);
    const chatH = isNarrow ? 196 : 216;
    const chatX = cx - chatW * 0.5;
    const chatY = isNarrow ? cy - stageH * 0.54 : cy - stageH * 0.50;

    const heroH = isNarrow ? Math.min(106, stageH * 0.34) : Math.min(148, stageH * 0.43);
    const floorY = isNarrow ? chatY + chatH + heroH + 26 : cy + stageH * 0.42;
    const sideOffset = isNarrow ? Math.min(115, this.width * 0.28) : stageW * 0.39;

    const boyX = cx - sideOffset;
    const girlX = cx + sideOffset;

    const boyTyping = (st > 0.15 && st < 1.3) || (st > 3.1 && st < 5.0);
    const boyWaitingAnxious = st >= 5.2 && st < 13.8;
    const girlThinking = st >= 5.6 && st < 10.2;
    const girlTyping1 = st >= 10.2 && st < 11.6;
    const girlHesitate = st >= 11.6 && st < 12.4;
    const girlTyping2 = st >= 12.4 && st < 13.7;
    const accepted = st >= 13.8;

    const boyBounce = accepted
      ? Math.abs(Math.sin((st - 13.8) * 6.5)) * 11 * Math.exp(-(st - 13.8) * 0.45)
      : Math.sin(gt * 2.6) * 1.8;
    const boySway = boyWaitingAnxious
      ? Math.sin(gt * 4.8) * 3.4
      : boyTyping
      ? Math.sin(gt * 7.5) * 1.6
      : Math.sin(gt * 1.8) * 1.4;
    const boyRightArm = accepted
      ? 1.15 + Math.sin(gt * 8.0) * 0.16
      : boyTyping
      ? 0.72 + Math.sin(gt * 14.0) * 0.08
      : 0.64 + Math.sin(gt * 2.5) * 0.05;
    const boyLeftArm = accepted
      ? -0.95 - Math.sin(gt * 8.0) * 0.14
      : boyWaitingAnxious
      ? -0.35 + Math.sin(gt * 5.2) * 0.08
      : -0.16;

    const girlBounce = accepted
      ? Math.abs(Math.sin((st - 13.8) * 6.8 + 0.5)) * 11 * Math.exp(-(st - 13.8) * 0.45)
      : Math.sin(gt * 2.4 + 1.2) * 1.8;
    const girlSway = girlThinking
      ? Math.sin(gt * 2.0) * 4.2
      : girlTyping1 || girlTyping2
      ? Math.sin(gt * 6.8) * 1.8
      : Math.sin(gt * 1.9 + 1.0) * 1.5;
    const girlLeftArm = accepted
      ? -1.12 - Math.sin(gt * 8.2) * 0.16
      : girlTyping1 || girlTyping2
      ? -0.74 - Math.sin(gt * 14.5) * 0.08
      : -0.66 + Math.sin(gt * 2.2) * 0.04;
    const girlRightArm = accepted
      ? 0.92 + Math.sin(gt * 8.2) * 0.14
      : girlThinking || girlHesitate
      ? 0.98 + Math.sin(gt * 2.6) * 0.06
      : 0.16;

    if (boyWaitingAnxious) {
      const hb = (gt * 1.35) % 1.0;
      const hx = boyX;
      const hy = floorY - heroH * 0.62;
      ctx.save();
      ctx.strokeStyle = `rgba(118, 228, 255, ${(1 - hb) * 0.35})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(hx, hy, 10 + hb * (isNarrow ? 30 : 42), 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(148, 232, 255, ${0.55 + 0.35 * Math.sin(gt * 6)})`;
      ctx.fillText('deg-degan...', boyX, floorY - heroH - 6);
      ctx.restore();
    }

    this._drawAsciiFigure(ctx, boyX, floorY - boyBounce, heroH, {
      colorCore: '#8eeeff',
      colorEdge: '#2b88ff',
      isFemale: false,
      blush: accepted || boyWaitingAnxious,
      swayX: boySway,
      armLeftAngle: boyLeftArm,
      armRightAngle: boyRightArm,
      holdingPhone: !accepted,
    });

    this._drawAsciiFigure(ctx, girlX, floorY - girlBounce, heroH * 0.91, {
      colorCore: '#ffb0d8',
      colorEdge: '#e8488c',
      isFemale: true,
      blush: accepted || girlThinking || girlTyping1 || girlHesitate || girlTyping2,
      swayX: girlSway,
      armLeftAngle: girlLeftArm,
      armRightAngle: girlRightArm,
      holdingPhone: !accepted,
    });

    // Floating Glass-Terminal Chat Window
    ctx.save();
    this._roundRect(ctx, chatX, chatY, chatW, chatH, 16);
    ctx.fillStyle = 'rgba(10, 11, 20, 0.90)';
    ctx.fill();
    ctx.strokeStyle = accepted ? 'rgba(255, 116, 152, 0.68)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.font = `600 ${isNarrow ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.textAlign = 'left';
    ctx.fillText('●  direct_message', chatX + 12, chatY + 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = girlTyping1 || girlTyping2 ? '#ff9ec8' : accepted ? '#ff7aa2' : 'rgba(130, 232, 255, 0.75)';
    const hdrStatus =
      girlTyping1 || girlTyping2
        ? 'mengetik...'
        : girlThinking || girlHesitate
        ? 'dibaca ✓✓'
        : accepted
        ? 'online ♡'
        : 'online';
    ctx.fillText(hdrStatus, chatX + chatW - 12, chatY + 19);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(chatX + 10, chatY + 28);
    ctx.lineTo(chatX + chatW - 10, chatY + 28);
    ctx.stroke();

    const messages = [
      {
        at: 1.3,
        from: 'boy',
        text: 'Aku udah lama pengen bilang ini... tiap minggu ketemu kamu rasanya beda.',
      },
      {
        at: 5.0,
        from: 'boy',
        text: 'Boleh nggak mulai hari ini, kamu jadi pacarku?',
      },
      {
        at: 13.7,
        from: 'girl',
        text: 'Iya, aku mau ♡ Sebenarnya aku juga nunggu kamu bilang itu.',
      },
    ];

    for (const m of messages) {
      const flyT = (st - (m.at - 0.65)) / 0.65;
      if (flyT > 0 && flyT < 1) {
        const isGirl = m.from === 'girl';
        const sx = isGirl ? girlX - 14 : boyX + 14;
        const sy = floorY - heroH * 0.56;
        const ex = isGirl ? chatX + chatW - 22 : chatX + 22;
        const ey = chatY + chatH * 0.58;
        const fx = sx + (ex - sx) * easeOutCubic(flyT);
        const fy = sy + (ey - sy) * easeOutCubic(flyT) - Math.sin(flyT * Math.PI) * 28;
        const orb = ctx.createRadialGradient(fx, fy, 1, fx, fy, 13);
        orb.addColorStop(0, isGirl ? 'rgba(255, 178, 220, 0.96)' : 'rgba(130, 238, 255, 0.96)');
        orb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(fx, fy, 13, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const msgFontSize = isNarrow ? 10.5 : 11;
    const lineH = isNarrow ? 14 : 16;
    ctx.font = `500 ${msgFontSize}px "Plus Jakarta Sans", sans-serif`;

    let curY = chatY + 37;
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (st < m.at) continue;
      const pop = easeOutCubic(clamp((st - m.at) / 0.55, 0, 1));
      const isGirl = m.from === 'girl';
      const bW = chatW * 0.82;
      const wrapped = this._wrapText(ctx, m.text, bW - 20);
      const bH = wrapped.length * lineH + 12;
      const bx = isGirl ? chatX + chatW - bW - 10 : chatX + 10;
      const by = curY + (1 - pop) * 8;

      ctx.save();
      ctx.globalAlpha *= pop;
      this._roundRect(ctx, bx, by, bW, bH, 10);
      ctx.fillStyle = isGirl ? 'rgba(255, 102, 152, 0.28)' : 'rgba(72, 198, 255, 0.18)';
      ctx.fill();
      ctx.strokeStyle = isGirl ? 'rgba(255, 148, 194, 0.65)' : 'rgba(110, 224, 255, 0.44)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `500 ${msgFontSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#fff6fa';
      ctx.textAlign = 'left';
      wrapped.forEach((ln, li) => {
        ctx.fillText(ln, bx + 10, by + 15 + li * lineH);
      });
      ctx.restore();

      curY += bH + 7;
    }

    if (boyTyping) {
      const dots = '•'.repeat((Math.floor(gt * 4.0) % 3) + 1);
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#7ee8ff';
      ctx.textAlign = 'left';
      ctx.fillText(`${dots} mengetik`, chatX + 14, curY + 11);
    } else if (girlThinking) {
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(255, 210, 232, 0.58)';
      ctx.textAlign = 'right';
      ctx.fillText('dibaca ✓✓ • hening sejenak...', chatX + chatW - 12, curY + 11);
    } else if (girlTyping1 || girlTyping2) {
      const dots = '•'.repeat((Math.floor(gt * 4.2) % 3) + 1);
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#ff9ec8';
      ctx.textAlign = 'right';
      ctx.fillText(`dia sedang mengetik ${dots}`, chatX + chatW - 12, curY + 11);
    } else if (girlHesitate) {
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(255, 180, 215, 0.72)';
      ctx.textAlign = 'right';
      ctx.fillText('...jeda sebentar...', chatX + chatW - 12, curY + 11);
    }
    ctx.restore();

    // Girl's floating thinking bubble — always strictly clamped inside viewport on phones!
    if (girlThinking || girlHesitate) {
      const pillW = isNarrow ? 148 : 158;
      const rawX = isNarrow ? girlX - 10 : girlX + 34;
      const thinkX = clamp(rawX, pillW * 0.5 + 10, this.width - pillW * 0.5 - 10);
      const thinkY = floorY - heroH - 12 + Math.sin(gt * 2.8) * 3;
      ctx.save();
      ctx.textAlign = 'center';
      const label = girlHesitate ? 'hmm... bilang iya ah ♡' : 'mikir dulu... mau ga ya?';
      this._roundRect(ctx, thinkX - pillW * 0.5, thinkY - 17, pillW, 23, 12);
      ctx.fillStyle = 'rgba(22, 12, 24, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 168, 212, 0.58)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `600 ${isNarrow ? 9 : 9.5}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#ffdcf0';
      ctx.fillText(label, thinkX, thinkY - 2);
      ctx.restore();
    }

    if (accepted) {
      const burstT = clamp((st - 13.8) / 3.8, 0, 1);
      ctx.save();
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < 32; i++) {
        const sp = this.sparks[i];
        const dist = 36 + burstT * (isNarrow ? 130 : 175) * sp.r;
        const sx = cx + Math.cos(sp.angle + gt * 0.45) * dist;
        const sy = cy - 18 + Math.sin(sp.angle + gt * 0.45) * dist * 0.62 - burstT * 24;
        const a = Math.sin(clamp(burstT * 1.25, 0, 1) * Math.PI) * 0.85 + 0.15;
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(255, 112, 152, ${a})`
            : i % 3 === 1
            ? `rgba(255, 224, 150, ${a})`
            : `rgba(128, 236, 255, ${a})`;
        ctx.fillText(sp.ch, sx, sy);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // CHAPTER 4: PLOT TWIST — SAMA-SAMA PERTAMA KALI PACARAN!
  // =========================================================================
  _drawChapter4PlotTwist(ctx, cx, cy, stageW, stageH, st, gt) {
    const floorY = cy + stageH * 0.38;
    const heroH = Math.min(182, stageH * 0.54);

    const calmT = easeInOutQuad(clamp((st - 4.4) / 3.2, 0, 1));
    const sep = stageW * (0.165 - 0.048 * calmT);
    const nervousSway = (1 - calmT) * Math.sin(gt * 5.2) * 3.5;

    // Luminous infinity ribbon ("semua ada prosesnya")
    if (calmT > 0.04) {
      ctx.save();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const pts = 48;
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2 + gt * 0.9;
        const scaleX = stageW * 0.34;
        const scaleY = stageH * 0.18;
        const denom = 1 + Math.sin(a) * Math.sin(a);
        const ix = cx + (scaleX * Math.cos(a)) / denom;
        const iy = floorY - heroH * 0.55 + (scaleY * Math.sin(a) * Math.cos(a)) / denom;
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(255, 162, 210, ${0.72 * calmT})`
            : `rgba(136, 234, 255, ${0.72 * calmT})`;
        ctx.fillText(i % 5 === 0 ? '✦' : '·', ix, iy);
      }
      ctx.restore();
    }

    this._drawAsciiFigure(ctx, cx - sep, floorY, heroH, {
      colorCore: '#8eeeff',
      colorEdge: '#2b88ff',
      isFemale: false,
      blush: true,
      swayX: nervousSway,
      armLeftAngle: -0.22,
      armRightAngle: 0.25 + calmT * 0.34,
    });

    this._drawAsciiFigure(ctx, cx + sep, floorY, heroH * 0.91, {
      colorCore: '#ffb0d8',
      colorEdge: '#e8488c',
      isFemale: true,
      blush: true,
      swayX: -nervousSway,
      armLeftAngle: -0.25 - calmT * 0.34,
      armRightAngle: 0.22,
    });

    // Cute orbiting mixed feelings (?, !, ♡) calming smoothly into ♡ & ✦
    const emotions = ['?', '♡', '!', '?', '✦', '♡', '...', '!'];
    ctx.save();
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < emotions.length; i++) {
      const a = gt * (1.25 - calmT * 0.5) + (i / emotions.length) * Math.PI * 2;
      const rx = stageW * (0.24 - 0.04 * calmT);
      const ry = 25;
      const ex = cx + Math.cos(a) * rx;
      const ey = floorY - heroH * 1.08 + Math.sin(a) * ry;
      const ch = calmT > 0.65 && (emotions[i] === '?' || emotions[i] === '!') ? '♡' : emotions[i];
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 168, 212, 0.90)' : 'rgba(138, 236, 255, 0.90)';
      ctx.fillText(ch, ex, ey);
    }

    ctx.font = `600 ${this.width < 520 ? 9.5 : 11}px "JetBrains Mono", monospace`;
    ctx.fillStyle = calmT > 0.55 ? 'rgba(255, 226, 242, 0.92)' : 'rgba(255, 166, 212, 0.88)';
    const pillText =
      calmT > 0.55
        ? this.width < 520
          ? '✦ "jalanin aja, semua ada prosesnya" ✦'
          : '✦  "jalanin aja dulu — semua ada prosesnya"  ✦'
        : this.width < 520
        ? '⚡ PLOT TWIST: pertama kali pacaran'
        : '⚡ PLOT TWIST: sama-sama baru pertama kali pacaran';
    ctx.fillText(pillText, cx, floorY - heroH * 1.28);
    ctx.restore();
  }

  // =========================================================================
  // CHAPTER 5: MASIH BERSAMA SEKARANG — BERPEGANGAN TANGAN + DUAL BUTTERFLIES!
  // =========================================================================
  _drawChapter5HoldingHands(ctx, cx, cy, stageW, stageH, st, gt) {
    const floorY = cy + stageH * 0.38;
    const heroH = Math.min(198, stageH * 0.58);

    const holdT = easeOutCubic(clamp(st / 3.0, 0, 1));
    const sep = heroH * (0.34 - 0.135 * holdT);
    const armReach = 0.25 + 0.58 * holdT;

    this._drawAsciiFigure(ctx, cx - sep, floorY, heroH, {
      colorCore: '#98f2ff',
      colorEdge: '#3292ff',
      isFemale: false,
      armLeftAngle: -0.14,
      armRightAngle: armReach,
    });

    this._drawAsciiFigure(ctx, cx + sep, floorY, heroH * 0.92, {
      colorCore: '#ffb8de',
      colorEdge: '#f05296',
      isFemale: true,
      armLeftAngle: -armReach,
      armRightAngle: 0.14,
    });

    if (holdT > 0.50) {
      const glowStrength = clamp((holdT - 0.50) / 0.50, 0, 1);
      const hx = cx;
      const hy = floorY - heroH * 0.44;
      const pulse = 1.0 + 0.15 * Math.sin(gt * 4.5);

      // Warm expanding heart pulse ring radiating from their intertwined hands!
      const ringT = (gt * 0.45) % 1.0;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 198, 228, ${(1 - ringT) * 0.36 * glowStrength})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(hx, hy, 18 + ringT * 110, 0, Math.PI * 2);
      ctx.stroke();

      const hGrad = ctx.createRadialGradient(hx, hy, 2, hx, hy, 48 * pulse);
      hGrad.addColorStop(0, `rgba(255, 242, 218, ${0.92 * glowStrength})`);
      hGrad.addColorStop(0.45, `rgba(255, 138, 198, ${0.46 * glowStrength})`);
      hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.arc(hx, hy, 48 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rising stardust vortex lifting from their joined hands
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.sparks.length; i++) {
        const sp = this.sparks[i];
        const rise = (st * 0.28 * sp.speed + sp.phase) % 1.0;
        const spiralR = 14 + rise * stageW * 0.27;
        const ang = sp.angle + rise * 5.2 + gt * 0.9;
        const sx = hx + Math.cos(ang) * spiralR;
        const sy = hy - rise * stageH * 0.80;
        const a = Math.sin(rise * Math.PI) * 0.88 * glowStrength;
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(116, 236, 255, ${a})`
            : i % 3 === 1
            ? `rgba(255, 152, 206, ${a})`
            : `rgba(255, 244, 212, ${a})`;
        ctx.fillText(sp.ch, sx, sy);
      }

      // Two electric Blue Morpho Butterflies dancing above them!
      for (let b = 0; b < 2; b++) {
        const bx = cx + Math.sin(gt * (1.35 + b * 0.4) + b * 2.4) * (62 + b * 24);
        const by = floorY - heroH * (1.12 + b * 0.14) - Math.cos(gt * 2.0 + b) * 14;
        ctx.fillStyle = b === 0 ? '#42e8ff' : '#ff9ed0';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillText('«✦»', bx, by);
        const bGlow = ctx.createRadialGradient(bx, by, 1, bx, by, 22);
        bGlow.addColorStop(0, b === 0 ? 'rgba(66, 232, 255, 0.38)' : 'rgba(255, 158, 208, 0.35)');
        bGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(bx, by, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // CHAPTER 6 FINALE: MINIATURE HOLDING-HANDS SILHOUETTE AT BOTTOM-LEFT
  // On mobile: anchored strictly bottom-LEFT so it NEVER collides with the bottom-right "For You" note!
  // =========================================================================
  _renderFinaleCoupleBadge(ctx, gt, alpha) {
    if (alpha <= 0.02) return;
    const isWide = this.width >= 860;
    const x = isWide ? clamp(this.width * 0.13, 92, 188) : 56;
    const baseY = isWide ? this.height - 52 : this.height - 84;
    const h = isWide ? 80 : 54;
    const sep = h * 0.21;

    ctx.save();
    ctx.globalAlpha = 0.80 * alpha;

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

    const hy = baseY - h * 0.44;
    const g = ctx.createRadialGradient(x, hy, 1, x, hy, 18);
    g.addColorStop(0, `rgba(255, 232, 200, ${0.72 + 0.2 * Math.sin(gt * 3.5)})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, hy, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 214, 234, 0.72)';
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
