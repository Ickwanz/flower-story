/**
 * Main Application Controller
 * - Opening Click Screen -> Plays real MP3 "Merry Christmas, I Miss You"
 * - Left Column: Word-by-word lyrics synced to audio.getCurrentTime()
 * - Right-Center Column: 5-Chapter Animated ASCII Love Story with word-by-word caption
 *   and a SINGLE gated "Next →" button that unlocks only after every word & scene beat finishes!
 * - Chapter 6 Finale: Full Unobstructed Interactive 3D ASCII Flower Bouquet + "still together ♡" couple!
 */

import { THEMES, CHARSETS, RESOLUTIONS } from './themes.js';
import { generateBouquetData } from './bouquet.js';
import { AsciiBouquetRenderer } from './renderer.js';
import { FloralAudio } from './audio.js';
import { CodeStream } from './codeStream.js';
import { RomanticLyrics } from './lyrics.js';
import { StoryCanvasRenderer, STORY_CHAPTERS } from './storyCanvas.js';

const bouquetCanvas = document.getElementById('stage');
const storyCanvas = document.getElementById('storyCanvas');
const renderer = new AsciiBouquetRenderer(bouquetCanvas);
const storyRenderer = new StoryCanvasRenderer(storyCanvas);
const audio = new FloralAudio();
const codeStream = new CodeStream(document.getElementById('codeBody'));
const lyrics = new RomanticLyrics(
  document.getElementById('lyricsPrev'),
  document.getElementById('lyricsActive'),
  document.getElementById('lyricsProgress')
);

const params = new URLSearchParams(window.location.search);
// Royal Crimson Red is now the signature default bouquet!
const initialThemeId = THEMES[params.get('theme')] ? params.get('theme') : 'crimson';
let currentTheme = THEMES[initialThemeId];
let currentCharset = CHARSETS.classic;
let currentRes = RESOLUTIONS.fine;

// Deeply meaningful, calm, neat romantic whispers displayed cleanly on the RIGHT side in Finale
const FINALE_WHISPERS = [
  'Di antara ramainya dunia yang selalu terburu-buru, bersamamu adalah satu-satunya tempat yang terasa tenang untuk pulang.',
  'Kita memang sama-sama baru belajar mencintai, tapi justru karena dimulai dari nol bareng kamu, semuanya terasa jauh lebih berarti.',
  'Bunga merah ini mungkin cuma susunan kode di layar… tapi rasa syukurku karena memilikimu selalu nyata, setiap hari.',
  'Kalau suatu hari langkah kita terasa berat, ingat saja: kita nggak harus sempurna, cukup tetap saling menggenggam dan jalani prosesnya.',
  'Merry Christmas, sayang. Terima kasih sudah memilih bertahan, dan tetap di sini bersamaku sampai hari ini. ♡',
];

const state = {
  started: false,
  chapterIdx: 0, // 0..4 = Story chapters, 5 = 3D Bouquet Finale
  sceneTime: 0,
  chapterFade: 0,
  chapterUnlockSec: 5.5,
  nextUnlocked: false,

  time: 0,
  assembly: 0.0,
  assemblySpeed: 0.105, // Luxurious ~9.5s slow crimson spiral bloom!
  introActive: true,
  disperse: 0.0,
  disperseTarget: 0.0,
  bloom: -0.26,
  bloomTarget: 0.18,
  wind: 1.0,
  autoOrbit: true,

  // Camera spherical orbit
  camYaw: -0.82,
  camYawTarget: -0.08,
  camPitch: 0.08,
  camPitchTarget: 0.22,
  camDist: 15.2,
  camDistTarget: 12.0,
  camTargetX: 0.0,
  camTargetXDesired: 0.0,
  camTargetY: -0.34,
  camTargetYDesired: -0.34,

  // Butterflies appear 1-by-1 up to 5 butterflies!
  butterflyCount: 0.0,
  butterflyTargetCount: 5,
  butterflyAutoSpawn: true,
  lastWholeButterflies: 0,
  butterflyTarget: [0.0, 1.8, 1.6],
  butterflyAttract: 0.0,

  // Calm finale whispers rotation
  whisperIdx: 0,
  whisperElapsed: 0,

  pointerNDC: [0, 0],
  pointerActive: false,
  pulseNDC: [0, 0],
  pulseAge: 99.0,

  sparkleColor: currentTheme.sparkleA,
  bgGlowColor: currentTheme.paperLight,
  pointCount: 0,
};

