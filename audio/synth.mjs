/**
 * Pure JS Offline DSP Synthesizer for "Gemini Evolution: 1.0 to Periodic Table"
 * 119.0s @ 120 BPM (beat = 0.5s, bar = 2.0s), D Dorian/Minor -> D Major / F# Lydian.
 * Strictly deterministic: zero non-seeded randomness or wall-clock calls.
 */

import { createRng } from '../src/kit/prng.mjs';

const TWO_PI = Math.PI * 2;

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

// Fast biquad filter processor applied in-place over buffer range [s0, s1)
function applyBiquadRange(bufL, bufR, s0, s1, sr, type, freq, q = 0.707) {
  const start = Math.max(0, s0);
  const end = Math.min(bufL.length, s1);
  if (end <= start) return;

  const w0 = TWO_PI * clamp(freq, 20, sr * 0.45) / sr;
  const cosw0 = Math.cos(w0);
  const sinw0 = Math.sin(w0);
  const alpha = sinw0 / (2 * Math.max(0.1, q));

  let b0, b1, b2, a0, a1, a2;
  if (type === 'lowpass') {
    b0 = (1 - cosw0) * 0.5;
    b1 = 1 - cosw0;
    b2 = (1 - cosw0) * 0.5;
    a0 = 1 + alpha;
    a1 = -2 * cosw0;
    a2 = 1 - alpha;
  } else if (type === 'bandpass') {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
    a0 = 1 + alpha;
    a1 = -2 * cosw0;
    a2 = 1 - alpha;
  } else {
    // highpass
    b0 = (1 + cosw0) * 0.5;
    b1 = -(1 + cosw0);
    b2 = (1 + cosw0) * 0.5;
    a0 = 1 + alpha;
    a1 = -2 * cosw0;
    a2 = 1 - alpha;
  }

  const ib0 = b0 / a0;
  const ib1 = b1 / a0;
  const ib2 = b2 / a0;
  const ia1 = a1 / a0;
  const ia2 = a2 / a0;

  let x1L = 0, x2L = 0, y1L = 0, y2L = 0;
  let x1R = 0, x2R = 0, y1R = 0, y2R = 0;

  for (let i = start; i < end; i++) {
    const xL = bufL[i];
    const yL = ib0 * xL + ib1 * x1L + ib2 * x2L - ia1 * y1L - ia2 * y2L;
    x2L = x1L; x1L = xL; y2L = y1L; y1L = yL;
    bufL[i] = yL;

    const xR = bufR[i];
    const yR = ib0 * xR + ib1 * x1R + ib2 * x2R - ia1 * y1R - ia2 * y2R;
    x2R = x1R; x1R = xR; y2R = y1R; y1R = yR;
    bufR[i] = yR;
  }
}

