/**
 * WebGL Two-Pass 3D ASCII Shader Renderer
 * Pass 1: Renders ~115,000 3D normal-shaded bouquet/butterfly/sparkle points with depth buffer into a screen-space ASCII grid FBO.
 * Pass 2: Maps each grid cell's depth-tested color & luminance onto a razor-sharp HiDPI monospace ASCII glyph atlas.
 */

const PASS1_VS = `
precision highp float;

attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec3 aCol;
attribute vec3 aBloom;
attribute vec4 aMeta; // x=delay, y=seed, z=groupType, w=extra

uniform mat4 uView;
uniform mat4 uProj;
uniform mat3 uNormalMat;
uniform float uTime;
uniform float uAssembly;
uniform float uDisperse;
uniform float uBloom;
uniform float uWind;
uniform float uBasePointSize;
uniform float uAspect;
uniform float uButterflyCount;
uniform vec3 uButterflyTarget;
uniform float uButterflyAttract;
uniform vec2 uPointerNDC;
uniform float uPointerActive;
uniform vec2 uPulseNDC;
uniform float uPulseAge;
uniform vec3 uSparkleColor;

varying vec3 vColor;
varying float vLum;

float smoothstep01(float e0, float e1, float x) {
  float t = clamp((x - e0) / (e1 - e0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

// Compute 3D orbital flight position for butterfly index idx (0..4) at time t
vec3 butterflyOrbit(float idx, float t) {
  float speed = 0.48 + idx * 0.095;
  float phase = idx * 1.32;
  float a = t * speed + phase;

  // Distinct, photogenic layered 3D flight rings framing the luxury crimson bouquet
  float radX = 1.95 + 0.45 * sin(a * 0.72 + idx) + idx * 0.24;
  float radZ = 2.00 + 0.42 * cos(a * 0.62 + idx) + idx * 0.16;
  float x = sin(a) * radX + 0.34 * sin(a * 2.0 + idx);
  float z = cos(a * 0.85) * radZ + 0.72;
  float yBase = 1.85 + (mod(idx, 3.0) - 1.0) * 0.65;
  float y = yBase + 0.72 * sin(a * 1.30 + idx * 1.7) + 0.24 * cos(a * 2.1);

  // During early intro (uAssembly < 0.85), butterfly #0 swoops gracefully across the forming stardust
  if (idx < 0.5 && uAssembly < 0.95) {
    float introT = clamp(uAssembly / 0.95, 0.0, 1.0);
    vec3 introPos = vec3(
      mix(2.6, 1.45, introT) + sin(introT * 6.28318) * 0.55,
      mix(0.45, 2.35, introT) + sin(introT * 3.14159) * 0.50,
      1.85 + cos(introT * 4.5) * 0.55
    );
    return mix(introPos, vec3(x, y, z), smoothstep01(0.55, 1.0, introT));
  }

  return vec3(x, y, z);
}

void main() {
  float delay = aMeta.x;
  float seed = aMeta.y;
  float groupType = aMeta.z;
  float extra = aMeta.w;

  vec3 pos = aPos;
  vec3 norm = aNorm;
  vec3 col = aCol;
  float pointScale = uBasePointSize * extra;
  float emissiveBoost = 0.0;

  // =========================================================================
  // CASE A: ARTICULATED 3D BUTTERFLIES (1-by-1 smooth magical reveal up to 5!)
  // =========================================================================
  if (groupType >= 9.5 && groupType < 19.5) {
    float bIdx = floor(groupType - 10.0 + 0.5);
    float bfReveal = smoothstep01(bIdx, bIdx + 0.85, uButterflyCount);
    if (bfReveal <= 0.01) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vColor = vec3(0.0);
      vLum = 0.0;
      return;
    }

    // Flap left/right wings around body spine & smoothly unfurl on entrance
    float wingSide = aBloom.x;
    float flapFreq = 8.8 + bIdx * 1.15;
    float flap = sin(uTime * flapFreq + bIdx * 2.3) * 0.82 + 0.16;
    vec3 localP = pos * (0.25 + 0.75 * bfReveal);
    if (abs(wingSide) > 0.5) {
      float cf = cos(flap);
      float sf = sin(flap);
      localP.x = localP.x * cf;
      localP.y = localP.y + abs(localP.x) * sf;
      norm = normalize(vec3(-wingSide * sf, cf, 0.08));
    }

    // Flight center + velocity tangent for natural heading & banking
    vec3 pNow = butterflyOrbit(bIdx, uTime);
    vec3 pNext = butterflyOrbit(bIdx, uTime + 0.06);

    // Smoothly rise out of the glowing heart of the bouquet when first materializing!
    vec3 spawnHeart = vec3(0.0, 1.15, 0.45);
    pNow = mix(spawnHeart, pNow, bfReveal);
    pNext = mix(spawnHeart + vec3(0.0, 0.25, 0.1), pNext, bfReveal);

    // Gently attract butterfly 0 toward clicked target
    if (bIdx < 0.5 && uButterflyAttract > 0.01) {
      pNow = mix(pNow, uButterflyTarget, uButterflyAttract * 0.72);
      pNext = mix(pNext, uButterflyTarget + vec3(0.05, 0.04, 0.02), uButterflyAttract * 0.72);
    }

    vec3 fwd = normalize(pNext - pNow + vec3(0.0001, 0.0, 0.0001));
    vec3 upRef = vec3(0.0, 1.0, 0.0);
    vec3 right = normalize(cross(fwd, upRef));
    vec3 up = cross(right, fwd);

    float bank = sin(uTime * 1.4 + bIdx * 2.0) * 0.25;
    vec3 bRight = right * cos(bank) + up * sin(bank);
    vec3 bUp = -right * sin(bank) + up * cos(bank);

    pos = pNow + bRight * localP.x + bUp * localP.y - fwd * localP.z;
    norm = normalize(bRight * norm.x + bUp * norm.y - fwd * norm.z);

    // Golden-iridescent shimmer + luminous birth flash as each butterfly emerges 1-by-1!
    float birthFlash = (1.0 - bfReveal) * 0.75;
    float irid = 0.20 + 0.30 * abs(sin(flap * 1.4 + seed * 6.0));
    col = mix(col * (1.10 + irid), vec3(1.0, 0.94, 0.78), birthFlash * 0.65);
    emissiveBoost = 0.28 + birthFlash * 0.45;
    pointScale = max(pointScale, uBasePointSize * 1.32);

  // =========================================================================
  // CASE B: FLOATING STARDUST & BUTTERFLY TRAIL SPARKLES (groupType 20)
  // =========================================================================
  } else if (groupType >= 19.5) {
    float tShift = uTime * (0.35 + seed * 0.45) + seed * 6.28318;
    float orbitAng = uTime * (0.22 + seed * 0.18);
    float ca = cos(orbitAng);
    float sa = sin(orbitAng);

    // Subtle butterfly comet trail + gentle winter snowfall
    if (extra > 1.05) {
      float lag = seed * 1.65;
      vec3 trailCenter = butterflyOrbit(0.0, max(0.0, uTime - lag));
      vec3 spread = aBloom * (0.06 + lag * 0.28);
      pos = trailCenter + spread;
      float fade = pow(1.0 - lag / 1.65, 1.35);
      col *= (0.45 + 0.75 * fade);
      emissiveBoost = -0.22 + 0.35 * fade;
    } else {
      // Soft falling winter snowflakes drifting slowly downward
      float fallSpeed = 0.22 + seed * 0.26;
      float snowY = 4.6 - mod(uTime * fallSpeed + seed * 9.5, 9.2);
      float swayX = sin(uTime * (0.55 + seed * 0.4) + seed * 18.0) * 0.42;
      float swayZ = cos(uTime * (0.48 + seed * 0.35) + seed * 12.0) * 0.35;
      pos = vec3(pos.x + swayX, snowY, pos.z + swayZ);
      emissiveBoost = -0.32;
    }

    float twinkle = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (2.2 + seed * 3.5) + seed * 42.0), 2.0);
    if (extra > 1.05 && twinkle < 0.38 && uAssembly > 0.85 && uDisperse < 0.1) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vColor = vec3(0.0);
      vLum = 0.0;
      return;
    }
    col *= (0.62 + 0.44 * twinkle);
    pointScale = 1.0;

  // =========================================================================
  // CASE C: MAIN BOUQUET (PAPER, RIBBON, ROSES, LILIES, FOLIAGE)
  // =========================================================================
  } else {
    // 1. Interactive Bloom Openness
    pos += aBloom * uBloom;

    // 2. Organic Wind Breeze Sway
    float swayWeight = smoothstep01(-2.4, 2.2, pos.y);
    float breezePhase = uTime * 1.55 + pos.x * 0.7 + pos.z * 0.55 + seed * 1.2;
    vec3 windOffset = vec3(
      sin(breezePhase) * 0.065,
      cos(breezePhase * 0.85) * 0.025,
      cos(breezePhase * 1.1) * 0.055
    ) * uWind * swayWeight;
    pos += windOffset;

    // 3. Slow, Cool, Romantic Swirling Particle Assembly + Disperse Mode
    float startT = delay * 0.62;
    float prog = smoothstep01(startT, startT + 0.36, uAssembly);
    // Ultra-silky quartic ease-out so every petal settles into place like slow-motion magic!
    float invP = 1.0 - prog;
    float ease = 1.0 - invP * invP * invP * invP;
    float scatter = (1.0 - ease) + uDisperse * 1.18;

    if (scatter > 0.0008) {
      float spin = scatter * (2.6 + seed * 3.8);
      float cs = cos(spin);
      float sn = sin(spin);
      vec2 rotXZ = vec2(pos.x * cs - pos.z * sn, pos.x * sn + pos.z * cs);

      // Slow, graceful winter stardust stream curving in from upper-right & depth (keeps left lyrics crisp!)
      vec3 streamDir = vec3(
        3.2 * scatter * scatter + (seed - 0.5) * 2.6 * scatter,
        (fract(seed * 13.7) - 0.35) * 3.0 * scatter + sin(scatter * 4.2 + seed * 10.0) * 0.42 * scatter,
        (fract(seed * 29.3) - 0.35) * 3.2 * scatter
      );
      pos = vec3(rotXZ.x, pos.y, rotXZ.y) * (1.0 + scatter * 0.55) + streamDir;

      // Soft luminous starlight flare as each petal crystallizes into shape
      float lockFlash = exp(-pow((prog - 0.88) / 0.09, 2.0)) * (1.0 - uDisperse);
      float dustMix = clamp(scatter * 0.62 + lockFlash * 0.32, 0.0, 0.78);
      col = mix(col, mix(uSparkleColor, vec3(1.0, 0.84, 0.94), 0.45), dustMix);
      emissiveBoost += lockFlash * 0.28 - scatter * 0.25;
      // Keep scattered dust delicate & starry (never a heavy solid block!)
      pointScale *= mix(1.0, 0.42, clamp(scatter * 1.35, 0.0, 1.0));
    }
  }

  // Transform to View & Clip Space
  vec4 viewPos = uView * vec4(pos, 1.0);
  vec4 clipPos = uProj * viewPos;

  // 4. Interactive Cursor Hover & Click-Bloom Ripple (applied smoothly in 3D!)
  if (groupType < 19.5 && clipPos.w > 0.1) {
    vec2 ndc = clipPos.xy / clipPos.w;

    // Gentle hover touch ripple
    if (uPointerActive > 0.5) {
      vec2 diff = (ndc - uPointerNDC) * vec2(uAspect, 1.0);
      float dist = length(diff);
      float hoverMask = exp(-dist * dist * 24.0);
      if (hoverMask > 0.01) {
        vec3 push = (aBloom * 1.35 + norm * 0.18) * hoverMask * 0.65;
        pos += push;
        col = mix(col, vec3(1.0, 0.96, 0.98), hoverMask * 0.22);
        emissiveBoost += hoverMask * 0.22;
        viewPos = uView * vec4(pos, 1.0);
        clipPos = uProj * viewPos;
      }
    }

    // Expanding Click Bloom Wave
    if (uPulseAge >= 0.0 && uPulseAge < 2.2) {
      vec2 pDiff = (ndc - uPulseNDC) * vec2(uAspect, 1.0);
      float pDist = length(pDiff);
      float radius = uPulseAge * 0.62;
      float ring = exp(-pow((pDist - radius) / 0.11, 2.0)) * exp(-uPulseAge * 1.45);
      if (ring > 0.01) {
        pos += (aBloom * 1.85 + norm * 0.26) * ring * 0.85;
        col = mix(col, mix(uSparkleColor, vec3(1.0, 0.95, 0.85), 0.5), ring * 0.55);
        emissiveBoost += ring * 0.45;
        viewPos = uView * vec4(pos, 1.0);
        clipPos = uProj * viewPos;
      }
    }
  }

  gl_Position = clipPos;

  // Perspective-adaptive point size so zooming in close stays 100% solid with zero gaps!
  float depth = max(1.8, -viewPos.z);
  gl_PointSize = clamp(pointScale * (10.5 / depth), 1.0, 5.0);

  // 5. Three-Point Botanical Studio Lighting in View Space
  vec3 N = normalize(uNormalMat * norm);
  vec3 V = normalize(-viewPos.xyz);

  vec3 Lkey = normalize(vec3(0.38, 0.72, 0.78));
  vec3 Lfill = normalize(vec3(-0.70, 0.28, 0.52));
  vec3 Lrim = normalize(vec3(0.0, 0.55, -0.82));

  // Two-sided soft luminous botanical wrap lighting (keeps paper & rose folds velvety and vivid!)
  float keyNdotL = dot(N, Lkey);
  float keyWrap = max(0.0, (abs(keyNdotL) * 0.52 + max(keyNdotL, 0.0) * 0.48 + 0.36) / 1.36);
  float fillWrap = max(0.0, (abs(dot(N, Lfill)) + 0.32) / 1.32);
  float rim = pow(1.0 - abs(dot(N, V)), 2.0) * max(0.30, dot(N, Lrim) * 0.5 + 0.5);

  vec3 H = normalize(Lkey + V);
  float spec = pow(max(abs(dot(N, H)), 0.0), 18.0) * 0.26;

  float lightIntensity = 0.40 + 0.58 * keyWrap + 0.18 * fillWrap + 0.22 * rim + max(0.0, emissiveBoost);
  vec3 litColor = col * lightIntensity + vec3(spec) * (0.34 + 0.66 * col);

  // Rich vibrance preservation (keeps sakura pinks, magenta veins & champagne roses deeply saturated)
  vColor = clamp(litColor, 0.0, 1.0);

  // Perceived luminance -> drives ASCII glyph density
  float luma = dot(vColor, vec3(0.299, 0.587, 0.114));
  if (groupType >= 19.5) {
    // Delicate sparkle & snowfall glyph range (. , : + *)
    vLum = clamp(0.16 + luma * 0.36 + emissiveBoost * 0.22, 0.12, 0.52);
  } else if (emissiveBoost < -0.05) {
    // Delicate starry dust while assembling / dispersing
    vLum = clamp(0.14 + luma * 0.42, 0.10, 0.54);
  } else {
    vLum = clamp(0.24 + luma * 0.76 + max(0.0, emissiveBoost) * 0.20, 0.22, 1.0);
  }
}
`;