// ============================================================================
// WORD-BY-WORD STORY NARRATION + SINGLE GATED NEXT BUTTON
// ============================================================================
const storyTagEl = document.getElementById('storyTag');
const storyTextEl = document.getElementById('storyText');
const btnNext = document.getElementById('btnNextChapter');
const nextFill = document.getElementById('nextFill');
const nextLabel = document.getElementById('nextLabel');

function escapeText(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderStoryWords(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const perWordDelay = 0.18; // Smooth romantic pacing per word
  storyTextEl.innerHTML = words
    .map((w, i) => {
      const delay = (0.35 + i * perWordDelay).toFixed(2);
      return `<span class="story-word" style="animation-delay:${delay}s">${escapeText(w)}</span>`;
    })
    .join(' ');

  // Total time until the very last word finishes animating in (0.35 + N*0.18 + 0.62s)
  return 0.35 + Math.max(0, words.length - 1) * perWordDelay + 0.65;
}

function lockNextButton() {
  state.nextUnlocked = false;
  btnNext.disabled = true;
  btnNext.setAttribute('aria-disabled', 'true');
  btnNext.classList.remove('ready');
  nextFill.style.width = '0%';
  nextLabel.textContent = 'Membaca cerita...';
}

function unlockNextButton() {
  if (state.nextUnlocked) return;
  state.nextUnlocked = true;
  const ch = STORY_CHAPTERS[state.chapterIdx];
  btnNext.disabled = false;
  btnNext.setAttribute('aria-disabled', 'false');
  btnNext.classList.add('ready');
  nextFill.style.width = '100%';
  nextLabel.textContent = (ch && ch.nextLabel) || 'Next →';
}

function goToChapter(idx) {
  const clamped = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, idx));
  state.chapterIdx = clamped;
  state.sceneTime = 0;
  state.chapterFade = 0;

  const ch = STORY_CHAPTERS[clamped];

  if (clamped === 5) {
    // FINALE: Reveal the Full Interactive 3D ASCII Flower Bouquet!
    document.body.classList.remove('mode-intro', 'mode-story');
    document.body.classList.add('mode-bouquet');
    startBouquetSlowReveal();
  } else {
    document.body.classList.remove('mode-intro', 'mode-bouquet');
    document.body.classList.add('mode-story');

    storyTagEl.textContent = ch.tag;
    const wordsTotalSec = renderStoryWords(ch.caption);
    // Gate unlocks ONLY after BOTH every single word has appeared AND the key scene moment completes!
    state.chapterUnlockSec = Math.max(wordsTotalSec, ch.minReadySec || 0);
    lockNextButton();
  }
}

const whisperLineEl = document.getElementById('whisperLine');
const bfCountEl = document.getElementById('bfCount');

function getWhisperList() {
  if (giftMsg) {
    return [FINALE_WHISPERS[0], giftMsg, ...FINALE_WHISPERS.slice(1)];
  }
  return FINALE_WHISPERS;
}

function renderFinaleWhisper(idx) {
  if (!whisperLineEl) return;
  const list = getWhisperList();
  const text = list[idx % list.length];
  const words = text.split(/\s+/).filter(Boolean);
  whisperLineEl.innerHTML = words
    .map((w, i) => {
      const delay = (0.18 + i * 0.20).toFixed(2);
      return `<span class="whisper-word" style="animation-delay:${delay}s">${escapeText(w)}</span>`;
    })
    .join(' ');
}

