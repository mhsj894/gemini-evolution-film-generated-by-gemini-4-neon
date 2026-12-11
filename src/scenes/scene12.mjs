import {
  clamp,
  lerp,
  invLerp,
  smoothstep,
  easeOutCubic,
  easeOutBack,
  easeOutExpo,
  easeInOutCubic,
} from '../beat/timeline.mjs';
import { createRng } from '../kit/prng.mjs';
import {
  W,
  H,
  FONTS,
  PALETTE,
  fillRoundRect,
  strokeRoundRect,
  drawSpectralBackdrop,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawAtomDiagram } from '../kit/icons.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const CODE_SNIPPETS = [
  'export async function solveFullModule(ctx) {',
  '  const lattice = buildArgonShells(2, 8, 8);',
  '  await streamTokens({ limit: 1_000_000 });',
  '  verifyInvariants(lattice, { zeroTruncate: true });',
  '  return emitCompleteArtifact(ctx, "1M_DECODE");',
  'const pipeline = compileAST(fullRepoGraph);',
  'for (const chunk of decodeStream(1048576)) {',
  '  assert(chunk.contiguous && !chunk.omitted);',
  '  emitLine(chunk.tokens, { argonGlow: 1.0 });',
  'yield { status: "COMPLETE", tokens: "1,000,000" };',
];

function buildWaterfallColumns() {
  const rng = createRng('scene12-argon-waterfall');
  const cols = [];
  for (let i = 0; i < 14; i++) {
    cols.push({
      speed: rng.range(160, 310),
      offset: rng.range(0, 600),
      width: rng.range(4, 9),
      bright: rng.chance(0.45),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  const drops = [];
  for (let i = 0; i < 42; i++) {
    drops.push({
      xFrac: rng.range(0.03, 0.97),
      y0: rng.range(0, 600),
      speed: rng.range(220, 440),
      len: rng.range(24, 68),
      isCyan: rng.chance(0.5),
    });
  }
  return { cols, drops };
}

const WATERFALL = buildWaterfallColumns();

function drawArgonElementCard(ctx, localBar, localT, state, pulse) {
  const cx = 90;
  const cy = 196;
  const cw = 524;
  const ch = 688;

  fillRoundRect(ctx, cx, cy, cw, ch, 20, 'rgba(11, 13, 30, 0.94)');
  strokeRoundRect(ctx, cx, cy, cw, ch, 20, '#7B61FF', 2.6);

  // Subtle plasma discharge aura inside card
  const atomX = cx + cw * 0.5;
  const atomY = cy + 305;
  drawGlowCircle(ctx, atomX, atomY, 240, '#7B61FF', 0.24 + pulse * 0.12);
  drawGlowCircle(ctx, atomX, atomY, 145, '#5AD2FF', 0.16);

  // Top row inside card: atomic number & shell config
  drawFittedText(ctx, '18', cx + 26, cy + 20, 120, {
    family: FONTS.mono,
    fontSize: 44,
    minSize: 32,
    maxLines: 1,
    weight: '800',
    color: '#5AD2FF',
    align: 'left',
    baseline: 'top',
  });

  drawFittedText(ctx, '第 18 号 · 氩元素', cx + cw - 24, cy + 28, 320, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#C4B5FD',
    align: 'right',
    baseline: 'top',
  });

  // Electric Argon plasma corona ring
  ctx.save();
  ctx.strokeStyle = 'rgba(90, 210, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let a = 0; a <= 48; a++) {
    const ang = (a / 48) * Math.PI * 2;
    const jitter = Math.sin(ang * 9 + state.t * 7) * 5 + Math.cos(ang * 5 - state.t * 5) * 3;
    const r = 194 + jitter;
    const px = atomX + Math.cos(ang) * r;
    const py = atomY + Math.sin(ang) * r;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Authentic 2-8-8 Argon Atom
  drawAtomDiagram(ctx, atomX, atomY, 186, 'Ar', state.t, {
    accent: '#7B61FF',
    secondary: '#5AD2FF',
    shellOpacity: 0.62,
    electronScale: 1.15,
    nucleusGlow: 1.35,
  });

  // Bottom element title & spec
  drawFittedText(ctx, 'Ar · Argon', cx + cw * 0.5, cy + ch - 122, cw - 60, {
    family: FONTS.sans,
    fontSize: 42,
    minSize: 28,
    maxLines: 1,
    weight: '800',
    color: '#FFFFFF',
    align: 'center',
    baseline: 'top',
  });

  drawHudChip(ctx, cx + cw * 0.5, cy + ch - 68, '超长一口气写完，绝不截断', {
    align: 'center',
    theme: 'dark',
    accent: '#5AD2FF',
    maxWidth: cw - 48,
  });

  return { atomX, atomY, cardRight: cx + cw };
}

function drawRetirementStamp(ctx, localBar) {
  if (localBar < 1.75) return;
  const slamT = clamp(invLerp(1.75, 1.94, localBar), 0, 1);
  const scale = lerp(1.55, 1.0, easeOutBack(slamT));
  const sx = 468;
  const sy = 640;

  // Impact shockwave on stamp hit
  const waveT = invLerp(1.75, 2.15, localBar);
  if (waveT > 0 && waveT < 1) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 184, 48, ${(1 - waveT) * 0.7})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 48 + waveT * 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.21);
  ctx.scale(scale, scale);

  const sw = 304;
  const sh = 96;
  fillRoundRect(ctx, -sw * 0.5, -sh * 0.5, sw, sh, 14, 'rgba(24, 14, 48, 0.92)');
  strokeRoundRect(ctx, -sw * 0.5, -sh * 0.5, sw, sh, 14, '#FFB830', 4);
  strokeRoundRect(ctx, -sw * 0.5 + 6, -sh * 0.5 + 6, sw - 12, sh - 12, 10, '#B794FF', 1.8);

  drawFittedText(ctx, '开山功臣 · 光荣退休', 0, -4, sw - 28, {
    family: FONTS.sans,
    fontSize: 28,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#FFE082',
    align: 'center',
    baseline: 'middle',
  });

  drawFittedText(ctx, '服役两月 · 潇洒谢幕', 0, 26, sw - 36, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#C4B5FD',
    align: 'center',
    baseline: 'middle',
  });

  ctx.restore();
}

