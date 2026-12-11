import {
  clamp,
  lerp,
  smoothstep,
  easeOutCubic,
  easeOutBack,
  easeInOutCubic,
} from '../beat/timeline.mjs';
import { createRng } from '../kit/prng.mjs';
import {
  W,
  H,
  SAFE,
  FONTS,
  PALETTE,
  fillRoundRect,
  strokeRoundRect,
  drawBlueprintPaper,
  drawVignette,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const INTRO_RNG = createRng('intro-parchment-fibers-v2');
const PAPER_FIBERS = Array.from({ length: 180 }, () => ({
  x: INTRO_RNG.range(0, W),
  y: INTRO_RNG.range(0, H),
  len: INTRO_RNG.range(16, 82),
  angle: INTRO_RNG.range(-0.35, 0.35),
  alpha: INTRO_RNG.range(0.025, 0.08),
  warm: INTRO_RNG.chance(0.68),
}));

const DEEP_GRID_STARS = Array.from({ length: 42 }, () => ({
  x: INTRO_RNG.range(SAFE.left, SAFE.right),
  y: INTRO_RNG.range(SAFE.top + 20, 885),
  r: INTRO_RNG.range(1.2, 2.8),
  phase: INTRO_RNG.range(0, Math.PI * 2),
}));

const LAUNCH_DUST = Array.from({ length: 14 }, (_, idx) => ({
  u: idx / 14,
  dy: INTRO_RNG.range(-18, 18),
  r: INTRO_RNG.range(2.2, 5.0),
}));

/**
 * Draw aged parchment fibers + deep-space engineering grid & four-corner copperplate calibration ticks.
 */
function drawParchmentBlueprintBackdrop(ctx, localT) {
  drawBlueprintPaper(ctx, {
    seed: 18,
    bg: PALETTE.parchment,
    step: 48,
    vignette: false,
  });

  // Deep-space blueprint slate gradient overlapping aged parchment
  const cosmosWash = ctx.createRadialGradient(1480, 260, 80, 1260, 420, 1320);
  cosmosWash.addColorStop(0, 'rgba(26, 34, 48, 0.16)');
  cosmosWash.addColorStop(0.55, 'rgba(66, 133, 244, 0.06)');
  cosmosWash.addColorStop(1, 'rgba(214, 194, 156, 0.14)');
  ctx.fillStyle = cosmosWash;
  ctx.fillRect(0, 0, W, H);

  // Deterministic aged parchment fibers
  ctx.save();
  ctx.lineCap = 'round';
  for (const f of PAPER_FIBERS) {
    ctx.strokeStyle = f.warm
      ? `rgba(148, 118, 76, ${f.alpha})`
      : `rgba(26, 34, 48, ${f.alpha * 0.72})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(f.x + Math.cos(f.angle) * f.len, f.y + Math.sin(f.angle) * f.len);
    ctx.stroke();
  }

  // Subtle deep-space engineering ticks
  for (const s of DEEP_GRID_STARS) {
    const pulse = 0.35 + 0.35 * Math.sin(localT * 2.2 + s.phase);
    ctx.fillStyle = `rgba(66, 133, 244, ${pulse * 0.28})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Four-corner copperplate framing & precision ruler ticks (y = 96..900, safe above y = 925)
  ctx.save();
  ctx.strokeStyle = 'rgba(26, 34, 48, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(80, 96, 1760, 804);

  // Fine copperplate scale ticks along top and bottom border
  ctx.strokeStyle = 'rgba(26, 34, 48, 0.32)';
  ctx.lineWidth = 1.2;
  for (let tx = 160; tx <= 1760; tx += 80) {
    const tickH = tx % 320 === 0 ? 12 : 6;
    ctx.beginPath();
    ctx.moveTo(tx, 96);
    ctx.lineTo(tx, 96 + tickH);
    ctx.moveTo(tx, 900);
    ctx.lineTo(tx, 900 - tickH);
    ctx.stroke();
  }

  const corners = [
    [80, 96, 1, 1],
    [1840, 96, -1, 1],
    [80, 900, 1, -1],
    [1840, 900, -1, -1],
  ];
  ctx.strokeStyle = 'rgba(26, 34, 48, 0.65)';
  ctx.lineWidth = 2.4;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 22);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 22, cy);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Right-side vector wireframe sketch: "图一 早期版本号线性膨胀示意图（摹本）"
 */
function drawCornerVersionChart(ctx, localT) {
  const x = 1245;
  const y = 128;
  const w = 560;
  const h = 360;
  const reveal = easeOutCubic(clamp(localT / 0.85, 0, 1));

  ctx.save();
  ctx.globalAlpha = reveal;

  // Sketch plate with subtle copperplate shadow
  fillRoundRect(ctx, x + 5, y + 6, w, h, 10, 'rgba(26, 34, 48, 0.08)');
  fillRoundRect(ctx, x, y, w, h, 10, 'rgba(250, 247, 238, 0.92)');
  strokeRoundRect(ctx, x, y, w, h, 10, 'rgba(26, 34, 48, 0.38)', 1.8);

  const px = x + 48;
  const py = y + 36;
  const pw = w - 88;
  const ph = h - 118;

  // Faint engineering grid lines inside chart
  ctx.strokeStyle = 'rgba(26, 34, 48, 0.15)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i++) {
    const gy = py + (ph * i) / 4;
    ctx.beginPath();
    ctx.moveTo(px, gy);
    ctx.lineTo(px + pw, gy);
    ctx.stroke();
  }

  // Axes
  ctx.strokeStyle = 'rgba(26, 34, 48, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px, py + ph);
  ctx.lineTo(px + pw, py + ph);
  ctx.stroke();

  // Red dashed asymptote ceiling
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = 'rgba(234, 67, 53, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(px, py + 12);
  ctx.lineTo(px + pw, py + 12);
  ctx.stroke();
  ctx.restore();

  // Linearly climbing version-inflation stepped curve: 1.0 -> 2.0 -> 3.0 -> 3.8 -> 3.99...
  const pts = [
    { rx: 0.08, ry: 0.84, label: '1.0' },
    { rx: 0.30, ry: 0.65, label: '2.0' },
    { rx: 0.54, ry: 0.46, label: '3.0' },
    { rx: 0.74, ry: 0.30, label: '3.8' },
    { rx: 0.92, ry: 0.21, label: '3.99...' },
  ];

  const drawProg = smoothstep(0.15, 2.2, localT);
  const segCount = pts.length - 1;

  ctx.strokeStyle = '#4285F4';
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const sx = px + pts[i].rx * pw;
    const sy = py + pts[i].ry * ph;
    if (i === 0) {
      ctx.moveTo(sx, sy);
    } else {
      const prevX = px + pts[i - 1].rx * pw;
      const prevY = py + pts[i - 1].ry * ph;
      const segT = clamp(drawProg * segCount - (i - 1), 0, 1);
      if (segT > 0) {
        const midX = lerp(prevX, sx, segT);
        ctx.lineTo(midX, prevY);
        if (segT >= 0.5) {
          const stepY = lerp(prevY, sy, (segT - 0.5) * 2);
          ctx.lineTo(sx, stepY);
        }
      }
    }
  }
  ctx.stroke();

  // Version nodes & crisp labels
  for (let i = 0; i < pts.length; i++) {
    const nodeVis = clamp((drawProg * segCount - (i - 0.7)) * 2, 0, 1);
    if (nodeVis <= 0) continue;
    const sx = px + pts[i].rx * pw;
    const sy = py + pts[i].ry * ph;
    const isEnd = i === pts.length - 1;

    ctx.fillStyle = isEnd ? '#EA4335' : '#1A2230';
    ctx.beginPath();
    ctx.arc(sx, sy, isEnd ? 6 : 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `700 24px ${FONTS.mono}`;
    ctx.fillStyle = isEnd ? '#EA4335' : '#1A2230';
    ctx.textAlign = 'center';
    ctx.fillText(pts[i].label, sx, sy - 11);
  }

  // Caption >= 24px via drawFittedText
  drawFittedText(
    ctx,
    '图一 早期版本号线性膨胀示意图（摹本）',
    x + w * 0.5,
    y + h - 32,
    w - 36,
    {
      family: FONTS.serif,
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: 'rgba(26, 34, 48, 0.88)',
      align: 'center',
      baseline: 'middle',
    }
  );

  ctx.restore();
}