function startBouquetSlowReveal() {
  state.assembly = 0.0;
  state.introActive = true;
  state.disperseTarget = 0.0;
  state.bloom = -0.28;
  state.camYaw = -0.82;
  state.camYawTarget = -0.08;
  state.camPitch = 0.08;
  state.camPitchTarget = 0.22;
  const dist = getBaseCameraDist();
  state.camDist = dist + 3.6;
  state.camDistTarget = dist;
  syncLayoutCameraOffset(false);
  state.camTargetX = state.camTargetXDesired;
  state.camTargetY = state.camTargetYDesired;

  // Stage butterflies 1-by-1 gracefully up to 5 butterflies!
  state.butterflyCount = 0.0;
  state.butterflyTargetCount = 5;
  state.butterflyAutoSpawn = true;
  state.lastWholeButterflies = 0;
  if (bfCountEl) bfCountEl.textContent = '0/5';

  // Start calm romantic finale whispers cleanly
  state.whisperIdx = 0;
  state.whisperElapsed = 0;
  renderFinaleWhisper(0);
}

// Click-to-Begin Opening Curtain (Direct Visit OR Gift Letter Flow!)
const startOverlay = document.getElementById('startOverlay');
const directStartCard = document.getElementById('directStartCard');
const giftLetterWrap = document.getElementById('giftLetterWrap');
const envelopeStage = document.getElementById('envelopeStage');
const letterOpened = document.getElementById('letterOpened');

async function launchStoryAndMusic() {
  if (state.started) return;
  state.started = true;
  startOverlay.classList.add('hidden');

  const ok = await audio.start(true);
  syncAudioUI(ok);
  goToChapter(0);
}

function openGiftEnvelopeView() {
  envelopeStage.hidden = true;
  letterOpened.hidden = false;
  // Gentle chime when opening the sealed letter!
  audio._initChimeCtx();
  audio.enabled = true;
  audio.playBloomChime(0.62);
  audio.enabled = false;
}

function configureOpeningMode(forceGiftPreview = false) {
  const hasGift = forceGiftPreview || Boolean(giftTo || giftMsg);
  if (hasGift) {
    directStartCard.hidden = true;
    giftLetterWrap.hidden = false;
    envelopeStage.hidden = false;
    letterOpened.hidden = true;

    const recipient = giftTo || 'Someone Special';
    const sender = giftFrom ? `From: ${giftFrom}` : '';
    const message =
      giftMsg ||
      'Di antara semua hari yang pernah aku lewati, bertemu dan berjalan pelan-pelan bersamamu tetap jadi hal terindah. Buka cerita kecil ini ya 🤍';

    document.getElementById('envRecipient').textContent = recipient;
    document.getElementById('envFrom').textContent = sender;
    document.getElementById('letterToName').textContent = `For ${recipient}`;
    document.getElementById('letterMessageBody').textContent = message;
    document.getElementById('letterFromSign').textContent = giftFrom
      ? `— ${giftFrom} ♡`
      : '— always yours ♡';
  } else {
    directStartCard.hidden = false;
    giftLetterWrap.hidden = true;
  }
}

document.getElementById('btnStartStory').addEventListener('click', launchStoryAndMusic);
document.getElementById('btnStartFromGift').addEventListener('click', launchStoryAndMusic);
document.getElementById('btnOpenEnvelope').addEventListener('click', openGiftEnvelopeView);
document.getElementById('btnOpenEnvelopeCta').addEventListener('click', openGiftEnvelopeView);
document.getElementById('btnOpenEnvelope').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openGiftEnvelopeView();
  }
});

// Single Gated Next Button
btnNext.addEventListener('click', () => {
  if (!state.nextUnlocked || state.chapterIdx >= 5) return;
  audio.playBloomChime(0.55);
  goToChapter(state.chapterIdx + 1);
});

document.getElementById('btnReplayStory').addEventListener('click', () => {
  audio.resetSong();
  if (!audio.isPlaying()) {
    audio.start(true).then((ok) => syncAudioUI(ok));
  }
  lyrics.reset();
  goToChapter(0);
  showToast('↺ Memutar ulang cerita dari Bab 1');
});

// ============================================================================
// AUDIO UI SYNC
// ============================================================================
const btnAudio = document.getElementById('btnAudio');
const audioStatus = document.getElementById('audioStatus');

function syncAudioUI(playing) {
  btnAudio.classList.toggle('playing', playing);
  if (audioStatus) {
    audioStatus.textContent = playing ? '• Playing' : '• Paused';
  }
}

