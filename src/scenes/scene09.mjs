/**
 * Scene 09 — 2025.11 · Gemini 3 & Antigravity / CLI (Three-Way Agentic Coding Battle)
 * Duration: 6.0s (53.0s - 59.0s, 3 bars @ 120 BPM)
 * Phase 2 Pure-Black Phosphor Terminal + 4 Parallel Sub-Agent Nodes.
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
  W,
  H,
  FONTS,
  PALETTE,
  roundRectPath,
  fillRoundRect,
  strokeRoundRect,
  drawGrid,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawPelicanBike } from '../kit/icons.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const CLAUDE_DIFFS = (() => {
  const rng = createRng('scene09-claude-diffs');
  const prefixes = ['+', '-', ' ', '+', '+', '-'];
  const lines = [];
  for (let i = 0; i < 24; i++) {
    const p = prefixes[i % prefixes.length];
    const wFrac = rng.range(0.35, 0.88);
    lines.push({ p, wFrac });
  }
  return lines;
})();

const CODEX_BLOCKS = (() => {
  const rng = createRng('scene09-codex-blocks');
  return Array.from({ length: 14 }, (_, i) => ({
    indent: (i % 3) * 18,
    wFrac: rng.range(0.38, 0.86),
    phase: rng.range(0, Math.PI * 2),
  }));
})();

const SUB_AGENTS = [
  { id: '①', title: '① 改代码', detail: '同时改好多个文件', dx: -1, dy: -1, color: '#2DFF8F' },
  { id: '②', title: '② 跑测试', detail: '自动检验 42 项功能', dx: 1, dy: -1, color: '#00D4FF' },
  { id: '③', title: '③ 查错误', detail: '顺藤摸瓜找出报错原因', dx: -1, dy: 1, color: '#FFE047' },
  { id: '④', title: '④ 修好 Bug', detail: '打上补丁彻底修好', dx: 1, dy: 1, color: '#5AFF9D' },
];

function drawVectorCheck(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.45, cy + size * 0.05);
  ctx.lineTo(cx - size * 0.1, cy + size * 0.4);
  ctx.lineTo(cx + size * 0.5, cy - size * 0.38);
  ctx.stroke();
  ctx.restore();
}

function drawRivalColumnLeft(ctx, x, y, w, h, localT) {
  fillRoundRect(ctx, x, y, w, h, 14, '#0B1016');
  strokeRoundRect(ctx, x, y, w, h, 14, 'rgba(255, 168, 92, 0.42)', 2.2);

  // Header bar
  fillRoundRect(ctx, x, y, w, 54, 14, '#141B24');
  drawFittedText(ctx, 'Claude 4.5', x + 20, y + 27, w - 40, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#FFB470',
    baseline: 'middle',
  });

  // Scrolling git diff lines
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 14, y + 66, w - 28, h - 134);
  ctx.clip();

  const rowH = 34;
  const scrollY = (localT * 68) % (CLAUDE_DIFFS.length * rowH);
  for (let i = 0; i < CLAUDE_DIFFS.length * 2; i++) {
    const d = CLAUDE_DIFFS[i % CLAUDE_DIFFS.length];
    const ry = y + 72 + i * rowH - scrollY;
    if (ry < y + 40 || ry > y + h - 60) continue;

    const bg = d.p === '+'
      ? 'rgba(45, 255, 143, 0.11)'
      : (d.p === '-' ? 'rgba(234, 67, 53, 0.14)' : 'rgba(255, 255, 255, 0.03)');
    fillRoundRect(ctx, x + 18, ry, w - 36, 26, 5, bg);

    ctx.fillStyle = d.p === '+' ? '#2DFF8F' : (d.p === '-' ? '#FF6B6B' : '#8B9BB4');
    ctx.font = `700 18px ${FONTS.mono}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.p, x + 26, ry + 13);

    fillRoundRect(
      ctx,
      x + 48,
      ry + 8,
      (w - 86) * d.wFrac,
      10,
      4,
      d.p === '+' ? 'rgba(45, 255, 143, 0.45)' : (d.p === '-' ? 'rgba(255, 107, 107, 0.45)' : 'rgba(139, 155, 180, 0.28)'),
    );
  }
  ctx.restore();

  // Footer
  fillRoundRect(ctx, x + 16, y + h - 56, w - 32, 40, 8, 'rgba(255, 180, 112, 0.1)');
  drawFittedText(ctx, '高速改代码', x + w * 0.5, y + h - 36, w - 48, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    family: FONTS.sans,
    color: '#FFB470',
    align: 'center',
    baseline: 'middle',
  });
}

function drawRivalColumnRight(ctx, x, y, w, h, localT) {
  fillRoundRect(ctx, x, y, w, h, 14, '#0B1016');
  strokeRoundRect(ctx, x, y, w, h, 14, 'rgba(90, 210, 255, 0.42)', 2.2);

  fillRoundRect(ctx, x, y, w, 54, 14, '#141B24');
  drawFittedText(ctx, 'GPT-5.1', x + 20, y + 27, w - 40, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#7CE8FF',
    baseline: 'middle',
  });

  // Pulsing reasoning token blocks
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 14, y + 66, w - 28, h - 134);
  ctx.clip();

  const rowH = 38;
  for (let i = 0; i < CODEX_BLOCKS.length; i++) {
    const b = CODEX_BLOCKS[i];
    const ry = y + 74 + i * rowH;
    if (ry > y + h - 74) break;
    const pulseBar = 0.45 + 0.55 * Math.sin(localT * 4.5 + b.phase);
    const bw = Math.max(40, (w - 64 - b.indent) * b.wFrac);

    fillRoundRect(ctx, x + 22 + b.indent, ry, bw, 22, 6, `rgba(90, 210, 255, ${0.12 + pulseBar * 0.16})`);
    strokeRoundRect(ctx, x + 22 + b.indent, ry, bw, 22, 6, 'rgba(124, 232, 255, 0.35)', 1.2);
  }
  ctx.restore();

  fillRoundRect(ctx, x + 16, y + h - 56, w - 32, 40, 8, 'rgba(124, 232, 255, 0.1)');
  drawFittedText(ctx, '密集推演中', x + w * 0.5, y + h - 36, w - 48, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    family: FONTS.sans,
    color: '#7CE8FF',
    align: 'center',
    baseline: 'middle',
  });
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const pulse = state.beatPulse;
  const accent = sc.accent || PALETTE.phosphor;

  // 1. Pure-Black Phosphor Terminal Backdrop
  ctx.fillStyle = '#070C10';
  ctx.fillRect(0, 0, W, H);
  drawGlowCircle(ctx, W * 0.5, H * 0.5, 620, PALETTE.phosphor, 0.12 + pulse * 0.05);
  drawGrid(ctx, {
    step: 48,
    majorEvery: 4,
    color: 'rgba(45, 255, 143, 0.035)',
    majorColor: 'rgba(45, 255, 143, 0.08)',
  });

  // Subtle horizontal CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let sy = 0; sy < H; sy += 6) {
    ctx.fillRect(0, sy, W, 2);
  }

  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '09',
    theme: 'dark',
    accent,
  });

  // 2. Three-Column Coding Arena (x: 96..1824, y: 184..892)
  const arenaY = 184;
  const arenaH = 708;

  drawRivalColumnLeft(ctx, 96, arenaY, 376, arenaH, localT);
  drawRivalColumnRight(ctx, 1448, arenaY, 376, arenaH, localT);

  // Center Wider Hero Arena: Gemini 3 · Antigravity / CLI (x: 496..1424, w: 928)
  const cx0 = 496;
  const cw = 928;
  const hubX = cx0 + cw * 0.5;
  const hubY = arenaY + 324;

  fillRoundRect(ctx, cx0, arenaY, cw, arenaH, 16, '#081216');
  strokeRoundRect(ctx, cx0, arenaY, cw, arenaH, 16, PALETTE.phosphor, 3);

  // Center Terminal Header
  fillRoundRect(ctx, cx0, arenaY, cw, 56, 16, '#0E2024');
  drawFittedText(ctx, 'Gemini 3 · AI 自己组队干活', cx0 + 24, arenaY + 28, 560, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#2DFF8F',
    baseline: 'middle',
  });

  // Live parallel team indicator chip in top-right of center header
  drawHudChip(ctx, cx0 + cw - 16, arenaY + 6, '4 个助手同时开工', {
    align: 'right',
    theme: 'dark',
    accent: PALETTE.phosphor,
    bg: '#071419',
  });

  // 4 Sub-Agent Task Panes in 2x2 Grid
  const paneW = 408;
  const paneH = 204;
  const colLeftX = cx0 + 34;
  const colRightX = cx0 + cw - 34 - paneW;
  const rowTopY = arenaY + 86;
  const rowBotY = arenaY + 340;

  const splitProgress = smoothstep(0.08, 0.42, localBar);
  const mergeProgress = smoothstep(1.62, 1.98, localBar);
  const subActive = clamp(splitProgress * (1 - mergeProgress), 0, 1);
  const passAll = localBar >= 1.50;
  const passPop = passAll ? easeOutBack(clamp((localBar - 1.50) / 0.18, 0, 1)) : 0;

  // Orthogonal glowing phosphor bus lines from central hub to the 4 panes
  ctx.save();
  for (let i = 0; i < SUB_AGENTS.length; i++) {
    const ag = SUB_AGENTS[i];
    const px = ag.dx < 0 ? colLeftX + paneW * 0.5 : colRightX + paneW * 0.5;
    const py = ag.dy < 0 ? rowTopY + paneH * 0.5 : rowBotY + paneH * 0.5;

    ctx.strokeStyle = passAll ? PALETTE.phosphor : 'rgba(45, 255, 143, 0.38)';
    ctx.lineWidth = passAll ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(hubX, hubY);
    ctx.lineTo(px, hubY);
    ctx.lineTo(px, py);
    ctx.stroke();
  }
  ctx.restore();

  for (let i = 0; i < SUB_AGENTS.length; i++) {
    const ag = SUB_AGENTS[i];
    const px = ag.dx < 0 ? colLeftX : colRightX;
    const py = ag.dy < 0 ? rowTopY : rowBotY;

    fillRoundRect(ctx, px, py, paneW, paneH, 12, '#0C1920');
    strokeRoundRect(
      ctx,
      px,
      py,
      paneW,
      paneH,
      12,
      passAll ? PALETTE.phosphor : 'rgba(45, 255, 143, 0.45)',
      passAll ? 3 : 2,
    );

    // Sub-agent title
    drawFittedText(ctx, ag.title, px + 20, py + 16, paneW - 110, {
      fontSize: 28,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: '#F4F8FF',
    });

    drawFittedText(ctx, ag.detail, px + 20, py + 58, paneW - 40, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '500',
      color: '#A5C4D4',
    });

    // Live work progress bar inside each pane
    const workFrac = passAll ? 1 : clamp(localBar / 1.48, 0.08, 0.96);
    fillRoundRect(ctx, px + 20, py + 106, paneW - 40, 14, 7, 'rgba(255, 255, 255, 0.09)');
    fillRoundRect(ctx, px + 20, py + 106, (paneW - 40) * workFrac, 14, 7, ag.color);

    // Status row at bottom of pane
    if (passAll) {
      ctx.save();
      const bx = px + paneW - 188;
      const by = py + 142;
      ctx.translate(bx + 84, by + 22);
      ctx.scale(passPop * (1 + pulse * 0.03), passPop * (1 + pulse * 0.03));
      fillRoundRect(ctx, -84, -22, 168, 44, 9, PALETTE.phosphor);
      drawFittedText(ctx, '全部通过', -16, 0, 112, {
        fontSize: 24,
        minSize: 24,
        maxLines: 1,
        weight: '800',
        family: FONTS.sans,
        color: '#06120B',
        align: 'center',
        baseline: 'middle',
      });
      drawVectorCheck(ctx, 56, 0, 18, '#06120B');
      ctx.restore();

      drawFittedText(ctx, '任务完成', px + 20, py + 150, 180, {
        fontSize: 24,
        minSize: 24,
        maxLines: 1,
        weight: '700',
        color: PALETTE.phosphor,
      });
    } else {
      drawFittedText(ctx, '同时干活中...', px + 20, py + 148, paneW - 40, {
        fontSize: 24,
        minSize: 24,
        maxLines: 1,
        weight: '600',
        color: '#7CE8FF',
      });
    }

    // Mini sub-agent Spark orbiting inside its pane during Bar 1 & Bar 2
    if (subActive > 0.05) {
      const targetX = px + paneW - 48;
      const targetY = py + 42;
      const sx = lerp(hubX, targetX, splitProgress * (1 - mergeProgress));
      const sy = lerp(hubY, targetY, splitProgress * (1 - mergeProgress));
      drawGeminiSpark(ctx, sx, sy, 22, state.t + i * 0.7, {
        mood: passAll ? 'triumphant' : 'charging',
        accent: ag.color,
        secondary: '#FFFFFF',
        glowIntensity: 1.0,
        alpha: subActive,
        pulse,
      });
    }
  }

  // Bottom Banner of Center Arena: SWE-bench + Pelican Bench Badge (y = 758..874)
  const bannerY = arenaY + 572;
  fillRoundRect(ctx, cx0 + 34, bannerY, cw - 68, 108, 14, passAll ? 'rgba(45, 255, 143, 0.14)' : 'rgba(14, 30, 38, 0.92)');
  strokeRoundRect(ctx, cx0 + 34, bannerY, cw - 68, 108, 14, passAll ? PALETTE.phosphor : 'rgba(45, 255, 143, 0.35)', 2.2);

  drawFittedText(ctx, '复杂软件工程 · 自己组队自动搞定', cx0 + 62, bannerY + 20, 580, {
    fontSize: 28,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#F4F8FF',
  });
  drawFittedText(
    ctx,
    passAll ? '4 项任务全部通过 ✓ · 全程无需人工插手' : 'AI 自己分工协作，写完立刻自动验证',
    cx0 + 62,
    bannerY + 62,
    590,
    {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '600',
      color: passAll ? PALETTE.phosphor : '#A5C4D4',
    },
  );

  // Iconic Pelican Riding a Bicycle SVG Vector Benchmark Icon on right side of bottom banner
  drawPelicanBike(ctx, cx0 + cw - 150, bannerY + 58, 0.66, clamp(localBar / 1.4, 0.25, 1), {
    accent: PALETTE.phosphor,
    secondary: '#00D4FF',
    wheelSpin: localT * 4.2,
    strokeWidth: 3.5,
  });

  // Central Master Gemini Spark -> fades slightly while split, reconverges at localBar=1.62, dashes right on Bar 3
  let masterX = hubX;
  let masterY = hubY;
  let masterScale = 1;
  let masterAlpha = 1;

  if (localBar < 1.98) {
    masterAlpha = lerp(1, 0.35, subActive);
    masterScale = lerp(1, 0.72, subActive);
  } else {
    const dash = easeInOutCubic(smoothstep(2.02, 2.95, localBar));
    masterX = lerp(hubX, 1890, dash);
    masterY = lerp(hubY, hubY - 40, dash);
  }

  if (localBar >= 2.02) {
    ctx.save();
    const trail = ctx.createLinearGradient(hubX, hubY, masterX, masterY);
    trail.addColorStop(0, 'rgba(45, 255, 143, 0)');
    trail.addColorStop(1, 'rgba(45, 255, 143, 0.9)');
    ctx.strokeStyle = trail;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hubX, hubY);
    ctx.lineTo(masterX, masterY);
    ctx.stroke();
    ctx.restore();
  }

  drawGeminiSpark(ctx, masterX, masterY, 44 * masterScale, state.t, {
    mood: localBar >= 1.50 ? 'triumphant' : 'charging',
    accent: PALETTE.phosphor,
    secondary: '#00D4FF',
    glowIntensity: 1.3,
    alpha: masterAlpha,
    pulse,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2);
  if (localBar < 1.5) {
    return '进入智能体时代，Gemini 3 不再只给建议，而是和 Claude、GPT 正面比拼谁更会干活。';
  }
  return '四芒星一分为四同时开工——写代码、做测试、查问题、修漏洞，强拍齐刷刷全部通过！';
}