const PASS1_FS = `
precision highp float;

varying vec3 vColor;
varying float vLum;

void main() {
  // Slight circular rounding on large macro-zoom points for smoother silhouettes
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.34) discard;
  gl_FragColor = vec4(vColor, vLum);
}
`;

const PASS2_VS = `
precision highp float;

attribute vec2 aQuad;
varying vec2 vUv;

void main() {
  vUv = aQuad * 0.5 + 0.5;
  gl_Position = vec4(aQuad, 0.0, 1.0);
}
`;

const PASS2_FS = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uSceneTex;
uniform sampler2D uGlyphTex;
uniform vec2 uGridSize;
uniform float uGlyphCount;
uniform vec3 uBgGlowColor;

void main() {
  // Determine integer ASCII grid cell & local UV inside that cell
  vec2 gridCoord = vUv * uGridSize;
  vec2 cellIndex = floor(gridCoord);
  vec2 cellLocal = fract(gridCoord);
  vec2 cellUV = (cellIndex + 0.5) / uGridSize;

  vec4 cell = texture2D(uSceneTex, cellUV);

  // Deep obsidian backdrop with ultra-subtle centered ambient studio halo
  vec2 centered = vUv - vec2(0.5, 0.54);
  float halo = exp(-dot(centered, centered) * 4.2) * 0.038;
  vec3 bg = uBgGlowColor * halo;

  if (cell.a < 0.04) {
    // Whisper-soft neighbor bloom around very bright sparkles/butterflies
    vec2 px = 1.0 / uGridSize;
    vec4 n1 = texture2D(uSceneTex, cellUV + vec2(px.x, 0.0));
    vec4 n2 = texture2D(uSceneTex, cellUV - vec2(px.x, 0.0));
    vec4 n3 = texture2D(uSceneTex, cellUV + vec2(0.0, px.y));
    vec4 n4 = texture2D(uSceneTex, cellUV - vec2(0.0, px.y));
    vec3 glow = (n1.rgb * n1.a + n2.rgb * n2.a + n3.rgb * n3.a + n4.rgb * n4.a) * 0.025;
    gl_FragColor = vec4(bg + glow, 1.0);
    return;
  }

  // Pick monospace ASCII character from luminance ramp
  float density = clamp((cell.a - 0.05) / 0.95, 0.0, 0.999);
  float glyphIdx = floor(density * uGlyphCount);

  // Flip Y inside character cell because HTML canvas draws top-down
  vec2 glyphUV = vec2((glyphIdx + cellLocal.x) / uGlyphCount, 1.0 - cellLocal.y);
  float mask = texture2D(uGlyphTex, glyphUV).a;

  // Lush pixel-ASCII shading (matches reference video's velvety shaded mosaic!):
  // Solid bouquet cells get a rich tinted cell fill + bright crisp ASCII glyph on top;
  // sparse low-alpha sparkles stay crisp over pure black.
  float solidFill = smoothstep(0.24, 0.56, cell.a) * 0.36;
  vec3 cellBase = bg + cell.rgb * solidFill;
  vec3 charCol = min(vec3(1.0), cell.rgb * (1.02 + 0.22 * density));
  vec3 finalCol = mix(cellBase, charCol, mask);

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

// Minimal 4x4 Matrix Math Helpers
function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let zlen = Math.hypot(zx, zy, zz) || 1;
  zx /= zlen; zy /= zlen; zz /= zlen;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  let xlen = Math.hypot(xx, xy, xz) || 1;
  xx /= xlen; xy /= xlen; xz /= xlen;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

function mat3FromMat4(m) {
  return new Float32Array([
    m[0], m[1], m[2],
    m[4], m[5], m[6],
    m[8], m[9], m[10],
  ]);
}

export class AsciiBouquetRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      throw new Error('WebGL tidak didukung pada browser ini.');
    }
    this.gl = gl;

    // Compile shader programs
    this.prog1 = this._createProgram(PASS1_VS, PASS1_FS);
    this.prog2 = this._createProgram(PASS2_VS, PASS2_FS);

    // Cache Pass 1 locations
    this.p1 = {
      aPos: gl.getAttribLocation(this.prog1, 'aPos'),
      aNorm: gl.getAttribLocation(this.prog1, 'aNorm'),
      aCol: gl.getAttribLocation(this.prog1, 'aCol'),
      aBloom: gl.getAttribLocation(this.prog1, 'aBloom'),
      aMeta: gl.getAttribLocation(this.prog1, 'aMeta'),
      uView: gl.getUniformLocation(this.prog1, 'uView'),
      uProj: gl.getUniformLocation(this.prog1, 'uProj'),
      uNormalMat: gl.getUniformLocation(this.prog1, 'uNormalMat'),
      uTime: gl.getUniformLocation(this.prog1, 'uTime'),
      uAssembly: gl.getUniformLocation(this.prog1, 'uAssembly'),
      uDisperse: gl.getUniformLocation(this.prog1, 'uDisperse'),
      uBloom: gl.getUniformLocation(this.prog1, 'uBloom'),
      uWind: gl.getUniformLocation(this.prog1, 'uWind'),
      uBasePointSize: gl.getUniformLocation(this.prog1, 'uBasePointSize'),
      uAspect: gl.getUniformLocation(this.prog1, 'uAspect'),
      uButterflyCount: gl.getUniformLocation(this.prog1, 'uButterflyCount'),
      uButterflyTarget: gl.getUniformLocation(this.prog1, 'uButterflyTarget'),
      uButterflyAttract: gl.getUniformLocation(this.prog1, 'uButterflyAttract'),
      uPointerNDC: gl.getUniformLocation(this.prog1, 'uPointerNDC'),
      uPointerActive: gl.getUniformLocation(this.prog1, 'uPointerActive'),
      uPulseNDC: gl.getUniformLocation(this.prog1, 'uPulseNDC'),
      uPulseAge: gl.getUniformLocation(this.prog1, 'uPulseAge'),
      uSparkleColor: gl.getUniformLocation(this.prog1, 'uSparkleColor'),
    };

    // Cache Pass 2 locations
    this.p2 = {
      aQuad: gl.getAttribLocation(this.prog2, 'aQuad'),
      uSceneTex: gl.getUniformLocation(this.prog2, 'uSceneTex'),
      uGlyphTex: gl.getUniformLocation(this.prog2, 'uGlyphTex'),
      uGridSize: gl.getUniformLocation(this.prog2, 'uGridSize'),
      uGlyphCount: gl.getUniformLocation(this.prog2, 'uGlyphCount'),
      uBgGlowColor: gl.getUniformLocation(this.prog2, 'uBgGlowColor'),
    };

    // Create geometry buffers
    this.bufPos = gl.createBuffer();
    this.bufNorm = gl.createBuffer();
    this.bufCol = gl.createBuffer();
    this.bufBloom = gl.createBuffer();
    this.bufMeta = gl.createBuffer();
    this.pointCount = 0;

    // Full-screen quad buffer
    this.bufQuad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufQuad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    // FBO resources
    this.fbo = gl.createFramebuffer();
    this.sceneTex = gl.createTexture();
    this.depthBuf = gl.createRenderbuffer();
    this.glyphTex = gl.createTexture();
    this.glyphCount = 13;

    this.cols = 200;
    this.rows = 130;
    this.cellW = 4;
    this.cellH = 6;
    this.fontSize = 7;
    this.charset = ' .,:;+=*#%@';

    this.buildGlyphAtlas(this.charset, this.cellW, this.cellH, this.fontSize);
  }

  _compileShader(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Shader compile error: ' + log);
    }
    return sh;
  }

  _createProgram(vsSrc, fsSrc) {
    const gl = this.gl;
    const vs = this._compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = this._compileShader(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog);
      throw new Error('Program link error: ' + log);
    }
    return prog;
  }

  /**
   * Uploads the generated bouquet point cloud to GPU buffers.
   */
  uploadBouquet(data) {
    const gl = this.gl;
    this.pointCount = data.count;

    const upload = (buf, arr) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    };

    upload(this.bufPos, data.pos);
    upload(this.bufNorm, data.norm);
    upload(this.bufCol, data.col);
    upload(this.bufBloom, data.bloom);
    upload(this.bufMeta, data.meta);
  }

  /**
   * Generates a crisp supersampled monospace ASCII glyph strip texture.
   */
  buildGlyphAtlas(chars, cellW, cellH, fontSize) {
    this.charset = chars;
    this.cellW = cellW;
    this.cellH = cellH;
    this.fontSize = fontSize;

    const glyphs = Array.from(chars);
    this.glyphCount = glyphs.length;

    const scale = 3; // 3x supersampling for razor-sharp ASCII edges
    const cw = cellW * scale;
    const ch = cellH * scale;

    const off = document.createElement('canvas');
    off.width = cw * glyphs.length;
    off.height = ch;

    const ctx = off.getContext('2d');
    ctx.clearRect(0, 0, off.width, off.height);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${fontSize * scale}px "JetBrains Mono", "Fira Code", Consolas, "Courier New", monospace`;

    for (let i = 0; i < glyphs.length; i++) {
      ctx.fillText(glyphs[i], i * cw + cw * 0.5, ch * 0.53);
    }

    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.glyphTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.resize(this.canvas.clientWidth || window.innerWidth, this.canvas.clientHeight || window.innerHeight);
  }

  resize(cssWidth, cssHeight) {
    const gl = this.gl;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(cssWidth * dpr));
    const h = Math.max(1, Math.floor(cssHeight * dpr));

    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    const cols = Math.max(48, Math.floor(cssWidth / this.cellW));
    const rows = Math.max(36, Math.floor(cssHeight / this.cellH));

    if (cols !== this.cols || rows !== this.rows || !this._fboReady) {
      this.cols = cols;
      this.rows = rows;
      this._fboReady = true;

      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        cols,
        rows,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

      gl.bindRenderbuffer(gl.RENDERBUFFER, this.depthBuf);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, cols, rows);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        this.sceneTex,
        0
      );
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.RENDERBUFFER,
        this.depthBuf
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  }

  render(state) {
    if (!this.pointCount) return;
    const gl = this.gl;

    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const proj = mat4Perspective((42 * Math.PI) / 180, aspect, 0.25, 45.0);

    // Spherical orbit camera around bouquet stem axis, with screen-space horizontal framing offset
    const r = state.camDist;
    const yaw = state.camYaw;
    const pitch = state.camPitch;
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const shift = state.camTargetX || 0.0;
    const target = [rx * shift, state.camTargetY, rz * shift];
    const eye = [
      rx * shift + r * Math.cos(pitch) * Math.sin(yaw),
      state.camTargetY + r * Math.sin(pitch),
      rz * shift + r * Math.cos(pitch) * Math.cos(yaw),
    ];

    const view = mat4LookAt(eye, target, [0, 1, 0]);
    const normalMat = mat3FromMat4(view);

    // -----------------------------------------------------------------------
    // PASS 1: Render 3D point cloud into low-res ASCII Grid FBO
    // -----------------------------------------------------------------------
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.cols, this.rows);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.prog1);

    const bindAttr = (buf, loc, size) => {
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };

    bindAttr(this.bufPos, this.p1.aPos, 3);
    bindAttr(this.bufNorm, this.p1.aNorm, 3);
    bindAttr(this.bufCol, this.p1.aCol, 3);
    bindAttr(this.bufBloom, this.p1.aBloom, 3);
    bindAttr(this.bufMeta, this.p1.aMeta, 4);

    // Base point size adapts gently to grid resolution so petals stay rich & hole-free
    const resFactor = clampBasePoint(this.cols, this.rows);

    gl.uniformMatrix4fv(this.p1.uView, false, view);
    gl.uniformMatrix4fv(this.p1.uProj, false, proj);
    gl.uniformMatrix3fv(this.p1.uNormalMat, false, normalMat);
    gl.uniform1f(this.p1.uTime, state.time);
    gl.uniform1f(this.p1.uAssembly, state.assembly);
    gl.uniform1f(this.p1.uDisperse, state.disperse);
    gl.uniform1f(this.p1.uBloom, state.bloom);
    gl.uniform1f(this.p1.uWind, state.wind);
    gl.uniform1f(this.p1.uBasePointSize, resFactor);
    gl.uniform1f(this.p1.uAspect, aspect);
    gl.uniform1f(this.p1.uButterflyCount, state.butterflyCount);
    gl.uniform3fv(this.p1.uButterflyTarget, state.butterflyTarget);
    gl.uniform1f(this.p1.uButterflyAttract, state.butterflyAttract);
    gl.uniform2fv(this.p1.uPointerNDC, state.pointerNDC);
    gl.uniform1f(this.p1.uPointerActive, state.pointerActive ? 1.0 : 0.0);
    gl.uniform2fv(this.p1.uPulseNDC, state.pulseNDC);
    gl.uniform1f(this.p1.uPulseAge, state.pulseAge);
    gl.uniform3fv(this.p1.uSparkleColor, state.sparkleColor);

    gl.drawArrays(gl.POINTS, 0, this.pointCount);

    // Disable Pass 1 attributes cleanly
    if (this.p1.aNorm >= 0) gl.disableVertexAttribArray(this.p1.aNorm);
    if (this.p1.aCol >= 0) gl.disableVertexAttribArray(this.p1.aCol);
    if (this.p1.aBloom >= 0) gl.disableVertexAttribArray(this.p1.aBloom);
    if (this.p1.aMeta >= 0) gl.disableVertexAttribArray(this.p1.aMeta);

    // -----------------------------------------------------------------------
    // PASS 2: Full-Screen HiDPI ASCII Character Rasterization
    // -----------------------------------------------------------------------
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST);

    gl.useProgram(this.prog2);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufQuad);
    gl.enableVertexAttribArray(this.p2.aQuad);
    gl.vertexAttribPointer(this.p2.aQuad, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
    gl.uniform1i(this.p2.uSceneTex, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.glyphTex);
    gl.uniform1i(this.p2.uGlyphTex, 1);

    gl.uniform2f(this.p2.uGridSize, this.cols, this.rows);
    gl.uniform1f(this.p2.uGlyphCount, this.glyphCount);
    gl.uniform3fv(this.p2.uBgGlowColor, state.bgGlowColor);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  captureDataURL() {
    return this.canvas.toDataURL('image/png');
  }
}

function clampBasePoint(cols, rows) {
  const diag = Math.hypot(cols, rows);
  return Math.max(1.35, Math.min(2.65, diag / 128.0));
}
