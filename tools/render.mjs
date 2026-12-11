import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { startStaticServer } from './server.mjs';
import { launchBrowser } from './browser.mjs';
import { encodeVideo } from './encode.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    fps: 30,
    workers: 6,
    out: path.join(WORKSPACE_ROOT, 'out', 'gemini-history.mp4'),
    audio: null,
    keepTmp: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--fps' && argv[i + 1]) {
      args.fps = Number(argv[++i]);
    } else if (arg.startsWith('--fps=')) {
      args.fps = Number(arg.slice('--fps='.length));
    } else if (arg === '--workers' && argv[i + 1]) {
      args.workers = Math.max(1, Number(argv[++i]));
    } else if (arg.startsWith('--workers=')) {
      args.workers = Math.max(1, Number(arg.slice('--workers='.length)));
    } else if (arg === '--out' && argv[i + 1]) {
      args.out = path.resolve(WORKSPACE_ROOT, argv[++i]);
    } else if (arg.startsWith('--out=')) {
      args.out = path.resolve(WORKSPACE_ROOT, arg.slice('--out='.length));
    } else if (arg === '--audio' && argv[i + 1]) {
      args.audio = path.resolve(WORKSPACE_ROOT, argv[++i]);
    } else if (arg.startsWith('--audio=')) {
      args.audio = path.resolve(WORKSPACE_ROOT, arg.slice('--audio='.length));
    } else if (arg === '--keep-tmp') {
      args.keepTmp = true;
    }
  }

  return args;
}

function writeStereoWav16(wavPath, left, right, sampleRate = 48000) {
  const numFrames = Math.min(left.length, right.length);
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const buffer = Buffer.allocUnsafe(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  fs.mkdirSync(path.dirname(wavPath), { recursive: true });
  fs.writeFileSync(wavPath, buffer);
}

async function prepareAudioIfAvailable(explicitAudio, duration, fps) {
  if (explicitAudio && fs.existsSync(explicitAudio)) {
    return explicitAudio;
  }
  const defaultWav = path.join(WORKSPACE_ROOT, '.tmp', 'track.wav');
  const synthPath = path.join(WORKSPACE_ROOT, 'audio', 'synth.mjs');
  if (!fs.existsSync(synthPath)) {
    return fs.existsSync(defaultWav) ? defaultWav : null;
  }
  try {
    const mod = await import(pathToFileURL(synthPath).href);
    if (typeof mod.synthesizeTrack !== 'function') {
      return fs.existsSync(defaultWav) ? defaultWav : null;
    }
    const sampleRate = 48000;
    const res = await mod.synthesizeTrack({ duration, sampleRate, fps, bpm: 120 });
    if (!res) return fs.existsSync(defaultWav) ? defaultWav : null;
    const left = res.left || res.channels?.[0] || res.channelData?.[0] || res[0];
    const right = res.right || res.channels?.[1] || res.channelData?.[1] || res[1] || left;
    if (!left || !right) return fs.existsSync(defaultWav) ? defaultWav : null;
    writeStereoWav16(defaultWav, left, right, res.sampleRate || sampleRate);
    console.log(`[render] Synthesized fresh audio track: ${defaultWav}`);
    return defaultWav;
  } catch (err) {
    console.warn(`[render] Audio synthesis skipped (${err.message})`);
    return fs.existsSync(defaultWav) ? defaultWav : null;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const fps = args.fps === 60 ? 60 : 30;
  const tmpDir = path.join(WORKSPACE_ROOT, '.tmp');
  const framesDir = path.join(tmpDir, 'frames');

  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  const server = await startStaticServer(0, WORKSPACE_ROOT);
  const browser = await launchBrowser();

  let totalDuration = 119.0;
  let audioPath = null;

  try {
    const url = `${server.url}/?headless=1&fps=${fps}`;
    const pages = [];
    const pageErrors = [];

    for (let w = 0; w < args.workers; w++) {
      const page = await browser.newPage();
      await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
      page.on('pageerror', (err) => pageErrors.push(err.message || String(err)));
      await page.goto(url, { waitUntil: 'networkidle0' });
      await page.waitForFunction(
        () => typeof window.renderFrameAt === 'function' && window.__GEMINI_FILM__
      );
      pages.push(page);
    }

    totalDuration = await pages[0].evaluate(() => window.__GEMINI_FILM__.TOTAL_DURATION || 119.0);
    const totalFrames = Math.round(totalDuration * fps);
    console.log(
      `[render] Rendering ${totalFrames} frames (${totalDuration.toFixed(1)}s @ ${fps} FPS) using ${pages.length} worker(s)...`
    );

    let nextIndex = 0;
    let completed = 0;
    const startMs = Date.now();
    const logInterval = Math.max(1, Math.floor(totalFrames / 20));

    async function workerLoop(page) {
      while (true) {
        const idx = nextIndex++;
        if (idx >= totalFrames) break;
        const t = idx / fps;

        const dataUrl = await page.evaluate((time) => {
          window.renderFrameAt(time);
          const c = document.getElementById('stage');
          return c.toDataURL('image/png');
        }, t);

        const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
        const frameFile = path.join(framesDir, `frame_${String(idx).padStart(5, '0')}.png`);
        fs.writeFileSync(frameFile, Buffer.from(base64, 'base64'));

        completed++;
        if (completed % logInterval === 0 || completed === totalFrames) {
          const pct = ((completed / totalFrames) * 100).toFixed(1);
          const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
          console.log(`[render] ${completed}/${totalFrames} (${pct}%) elapsed=${elapsed}s`);
        }
      }
    }

    await Promise.all(pages.map((p) => workerLoop(p)));
    await Promise.all(pages.map((p) => p.close()));

    if (pageErrors.length > 0) {
      throw new Error(`Page errors during render: ${pageErrors.join('; ')}`);
    }

    audioPath = await prepareAudioIfAvailable(args.audio, totalDuration, fps);
  } finally {
    await browser.close();
    await server.close();
  }

  await encodeVideo({
    framesPattern: path.join(framesDir, 'frame_%05d.png'),
    fps,
    audioPath,
    outPath: args.out,
  });

  if (!args.keepTmp) {
    fs.rmSync(framesDir, { recursive: true, force: true });
    if (audioPath && audioPath.startsWith(tmpDir)) {
      fs.rmSync(audioPath, { force: true });
    }
    try {
      if (fs.existsSync(tmpDir) && fs.readdirSync(tmpDir).length === 0) {
        fs.rmdirSync(tmpDir);
      }
    } catch {
      // ignore if non-empty
    }
    console.log('[render] Temporary frames cleaned.');
  }
}

main().catch((err) => {
  console.error('[render] Failed:', err);
  process.exit(1);
});
