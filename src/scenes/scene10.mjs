/**
 * Scene 10 — 2026.05–09 · Gemini 3.5 / 3.8 & Winter Slump
 * Duration: 6.0s (59.0s - 65.0s, 3 bars @ 120 BPM)
 * Dramatic flip: Bar 1 warm amber VHS Agentic Video scanner -> Bars 2-3 cold slate winter spotlights.
 */

import {
  clamp,
  lerp,
  smoothstep,
  easeOutCubic,
  easeOutBack,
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
import { drawEraHeader, drawHudChip, drawRivalCard } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const VHS_WAVE = (() => {
  const rng = createRng('scene10-vhs-wave');
  return Array.from({ length: 56 }, (_, i) => ({
    h: rng.range(0.2, 0.95),
    hot: i >= 38 && i <= 42,
  }));
})();

const DEV_CURSORS = (() => {
  const rng = createRng('scene10-dev-cursors');
  return Array.from({ length: 24 }, (_, i) => ({
    side: i % 2 === 0 ? -1 : 1,
    y: rng.range(260, 810),
    offset: rng.range(0, 1),
    speed: rng.range(0.55, 1.05),
    glyph: i % 3 === 0 ? '>_' : '_',
  }));
})();

function drawVhsAct(ctx, localT, localBar, pulse, alpha) {
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Warm VHS Amber CRT backdrop
  ctx.fillStyle = '#1B120B';
  ctx.fillRect(0, 0, W, H);
  drawGlowCircle(ctx, W * 0.5, 480, 620, '#FF9234', 0.18);
  drawGrid(ctx, {
    step: 56,
    majorEvery: 4,
    color: 'rgba(255, 146, 52, 0.05)',
    majorColor: 'rgba(255, 146, 52, 0.11)',
  });

  // Subtle CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  for (let sy = 0; sy < H; sy += 5) {
    ctx.fillRect(0, sy, W, 2);
  }

  // Main VHS Monitor Container (x: 112..1808, y: 186..886)
  const mx = 112;
  const my = 186;
  const mw = 1696;
  const mh = 700;
  fillRoundRect(ctx, mx, my, mw, mh, 18, '#140D08');
  strokeRoundRect(ctx, mx, my, mw, mh, 18, '#FF9234', 3);

  // Top VHS Telemetry Strip
  drawHudChip(ctx, mx + 24, my + 20, '录制 ● 2 小时超长视频', {
    theme: 'dark',
    accent: '#EA4335',
    bg: '#24160C',
    maxWidth: 460,
  });
  drawHudChip(ctx, mx + mw - 24, my + 20, '3.5 / 3.8 · 自动快进 2 小时视频，一秒定位关键帧 01:42:18', {
    align: 'right',
    theme: 'dark',
    accent: '#FF9234',
    bg: '#24160C',
    maxWidth: 820,
  });

  // 5 Video Storyboard Frames inside Monitor (y = 278..540)
  const frameCount = 5;
  const gap = 22;
  const padX = 36;
  const fw = (mw - padX * 2 - gap * (frameCount - 1)) / frameCount;
  const fh = 256;
  const fy = my + 92;

  const scanU = easeOutCubic(clamp(localBar / 0.72, 0, 1));
  const targetIdx = 3; // Frame 3 holds 01:42:18
  const locked = localBar >= 0.45;

  for (let i = 0; i < frameCount; i++) {
    const fx = mx + padX + i * (fw + gap);
    const isHit = i === targetIdx && locked;
    fillRoundRect(ctx, fx, fy, fw, fh, 12, isHit ? '#2C1B0C' : '#1E140D');
    strokeRoundRect(
      ctx,
      fx,
      fy,
      fw,
      fh,
      12,
      isHit ? '#FFE047' : 'rgba(255, 146, 52, 0.35)',
      isHit ? 4 : 2,
    );

    // Stylized geometric scene inside each frame
    const cx = fx + fw * 0.5;
    const cy = fy + fh * 0.44;
    if (i === targetIdx) {
      // Target keyframe: stylized car / horizon + radar reticle
      ctx.strokeStyle = isHit ? '#FFE047' : '#FF9234';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.stroke();
      fillRoundRect(ctx, cx - 34, cy - 10, 68, 26, 8, isHit ? '#FFE047' : '#FF9234');
      ctx.fillStyle = '#140D08';
      ctx.beginPath();
      ctx.arc(cx - 18, cy + 16, 8, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy + 16, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 146, 52, 0.24)';
      ctx.beginPath();
      ctx.arc(cx - 24 + i * 10, cy - 12, 24, 0, Math.PI * 2);
      ctx.fill();
      fillRoundRect(ctx, fx + 28, cy + 26, fw - 56, 16, 6, 'rgba(255, 146, 52, 0.22)');
    }

    const tc = ['00:18:04', '00:49:31', '01:15:10', '01:42:18', '01:58:40'][i];
    drawFittedText(ctx, tc, cx, fy + fh - 38, fw - 24, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: isHit ? '800' : '600',
      family: FONTS.mono,
      color: isHit ? '#FFE047' : '#D99E6A',
      align: 'center',
    });
  }

  // 2-Hour Video Timeline Scrubber (y = 590..776)
  const tlX = mx + 36;
  const tlW = mw - 72;
  const tlY = my + 392;
  const tlH = 176;
  fillRoundRect(ctx, tlX, tlY, tlW, tlH, 12, '#0E0905');
  strokeRoundRect(ctx, tlX, tlY, tlW, tlH, 12, 'rgba(255, 146, 52, 0.35)', 2);

  // Waveform bars
  const barW = (tlW - 60) / VHS_WAVE.length;
  for (let i = 0; i < VHS_WAVE.length; i++) {
    const wv = VHS_WAVE[i];
    const bh = wv.h * 92;
    const bx = tlX + 30 + i * barW;
    const by = tlY + 96 - bh * 0.5;
    fillRoundRect(
      ctx,
      bx,
      by,
      Math.max(6, barW - 6),
      bh,
      3,
      wv.hot && locked ? '#FFE047' : 'rgba(255, 146, 52, 0.45)',
    );
  }

  // Spark gliding along timeline as magnetic scan head to target x
  const targetX = mx + padX + targetIdx * (fw + gap) + fw * 0.5;
  const headX = lerp(tlX + 60, targetX, scanU);
  const headY = tlY + 96;

  // Vertical amber laser lock beam up into target keyframe
  ctx.save();
  ctx.strokeStyle = locked ? '#FFE047' : '#FF9234';
  ctx.lineWidth = locked ? 4 : 2.5;
  ctx.beginPath();
  ctx.moveTo(headX, fy + fh);
  ctx.lineTo(headX, headY);
  ctx.stroke();
  ctx.restore();

  drawGeminiSpark(ctx, headX, headY, 38, localT, {
    mood: locked ? 'triumphant' : 'charging',
    accent: '#FF9234',
    secondary: '#FFE047',
    glowIntensity: 1.2,
    pulse,
  });

  // Bottom readout badge inside VHS monitor
  drawHudChip(ctx, mx + mw * 0.5, my + mh - 74, locked ? '已精准定位关键画面 · 01:42:18' : '正在自动快进 2 小时视频...', {
    align: 'center',
    theme: 'dark',
    accent: locked ? '#FFE047' : '#FF9234',
    bg: '#24160C',
    maxWidth: 680,
  });

  ctx.restore();
}

