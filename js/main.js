/**
 * Main Application Controller
 * Handles 3D orbit/zoom/touch controls, interactive petal ripple & bloom burst,
 * themes, ASCII modes, URL gift note sharing, live code stream, and Web Audio chimes.
 */

import { THEMES, CHARSETS, RESOLUTIONS } from './themes.js';
import { generateBouquetData } from './bouquet.js';
import { AsciiBouquetRenderer } from './renderer.js';
import { FloralAudio } from './audio.js';
import { CodeStream } from './codeStream.js';

const canvas = document.getElementById('stage');
const renderer = new AsciiBouquetRenderer(canvas);
const audio = new FloralAudio();
const codeStream = new CodeStream(document.getElementById('codeBody'));

// Read optional URL gift parameters (?to=...&msg=...&theme=...)
const params = new URLSearchParams(window.location.search);
const initialThemeId = THEMES[params.get('theme')] ? params.get('theme') : 'blush';
let currentTheme = THEMES[initialThemeId];
let currentCharset = CHARSETS.classic;
let currentRes = RESOLUTIONS.fine;

// Interactive Scene State
const state = {
  time: 0,
  assembly: 0.0, // Starts at 0 for cinematic swirling intro just like the video!
  assemblySpeed: 0.27, // ~3.7 seconds full lush assembly
  disperse: 0.0,
  disperseTarget: 0.0,
  bloom: 0.16,
  bloomTarget: 0.16,
  wind: 1.0,
  autoOrbit: true,

  // Camera spherical orbit (frames entire bouquet + satin bow + bottom skirt cleanly!)
  camYaw: -0.10,
  camYawTarget: -0.10,
  camPitch: 0.20,
  camPitchTarget: 0.20,
  camDist: 12.0,
  camDistTarget: 12.0,
  camTargetX: 0.0,
  camTargetY: -1.10,
  camTargetYDesired: -1.10,

  // Butterflies
  butterflyCount: 2,
  butterflyTarget: [0.0, 1.4, 1.5],
  butterflyAttract: 0.0,

  // Pointer & Click Bloom Wave
  pointerNDC: [0, 0],
  pointerActive: false,
  pulseNDC: [0, 0],
  pulseAge: 99.0,

  // Colors synced from theme
  sparkleColor: currentTheme.sparkleA,
  bgGlowColor: currentTheme.paperLight,

  // Stats
  pointCount: 0,
};

// ============================================================================
// THEME & BOUQUET LOADING
// ============================================================================
function applyTheme(themeId, silent = false) {
  const theme = THEMES[themeId] || THEMES.blush;
  currentTheme = theme;
  document.documentElement.style.setProperty('--accent', theme.accent);
  document.documentElement.style.setProperty('--accent-soft', theme.accentSoft);
  state.sparkleColor = theme.sparkleA;
  state.bgGlowColor = theme.paperLight;

  const data = generateBouquetData(theme);
  renderer.uploadBouquet(data);
  state.pointCount = data.count;

  document.querySelectorAll('.swatch').forEach((el) => {
    el.classList.toggle('active', el.dataset.theme === theme.id);
  });

  if (!silent) {
    showToast(`Tema: ${theme.name}`);
  }
}

function buildThemeSwatches() {
  const wrap = document.getElementById('themeSwatches');
  wrap.innerHTML = '';
  Object.values(THEMES).forEach((t) => {
    const btn = document.createElement('button');
    btn.className = 'swatch' + (t.id === currentTheme.id ? ' active' : '');
    btn.dataset.theme = t.id;
    btn.title = t.name;
    btn.style.background = t.dot;
    btn.style.setProperty('--swatch-color', t.dot);
    btn.addEventListener('click', () => {
      applyTheme(t.id);
      audio.playBloomChime(0.6);
    });
    wrap.appendChild(btn);
  });
}

// ============================================================================
// GIFT DEDICATION / URL PARAMS
// ============================================================================
let giftTo = params.get('to') || '';
let giftMsg = params.get('msg') || '';

function renderDedication() {
  const el = document.getElementById('dedicationDisplay');
  const sig = document.getElementById('codeSignature');
  if (giftTo || giftMsg) {
    const who = giftTo ? `<strong>To: ${escapeText(giftTo)}</strong>` : '';
    const sep = giftTo && giftMsg ? ' — ' : '';
    const msg = giftMsg ? escapeText(giftMsg) : '';
    el.innerHTML = `${who}${sep}${msg}`;
    sig.textContent = giftTo
      ? `for ${giftTo.toLowerCase()} // parametric_bouquet.py`
      : 'flower.ascii — parametric_bouquet.py';
  } else {
    el.textContent = 'Drag putar 360° • Scroll zoom makro • Klik bunga untuk mekar';
    sig.textContent = 'flower.ascii — parametric_bouquet.py';
  }
}

