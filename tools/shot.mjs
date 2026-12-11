import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer } from './server.mjs';
import { launchBrowser } from './browser.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    t: null,
    scene: null,
    offset: null,
    out: path.join(WORKSPACE_ROOT, 'out', 'shot.png'),
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--t' && argv[i + 1] !== undefined) {
      args.t = Number(argv[++i]);
    } else if (arg.startsWith('--t=')) {
      args.t = Number(arg.slice('--t='.length));
    } else if (arg === '--scene' && argv[i + 1] !== undefined) {
      args.scene = argv[++i];
    } else if (arg.startsWith('--scene=')) {
      args.scene = arg.slice('--scene='.length);
    } else if (arg === '--offset' && argv[i + 1] !== undefined) {
      args.offset = Number(argv[++i]);
    } else if (arg.startsWith('--offset=')) {
      args.offset = Number(arg.slice('--offset='.length));
    } else if (arg === '--out' && argv[i + 1] !== undefined) {
      args.out = path.resolve(WORKSPACE_ROOT, argv[++i]);
    } else if (arg.startsWith('--out=')) {
      args.out = path.resolve(WORKSPACE_ROOT, arg.slice('--out='.length));
    }
  }

  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(path.dirname(args.out), { recursive: true });

  const server = await startStaticServer(0, WORKSPACE_ROOT);
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message || String(err)));

    await page.goto(`${server.url}/?headless=1`, { waitUntil: 'networkidle0' });
    await page.waitForFunction(
      () => typeof window.renderFrameAt === 'function' && window.__GEMINI_FILM__?.SCENES
    );

    const targetT = await page.evaluate(({ t, scene, offset }) => {
      if (typeof t === 'number' && Number.isFinite(t)) return t;
      const scenes = window.__GEMINI_FILM__.SCENES;
      if (scene) {
        const needle = String(scene).toLowerCase();
        const found = scenes.find(
          (s) =>
            s.id.toLowerCase() === needle ||
            String(s.index) === needle ||
            s.id.toLowerCase() === `scene${needle.padStart(2, '0')}`
        );
        if (!found) {
          throw new Error(`Scene not found: ${scene}`);
        }
        const off = typeof offset === 'number' && Number.isFinite(offset) ? offset : 1.0;
        return Math.min(found.endSec - 0.01, found.startSec + off);
      }
      return 0;
    }, args);

    await page.evaluate((t) => window.renderFrameAt(t), targetT);

    const stage = await page.$('#stage');
    if (!stage) {
      throw new Error('#stage canvas element not found');
    }
    await stage.screenshot({ path: args.out, type: 'png' });

    if (pageErrors.length > 0) {
      throw new Error(`Page errors during shot: ${pageErrors.join('; ')}`);
    }

    console.log(`Shot saved: ${args.out} (t=${targetT.toFixed(3)}s)`);
  } finally {
    await browser.close();
    await server.close();
  }
}

main().catch((err) => {
  console.error('[shot] Failed:', err);
  process.exit(1);
});
