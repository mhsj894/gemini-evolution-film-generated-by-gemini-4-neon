import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

export function findBrowserExecutable() {
  const candidates = [];

  if (process.env.CHROME_PATH) {
    candidates.push(process.env.CHROME_PATH);
  }

  const localAppData = process.env.LOCALAPPDATA || '';
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

  candidates.push(
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    ...(localAppData ? [path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe')] : []),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ...(localAppData ? [path.join(localAppData, 'Microsoft', 'Edge', 'Application', 'msedge.exe')] : [])
  );

  const seen = new Set();
  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    try {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // ignore inaccessible paths
    }
  }

  throw new Error(
    'Could not locate Chrome or Edge executable. Set CHROME_PATH environment variable to your browser binary.'
  );
}

export async function launchBrowser(options = {}) {
  const executablePath = options.executablePath || findBrowserExecutable();
  const tmpRoot = path.join(WORKSPACE_ROOT, '.tmp');
  fs.mkdirSync(tmpRoot, { recursive: true });
  const userDataDir = options.userDataDir || fs.mkdtempSync(path.join(tmpRoot, 'chrome-'));

  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: options.headless ?? true,
      userDataDir,
      defaultViewport: options.defaultViewport ?? {
        width: 1920,
        height: 1080,
        deviceScaleFactor: 1,
      },
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-gpu-sandbox',
        '--disable-accelerated-2d-canvas',
        '--autoplay-policy=no-user-gesture-required',
        '--window-size=1920,1080',
        ...(options.args || []),
      ],
    });
  } catch (err) {
    if (!options.userDataDir) {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {
        // best-effort cleanup
      }
    }
    throw err;
  }

  if (!options.userDataDir) {
    const origClose = browser.close.bind(browser);
    browser.close = async () => {
      try {
        await origClose();
      } finally {
        try {
          fs.rmSync(userDataDir, { recursive: true, force: true });
        } catch {
          // best-effort cleanup
        }
      }
    };
  }

  return browser;
}
