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
  drawGrid,
  drawGlowCircle,
  fitText,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawGlasses } from '../kit/icons.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const S04_RNG = createRng('scene04-astra-live-v2');

const DESK_PROPS = Array.from({ length: 14 }, () => ({
  rx: S04_RNG.range(0.12, 0.88),
  ry: S04_RNG.range(0.16, 0.86),
  w: S04_RNG.range(18, 44),
  h: S04_RNG.range(12, 28),
}));

const TOOL_SWITCHES = [
  { key: '实时通话 ✓', sub: '边看边聊秒打断', onAt: 0.90 },
  { key: '调用工具 ✓', sub: '直接动手查资料', onAt: 1.22 },
  { key: '全员可用 ✓', sub: '不用等立刻能用', onAt: 1.52 },
];

/**
 * Draw twin-channel live duplex oscilloscope waveforms inside the central CRT panel.
 */
function drawDuplexWaveforms(ctx, x, y, w, h, localT, localBar, beatPulse, energyBoost) {
  const midY = y + h * 0.5;
  const ampScale = (0.65 + 0.35 * beatPulse) * (1 + energyBoost * 0.55);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Center zero-line
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(x, midY);
  ctx.lineTo(x + w, midY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Channel A (Input Voice / Barge-in wave) - Electric Cyan
  const samples = 96;
  ctx.strokeStyle = '#00F0FF';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const px = x + u * w;
    const env = Math.sin(u * Math.PI);
    const wave =
      Math.sin(u * 22 - localT * 11.5) * 28 +
      Math.sin(u * 47 + localT * 17.0) * 14 +
      Math.cos(u * 13 - localT * 6.5) * 16;
    const py = midY - 38 + wave * env * ampScale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Channel B (2.0 Flash Live Output wave) - Google Blue / Mint glow
  ctx.strokeStyle = '#2DFF8F';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const px = x + u * w;
    const env = Math.sin(u * Math.PI);
    const wave =
      Math.sin(u * 19 + localT * 13.0) * 32 +
      Math.cos(u * 39 - localT * 19.0) * 15;
    const py = midY + 42 + wave * env * ampScale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Barge-in interrupt pulse marker in Bar 1
  if (localBar < 1.35) {
    const pingX = x + ((localT * 0.45) % 1) * w;
    ctx.strokeStyle = 'rgba(251, 188, 5, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pingX, y + 18);
    ctx.lineTo(pingX, y + h - 18);
    ctx.stroke();
  }

  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const globalT = state.t;
  const accent = sc.accent || PALETTE.googleBlue;

  // Phase 1 Blueprint Paper backdrop
  drawBlueprintPaper(ctx, { seed: 404, bg: PALETTE.parchment });

  // Era header (y = 116..158)
  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '04',
    theme: 'light',
    accent,
  });

  // =========================================================================
  // 1. TOP WIDE DUPLEX OSCILLOSCOPE PANEL (x: 100..1820, y: 178..588)
  // =========================================================================
  const oscX = 100;
  const oscY = 178;
  const oscW = 1720;
  const oscH = 410;

  // Outer studio instrument housing
  fillRoundRect(ctx, oscX + 6, oscY + 6, oscW, oscH, 18, 'rgba(26, 34, 48, 0.16)');
  fillRoundRect(ctx, oscX, oscY, oscW, oscH, 18, '#0E2433');
  strokeRoundRect(ctx, oscX, oscY, oscW, oscH, 18, '#1A2230', 3.5);

  // Subtle oscilloscope coordinate grid
  drawGrid(ctx, {
    x: oscX + 12,
    y: oscY + 12,
    w: oscW - 24,
    h: oscH - 24,
    step: 42,
    majorEvery: 4,
    color: 'rgba(0, 240, 255, 0.055)',
    majorColor: 'rgba(0, 240, 255, 0.12)',
  });

  // Top scope status bar inside CRT (y: 194..234)
  drawFittedText(ctx, '实时视频通话 · 边看边聊，随时可以打断', oscX + 28, oscY + 28, 920, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#7CE8FF',
    align: 'left',
    baseline: 'middle',
  });

  drawHudChip(ctx, oscX + oscW - 24, oscY + 14, '看画面、听声音、秒回应', {
    align: 'right',
    theme: 'dark',
    accent: '#00F0FF',
    bg: 'rgba(8, 22, 34, 0.92)',
  });

  // --- LEFT INSIDE SCOPE: Desk Wireframe + Spatial Memory Glasses Lock-On (x: 124..540) ---
  const deskX = oscX + 24;
  const deskY = oscY + 66;
  const deskW = 420;
  const deskH = 318;
  fillRoundRect(ctx, deskX, deskY, deskW, deskH, 12, 'rgba(8, 22, 34, 0.82)');
  strokeRoundRect(ctx, deskX, deskY, deskW, deskH, 12, 'rgba(0, 240, 255, 0.35)', 1.8);

  // Faint blueprint desk wireframe objects
  ctx.save();
  ctx.strokeStyle = 'rgba(124, 232, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(deskX + 24, deskY + 24, deskW - 48, deskH - 96);
  for (const dp of DESK_PROPS) {
    ctx.strokeRect(
      deskX + 34 + dp.rx * (deskW - 110),
      deskY + 34 + dp.ry * (deskH - 140),
      dp.w,
      dp.h
    );
  }
  ctx.restore();

  // Geometric Glasses at upper-left corner of desk
  const glassesX = deskX + 145;
  const glassesY = deskY + 110;
  const scanProg = clamp(localBar / 0.65, 0, 1);
  drawGlasses(ctx, glassesX, glassesY, 1.15, {
    accent: '#00F0FF',
    stroke: '#DCEEFF',
    lensTint: 'rgba(0, 240, 255, 0.24)',
    scanLine: localT * 0.85,
  });

  // Radar scanning sweep + target lock-on brackets around glasses
  const lockAlpha = smoothstep(0.25, 0.72, localBar);
  if (lockAlpha > 0.01) {
    const boxSize = lerp(128, 86, easeOutCubic(scanProg));
    ctx.save();
    ctx.globalAlpha = lockAlpha;
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 3;
    const bx0 = glassesX - boxSize;
    const by0 = glassesY - boxSize * 0.52;
    const bw = boxSize * 2;
    const bh = boxSize * 1.04;
    const tick = 18;
    // 4 corner targeting brackets
    const brackets = [
      [bx0, by0, 1, 1],
      [bx0 + bw, by0, -1, 1],
      [bx0, by0 + bh, 1, -1],
      [bx0 + bw, by0 + bh, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of brackets) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * tick);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * tick, cy);
      ctx.stroke();
    }

    // Pulsing lock ring
    drawGlowCircle(ctx, glassesX, glassesY, 95, '#00F0FF', 0.16 * state.beatPulse);
    ctx.restore();
  }

  // Label strictly below desk wireframe with >= 18px clearance
  fillRoundRect(ctx, deskX + 20, deskY + deskH - 60, deskW - 40, 44, 8, 'rgba(0, 240, 255, 0.14)');
  strokeRoundRect(ctx, deskX + 20, deskY + deskH - 60, deskW - 40, 44, 8, '#00F0FF', 1.8);
  drawFittedText(ctx, '帮你记住：眼镜在书桌左上角', deskX + deskW * 0.5, deskY + deskH - 38, deskW - 56, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#FFFFFF',
    align: 'center',
    baseline: 'middle',
  });

  // --- CENTER INSIDE SCOPE: Dual Waveforms + Central Gemini Spark (x: 565..1395) ---
  const waveX = oscX + 468;
  const waveY = oscY + 66;
  const waveW = 860;
  const waveH = 318;
  fillRoundRect(ctx, waveX, waveY, waveW, waveH, 12, 'rgba(7, 18, 28, 0.72)');
  strokeRoundRect(ctx, waveX, waveY, waveW, waveH, 12, 'rgba(66, 133, 244, 0.35)', 1.8);

  const energyBoost = localBar >= 2.0 ? easeInOutCubic(clamp((localBar - 2.0) / 0.8, 0, 1)) : 0;
  drawDuplexWaveforms(ctx, waveX + 8, waveY + 20, waveW - 16, waveH - 54, localT, localBar, state.beatPulse, energyBoost);

  // Waveform legend labels
  drawFittedText(ctx, '你说话（随时插话打断）', waveX + 18, waveY + 18, 320, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '700', color: '#00F0FF',
  });
  drawFittedText(ctx, 'AI 边看边答（几乎零卡顿）', waveX + waveW - 18, waveY + waveH - 42, 360, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '700', color: '#2DFF8F', align: 'right',
  });

  // Radar link line from Spark to Glasses
  const dashSparkX = localBar < 2.0
    ? waveX + waveW * 0.5
    : lerp(waveX + waveW * 0.5, oscX + oscW - 55, easeInOutCubic(clamp((localBar - 2.05) / 0.85, 0, 1)));
  const dashSparkY = waveY + waveH * 0.5 - (localBar >= 2.0 ? Math.sin(clamp((localBar - 2.05) / 0.85, 0, 1) * Math.PI) * 24 : 0);

  if (localBar < 2.15) {
    ctx.save();
    ctx.globalAlpha = (1 - smoothstep(1.85, 2.15, localBar)) * lockAlpha * 0.75;
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(dashSparkX - 38, dashSparkY);
    ctx.lineTo(glassesX + 65, glassesY + 10);
    ctx.stroke();
    ctx.restore();
  }

  // --- RIGHT INSIDE SCOPE: Live Duplex Telemetry Readout (x: 1452..1796) ---
  const telX = oscX + 1352;
  const telY = oscY + 66;
  const telW = 344;
  const telH = 318;
  fillRoundRect(ctx, telX, telY, telW, telH, 12, 'rgba(8, 22, 34, 0.82)');
  strokeRoundRect(ctx, telX, telY, telW, telH, 12, 'rgba(45, 255, 143, 0.35)', 1.8);

  drawFittedText(ctx, '实时摄像头视野', telX + 20, telY + 24, telW - 40, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '700', color: '#FFFFFF',
  });
  drawFittedText(ctx, '反应不到 0.3 秒', telX + 20, telY + 72, telW - 40, {
    family: FONTS.sans, fontSize: 26, minSize: 24, maxLines: 1, weight: '800', color: '#2DFF8F',
  });

  // Animated 10-bar audio equalizer inside telemetry panel
  const eqBaseY = telY + 235;
  for (let b = 0; b < 10; b++) {
    const bh = 24 + (0.5 + 0.5 * Math.sin(localT * 8.5 + b * 0.75)) * (72 + energyBoost * 36);
    const bx = telX + 24 + b * 30;
    fillRoundRect(ctx, bx, eqBaseY - bh, 18, bh, 4, b > 6 ? '#00F0FF' : '#2DFF8F');
  }
  drawFittedText(ctx, '音画通道：已接通', telX + 20, telY + 266, telW - 40, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '700', color: '#7CE8FF',
  });

  // Draw Gemini Spark over the oscilloscope (stays on top of waveform & telemetry lines)
  drawGeminiSpark(ctx, dashSparkX, dashSparkY, 44 + energyBoost * 8, globalT, {
    mood: 'triumphant',
    accent: '#00F0FF',
    secondary: '#2DFF8F',
    glowIntensity: 1.2 + energyBoost * 0.4,
    pulse: state.beatPulse,
  });

  // =========================================================================
  // 2. BOTTOM SPLIT: GPT-4o SPINNING ORB (LEFT) vs 2.0 FLASH SWITCHES (RIGHT)
  // =========================================================================
  const botY = 616;
  const botH = 278; // bottom = 894, strictly < 905!

  // --- LEFT CARD: GPT-4o Gray Voice Orb ("Coming in the coming weeks...") ---
  const leftX = 100;
  const leftW = 640;
  fillRoundRect(ctx, leftX, botY, leftW, botH, 16, 'rgba(235, 231, 221, 0.94)');
  ctx.save();
  ctx.setLineDash([8, 6]);
  strokeRoundRect(ctx, leftX, botY, leftW, botH, 16, '#8B9BB4', 2.5);
  ctx.restore();

  // Spinning gray voice orb
  const orbX = leftX + 125;
  const orbY = botY + botH * 0.5;
  const orbR = 54;
  const orbGrad = ctx.createRadialGradient(orbX - 14, orbY - 14, 8, orbX, orbY, orbR);
  orbGrad.addColorStop(0, '#D4DCE6');
  orbGrad.addColorStop(0.65, '#8B9BB4');
  orbGrad.addColorStop(1, '#586475');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
  ctx.fill();

  // Rotating segmented loading ring around GPT-4o orb
  ctx.save();
  ctx.translate(orbX, orbY);
  ctx.rotate(localT * 3.4);
  ctx.strokeStyle = '#4A5568';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, orbR + 15, 0, Math.PI * 1.15);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(74, 85, 104, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, orbR + 15, Math.PI * 1.25, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Right text stack inside GPT-4o card (clean >= 18px spacing)
  drawFittedText(ctx, 'GPT-4o 语音', leftX + 225, botY + 38, 390, {
    family: FONTS.sans, fontSize: 30, minSize: 24, maxLines: 1, weight: '800', color: '#2D3748',
  });
  fillRoundRect(ctx, leftX + 225, botY + 96, 390, 56, 10, '#2D3748');
  drawFittedText(ctx, '还在“敬请期待”转圈中...', leftX + 420, botY + 124, 366, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#CBD5E0',
    align: 'center',
    baseline: 'middle',
  });
  drawFittedText(ctx, '“未来几周上线” · 还在转圈等待', leftX + 225, botY + 190, 390, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '700', color: '#4A5568',
  });

  // --- RIGHT PANEL: Gemini 2.0 Flash Green Active Tool Switches ---
  const rightX = 776;
  const rightW = 1044;
  fillRoundRect(ctx, rightX + 6, botY + 6, rightW, botH, 16, 'rgba(26, 34, 48, 0.16)');
  fillRoundRect(ctx, rightX, botY, rightW, botH, 16, '#0E2433');
  strokeRoundRect(ctx, rightX, botY, rightW, botH, 16, '#34A853', 3);

  drawFittedText(ctx, 'Gemini 2.0 Flash · 三大本领全开', rightX + 28, botY + 32, 620, {
    family: FONTS.sans, fontSize: 28, minSize: 24, maxLines: 1, weight: '800', color: '#FFFFFF',
  });
  drawHudChip(ctx, rightX + rightW - 24, botY + 16, '不用排队 · 全员直接用', {
    align: 'right', theme: 'dark', accent: '#2DFF8F', bg: 'rgba(20, 48, 36, 0.92)',
  });

  // 3 Green Active Toggle Switches (y: 702..866)
  const swGap = 24;
  const swW = (rightW - 56 - swGap * 2) / 3;
  const swH = 160;
  const swY = botY + 90;

  for (let i = 0; i < TOOL_SWITCHES.length; i++) {
    const sw = TOOL_SWITCHES[i];
    const sx = rightX + 28 + i * (swW + swGap);
    const onP = easeOutBack(clamp((localBar - sw.onAt) / 0.25, 0, 1));
    const isOn = localBar >= sw.onAt;

    fillRoundRect(ctx, sx, swY, swW, swH, 14, isOn ? 'rgba(24, 62, 44, 0.94)' : 'rgba(14, 24, 36, 0.85)');
    strokeRoundRect(ctx, sx, swY, swW, swH, 14, isOn ? '#2DFF8F' : 'rgba(139, 155, 180, 0.35)', isOn ? 2.5 : 1.5);

    // Switch label (>= 24px)
    drawFittedText(ctx, sw.key, sx + 22, swY + 22, swW - 44, {
      family: FONTS.sans, fontSize: 28, minSize: 24, maxLines: 1, weight: '800',
      color: isOn ? '#FFFFFF' : '#8B9BB4',
    });
    drawFittedText(ctx, sw.sub, sx + 22, swY + 62, swW - 44, {
      family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '600',
      color: isOn ? '#9AF6C4' : '#64748B',
    });

    // Physical toggle pill track at bottom of each switch card
    const trackX = sx + 22;
    const trackY = swY + 106;
    const trackW = 86;
    const trackH = 34;
    fillRoundRect(ctx, trackX, trackY, trackW, trackH, 17, isOn ? '#2DFF8F' : '#2D3748');
    const knobX = lerp(trackX + 17, trackX + trackW - 17, clamp(onP, 0, 1));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(knobX, trackY + trackH * 0.5, 12, 0, Math.PI * 2);
    ctx.fill();

    // ON / WAIT badge right next to toggle
    drawFittedText(ctx, isOn ? '已开启' : '准备中', trackX + trackW + 18, trackY + trackH * 0.5, 96, {
      family: FONTS.sans,
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: isOn ? '#2DFF8F' : '#64748B',
      align: 'left',
      baseline: 'middle',
    });
  }
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2.0);
  if (localBar < 1.5) {
    return '2.0 Flash 让 AI 能像真人一样边看摄像头边聊天，还能随时打断、记住你眼镜放哪了。';
  }
  return '对手的实时语音还在“未来几周敬请期待”里转圈，它已经率先全员上线开始干活。';
}