export function render(ctx, localT, state) {
  drawParchmentBlueprintBackdrop(ctx, localT);

  // Archival header stamp inside safe margin
  ctx.save();
  ctx.globalAlpha = easeOutCubic(clamp(localT / 0.5, 0, 1));
  drawFittedText(
    ctx,
    'AI 编年史 · 序幕 // 2023–2026',
    120,
    134,
    680,
    {
      family: FONTS.sans,
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: 'rgba(26, 34, 48, 0.72)',
      align: 'left',
      baseline: 'middle',
    }
  );
  ctx.restore();

  // Right-side corner vector wireframe chart
  drawCornerVersionChart(ctx, localT);

  // Documentary Line 1 (Bar 0.10–1.25 -> localT 0.2..2.5s)
  const line1Alpha = smoothstep(0.2, 0.72, localT);
  const line1YOffset = (1 - easeOutCubic(clamp((localT - 0.2) / 0.55, 0, 1))) * 16;
  if (line1Alpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = line1Alpha;
    drawFittedText(
      ctx,
      '「人类总以为 AI 军备竞赛是一场按 1.0、2.0、3.0 线性加点的长跑。」',
      120,
      230 + line1YOffset,
      1070,
      {
        family: FONTS.serif,
        fontSize: 40,
        minSize: 28,
        weight: '700',
        color: '#1A2230',
        align: 'left',
        baseline: 'top',
        lineHeight: 1.44,
        maxLines: 3,
      }
    );
    ctx.restore();
  }

  // Documentary Line 2 (Bar 1.25–2.50 -> hits strong beat at localT = 2.50s)
  const line2Alpha = smoothstep(2.44, 2.82, localT);
  const line2Pop = easeOutBack(clamp((localT - 2.44) / 0.42, 0, 1));
  if (line2Alpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = line2Alpha;
    const hitScale = lerp(0.97, 1.0, line2Pop);
    ctx.translate(120, 405);
    ctx.scale(hitScale, hitScale);
    drawFittedText(
      ctx,
      '——直到某天，有人在被逼入墙角后直接掀翻牌桌，掏出了一张化学元素周期表。',
      0,
      0,
      1080,
      {
        family: FONTS.serif,
        fontSize: 42,
        minSize: 28,
        weight: '700',
        color: '#0E1726',
        align: 'left',
        baseline: 'top',
        lineHeight: 1.44,
        maxLines: 3,
      }
    );

    const ruleW = 460 * easeOutCubic(clamp((localT - 2.5) / 0.5, 0, 1));
    ctx.fillStyle = '#4285F4';
    ctx.fillRect(0, 134, ruleW * 0.62, 4);
    ctx.fillStyle = '#FBBC05';
    ctx.fillRect(ruleW * 0.64, 134, ruleW * 0.36, 4);
    ctx.restore();
  }

  // Small archival citation strictly clear of Spark trajectory below
  const citeAlpha = smoothstep(2.75, 3.20, localT);
  if (citeAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = citeAlpha;
    drawFittedText(
      ctx,
      '——《大模型炼金术编年史》，第 18 卷（虚构书名）',
      120,
      588,
      980,
      {
        family: FONTS.serif,
        fontSize: 26,
        minSize: 24,
        maxLines: 1,
        color: 'rgba(26, 34, 48, 0.76)',
        align: 'left',
        baseline: 'middle',
      }
    );
    ctx.restore();
  }

  // Bar 1.5–2.5 (localT = 3.0..5.0s): Twin-orbit rings ignite first Gemini Spark & launch rightward!
  if (localT >= 2.95) {
    const igniteP = clamp((localT - 2.95) / 0.65, 0, 1);
    const launchP = easeInOutCubic(clamp((localT - 3.65) / 1.32, 0, 1));

    const startX = 960;
    const startY = 768;
    const endX = 1805;
    const endY = 740;
    const sparkX = lerp(startX, endX, launchP);
    const sparkY = lerp(startY, endY, launchP) - Math.sin(launchP * Math.PI) * 48;
    const sparkR = lerp(18, 48, easeOutBack(igniteP)) * lerp(1, 0.9, launchP);

    // Ignition baseline tick at startX
    ctx.save();
    ctx.strokeStyle = 'rgba(26, 34, 48, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(120, 768);
    ctx.lineTo(1800, 768);
    ctx.stroke();

    // Expanding twin orbital rings around igniting Spark
    ctx.globalAlpha = igniteP * (1 - launchP * 0.25);
    const ringR = 76 * easeOutCubic(igniteP);
    ctx.strokeStyle = 'rgba(66, 133, 244, 0.68)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(sparkX, sparkY, ringR * 1.48, ringR * 0.48, 0.34 + localT * 0.9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 188, 5, 0.78)';
    ctx.beginPath();
    ctx.ellipse(sparkX, sparkY, ringR * 1.48, ringR * 0.48, -0.36 - localT * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Luminous launch trajectory & stardust trail
    if (launchP > 0.02) {
      ctx.save();
      const grad = ctx.createLinearGradient(startX, startY, sparkX, sparkY);
      grad.addColorStop(0, 'rgba(66, 133, 244, 0.15)');
      grad.addColorStop(1, 'rgba(66, 133, 244, 0.85)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo((startX + sparkX) * 0.5, startY - 68, sparkX, sparkY);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const d of LAUNCH_DUST) {
        if (d.u > launchP) continue;
        const dx = lerp(startX, endX, d.u);
        const dy = lerp(startY, endY, d.u) - Math.sin(d.u * Math.PI) * 48 + d.dy;
        ctx.fillStyle = d.u > 0.5 ? '#FBBC05' : '#4285F4';
        ctx.globalAlpha = (1 - (launchP - d.u)) * 0.65;
        ctx.beginPath();
        ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawGlowCircle(ctx, sparkX, sparkY, sparkR * 2.4, '#4285F4', 0.42 * igniteP);
    drawGeminiSpark(ctx, sparkX, sparkY, sparkR, state?.t ?? localT, {
      mood: launchP > 0.15 ? 'triumphant' : 'charging',
      accent: '#4285F4',
      secondary: '#FBBC05',
      glowIntensity: 0.85 + 0.55 * igniteP,
      pulse: state?.beatPulse ?? 0,
    });
  }

  drawVignette(ctx, 0.16);
}

export function getSubtitle() {
  return '';
}
