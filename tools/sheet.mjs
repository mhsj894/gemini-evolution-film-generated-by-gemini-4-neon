import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer } from './server.mjs';
import { launchBrowser } from './browser.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  let out = path.join(WORKSPACE_ROOT, 'out', 'contact-sheet.png');
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) {
      out = path.resolve(WORKSPACE_ROOT, argv[++i]);
    } else if (argv[i].startsWith('--out=')) {
      out = path.resolve(WORKSPACE_ROOT, argv[i].slice('--out='.length));
    }
  }
  return { out };
}

async function main() {
  const { out } = parseArgs(process.argv.slice(2));
  fs.mkdirSync(path.dirname(out), { recursive: true });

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

    const dataUrl = await page.evaluate(() => {
      const { SCENES, TOTAL_DURATION } = window.__GEMINI_FILM__;
      const stage = document.getElementById('stage');

      const PAD = 24;
      const TILE_W = 320;
      const TILE_H = 180;
      const GAP_X = 12;
      const GUTTER = 36;
      const BLOCK_W = TILE_W * 3 + GAP_X * 2; // 984
      const SHEET_W = PAD * 2 + BLOCK_W * 2 + GUTTER; // 2052

      const TITLE_H = 54;
      const STRIP_HDR_H = 30;
      const TILE_HDR_H = 22;
      const TOP_STRIP_H = STRIP_HDR_H + TILE_HDR_H + TILE_H; // 232
      const SECTION_GAP = 26;
      const ROW_HDR_H = 26;
      const ROW_BEAT_H = 20;
      const ROW_H = ROW_HDR_H + ROW_BEAT_H + TILE_H; // 226
      const ROW_GAP = 14;

      const SHEET_H =
        PAD +
        TITLE_H +
        TOP_STRIP_H +
        SECTION_GAP +
        8 * ROW_H +
        7 * ROW_GAP +
        PAD; // 2224

      const sheet = document.createElement('canvas');
      sheet.width = SHEET_W;
      sheet.height = SHEET_H;
      const sctx = sheet.getContext('2d');
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = 'high';

      // Dark studio background
      sctx.fillStyle = '#0B0E14';
      sctx.fillRect(0, 0, SHEET_W, SHEET_H);

      // Header Banner
      sctx.fillStyle = '#131926';
      sctx.fillRect(PAD, PAD, SHEET_W - PAD * 2, 42);
      sctx.strokeStyle = '#273247';
      sctx.lineWidth = 1;
      sctx.strokeRect(PAD + 0.5, PAD + 0.5, SHEET_W - PAD * 2 - 1, 41);

      sctx.fillStyle = '#F2F6FF';
      sctx.font = "bold 20px 'Microsoft YaHei', 'Segoe UI', sans-serif";
      sctx.textBaseline = 'middle';
      sctx.fillText(
        'GEMINI EVOLUTION: 1.0 TO PERIODIC TABLE — 3-BEAT CONTACT SHEET',
        PAD + 16,
        PAD + 21
      );

      sctx.fillStyle = '#8FA3C4';
      sctx.font = "14px 'Consolas', 'Courier New', monospace";
      sctx.textAlign = 'right';
      sctx.fillText(
        `1920x1080 · ${TOTAL_DURATION.toFixed(1)}s · 120 BPM · 54 KEYFRAMES`,
        SHEET_W - PAD - 16,
        PAD + 21
      );
      sctx.textAlign = 'left';

      function drawTile(t, x, y, label, accent) {
        window.renderFrameAt(t);
        sctx.fillStyle = '#161D2B';
        sctx.fillRect(x, y, TILE_W, TILE_HDR_H);
        sctx.fillStyle = accent || '#4285F4';
        sctx.fillRect(x, y, 4, TILE_HDR_H);

        sctx.fillStyle = '#D8E3F5';
        sctx.font = "12px 'Consolas', 'Microsoft YaHei', monospace";
        sctx.textBaseline = 'middle';
        sctx.fillText(label, x + 10, y + TILE_HDR_H / 2);

        sctx.drawImage(stage, x, y + TILE_HDR_H, TILE_W, TILE_H);
        sctx.strokeStyle = '#2A364C';
        sctx.lineWidth = 1;
        sctx.strokeRect(x + 0.5, y + 0.5, TILE_W - 1, TILE_HDR_H + TILE_H - 1);
      }

      // Top Strip: Intro (2 tiles) + Outro (4 tiles)
      const topY = PAD + TITLE_H;
      const introScene = SCENES[0] || { startSec: 0, endSec: 5, accent: '#4285F4' };
      const outroScene = SCENES[17] || { startSec: 101, endSec: 119, accent: '#FFB830' };

      sctx.fillStyle = '#9BB0D1';
      sctx.font = "bold 14px 'Microsoft YaHei', 'Segoe UI', sans-serif";
      sctx.textBaseline = 'middle';
      sctx.fillText('INTRO · 序章 (0.0s–5.0s)', PAD, topY + 14);

      const outroXStart = PAD + (TILE_W * 2 + GAP_X) + GUTTER;
      sctx.fillText('OUTRO · PERIODIC TABLE OF INTELLIGENCE (101.0s–119.0s)', outroXStart, topY + 14);

      const introTimes = [
        { t: 1.5, label: 'Intro Beat 1 · t=1.50s (Bar 0.75)' },
        { t: 4.2, label: 'Intro Beat 2 · t=4.20s (Bar 2.10)' },
      ];
      introTimes.forEach((item, idx) => {
        const tx = PAD + idx * (TILE_W + GAP_X);
        drawTile(item.t, tx, topY + STRIP_HDR_H, item.label, introScene.accent);
      });

      const outroTimes = [
        { t: 103.0, label: 'Outro 1 · Overview t=103.0s' },
        { t: 108.0, label: 'Outro 2 · Elements t=108.0s' },
        { t: 113.5, label: 'Outro 3 · Freeze t=113.5s' },
        { t: 117.5, label: 'Outro 4 · Departure t=117.5s' },
      ];
      outroTimes.forEach((item, idx) => {
        const tx = outroXStart + idx * (TILE_W + GAP_X);
        drawTile(item.t, tx, topY + STRIP_HDR_H, item.label, outroScene.accent);
      });

      // Main 16 Scenes (Left: 1-8, Right: 9-16), 3 beats each
      const gridY = topY + TOP_STRIP_H + SECTION_GAP;
      const beatOffsets = [
        { sec: 1.0, barTag: 'Bar +0.5' },
        { sec: 3.0, barTag: 'Bar +1.5' },
        { sec: 5.0, barTag: 'Bar +2.5' },
      ];

      for (let i = 1; i <= 16; i++) {
        const sc = SCENES[i];
        if (!sc) continue;
        const isRight = i > 8;
        const rowIdx = isRight ? i - 9 : i - 1;
        const blockX = isRight ? PAD + BLOCK_W + GUTTER : PAD;
        const rowY = gridY + rowIdx * (ROW_H + ROW_GAP);

        // Scene row header
        sctx.fillStyle = '#151C28';
        sctx.fillRect(blockX, rowY, BLOCK_W, ROW_HDR_H);
        sctx.fillStyle = sc.accent || '#4285F4';
        sctx.fillRect(blockX, rowY, 6, ROW_HDR_H);

        const numStr = String(i).padStart(2, '0');
        const headerText = `${numStr} · ${sc.era || ''} | ${sc.title || sc.label || sc.id}`;
        sctx.fillStyle = '#EEF4FF';
        sctx.font = "bold 13px 'Microsoft YaHei', 'Segoe UI', sans-serif";
        sctx.textBaseline = 'middle';
        sctx.fillText(headerText, blockX + 14, rowY + ROW_HDR_H / 2);

        sctx.fillStyle = '#8295B5';
        sctx.font = "12px 'Consolas', monospace";
        sctx.textAlign = 'right';
        sctx.fillText(
          `Phase ${sc.phase || '?'} · ${sc.startSec.toFixed(0)}s–${sc.endSec.toFixed(0)}s`,
          blockX + BLOCK_W - 10,
          rowY + ROW_HDR_H / 2
        );
        sctx.textAlign = 'left';

        // 3 beat tiles
        for (let b = 0; b < 3; b++) {
          const offset = beatOffsets[b];
          const t = sc.startSec + offset.sec;
          const tileX = blockX + b * (TILE_W + GAP_X);
          const tileY = rowY + ROW_HDR_H;

          window.renderFrameAt(t);

          sctx.fillStyle = '#101622';
          sctx.fillRect(tileX, tileY, TILE_W, ROW_BEAT_H);
          sctx.fillStyle = '#A8B9D6';
          sctx.font = "11px 'Consolas', monospace";
          sctx.textBaseline = 'middle';
          sctx.fillText(
            `${offset.barTag} · t=${t.toFixed(1)}s`,
            tileX + 8,
            tileY + ROW_BEAT_H / 2
          );

          sctx.drawImage(stage, tileX, tileY + ROW_BEAT_H, TILE_W, TILE_H);
          sctx.strokeStyle = '#29354B';
          sctx.lineWidth = 1;
          sctx.strokeRect(tileX + 0.5, tileY + 0.5, TILE_W - 1, ROW_BEAT_H + TILE_H - 1);
        }
      }

      return sheet.toDataURL('image/png');
    });

    if (pageErrors.length > 0) {
      throw new Error(`Page errors during contact sheet generation: ${pageErrors.join('; ')}`);
    }

    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(out, Buffer.from(base64, 'base64'));
    console.log(`Contact sheet saved: ${out}`);
  } finally {
    await browser.close();
    await server.close();
  }
}

main().catch((err) => {
  console.error('[sheet] Failed:', err);
  process.exit(1);
});
