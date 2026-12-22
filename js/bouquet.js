/**
 * 3D Parametric Bouquet Geometry Generator
 * Generates ~115,000 normal-shaded 3D points representing:
 *  - Layered folded blush paper wrapper & lower flared skirt
 *  - Satin ribbon bow with waist band, knot, loops, and flowing tails
 *  - 14 Golden-Angle spiral roses with curled petals
 *  - 8 Stargazer Lilies with 6 recurved petals, speckled midribs, 6 stamens & anthers, and pistil
 *  - 30+ Sculpted foliage leaves & delicate baby's breath clusters
 *  - 5 Articulated 3D Morpho Butterflies (dynamically shown/animated in shader)
 *  - 2,600 Ambient Stardust & Butterfly Trail Sparkles
 */

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5)); // ~2.39996323 rad

// Deterministic fast PRNG for reproducible botanical details
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixRGB(a, b, t) {
  const k = clamp(t, 0, 1);
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function interp1D(x, xp, fp) {
  if (x <= xp[0]) return fp[0];
  const last = xp.length - 1;
  if (x >= xp[last]) return fp[last];
  for (let i = 0; i < last; i++) {
    if (x >= xp[i] && x <= xp[i + 1]) {
      const t = (x - xp[i]) / (xp[i + 1] - xp[i]);
      return fp[i] + (fp[i + 1] - fp[i]) * t;
    }
  }
  return fp[last];
}

function normalize3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Orthonormal basis with +Y aligned to `axis`, rotated by `spin`.
 */
function flowerFrame(axis, spin) {
  const up = normalize3(axis[0], axis[1], axis[2]);
  const ref = Math.abs(up[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const rx = cross3(ref, up);
  const x0 = normalize3(rx[0], rx[1], rx[2]);
  const z0 = cross3(up, x0);
  const cs = Math.cos(spin);
  const sn = Math.sin(spin);
  const x = [
    x0[0] * cs + z0[0] * sn,
    x0[1] * cs + z0[1] * sn,
    x0[2] * cs + z0[2] * sn,
  ];
  const z = [
    -x0[0] * sn + z0[0] * cs,
    -x0[1] * sn + z0[1] * cs,
    -x0[2] * sn + z0[2] * cs,
  ];
  return { x, y: up, z };
}

function localToWorld(origin, frame, lx, ly, lz) {
  return [
    origin[0] + frame.x[0] * lx + frame.y[0] * ly + frame.z[0] * lz,
    origin[1] + frame.x[1] * lx + frame.y[1] * ly + frame.z[1] * lz,
    origin[2] + frame.x[2] * lx + frame.y[2] * ly + frame.z[2] * lz,
  ];
}

function dirToWorld(frame, lx, ly, lz) {
  return normalize3(
    frame.x[0] * lx + frame.y[0] * ly + frame.z[0] * lz,
    frame.x[1] * lx + frame.y[1] * ly + frame.z[1] * lz,
    frame.x[2] * lx + frame.y[2] * ly + frame.z[2] * lz
  );
}

/**
 * Dynamic Typed-Array Point Builder
 * Attributes per point:
 *   pos(3), normal(3), color(3), bloomDir(3), meta(4: delay, seed, groupType, extra)
 */
class PointCloudBuilder {
  constructor(initialCapacity = 130000) {
    this.cap = initialCapacity;
    this.count = 0;
    this.pos = new Float32Array(this.cap * 3);
    this.norm = new Float32Array(this.cap * 3);
    this.col = new Float32Array(this.cap * 3);
    this.bloom = new Float32Array(this.cap * 3);
    this.meta = new Float32Array(this.cap * 4);
  }

  ensure(extra = 1) {
    if (this.count + extra <= this.cap) return;
    const nextCap = Math.max(this.cap * 2, this.count + extra + 4096);
    const grow = (arr, stride) => {
      const out = new Float32Array(nextCap * stride);
      out.set(arr);
      return out;
    };
    this.pos = grow(this.pos, 3);
    this.norm = grow(this.norm, 3);
    this.col = grow(this.col, 3);
    this.bloom = grow(this.bloom, 3);
    this.meta = grow(this.meta, 4);
    this.cap = nextCap;
  }

  push(px, py, pz, nx, ny, nz, r, g, b, bx, by, bz, delay, seed, groupType, extra) {
    this.ensure(1);
    const i = this.count++;
    const i3 = i * 3;
    const i4 = i * 4;
    this.pos[i3] = px;
    this.pos[i3 + 1] = py;
    this.pos[i3 + 2] = pz;

    this.norm[i3] = nx;
    this.norm[i3 + 1] = ny;
    this.norm[i3 + 2] = nz;

    this.col[i3] = r;
    this.col[i3 + 1] = g;
    this.col[i3 + 2] = b;

    this.bloom[i3] = bx;
    this.bloom[i3 + 1] = by;
    this.bloom[i3 + 2] = bz;

    this.meta[i4] = delay;
    this.meta[i4 + 1] = seed;
    this.meta[i4 + 2] = groupType;
    this.meta[i4 + 3] = extra;
  }

  /**
   * Computes smooth normals for a 2D surface grid of points and pushes them all.
   */
  pushGrid(gridPos, gridCol, gridBloom, nu, nv, delayFn, groupType, extraFn, rand) {
    const idx = (i, j) => (i * nv + j) * 3;
    for (let i = 0; i < nu; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(nu - 1, i + 1);
      for (let j = 0; j < nv; j++) {
        const j0 = Math.max(0, j - 1);
        const j1 = Math.min(nv - 1, j + 1);
        const k = idx(i, j);

        const kU0 = idx(i0, j);
        const kU1 = idx(i1, j);
        const kV0 = idx(i, j0);
        const kV1 = idx(i, j1);

        const du = [
          gridPos[kU1] - gridPos[kU0],
          gridPos[kU1 + 1] - gridPos[kU0 + 1],
          gridPos[kU1 + 2] - gridPos[kU0 + 2],
        ];
        const dv = [
          gridPos[kV1] - gridPos[kV0],
          gridPos[kV1 + 1] - gridPos[kV0 + 1],
          gridPos[kV1 + 2] - gridPos[kV0 + 2],
        ];
        const n = cross3(du, dv);
        const nn = normalize3(n[0], n[1], n[2]);

        const delay = delayFn(i, j);
        const extra = extraFn ? extraFn(i, j) : 1.0;

        this.push(
          gridPos[k],
          gridPos[k + 1],
          gridPos[k + 2],
          nn[0],
          nn[1],
          nn[2],
          gridCol[k],
          gridCol[k + 1],
          gridCol[k + 2],
          gridBloom[k],
          gridBloom[k + 1],
          gridBloom[k + 2],
          delay,
          rand(),
          groupType,
          extra
        );
      }
    }
  }

  finalize() {
    return {
      count: this.count,
      pos: this.pos.subarray(0, this.count * 3),
      norm: this.norm.subarray(0, this.count * 3),
      col: this.col.subarray(0, this.count * 3),
      bloom: this.bloom.subarray(0, this.count * 3),
      meta: this.meta.subarray(0, this.count * 4),
    };
  }
}

// ============================================================================
// 1. LAYERED FOLDED PAPER WRAPPER
// ============================================================================
function buildPaper(builder, theme, rand) {
  const stops = [0.0, 0.16, 0.28, 0.44, 0.72, 1.0];
  const radii = [0.78, 0.52, 0.40, 0.78, 1.62, 2.28];
  const heights = [-3.35, -2.72, -2.30, -1.52, -0.32, 0.62];

  const layers = [
    { corners: 5, turn: 0.18, gap: 0.0, scaleH: 1.0, na: 168, ns: 68, delayBase: 0.02 },
    { corners: 6, turn: 0.72, gap: 0.09, scaleH: 1.04, na: 152, ns: 58, delayBase: 0.09 },
  ];

  for (let li = 0; li < layers.length; li++) {
    const { corners, turn, gap, scaleH, na, ns, delayBase } = layers[li];
    const gridPos = new Float32Array(na * ns * 3);
    const gridCol = new Float32Array(na * ns * 3);
    const gridBloom = new Float32Array(na * ns * 3);

    for (let ia = 0; ia < na; ia++) {
      const a = (ia / na) * TAU;
      const rawPhase = ((a / TAU) * corners + turn) % 1.0;
      const wedge = Math.abs(rawPhase * 2.0 - 1.0);
      const fold =
        Math.sin(a * corners * 3.0 + 1.4 * li) +
        0.5 * Math.sin(a * corners * 5.0 + 2.0);

      // Florist open-front V-dip & higher sculpted back collar so flowers overflow proudly in front!
      const backFactor = 0.5 - 0.5 * Math.cos(a); // 0 at front (+Z), 1 at back (-Z)

      for (let is = 0; is < ns; is++) {
        const s = is / (ns - 1);
        const cornerReach = 0.86 + (0.22 - 0.04 * li) * Math.pow(wedge, 1.18);
        const q = clamp(s * cornerReach, 0, 1.04);

        let r = interp1D(Math.min(q, 1.0), stops, radii) + gap * smoothstep(0.2, 0.82, q);
        r *= 1.0 + 0.045 * fold * smoothstep(0.04, 0.25, q) * (1.0 - 0.42 * q);
        r += 0.045 * fold * smoothstep(0.14, 0.9, q);

        // Pinched gather right at the bow waist (s ~ 0.26)
        const waistPinch = Math.exp(-Math.pow((s - 0.26) / 0.09, 2));
        r *= 1.0 - 0.11 * waistPinch;

        let y = interp1D(Math.min(q, 1.0), stops, heights) * scaleH;
        y -= 0.10 * li * smoothstep(0.3, 0.72, q);
        // Open low front rim (reveals all lilies & roses cleanly!) + dramatic high back florist collar
        y += (0.85 * backFactor - 0.48 * (1.0 - backFactor)) * smoothstep(0.45, 1.0, s);
        y += 0.14 * Math.pow(wedge, 1.4) * smoothstep(0.65, 1.0, s);

        const px = r * Math.sin(a);
        const pz = r * Math.cos(a);

        // Shading & color gradient matching the video's paper code
        let tone =
          0.22 +
          0.32 * fold * 0.28 +
          0.42 * smoothstep(0.18, 0.95, s) +
          0.26 * Math.exp(-Math.pow((q - 0.26) / 0.09, 2));
        if (li === 1) tone *= 0.88; // inner sheet slightly deeper tone
        let col = mixRGB(theme.paperDark, theme.paperLight, clamp(tone, 0, 1));
        // Crisp bright paper rim highlight
        const rim = 0.78 * smoothstep(0.955, 0.995, s);
        col = mixRGB(col, theme.paperRim, rim);

        const k = (ia * ns + is) * 3;
        gridPos[k] = px;
        gridPos[k + 1] = y;
        gridPos[k + 2] = pz;

        gridCol[k] = col[0];
        gridCol[k + 1] = col[1];
        gridCol[k + 2] = col[2];

        // Paper barely blooms, gently breathes outward at rim
        const breath = 0.14 * smoothstep(0.55, 1.0, s);
        gridBloom[k] = Math.sin(a) * breath;
        gridBloom[k + 1] = 0.04 * breath;
        gridBloom[k + 2] = Math.cos(a) * breath;
      }
    }

    builder.pushGrid(
      gridPos,
      gridCol,
      gridBloom,
      na,
      ns,
      (ia, is) => delayBase + (is / ns) * 0.26 + Math.sin(ia * 0.08) * 0.02,
      0.0, // groupType 0 = paper
      (ia, is) => 0.9 + 0.25 * smoothstep(0.92, 1.0, is / (ns - 1)),
      rand
    );
  }
}

// ============================================================================
// 2. SATIN RIBBON BOW + WAIST BAND + FLOWING TAILS
// ============================================================================
function buildRibbon(builder, theme, rand) {
  const waistY = -2.32;

  // A. Waist wrap band around the paper neck
  {
    const na = 88;
    const nh = 12;
    const gridPos = new Float32Array(na * nh * 3);
    const gridCol = new Float32Array(na * nh * 3);
    const gridBloom = new Float32Array(na * nh * 3);
    for (let ia = 0; ia < na; ia++) {
      const a = (ia / na) * TAU;
      for (let ih = 0; ih < nh; ih++) {
        const v = ih / (nh - 1) - 0.5;
        const r = 0.48 + 0.025 * Math.cos(v * Math.PI);
        const y = waistY + v * 0.24;
        const px = r * Math.sin(a);
        const pz = r * Math.cos(a);
        const satin = 0.45 + 0.45 * Math.cos(v * Math.PI * 1.6) + 0.12 * Math.cos(a * 2.0);
        const col = mixRGB(theme.ribbonDark, theme.ribbonLight, clamp(satin, 0, 1));
        const k = (ia * nh + ih) * 3;
        gridPos[k] = px;
        gridPos[k + 1] = y;
        gridPos[k + 2] = pz;
        gridCol[k] = col[0];
        gridCol[k + 1] = col[1];
        gridCol[k + 2] = col[2];
        gridBloom[k] = 0;
        gridBloom[k + 1] = 0;
        gridBloom[k + 2] = 0;
      }
    }
    builder.pushGrid(
      gridPos,
      gridCol,
      gridBloom,
      na,
      nh,
      () => 0.20,
      1.0,
      () => 1.0,
      rand
    );
  }

  // B. Center satin knot on front (+Z)
  {
    const nu = 22;
    const nv = 18;
    const gridPos = new Float32Array(nu * nv * 3);
    const gridCol = new Float32Array(nu * nv * 3);
    const gridBloom = new Float32Array(nu * nv * 3);
    for (let iu = 0; iu < nu; iu++) {
      const u = (iu / (nu - 1)) * 2 - 1;
      for (let iv = 0; iv < nv; iv++) {
        const v = (iv / (nv - 1)) * 2 - 1;
        const px = u * 0.16;
        const py = waistY + v * 0.14;
        const pz = 0.52 + Math.sqrt(Math.max(0.0, 1.0 - 0.72 * u * u - 0.72 * v * v)) * 0.14;
        const satin = 0.55 + 0.45 * (1.0 - 0.6 * (u * u + v * v));
        const col = mixRGB(theme.ribbonDark, theme.ribbonLight, satin);
        const k = (iu * nv + iv) * 3;
        gridPos[k] = px;
        gridPos[k + 1] = py;
        gridPos[k + 2] = pz;
        gridCol[k] = col[0];
        gridCol[k + 1] = col[1];
        gridCol[k + 2] = col[2];
        gridBloom[k] = 0;
        gridBloom[k + 1] = 0;
        gridBloom[k + 2] = 0;
      }
    }
    builder.pushGrid(gridPos, gridCol, gridBloom, nu, nv, () => 0.24, 1.0, () => 1.05, rand);
  }

  // C. Left & Right plump satin bow loops
  for (const side of [-1, 1]) {
    const ns = 42;
    const nw = 18;
    const gridPos = new Float32Array(ns * nw * 3);
    const gridCol = new Float32Array(ns * nw * 3);
    const gridBloom = new Float32Array(ns * nw * 3);

    for (let is = 0; is < ns; is++) {
      const t = is / (ns - 1); // 0 -> 1 around the loop
      const ang = t * TAU;
      // Teardrop loop curve extending outward horizontally
      const lx = side * (0.08 + 0.54 * Math.sin(t * Math.PI) * (0.85 + 0.18 * Math.sin(t * Math.PI)));
      const ly = waistY + 0.24 * Math.sin(ang) * (0.45 + 0.55 * Math.sin(t * Math.PI));
      const lz = 0.56 + 0.18 * Math.sin(t * Math.PI) * Math.cos(ang * 0.5) - 0.05 * Math.sin(t * Math.PI);

      for (let iw = 0; iw < nw; iw++) {
        const w = (iw / (nw - 1)) * 2 - 1;
        const width = 0.08 + 0.14 * Math.sin(t * Math.PI);
        const px = lx;
        const py = ly + w * width * 0.55;
        const pz = lz + w * width * 0.65;

        const foldShade = 0.35 + 0.65 * Math.sin(t * Math.PI) * (0.75 + 0.25 * Math.cos(w * Math.PI));
        const col = mixRGB(theme.ribbonDark, theme.ribbonLight, clamp(foldShade, 0, 1));
        const k = (is * nw + iw) * 3;
        gridPos[k] = px;
        gridPos[k + 1] = py;
        gridPos[k + 2] = pz;
        gridCol[k] = col[0];
        gridCol[k + 1] = col[1];
        gridCol[k + 2] = col[2];
        gridBloom[k] = side * 0.06;
        gridBloom[k + 1] = 0.02;
        gridBloom[k + 2] = 0.04;
      }
    }
    builder.pushGrid(gridPos, gridCol, gridBloom, ns, nw, (_, __) => 0.26, 1.0, () => 1.0, rand);
  }

  // D. Two cascading satin tails
  for (const side of [-1, 1]) {
    const ns = 46;
    const nw = 14;
    const gridPos = new Float32Array(ns * nw * 3);
    const gridCol = new Float32Array(ns * nw * 3);
    const gridBloom = new Float32Array(ns * nw * 3);

    for (let is = 0; is < ns; is++) {
      const s = is / (ns - 1);
      const len = side < 0 ? 1.12 : 0.96;
      const cx = side * (0.09 + 0.36 * Math.pow(s, 0.85) + 0.07 * Math.sin(s * 5.2));
      const cy = waistY - 0.08 - s * len;
      const cz = 0.58 + 0.14 * Math.sin(s * Math.PI) + 0.05 * Math.cos(s * 6.0);

      for (let iw = 0; iw < nw; iw++) {
        const w = (iw / (nw - 1)) * 2 - 1;
        const halfW = 0.065 + 0.06 * smoothstep(0.0, 0.7, s);
        // Subtle swallowtail V-cut at tip
        const notch = s > 0.92 ? (1.0 - Math.abs(w)) * 0.10 : 0.0;
        const px = cx + w * halfW * 0.92;
        const py = cy + notch;
        const pz = cz + w * halfW * 0.32 * side;

        const shade = 0.42 + 0.52 * (1.0 - 0.35 * Math.abs(w)) * (0.85 + 0.15 * Math.sin(s * 8.0));
        const col = mixRGB(theme.ribbonDark, theme.ribbonLight, clamp(shade, 0, 1));
        const k = (is * nw + iw) * 3;
        gridPos[k] = px;
        gridPos[k + 1] = py;
        gridPos[k + 2] = pz;
        gridCol[k] = col[0];
        gridCol[k + 1] = col[1];
        gridCol[k + 2] = col[2];
        gridBloom[k] = side * 0.08 * s;
        gridBloom[k + 1] = 0.0;
        gridBloom[k + 2] = 0.06 * s;
      }
    }
    builder.pushGrid(
      gridPos,
      gridCol,
      gridBloom,
      ns,
      nw,
      (is) => 0.27 + (is / ns) * 0.08,
      1.0,
      () => 1.0,
      rand
    );
  }
}

// ============================================================================
// 3. GOLDEN-ANGLE SPIRAL ROSES
// ============================================================================
function buildRose(builder, origin, axis, spin, size, shade, delayBase, rand) {
  const frame = flowerFrame(axis, spin);
  const petals = 19;

  for (let p = 0; p < petals; p++) {
    const q = p / (petals - 1); // 0 = inner tight bud, 1 = outer open petals
    const reach = size * (0.88 + 0.30 * q);
    const span = 1.50 - 0.52 * q;
    const ns = 12;
    const nu = 15;

    const gridPos = new Float32Array(ns * nu * 3);
    const gridCol = new Float32Array(ns * nu * 3);
    const gridBloom = new Float32Array(ns * nu * 3);

    const lean = ((14 + 66 * Math.pow(q, 1.12)) * Math.PI) / 180;

    for (let is = 0; is < ns; is++) {
      const s = 0.22 + (is / (ns - 1)) * 0.78;
      const curl = 0.54 * q * smoothstep(0.58, 1.0, s);

      for (let iu = 0; iu < nu; iu++) {
        const u = (iu / (nu - 1)) * 2 - 1;
        const edge = 1.0 - 0.22 * u * u;
        const ruffle = 0.025 * q * Math.sin(u * 4.5 + p * 1.7) * smoothstep(0.65, 1.0, s);

        let radius =
          0.045 +
          0.095 * q +
          reach * s * edge * Math.sin(lean) +
          0.11 * curl +
          ruffle;
        radius += 0.055 * Math.abs(u) * (1.0 - 0.35 * q);

        const height =
          reach * s * edge * Math.cos(lean) * (1.0 - 0.14 * q) -
          0.12 * curl * size +
          0.06 * (1.0 - q) * size;

        const angle = GOLDEN * p + u * span;
        const lx = radius * Math.cos(angle);
        const lz = radius * Math.sin(angle);
        const ly = height;

        const wp = localToWorld(origin, frame, lx, ly, lz);

        // Soft ambient occlusion inside the rose spiral + luminous curled petal lip
        const tipGlow = smoothstep(0.76, 1.0, s) * 0.24;
        const tone = clamp(
          smoothstep(0.05, 1.0, s) * (0.42 + 0.58 * q) + tipGlow - 0.12 * u * u,
          0,
          1
        );
        let col = mixRGB(shade.dark, shade.light, tone);
        // Subtle crisp petal rim catchlight
        if (s > 0.90) {
          col = mixRGB(col, [1.0, 0.96, 0.97], 0.26 * ((s - 0.90) / 0.10));
        }

        // Bloom vector pushes outer petals smoothly outward and slightly down
        const bStrength = (0.10 + 0.34 * q) * smoothstep(0.25, 1.0, s) * size;
        const bWorld = dirToWorld(
          frame,
          Math.cos(angle) * 0.95,
          -0.32 * q,
          Math.sin(angle) * 0.95
        );

        const k = (is * nu + iu) * 3;
        gridPos[k] = wp[0];
        gridPos[k + 1] = wp[1];
        gridPos[k + 2] = wp[2];

        gridCol[k] = col[0];
        gridCol[k + 1] = col[1];
        gridCol[k + 2] = col[2];

        gridBloom[k] = bWorld[0] * bStrength;
        gridBloom[k + 1] = bWorld[1] * bStrength;
        gridBloom[k + 2] = bWorld[2] * bStrength;
      }
    }

    builder.pushGrid(
      gridPos,
      gridCol,
      gridBloom,
      ns,
      nu,
      (is) => delayBase + q * 0.14 + (is / ns) * 0.06,
      2.0, // groupType 2 = rose
      () => 1.0,
      rand
    );
  }
}

// ============================================================================
// 4. STARGAZER LILIES (6 PETALS + SPECKLES + 6 STAMENS + ANTHERS + PISTIL)
// ============================================================================
function buildLily(builder, origin, axis, spin, scale, theme, delayBase, rand) {
  const frame = flowerFrame(axis, spin);

  // 6 sculpted star petals (alternating inner wider & outer slightly narrower)
  for (let p = 0; p < 6; p++) {
    const isInner = p % 2 === 0;
    const baseAngle = (p / 6) * TAU + (isInner ? 0.0 : 0.04);
    const petalLen = scale * (isInner ? 1.18 : 1.10);
    const maxWidth = scale * (isInner ? 0.42 : 0.35);

    const ns = 24;
    const nu = 15;
    const gridPos = new Float32Array(ns * nu * 3);
    const gridCol = new Float32Array(ns * nu * 3);
    const gridBloom = new Float32Array(ns * nu * 3);

    // Precompute 14 deterministic dark crimson spots per petal
    const spots = [];
    for (let sp = 0; sp < 14; sp++) {
      spots.push({
        s: 0.18 + rand() * 0.48,
        u: (rand() * 2 - 1) * 0.52,
        rad: 0.032 + rand() * 0.028,
      });
    }

    const ca = Math.cos(baseAngle);
    const sa = Math.sin(baseAngle);

    for (let is = 0; is < ns; is++) {
      const s = is / (ns - 1);
      // Width profile: narrow trumpet base -> lush broad mid -> graceful pointed tip
      const widthEnv = Math.sin(Math.pow(s, 0.72) * Math.PI);
      const halfW = maxWidth * widthEnv;

      // Radial & height trajectory: trumpet flare -> graceful recurved tip!
      const rad = petalLen * (0.04 + 0.96 * Math.pow(s, 0.88));
      const archY =
        petalLen *
        (0.32 * Math.sin(s * Math.PI * 0.88) -
          0.36 * Math.pow(smoothstep(0.55, 1.0, s), 1.65) +
          (isInner ? 0.05 : -0.02) * (1.0 - s));

      for (let iu = 0; iu < nu; iu++) {
        const u = (iu / (nu - 1)) * 2 - 1;
        const absU = Math.abs(u);

        // Concave cup cross-section + subtle central midrib groove + ruffled margin
        const cup = (0.07 * (1.0 - u * u) - 0.035 * Math.exp(-u * u * 16.0)) * scale * widthEnv;
        const ruffle = 0.022 * scale * Math.sin(s * 15.0 + p * 2.1) * absU * smoothstep(0.25, 0.9, s);

        const rLocal = rad;
        const tLocal = u * halfW;
        const lx = rLocal * ca - tLocal * sa;
        const lz = rLocal * sa + tLocal * ca;
        const ly = archY + cup + ruffle;

        const wp = localToWorld(origin, frame, lx, ly, lz);

        // Iconic Stargazer Lily coloring:
        // 1) Chartreuse-green throat near s=0
        // 2) Deep hot-magenta midrib down center (absU < 0.25)
        // 3) Sakura-pink body transitioning cleanly to pure crisp white margin (absU > 0.72)
        // 4) Dark crimson speckles in inner-mid third
        const edgeMask = smoothstep(0.58, 0.90, absU);
        const tipWhite = smoothstep(0.84, 1.0, s) * 0.65;
        const midribMask = Math.exp(-Math.pow(absU / 0.24, 2)) * (1.0 - smoothstep(0.75, 1.0, s));
        const throatMask = 1.0 - smoothstep(0.0, 0.20, s);

        let col = mixRGB(theme.lilyBody, theme.lilyEdge, clamp(edgeMask + tipWhite, 0, 1));
        col = mixRGB(col, theme.lilyMidrib, midribMask * 0.78);
        col = mixRGB(col, theme.lilyThroat, throatMask * 0.85);

        // Add Stargazer freckles/spots
        let spotStrength = 0;
        if (s > 0.14 && s < 0.70 && absU < 0.60) {
          for (let sp = 0; sp < spots.length; sp++) {
            const ds = (s - spots[sp].s) * 1.45;
            const du = (u - spots[sp].u) * 0.72;
            const d2 = ds * ds + du * du;
            const r2 = spots[sp].rad * spots[sp].rad;
            if (d2 < r2) {
              spotStrength = Math.max(spotStrength, 1.0 - d2 / r2);
            }
          }
        }
        if (spotStrength > 0.05) {
          col = mixRGB(col, theme.lilySpot, clamp(spotStrength * 0.92, 0, 0.92));
        }

        // Bloom vector opens the star petals wide and flares tips outward
        const bMag = 0.36 * scale * Math.pow(s, 1.25);
        const bWorld = dirToWorld(frame, ca * 0.75, -0.65 * s, sa * 0.75);

        const k = (is * nu + iu) * 3;
        gridPos[k] = wp[0];
        gridPos[k + 1] = wp[1];
        gridPos[k + 2] = wp[2];

        gridCol[k] = col[0];
        gridCol[k + 1] = col[1];
        gridCol[k + 2] = col[2];

        gridBloom[k] = bWorld[0] * bMag;
        gridBloom[k + 1] = bWorld[1] * bMag;
        gridBloom[k + 2] = bWorld[2] * bMag;
      }
    }

    builder.pushGrid(
      gridPos,
      gridCol,
      gridBloom,
      ns,
      nu,
      (is) => delayBase + (is / ns) * 0.12 + p * 0.014,
      3.0, // groupType 3 = lily
      () => 1.05,
      rand
    );
  }

  // 6 Arching Stamens + Plump Golden-Amber Pollen Anthers
  for (let st = 0; st < 6; st++) {
    const a = (st / 6) * TAU + Math.PI / 6;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const filLen = scale * 0.66;

    // Slender filament
    const nFil = 14;
    for (let i = 0; i < nFil; i++) {
      const t = i / (nFil - 1);
      const r = filLen * (0.04 + 0.34 * Math.pow(t, 1.3));
      const y = filLen * (0.95 * t - 0.14 * t * t);
      const wp = localToWorld(origin, frame, r * ca, y, r * sa);
      const wn = dirToWorld(frame, ca, 0.4, sa);
      const col = mixRGB(theme.lilyThroat, theme.filament, t);
      const bWorld = dirToWorld(frame, ca, 0.15, sa);
      builder.push(
        wp[0], wp[1], wp[2],
        wn[0], wn[1], wn[2],
        col[0], col[1], col[2],
        bWorld[0] * 0.12 * t * scale, bWorld[1] * 0.12 * t * scale, bWorld[2] * 0.12 * t * scale,
        delayBase + 0.14 + t * 0.05,
        rand(),
        3.0,
        1.1
      );
    }

    // Golden-amber oblong pollen anther capsule at tip
    const tipR = filLen * 0.38;
    const tipY = filLen * 0.81;
    const antherCount = 26;
    for (let k = 0; k < antherCount; k++) {
      const u = (k / (antherCount - 1)) * 2 - 1;
      const phi = k * 2.1;
      const radCap = 0.036 * scale * Math.sqrt(Math.max(0.05, 1.0 - u * u));
      const lx = tipR * ca + u * 0.10 * scale * (-sa) + Math.cos(phi) * radCap * ca;
      const lz = tipR * sa + u * 0.10 * scale * ca + Math.cos(phi) * radCap * sa;
      const ly = tipY + Math.sin(phi) * radCap;
      const wp = localToWorld(origin, frame, lx, ly, lz);
      const wn = dirToWorld(frame, Math.cos(phi) * ca, Math.sin(phi) + 0.5, Math.cos(phi) * sa);
      const col = mixRGB(theme.anther, [1.0, 0.88, 0.44], 0.35 * (0.5 + 0.5 * Math.sin(phi)));
      const bWorld = dirToWorld(frame, ca, 0.15, sa);
      builder.push(
        wp[0], wp[1], wp[2],
        wn[0], wn[1], wn[2],
        col[0], col[1], col[2],
        bWorld[0] * 0.12 * scale, bWorld[1] * 0.12 * scale, bWorld[2] * 0.12 * scale,
        delayBase + 0.18,
        rand(),
        3.0,
        1.3
      );
    }
  }

  // Central green pistil & tri-lobed stigma
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const y = scale * 0.72 * t;
    const wp = localToWorld(origin, frame, 0, y, 0);
    const wn = dirToWorld(frame, 0, 1, 0);
    const col = mixRGB(theme.lilyThroat, [0.92, 0.98, 0.76], t * 0.7);
    builder.push(
      wp[0], wp[1], wp[2],
      wn[0], wn[1], wn[2],
      col[0], col[1], col[2],
      0, 0.08 * t * scale, 0,
      delayBase + 0.16,
      rand(),
      3.0,
      1.15
    );
  }
}

// ============================================================================
// 5. FOLIAGE LEAVES & BABY'S BREATH
// ============================================================================
function buildLeaf(builder, origin, axis, spin, length, width, theme, delayBase, rand) {
  const frame = flowerFrame(axis, spin);
  const ns = 18;
  const nu = 9;
  const gridPos = new Float32Array(ns * nu * 3);
  const gridCol = new Float32Array(ns * nu * 3);
  const gridBloom = new Float32Array(ns * nu * 3);

  for (let is = 0; is < ns; is++) {
    const s = is / (ns - 1);
    const halfW = width * Math.sin(Math.pow(s, 0.78) * Math.PI);
    const lx = length * s;
    const archY = length * (0.24 * Math.sin(s * Math.PI * 0.85) - 0.18 * s * s);

    for (let iu = 0; iu < nu; iu++) {
      const u = (iu / (nu - 1)) * 2 - 1;
      const lz = u * halfW;
      const crease = 0.04 * width * Math.abs(u);
      const wp = localToWorld(origin, frame, lx, archY + crease, lz);

      const vein = Math.exp(-u * u * 18.0) * 0.28;
      const tone = clamp(0.18 + 0.62 * s + vein - 0.15 * Math.abs(u), 0, 1);
      const col = mixRGB(theme.leafDark, theme.leafLight, tone);

      const bWorld = dirToWorld(frame, 0.6, -0.35, 0);
      const bMag = 0.16 * s;

      const k = (is * nu + iu) * 3;
      gridPos[k] = wp[0];
      gridPos[k + 1] = wp[1];
      gridPos[k + 2] = wp[2];
      gridCol[k] = col[0];
      gridCol[k + 1] = col[1];
      gridCol[k + 2] = col[2];
      gridBloom[k] = bWorld[0] * bMag;
      gridBloom[k + 1] = bWorld[1] * bMag;
      gridBloom[k + 2] = bWorld[2] * bMag;
    }
  }

  builder.pushGrid(
    gridPos,
    gridCol,
    gridBloom,
    ns,
    nu,
    (is) => delayBase + (is / ns) * 0.08,
    4.0, // groupType 4 = foliage
    () => 0.95,
    rand
  );
}

function buildBabysBreath(builder, domeCenter, theme, rand) {
  const clusters = 26;
  for (let c = 0; c < clusters; c++) {
    const a = (c / clusters) * TAU + (rand() - 0.5) * 0.25;
    const elev = 0.15 + rand() * 0.72;
    const r = 2.05 + rand() * 0.55;
    const cx = domeCenter[0] + r * Math.cos(elev) * Math.sin(a);
    const cy = domeCenter[1] + r * Math.sin(elev) * 0.85 - 0.08;
    const cz = domeCenter[2] + r * Math.cos(elev) * Math.cos(a);

    // Tiny sprig of 6-9 delicate blossoms
    const blossoms = 7 + Math.floor(rand() * 4);
    for (let b = 0; b < blossoms; b++) {
      const bx = cx + (rand() - 0.5) * 0.38;
      const by = cy + (rand() - 0.5) * 0.34;
      const bz = cz + (rand() - 0.5) * 0.38;

      for (let p = 0; p < 7; p++) {
        const phi = rand() * TAU;
        const th = (rand() - 0.5) * Math.PI;
        const rad = 0.032 + rand() * 0.025;
        const px = bx + rad * Math.cos(th) * Math.cos(phi);
        const py = by + rad * Math.sin(th);
        const pz = bz + rad * Math.cos(th) * Math.sin(phi);
        const n = normalize3(px - bx, py - by + 0.5, pz - bz);
        const col = mixRGB(theme.breath, theme.paperRim, rand() * 0.3);
        builder.push(
          px, py, pz,
          n[0], n[1], n[2],
          col[0], col[1], col[2],
          Math.sin(a) * 0.18, 0.08, Math.cos(a) * 0.18,
          0.54 + rand() * 0.16,
          rand(),
          4.0,
          1.15
        );
      }
    }
  }
}

// ============================================================================
// 6. ARTICULATED 3D BLUE MORPHO BUTTERFLIES (5 SLOTS, ANIMATED IN SHADER)
// ============================================================================
function buildButterflies(builder, theme, rand) {
  const numButterflies = 5;

  for (let bIdx = 0; bIdx < numButterflies; bIdx++) {
    const scale = bIdx === 0 ? 0.74 : bIdx === 1 ? 0.56 : 0.46 + (bIdx % 2) * 0.08;
    const groupType = 10.0 + bIdx; // 10..14 = butterfly slots

    // Left (-1) and Right (+1) wings
    for (const side of [-1, 1]) {
      const nu = 26;
      const nv = 22;

      for (let iu = 0; iu < nu; iu++) {
        const u = iu / (nu - 1); // 0 = wing hinge at body, 1 = outer wing tip
        for (let iv = 0; iv < nv; iv++) {
          const v = (iv / (nv - 1)) * 2 - 1; // -1 = hindwing bottom, +1 = forewing top

          // Sculpt classic Morpho butterfly silhouette (broad arched forewing + scalloped hindwing)
          let span;
          if (v >= -0.08) {
            // Forewing
            const t = clamp((v + 0.08) / 1.08, 0, 1);
            span = Math.pow(Math.sin(t * Math.PI), 0.55) * (0.72 + 0.36 * Math.sin(t * Math.PI * 0.8));
          } else {
            // Hindwing with soft scallop
            const t = clamp((-v - 0.08) / 0.92, 0, 1);
            const scallop = 1.0 + 0.06 * Math.sin(t * Math.PI * 5.0);
            span = Math.pow(Math.sin(t * Math.PI), 0.62) * 0.74 * scallop;
          }

          if (span < 0.06) continue;
          const x = side * u * span * scale * 1.15;
          const z = -(v * 0.82 * scale + (v > 0 ? 0.18 * u * scale : -0.10 * u * scale));
          const y = 0.03 * Math.sin(u * Math.PI) * scale;

          // Morpho wing coloration: electric cyan core -> deep royal blue -> black border + white edge dots
          let col;
          if (u > 0.82) {
            // Dark velvet border with crisp white edge spots
            const spotWave = Math.sin(v * 24.0);
            if (u > 0.87 && u < 0.95 && spotWave > 0.78) {
              col = theme.wingSpot;
            } else {
              col = theme.wingBorder;
            }
          } else {
            const radial = clamp(u / 0.82, 0, 1);
            const vein = Math.pow(Math.abs(Math.sin(v * 11.0 + u * 2.0)), 8.0) * 0.18;
            col = mixRGB(theme.wingInner, theme.wingOuter, Math.pow(radial, 0.85));
            col = mixRGB(col, theme.wingBorder, vein);
          }

          // Store local wing position in `pos`, and encode (wingSide, spanU, scale) in `bloom`
          builder.push(
            x, y, z,
            0, 1, 0,
            col[0], col[1], col[2],
            side, u * span, scale,
            0.0, // butterflies appear right at the beginning just like 00:00-00:01 in the video!
            bIdx * 0.21 + rand() * 0.05,
            groupType,
            1.35
          );
        }
      }
    }

    // Slender butterfly thorax, abdomen & 2 curved antennae
    for (let i = 0; i < 18; i++) {
      const t = (i / 17) * 2 - 1;
      const z = -t * 0.42 * scale;
      const col = theme.wingBorder;
      builder.push(
        0, 0.01 * scale, z,
        0, 1, 0,
        col[0] + 0.08, col[1] + 0.10, col[2] + 0.16,
        0, 0, scale,
        0.0,
        bIdx * 0.21,
        groupType,
        1.15
      );
    }
    for (const side of [-1, 1]) {
      for (let i = 1; i <= 7; i++) {
        const t = i / 7;
        const x = side * (0.04 + 0.15 * t * t) * scale;
        const y = (0.04 + 0.08 * t) * scale;
        const z = (-0.42 - 0.24 * t) * scale;
        builder.push(
          x, y, z,
          0, 1, 0,
          0.35, 0.55, 0.72,
          0, 0, scale,
          0.0,
          bIdx * 0.21,
          groupType,
          0.95
        );
      }
    }
  }
}

// ============================================================================
// 7. AMBIENT STARDUST & BUTTERFLY TRAIL SPARKLES
// ============================================================================
function buildSparkles(builder, theme, rand) {
  // 1) Delicate butterfly comet trail (280 pts) + 2) Soft falling winter snow (140 pts)
  const count = 420;
  for (let i = 0; i < count; i++) {
    const isTrail = i < 280;
    const angle = rand() * TAU;
    const r = isTrail ? 0.08 + rand() * 0.78 : 1.6 + rand() * 5.2;
    const y = (rand() - 0.5) * 9.5;
    const px = r * Math.cos(angle);
    const pz = r * Math.sin(angle);

    let c;
    if (isTrail) {
      const col = mixRGB(theme.sparkleA, theme.sparkleB, rand() * 0.25);
      c = mixRGB(col, [1, 1, 1], 0.3 * rand());
    } else {
      // Soft moonlight-tinted winter snowflakes
      c = mixRGB([0.82, 0.90, 1.0], [1.0, 0.96, 0.98], rand());
    }

    builder.push(
      px, y, pz,
      0, 1, 0,
      c[0], c[1], c[2],
      (rand() - 0.5) * 1.2, (rand() - 0.5) * 1.2, (rand() - 0.5) * 1.2,
      rand() * 0.35,
      rand(),
      20.0, // groupType 20 = trail sparkle (extra > 1) or winter snow (extra <= 1)
      isTrail ? 1.15 : 0.75
    );
  }
}

// ============================================================================
// MASTER BOUQUET ASSEMBLY
// ============================================================================
export function generateBouquetData(theme) {
  const rand = mulberry32(20260417);
  const builder = new PointCloudBuilder(135000);

  // Flower dome sits proudly ABOVE the paper wrapper cuff so every lily & rose is 100% visible!
  const domeCenter = [0.0, 0.88, 0.08];

  // 1. Folded paper wrapper (materializes first: 0.02 .. 0.36)
  buildPaper(builder, theme, rand);

  // 2. Satin ribbon bow & tails (0.20 .. 0.35)
  buildRibbon(builder, theme, rand);

  // 3. Sculpted Foliage Leaves tucked cleanly along the paper cuff & between flowers
  const leafCount = 26;
  for (let i = 0; i < leafCount; i++) {
    const a = (i / leafCount) * TAU + (rand() - 0.5) * 0.14;
    const isOuter = i % 3 !== 0;
    const elev = isOuter ? -0.05 + rand() * 0.28 : 0.28 + rand() * 0.35;
    const r0 = isOuter ? 1.48 + rand() * 0.32 : 0.96 + rand() * 0.42;
    const origin = [
      domeCenter[0] + r0 * Math.cos(elev) * Math.sin(a),
      domeCenter[1] + r0 * Math.sin(elev) * 0.58 - 0.22,
      domeCenter[2] + r0 * Math.cos(elev) * Math.cos(a),
    ];
    const axis = normalize3(
      Math.sin(a) * 0.90,
      0.38 + rand() * 0.32,
      Math.cos(a) * 0.90
    );
    const len = isOuter ? 0.92 + rand() * 0.32 : 0.68 + rand() * 0.22;
    const wid = len * (0.22 + rand() * 0.07);
    buildLeaf(builder, origin, axis, rand() * TAU, len, wid, theme, 0.25 + rand() * 0.12, rand);
  }

  // 4. 14 Lush Golden-Angle Spiral Roses across the 360° dome (0.32 .. 0.58)
  const roseSpecs = [
    // Front & hero roses nestled visibly between the Stargazer Lilies
    { az: -0.34, el: 0.48, dist: 1.56, size: 0.78, shadeIdx: 2 }, // Champagne cream near center-left
    { az: 0.44, el: 0.38, dist: 1.62, size: 0.80, shadeIdx: 1 },  // Blush peach center-right
    { az: -0.98, el: 0.30, dist: 1.66, size: 0.76, shadeIdx: 0 }, // Dusty rose left
    { az: 1.06, el: 0.32, dist: 1.64, size: 0.76, shadeIdx: 3 },  // Deep rose right
    { az: 0.02, el: 0.10, dist: 1.62, size: 0.74, shadeIdx: 0 },  // Lower front rose over rim
    { az: -0.58, el: 0.06, dist: 1.62, size: 0.72, shadeIdx: 2 }, // Lower front-left cream
    { az: 0.60, el: 0.08, dist: 1.62, size: 0.72, shadeIdx: 1 },  // Lower front-right blush
    // Upper crown & side-back roses for rich 360° orbit
    { az: 0.10, el: 1.05, dist: 1.48, size: 0.74, shadeIdx: 1 },
    { az: -1.55, el: 0.52, dist: 1.60, size: 0.74, shadeIdx: 2 },
    { az: 1.68, el: 0.54, dist: 1.58, size: 0.72, shadeIdx: 0 },
    { az: -2.25, el: 0.38, dist: 1.62, size: 0.76, shadeIdx: 3 },
    { az: 2.35, el: 0.42, dist: 1.60, size: 0.74, shadeIdx: 2 },
    { az: 3.10, el: 0.56, dist: 1.56, size: 0.78, shadeIdx: 0 },
    { az: -2.80, el: 0.86, dist: 1.50, size: 0.72, shadeIdx: 1 },
  ];

  roseSpecs.forEach((sp, idx) => {
    const ax = [
      Math.cos(sp.el) * Math.sin(sp.az),
      Math.sin(sp.el),
      Math.cos(sp.el) * Math.cos(sp.az),
    ];
    const origin = [
      domeCenter[0] + ax[0] * sp.dist,
      domeCenter[1] + ax[1] * sp.dist * 0.82,
      domeCenter[2] + ax[2] * sp.dist,
    ];
    const shade = theme.roses[sp.shadeIdx % theme.roses.length];
    buildRose(
      builder,
      origin,
      ax,
      idx * 1.17,
      sp.size,
      shade,
      0.32 + (idx / roseSpecs.length) * 0.18,
      rand
    );
  });

  // 5. 8 Iconic Stargazer Lilies blooming proudly above & facing outward! (0.44 .. 0.76)
  const lilySpecs = [
    // Front hero lilies (unmistakable Stargazer star silhouette facing viewer!)
    { az: 0.04, el: 0.52, dist: 1.78, scale: 1.26, spin: 0.24 },   // Center-front star hero
    { az: -0.76, el: 0.56, dist: 1.80, scale: 1.16, spin: 0.78 },  // Upper-left star
    { az: 0.82, el: 0.60, dist: 1.78, scale: 1.18, spin: -0.45 },  // Upper-right star
    { az: -0.34, el: 0.16, dist: 1.84, scale: 1.10, spin: 0.52 },  // Lower-front-left star
    { az: 0.46, el: 0.14, dist: 1.84, scale: 1.10, spin: -0.22 },  // Lower-front-right star
    // Top & back lilies for full 360° lushness
    { az: -1.62, el: 0.82, dist: 1.72, scale: 1.06, spin: 0.35 },
    { az: 1.78, el: 0.80, dist: 1.72, scale: 1.06, spin: -0.60 },
    { az: 3.05, el: 0.90, dist: 1.68, scale: 1.10, spin: 0.15 },
  ];

  lilySpecs.forEach((sp, idx) => {
    const ax = [
      Math.cos(sp.el) * Math.sin(sp.az),
      Math.sin(sp.el),
      Math.cos(sp.el) * Math.cos(sp.az),
    ];
    const origin = [
      domeCenter[0] + ax[0] * sp.dist,
      domeCenter[1] + ax[1] * sp.dist * 0.90,
      domeCenter[2] + ax[2] * sp.dist,
    ];
    buildLily(
      builder,
      origin,
      ax,
      sp.spin,
      sp.scale,
      theme,
      0.44 + (idx / lilySpecs.length) * 0.22,
      rand
    );
  });

  // 6. Baby's breath accents
  buildBabysBreath(builder, domeCenter, theme, rand);

  // 7. Articulated 3D Blue Morpho Butterflies (5 animated slots)
  buildButterflies(builder, theme, rand);

  // 8. Ambient stardust & butterfly sparkle particles
  buildSparkles(builder, theme, rand);

  return builder.finalize();
}