btnAudio.addEventListener('click', async (e) => {
  e.stopPropagation();
  const on = await audio.toggle();
  syncAudioUI(on);
  showToast(on ? '🎵 Merry Christmas, I Miss You' : '🔇 Musik dijeda');
});

document.getElementById('mp3Input').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  audio.loadUserMp3File(file);
  syncAudioUI(true);
  showToast(`🎵 Memutar: ${file.name}`);
});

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

  if (!silent) showToast(`Tema: ${theme.name}`);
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
// GIFT DEDICATION / URL PARAMS (?to=...&from=...&msg=...&theme=...)
// ============================================================================
let giftTo = params.get('to') || '';
let giftFrom = params.get('from') || '';
let giftMsg = params.get('msg') || '';

function renderDedication() {
  const toEl = document.getElementById('dedicationTo');
  const sig = document.getElementById('codeSignature');
  const signEl = document.querySelector('.whisper-sign');
  if (giftTo) {
    toEl.innerHTML = `For <strong>${escapeText(giftTo)}</strong>`;
    sig.textContent = `for ${giftTo.toLowerCase()} // merry_christmas.py`;
  } else {
    toEl.innerHTML = '';
    sig.textContent = 'flower.ascii — parametric_bouquet.py';
  }
  if (signEl) {
    signEl.textContent = giftFrom ? `— ${giftFrom} ♡` : '— always yours ♡';
  }
  lyrics.setCustomMessage(giftMsg);
}

let toastTimer = null;
function showToast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

// ============================================================================
// UNOBSTRUCTED FULL-BOUQUET RESPONSIVE FRAMING
// ============================================================================
function getBaseCameraDist() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);
  if (w >= 960) return 11.5;
  if (aspect < 0.72) return 16.4; // Tall portrait smartphones (e.g. 390x844)
  if (aspect < 0.90) return 14.6;
  return 12.6;
}

function syncLayoutCameraOffset(resetDist = false) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);
  const codeOpen = !document.getElementById('codeTerminal').classList.contains('collapsed');
  const drawerOpen = document.getElementById('drawerPanel').classList.contains('open');

  if (resetDist) {
    state.camDistTarget = getBaseCameraDist();
  }

  const macroT = Math.max(0, Math.min(1, (8.6 - state.camDistTarget) / 5.0));

  // Symmetrical 3-column Finale on desktop; lifted cleanly above bottom couple + note on portrait phones!
  let baseX = 0.0;
  let baseY = w >= 860 ? -0.36 : aspect < 0.72 ? -0.78 : -0.46;

  if (codeOpen) baseY -= 0.72;
  else if (drawerOpen) baseY -= 0.34;

  state.camTargetXDesired = baseX * (1.0 - macroT);
  state.camTargetYDesired = baseY + macroT * (1.52 - baseY);
}

// ============================================================================
// POINTER / TOUCH ORBIT, ZOOM, HOVER & CLICK-TO-BLOOM (ACTIVE IN FINALE)
// ============================================================================
let isDragging = false;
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
  const rect = bouquetCanvas.getBoundingClientRect();
  const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  const ny = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
  return [nx, ny];
}

function triggerFlowerTap(clientX, clientY) {
  if (state.chapterIdx !== 5) return;
  const [nx, ny] = clientToNDC(clientX, clientY);
  state.pulseNDC = [nx, ny];
  state.pulseAge = 0.0;

  state.butterflyTarget = [nx * 2.2 - state.camTargetX, ny * 2.0 + 0.8, 1.85];
  state.butterflyAttract = 1.0;

  state.bloom = Math.min(1.1, state.bloomTarget + 0.16);
  audio.playBloomChime((nx + 1) * 0.5);
  dismissHint();
}

bouquetCanvas.addEventListener('pointerdown', (e) => {
  if (state.chapterIdx !== 5) return;
  state.introActive = false;
  bouquetCanvas.setPointerCapture(e.pointerId);
  activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activeTouches.size === 1) {
    isDragging = true;
    lastPointerPos = { x: e.clientX, y: e.clientY };
    dragDistance = 0;
  } else if (activeTouches.size === 2) {
    isDragging = false;
    const pts = Array.from(activeTouches.values());
    lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }
});

