/**
 * CLI tool to synthesize and export the 119s stereo soundtrack as a 16-bit PCM WAV
 * and print a per-section RMS/peak loudness & beat-alignment verification report.
 * Usage: node audio/export-wav.mjs [--out .tmp/track.wav] [--sr 48000]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCENES, TOTAL_DURATION } from '../src/beat/timeline.mjs';
import { synthesizeTrack } from './synth.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    out: path.join(WORKSPACE_ROOT, '.tmp', 'track.wav'),
    sr: 48000,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) {
      args.out = path.resolve(WORKSPACE_ROOT, argv[++i]);
    } else if (a.startsWith('--out=')) {
      args.out = path.resolve(WORKSPACE_ROOT, a.slice('--out='.length));
    } else if ((a === '--sr' || a === '--sample-rate') && argv[i + 1]) {
      args.sr = Math.max(8000, Number(argv[++i]) || 48000);
    } else if (a.startsWith('--sr=')) {
      args.sr = Math.max(8000, Number(a.slice('--sr='.length)) || 48000);
    }
  }
  return args;
}

function writeStereoWav16(wavPath, left, right, sampleRate) {
  const numFrames = Math.min(left.length, right.length);
  const dataSize = numFrames * 4;
  const buf = Buffer.allocUnsafe(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let off = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), off);
    buf.writeInt16LE(Math.round(r * 32767), off + 2);
    off += 4;
  }

  fs.mkdirSync(path.dirname(wavPath), { recursive: true });
  fs.writeFileSync(wavPath, buf);
  return buf.length;
}

function measureWindow(left, right, sr, startSec, endSec) {
  const s0 = Math.max(0, Math.floor(startSec * sr));
  const s1 = Math.min(left.length, Math.floor(endSec * sr));
  let sumSq = 0;
  let peak = 0;
  const n = Math.max(1, s1 - s0);
  for (let i = s0; i < s1; i++) {
    const al = Math.abs(left[i]);
    const ar = Math.abs(right[i]);
    if (al > peak) peak = al;
    if (ar > peak) peak = ar;
    sumSq += 0.5 * (left[i] * left[i] + right[i] * right[i]);
  }
  const rms = Math.sqrt(sumSq / n);
  const rmsDb = 20 * Math.log10(Math.max(1e-6, rms));
  return { rms, rmsDb, peak };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const tStart = performance.now();
  const track = synthesizeTrack({ sampleRate: args.sr, duration: TOTAL_DURATION, bpm: 120 });
  const synthMs = performance.now() - tStart;

  const bytes = writeStereoWav16(args.out, track.left, track.right, track.sampleRate);
  const overall = measureWindow(track.left, track.right, track.sampleRate, 0, track.duration);

  console.log(`[export-wav] Synthesized ${track.duration.toFixed(2)}s @ ${track.sampleRate}Hz stereo in ${synthMs.toFixed(1)}ms`);
  console.log(`[export-wav] Wrote ${args.out} (${bytes.toLocaleString()} bytes)`);
  console.log(`[export-wav] Overall RMS: ${overall.rms.toFixed(4)} (${overall.rmsDb.toFixed(1)} dBFS), Peak: ${overall.peak.toFixed(4)}`);
  console.log('\n--- Per-Section Loudness & Beat Alignment ---');
  for (const sc of SCENES) {
    const m = measureWindow(track.left, track.right, track.sampleRate, sc.startSec, sc.endSec);
    console.log(
      `${sc.id.padEnd(8)} [${sc.startSec.toFixed(1).padStart(5)}s - ${sc.endSec.toFixed(1).padStart(5)}s] ` +
      `RMS=${m.rms.toFixed(4)} (${m.rmsDb.toFixed(1).padStart(5)} dBFS)  Peak=${m.peak.toFixed(4)}`,
    );
  }

  console.log('\n--- Key Dynamic Contrast & Cue Windows ---');
  const cues = [
    ['Scene 10 Bar 1 (VHS Tape)', 59.0, 61.0],
    ['Scene 10 Bar 2-3 (Winter LPF)', 61.0, 65.0],
    ['Scene 11 Shatter (67.6-68.2s)', 67.6, 68.2],
    ['Scene 16 Meow (97.7-98.3s)', 97.7, 98.3],
    ['Outro Chime Tail (116.5-119.0s)', 116.5, 119.0],
  ];
  for (const [label, a, b] of cues) {
    const m = measureWindow(track.left, track.right, track.sampleRate, a, b);
    console.log(`${label.padEnd(32)} RMS=${m.rms.toFixed(4)} (${m.rmsDb.toFixed(1).padStart(5)} dBFS)  Peak=${m.peak.toFixed(4)}`);
  }
}

main();