function drawWinterSlumpAct(ctx, localT, localBar, pulse, alpha) {
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Cold obsidian slate winter backdrop
  ctx.fillStyle = PALETTE.slumpBg;
  ctx.fillRect(0, 0, W, H);
  drawGrid(ctx, {
    step: 60,
    majorEvery: 4,
    color: 'rgba(139, 155, 180, 0.035)',
    majorColor: 'rgba(139, 155, 180, 0.075)',
  });

  const slumpProgress = smoothstep(1.0, 2.2, localBar);

  // Two harsh cool-white diagonal spotlight beams hitting left & right rival monoliths
  const spots = [
    { srcX: 160, srcY: 0, tx: 330, ty: 860, spread: 270 },
    { srcX: 1760, srcY: 0, tx: 1590, ty: 860, spread: 270 },
  ];
  for (const sp of spots) {
    const beamGrad = ctx.createLinearGradient(sp.srcX, sp.srcY, sp.tx, sp.ty);
    beamGrad.addColorStop(0, 'rgba(220, 230, 245, 0.34)');
    beamGrad.addColorStop(0.65, 'rgba(220, 230, 245, 0.14)');
    beamGrad.addColorStop(1, 'rgba(220, 230, 245, 0.0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(sp.srcX - 40, sp.srcY);
    ctx.lineTo(sp.srcX + 40, sp.srcY);
    ctx.lineTo(sp.tx + sp.spread, sp.ty);
    ctx.lineTo(sp.tx - sp.spread, sp.ty);
    ctx.closePath();
    ctx.fill();
  }

  // Towering flanking Rival Monoliths (rise sharply on Bar 2)
  const rise = easeOutCubic(clamp((localBar - 1.0) / 0.5, 0, 1));
  const monoY = lerp(340, 204, rise);
  const monoH = 668 - (monoY - 204);

  drawRivalCard(ctx, 110, monoY, 440, monoH, {
    name: 'GPT-6.1sol',
    sublabel: '超强推理 · 抢走全场焦点',
    metric: '全场焦点 #1',
    accent: '#DCE6F5',
    theme: 'dark',
    monolith: true,
  });

  drawRivalCard(ctx, 1370, monoY, 440, monoH, {
    name: 'Claude Opus 5.5',
    sublabel: '编程口碑爆棚 · 开发者追捧',
    metric: '全场焦点 #2',
    accent: '#C4D4EB',
    theme: 'dark',
    monolith: true,
  });

  // Glowing developer terminal cursors flocking away from center toward both monoliths
  for (const c of DEV_CURSORS) {
    const flow = ((localBar - 1.0) * c.speed + c.offset) % 1;
    const cx = c.side < 0
      ? lerp(920, 565, flow)
      : lerp(1000, 1355, flow);
    const fade = Math.sin(flow * Math.PI);
    ctx.save();
    ctx.globalAlpha = alpha * fade * 0.85;
    ctx.fillStyle = '#DCE6F5';
    ctx.font = `700 22px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.glyph, cx, c.y);
    ctx.restore();
  }

  // Central Dark Winter Zone: Stalled "Gemini 3.8 -> 3.89..." Bar + Dimmed Shrinking Spark
  const centerX = W * 0.5;
  fillRoundRect(ctx, 636, 286, 648, 260, 18, 'rgba(9, 12, 18, 0.9)');
  strokeRoundRect(ctx, 636, 286, 648, 260, 18, 'rgba(139, 155, 180, 0.25)', 2);

  drawHudChip(ctx, centerX, 306, '2026.05–09 · 更新节奏放缓', {
    align: 'center',
    theme: 'dark',
    accent: '#8B9BB4',
    bg: '#101520',
  });

  drawFittedText(ctx, 'Gemini 3.8  →  3.89...', centerX, 386, 580, {
    fontSize: 36,
    minSize: 28,
    maxLines: 1,
    weight: '800',
    family: FONTS.mono,
    color: '#8B9BB4',
    align: 'center',
  });

  // Stalled progress track jittering slightly near end
  const jitter = Math.sin(localT * 18) * 3;
  fillRoundRect(ctx, 688, 456, 544, 34, 10, '#181E2B');
  fillRoundRect(ctx, 688, 456, 488 + jitter, 34, 10, '#5A677D');
  drawFittedText(ctx, '进度卡顿 · 讨论度跌入低谷', centerX, 504, 520, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    family: FONTS.sans,
    color: '#6C7A92',
    align: 'center',
  });

  // Dark recess around dimmed Spark at bottom center
  drawGlowCircle(ctx, centerX, 712, 130, '#4E5D78', 0.14 + 0.05 * Math.sin(localT * 2.2));
  const sparkRadius = lerp(42, 28, slumpProgress);
  drawGeminiSpark(ctx, centerX, 712, sparkRadius, localT * 0.45, {
    mood: 'dimmed',
    accent: '#8B9BB4',
    secondary: '#526078',
    glowIntensity: 0.45,
    pulse: pulse * 0.35,
  });

  drawFittedText(ctx, '退入阴影，悄悄积蓄力量', centerX, 796, 560, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '600',
    color: 'rgba(139, 155, 180, 0.72)',
    align: 'center',
  });

  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const pulse = state.beatPulse;

  // Sharp cold-cut blend over 0.18 bars at localBar = 1.0
  const flip = smoothstep(0.96, 1.14, localBar);

  if (flip < 0.99) {
    drawVhsAct(ctx, localT, localBar, pulse, 1 - flip);
  }
  if (flip > 0.01) {
    drawWinterSlumpAct(ctx, localT, localBar, pulse, flip);
  }

  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '10',
    theme: 'dark',
    accent: flip < 0.5 ? '#FF9234' : '#8B9BB4',
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2);
  if (localBar < 1.0) {
    return '3.5 和 3.8 能自己快进几小时视频精准找画面，一度十分亮眼。';
  }
  return '可随后更新变慢陷入沉寂，风头全被 GPT-6.1sol 和 Claude Opus 5.5 抢走，四芒星退入阴影。';
}