bouquetCanvas.addEventListener('pointermove', (e) => {
  if (state.chapterIdx !== 5) return;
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
      state.camDistTarget = Math.max(2.9, Math.min(16.0, state.camDistTarget + delta));
      syncLayoutCameraOffset(false);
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
  if (activeTouches.has(e.pointerId)) activeTouches.delete(e.pointerId);
  if (activeTouches.size < 2) lastPinchDist = 0;
  if (isDragging && activeTouches.size === 0) {
    isDragging = false;
    if (dragDistance < 8) triggerFlowerTap(e.clientX, e.clientY);
  }
}

bouquetCanvas.addEventListener('pointerup', handlePointerUp);
bouquetCanvas.addEventListener('pointercancel', handlePointerUp);
bouquetCanvas.addEventListener('pointerleave', () => {
  state.pointerActive = false;
});

bouquetCanvas.addEventListener(
  'wheel',
  (e) => {
    if (state.chapterIdx !== 5) return;
    e.preventDefault();
    state.introActive = false;
    const factor = e.deltaY * 0.0048;
    state.camDistTarget = Math.max(2.9, Math.min(16.0, state.camDistTarget + factor));
    syncLayoutCameraOffset(false);
    dismissHint();
  },
  { passive: false }
);

bouquetCanvas.addEventListener('dblclick', () => {
  if (state.chapterIdx === 5) summonButterfly();
});

// ============================================================================
// BOUQUET CONTROLS
// ============================================================================
function replayBouquetBloom() {
  startBouquetSlowReveal();
  document.getElementById('btnDisperse').classList.remove('active');
  codeStream.reset();
  audio.playDisperse(false);
  showToast('✨ Mekar ulang buket bunga...');
}

function toggleDisperse() {
  state.disperseTarget = state.disperseTarget > 0.5 ? 0.0 : 1.0;
  const active = state.disperseTarget > 0.5;
  document.getElementById('btnDisperse').classList.toggle('active', active);
  audio.playDisperse(active);
  showToast(active ? 'Partikel dihamburkan 💫' : 'Buket dirakit kembali 🌸');
}

function summonButterfly() {
  state.butterflyAutoSpawn = false;
  const cur = Math.round(state.butterflyTargetCount);
  const next = cur >= 5 ? 1 : cur + 1;
  state.butterflyTargetCount = next;
  state.butterflyCount = next;
  state.lastWholeButterflies = next;
  if (bfCountEl) bfCountEl.textContent = `${next}/5`;
  audio.playButterflyFlutter();
  showToast(`🦋 ${next} Kupu-kupu terbang`);
}

document.getElementById('btnReplay').addEventListener('click', replayBouquetBloom);
document.getElementById('btnDisperse').addEventListener('click', toggleDisperse);
document.getElementById('btnButterfly').addEventListener('click', summonButterfly);

document.getElementById('btnDrawer').addEventListener('click', (e) => {
  const drawer = document.getElementById('drawerPanel');
  const open = drawer.classList.toggle('open');
  e.currentTarget.classList.toggle('active', open);
  syncLayoutCameraOffset(false);
});

document.getElementById('btnOrbit').addEventListener('click', (e) => {
  state.autoOrbit = !state.autoOrbit;
  e.currentTarget.classList.toggle('active', state.autoOrbit);
});

document.getElementById('bloomSlider').addEventListener('input', (e) => {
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
  syncLayoutCameraOffset(false);
});

document.getElementById('btnSnapshot').addEventListener('click', () => {
  const url = state.chapterIdx === 5 ? renderer.captureDataURL() : storyCanvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `merry-christmas-story-${state.chapterIdx + 1}.png`;
  a.click();
  showToast('📸 Gambar PNG tersimpan!');
});

function setCinemaMode(on) {
  document.body.classList.toggle('cinema-mode', on);
}

document.getElementById('btnCinema').addEventListener('click', () => setCinemaMode(true));
document.getElementById('btnRestoreUI').addEventListener('click', () => setCinemaMode(false));

// Gift Modal
const giftModal = document.getElementById('giftModal');
const inputTo = document.getElementById('inputTo');
const inputFrom = document.getElementById('inputFrom');
const inputMsg = document.getElementById('inputMsg');

function openGiftModal() {
  inputTo.value = giftTo;
  inputFrom.value = giftFrom;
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
  if (inputFrom.value.trim()) url.searchParams.set('from', inputFrom.value.trim());
  else url.searchParams.delete('from');
  if (inputMsg.value.trim()) url.searchParams.set('msg', inputMsg.value.trim());
  else url.searchParams.delete('msg');
  return url.toString();
}

document.getElementById('btnGift').addEventListener('click', openGiftModal);
document.getElementById('btnCloseModal').addEventListener('click', closeGiftModal);
giftModal.addEventListener('click', (e) => {
  if (e.target === giftModal) closeGiftModal();
});

document.getElementById('btnPreviewGift').addEventListener('click', () => {
  giftTo = inputTo.value.trim();
  giftFrom = inputFrom.value.trim();
  giftMsg = inputMsg.value.trim();
  renderDedication();
  window.history.replaceState({}, '', buildShareURL());
  closeGiftModal();

  // Reset cleanly back to the sealed "For You" Envelope so the sender can preview exactly what their partner sees!
  audio.stop();
  syncAudioUI(false);
  state.started = false;
  document.body.classList.remove('mode-story', 'mode-bouquet');
  document.body.classList.add('mode-intro');
  configureOpeningMode(true);
  startOverlay.classList.remove('hidden');
});

document.getElementById('btnApplyGift').addEventListener('click', () => {
  giftTo = inputTo.value.trim();
  giftFrom = inputFrom.value.trim();
  giftMsg = inputMsg.value.trim();
  renderDedication();
  window.history.replaceState({}, '', buildShareURL());
  closeGiftModal();
  showToast('✉ Ucapan gift tersimpan!');
});

document.getElementById('btnCopyShare').addEventListener('click', async () => {
  giftTo = inputTo.value.trim();
  giftFrom = inputFrom.value.trim();
  giftMsg = inputMsg.value.trim();
  renderDedication();
  const shareUrl = buildShareURL();
  window.history.replaceState({}, '', shareUrl);
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast('🔗 Link Gift "For You" berhasil disalin!');
  } catch {
    showToast('Salin URL dari address bar browser kamu 🔗');
  }
});

