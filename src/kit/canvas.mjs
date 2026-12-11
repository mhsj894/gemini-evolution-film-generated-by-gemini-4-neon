/**
 * Canvas constants, design palettes, backgrounds, and deterministic text layout helpers.
 */

import { createRng } from './prng.mjs';

export const W = 1920;
export const H = 1080;

export const SAFE = {
  left: 80,
  right: 1840,
  top: 80,
  bottom: 1000,
  width: 1760,
  height: 920,
};

export const CONTENT = {
  x: 80,
  y: 120,
  w: 1760,
  h: 790,
  bottom: 910,
};

export const SUBTITLE_BAND = {
  y: 930,
  h: 120,
  centerY: 990,
};

export const FONTS = {
  sans: "'Microsoft YaHei', 'SimHei', 'Segoe UI', sans-serif",
  serif: "'Georgia', 'SimSun', 'Times New Roman', serif",
  mono: "'Consolas', 'Courier New', monospace",
};

export const PALETTE = {
  // Phase 1: Blueprint / Aged Parchment + Google Classic 4
  parchment: '#F4F1E8',
  parchmentDeep: '#E9E3D3',
  ink: '#1A2230',
  inkMuted: '#4A5568',
  blueprintGrid: '#D8D3C4',
  googleBlue: '#4285F4',
  googleRed: '#EA4335',
  googleYellow: '#FBBC05',
  googleGreen: '#34A853',

  // Phase 2: Pop / Terminal / Slump
  popYellow: '#FFE047',
  popDark: '#10131C',
  terminalBg: '#0A1016',
  phosphor: '#2DFF8F',
  veoCyan: '#00D4FF',
  slumpBg: '#11141B',
  slumpSlate: '#8B9BB4',
  spotlight: '#DCE6F5',

  // Phase 3: Spectral Obsidian Lab & Atomic Accents
  labBg: '#06080E',
  labSurface: '#0D1322',
  argon: '#7B61FF',
  argonCyan: '#5AD2FF',
  carbon: '#F4F8FF',
  carbonCool: '#C8DCFF',
  hydrogen: '#FF2A85',
  hydrogenCyan: '#00F0FF',
  neon: '#FF4D1A',
  neonAmber: '#FF8C24',
  catGold: '#FFB830',
  catCream: '#FFE082',

  phase1: {
    bg: '#F4F1E8',
    fg: '#1A2230',
    grid: '#D8D3C4',
    accents: ['#4285F4', '#EA4335', '#FBBC05', '#34A853'],
  },
  phase2: {
    pop: '#FFE047',
    terminal: '#0A1016',
    phosphor: '#2DFF8F',
    slump: '#11141B',
    spotlight: '#DCE6F5',
  },
  phase3: {
    bg: '#06080E',
    argon: '#7B61FF',
    argonAlt: '#5AD2FF',
    carbon: '#F4F8FF',
    hydrogen: '#FF2A85',
    hydrogenAlt: '#00F0FF',
    neon: '#FF4D1A',
    neonAlt: '#FF8C24',
    catGold: '#FFB830',
    catAlt: '#FFE082',
  },
};

export function roundRectPath(ctx, x, y, w, h, r = 0) {
  const maxR = Math.min(Math.abs(w), Math.abs(h)) * 0.5;
  const rad = Math.max(0, Math.min(r, maxR));
  ctx.beginPath();
  if (rad <= 0.001) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fillStyle) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  if (fillStyle !== undefined) ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.restore();
}

export function strokeRoundRect(ctx, x, y, w, h, r, strokeStyle, lineWidth = 2) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  if (strokeStyle !== undefined) ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