function escapeText(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ============================================================================
// TOAST HELPER
// ============================================================================
let toastTimer = null;
function showToast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

// ============================================================================
// POINTER / TOUCH ORBIT, ZOOM, HOVER & CLICK-TO-BLOOM
// ============================================================================
let isDragging = false;
let pointerDownPos = { x: 0, y: 0 };
let lastPointerPos = { x: 0, y: 0 };
let dragDistance = 0;
let activeTouches = new Map();
let lastPinchDist = 0;
let hintDismissed = false;

function dismissHint() {
  if (hintDismissed) return;
  hintDismissed = true;
  const pill = document.getElementById('hintPill');
  if (pill) pill.classList.add('faded');
}

function clientToNDC(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  const ny = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
  return [nx, ny];
}

function triggerFlowerTap(clientX, clientY) {
  const [nx, ny] = clientToNDC(clientX, clientY);
  state.pulseNDC = [nx, ny];
  state.pulseAge = 0.0;

  // Gently beckon butterfly #0 toward tapped flower region
  state.butterflyTarget = [nx * 2.2, ny * 2.0 + 0.6, 1.75];
  state.butterflyAttract = 1.0;

  // Subtle momentary bloom breathing impulse
  const boosted = Math.min(1.1, state.bloomTarget + 0.14);
  state.bloom = boosted;

  audio.playBloomChime((nx + 1) * 0.5);
  dismissHint();
}

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activeTouches.size === 1) {
    isDragging = true;
    pointerDownPos = { x: e.clientX, y: e.clientY };
    lastPointerPos = { x: e.clientX, y: e.clientY };
    dragDistance = 0;
  } else if (activeTouches.size === 2) {
    isDragging = false;
    const pts = Array.from(activeTouches.values());
    lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }
});

canvas.addEventListener('pointermove', (e) => {
  const [nx, ny] = clientToNDC(e.clientX, e.clientY);
  state.pointerNDC = [nx, ny];
  state.pointerActive = true;

  if (activeTouches.has(e.pointerId)) {
    activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  if (activeTouches.size === 2) {
    const pts = Array.from(activeTouches.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (lastPinchDist > 0) {
      const delta = (lastPinchDist - dist) * 0.022;
      state.camDistTarget = Math.max(2.9, Math.min(14.0, state.camDistTarget + delta));
    }
    lastPinchDist = dist;
    dismissHint();
    return;
  }

  if (!isDragging) return;
  const dx = e.clientX - lastPointerPos.x;
  const dy = e.clientY - lastPointerPos.y;
  lastPointerPos = { x: e.clientX, y: e.clientY };
  dragDistance += Math.hypot(dx, dy);

  if (dragDistance > 5) {
    state.camYawTarget -= dx * 0.0075;
    state.camPitchTarget = Math.max(-0.55, Math.min(1.22, state.camPitchTarget + dy * 0.0065));
    dismissHint();
  }
});

function handlePointerUp(e) {
  if (activeTouches.has(e.pointerId)) {
    activeTouches.delete(e.pointerId);
  }
  if (activeTouches.size < 2) {
    lastPinchDist = 0;
  }
  if (isDragging && activeTouches.size === 0) {
    isDragging = false;
    if (dragDistance < 8) {
      triggerFlowerTap(e.clientX, e.clientY);
    }
  }
}

canvas.addEventListener('pointerup', handlePointerUp);
canvas.addEventListener('pointercancel', handlePointerUp);
canvas.addEventListener('pointerleave', () => {
  state.pointerActive = false;
});

// Mouse wheel smooth macro zoom
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const factor = e.deltaY * 0.0048;
    state.camDistTarget = Math.max(2.9, Math.min(15.0, state.camDistTarget + factor));
    syncLayoutCameraOffset();
    dismissHint();
  },
  { passive: false }
);

// Double-click summons a butterfly or resets view
canvas.addEventListener('dblclick', () => {
  summonButterfly();
});

// ============================================================================
// UI CONTROLS WIRING
// ============================================================================
function replayAssembly() {
  state.assembly = 0.0;
  state.disperseTarget = 0.0;
  document.getElementById('btnDisperse').classList.remove('active');
  codeStream.reset();
  audio.playDisperse(false);
  showToast('Merakit ulang buket dari partikel ASCII ✨');
}

