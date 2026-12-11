/**
 * Scene 02 — 2024.02 · Gemini 1.5 Pro (1M/2M Context & Needle-in-a-Haystack)
 * Duration: 6.0s (11.0s - 17.0s, 3 bars @ 120 BPM)
 * Phase 1 Data-Journalism Blueprint + Midnight Deep-Sea Star Chamber.
 */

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
  FONTS,
  PALETTE,
  roundRectPath,
  fillRoundRect,
  strokeRoundRect,
  drawBlueprintPaper,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const BRICK_COLORS = [
  PALETTE.googleBlue,
  PALETTE.googleRed,
  PALETTE.googleYellow,
  PALETTE.googleGreen,
  '#7B61FF',
];

// Deterministic brick streams for the two rival beakers
function buildRivalBricks(seedKey, fillCount, spillCount) {
  const rng = createRng(seedKey);
  const inside = [];
  for (let i = 0; i < fillCount; i++) {
    inside.push({
      col: i % 4,
      row: Math.floor(i / 4),
      color: BRICK_COLORS[i % BRICK_COLORS.length],
      tilt: rng.range(-0.08, 0.08),
      delay: i * 0.015,
    });
  }
  const spilled = [];
  for (let i = 0; i < spillCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    spilled.push({
      side,
      dx: side * rng.range(26, 108),
      rot: side * rng.range(0.25, 1.45),
      color: BRICK_COLORS[(i + 2) % BRICK_COLORS.length],
      delay: rng.range(0, 0.45),
      pileY: rng.range(-10, 6),
    });
  }
  return { inside, spilled };
}

const GPT_BRICKS = buildRivalBricks('scene02-gpt-bricks', 24, 16);
const CLAUDE_BRICKS = buildRivalBricks('scene02-claude-bricks', 32, 14);

// Deterministic constellation stars inside the deep-sea star-chart chamber
const OCEAN_STARS = (() => {
  const rng = createRng('scene02-ocean-stars');
  const stars = [];
  for (let i = 0; i < 240; i++) {
    stars.push({
      u: rng.range(0.03, 0.96),
      v: rng.range(0.05, 0.95),
      r: rng.range(1.2, 3.4),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(1.1, 3.2),
      color: i % 7 === 0 ? '#5AD2FF' : (i % 11 === 0 ? '#FFE082' : '#D8ECFF'),
      tier: rng.next(), // controls reveal height from 1M -> 2M
    });
  }
  return stars;
})();