// Keyboard shortcuts (respects gated Next button!)
window.addEventListener('keydown', (e) => {
  if (giftModal.classList.contains('open')) {
    if (e.key === 'Escape') closeGiftModal();
    return;
  }
  if (!state.started && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    document.getElementById('btnStartStory').click();
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'h') setCinemaMode(!document.body.classList.contains('cinema-mode'));
  else if (k === 'r' && state.chapterIdx === 5) replayBouquetBloom();
  else if (k === ' ' && state.chapterIdx === 5) {
    e.preventDefault();
    toggleDisperse();
  } else if ((k === 'arrowright' || k === 'enter') && state.started && state.chapterIdx < 5 && state.nextUnlocked) {
    btnNext.click();
  } else if (k === 'b' && state.chapterIdx === 5) summonButterfly();
  else if (k === 'c') document.getElementById('btnCodeToggle').click();
  else if (k === 'm') btnAudio.click();
});

function handleResize() {
  renderer.resize(window.innerWidth, window.innerHeight);
  storyRenderer.resize();
  syncLayoutCameraOffset(state.time < 0.2);
}
window.addEventListener('resize', handleResize);

// ============================================================================
// INITIALIZE & START 60FPS MASTER RENDER LOOP
// ============================================================================
buildThemeSwatches();
renderDedication();
configureOpeningMode(false);
applyTheme(currentTheme.id, true);
syncLayoutCameraOffset(true);
handleResize();