function drawCountdownBoard(ctx, localBar, pulse) {
  if (localBar < 1.25) return;
  const pop = easeOutBack(clamp(invLerp(1.25, 1.48, localBar), 0, 1));

  const bx = 1830;
  const by = 196;
  const bw = 696;
  const bh = 58;

  ctx.save();
  ctx.translate(bx, by + bh * 0.5);
  ctx.scale(pop, pop);

  drawGlowCircle(ctx, -bw * 0.5, 0, 260, '#FF5C35', 0.16 + pulse * 0.08);
  fillRoundRect(ctx, -bw, -bh * 0.5, bw, bh, 12, 'rgba(34, 12, 16, 0.96)');
  strokeRoundRect(ctx, -bw, -bh * 0.5, bw, bh, 12, '#FF5C35', 2.5);

  // Blinking amber-red status indicator
  ctx.fillStyle = pulse > 0.3 ? '#FF8A47' : '#FF3B30';
  ctx.beginPath();
  ctx.arc(-bw + 24, 0, 7, 0, Math.PI * 2);
  ctx.fill();

  drawFittedText(
    ctx,
    '下线倒计时：2026.12.15（只上线 2 个月）',
    -bw + 44,
    1,
    bw - 60,
    {
      family: FONTS.sans,
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: '#FFD2B8',
      align: 'left',
      baseline: 'middle',
    }
  );

  ctx.restore();
}