function drawGraduatedBeaker(ctx, opts) {
  const {
    cx,
    bottomY,
    width,
    height,
    label,
    capLabel,
    fillFrac,
    overflowFrac,
    bricks,
    accent,
    localBar,
    pulse,
  } = opts;

  const x = cx - width * 0.5;
  const topY = bottomY - height;

  // Pouring stream from overhead chute
  const pourAlpha = clamp(1 - smoothstep(1.3, 2.1, localBar), 0.12, 1);
  ctx.save();
  ctx.globalAlpha = pourAlpha;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 10]);
  ctx.lineDashOffset = -localBar * 110;
  ctx.beginPath();
  ctx.moveTo(cx, 224);
  ctx.lineTo(cx, topY - 10);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Glass interior backing
  fillRoundRect(ctx, x, topY, width, height, 12, 'rgba(255, 255, 255, 0.56)');

  // Stacked code bricks clipped inside beaker
  ctx.save();
  roundRectPath(ctx, x + 4, topY + 4, width - 8, height - 8, 9);
  ctx.clip();

  const cols = 4;
  const bw = (width - 26) / cols;
  const bh = 22;
  const totalVisible = Math.floor(bricks.inside.length * clamp(fillFrac, 0, 1));

  for (let i = 0; i < totalVisible; i++) {
    const b = bricks.inside[i];
    const bx = x + 11 + b.col * (bw + 2);
    const targetY = bottomY - 12 - (b.row + 1) * (bh + 3);
    const dropT = clamp((fillFrac - b.delay) * 5.2, 0, 1);
    const by = lerp(topY - 40, targetY, easeOutCubic(dropT));

    ctx.save();
    ctx.translate(bx + bw * 0.5, by + bh * 0.5);
    ctx.rotate(b.tilt);
    fillRoundRect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 4, b.color);
    strokeRoundRect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 4, 'rgba(26, 34, 48, 0.45)', 1.2);
    ctx.restore();
  }
  ctx.restore();

  // Spilling overflowing bricks tumbling out onto the lab bench
  if (overflowFrac > 0.01) {
    for (let i = 0; i < bricks.spilled.length; i++) {
      const sb = bricks.spilled[i];
      const sp = clamp((overflowFrac - sb.delay * 0.45) / 0.55, 0, 1);
      if (sp <= 0) continue;
      const sx = cx + sb.side * (width * 0.36) + sb.dx * easeOutCubic(sp);
      const arc = Math.sin(sp * Math.PI) * 54;
      const sy = lerp(topY + 6, bottomY - 10 + sb.pileY, sp * sp) - arc;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sb.rot * sp);
      fillRoundRect(ctx, -16, -9, 32, 18, 4, sb.color);
      strokeRoundRect(ctx, -16, -9, 32, 18, 4, '#1A2230', 1.4);
      ctx.restore();
    }
  }

  // Crisp Bauhaus glass walls & flared rim
  strokeRoundRect(ctx, x, topY, width, height, 12, PALETTE.ink, 3.2);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 10, topY);
  ctx.lineTo(x + width + 10, topY);
  ctx.stroke();

  // Glass specular highlight stripe
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 14, topY + 18);
  ctx.lineTo(x + 14, bottomY - 18);
  ctx.stroke();

  // Graduated measurement ticks on right edge of beaker
  ctx.strokeStyle = 'rgba(26, 34, 48, 0.45)';
  ctx.lineWidth = 2;
  const ticks = 5;
  for (let k = 1; k < ticks; k++) {
    const ty = lerp(bottomY, topY, k / ticks);
    ctx.beginPath();
    ctx.moveTo(x + width - 16, ty);
    ctx.lineTo(x + width - 4, ty);
    ctx.stroke();
  }

  // Red OVERFLOW alert stamp
  if (overflowFrac > 0.04) {
    const pop = easeOutBack(clamp(overflowFrac * 2.4, 0, 1));
    ctx.save();
    ctx.translate(cx, topY - 38);
    ctx.rotate(-0.07);
    ctx.scale(pop * (1 + pulse * 0.03), pop * (1 + pulse * 0.03));
    fillRoundRect(ctx, -96, -24, 192, 48, 9, PALETTE.googleRed);
    strokeRoundRect(ctx, -96, -24, 192, 48, 9, '#FFFFFF', 2.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 24px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('装不下了！', 0, 1);
    ctx.restore();
  }

  // Beaker title + capacity labels (>= 24px)
  drawFittedText(ctx, label, cx, bottomY + 14, 274, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: PALETTE.ink,
    align: 'center',
  });
  drawFittedText(ctx, capLabel, cx, bottomY + 48, 274, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    family: FONTS.sans,
    color: overflowFrac > 0.04 ? PALETTE.googleRed : PALETTE.inkMuted,
    align: 'center',
  });
}