let lastTime = performance.now();
let fpsFrames = 0;
let fpsAccum = 0;
const statsEl = document.getElementById('pointStats');

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.time += dt;

  if (state.started) {
    state.sceneTime += dt;
    state.chapterFade = Math.min(1.0, state.chapterFade + dt * 1.15);

    const songT = audio.getCurrentTime();
    const playing = audio.isPlaying();

    // Update left-side word-by-word lyrics synced to REAL MP3!
    lyrics.update(dt, songT, playing);

    // Update single gated Next button progress during Chapters 1–5
    if (state.chapterIdx < 5 && !state.nextUnlocked) {
      const pct = Math.min(100, (state.sceneTime / Math.max(0.1, state.chapterUnlockSec)) * 100);
      nextFill.style.width = `${pct.toFixed(1)}%`;
      if (state.sceneTime >= state.chapterUnlockSec) {
        unlockNextButton();
      }
    }

    // Render 2D Interactive ASCII Story Stage
    storyRenderer.render(state.chapterIdx, state.sceneTime, state.time, state.chapterFade);

    // Render 3D WebGL ASCII Flower Bouquet when Chapter 6 Finale is active!
    if (state.chapterIdx === 5) {
      if (state.assembly < 1.0) {
        state.assembly = Math.min(1.0, state.assembly + dt * state.assemblySpeed);
        if (state.assembly >= 1.0) state.introActive = false;
      }

      const camDamp = state.introActive ? Math.min(1, dt * 1.15) : Math.min(1, dt * 6.8);
      const bloomDamp = state.introActive ? Math.min(1, dt * 0.55) : Math.min(1, dt * 4.5);

      state.disperse += (state.disperseTarget - state.disperse) * Math.min(1, dt * 3.6);
      state.bloom += (state.bloomTarget - state.bloom) * bloomDamp;
      state.butterflyAttract = Math.max(0, state.butterflyAttract - dt * 0.25);

      if (state.pulseAge < 3.0) state.pulseAge += dt;

      // Magical 1-by-1 butterfly entrance up to 5 butterflies (~2.2s per butterfly)!
      if (state.butterflyAutoSpawn && state.butterflyCount < state.butterflyTargetCount) {
        // First butterfly glides in as soon as the bouquet starts forming; each next enters gently
        const spawnRate = state.butterflyCount < 1.0 ? 0.55 : 0.42;
        state.butterflyCount = Math.min(state.butterflyTargetCount, state.butterflyCount + dt * spawnRate);
        const whole = Math.min(5, Math.ceil(Math.max(0, state.butterflyCount - 0.15)));
        if (whole > state.lastWholeButterflies) {
          state.lastWholeButterflies = whole;
          if (bfCountEl) bfCountEl.textContent = `${whole}/5`;
          if (whole > 1) audio.playBloomChime(0.3 + whole * 0.12);
        }
      }

      // Rotate calm, heart-touching romantic whispers every 6.8 seconds
      state.whisperElapsed += dt;
      if (state.whisperElapsed >= 6.8) {
        state.whisperElapsed = 0;
        state.whisperIdx++;
        renderFinaleWhisper(state.whisperIdx);
      }

      if (state.autoOrbit && !isDragging && state.assembly > 0.72) {
        state.camYawTarget += dt * 0.15;
      }

      state.camYaw += (state.camYawTarget - state.camYaw) * camDamp;
      state.camPitch += (state.camPitchTarget - state.camPitch) * camDamp;
      state.camDist += (state.camDistTarget - state.camDist) * camDamp;
      state.camTargetX += (state.camTargetXDesired - state.camTargetX) * Math.min(1, dt * 5.5);
      state.camTargetY += (state.camTargetYDesired - state.camTargetY) * Math.min(1, dt * 5.5);

      renderer.render(state);
    }

    if (!document.getElementById('codeTerminal').classList.contains('collapsed')) {
      codeStream.update(dt);
    }
  } else {
    storyRenderer.render(0, 0, state.time, 0.22);
  }

  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    const fps = Math.round(fpsFrames / fpsAccum);
    const ptsK = (state.pointCount / 1000).toFixed(0);
    if (statsEl) {
      statsEl.textContent = `${ptsK}k pts • ${renderer.cols}×${renderer.rows} ASCII • ${fps} FPS`;
    }
    fpsFrames = 0;
    fpsAccum = 0;
  }

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