function buildNoiseTable(size = 65536) {
  const rng = createRng('gemini-audio-noise-v1');
  const white = new Float32Array(size);
  const pink = new Float32Array(size);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < size; i++) {
    const w = rng.signed();
    white[i] = w;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    pink[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return { white, pink, mask: size - 1 };
}

export function synthesizeTrack(optsOrSampleRate = 48000) {
  let sampleRate = 48000;
  let duration = 119.0;
  let bpm = 120;

  if (typeof optsOrSampleRate === 'number' && Number.isFinite(optsOrSampleRate)) {
    sampleRate = Math.max(8000, Math.round(optsOrSampleRate));
  } else if (optsOrSampleRate && typeof optsOrSampleRate === 'object') {
    if (Number.isFinite(optsOrSampleRate.sampleRate)) {
      sampleRate = Math.max(8000, Math.round(optsOrSampleRate.sampleRate));
    }
    if (Number.isFinite(optsOrSampleRate.duration)) {
      duration = Math.max(1, optsOrSampleRate.duration);
    }
    if (Number.isFinite(optsOrSampleRate.bpm)) {
      bpm = Math.max(40, optsOrSampleRate.bpm);
    }
  }

  const totalSamples = Math.round(duration * sampleRate);
  const dryL = new Float32Array(totalSamples);
  const dryR = new Float32Array(totalSamples);
  const revL = new Float32Array(totalSamples);
  const revR = new Float32Array(totalSamples);
  const sub = new Float32Array(totalSamples);

  const { white, pink, mask } = buildNoiseTable(65536);
  const invSr = 1 / sampleRate;
  const beatSec = 60 / bpm;

  function mixSample(idx, val, pan, revSend = 0.25) {
    const gL = Math.cos((pan * 0.5 + 0.5) * Math.PI * 0.5);
    const gR = Math.sin((pan * 0.5 + 0.5) * Math.PI * 0.5);
    const vL = val * gL;
    const vR = val * gR;
    dryL[idx] += vL;
    dryR[idx] += vR;
    if (revSend > 0) {
      revL[idx] += vL * revSend;
      revR[idx] += vR * revSend;
    }
  }

  // --- Core Instrument Primitives (Tight Zero-Allocation Loops) ---

  function addTone({
    t0, dur, freq, freqEnd = freq, amp = 0.2, pan = 0,
    wave = 'sine', attack = 0.015, decay = 0.3, sustain = 0.5, release = 0.12,
    vibRate = 0, vibDepth = 0, fmRatio = 2, fmIndex = 0,
    detune = 0, lpf = 0, revSend = 0.25, toSub = false,
  }) {
    const s0 = Math.max(0, Math.floor(t0 * sampleRate));
    const s1 = Math.min(totalSamples, Math.floor((t0 + dur) * sampleRate));
    const len = s1 - s0;
    if (len <= 0) return;

    const atkS = Math.max(1, Math.floor(attack * sampleRate));
    const decS = Math.max(1, Math.floor(decay * sampleRate));
    const relS = Math.max(1, Math.floor(release * sampleRate));
    const relStart = Math.max(atkS, len - relS);

    let ph = 0;
    let ph2 = 0.17;
    let modPh = 0;
    let lpState = 0;
    const lpAlpha = lpf > 0 ? clamp(TWO_PI * lpf * invSr, 0.002, 0.95) : 1;

    const gL = Math.cos((pan * 0.5 + 0.5) * Math.PI * 0.5);
    const gR = Math.sin((pan * 0.5 + 0.5) * Math.PI * 0.5);

    for (let k = 0; k < len; k++) {
      const u = k / len;
      let env;
      if (k < atkS) {
        env = k / atkS;
      } else if (k < atkS + decS) {
        env = 1 - (1 - sustain) * ((k - atkS) / decS);
      } else if (k >= relStart) {
        env = sustain * (1 - (k - relStart) / Math.max(1, len - relStart));
      } else {
        env = sustain;
      }
      if (k >= relStart && k < atkS + decS) {
        env *= 1 - (k - relStart) / Math.max(1, len - relStart);
      }

      const fBase = freq === freqEnd ? freq : freq * Math.pow(freqEnd / freq, u);
      const vib = vibDepth > 0 ? 1 + vibDepth * Math.sin(TWO_PI * vibRate * (k * invSr)) : 1;
      const f = fBase * vib;

      ph += f * invSr;
      if (ph >= 1) ph -= Math.floor(ph);

      let sig = 0;
      if (wave === 'sine') {
        sig = Math.sin(TWO_PI * ph);
      } else if (wave === 'fm') {
        modPh += f * fmRatio * invSr;
        if (modPh >= 1) modPh -= Math.floor(modPh);
        const modEnv = Math.exp(-k * invSr * 4.5);
        sig = Math.sin(TWO_PI * ph + fmIndex * modEnv * Math.sin(TWO_PI * modPh));
      } else if (wave === 'saw') {
        sig = 2 * ph - 1;
        if (detune > 0) {
          ph2 += f * (1 + detune) * invSr;
          if (ph2 >= 1) ph2 -= Math.floor(ph2);
          sig = 0.5 * (sig + (2 * ph2 - 1));
        }
      } else if (wave === 'square') {
        sig = ph < 0.5 ? 0.85 : -0.85;
      } else if (wave === 'pulse25') {
        sig = ph < 0.25 ? 0.9 : -0.9;
      } else if (wave === 'tri') {
        sig = 1 - 4 * Math.abs(Math.round(ph - 0.25) - (ph - 0.25));
      } else if (wave === 'flute') {
        const breath = pink[(s0 + k) & mask] * 0.14;
        sig = Math.sin(TWO_PI * ph) + 0.18 * Math.sin(TWO_PI * ph * 2) + breath;
      }

      if (lpf > 0) {
        lpState += lpAlpha * (sig - lpState);
        sig = lpState;
      }

      const out = sig * env * amp;
      const idx = s0 + k;
      if (toSub) {
        sub[idx] += out;
      } else {
        const vL = out * gL;
        const vR = out * gR;
        dryL[idx] += vL;
        dryR[idx] += vR;
        if (revSend > 0) {
          revL[idx] += vL * revSend;
          revR[idx] += vR * revSend;
        }
      }
    }
  }

  function addPadChord(t0, dur, midis, opts = {}) {
    const {
      amp = 0.08, wave = 'saw', detune = 0.004, lpf = 1400,
      attack = 0.22, release = 0.35, revSend = 0.42, panSpread = 0.5,
    } = opts;
    for (let i = 0; i < midis.length; i++) {
      const pan = midis.length === 1 ? 0 : lerpPan(i, midis.length, panSpread);
      addTone({
        t0, dur, freq: midiToHz(midis[i]), amp: amp / Math.sqrt(midis.length),
        pan, wave, detune, lpf, attack, decay: 0.2, sustain: 0.85, release, revSend,
      });
    }
  }

  function lerpPan(i, n, spread) {
    return ((i / Math.max(1, n - 1)) * 2 - 1) * spread;
  }

  function addKick(t0, amp = 0.36, fStart = 128, fEnd = 46, dur = 0.22) {
    const s0 = Math.max(0, Math.floor(t0 * sampleRate));
    const s1 = Math.min(totalSamples, Math.floor((t0 + dur) * sampleRate));
    let ph = 0;
    for (let idx = s0; idx < s1; idx++) {
      const dt = (idx - s0) * invSr;
      const f = fEnd + (fStart - fEnd) * Math.exp(-dt * 26);
      ph += f * invSr;
      const env = Math.exp(-dt * 12) * (dt < 0.003 ? dt / 0.003 : 1);
      sub[idx] += Math.sin(TWO_PI * ph) * env * amp;
    }
  }

  function addSnare(t0, amp = 0.16, dur = 0.14, gated = false, pan = 0) {
    const s0 = Math.max(0, Math.floor(t0 * sampleRate));
    const s1 = Math.min(totalSamples, Math.floor((t0 + dur) * sampleRate));
    let ph = 0;
    let lp = 0;
    for (let idx = s0; idx < s1; idx++) {
      const dt = (idx - s0) * invSr;
      ph += 195 * Math.exp(-dt * 14) * invSr;
      const body = Math.sin(TWO_PI * ph) * Math.exp(-dt * 22);
      const n = white[(idx * 3) & mask];
      lp += 0.32 * (n - lp);
      const noise = n - lp * 0.6;
      const env = gated
        ? (dt < dur * 0.72 ? 1.0 : Math.max(0, 1 - (dt - dur * 0.72) / (dur * 0.28)))
        : Math.exp(-dt * 18);
      mixSample(idx, (body * 0.45 + noise * 0.75) * env * amp, pan, gated ? 0.55 : 0.22);
    }
  }

  function addHat(t0, amp = 0.075, dur = 0.045, pan = 0.15) {
    const s0 = Math.max(0, Math.floor(t0 * sampleRate));
    const s1 = Math.min(totalSamples, Math.floor((t0 + dur) * sampleRate));
    let prev = 0;
    for (let idx = s0; idx < s1; idx++) {
      const dt = (idx - s0) * invSr;
      const n = white[(idx * 7) & mask];
      const hp = n - prev * 0.88;
      prev = n;
      const env = Math.exp(-dt * 75);
      mixSample(idx, hp * env * amp, pan, 0.08);
    }
  }

  function addNoiseSweep(t0, dur, amp, fLow, fHigh, pan = 0, rising = true) {
    const s0 = Math.max(0, Math.floor(t0 * sampleRate));
    const s1 = Math.min(totalSamples, Math.floor((t0 + dur) * sampleRate));
    const len = s1 - s0;
    if (len <= 0) return;

    let lp = 0;
    let bp = 0;
    for (let k = 0; k < len; k++) {
      const u = k / len;
      const f = rising ? fLow * Math.pow(fHigh / fLow, u) : fHigh * Math.pow(fLow / fHigh, u);
      const alpha = clamp(TWO_PI * f * invSr, 0.005, 0.85);
      const n = pink[(s0 + k) & mask] * 1.4;
      lp += alpha * (n - lp);
      bp = lp - bp * 0.35;
      const env = Math.sin(u * Math.PI);
      mixSample(s0 + k, bp * env * amp, pan, 0.45);
    }
  }

  function addWoodSnap(t0, freq = 1350, amp = 0.32, pan = 0) {
    const dur = 0.045;
    const s0 = Math.max(0, Math.floor(t0 * sampleRate));
    const s1 = Math.min(totalSamples, Math.floor((t0 + dur) * sampleRate));
    let ph = 0;
    for (let idx = s0; idx < s1; idx++) {
      const dt = (idx - s0) * invSr;
      ph += freq * invSr;
      const env = Math.exp(-dt * 110);
      const click = (dt < 0.003 ? white[idx & mask] * 0.5 : 0);
      mixSample(idx, (Math.sin(TWO_PI * ph) + 0.4 * Math.sin(TWO_PI * ph * 2.1) + click) * env * amp, pan, 0.18);
    }
  }

  function addGlassShatter(t0, amp = 0.38, dur = 1.05) {
    // Low punch + burst + 14 deterministic high-frequency crystal shards across stereo
    addKick(t0, 0.46, 150, 38, 0.32);
    const s0 = Math.max(0, Math.floor(t0 * sampleRate));
    const burstEnd = Math.min(totalSamples, Math.floor((t0 + 0.14) * sampleRate));
    for (let idx = s0; idx < burstEnd; idx++) {
      const dt = (idx - s0) * invSr;
      const env = Math.exp(-dt * 32);
      mixSample(idx, white[idx & mask] * env * amp * 0.85, 0, 0.45);
    }
    const rng = createRng(`shatter:${Math.round(t0 * 100)}`);
    for (let i = 0; i < 14; i++) {
      const delay = rng.range(0.01, 0.32);
      const f = rng.range(1800, 7400);
      const p = rng.range(-0.85, 0.85);
      addTone({
        t0: t0 + delay,
        dur: dur - delay * 0.5,
        freq: f,
        freqEnd: f * rng.range(0.96, 1.03),
        amp: amp * 0.19,
        pan: p,
        wave: 'fm',
        fmRatio: 2.756,
        fmIndex: 2.2,
        attack: 0.002,
        decay: 0.28,
        sustain: 0.08,
        release: 0.2,
        revSend: 0.55,
      });
    }
  }

  // =========================================================================
  // 1. INTRO (0.0s - 5.0s, Bars 0 - 2.5)
  // =========================================================================
  addPadChord(0.0, 5.0, [50, 57, 62, 69], { amp: 0.14, wave: 'saw', lpf: 560, attack: 0.6, release: 0.5, revSend: 0.45 });
  // Cello bass line
  addTone({ t0: 0.0, dur: 2.5, freq: midiToHz(38), amp: 0.16, wave: 'saw', lpf: 380, attack: 0.25, vibRate: 4.5, vibDepth: 0.004, toSub: true });
  addTone({ t0: 2.5, dur: 2.5, freq: midiToHz(45), amp: 0.16, wave: 'saw', lpf: 420, attack: 0.18, vibRate: 4.5, vibDepth: 0.004, toSub: true });

  // Celesta slow Gemini Leitmotif: D4 -> A4 -> C5 -> E5 + t=2.50 accent
  const introNotes = [
    { t: 0.25, m: 62, d: 1.0, a: 0.15 },
    { t: 1.00, m: 69, d: 1.0, a: 0.15 },
    { t: 1.75, m: 72, d: 0.9, a: 0.16 },
    { t: 2.50, m: 76, d: 1.4, a: 0.24 }, // Strong beat 2nd documentary line!
    { t: 2.50, m: 69, d: 1.4, a: 0.13 },
    { t: 3.50, m: 74, d: 1.1, a: 0.16 },
  ];
  for (const n of introNotes) {
    addTone({
      t0: n.t, dur: n.d, freq: midiToHz(n.m), amp: n.a,
      wave: 'fm', fmRatio: 2.0, fmIndex: 1.6, attack: 0.006, decay: 0.55, sustain: 0.15, release: 0.3, pan: -0.15, revSend: 0.5,
    });
  }
  // Twin-orbit ignition sweep t=4.2..5.0s
  addNoiseSweep(4.15, 0.85, 0.22, 240, 4200, 0, true);
  addTone({ t0: 4.2, dur: 0.8, freq: 293.66, freqEnd: 880, amp: 0.16, wave: 'saw', lpf: 2400, attack: 0.1, release: 0.12, revSend: 0.45 });

  // =========================================================================
  // 2. SCENE 01 (5.0s - 11.0s, Gemini 1.0)
  // =========================================================================
  addPadChord(5.0, 3.0, [50, 57, 60, 64], { amp: 0.13, wave: 'tri', lpf: 1200, revSend: 0.4 });
  addPadChord(8.0, 3.0, [48, 55, 60, 67], { amp: 0.13, wave: 'tri', lpf: 1400, revSend: 0.4 });
  for (let b = 0; b < 6; b++) {
    addKick(5.0 + b * 1.0, 0.22, 110, 46, 0.18);
    addHat(5.5 + b * 1.0, 0.05, 0.04, 0.2);
  }
  // Pure sine + analog lead motif
  [62, 69, 72, 76, 74, 72, 69, 72].forEach((m, i) => {
    addTone({
      t0: 5.25 + i * 0.72, dur: 0.62, freq: midiToHz(m), amp: 0.13,
      wave: 'sine', attack: 0.01, decay: 0.25, sustain: 0.4, release: 0.15, pan: (i % 2 ? 0.25 : -0.25), revSend: 0.35,
    });
  });
  // Clapperboard double wooden snap at t=7.70s (localBar=1.35)
  addWoodSnap(7.70, 1480, 0.36, 0.05);
  addWoodSnap(7.742, 1820, 0.32, 0.05);

  // =========================================================================
  // 3. SCENE 02 (11.0s - 17.0s, 1.5 Pro)
  // =========================================================================
  addPadChord(11.0, 3.0, [46, 53, 57, 62], { amp: 0.15, wave: 'saw', lpf: 1100, revSend: 0.55 });
  addPadChord(14.0, 3.0, [50, 57, 62, 67], { amp: 0.16, wave: 'saw', lpf: 1650, revSend: 0.55 });
  // Deep-sea sonar pings
  [11.4, 12.6, 13.4].forEach((ts, i) => {
    addTone({
      t0: ts, dur: 0.9, freq: midiToHz(76 + i * 2), amp: 0.12,
      wave: 'sine', attack: 0.005, decay: 0.6, sustain: 0.08, release: 0.2, pan: 0.35 - i * 0.2, revSend: 0.65,
    });
  });
  // NIAH lock-on high crystalline "DING!" at t=13.90s (localBar=1.45)
  addTone({ t0: 13.90, dur: 1.4, freq: midiToHz(86), amp: 0.24, wave: 'fm', fmRatio: 2.0, fmIndex: 2.0, attack: 0.003, decay: 0.9, sustain: 0.1, release: 0.3, pan: 0.15, revSend: 0.6 });
  addTone({ t0: 13.90, dur: 1.2, freq: midiToHz(79), amp: 0.16, wave: 'sine', attack: 0.004, decay: 0.7, sustain: 0.12, release: 0.25, pan: -0.15, revSend: 0.5 });

  // =========================================================================
  // 4. SCENE 03 (17.0s - 23.0s, 1.5 Flash)
  // =========================================================================
  const s3Arp = [62, 69, 72, 76, 74, 72, 69, 64];
  for (let i = 0; i < 48; i++) {
    const t = 17.0 + i * 0.125;
    addTone({
      t0: t, dur: 0.11, freq: midiToHz(s3Arp[i % s3Arp.length] + (i >= 24 ? 12 : 0)),
      amp: 0.1, wave: 'pulse25', lpf: 2600, attack: 0.004, decay: 0.07, sustain: 0.2, release: 0.03,
      pan: ((i % 4) - 1.5) * 0.25, revSend: 0.22,
    });
  }
  for (let b = 0; b < 12; b++) {
    addKick(17.0 + b * 0.5, 0.26, 125, 48, 0.14);
    addHat(17.25 + b * 0.5, 0.07, 0.04, 0.22);
  }
  // I/O "AI" counter scoring dings (19.2..20.8)
  [19.25, 19.55, 19.85, 20.25, 20.55].forEach((ts, k) => {
    addTone({ t0: ts, dur: 0.22, freq: midiToHz(81 + k * 2), amp: 0.11, wave: 'sine', attack: 0.003, decay: 0.14, sustain: 0.05, release: 0.05, pan: 0.45, revSend: 0.25 });
  });
  // Pizza glue laser zap at t=19.90s (localBar=1.45)
  addTone({ t0: 19.90, dur: 0.24, freq: 2400, freqEnd: 260, amp: 0.3, wave: 'saw', lpf: 4800, attack: 0.003, decay: 0.18, sustain: 0.1, release: 0.04, pan: 0.1, revSend: 0.35 });
  addTone({ t0: 20.08, dur: 0.35, freq: midiToHz(78), amp: 0.18, wave: 'fm', fmRatio: 1.5, fmIndex: 1.2, attack: 0.004, decay: 0.22, sustain: 0.1, release: 0.08, pan: 0.1, revSend: 0.35 });

  // =========================================================================
  // 5. SCENE 04 (23.0s - 29.0s, Project Astra & 2.0 Flash)
  // =========================================================================
  addPadChord(23.0, 6.0, [50, 57, 62, 69], { amp: 0.13, wave: 'tri', lpf: 950, revSend: 0.38 });
  // Alternating L-R stereo duplex sweeps + radar lock pulses
  for (let i = 0; i < 10; i++) {
    const pan = i % 2 === 0 ? -0.65 : 0.65;
    addNoiseSweep(23.2 + i * 0.55, 0.42, 0.1, 350, 2600, pan, i % 2 === 0);
    addTone({ t0: 23.3 + i * 0.55, dur: 0.22, freq: midiToHz(i % 2 === 0 ? 69 : 74), amp: 0.11, wave: 'sine', pan, attack: 0.01, decay: 0.15, sustain: 0.2, release: 0.05, revSend: 0.3 });
  }
  addTone({ t0: 26.0, dur: 0.55, freq: midiToHz(81), amp: 0.19, wave: 'fm', fmRatio: 2, fmIndex: 1.5, attack: 0.004, decay: 0.35, sustain: 0.1, release: 0.15, pan: 0.25, revSend: 0.4 });

  // =========================================================================
  // 6. SCENE 05 (29.0s - 35.0s, Deep Research)
  // =========================================================================
  addPadChord(29.0, 3.0, [50, 55, 60, 67], { amp: 0.11, wave: 'saw', lpf: 900, revSend: 0.32 });
  addPadChord(32.0, 3.0, [50, 57, 62, 69], { amp: 0.16, wave: 'saw', lpf: 1800, revSend: 0.45 });
  // Mechanical typewriter 16th ticks + paper rustles before slam
  for (let i = 0; i < 22; i++) {
    const t = 29.15 + i * 0.125;
    addWoodSnap(t, 2600 + (i % 4) * 320, 0.11, (i % 5 - 2) * 0.2);
  }
  addNoiseSweep(29.9, 0.32, 0.09, 900, 3400, -0.3, true);
  addNoiseSweep(31.0, 0.32, 0.09, 900, 3400, 0.3, true);
  // Heavy Deep Research Report Slam at t=32.00s (localBar=1.50)
  addKick(32.00, 0.48, 135, 36, 0.34);
  addSnare(32.00, 0.24, 0.18, false, 0);
  addPadChord(32.02, 2.2, [62, 69, 74, 76], { amp: 0.16, wave: 'saw', lpf: 2400, attack: 0.02, revSend: 0.48 });

  // =========================================================================
  // 7. SCENE 06 (35.0s - 41.0s, Gemini 2.5 Pro Arena)
  // =========================================================================
  for (let b = 0; b < 12; b++) {
    addKick(35.0 + b * 0.5, 0.28, 128, 46, 0.18);
    if (b % 2 === 1) addSnare(35.0 + b * 0.5, 0.15, 0.12);
  }
  // Heroic Detuned Brass motif
  const brassNotes = [
    { t: 35.0, m: 62, d: 0.7 },
    { t: 35.75, m: 69, d: 0.7 },
    { t: 36.5, m: 72, d: 0.8 },
    { t: 37.25, m: 76, d: 1.1 },
    { t: 39.0, m: 77, d: 1.5 },
  ];
  for (const n of brassNotes) {
    addTone({
      t0: n.t, dur: n.d, freq: midiToHz(n.m), amp: 0.18,
      wave: 'saw', detune: 0.007, lpf: 2400, attack: 0.04, decay: 0.15, sustain: 0.8, release: 0.15, revSend: 0.42,
    });
  }
  // Pinball elastic boing-ding hits (37.5..39.5) + strong beat victory upshift (39.0)
  [37.55, 37.95, 38.35, 38.75].forEach((ts, i) => {
    addTone({ t0: ts, dur: 0.18, freq: 380 + i * 90, freqEnd: 780 + i * 110, amp: 0.16, wave: 'sine', attack: 0.004, decay: 0.12, sustain: 0.1, release: 0.04, pan: 0.35, revSend: 0.25 });
  });
  addPadChord(39.00, 1.8, [62, 69, 74, 81], { amp: 0.16, wave: 'saw', lpf: 3200, attack: 0.015, revSend: 0.48 });

  // =========================================================================
  // 8. SCENE 07 (41.0s - 47.0s, Veo 3)
  // =========================================================================
  // Wide stereo ocean surf swells synced to beat
  addNoiseSweep(41.0, 2.2, 0.16, 260, 1450, -0.5, true);
  addNoiseSweep(43.2, 2.2, 0.17, 240, 1650, 0.5, true);
  addNoiseSweep(45.2, 1.8, 0.15, 280, 1300, 0.0, false);
  // Airy expressive synth flute playing Gemini melody
  const flutePhrase = [
    { t: 41.3, m: 74, d: 1.1 },
    { t: 42.5, m: 81, d: 0.9 },
    { t: 43.5, m: 79, d: 0.8 },
    { t: 44.4, m: 76, d: 1.0 },
    { t: 45.5, m: 74, d: 1.3 },
  ];
  for (const n of flutePhrase) {
    addTone({
      t0: n.t, dur: n.d, freq: midiToHz(n.m), amp: 0.16,
      wave: 'flute', attack: 0.07, decay: 0.2, sustain: 0.78, release: 0.2, vibRate: 5.2, vibDepth: 0.008, pan: 0.1, revSend: 0.55,
    });
  }

  // =========================================================================
  // 9. SCENE 08 (47.0s - 53.0s, Nano Banana & Computer Use)
  // =========================================================================
  // Bouncy Funk Slap Bass + Pop percussion + 4 shutter clicks
  const funkBass = [38, 38, 41, 43, 45, 38, 43, 48, 38, 41, 45, 43];
  for (let i = 0; i < funkBass.length; i++) {
    const t = 47.0 + i * 0.45;
    if (t > 51.6) break;
    addTone({
      t0: t, dur: 0.26, freq: midiToHz(funkBass[i]), amp: 0.24,
      wave: 'fm', fmRatio: 2.0, fmIndex: 3.2, attack: 0.004, decay: 0.15, sustain: 0.35, release: 0.08, toSub: true,
    });
    if (i % 2 === 0) addKick(t, 0.24, 120, 48, 0.15);
    else addSnare(t, 0.14, 0.11, false, 0.2);
  }
  [47.5, 48.5, 49.5, 50.5].forEach((ts) => {
    addWoodSnap(ts, 3200, 0.16, -0.25);
  });
  // Mechanical mouse click at t=51.76s (localBar=2.38) + silky window drag swoosh
  addWoodSnap(51.76, 2900, 0.38, 0.2);
  addWoodSnap(51.778, 3800, 0.28, 0.2);
  addNoiseSweep(51.85, 0.95, 0.18, 2200, 320, -0.35, false);

  // =========================================================================
  // 10. SCENE 09 (53.0s - 59.0s, Gemini 3 Arena)
  // =========================================================================
  // 4-channel 8-bit chiptune
  const chipLead = [62, 69, 72, 76, 74, 72, 69, 72, 74, 76, 79, 81];
  for (let i = 0; i < 24; i++) {
    const t = 53.0 + i * 0.25;
    addTone({ t0: t, dur: 0.2, freq: midiToHz(chipLead[i % chipLead.length]), amp: 0.11, wave: 'square', attack: 0.004, decay: 0.08, sustain: 0.55, release: 0.04, pan: -0.2, revSend: 0.15 });
    addTone({ t0: t, dur: 0.22, freq: midiToHz(38 + (i % 4 === 2 ? 5 : 0)), amp: 0.17, wave: 'tri', attack: 0.004, decay: 0.1, sustain: 0.7, release: 0.05, toSub: true });
    if (i % 2 === 1) addSnare(t, 0.12, 0.08, false, 0.25);
  }
  // 4-note ascending PASS chiptune chord at t=56.00s (localBar=1.50)
  [74, 77, 81, 86].forEach((m, idx) => {
    addTone({ t0: 56.00 + idx * 0.055, dur: 0.55, freq: midiToHz(m), amp: 0.16, wave: 'square', attack: 0.004, decay: 0.2, sustain: 0.6, release: 0.12, pan: (idx - 1.5) * 0.25, revSend: 0.3 });
  });

  // =========================================================================
  // 11. SCENE 10 (59.0s - 65.0s, 3.5/3.8 & Winter Slump)
  // =========================================================================
  // Bar 1 (59.0 - 61.0): 80s Tape Synth at 0.7937x speed/pitch + tape flutter + hiss
  const tapeScale = 0.7937;
  [62, 69, 72, 74].forEach((m, i) => {
    addTone({
      t0: 59.05 + i * 0.48, dur: 0.45, freq: midiToHz(m) * tapeScale,
      amp: 0.15, wave: 'saw', lpf: 1350, vibRate: 5.5, vibDepth: 0.014,
      attack: 0.02, decay: 0.18, sustain: 0.65, release: 0.1, pan: (i % 2 ? 0.2 : -0.2), revSend: 0.32,
    });
  });
  addNoiseSweep(59.0, 2.0, 0.04, 1800, 2400, 0, true);

  // Bar 2-3 (61.0 - 65.0): Heavy Low-Pass Dark Sub-Bass Slump (45-65Hz) — dark, brooding, restrained
  addTone({ t0: 61.0, dur: 4.0, freq: 55.0, freqEnd: 46.0, amp: 0.14, wave: 'sine', attack: 0.22, decay: 0.5, sustain: 0.85, release: 0.4, toSub: true });
  addPadChord(61.0, 4.0, [38, 45, 50, 53], { amp: 0.08, wave: 'saw', lpf: 240, attack: 0.35, release: 0.4, revSend: 0.22 });

  // =========================================================================
  // 12. SCENE 11 (65.0s - 71.0s, Version Reset -> Periodic Table!)
  // =========================================================================
  // Rising Riser + jamming split-flap clacks (65.0..67.7)
  addNoiseSweep(65.0, 2.68, 0.28, 220, 5400, 0, true);
  [65.35, 65.85, 66.3, 66.7, 67.05, 67.32, 67.52].forEach((ts, k) => {
    addWoodSnap(ts, 1100 + k * 140, 0.24, (k % 2 ? 0.2 : -0.2));
  });
  // EXPLOSIVE GLASS/COUNTER SHATTER at t=67.70s (localBar=1.35)
  addGlassShatter(67.70, 0.52, 1.35);
  // Radiant D Major / F# Lydian Spectral Fanfare exploding right after shatter!
  addPadChord(67.78, 3.2, [50, 57, 62, 66, 69, 73, 78], { amp: 0.28, wave: 'saw', lpf: 4200, attack: 0.03, release: 0.45, revSend: 0.55 });
  addTone({ t0: 67.80, dur: 2.8, freq: midiToHz(38), amp: 0.30, wave: 'sine', attack: 0.02, release: 0.3, toSub: true });

  // =========================================================================
  // 13. SCENE 12 (71.0s - 77.0s, Gemini 4 Argon · 18 Ar)
  // =========================================================================
  addPadChord(71.0, 6.0, [50, 57, 62, 66, 73], { amp: 0.14, wave: 'fm', fmRatio: 2.0, fmIndex: 1.1, attack: 0.25, revSend: 0.52 });
  // Flowing 1M waterfall arpeggios
  const argonArp = [62, 66, 69, 73, 76, 81];
  for (let i = 0; i < 32; i++) {
    addTone({
      t0: 71.0 + i * 0.18, dur: 0.26, freq: midiToHz(argonArp[i % argonArp.length]),
      amp: 0.085, wave: 'sine', attack: 0.008, decay: 0.16, sustain: 0.2, release: 0.06,
      pan: ((i % 6) / 5 - 0.5) * 0.7, revSend: 0.45,
    });
  }
  // Countdown beeps (73.5, 74.0, 74.5) + Shutdown Glide (t=74.50s) + Stamp Thump
  [73.50, 74.00, 74.50].forEach((ts) => {
    addTone({ t0: ts, dur: 0.12, freq: 1320, amp: 0.16, wave: 'sine', attack: 0.004, decay: 0.08, sustain: 0.4, release: 0.02, pan: 0.45, revSend: 0.2 });
  });
  addTone({ t0: 74.52, dur: 0.68, freq: 880, freqEnd: 155, amp: 0.24, wave: 'saw', lpf: 2400, attack: 0.01, decay: 0.25, sustain: 0.5, release: 0.18, pan: -0.1, revSend: 0.4 });
  addKick(74.65, 0.32, 130, 48, 0.2);

  // =========================================================================
  // 14. SCENE 13 (77.0s - 83.0s, Gemini 4 Carbon · 6 C)
  // =========================================================================
  addPadChord(77.0, 6.0, [50, 57, 62, 66], { amp: 0.12, wave: 'tri', lpf: 1600, revSend: 0.48 });
  // Inharmonic diamond lattice chimes + taut sub pulse
  const carbonChimes = [74, 78, 81, 85, 86, 81, 78, 74];
  for (let i = 0; i < 12; i++) {
    addTone({
      t0: 77.2 + i * 0.45, dur: 0.85, freq: midiToHz(carbonChimes[i % carbonChimes.length]),
      amp: 0.11, wave: 'fm', fmRatio: 2.756, fmIndex: 1.8, attack: 0.003, decay: 0.55, sustain: 0.08, release: 0.2,
      pan: (i % 2 ? 0.35 : -0.35), revSend: 0.5,
    });
    addKick(77.0 + i * 0.5, 0.22, 108, 44, 0.16);
  }
  // Laser pierce & diamond target shatter at t=81.10s (localBar=2.05)
  addTone({ t0: 81.05, dur: 0.22, freq: 3200, freqEnd: 980, amp: 0.24, wave: 'sine', attack: 0.004, decay: 0.15, sustain: 0.2, release: 0.05, revSend: 0.4 });
  addGlassShatter(81.10, 0.38, 0.95);

  // =========================================================================
  // 15. SCENE 14 (83.0s - 89.0s, Gemini 4 Hydrogen · 1 H)
  // =========================================================================
  addPadChord(83.0, 6.0, [50, 57, 62, 66], { amp: 0.14, wave: 'tri', lpf: 2200, revSend: 0.35 });
  // Ultra-fast 32nd-note quantum arpeggios (0.0625s step!)
  const hArp = [62, 69, 73, 78, 81, 85, 81, 78];
  for (let i = 0; i < 94; i++) {
    const t = 83.0 + i * 0.0625;
    addTone({
      t0: t, dur: 0.058, freq: midiToHz(hArp[i % hArp.length]),
      amp: 0.12, wave: 'sine', attack: 0.002, decay: 0.04, sustain: 0.18, release: 0.012,
      pan: Math.sin(i * 0.6) * 0.65, revSend: 0.28,
    });
    if (i % 4 === 0) addHat(t, 0.08, 0.032, (i % 8 === 0 ? -0.3 : 0.3));
  }
  for (let b = 0; b < 12; b++) {
    addKick(83.0 + b * 0.5, 0.28, 130, 50, 0.12);
  }

  // =========================================================================
  // 16. SCENE 15 (89.0s - 95.0s, Gemini 4 Neon · 10 Ne) — 80s Synthwave!
  // =========================================================================
  addPadChord(89.0, 3.0, [47, 54, 59, 62, 66], { amp: 0.16, wave: 'saw', detune: 0.008, lpf: 2100, revSend: 0.5 });
  addPadChord(92.0, 3.0, [43, 50, 55, 59, 66], { amp: 0.17, wave: 'saw', detune: 0.008, lpf: 2600, revSend: 0.5 });
  // Driving 8th-note rolling Synthwave bass + Kick + Gated Snare on 2 & 4
  const swBass = [35, 35, 35, 35, 31, 31, 31, 31, 38, 38, 38, 38, 33, 33, 33, 33];
  for (let i = 0; i < 24; i++) {
    const t = 89.0 + i * 0.25;
    addTone({
      t0: t, dur: 0.21, freq: midiToHz(swBass[i % swBass.length]),
      amp: 0.24, wave: 'saw', lpf: 620, attack: 0.005, decay: 0.12, sustain: 0.55, release: 0.05, toSub: true,
    });
  }
  for (let b = 0; b < 12; b++) {
    const t = 89.0 + b * 0.5;
    addKick(t, 0.34, 132, 46, 0.18);
    if (b % 2 === 1) {
      addSnare(t, 0.24, 0.24, true, 0); // Classic Gated Reverb Snare!
    }
  }
  // Soaring Neon saw lead
  [66, 73, 74, 78, 81].forEach((m, i) => {
    addTone({
      t0: 89.5 + i * 1.0, dur: 0.88, freq: midiToHz(m), amp: 0.15,
      wave: 'saw', detune: 0.006, lpf: 3600, attack: 0.03, vibRate: 5.5, vibDepth: 0.006, pan: 0.15, revSend: 0.48,
    });
  });

  // =========================================================================
  // 17. SCENE 16 (95.0s - 101.0s, Orchestrator x Gemini 4 Live · 极其猫)
  // =========================================================================
  // Bar 1 (95.0 - 97.1): 4-part covalent synth choir/orchestra unison
  addPadChord(95.0, 2.2, [50, 57, 62, 66, 69, 73, 78], { amp: 0.24, wave: 'saw', detune: 0.007, lpf: 3400, revSend: 0.5 });
  addTone({ t0: 95.0, dur: 2.2, freq: midiToHz(38), amp: 0.22, wave: 'sine', toSub: true });
  for (let b = 0; b < 12; b++) {
    addKick(95.0 + b * 0.5, 0.26, 125, 48, 0.16);
    if (b % 2 === 1) addHat(95.0 + b * 0.5, 0.075, 0.04, 0.2);
  }
  // Bar 2 (t=97.80s, localBar=1.40): Adorable Synth Meow Pluck (E5 -> A5 -> F#5)
  addTone({
    t0: 97.80, dur: 0.20, freq: midiToHz(76), freqEnd: midiToHz(81),
    amp: 0.36, wave: 'saw', lpf: 3200, attack: 0.012, decay: 0.12, sustain: 0.78, release: 0.04, pan: 0, revSend: 0.45,
  });
  addTone({
    t0: 97.98, dur: 0.30, freq: midiToHz(81), freqEnd: midiToHz(78),
    amp: 0.32, wave: 'saw', lpf: 2400, attack: 0.01, decay: 0.18, sustain: 0.38, release: 0.08, pan: 0, revSend: 0.48,
  });
  // Warm golden celebration major chords & pop thumbs-up bubbles (98.0..101.0)
  addPadChord(98.0, 3.0, [50, 57, 62, 66, 73, 78], { amp: 0.25, wave: 'saw', lpf: 3400, attack: 0.05, revSend: 0.55 });
  addTone({ t0: 98.0, dur: 3.0, freq: midiToHz(38), amp: 0.22, wave: 'sine', toSub: true });
  [98.35, 98.75, 99.15, 99.65, 100.15].forEach((ts, k) => {
    addTone({
      t0: ts, dur: 0.18, freq: midiToHz(74 + k * 2), freqEnd: midiToHz(78 + k * 2),
      amp: 0.18, wave: 'sine', attack: 0.005, decay: 0.1, sustain: 0.25, release: 0.04, pan: (k % 2 ? 0.45 : -0.45), revSend: 0.38,
    });
  });

  // =========================================================================
  // 18. OUTRO (101.0s - 119.0s, Periodic Table of Intelligence)
  // =========================================================================
  // 101.0 - 105.0: Grand Orchestral Theme Reprise in D Major / F# Lydian
  addPadChord(101.0, 4.0, [38, 50, 57, 62, 66, 69, 73, 78], { amp: 0.20, wave: 'saw', detune: 0.006, lpf: 2800, attack: 0.2, release: 0.6, revSend: 0.58 });
  [
    { t: 101.0, m: 74, d: 0.9 },
    { t: 101.9, m: 81, d: 0.9 },
    { t: 102.8, m: 85, d: 1.0 },
    { t: 103.8, m: 90, d: 1.4 },
  ].forEach((n) => {
    addTone({ t0: n.t, dur: n.d, freq: midiToHz(n.m), amp: 0.15, wave: 'saw', lpf: 3400, attack: 0.04, vibRate: 4.8, vibDepth: 0.005, revSend: 0.55 });
  });

  // 105.0 - 111.0: 4 Spotlight Spectral Chimes landing on strong beats
  const spotlights = [
    { t: 105.0, midis: [74, 81, 88], pan: -0.5 }, // 1 H
    { t: 106.5, midis: [73, 78, 85], pan: -0.18 }, // 6 C
    { t: 108.0, midis: [71, 78, 83], pan: 0.18 }, // 10 Ne
    { t: 109.5, midis: [69, 76, 81], pan: 0.5 }, // 18 Ar
  ];
  for (const sp of spotlights) {
    for (const m of sp.midis) {
      addTone({
        t0: sp.t, dur: 1.8, freq: midiToHz(m), amp: 0.11,
        wave: 'fm', fmRatio: 2.0, fmIndex: 1.7, attack: 0.005, decay: 1.0, sustain: 0.12, release: 0.5, pan: sp.pan, revSend: 0.62,
      });
    }
  }

  // 111.0 - 116.2: Warm symphonic pad decrescendo gently receding
  addPadChord(111.0, 5.2, [50, 57, 62, 66, 73], { amp: 0.13, wave: 'tri', lpf: 1200, attack: 0.3, release: 1.8, revSend: 0.65 });

  // 116.5 & 117.5: Pure Crystal Chimes decaying naturally to silence by 119.0s
  addTone({
    t0: 116.50, dur: 2.35, freq: midiToHz(81), amp: 0.16,
    wave: 'fm', fmRatio: 2.0, fmIndex: 1.2, attack: 0.006, decay: 1.4, sustain: 0.04, release: 0.7, pan: -0.15, revSend: 0.58,
  });
  addTone({
    t0: 117.50, dur: 1.42, freq: midiToHz(86), amp: 0.15,
    wave: 'fm', fmRatio: 2.0, fmIndex: 1.0, attack: 0.006, decay: 0.9, sustain: 0.02, release: 0.45, pan: 0.15, revSend: 0.58,
  });

  // =========================================================================
  // 19. Section-Level Biquad Filtering (Scene 10 Bar 2-3 Heavy Dark Low-Pass)
  // =========================================================================
  const slumpStart = Math.floor(61.0 * sampleRate);
  const slumpEnd = Math.floor(65.0 * sampleRate);
  applyBiquadRange(dryL, dryR, slumpStart, slumpEnd, sampleRate, 'lowpass', 240, 0.85);
  applyBiquadRange(revL, revR, slumpStart, slumpEnd, sampleRate, 'lowpass', 240, 0.85);

  // =========================================================================
  // 20. Master Stereo Cross-Delay / Lush Micro-Reverb + Soft Limiter Bus
  // =========================================================================
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const d1 = Math.max(1, Math.round(0.037 * sampleRate)); // 37ms early reflection L
  const d2 = Math.max(1, Math.round(0.053 * sampleRate)); // 53ms early reflection R
  const d3 = Math.max(1, Math.round(0.187 * sampleRate)); // 187ms stereo tap L
  const d4 = Math.max(1, Math.round(0.251 * sampleRate)); // 251ms stereo tap R

  const tailMuteSample = Math.floor(116.4 * sampleRate); // keep final crystal chime tail pure & dry after 116.4s
  const fadeInSamples = Math.floor(0.025 * sampleRate);
  const fadeOutSamples = Math.floor(0.12 * sampleRate);
  const fadeOutStart = totalSamples - fadeOutSamples;

  for (let i = 0; i < totalSamples; i++) {
    let wetL = 0;
    let wetR = 0;
    if (i >= d1) wetL += revL[i - d1] * 0.34;
    if (i >= d2) wetR += revR[i - d2] * 0.34;
    if (i >= d3) wetL += revR[i - d3] * 0.24;
    if (i >= d4) wetR += revL[i - d4] * 0.22;

    // Gentle damping on Scene 10 Bar 2-3 & Outro crystal silence
    const wetGain = (i >= slumpStart && i < slumpEnd)
      ? 0.25
      : (i >= tailMuteSample ? 0.35 : 0.72);

    let outL = dryL[i] + sub[i] + wetL * wetGain;
    let outR = dryR[i] + sub[i] + wetR * wetGain;

    // Smooth edge fades (no click at t=0 or t=119s)
    if (i < fadeInSamples) {
      const g = i / fadeInSamples;
      outL *= g;
      outR *= g;
    } else if (i >= fadeOutStart) {
      const g = Math.max(0, (totalSamples - i) / fadeOutSamples);
      outL *= g;
      outR *= g;
    }

    // Soft tanh limiter calibrated for rich headroom and peak in 0.85..0.95
    left[i] = 0.94 * Math.tanh(outL * 1.75);
    right[i] = 0.94 * Math.tanh(outR * 1.75);
  }

  return {
    sampleRate,
    duration,
    left,
    right,
    channels: [left, right],
  };
}
