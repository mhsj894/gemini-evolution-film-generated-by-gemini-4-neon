/**
 * Scene 15 — 2026.11 · Gemini 4 Neon · 10 Ne (High-Brightness Frontend Coding & Creative Surge)
 * Duration: 6.0s (89.0s - 95.0s, 3 bars @ 120 BPM)
 * Phase 3 Cyber Rainy Night Code Editor x Red-Orange Neon Tube (#FF4D1A / #FF8C24 / #FFD166).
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
import { drawAtomDiagram, drawPelicanBike } from '../kit/icons.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const CYBER_RAIN = (() => {
  const rng = createRng('scene15-cyber-rain');
  return Array.from({ length: 76 }, (_, i) => ({
    x: rng.range(0, W),
    y: rng.range(0, H),
    len: rng.range(24, 68),
    speed: rng.range(480, 920),
    alpha: rng.range(0.08, 0.24),
    color: i % 3 === 0 ? '#00F0FF' : (i % 2 === 0 ? '#FF4D1A' : '#FF8C24'),
  }));
})();

const SPLINE_POINTS = (() => {
  const rng = createRng('scene15-ui-spline');
  return Array.from({ length: 9 }, (_, i) => ({
    u: i / 8,
    v: 0.25 + rng.range(0.08, 0.62) * (0.6 + i * 0.06),
  }));
})();

function drawCyberRainBackground(ctx, localT) {
  ctx.fillStyle = '#07050A';
  ctx.fillRect(0, 0, W, H);

  drawGlowCircle(ctx, W * 0.5, H * 0.5, 680, PALETTE.neon, 0.16);
  drawGlowCircle(ctx, W * 0.72, H * 0.38, 420, PALETTE.neonAmber, 0.1);

  drawGrid(ctx, {
    step: 56,
    majorEvery: 4,
    color: 'rgba(255, 77, 26, 0.045)',
    majorColor: 'rgba(255, 140, 36, 0.09)',
  });

  // Deterministic diagonal cyber rain streaks
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.6;
  for (const r of CYBER_RAIN) {
    const ry = ((r.y + localT * r.speed) % (H + 120)) - 60;
    const rx = (r.x - localT * r.speed * 0.18 + W * 4) % W;
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = r.alpha;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - r.len * 0.18, ry + r.len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNeonPelicanStage(ctx, localT, localBar, pulse, alpha) {
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Dark code-editor canvas frame
  fillRoundRect(ctx, 148, 192, 1624, 694, 18, 'rgba(11, 8, 16, 0.88)');
  strokeRoundRect(ctx, 148, 192, 1624, 694, 18, 'rgba(255, 77, 26, 0.48)', 2.8);

  // Subtle code-editor line-number gutter on left
  ctx.fillStyle = 'rgba(255, 140, 36, 0.06)';
  ctx.fillRect(148, 192, 92, 694);
  ctx.font = `600 18px ${FONTS.mono}`;
  ctx.fillStyle = 'rgba(255, 140, 36, 0.35)';
  ctx.textAlign = 'right';
  for (let ln = 1; ln <= 16; ln++) {
    ctx.fillText(String(ln).padStart(2, '0'), 224, 232 + ln * 38);
  }

  // Faint 10 Ne atom watermark in top-left of editor
  ctx.save();
  ctx.globalAlpha = alpha * 0.24;
  drawAtomDiagram(ctx, 360, 320, 74, 'Ne', localT * 1.4, {
    accent: PALETTE.neon,
    secondary: '#FFD166',
    nucleusGlow: 0.6,
  });
  ctx.restore();

  // Top-center Pelican Test neon badge
  drawHudChip(ctx, W * 0.5, 214, '10 号元素 霓虹（Neon）· 经典“骑车鹈鹕”画图考题', {
    align: 'center',
    theme: 'dark',
    accent: PALETTE.neon,
    bg: '#130912',
    maxWidth: 780,
  });

  // Progressive neon tube bending of the Pelican riding a Bicycle
  const bendProgress = clamp(localBar / 1.15, 0.12, 1);
  drawGlowCircle(ctx, W * 0.5, 540, 320, PALETTE.neon, 0.22 * bendProgress);

  drawPelicanBike(ctx, W * 0.5, 558, 2.75, bendProgress, {
    accent: PALETTE.neon,
    secondary: '#FFD166',
    wheelSpin: localT * 2.4,
    strokeWidth: 4.5,
  });

  // Light-pen Spark orbiting / bending the neon path
  const penAng = localBar * 4.4;
  const penX = W * 0.5 + Math.cos(penAng) * 235 * (1 - clamp((localBar - 1.0) * 1.6, 0, 0.7));
  const penY = 540 + Math.sin(penAng) * 155;
  drawGeminiSpark(ctx, penX, penY, 34, localT, {
    mood: 'charging',
    accent: PALETTE.neon,
    secondary: '#FFD166',
    glowIntensity: 1.4,
    pulse,
  });

  drawHudChip(ctx, W * 0.5, 818, '像霓虹灯管一样，一笔弯折出创意图形', {
    align: 'center',
    theme: 'dark',
    accent: PALETTE.neonAmber,
    bg: '#130912',
    maxWidth: 760,
  });

  ctx.restore();
}

function drawModernWebUiStage(ctx, localT, localBar, pulse, alpha) {
  if (alpha <= 0.01) return;

  const unfold = easeOutBack(clamp((localBar - 1.44) / 0.34, 0, 1));
  const uiScale = lerp(0.86, 1.0, clamp(unfold, 0.85, 1.04));

  ctx.save();
  ctx.globalAlpha = alpha;

  // Top prominent neon badge cleanly above UI window
  drawHudChip(ctx, W * 0.5, 184, '瞬间变身精致交互网页 · 高颜值审美口碑回归', {
    align: 'center',
    theme: 'dark',
    accent: PALETTE.neon,
    bg: '#140914',
    maxWidth: 780,
  });

  // Sleek Dark Interactive Web UI Window (x: 152..1768, y: 248..884)
  const ux = 152;
  const uy = 248;
  const uw = 1616;
  const uh = 636;
  const ucx = ux + uw * 0.5;
  const ucy = uy + uh * 0.5;

  ctx.translate(ucx, ucy);
  ctx.scale(uiScale, uiScale);
  ctx.translate(-ucx, -ucy);

  // Outer glassmorphism frame
  fillRoundRect(ctx, ux, uy, uw, uh, 20, 'rgba(13, 10, 20, 0.94)');
  strokeRoundRect(ctx, ux, uy, uw, uh, 20, PALETTE.neon, 3);

  // Top browser/app navigation bar
  fillRoundRect(ctx, ux, uy, uw, 68, 20, 'rgba(28, 18, 36, 0.96)');
  for (let d = 0; d < 3; d++) {
    ctx.fillStyle = [PALETTE.neon, PALETTE.neonAmber, '#00F0FF'][d];
    ctx.beginPath();
    ctx.arc(ux + 34 + d * 24, uy + 34, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFittedText(ctx, '霓虹设计工坊 · Gemini 4 网页创作台', ux + 114, uy + 34, 660, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
    color: '#FFE6D4',
    baseline: 'middle',
  });

  // Glowing CTA button in top-right nav
  fillRoundRect(ctx, ux + uw - 246, uy + 13, 222, 42, 10, PALETTE.neon);
  drawFittedText(ctx, '实时预览', ux + uw - 135, uy + 34, 196, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
    color: '#FFFFFF',
    align: 'center',
    baseline: 'middle',
  });

  // Left Sidebar: Component Tree (x: ux+22..ux+292)
  const sbX = ux + 22;
  const sbY = uy + 88;
  const sbW = 276;
  const sbH = uh - 110;
  fillRoundRect(ctx, sbX, sbY, sbW, sbH, 14, 'rgba(22, 15, 30, 0.9)');
  strokeRoundRect(ctx, sbX, sbY, sbW, sbH, 14, 'rgba(255, 140, 36, 0.25)', 1.5);

  const navItems = ['01 页面排版', '02 通透质感', '03 霓虹图表', '04 丝滑动画', '05 配色方案'];
  for (let i = 0; i < navItems.length; i++) {
    const ny = sbY + 22 + i * 74;
    const active = i === 2;
    fillRoundRect(
      ctx,
      sbX + 16,
      ny,
      sbW - 32,
      58,
      10,
      active ? 'rgba(255, 77, 26, 0.24)' : 'rgba(255, 255, 255, 0.03)',
    );
    if (active) {
      strokeRoundRect(ctx, sbX + 16, ny, sbW - 32, 58, 10, PALETTE.neon, 2);
    }
    drawFittedText(ctx, navItems[i], sbX + 34, ny + 29, sbW - 64, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: active ? '800' : '600',
      color: active ? '#FFD166' : '#CBD5E1',
      baseline: 'middle',
    });
  }

  // Center Stage: 3 KPI Cards + Interactive Spectral Spline Chart (x: sbX+sbW+22 .. width 890)
  const mainX = sbX + sbW + 22;
  const mainW = 890;

  const kpis = [
    { label: '画面流畅度', val: '60 帧/秒', color: '#00F0FF' },
    { label: '颜值评分', val: '99 / 100', color: '#FFD166' },
    { label: '打开速度', val: '12 毫秒', color: PALETTE.neon },
  ];
  const kw = (mainW - 36) / 3;
  for (let i = 0; i < 3; i++) {
    const kx = mainX + i * (kw + 18);
    fillRoundRect(ctx, kx, sbY, kw, 118, 14, 'rgba(25, 17, 36, 0.92)');
    strokeRoundRect(ctx, kx, sbY, kw, 118, 14, kpis[i].color, 2);
    drawFittedText(ctx, kpis[i].label, kx + 22, sbY + 18, kw - 44, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '600',
      color: '#B8C4D8',
    });
    drawFittedText(ctx, kpis[i].val, kx + 22, sbY + 60, kw - 44, {
      fontSize: 32,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      family: FONTS.mono,
      color: kpis[i].color,
    });
  }

  // Interactive Neon Chart Card
  const chY = sbY + 138;
  const chH = sbH - 138;
  fillRoundRect(ctx, mainX, chY, mainW, chH, 14, 'rgba(20, 14, 30, 0.92)');
  strokeRoundRect(ctx, mainX, chY, mainW, chH, 14, 'rgba(255, 140, 36, 0.32)', 2);
  drawFittedText(ctx, '网页交互表现 · 实时动态曲线', mainX + 26, chY + 20, 560, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#FFE6D4',
  });

  // Glowing smooth spline area chart
  const plotX = mainX + 36;
  const plotY = chY + 76;
  const plotW = mainW - 72;
  const plotH = chH - 110;

  const pts = SPLINE_POINTS.map((p, idx) => ({
    x: plotX + p.u * plotW,
    y: plotY + plotH * (1 - clamp(p.v + Math.sin(localT * 2.5 + idx) * 0.05, 0.1, 0.92)),
  }));

  ctx.save();
  const areaGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
  areaGrad.addColorStop(0, 'rgba(255, 77, 26, 0.45)');
  areaGrad.addColorStop(1, 'rgba(255, 77, 26, 0.0)');
  ctx.fillStyle = areaGrad;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, plotY + plotH);
  pts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(pts[pts.length - 1].x, plotY + plotH);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = PALETTE.neon;
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  for (const pt of pts) {
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Right Inspector Panel (x: mainX + mainW + 22)
  const insX = mainX + mainW + 22;
  const insW = ux + uw - 22 - insX;
  fillRoundRect(ctx, insX, sbY, insW, sbH, 14, 'rgba(22, 15, 30, 0.9)');
  strokeRoundRect(ctx, insX, sbY, insW, sbH, 14, 'rgba(255, 140, 36, 0.28)', 1.5);

  drawFittedText(ctx, '霓虹配色卡', insX + 22, sbY + 20, insW - 44, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
    color: '#FFD166',
  });

  const swatches = ['#FF4D1A', '#FF8C24', '#FFD166', '#00F0FF'];
  const swW = (insW - 44 - 24) / 4;
  for (let i = 0; i < 4; i++) {
    fillRoundRect(ctx, insX + 22 + i * (swW + 8), sbY + 68, swW, 42, 8, swatches[i]);
  }

  // Interactive toggle switches
  const toggles = ['动态光效', '通透质感', '丝滑响应'];
  for (let i = 0; i < toggles.length; i++) {
    const ty = sbY + 138 + i * 64;
    drawFittedText(ctx, toggles[i], insX + 22, ty + 20, insW - 116, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '600',
      color: '#E2E8F0',
      baseline: 'middle',
    });
    fillRoundRect(ctx, insX + insW - 84, ty + 4, 62, 32, 16, PALETTE.neon);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(insX + insW - 38, ty + 20, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mini Pelican Bike Easter Egg Seal tucked inside bottom of Inspector
  fillRoundRect(ctx, insX + 20, sbY + sbH - 182, insW - 40, 160, 12, 'rgba(255, 77, 26, 0.1)');
  strokeRoundRect(ctx, insX + 20, sbY + sbH - 182, insW - 40, 160, 12, 'rgba(255, 209, 102, 0.38)', 1.5);
  drawPelicanBike(ctx, insX + insW * 0.5, sbY + sbH - 118, 0.78, 1, {
    accent: PALETTE.neon,
    secondary: '#FFD166',
    wheelSpin: localT * 3,
    strokeWidth: 3.2,
  });
  drawFittedText(ctx, '画图考题满分', insX + insW * 0.5, sbY + sbH - 54, insW - 56, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
    color: '#FFD166',
    align: 'center',
  });

  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const pulse = state.beatPulse;
  const accent = sc.accent || PALETTE.neon;

  drawCyberRainBackground(ctx, localT);
  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '15',
    theme: 'dark',
    accent,
  });

  // Transition at strong beat localBar = 1.45: Neon Pelican unfolds into Web UI Showcase
  const unfoldT = smoothstep(1.42, 1.58, localBar);

  if (unfoldT < 0.99) {
    drawNeonPelicanStage(ctx, localT, localBar, pulse, 1 - unfoldT);
  }
  if (unfoldT > 0.01) {
    drawModernWebUiStage(ctx, localT, localBar, pulse, unfoldT);
  }

  // Explosive neon flash burst right at localBar = 1.45
  if (localBar >= 1.42 && localBar <= 1.72) {
    const bp = (localBar - 1.42) / 0.3;
    drawGlowCircle(ctx, W * 0.5, 540, 420 * bp + 80, '#FFD166', (1 - bp) * 0.65);
  }

  // Spark dashing out right along neon ribbon in Bar 3
  if (localBar >= 1.85) {
    const dash = easeInOutCubic(smoothstep(2.0, 2.95, localBar));
    const sx = lerp(1280, 1890, dash);
    const sy = lerp(520, 450, dash);

    ctx.save();
    const beam = ctx.createLinearGradient(960, 540, sx, sy);
    beam.addColorStop(0, 'rgba(255, 77, 26, 0)');
    beam.addColorStop(1, 'rgba(255, 209, 102, 0.95)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(960, 540);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.restore();

    drawGeminiSpark(ctx, sx, sy, 42, state.t, {
      mood: 'triumphant',
      accent: PALETTE.neon,
      secondary: '#FFD166',
      glowIntensity: 1.4,
      pulse,
    });
  }
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2);
  if (localBar < 1.45) {
    return '10 号元素“霓虹”主打创意与高颜值设计——先随手一笔画出检验 AI 审美的“骑车鹈鹕”。';
  }
  return '眨眼之间线条展开成一整套精致网页，把之前流失的设计与编程好口碑一把赢回来！';
}