function toggleDisperse() {
  state.disperseTarget = state.disperseTarget > 0.5 ? 0.0 : 1.0;
  const active = state.disperseTarget > 0.5;
  document.getElementById('btnDisperse').classList.toggle('active', active);
  audio.playDisperse(active);
  showToast(active ? 'Partikel dihamburkan 💫' : 'Buket dirakit kembali 🌸');
}

function summonButterfly() {
  state.butterflyCount = state.butterflyCount >= 5 ? 1 : state.butterflyCount + 1;
  document.getElementById('bfCount').textContent = String(state.butterflyCount);
  audio.playButterflyFlutter();
  showToast(`🦋 ${state.butterflyCount} Kupu-kupu aktif`);
}

function syncLayoutCameraOffset() {
  const codeHidden = document.getElementById('codeTerminal').classList.contains('collapsed');
  const macroT = Math.max(0, Math.min(1, (9.5 - state.camDistTarget) / 5.4));
  // Keep entire bouquet (lilies to satin bow & flared skirt) cleanly visible above bottom panel;
  // when zooming macro, dive straight into the Stargazer Lilies & Spiral Roses!
  const baseOffset = codeHidden ? -0.35 : -1.15;
  state.camTargetYDesired = baseOffset + macroT * (1.58 - baseOffset);
}

document.getElementById('btnReplay').addEventListener('click', replayAssembly);
document.getElementById('btnDisperse').addEventListener('click', toggleDisperse);
document.getElementById('btnButterfly').addEventListener('click', summonButterfly);

document.getElementById('btnOrbit').addEventListener('click', (e) => {
  state.autoOrbit = !state.autoOrbit;
  e.currentTarget.classList.toggle('active', state.autoOrbit);
});

const bloomSlider = document.getElementById('bloomSlider');
bloomSlider.addEventListener('input', (e) => {
  state.bloomTarget = parseFloat(e.target.value);
});

document.getElementById('charsetSelect').addEventListener('change', (e) => {
  currentCharset = CHARSETS[e.target.value] || CHARSETS.classic;
  renderer.buildGlyphAtlas(
    currentCharset.chars,
    currentRes.cellW,
    currentRes.cellH,
    currentRes.fontSize
  );
  showToast(`Gaya ASCII: ${currentCharset.name}`);
});

document.getElementById('resSelect').addEventListener('change', (e) => {
  currentRes = RESOLUTIONS[e.target.value] || RESOLUTIONS.fine;
  renderer.buildGlyphAtlas(
    currentCharset.chars,
    currentRes.cellW,
    currentRes.cellH,
    currentRes.fontSize
  );
  showToast(`Resolusi: ${currentRes.name}`);
});

document.getElementById('btnCodeToggle').addEventListener('click', (e) => {
  const term = document.getElementById('codeTerminal');
  const collapsed = term.classList.toggle('collapsed');
  e.currentTarget.classList.toggle('active', !collapsed);
  syncLayoutCameraOffset();
});

document.getElementById('btnAudio').addEventListener('click', (e) => {
  const on = audio.toggle();
  e.currentTarget.classList.toggle('active', on);
  document.getElementById('audioLabel').textContent = on ? 'Sound On' : 'Sound';
  showToast(on ? '🎵 Musik ambient & chime aktif' : '🔇 Suara dimatikan');
});

document.getElementById('btnSnapshot').addEventListener('click', () => {
  const url = renderer.captureDataURL();
  const a = document.createElement('a');
  a.href = url;
  a.download = `ascii-bouquet-${currentTheme.id}.png`;
  a.click();
  showToast('📸 Gambar PNG tersimpan!');
});

function setCinemaMode(on) {
  document.body.classList.toggle('cinema-mode', on);
}

document.getElementById('btnCinema').addEventListener('click', () => setCinemaMode(true));
document.getElementById('btnRestoreUI').addEventListener('click', () => setCinemaMode(false));

// Gift Note Modal
const giftModal = document.getElementById('giftModal');
const inputTo = document.getElementById('inputTo');
const inputMsg = document.getElementById('inputMsg');

function openGiftModal() {
  inputTo.value = giftTo;
  inputMsg.value = giftMsg;
  giftModal.classList.add('open');
  giftModal.setAttribute('aria-hidden', 'false');
}

function closeGiftModal() {
  giftModal.classList.remove('open');
  giftModal.setAttribute('aria-hidden', 'true');
}

