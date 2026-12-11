/**
 * Scene 03 — 2024.05 · Gemini 1.5 Flash (Sparse MoE Price War & Google I/O "AI" Counter)
 * Duration: 6.0s (17.0s - 23.0s, 3 bars @ 120 BPM)
 * Phase 1 Minimalist Track Blueprint + Gold/Cyan High-Speed Stepping Stones.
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
  fillRoundRect,
  strokeRoundRect,
  drawBlueprintPaper,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

// 24 Hexagonal MoE nodes across the track; 4 (~16%) light up as active stepping stones
const HEX_NODES = (() => {
  const rng = createRng('scene03-moe-hex');
  const activeIndices = new Set([2, 7, 13, 19]);
  const nodes = [];
  const cols = 8;
  const rows = 3;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const idx = c * rows + r;
      const x = 445 + c * 172 + (r % 2 === 1 ? 58 : 0);
      const y = 556 + r * 86;
      nodes.push({
        idx,
        x,
        y,
        active: activeIndices.has(idx),
        phase: rng.range(0, Math.PI * 2),
      });
    }
  }
  return nodes;
})();

const ACTIVE_STEP_STONES = HEX_NODES.filter((n) => n.active).sort((a, b) => a.x - b.x);

function traceHexagon(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawDenseBoulder(ctx, x, y, rot, localBar) {
  ctx.save();
  ctx.translate(x, y);

  // Heavy ground shadow
  ctx.fillStyle = 'rgba(26, 34, 48, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 82, 82, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rolling 9-sided dense monolith boulder
  ctx.save();
  ctx.rotate(rot);
  ctx.fillStyle = '#3B4354';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  const sides = 9;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const rad = 74 + (i % 2 === 0 ? 8 : -6);
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner dense cross-hatch cracks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-42, -24);
  ctx.lineTo(38, 22);
  ctx.moveTo(30, -38);
  ctx.lineTo(-28, 36);
  ctx.stroke();
  ctx.restore();

  // Crisp 100% dense label floating cleanly above boulder (2-line pill so it stays clear of SAFE.left & hexes)
  const labelAlpha = clamp(localBar * 2.5, 0.5, 1);
  ctx.save();
  ctx.globalAlpha = labelAlpha;
  fillRoundRect(ctx, -154, -196, 308, 82, 12, 'rgba(255, 252, 244, 0.94)');
  strokeRoundRect(ctx, -154, -196, 308, 82, 12, '#64748B', 2.2);
  drawFittedText(ctx, '传统大模型\n每次都要全脑 100% 硬算', 0, -155, 284, {
    fontSize: 24,
    minSize: 24,
    maxLines: 2,
    weight: '700',
    color: PALETTE.ink,
    align: 'center',
    baseline: 'middle',
    lineHeight: 1.32,
  });
  ctx.restore();

  ctx.restore();
}

function drawPizzaFactCheckCard(ctx, x, y, w, h, localBar, sparkX, sparkY, pulse) {
  const slideIn = easeOutBack(clamp((localBar - 0.88) / 0.34, 0, 1));
  if (slideIn <= 0.02) return;

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const fixed = localBar >= 1.45;
  const fixPop = fixed ? easeOutBack(clamp((localBar - 1.45) / 0.2, 0, 1)) : 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(slideIn, slideIn);
  ctx.translate(-cx, -cy);

  // Card backing
  fillRoundRect(ctx, x, y, w, h, 16, 'rgba(255, 252, 245, 0.96)');
  strokeRoundRect(ctx, x, y, w, h, 16, fixed ? PALETTE.googleGreen : PALETTE.googleRed, 3.5);

  // Geometric Bauhaus Pizza Slice on left half of card
  const px = x + 98;
  const py = y + h * 0.5 + 8;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.18);

  // Crust arc
  ctx.fillStyle = '#D9822B';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 38, 86, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.lineTo(0, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cheese wedge
  ctx.fillStyle = '#FFE047';
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(-56, -24);
  ctx.quadraticCurveTo(0, -48, 56, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pepperoni circles
  ctx.fillStyle = PALETTE.googleRed;
  for (const [rx, ry, rr] of [[-18, -14, 9], [16, -18, 8], [0, 8, 8]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Right side: Pizza Recipe Meme Label ("加胶水" -> laser sliced -> "正常食谱 ✓")
  const tagX = x + 188;
  const tagW = w - 208;
  drawFittedText(ctx, 'AI 搜披萨食谱翻车', tagX + tagW * 0.5, y + 22, tagW, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: PALETTE.inkMuted,
    align: 'center',
  });

  const badgeX = tagX + 10;
  const badgeY = y + 66;
  const badgeW = tagW - 20;
  const badgeH = 54;

  if (!fixed) {
    fillRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 10, '#FEE2E2');
    strokeRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 10, PALETTE.googleRed, 3);
    drawFittedText(ctx, '离谱建议：加胶水', badgeX + badgeW * 0.5, badgeY + badgeH * 0.5, badgeW - 20, {
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: '#B91C1C',
      align: 'center',
      baseline: 'middle',
    });
  } else {
    // Struck-through error ghost + crisp green stamped "正常食谱" with vector check
    fillRoundRect(ctx, badgeX, badgeY - 8, badgeW, 38, 8, 'rgba(226, 232, 240, 0.72)');
    drawFittedText(ctx, '加胶水', badgeX + badgeW * 0.5, badgeY + 11, badgeW - 20, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: '#64748B',
      align: 'center',
      baseline: 'middle',
    });
    // Crisp red laser slash line across "加胶水"
    ctx.strokeStyle = PALETTE.googleRed;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(badgeX + 24, badgeY + 22);
    ctx.lineTo(badgeX + badgeW - 24, badgeY);
    ctx.stroke();

    // Popping green "正常食谱" stamp with crisp Bauhaus vector checkmark
    ctx.save();
    const gy = badgeY + 42;
    ctx.translate(badgeX + badgeW * 0.5, gy + 26);
    ctx.scale(fixPop * (1 + pulse * 0.03), fixPop * (1 + pulse * 0.03));
    fillRoundRect(ctx, -badgeW * 0.5, -26, badgeW, 52, 10, PALETTE.googleGreen);
    strokeRoundRect(ctx, -badgeW * 0.5, -26, badgeW, 52, 10, '#FFFFFF', 2.5);
    drawFittedText(ctx, '正常食谱', -16, 0, badgeW - 60, {
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: '#FFFFFF',
      align: 'center',
      baseline: 'middle',
    });
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(badgeW * 0.5 - 48, 0);
    ctx.lineTo(badgeW * 0.5 - 39, 9);
    ctx.lineTo(badgeW * 0.5 - 24, -9);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Diagnostic Laser Beam firing from Spark straight to the "加胶水" tag at localBar = 1.45..1.72
  if (localBar >= 1.42 && localBar <= 1.78) {
    const laserStrength = 1 - Math.abs(localBar - 1.54) / 0.24;
    if (laserStrength > 0) {
      const targetX = x + 305;
      const targetY = y + 92;
      ctx.save();
      ctx.globalAlpha = clamp(laserStrength, 0, 1);
      drawGlowCircle(ctx, targetX, targetY, 44, '#00D4FF', 0.65);

      ctx.strokeStyle = '#00D4FF';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sparkX, sparkY);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sparkX, sparkY);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const pulse = state.beatPulse;
  const accent = sc.accent || PALETTE.googleYellow;

  // 1. Phase 1 Minimalist Track Blueprint
  drawBlueprintPaper(ctx, { seed: 103, bg: PALETTE.parchment });
  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '03',
    theme: 'light',
    accent,
  });

  // Top-left cost/sparsity chip (y = 184)
  drawHudChip(ctx, 96, 184, '按需动脑：只开 15% 算力就飞快', {
    theme: 'light',
    accent: PALETTE.googleYellow,
    maxWidth: 580,
  });

  // Top-right Google I/O "AI" Counter HUD (y = 180..256)
  const aiCount = localBar < 1.0
    ? 121
    : Math.min(138, 121 + Math.floor((localBar - 1.0) * 8));
  const ioActive = localBar >= 1.0;
  fillRoundRect(ctx, 1344, 180, 480, 74, 14, ioActive ? 'rgba(26, 34, 48, 0.94)' : 'rgba(255, 252, 245, 0.9)');
  strokeRoundRect(ctx, 1344, 180, 480, 74, 14, ioActive ? PALETTE.googleBlue : 'rgba(26, 34, 48, 0.25)', 2.5);
  drawFittedText(
    ctx,
    `发布会提及 AI 次数：${aiCount}`,
    1584,
    217,
    440,
    {
      fontSize: 28,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      family: FONTS.sans,
      color: ioActive ? '#5AD2FF' : PALETTE.ink,
      align: 'center',
      baseline: 'middle',
    },
  );

  // 2. Horizontal Sparse Hex MoE Track (y = 492..804)
  fillRoundRect(ctx, 96, 492, 1728, 314, 20, 'rgba(255, 252, 245, 0.72)');
  strokeRoundRect(ctx, 96, 492, 1728, 314, 20, 'rgba(26, 34, 48, 0.2)', 2.5);

  // Track lane centerlines
  ctx.save();
  ctx.strokeStyle = 'rgba(26, 34, 48, 0.14)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(130, 648);
  ctx.lineTo(1790, 648);
  ctx.stroke();
  ctx.restore();

  // Draw all 24 Hex Nodes (85% inactive dim outlines, 15% blazing gold/cyan stepping stones)
  for (const node of HEX_NODES) {
    ctx.save();
    traceHexagon(ctx, node.x, node.y, 40);
    if (node.active) {
      drawGlowCircle(ctx, node.x, node.y, 64 + pulse * 14, PALETTE.googleYellow, 0.34);
      ctx.fillStyle = '#FFF5C0';
      ctx.fill();
      ctx.strokeStyle = PALETTE.googleYellow;
      ctx.lineWidth = 4;
      ctx.stroke();

      traceHexagon(ctx, node.x, node.y, 24);
      ctx.fillStyle = PALETTE.googleBlue;
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(26, 34, 48, 0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(26, 34, 48, 0.22)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Luminous stepping-stone path connecting the 4 active MoE nodes
  const pathReveal = easeOutCubic(clamp(localBar / 0.85, 0, 1));
  if (pathReveal > 0.02) {
    ctx.save();
    ctx.strokeStyle = PALETTE.googleBlue;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(220, 642);
    for (let i = 0; i < ACTIVE_STEP_STONES.length; i++) {
      const st = ACTIVE_STEP_STONES[i];
      ctx.lineTo(st.x, st.y);
    }
    ctx.lineTo(1820, 620);
    ctx.stroke();
    ctx.restore();
  }

  // Heavy Dense Rival Boulder lagging far behind on the left (safe margin >= 80)
  const boulderX = lerp(246, 368, localBar / 3.0);
  drawDenseBoulder(ctx, boulderX, 684, localT * 0.45, localBar);

  // Spark motion along the active stepping stones -> aiming laser in Bar 2 -> Flash sprint in Bar 3
  let sparkX = 240;
  let sparkY = 642;
  let sparkMood = 'neutral';

  if (localBar < 1.0) {
    const u = easeInOutCubic(localBar);
    const s0 = ACTIVE_STEP_STONES[0];
    const s1 = ACTIVE_STEP_STONES[1];
    if (u < 0.5) {
      const t2 = u * 2;
      sparkX = lerp(240, s0.x, t2);
      sparkY = lerp(642, s0.y, t2) - Math.sin(t2 * Math.PI) * 56;
    } else {
      const t2 = (u - 0.5) * 2;
      sparkX = lerp(s0.x, s1.x, t2);
      sparkY = lerp(s0.y, s1.y, t2) - Math.sin(t2 * Math.PI) * 58;
    }
    sparkMood = 'triumphant';
  } else if (localBar < 2.0) {
    const s1 = ACTIVE_STEP_STONES[1];
    const s2 = ACTIVE_STEP_STONES[2];
    const u = smoothstep(1.0, 1.4, localBar);
    sparkX = lerp(s1.x, s2.x, u);
    sparkY = lerp(s1.y, s2.y, u) - Math.sin(u * Math.PI) * 42;
    sparkMood = localBar < 1.45 ? 'charging' : 'triumphant';
  } else {
    const s2 = ACTIVE_STEP_STONES[2];
    const s3 = ACTIVE_STEP_STONES[3];
    const dash = easeInOutCubic(clamp((localBar - 2.0) / 0.95, 0, 1));
    if (dash < 0.45) {
      const t2 = dash / 0.45;
      sparkX = lerp(s2.x, s3.x, t2);
      sparkY = lerp(s2.y, s3.y, t2) - Math.sin(t2 * Math.PI) * 46;
    } else {
      const t2 = (dash - 0.45) / 0.55;
      sparkX = lerp(s3.x, 1890, t2);
      sparkY = lerp(s3.y, 608, t2);
    }
    sparkMood = 'triumphant';
  }

  // Bar 2 Meme: Flying Pizza Fact-Check Card & Laser Fix
  drawPizzaFactCheckCard(ctx, 845, 266, 468, 196, localBar, sparkX, sparkY, pulse);

  // Speed streak ribbons behind Spark in Bar 3
  if (localBar >= 2.0) {
    ctx.save();
    const trailGrad = ctx.createLinearGradient(sparkX - 280, sparkY, sparkX, sparkY);
    trailGrad.addColorStop(0, 'rgba(66, 133, 244, 0)');
    trailGrad.addColorStop(0.5, 'rgba(251, 188, 5, 0.72)');
    trailGrad.addColorStop(1, 'rgba(0, 212, 255, 0.92)');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.max(400, sparkX - 280), sparkY);
    ctx.lineTo(sparkX, sparkY);
    ctx.stroke();
    ctx.restore();
  }

  drawGeminiSpark(ctx, sparkX, sparkY, 44, state.t, {
    mood: sparkMood,
    accent: PALETTE.googleYellow,
    secondary: '#00D4FF',
    glowIntensity: 1.25,
    pulse,
  });

  // 3. Bottom Cost Comparison Strip (y = 830..892, cleanly above subtitle band y = 930)
  fillRoundRect(ctx, 96, 830, 1728, 64, 12, 'rgba(255, 252, 245, 0.92)');
  strokeRoundRect(ctx, 96, 830, 1728, 64, 12, 'rgba(26, 34, 48, 0.22)', 2);

  drawFittedText(ctx, '花钱对比', 124, 862, 180, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: PALETTE.ink,
    baseline: 'middle',
  });

  // Dense 100% bar
  fillRoundRect(ctx, 316, 846, 720, 32, 8, '#64748B');
  drawFittedText(ctx, '传统大模型 · 全脑 100% 硬算', 332, 862, 680, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#FFFFFF',
    baseline: 'middle',
  });

  // Flash 1/10 bar
  fillRoundRect(ctx, 1068, 846, 130, 32, 8, PALETTE.googleYellow);
  strokeRoundRect(ctx, 1068, 846, 130, 32, 8, PALETTE.ink, 2);
  drawFittedText(ctx, '价格直降 90%（只要 1/10 成本）', 1216, 862, 580, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: PALETTE.ink,
    baseline: 'middle',
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2);
  if (localBar < 1.5) {
    return '1.5 Flash 学会“按需动脑”，每次只动用 15% 算力，把 AI 价格一下子打到十分之一。';
  }
  return '哪怕当年发布会狂喊一百多次 AI、搜索还闹出“披萨加胶水”笑话，激光一扫立刻纠偏。';
}
