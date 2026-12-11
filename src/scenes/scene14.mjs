/**
 * Scene 14 — 2026.11 · Gemini 4 Hydrogen · 1 H (Millisecond Agentic Blitzkrieg)
 * Duration: 6.0s (83.0s - 89.0s, 3 bars @ 120 BPM)
 * Phase 3 Deep Obsidian x H-alpha Magenta (#FF2A85) & Plasma Cyan (#00F0FF).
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
  drawSpectralBackdrop,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawAtomDiagram } from '../kit/icons.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const TOOL_NODES = [
  { label: '查网页', x: 520, y: 318, color: '#00F0FF' },
  { label: '点按钮', x: 750, y: 274, color: '#FF2A85' },
  { label: '改表格', x: 990, y: 318, color: '#00F0FF' },
  { label: '查资料', x: 610, y: 468, color: '#FF2A85' },
  { label: '发邮件', x: 865, y: 452, color: '#FFE047' },
  { label: '写文档', x: 1120, y: 468, color: '#00F0FF' },
  { label: '跑脚本', x: 520, y: 618, color: '#00F0FF' },
  { label: '做检查', x: 780, y: 636, color: '#FF2A85' },
  { label: '传文件', x: 1055, y: 618, color: '#00F0FF' },
];

const ZIGZAG_PATHS = (() => {
  const rng = createRng('scene14-hydrogen-zigs');
  const paths = [];
  for (let i = 0; i < 16; i++) {
    const n0 = TOOL_NODES[i % 3];
    const n1 = TOOL_NODES[3 + ((i + 1) % 3)];
    const n2 = TOOL_NODES[6 + ((i + 2) % 3)];
    paths.push({
      pts: [
        { x: 375, y: 412 + rng.range(-36, 36) },
        { x: n0.x, y: n0.y },
        { x: n1.x, y: n1.y },
        { x: n2.x, y: n2.y },
        { x: 1280, y: 286 + (i % 6) * 76 },
      ],
      speed: rng.range(1.6, 2.8),
      offset: rng.range(0, 1),
      color: i % 2 === 0 ? PALETTE.hydrogen : PALETTE.hydrogenCyan,
    });
  }
  return paths;
})();

const KANBAN_TASKS = [
  { id: '01', name: '查网页资料', doneAt: 0.35 },
  { id: '02', name: '改数据表格', doneAt: 0.56 },
  { id: '03', name: '发工作邮件', doneAt: 0.78 },
  { id: '04', name: '跑自动脚本', doneAt: 0.98 },
  { id: '05', name: '点页面按钮', doneAt: 1.18 },
  { id: '06', name: '核对并交付', doneAt: 1.38 },
];

function samplePolyline(pts, u) {
  const t = clamp(u, 0, 1) * (pts.length - 1);
  const idx = Math.min(pts.length - 2, Math.floor(t));
  const f = t - idx;
  return {
    x: lerp(pts[idx].x, pts[idx + 1].x, f),
    y: lerp(pts[idx].y, pts[idx + 1].y, f),
  };
}

function drawCheckIcon(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.42, cy + size * 0.05);
  ctx.lineTo(cx - size * 0.1, cy + size * 0.38);
  ctx.lineTo(cx + size * 0.48, cy - size * 0.36);
  ctx.stroke();
  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const pulse = state.beatPulse;
  const accent = sc.accent || PALETTE.hydrogen;

  // 1. Deep Obsidian + H-alpha Spectral Backdrop
  drawSpectralBackdrop(ctx, {
    accent: PALETTE.hydrogen,
    secondary: PALETTE.hydrogenCyan,
    bg: '#05060B',
    t: localT,
    seed: 14,
    intensity: 1.1,
  });

  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '14',
    theme: 'dark',
    accent,
  });

  // 2. Left Zone (x: 96..412): 1 H Hydrogen Atom Core + Top Plain-Language Chips
  drawHudChip(ctx, 96, 186, '1 号元素 氢（Hydrogen）· 宇宙最轻，反应快到毫秒算', {
    align: 'left',
    theme: 'dark',
    accent: PALETTE.hydrogen,
    bg: '#0C0D18',
    maxWidth: 680,
  });

  drawAtomDiagram(ctx, 254, 412, 120, 'H', localT * 2.4, {
    accent: PALETTE.hydrogen,
    secondary: PALETTE.hydrogenCyan,
    shellOpacity: 0.65,
    electronScale: 1.25,
    nucleusGlow: 1.35,
  });

  drawHudChip(ctx, 254, 574, '1 质子 + 1 电子', {
    align: 'center',
    theme: 'dark',
    accent: PALETTE.hydrogenCyan,
    bg: '#0C0D18',
  });

  // 3. Center Zone (x: 434..1260): Quantum Tunneling Task Maze
  const toolCalls = localBar >= 1.42
    ? 100
    : Math.min(99, Math.floor(easeOutCubic(clamp(localBar / 1.42, 0, 1)) * 100));
  const blitzDone = toolCalls >= 100;

  drawHudChip(
    ctx,
    1265,
    186,
    `已完成：${toolCalls} / 100 件小任务`,
    {
      align: 'right',
      theme: 'dark',
      accent: blitzDone ? PALETTE.hydrogenCyan : PALETTE.hydrogen,
      bg: '#0B0E1A',
      maxWidth: 460,
    },
  );

  // Lightning zig-zag tunneling traces & ultra-fast 1 H mini-atoms
  for (let i = 0; i < ZIGZAG_PATHS.length; i++) {
    const zp = ZIGZAG_PATHS[i];
    ctx.save();
    ctx.strokeStyle = zp.color;
    ctx.globalAlpha = blitzDone ? 0.36 : 0.24;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    zp.pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    // Streaming mini 1 H atom bead with comet tail
    const u = (localT * zp.speed + zp.offset) % 1;
    const head = samplePolyline(zp.pts, u);
    const tail = samplePolyline(zp.pts, Math.max(0, u - 0.12));

    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = zp.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(head.x, head.y);
    ctx.stroke();

    drawGlowCircle(ctx, head.x, head.y, 16, zp.color, 0.7);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(head.x, head.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tool Call Maze Hub Nodes (CLI / DOM / API / SQL / GIT...)
  for (let i = 0; i < TOOL_NODES.length; i++) {
    const nd = TOOL_NODES[i];
    const lit = localBar >= 0.2 + i * 0.11;
    const nw = 138;
    const nh = 54;
    fillRoundRect(
      ctx,
      nd.x - nw * 0.5,
      nd.y - nh * 0.5,
      nw,
      nh,
      11,
      lit ? 'rgba(14, 20, 36, 0.94)' : 'rgba(10, 12, 20, 0.8)',
    );
    strokeRoundRect(
      ctx,
      nd.x - nw * 0.5,
      nd.y - nh * 0.5,
      nw,
      nh,
      11,
      lit ? nd.color : 'rgba(148, 163, 184, 0.28)',
      lit ? 2.8 : 1.5,
    );
    drawFittedText(ctx, nd.label, nd.x, nd.y, nw - 24, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      family: FONTS.sans,
      color: lit ? '#FFFFFF' : '#94A3B8',
      align: 'center',
      baseline: 'middle',
    });
  }

  // 4. Right Zone (x: 1290..1824, y: 186..742): Agentic Kanban Board
  const kx = 1290;
  const ky = 186;
  const kw = 534;
  const kh = 556;
  fillRoundRect(ctx, kx, ky, kw, kh, 16, 'rgba(10, 14, 24, 0.92)');
  strokeRoundRect(
    ctx,
    kx,
    ky,
    kw,
    kh,
    16,
    blitzDone ? PALETTE.hydrogenCyan : 'rgba(255, 42, 133, 0.45)',
    2.8,
  );

  drawFittedText(ctx, '自动化任务板 · 瞬间全亮', kx + 24, ky + 22, kw - 48, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: blitzDone ? PALETTE.hydrogenCyan : '#F4F8FF',
  });

  for (let i = 0; i < KANBAN_TASKS.length; i++) {
    const task = KANBAN_TASKS[i];
    const rowY = ky + 76 + i * 76;
    const isDone = localBar >= task.doneAt;
    const donePop = isDone ? easeOutBack(clamp((localBar - task.doneAt) / 0.16, 0, 1)) : 0;

    fillRoundRect(
      ctx,
      kx + 20,
      rowY,
      kw - 40,
      62,
      10,
      isDone ? 'rgba(0, 240, 255, 0.11)' : 'rgba(255, 255, 255, 0.04)',
    );
    strokeRoundRect(
      ctx,
      kx + 20,
      rowY,
      kw - 40,
      62,
      10,
      isDone ? PALETTE.hydrogenCyan : 'rgba(255, 42, 133, 0.3)',
      isDone ? 2.2 : 1.4,
    );

    drawFittedText(ctx, `${task.id} · ${task.name}`, kx + 38, rowY + 31, 290, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: '#F4F8FF',
      baseline: 'middle',
    });

    if (isDone) {
      ctx.save();
      const bx = kx + kw - 102;
      const by = rowY + 31;
      ctx.translate(bx, by);
      ctx.scale(donePop, donePop);
      fillRoundRect(ctx, -64, -20, 128, 40, 8, i % 2 === 0 ? PALETTE.hydrogenCyan : PALETTE.hydrogen);
      drawFittedText(ctx, '完成', -16, 0, 82, {
        fontSize: 24,
        minSize: 24,
        maxLines: 1,
        weight: '800',
        family: FONTS.sans,
        color: i % 2 === 0 ? '#04121A' : '#FFFFFF',
        align: 'center',
        baseline: 'middle',
      });
      drawCheckIcon(ctx, 36, 0, 18, i % 2 === 0 ? '#04121A' : '#FFFFFF');
      ctx.restore();
    } else {
      drawFittedText(ctx, '处理中...', kx + kw - 38, rowY + 31, 130, {
        fontSize: 24,
        minSize: 24,
        maxLines: 1,
        weight: '700',
        family: FONTS.sans,
        color: PALETTE.hydrogen,
        align: 'right',
        baseline: 'middle',
      });
    }
  }

  // 5. Bottom Sluggish Rival TTFT Strip (y: 774..888)
  const rx = 96;
  const ry = 774;
  const rw = 1728;
  const rh = 114;
  fillRoundRect(ctx, rx, ry, rw, rh, 14, 'rgba(13, 16, 24, 0.92)');
  strokeRoundRect(ctx, rx, ry, rw, rh, 14, 'rgba(139, 155, 180, 0.35)', 2);

  const rivalPct = (state.localProgress * 10).toFixed(1);
  drawFittedText(ctx, '传统重型 AI：刚反应过来准备开口……', rx + 26, ry + 18, 720, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#94A3B8',
  });
  drawFittedText(ctx, `仅 ${rivalPct}%`, rx + rw - 26, ry + 18, 400, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
    color: '#94A3B8',
    align: 'right',
  });

  // Track & slow-crawling 0% -> 10% fill bar
  const trackX = rx + 26;
  const trackY = ry + 62;
  const trackW = rw - 52;
  const trackH = 30;
  fillRoundRect(ctx, trackX, trackY, trackW, trackH, 8, '#191E2B');
  const crawlW = Math.max(24, trackW * (state.localProgress * 0.10));
  fillRoundRect(ctx, trackX, trackY, crawlW, trackH, 8, '#64748B');

  // 10% marker tick
  const tenX = trackX + trackW * 0.10;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tenX, trackY - 6);
  ctx.lineTo(tenX, trackY + trackH + 6);
  ctx.stroke();

  // 6. Master Gemini Spark: charging at 1 H core -> blitzing through maze -> dashing right on Bar 3
  let sparkX = 254;
  let sparkY = 412;
  let sparkMood = 'charging';

  if (localBar < 1.0) {
    sparkX = lerp(254, 480, smoothstep(0.55, 1.0, localBar));
    sparkY = 412 + Math.sin(localT * 12) * 14;
    sparkMood = 'charging';
  } else if (localBar < 2.0) {
    const u = smoothstep(1.0, 1.9, localBar);
    sparkX = lerp(480, 1180, u);
    sparkY = 450 + Math.sin(u * Math.PI * 3) * 90;
    sparkMood = blitzDone ? 'triumphant' : 'charging';
  } else {
    const dash = easeInOutCubic(smoothstep(2.0, 2.95, localBar));
    sparkX = lerp(1180, 1890, dash);
    sparkY = lerp(450, 390, dash);
    sparkMood = 'triumphant';
  }

  if (localBar >= 2.0) {
    ctx.save();
    const beam = ctx.createLinearGradient(1120, 450, sparkX, sparkY);
    beam.addColorStop(0, 'rgba(255, 42, 133, 0)');
    beam.addColorStop(1, 'rgba(0, 240, 255, 0.92)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1120, 450);
    ctx.lineTo(sparkX, sparkY);
    ctx.stroke();
    ctx.restore();
  }

  drawGeminiSpark(ctx, sparkX, sparkY, 38, state.t, {
    mood: sparkMood,
    accent: PALETTE.hydrogen,
    secondary: PALETTE.hydrogenCyan,
    glowIntensity: 1.35,
    pulse,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2);
  if (localBar < 1.5) {
    return '1 号元素“氢”是宇宙最轻的元素，专为需要超高频、毫秒级反应的日常自动操作而生。';
  }
  return '底下重型对手才刚反应过来 10%，几十颗轻盈氢原子早已像闪电般连续办完 100 件事！';
}
