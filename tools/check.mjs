import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer } from './server.mjs';
import { launchBrowser } from './browser.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

function collectMjsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMjsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.mjs')) {
      results.push(full);
    }
  }
  return results;
}

function scanForNonDeterministicCalls() {
  const srcDir = path.join(WORKSPACE_ROOT, 'src');
  const files = collectMjsFiles(srcDir);
  const violations = [];
  const patterns = [
    { name: 'Math.random(', regex: /Math\.random\s*\(/ },
    { name: 'Date.now(', regex: /Date\.now\s*\(/ },
  ];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      for (const pat of patterns) {
        if (pat.regex.test(line)) {
          violations.push({
            file: path.relative(WORKSPACE_ROOT, file),
            line: idx + 1,
            pattern: pat.name,
            text: line.trim(),
          });
        }
      }
    });
  }

  return { fileCount: files.length, violations };
}

async function captureHashes(browser, url, timestamps) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message || String(err)));

  try {
    await page.goto(url, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => typeof window.renderFrameAt === 'function');

    const results = new Map();
    for (const t of timestamps) {
      const dataUrl = await page.evaluate((time) => {
        window.renderFrameAt(time);
        const canvas = document.getElementById('stage');
        return canvas.toDataURL('image/png');
      }, t);

      const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
      const hash = crypto.createHash('sha256').update(Buffer.from(base64, 'base64')).digest('hex');
      results.set(t, hash);
    }

    if (pageErrors.length > 0) {
      throw new Error(`Page errors: ${pageErrors.join('; ')}`);
    }

    return results;
  } finally {
    await page.close();
  }
}

async function main() {
  let failed = false;

  console.log('=== Determinism & Integrity Check ===');

  // 1. Static source scan
  const scan = scanForNonDeterministicCalls();
  if (scan.violations.length > 0) {
    failed = true;
    console.error(`[FAIL] Found ${scan.violations.length} forbidden non-deterministic call(s) in src/:`);
    for (const v of scan.violations) {
      console.error(`  - ${v.file}:${v.line} (${v.pattern}) -> ${v.text}`);
    }
  } else {
    console.log(`[PASS] Source scan clean (${scan.fileCount} .mjs files in src/, 0 Math.random(/Date.now( found)`);
  }

  // 2. Render determinism check across two independent browser passes & scrambled order
  const testTimestamps = [
    { label: 'Intro', t: 2.5 },
    { label: 'Phase 1 (Scene 02)', t: 14.0 },
    { label: 'Phase 2 (Scene 07)', t: 44.0 },
    { label: 'Phase 2 Slump (Scene 10)', t: 62.5 },
    { label: 'Phase 3 (Scene 13)', t: 80.5 },
    { label: 'Outro', t: 108.5 },
  ];

  const pass1Order = testTimestamps.map((x) => x.t);
  const pass2Order = [80.5, 2.5, 108.5, 14.0, 62.5, 44.0];

  const server = await startStaticServer(0, WORKSPACE_ROOT);
  const browser = await launchBrowser();

  try {
    const url = `${server.url}/?headless=1`;
    const pass1 = await captureHashes(browser, url, pass1Order);
    const pass2 = await captureHashes(browser, url, pass2Order);

    for (const item of testTimestamps) {
      const h1 = pass1.get(item.t);
      const h2 = pass2.get(item.t);
      const match = Boolean(h1 && h2 && h1 === h2);
      if (!match) {
        failed = true;
        console.error(`[FAIL] ${item.label} (t=${item.t}s): ${h1} !== ${h2}`);
      } else {
        console.log(`[PASS] ${item.label} (t=${item.t.toFixed(1)}s): sha256=${h1.slice(0, 16)}...`);
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }

  if (failed) {
    console.error('CHECK SUMMARY: FAIL');
    process.exit(1);
  }
  console.log('CHECK SUMMARY: PASS');
}

main().catch((err) => {
  console.error('[check] Failed:', err);
  process.exit(1);
});