function drawMillionTokenWaterfall(ctx, localBar, localT, pulse, cardRight) {
  const wx = 648;
  const wy = 272;
  const ww = 1182;
  const wh = 612;

  // Top-left waterfall badge (cleanly separated from top-right countdown board)
  drawHudChip(ctx, wx, 198, '百万字超长输出 · 再也不半路省略', {
    theme: 'dark',
    accent: '#5AD2FF',
    maxWidth: 468,
  });

  // Main waterfall chamber
  fillRoundRect(ctx, wx, wy, ww, wh, 18, 'rgba(8, 11, 24, 0.95)');
  strokeRoundRect(ctx, wx, wy, ww, wh, 18, 'rgba(90, 210, 255, 0.52)', 2.4);

  // Connecting plasma conduit from Argon card into waterfall
  const feedReveal = easeOutCubic(clamp(invLerp(0.05, 0.55, localBar), 0, 1));
  ctx.save();
  const conduitGrad = ctx.createLinearGradient(cardRight, 500, wx + 40, 500);
  conduitGrad.addColorStop(0, '#7B61FF');
  conduitGrad.addColorStop(1, '#5AD2FF');
  ctx.strokeStyle = conduitGrad;
  ctx.lineWidth = 10 + pulse * 3;
  ctx.globalAlpha = 0.75 * feedReveal;
  ctx.beginPath();
  ctx.moveTo(cardRight - 6, 500);
  ctx.lineTo(wx + 12, 500);
  ctx.stroke();
  ctx.restore();

  // Clip waterfall contents
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx + 2, wy + 2, ww - 4, wh - 4);
  ctx.clip();

  // 14 vertical plasma stream columns
  const colSpacing = ww / WATERFALL.cols.length;
  for (let i = 0; i < WATERFALL.cols.length; i++) {
    const col = WATERFALL.cols[i];
    const x = wx + (i + 0.5) * colSpacing;
    const hMax = wh * feedReveal;

    const grad = ctx.createLinearGradient(x, wy, x, wy + wh);
    grad.addColorStop(0, 'rgba(90, 210, 255, 0.34)');
    grad.addColorStop(0.45, 'rgba(123, 97, 255, 0.24)');
    grad.addColorStop(1, 'rgba(90, 210, 255, 0.04)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = col.width;
    ctx.beginPath();
    ctx.moveTo(x, wy);
    ctx.lineTo(x, wy + hMax);
    ctx.stroke();
  }

  // Flowing high-speed code/token waterfall lines (clipped cleanly above bottom telemetry bar)
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx + 4, wy + 4, ww - 8, wh - 84);
  ctx.clip();

  const numRows = 12;
  const rowPitch = 48;
  const scrollOffset = (localT * 145) % rowPitch;

  for (let r = -1; r <= numRows; r++) {
    const ry = wy + 18 + r * rowPitch + scrollOffset;
    if (ry < wy - 20 || ry > wy + wh - 70) continue;
    const snippet = CODE_SNIPPETS[(r + 100) % CODE_SNIPPETS.length];
    const tokenNum = Math.min(1000000, Math.round(lerp(120000, 1000000, clamp(invLerp(0.1, 1.3, localBar), 0, 1))));
    const prefix = `[${String(tokenNum - ((r + 2) * 14200)).padStart(7, '0')}]`;
    const rowAlpha = clamp(invLerp(wy, wy + 80, ry), 0.15, 1) * feedReveal;

    ctx.fillStyle = r % 3 === 0 ? `rgba(196, 232, 255, ${0.88 * rowAlpha})` : `rgba(155, 145, 255, ${0.75 * rowAlpha})`;
    ctx.font = `600 24px ${FONTS.mono}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${prefix} ${snippet}`, wx + 28, ry);
  }
  ctx.restore();

  // Luminous falling Argon plasma droplets
  for (const d of WATERFALL.drops) {
    const dx = wx + d.xFrac * ww;
    const dy = wy + ((d.y0 + localT * d.speed) % (wh + 80)) - 40;
    ctx.strokeStyle = d.isCyan ? 'rgba(90, 210, 255, 0.72)' : 'rgba(180, 145, 255, 0.68)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx, dy + d.len);
    ctx.stroke();
  }

  // Old pain-point banner ("因长度限制已省略") swept downward and washed away in Bar 1!
  const washT = clamp(invLerp(0.35, 1.15, localBar), 0, 1);
  if (washT < 0.98) {
    const oldY = lerp(wy + wh * 0.48, wy + wh + 90, easeInOutCubic(washT));
    const oldAlpha = 1 - washT;
    ctx.save();
    ctx.globalAlpha = oldAlpha;
    const bw = 490;
    const bh = 68;
    const bx = wx + ww * 0.5 - bw * 0.5;
    fillRoundRect(ctx, bx, oldY - bh * 0.5, bw, bh, 12, 'rgba(30, 34, 46, 0.94)');
    strokeRoundRect(ctx, bx, oldY - bh * 0.5, bw, bh, 12, '#64748B', 2.2);

    drawFittedText(ctx, '旧痛点：因长度限制已省略', wx + ww * 0.5, oldY, bw - 36, {
      family: FONTS.sans,
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: '#94A3B8',
      align: 'center',
      baseline: 'middle',
    });

    // Bold strikethrough swept across it
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx + 24, oldY);
    ctx.lineTo(bx + bw - 24, oldY);
    ctx.stroke();
    ctx.restore();
  }

  // Bottom telemetry strip inside waterfall (solid backdrop, zero bleed-through)
  fillRoundRect(ctx, wx + 18, wy + wh - 72, ww - 36, 54, 12, '#0A0F22');
  strokeRoundRect(ctx, wx + 18, wy + wh - 72, ww - 36, 54, 12, 'rgba(123, 97, 255, 0.55)', 1.8);

  drawFittedText(
    ctx,
    '连续写出百万字完整内容 · 零截断',
    wx + 38,
    wy + wh - 45,
    680,
    {
      family: FONTS.sans,
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: '#5AD2FF',
      align: 'left',
      baseline: 'middle',
    }
  );

  drawFittedText(ctx, '第 18 号氩元素 · 18 Ar', wx + ww - 38, wy + wh - 45, 400, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#C4B5FD',
    align: 'right',
    baseline: 'middle',
  });

  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const accent = sc.accent || PALETTE.argon;
  const localBar = state.localBar;
  const pulse = state.beatPulse;

  // Phase 3 Deep Obsidian Lab with Argon Blue-Violet Discharge
  drawSpectralBackdrop(ctx, {
    bg: '#060812',
    accent: '#7B61FF',
    secondary: '#5AD2FF',
    t: state.t,
    seed: 112,
    intensity: 1.05,
    centerX: 360,
    centerY: 505,
  });

  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '12',
    theme: 'dark',
    accent,
  });

  // Left: 18 Ar Argon Atom Card + Right: 1M Token Waterfall
  const { atomX, atomY, cardRight } = drawArgonElementCard(ctx, localBar, localT, state, pulse);
  drawMillionTokenWaterfall(ctx, localBar, localT, pulse, cardRight);

  // Bar 2 Meme Punchlines: Top-Right Countdown Board + Argon Retirement Stamp
  drawCountdownBoard(ctx, localBar, pulse);
  drawRetirementStamp(ctx, localBar);

  // Gemini Spark: hovers inside Argon nucleus (Bar 1-2), then arcs rightward into Carbon (Bar 3)
  let sparkX = atomX;
  let sparkY = atomY;
  let sparkScale = 44;

  if (localBar >= 2.2) {
    const dash = easeInOutCubic(clamp(invLerp(2.2, 2.98, localBar), 0, 1));
    sparkX = lerp(atomX, 1785, dash);
    sparkY = lerp(atomY, 535, dash) - Math.sin(dash * Math.PI) * 75;
    sparkScale = lerp(44, 48, dash);

    // Blue-violet plasma arc trail
    ctx.save();
    const arcGrad = ctx.createLinearGradient(atomX, atomY, sparkX, sparkY);
    arcGrad.addColorStop(0, 'rgba(123, 97, 255, 0)');
    arcGrad.addColorStop(0.55, 'rgba(123, 97, 255, 0.65)');
    arcGrad.addColorStop(1, 'rgba(90, 210, 255, 0.95)');
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(atomX, atomY);
    ctx.quadraticCurveTo(lerp(atomX, sparkX, 0.5), atomY - 75, sparkX, sparkY);
    ctx.stroke();
    ctx.restore();
  }

  drawGeminiSpark(ctx, sparkX, sparkY, sparkScale, state.t, {
    mood: 'triumphant',
    accent: '#7B61FF',
    secondary: '#5AD2FF',
    glowIntensity: 1.4,
    pulse,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? localT / 2.0;
  if (localBar < 1.3) {
    return '打头阵的是 18 号元素“氩”：专治 AI 写到一半偷懒省略，能一口气完整写出超长内容。';
  }
  return '谁知它只服役两个月就宣布下线退休——成了全网津津乐道的“史上最短命开山功臣”。';
}
