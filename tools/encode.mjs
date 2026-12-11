import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ffmpegStatic from 'ffmpeg-static';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

function resolveFfmpegBin() {
  if (ffmpegStatic && fs.existsSync(ffmpegStatic)) {
    return ffmpegStatic;
  }
  return 'ffmpeg';
}

function parseArgs(argv) {
  const args = {
    frames: path.join(WORKSPACE_ROOT, '.tmp', 'frames', 'frame_%05d.png'),
    fps: 30,
    audio: null,
    out: path.join(WORKSPACE_ROOT, 'out', 'gemini-history.mp4'),
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--frames' && argv[i + 1]) {
      args.frames = path.resolve(WORKSPACE_ROOT, argv[++i]);
    } else if (arg.startsWith('--frames=')) {
      args.frames = path.resolve(WORKSPACE_ROOT, arg.slice('--frames='.length));
    } else if (arg === '--fps' && argv[i + 1]) {
      args.fps = Number(argv[++i]);
    } else if (arg.startsWith('--fps=')) {
      args.fps = Number(arg.slice('--fps='.length));
    } else if (arg === '--audio' && argv[i + 1]) {
      args.audio = path.resolve(WORKSPACE_ROOT, argv[++i]);
    } else if (arg.startsWith('--audio=')) {
      args.audio = path.resolve(WORKSPACE_ROOT, arg.slice('--audio='.length));
    } else if (arg === '--out' && argv[i + 1]) {
      args.out = path.resolve(WORKSPACE_ROOT, argv[++i]);
    } else if (arg.startsWith('--out=')) {
      args.out = path.resolve(WORKSPACE_ROOT, arg.slice('--out='.length));
    }
  }

  return args;
}

export async function encodeVideo({ framesPattern, fps = 30, audioPath = null, outPath }) {
  const resolvedOut = path.resolve(WORKSPACE_ROOT, outPath);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });

  const resolvedFrames = path.resolve(WORKSPACE_ROOT, framesPattern);
  const zeroFrame = resolvedFrames.replace(/%0(\d+)d/, (_, w) => '0'.repeat(Number(w)));
  const startNumber = fs.existsSync(zeroFrame) ? 0 : 1;

  const hasAudio = Boolean(audioPath && fs.existsSync(path.resolve(WORKSPACE_ROOT, audioPath)));
  const ffmpegBin = resolveFfmpegBin();

  const ffArgs = [
    '-y',
    '-framerate',
    String(fps),
    '-start_number',
    String(startNumber),
    '-i',
    resolvedFrames,
  ];

  if (hasAudio) {
    ffArgs.push('-i', path.resolve(WORKSPACE_ROOT, audioPath));
  }

  ffArgs.push(
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '18',
    '-preset',
    'medium',
    '-r',
    String(fps),
    '-movflags',
    '+faststart'
  );

  if (hasAudio) {
    ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  } else {
    ffArgs.push('-an');
  }

  ffArgs.push(resolvedOut);

  console.log(`[encode] Running: ${ffmpegBin} ${ffArgs.join(' ')}`);

  await new Promise((resolve, reject) => {
    const child = spawn(ffmpegBin, ffArgs, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });

  console.log(`[encode] Saved video: ${resolvedOut}`);
  return resolvedOut;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const args = parseArgs(process.argv.slice(2));
  encodeVideo({
    framesPattern: args.frames,
    fps: args.fps,
    audioPath: args.audio,
    outPath: args.out,
  }).catch((err) => {
    console.error('[encode] Failed:', err);
    process.exit(1);
  });
}