function drawFilmstripReel(ctx, x, y, w, h, progress, localT) {
  if (progress <= 0.01) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 10, y - 14, w * easeOutCubic(progress) + 20, h + 28);
  ctx.clip();

  // Strip body
  fillRoundRect(ctx, x, y, w, h, 8, 'rgba(13, 24, 44, 0.94)');
  strokeRoundRect(ctx, x, y, w, h, 8, '#5AD2FF', 2.4);

  // Sprocket holes top and bottom
  const holeW = 14;
  const holeGap = 24;
  const scroll = (localT * 38) % holeGap;
  ctx.fillStyle = '#071528';
  for (let hx = x + 12 - scroll; hx < x + w - 16; hx += holeGap) {
    if (hx < x + 6) continue;
    fillRoundRect(ctx, hx, y + 6, holeW, 9, 2, '#9FE8FF');
    fillRoundRect(ctx, hx, y + h - 15, holeW, 9, 2, '#9FE8FF');
  }

  // Miniature cinematic frames along the filmstrip
  const frameCount = 6;
  const padX = 18;
  const frameGap = 12;
  const fw = (w - padX * 2 - frameGap * (frameCount - 1)) / frameCount;
  const fh = h - 42;
  for (let i = 0; i < frameCount; i++) {
    const fx = x + padX + i * (fw + frameGap);
    const fy = y + 21;
    fillRoundRect(ctx, fx, fy, fw, fh, 4, i % 2 === 0 ? '#18365C' : '#1E2D52');
    strokeRoundRect(ctx, fx, fy, fw, fh, 4, 'rgba(90, 210, 255, 0.45)', 1.2);

    // Mini geometric mountain / sun / waveform motif inside each film frame
    ctx.fillStyle = BRICK_COLORS[i % BRICK_COLORS.length];
    ctx.beginPath();
    ctx.arc(fx + fw * 0.32, fy + fh * 0.38, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(fx + 6, fy + fh - 6);
    ctx.lineTo(fx + fw * 0.45, fy + fh * 0.48);
    ctx.lineTo(fx + fw * 0.72, fy + fh * 0.72);
    ctx.lineTo(fx + fw - 6, fy + fh - 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  if (progress > 0.28) {
    drawHudChip(ctx, x + w * 0.5, y - 58, '一口气吞下 1 小时电影 · 轻松装下', {
      align: 'center',
      theme: 'dark',
      accent: PALETTE.googleGreen,
      bg: 'rgba(8, 22, 42, 0.92)',
      maxWidth: 560,
      alpha: clamp((progress - 0.28) * 3, 0, 1),
    });
  }
}

function drawGlowingNeedle(ctx, x, y, lockProgress, pulse, localT) {
  const glow = 0.35 + 0.65 * lockProgress;

  if (lockProgress > 0.05) {
    drawGlowCircle(ctx, x, y, 74 + pulse * 18, '#FF2A55', 0.42 * lockProgress);
  }

  // Expanding concentric sonar lock-on rings
  if (lockProgress > 0.02) {
    for (let r = 0; r < 3; r++) {
      const wave = ((localT * 1.45 + r * 0.33) % 1);
      const rad = 26 + wave * 135;
      ctx.save();
      ctx.globalAlpha = (1 - wave) * 0.78 * lockProgress;
      ctx.strokeStyle = r === 0 ? '#FF4D6D' : (r === 1 ? '#34A853' : '#5AD2FF');
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Precision crosshair brackets
    const bSize = 46 - lockProgress * 10;
    ctx.save();
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 3.2;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + sx * bSize, y + sy * (bSize - 14));
        ctx.lineTo(x + sx * bSize, y + sy * bSize);
        ctx.lineTo(x + sx * (bSize - 14), y + sy * bSize);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Vector sewing needle ("绣花针") angled cleanly
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.55);

  // Subtle floating golden thread trail
  ctx.strokeStyle = `rgba(255, 224, 71, ${0.35 + 0.55 * lockProgress})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.bezierCurveTo(-56, -16, -78, 18, -104, -4);
  ctx.stroke();

  // Needle shaft
  const shaftGrad = ctx.createLinearGradient(-34, 0, 38, 0);
  shaftGrad.addColorStop(0, '#FF2A55');
  shaftGrad.addColorStop(0.6, '#FFE0E8');
  shaftGrad.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = shaftGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.5 + 0.5 * glow;

  ctx.beginPath();
  ctx.moveTo(40, 0); // needle tip
  ctx.lineTo(-26, -5);
  ctx.arc(-26, 0, 5, -Math.PI * 0.5, Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Needle eye
  ctx.fillStyle = '#0A1E36';
  ctx.beginPath();
  ctx.ellipse(-24, 0, 5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const pulse = state.beatPulse;
  const accent = sc.accent || PALETTE.googleGreen;

  // 1. Phase 1 Engineering Blueprint Paper
  drawBlueprintPaper(ctx, { seed: 102, bg: PALETTE.parchment });

  // Era header (y = 116..160)
  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '02',
    theme: 'light',
    accent,
  });

  // 2. Left Zone: Two Rival Beakers on Blueprint Lab Bench (x: 92..665)
  const benchY = 804;
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(92, benchY);
  ctx.lineTo(665, benchY);
  ctx.stroke();

  // Overhead Token Funnel Header
  fillRoundRect(ctx, 92, 176, 560, 48, 10, 'rgba(26, 34, 48, 0.92)');
  drawFittedText(ctx, '一次能记住多少资料？', 372, 200, 530, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#F4F8FF',
    align: 'center',
    baseline: 'middle',
  });

  // GPT-4 Turbo 128K Beaker (fills fast, overflows by localBar = 0.35)
  drawGraduatedBeaker(ctx, {
    cx: 225,
    bottomY: benchY,
    width: 186,
    height: 224,
    label: 'GPT-4 Turbo',
    capLabel: '最多记10万字 · 溢出了！',
    fillFrac: clamp(localBar / 0.34, 0, 1),
    overflowFrac: clamp((localBar - 0.32) / 0.55, 0, 1),
    bricks: GPT_BRICKS,
    accent: PALETTE.googleBlue,
    localBar,
    pulse,
  });

  // Claude 3 200K Beaker (fills and overflows by localBar = 0.62)
  drawGraduatedBeaker(ctx, {
    cx: 512,
    bottomY: benchY,
    width: 186,
    height: 286,
    label: 'Claude 3',
    capLabel: '最多记15万字 · 溢出了！',
    fillFrac: clamp(localBar / 0.58, 0, 1),
    overflowFrac: clamp((localBar - 0.56) / 0.55, 0, 1),
    bricks: CLAUDE_BRICKS,
    accent: PALETTE.googleYellow,
    localBar,
    pulse,
  });
  ctx.restore();

  // 3. Right Zone: Giant Deep-Sea Star-Chart Glass Chamber (x: 710..1830, y: 176..868)
  const tx = 710;
  const ty = 176;
  const tw = 1120;
  const th = 692;
  const innerX = tx + 16;
  const innerY = ty + 16;
  const innerW = tw - 216; // reserve 200px on right for 10万字/15万字/百万字级/200万字级 scale ruler
  const innerH = th - 32;

  // Outer blueprint chamber frame
  fillRoundRect(ctx, tx, ty, tw, th, 20, 'rgba(26, 34, 48, 0.94)');
  strokeRoundRect(ctx, tx, ty, tw, th, 20, PALETTE.ink, 3.5);

  // Deep-sea midnight ocean interior
  ctx.save();
  roundRectPath(ctx, innerX, innerY, innerW, innerH, 14);
  ctx.clip();

  const seaGrad = ctx.createLinearGradient(innerX, innerY, innerX, innerY + innerH);
  seaGrad.addColorStop(0, '#061324');
  seaGrad.addColorStop(0.55, '#0A1E36');
  seaGrad.addColorStop(1, '#0D2B4C');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(innerX, innerY, innerW, innerH);

  // Subtle nautical star-chart coordinate grid inside ocean
  ctx.strokeStyle = 'rgba(90, 210, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = innerX + 60; gx < innerX + innerW; gx += 80) {
    ctx.beginPath();
    ctx.moveTo(gx, innerY);
    ctx.lineTo(gx, innerY + innerH);
    ctx.stroke();
  }
  for (let gy = innerY + 60; gy < innerY + innerH; gy += 80) {
    ctx.beginPath();
    ctx.moveTo(innerX, gy);
    ctx.lineTo(innerX + innerW, gy);
    ctx.stroke();
  }

  // Capacity expansion progress: Bar 1-2 fills to 1M (y ~ 420), Bar 3 surges to 2M (y ~ 225)
  const surge2M = smoothstep(2.0, 2.65, localBar);
  const oceanTopY = lerp(416, innerY + 36, surge2M);
  const fillRise = easeOutCubic(clamp(localBar / 0.55, 0, 1));
  const surfaceY = lerp(innerY + innerH, oceanTopY, fillRise);

  // Subtle luminous horizon line at active token capacity level
  if (fillRise > 0.05) {
    const waveGrad = ctx.createLinearGradient(0, surfaceY, 0, surfaceY + 60);
    waveGrad.addColorStop(0, surge2M > 0.2 ? 'rgba(0, 240, 255, 0.28)' : 'rgba(52, 168, 83, 0.26)');
    waveGrad.addColorStop(1, 'rgba(10, 30, 54, 0)');
    ctx.fillStyle = waveGrad;
    ctx.fillRect(innerX, surfaceY, innerW, 60);

    ctx.strokeStyle = surge2M > 0.2 ? '#5AD2FF' : PALETTE.googleGreen;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(innerX, surfaceY);
    ctx.lineTo(innerX + innerW, surfaceY);
    ctx.stroke();
  }

  // Constellation star-field of tokens
  for (let i = 0; i < OCEAN_STARS.length; i++) {
    const s = OCEAN_STARS[i];
    const sx = innerX + s.u * innerW;
    const sy = innerY + s.v * innerH;
    if (sy < surfaceY - 4) continue;
    const twinkle = 0.45 + 0.55 * Math.sin(localT * s.speed + s.phase);
    ctx.fillStyle = s.color;
    ctx.globalAlpha = twinkle * 0.85;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Constellation connecting lines for subtle data-journalism star-chart look
  ctx.strokeStyle = 'rgba(90, 210, 255, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 24; i += 2) {
    const a = OCEAN_STARS[i];
    const b = OCEAN_STARS[i + 1];
    const ay = innerY + a.v * innerH;
    const by = innerY + b.v * innerH;
    if (ay < surfaceY || by < surfaceY) continue;
    ctx.moveTo(innerX + a.u * innerW, ay);
    ctx.lineTo(innerX + b.u * innerW, by);
  }
  ctx.stroke();

  // Animated 1-hour 35mm filmstrip entering & resting in upper chamber
  const filmProg = clamp((localBar - 0.12) / 0.72, 0, 1);
  drawFilmstripReel(ctx, innerX + 64, innerY + 140, 560, 106, filmProg, localT);

  // Needle position deep in the lower-right star ocean
  const needleX = innerX + 725;
  const needleY = innerY + 465;

  // Spark motion & searchlight beam across Bars 1 -> 2 -> 3
  const dashOut = smoothstep(2.05, 2.95, localBar);
  let sparkX = innerX + 165;
  let sparkY = innerY + 420;
  let sparkMood = 'neutral';

  if (localBar < 1.0) {
    const enter = easeOutCubic(localBar);
    sparkX = lerp(innerX + 110, innerX + 240, enter);
    sparkY = lerp(innerY + 320, innerY + 430, enter) + Math.sin(localT * 3) * 8;
    sparkMood = localBar > 0.65 ? 'charging' : 'neutral';
  } else if (localBar < 2.0) {
    sparkX = lerp(innerX + 240, innerX + 300, smoothstep(1.0, 1.8, localBar));
    sparkY = innerY + 430 + Math.sin(localT * 2.5) * 6;
    sparkMood = localBar >= 1.45 ? 'triumphant' : 'charging';
  } else {
    sparkX = lerp(innerX + 300, innerX + innerW + 190, easeInOutCubic(dashOut));
    sparkY = lerp(innerY + 430, innerY + 340, dashOut);
    sparkMood = 'triumphant';
  }

  // Volumetric Searchlight Cone in Bar 2 & fading trail in Bar 3
  if (localBar >= 0.92) {
    const sweepT = clamp((localBar - 0.92) / 0.53, 0, 1);
    const lockT = smoothstep(1.42, 1.56, localBar);
    const beamTargetX = lerp(innerX + 520, needleX, easeInOutCubic(sweepT));
    const beamTargetY = lerp(innerY + 560, needleY, easeInOutCubic(sweepT));
    const coneSpread = lerp(115, 58, lockT);
    const beamAlpha = localBar < 2.0
      ? clamp((localBar - 0.92) * 3.5, 0, 1)
      : clamp(1 - dashOut * 0.85, 0.15, 1);

    ctx.save();
    ctx.globalAlpha = beamAlpha;
    const beamGrad = ctx.createLinearGradient(sparkX, sparkY, beamTargetX, beamTargetY);
    beamGrad.addColorStop(0, 'rgba(255, 244, 168, 0.52)');
    beamGrad.addColorStop(0.55, lockT > 0.5 ? 'rgba(52, 168, 83, 0.24)' : 'rgba(90, 210, 255, 0.22)');
    beamGrad.addColorStop(1, 'rgba(90, 210, 255, 0.02)');

    const dx = beamTargetX - sparkX;
    const dy = beamTargetY - sparkY;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(sparkX, sparkY);
    ctx.lineTo(beamTargetX + nx * coneSpread, beamTargetY + ny * coneSpread);
    ctx.lineTo(beamTargetX - nx * coneSpread, beamTargetY - ny * coneSpread);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Dash speed beam in Bar 3
  if (dashOut > 0.02) {
    ctx.save();
    const trailGrad = ctx.createLinearGradient(innerX + 260, sparkY, sparkX, sparkY);
    trailGrad.addColorStop(0, 'rgba(52, 168, 83, 0)');
    trailGrad.addColorStop(1, 'rgba(90, 210, 255, 0.85)');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(innerX + 260, innerY + 430);
    ctx.lineTo(sparkX, sparkY);
    ctx.stroke();
    ctx.restore();
  }

  // Glowing red needle + sonar lock-on at localBar >= 1.45
  const lockProgress = smoothstep(1.42, 1.58, localBar);
  drawGlowingNeedle(ctx, needleX, needleY, lockProgress, pulse, localT);

  // Lock-on > 99.7% Callout Card (positioned above the needle & beam so needle + rings stay unobstructed)
  if (lockProgress > 0.08) {
    const pop = easeOutBack(lockProgress);
    const cardW = 420;
    const cardH = 102;
    const cardX = needleX - 365;
    const cardY = needleY - 196;

    ctx.save();
    ctx.translate(cardX + cardW * 0.5, cardY + cardH * 0.5);
    ctx.scale(pop, pop);
    ctx.translate(-(cardX + cardW * 0.5), -(cardY + cardH * 0.5));

    // Connector line down to needle lock reticle
    ctx.strokeStyle = PALETTE.googleGreen;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cardX + cardW - 44, cardY + cardH);
    ctx.lineTo(needleX - 18, needleY - 34);
    ctx.stroke();

    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 12, 'rgba(7, 19, 36, 0.95)');
    strokeRoundRect(ctx, cardX, cardY, cardW, cardH, 12, PALETTE.googleGreen, 3);

    drawFittedText(ctx, '大海捞针准确率 99.7%', cardX + 20, cardY + 14, cardW - 40, {
      fontSize: 28,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: '#5AFF9D',
    });
    drawFittedText(ctx, '海量内容里一眼找到一根绣花针', cardX + 20, cardY + 56, cardW - 40, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '600',
      color: '#DCEEFF',
    });
    ctx.restore();
  }

  // Gemini Spark character inside the chamber
  drawGeminiSpark(ctx, sparkX, sparkY, 44, state.t, {
    mood: sparkMood,
    accent: PALETTE.googleGreen,
    secondary: '#5AD2FF',
    glowIntensity: 1.25,
    pulse,
  });

  // Chamber glass specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.beginPath();
  ctx.moveTo(innerX + 24, innerY);
  ctx.lineTo(innerX + 86, innerY);
  ctx.lineTo(innerX + 36, innerY + innerH);
  ctx.lineTo(innerX - 10, innerY + innerH);
  ctx.closePath();
  ctx.fill();

  ctx.restore(); // end ocean clip

  // Chamber inner bezel border
  strokeRoundRect(ctx, innerX, innerY, innerW, innerH, 14, 'rgba(90, 210, 255, 0.48)', 2.4);

  // Chamber header badge inside top-left of tank
  drawHudChip(ctx, innerX + 20, innerY + 18, 'Gemini 1.5 Pro · 超强记忆海洋', {
    theme: 'dark',
    accent: surge2M > 0.2 ? '#5AD2FF' : PALETTE.googleGreen,
    bg: 'rgba(6, 19, 36, 0.88)',
    maxWidth: 540,
  });

  // 4. Right-Side Graduated Capacity Scale Ruler (10万字 / 15万字 / 百万字级 / 200万字级)
  const rulerX = innerX + innerW + 18;
  const rulerW = 166;
  const marks = [
    { label: '200万字级', y: innerY + 46, active: surge2M > 0.15, color: '#5AD2FF' },
    { label: '百万字级', y: innerY + 234, active: localBar >= 0.2, color: PALETTE.googleGreen },
    { label: '15万字', y: innerY + 510, active: true, color: PALETTE.googleYellow },
    { label: '10万字', y: innerY + 588, active: true, color: PALETTE.googleBlue },
  ];

  // Vertical ruler spine
  ctx.strokeStyle = 'rgba(220, 234, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rulerX + 10, innerY + 28);
  ctx.lineTo(rulerX + 10, innerY + innerH - 22);
  ctx.stroke();

  // Animated indicator bar rising from 1M to 2M in Bar 3
  const barTop = lerp(innerY + 234, innerY + 46, surge2M);
  const barBottom = innerY + innerH - 22;
  ctx.strokeStyle = surge2M > 0.2 ? '#5AD2FF' : PALETTE.googleGreen;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rulerX + 10, barBottom);
  ctx.lineTo(rulerX + 10, lerp(barBottom, barTop, fillRise));
  ctx.stroke();

  for (const m of marks) {
    ctx.strokeStyle = m.active ? m.color : 'rgba(220, 234, 255, 0.28)';
    ctx.lineWidth = m.active ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(rulerX, m.y);
    ctx.lineTo(rulerX + 24, m.y);
    ctx.stroke();

    // Subtle dashed line across ocean for 10万字 & 15万字 reference
    if (m.label === '10万字' || m.label === '15万字') {
      ctx.save();
      ctx.strokeStyle = 'rgba(220, 234, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(innerX + 12, m.y);
      ctx.lineTo(innerX + innerW - 8, m.y);
      ctx.stroke();
      ctx.restore();
    }

    drawFittedText(ctx, m.label, rulerX + 30, m.y, rulerW - 30, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: m.active ? '800' : '600',
      family: FONTS.sans,
      color: m.active ? m.color : 'rgba(220, 234, 255, 0.45)',
      align: 'left',
      baseline: 'middle',
    });
  }

  // Highlighted 200万字级 leap badge in Bar 3
  if (surge2M > 0.18) {
    drawHudChip(ctx, innerX + innerW - 20, innerY + 18, '扩容至 200 万字级', {
      align: 'right',
      theme: 'dark',
      accent: '#5AD2FF',
      bg: 'rgba(6, 19, 36, 0.92)',
      alpha: clamp((surge2M - 0.18) * 2.5, 0, 1),
    });
  }
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2);
  if (localBar < 1.5) {
    return '经历争议后，Gemini 1.5 Pro 靠“超长记忆力”打响翻身仗——对手杯子瞬间装不下。';
  }
  return '它能一口气看完一整部 1 小时电影，还能以 99.7% 准确率在深海里一扫即中绣花针。';
}
