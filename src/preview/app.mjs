import { renderAt } from '../main/renderer.mjs';
import {
  TOTAL_DURATION,
  FPS_DEFAULT,
  SCENES,
  getTimelineState,
} from '../beat/timeline.mjs';

const params = new URLSearchParams(window.location.search);
const isHeadless = params.get('headless') === '1';
const initialFpsParam = Number(params.get('fps'));
const initialTimeParam = Number(params.get('t'));

let currentFps = initialFpsParam === 60 ? 60 : (FPS_DEFAULT || 30);
let currentTime = Number.isFinite(initialTimeParam)
  ? Math.max(0, Math.min(TOTAL_DURATION, initialTimeParam))
  : 0;
let isPlaying = false;
let rafId = null;

// Playback clock anchors
let playStartTimelineT = 0;
let playStartPerfMs = 0;

// Web Audio sync state
let audioMod = null;
let audioCtx = null;
let audioBuffer = null;
let audioSource = null;
let audioStartCtxTime = 0;
let audioBuildPromise = null;

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

window.__GEMINI_FILM__ = {
  renderAt,
  TOTAL_DURATION,
  FPS_DEFAULT,
  SCENES,
  getTimelineState,
};

window.renderFrameAt = (t) => {
  const c = document.getElementById('stage');
  const context = c.getContext('2d');
  renderAt(context, t, { fps: currentFps });
  return true;
};

if (isHeadless) {
  document.body.classList.add('headless');
}

const btnPlay = document.getElementById('btn-play');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnFps = document.getElementById('btn-fps');
const sceneSelect = document.getElementById('scene-select');
const scrubWrap = document.getElementById('scrub-wrap');
const scrubFill = document.getElementById('scrub-fill');
const scrubThumb = document.getElementById('scrub-thumb');
const scrubTicks = document.getElementById('scrub-ticks');
const readoutTime = document.getElementById('readout-time');
const readoutBeat = document.getElementById('readout-beat');
const sceneLabel = document.getElementById('scene-label');
const audioBadge = document.getElementById('audio-badge');

function clampTime(t) {
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.min(TOTAL_DURATION, t));
}

function updateHud(t) {
  if (isHeadless) return;
  const pct = TOTAL_DURATION > 0 ? (t / TOTAL_DURATION) * 100 : 0;
  scrubFill.style.width = `${pct.toFixed(3)}%`;
  scrubThumb.style.left = `${pct.toFixed(3)}%`;

  const state = getTimelineState(t);
  readoutTime.textContent = `${t.toFixed(2)}s / ${TOTAL_DURATION.toFixed(2)}s`;

  const barVal = typeof state.bar === 'number' ? state.bar : t / 2.0;
  const beatInBar = typeof state.beatInBar === 'number'
    ? Math.floor(state.beatInBar) + 1
    : (Math.floor(t / 0.5) % 4) + 1;
  readoutBeat.textContent = `Bar ${barVal.toFixed(2)} · Beat ${beatInBar}`;

  const sc = state.scene || SCENES[0];
  if (sc) {
    sceneLabel.textContent = sc.label || sc.title || sc.id;
    if (sceneSelect.value !== sc.id) {
      sceneSelect.value = sc.id;
    }
  }
}

function drawAt(t) {
  currentTime = clampTime(t);
  renderAt(ctx, currentTime, { fps: currentFps });
  updateHud(currentTime);
}

function stopAudioSource() {
  if (audioSource) {
    try {
      audioSource.onended = null;
      audioSource.stop();
      audioSource.disconnect();
    } catch {
      // ignore already-stopped node
    }
    audioSource = null;
  }
}

async function ensureAudioBuffer() {
  if (!audioMod || typeof audioMod.synthesizeTrack !== 'function') return null;
  if (audioBuffer) return audioBuffer;
  if (audioBuildPromise) return audioBuildPromise;

  audioBuildPromise = (async () => {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    const sampleRate = audioCtx.sampleRate || 48000;
    const res = await audioMod.synthesizeTrack({
      duration: TOTAL_DURATION,
      sampleRate,
      fps: currentFps,
      bpm: 120,
    });
    if (!res) return null;
    if (res instanceof AudioBuffer) {
      audioBuffer = res;
      return audioBuffer;
    }

    const sr = res.sampleRate || sampleRate;
    let channels = null;
    if (res.left && res.right) {
      channels = [res.left, res.right];
    } else if (Array.isArray(res.channels)) {
      channels = res.channels;
    } else if (Array.isArray(res.channelData)) {
      channels = res.channelData;
    } else if (Array.isArray(res)) {
      channels = res;
    } else if (res instanceof Float32Array) {
      channels = [res, res];
    }
    if (!channels || channels.length === 0 || !channels[0]?.length) return null;

    const buf = audioCtx.createBuffer(channels.length, channels[0].length, sr);
    for (let ch = 0; ch < channels.length; ch++) {
      buf.copyToChannel(channels[ch], ch);
    }
    audioBuffer = buf;
    return audioBuffer;
  })();

  return audioBuildPromise;
}