function buildShareURL() {
  const url = new URL(window.location.href);
  url.searchParams.set('theme', currentTheme.id);
  if (inputTo.value.trim()) url.searchParams.set('to', inputTo.value.trim());
  else url.searchParams.delete('to');
  if (inputMsg.value.trim()) url.searchParams.set('msg', inputMsg.value.trim());
  else url.searchParams.delete('msg');
  return url.toString();
}

document.getElementById('btnGift').addEventListener('click', openGiftModal);
document.getElementById('btnCloseModal').addEventListener('click', closeGiftModal);
giftModal.addEventListener('click', (e) => {
  if (e.target === giftModal) closeGiftModal();
});

document.getElementById('btnApplyGift').addEventListener('click', () => {
  giftTo = inputTo.value.trim();
  giftMsg = inputMsg.value.trim();
  renderDedication();
  const shareUrl = buildShareURL();
  window.history.replaceState({}, '', shareUrl);
  closeGiftModal();
  showToast('💐 Kartu ucapan dipasang!');
});

document.getElementById('btnCopyShare').addEventListener('click', async () => {
  giftTo = inputTo.value.trim();
  giftMsg = inputMsg.value.trim();
  renderDedication();
  const shareUrl = buildShareURL();
  window.history.replaceState({}, '', shareUrl);
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast('🔗 Link personal berhasil disalin!');
  } catch {
    showToast('Salin URL dari address bar browser kamu 🔗');
  }
});

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (giftModal.classList.contains('open')) {
    if (e.key === 'Escape') closeGiftModal();
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'h') setCinemaMode(!document.body.classList.contains('cinema-mode'));
  else if (k === 'r') replayAssembly();
  else if (k === ' ') {
    e.preventDefault();
    toggleDisperse();
  } else if (k === 'b') summonButterfly();
  else if (k === 'c') document.getElementById('btnCodeToggle').click();
  else if (k === 'm') document.getElementById('btnAudio').click();
});

// Resize Listener
function handleResize() {
  renderer.resize(window.innerWidth, window.innerHeight);
  // Adjust default zoom distance slightly for narrow/square/portrait viewports so full bouquet + bow fit with breathing room
  if (window.innerWidth < 800 && state.time < 0.2) {
    state.camDistTarget = 13.4;
    state.camDist = 13.4;
  }
}
window.addEventListener('resize', handleResize);

// ============================================================================
// INITIALIZE & START 60FPS RENDER LOOP
// ============================================================================
buildThemeSwatches();
renderDedication();
applyTheme(currentTheme.id, true);
syncLayoutCameraOffset();
handleResize();

let lastTime = performance.now();
let fpsFrames = 0;
let fpsAccum = 0;
const statsEl = document.getElementById('pointStats');

setTimeout(() => {
  dismissHint();
}, 7500);

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  state.time += dt;

  // Smooth cinematic particle assembly (0 -> 1)
  if (state.assembly < 1.0) {
    state.assembly = Math.min(1.0, state.assembly + dt * state.assemblySpeed);
  }

  // Smooth parameter interpolation
  state.disperse += (state.disperseTarget - state.disperse) * Math.min(1, dt * 4.5);
  state.bloom += (state.bloomTarget - state.bloom) * Math.min(1, dt * 5.0);
  state.butterflyAttract = Math.max(0, state.butterflyAttract - dt * 0.28);

  if (state.pulseAge < 3.0) {
    state.pulseAge += dt;
  }

  // Gentle auto-orbit when user isn't dragging
  if (state.autoOrbit && !isDragging) {
    state.camYawTarget += dt * 0.22;
  }

  // Smoothly dampen camera motion
  const damp = Math.min(1, dt * 7.5);
  state.camYaw += (state.camYawTarget - state.camYaw) * damp;
  state.camPitch += (state.camPitchTarget - state.camPitch) * damp;
  state.camDist += (state.camDistTarget - state.camDist) * damp;
  state.camTargetY += (state.camTargetYDesired - state.camTargetY) * damp;

  // Render WebGL ASCII scene
  renderer.render(state);

  // Advance live code stream
  codeStream.update(dt);

  // Update FPS & point count badge twice per second
  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    const fps = Math.round(fpsFrames / fpsAccum);
    const ptsK = (state.pointCount / 1000).toFixed(0);
    statsEl.textContent = `${ptsK}k pts • ${renderer.cols}×${renderer.rows} ASCII • ${fps} FPS`;
    fpsFrames = 0;
    fpsAccum = 0;
  }

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