export function drawGrid(ctx, opts = {}) {
  const {
    x = 0,
    y = 0,
    w = W,
    h = H,
    step = 40,
    majorEvery = 4,
    color = 'rgba(26, 34, 48, 0.06)',
    majorColor = 'rgba(26, 34, 48, 0.13)',
    lineWidth = 1,
  } = opts;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const cols = Math.ceil(w / step);
  const rows = Math.ceil(h / step);

  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= cols; i++) {
    if (majorEvery > 0 && i % majorEvery === 0) continue;
    const gx = Math.round(x + i * step) + 0.5;
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
  }
  for (let j = 0; j <= rows; j++) {
    if (majorEvery > 0 && j % majorEvery === 0) continue;
    const gy = Math.round(y + j * step) + 0.5;
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
  }
  ctx.stroke();

  if (majorEvery > 0) {
    ctx.strokeStyle = majorColor;
    ctx.beginPath();
    for (let i = 0; i <= cols; i += majorEvery) {
      const gx = Math.round(x + i * step) + 0.5;
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
    }
    for (let j = 0; j <= rows; j += majorEvery) {
      const gy = Math.round(y + j * step) + 0.5;
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

const FIBER_CACHE = new Map();
function getPaperFibers(seed) {
  if (FIBER_CACHE.has(seed)) return FIBER_CACHE.get(seed);
  const rng = createRng(`paper:${seed}`);
  const fibers = [];
  for (let i = 0; i < 160; i++) {
    fibers.push({
      x: rng.range(0, W),
      y: rng.range(0, H),
      len: rng.range(10, 42),
      ang: rng.range(0, Math.PI * 2),
      alpha: rng.range(0.025, 0.075),
      dark: rng.chance(0.6),
    });
  }
  const specks = [];
  for (let i = 0; i < 220; i++) {
    specks.push({
      x: rng.range(0, W),
      y: rng.range(0, H),
      r: rng.range(0.6, 1.8),
      alpha: rng.range(0.03, 0.08),
    });
  }
  const entry = { fibers, specks };
  FIBER_CACHE.set(seed, entry);
  return entry;
}

export function drawBlueprintPaper(ctx, opts = {}) {
  const {
    seed = 42,
    bg = PALETTE.parchment,
    gridColor = 'rgba(130, 122, 104, 0.16)',
    majorColor = 'rgba(110, 102, 86, 0.28)',
    step = 40,
    vignette = true,
  } = opts;

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle parchment radial warmth
  const warm = ctx.createRadialGradient(W * 0.5, H * 0.44, 140, W * 0.5, H * 0.5, 1180);
  warm.addColorStop(0, 'rgba(255, 253, 248, 0.55)');
  warm.addColorStop(0.7, 'rgba(244, 241, 232, 0.0)');
  warm.addColorStop(1, 'rgba(205, 195, 174, 0.42)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, W, H);

  drawGrid(ctx, {
    step,
    majorEvery: 4,
    color: gridColor,
    majorColor,
  });

  // Deterministic paper grain & fine fibers
  const { fibers, specks } = getPaperFibers(seed);
  ctx.lineWidth = 1;
  for (let i = 0; i < fibers.length; i++) {
    const f = fibers[i];
    ctx.strokeStyle = f.dark
      ? `rgba(92, 82, 65, ${f.alpha})`
      : `rgba(255, 255, 255, ${f.alpha * 1.4})`;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(f.x + Math.cos(f.ang) * f.len, f.y + Math.sin(f.ang) * f.len);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(84, 74, 58, 0.05)';
  for (let i = 0; i < specks.length; i++) {
    const s = specks[i];
    ctx.globalAlpha = s.alpha * 12;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (vignette) {
    drawVignette(ctx, 0.2, '#5E533F');
  }
  ctx.restore();
}

const STAR_CACHE = new Map();
function getSpectralMotes(seed) {
  if (STAR_CACHE.has(seed)) return STAR_CACHE.get(seed);
  const rng = createRng(`spectral:${seed}`);
  const motes = [];
  for (let i = 0; i < 85; i++) {
    motes.push({
      x: rng.range(40, W - 40),
      y: rng.range(40, H - 40),
      r: rng.range(0.9, 2.6),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.6, 2.2),
      alpha: rng.range(0.15, 0.65),
    });
  }
  STAR_CACHE.set(seed, motes);
  return motes;
}

export function drawSpectralBackdrop(ctx, opts = {}) {
  const {
    accent = PALETTE.argon,
    secondary = PALETTE.argonCyan,
    bg = PALETTE.labBg,
    t = 0,
    seed = 7,
    grid = true,
    intensity = 1,
    centerX = W * 0.5,
    centerY = H * 0.48,
  } = opts;

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawGlowCircle(ctx, centerX, centerY, 680, accent, 0.16 * intensity);
  drawGlowCircle(ctx, centerX + 260, centerY - 120, 420, secondary, 0.1 * intensity);

  if (grid) {
    drawGrid(ctx, {
      step: 60,
      majorEvery: 4,
      color: 'rgba(180, 205, 255, 0.035)',
      majorColor: 'rgba(180, 205, 255, 0.08)',
    });
  }

  const motes = getSpectralMotes(seed);
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    const twinkle = 0.55 + 0.45 * Math.sin(t * m.speed + m.phase);
    ctx.fillStyle = i % 3 === 0 ? secondary : '#E8F0FF';
    ctx.globalAlpha = m.alpha * twinkle * Math.min(1.2, intensity);
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawVignette(ctx, 0.46, '#020307');
  ctx.restore();
}

export function drawVignette(ctx, strength = 0.45, color = '#000000') {
  ctx.save();
  const grad = ctx.createRadialGradient(
    W * 0.5,
    H * 0.48,
    W * 0.24,
    W * 0.5,
    H * 0.5,
    W * 0.72,
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, color);
  ctx.globalAlpha = Math.max(0, Math.min(1, strength));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function drawGlowCircle(ctx, x, y, radius, color, alpha = 0.55) {
  if (radius <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(0.38, color);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function wrapTextToLines(ctx, text, maxWidth) {
  const paragraphs = String(text ?? '').split('\n');
  const lines = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }
    let current = '';
    let i = 0;
    while (i < para.length) {
      const ch = para[i];
      // Group ASCII word tokens so Latin terms / numbers don't split mid-word when avoidable
      if (/[A-Za-z0-9._\-/]/.test(ch)) {
        let j = i;
        while (j < para.length && /[A-Za-z0-9._\-/]/.test(para[j])) j++;
        const token = para.slice(i, j);
        const candidate = current + token;
        if (current !== '' && ctx.measureText(candidate).width > maxWidth) {
          lines.push(current.trimEnd());
          current = token;
          // If single token itself exceeds maxWidth, fall back to char splitting
          if (ctx.measureText(current).width > maxWidth) {
            let sub = '';
            for (const c of current) {
              if (sub !== '' && ctx.measureText(sub + c).width > maxWidth) {
                lines.push(sub);
                sub = c;
              } else {
                sub += c;
              }
            }
            current = sub;
          }
        } else {
          current = candidate;
        }
        i = j;
      } else {
        const candidate = current + ch;
        if (current !== '' && ctx.measureText(candidate).width > maxWidth) {
          // Keep closing punctuation with previous line if possible? No, avoid overflow strictly.
          lines.push(current.trimEnd());
          current = ch === ' ' ? '' : ch;
        } else {
          current = candidate;
        }
        i++;
      }
    }
    if (current !== '') {
      lines.push(current.trimEnd());
    }
  }
  return lines.length ? lines : [''];
}

export function fitText(ctx, text, maxWidth, opts = {}) {
  const {
    fontSize = 32,
    minSize = 24,
    maxLines = 2,
    weight = '600',
    family = FONTS.sans,
    lineHeight = 1.32,
    allowMicro = false,
  } = opts;

  const effectiveMin = allowMicro ? Math.max(12, minSize) : Math.max(24, minSize);
  const startSize = Math.max(effectiveMin, fontSize);
  const safeMaxW = Math.max(40, maxWidth);

  ctx.save();
  let chosenSize = effectiveMin;
  let chosenFont = `${weight} ${chosenSize}px ${family}`;
  let chosenLines = [String(text ?? '')];

  for (let size = startSize; size >= effectiveMin; size -= 1) {
    const font = `${weight} ${size}px ${family}`;
    ctx.font = font;
    const lines = wrapTextToLines(ctx, text, safeMaxW);
    const allFit = lines.every((ln) => ctx.measureText(ln).width <= safeMaxW);
    chosenSize = size;
    chosenFont = font;
    chosenLines = lines;
    if (lines.length <= maxLines && allFit) {
      break;
    }
  }

  // Clamp line count if text still exceeded maxLines at minSize
  if (chosenLines.length > maxLines) {
    const kept = chosenLines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    ctx.font = chosenFont;
    while (last.length > 1 && ctx.measureText(`${last}…`).width > safeMaxW) {
      last = last.slice(0, -1);
    }
    kept[maxLines - 1] = `${last}…`;
    chosenLines = kept;
  }

  ctx.font = chosenFont;
  let maxLineWidth = 0;
  for (const ln of chosenLines) {
    const w = ctx.measureText(ln).width;
    if (w > maxLineWidth) maxLineWidth = w;
  }
  ctx.restore();

  const lineHeightPx = Math.round(chosenSize * lineHeight);
  const totalHeight = chosenLines.length * lineHeightPx;

  return {
    font: chosenFont,
    size: chosenSize,
    lines: chosenLines,
    lineHeightPx,
    totalHeight,
    maxLineWidth,
  };
}

export function drawFittedText(ctx, text, x, y, maxWidth, opts = {}) {
  const {
    align = 'left',
    baseline = 'top',
    color = '#FFFFFF',
    shadowColor = null,
    shadowBlur = 0,
    shadowOffsetY = 0,
  } = opts;

  const layout = fitText(ctx, text, maxWidth, opts);

  ctx.save();
  ctx.font = layout.font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline === 'middle' ? 'middle' : 'top';
  ctx.fillStyle = color;

  if (shadowColor) {
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = shadowOffsetY;
  }

  let startY = y;
  if (baseline === 'middle') {
    startY = y - ((layout.lines.length - 1) * layout.lineHeightPx) * 0.5;
  } else if (baseline === 'bottom') {
    startY = y - layout.totalHeight;
  }

  for (let i = 0; i < layout.lines.length; i++) {
    ctx.fillText(layout.lines[i], x, startY + i * layout.lineHeightPx);
  }
  ctx.restore();

  return layout;
}