async function startAudioAt(offsetSec) {
  if (!audioMod || typeof audioMod.synthesizeTrack !== 'function') return false;
  const buf = await ensureAudioBuffer();
  if (!buf || !audioCtx || !isPlaying) return false;
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  stopAudioSource();
  const safeOffset = Math.max(0, Math.min(buf.duration - 0.001, offsetSec));
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  src.connect(audioCtx.destination);
  audioStartCtxTime = audioCtx.currentTime;
  playStartTimelineT = offsetSec;
  src.start(0, safeOffset);
  audioSource = src;
  return true;
}

function tick() {
  if (!isPlaying) return;
  let nextT;
  if (audioSource && audioCtx && audioCtx.state === 'running') {
    nextT = playStartTimelineT + (audioCtx.currentTime - audioStartCtxTime);
  } else {
    nextT = playStartTimelineT + (performance.now() - playStartPerfMs) / 1000;
  }

  if (nextT >= TOTAL_DURATION) {
    drawAt(TOTAL_DURATION);
    pause();
    return;
  }
  drawAt(nextT);
  rafId = requestAnimationFrame(tick);
}

async function play() {
  if (isPlaying) return;
  if (currentTime >= TOTAL_DURATION - 0.001) {
    currentTime = 0;
  }
  isPlaying = true;
  if (btnPlay) btnPlay.textContent = 'Pause';
  playStartTimelineT = currentTime;
  playStartPerfMs = performance.now();

  if (audioMod && typeof audioMod.synthesizeTrack === 'function') {
    await startAudioAt(currentTime);
  }
  if (isPlaying) {
    rafId = requestAnimationFrame(tick);
  }
}

function pause() {
  if (!isPlaying && !audioSource) return;
  isPlaying = false;
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  stopAudioSource();
  if (btnPlay) btnPlay.textContent = 'Play';
}

async function seek(targetT) {
  const clamped = clampTime(targetT);
  playStartTimelineT = clamped;
  playStartPerfMs = performance.now();
  drawAt(clamped);
  if (isPlaying && audioMod && typeof audioMod.synthesizeTrack === 'function') {
    await startAudioAt(clamped);
  }
}

function stepFrame(delta) {
  pause();
  const frameIndex = Math.round(currentTime * currentFps) + delta;
  const maxFrame = Math.round(TOTAL_DURATION * currentFps);
  const clampedFrame = Math.max(0, Math.min(maxFrame, frameIndex));
  drawAt(clampedFrame / currentFps);
}

function initControls() {
  if (isHeadless) return;

  btnFps.textContent = `${currentFps} FPS`;

  // Build scene dropdown & timeline boundary ticks
  SCENES.forEach((sc, idx) => {
    const opt = document.createElement('option');
    opt.value = sc.id;
    opt.textContent = sc.label || `${sc.id} · ${sc.title}`;
    sceneSelect.appendChild(opt);

    if (idx > 0 && TOTAL_DURATION > 0) {
      const tickEl = document.createElement('div');
      tickEl.className = 'scene-tick';
      tickEl.style.left = `${(sc.startSec / TOTAL_DURATION) * 100}%`;
      scrubTicks.appendChild(tickEl);
    }
  });

  btnPlay.addEventListener('click', () => {
    if (isPlaying) pause();
    else play();
  });

  btnPrev.addEventListener('click', () => stepFrame(-1));
  btnNext.addEventListener('click', () => stepFrame(1));

  btnFps.addEventListener('click', () => {
    currentFps = currentFps === 30 ? 60 : 30;
    btnFps.textContent = `${currentFps} FPS`;
    drawAt(currentTime);
  });

  sceneSelect.addEventListener('change', () => {
    const sc = SCENES.find((item) => item.id === sceneSelect.value);
    if (sc) {
      seek(sc.startSec);
    }
  });

  let scrubbing = false;
  const scrubFromClientX = (clientX) => {
    const rect = scrubWrap.getBoundingClientRect();
    const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    seek(Math.max(0, Math.min(1, ratio)) * TOTAL_DURATION);
  };

  scrubWrap.addEventListener('pointerdown', (e) => {
    scrubbing = true;
    scrubWrap.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  });

  scrubWrap.addEventListener('pointermove', (e) => {
    if (scrubbing) scrubFromClientX(e.clientX);
  });

  scrubWrap.addEventListener('pointerup', (e) => {
    if (scrubbing) {
      scrubbing = false;
      scrubWrap.releasePointerCapture(e.pointerId);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (isPlaying) pause();
      else play();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      stepFrame(-1);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      stepFrame(1);
    }
  });
}

async function initAudio() {
  if (isHeadless) return;
  audioMod = await import('../../audio/synth.mjs').catch(() => null);
  if (audioMod && typeof audioMod.synthesizeTrack === 'function') {
    audioBadge.textContent = 'Audio: ready';
    audioBadge.classList.add('ready');
  } else {
    audioBadge.textContent = 'Audio: pending';
    audioBadge.classList.remove('ready');
  }
}

initControls();
drawAt(currentTime);
initAudio();
