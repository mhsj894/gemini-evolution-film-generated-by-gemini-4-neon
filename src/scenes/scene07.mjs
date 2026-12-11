import {
  clamp,
  lerp,
  invLerp,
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
  fillRoundRect,
  strokeRoundRect,
  drawGrid,
  drawVignette,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

function buildAudioBars() {
  const rng = createRng('scene07-audio-bars');
  const bars = [];
  for (let i = 0; i < 48; i++) {
    bars.push({
      base: rng.range(0.28, 0.82),
      freq: rng.range(3.5, 9.5),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  return bars;
}

const AUDIO_BARS = buildAudioBars();

function drawMuteBadge(ctx, cx, cy, pulse) {
  const s = 1 + pulse * 0.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  drawGlowCircle(ctx, 0, 0, 52, '#EF4444', 0.28 + pulse * 0.18);

  // Geometric Speaker + Diagonal Slash
  fillRoundRect(ctx, -48, -28, 96, 56, 12, 'rgba(30, 10, 14, 0.92)');
  strokeRoundRect(ctx, -48, -28, 96, 56, 12, '#EF4444', 2.6);

  // Speaker cone
  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.moveTo(-28, -9);
  ctx.lineTo(-16, -9);
  ctx.lineTo(-4, -19);
  ctx.lineTo(-4, 19);
  ctx.lineTo(-16, 9);
  ctx.lineTo(-28, 9);
  ctx.closePath();
  ctx.fill();

  // X mute cross
  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -10);
  ctx.lineTo(26, 10);
  ctx.moveTo(26, -10);
  ctx.lineTo(8, 10);
  ctx.stroke();

  ctx.restore();
}

function drawSilentMonitor(ctx, x, y, w, h, title, variant, localT, pulse) {
  fillRoundRect(ctx, x, y, w, h, 16, 'rgba(13, 18, 28, 0.95)');
  strokeRoundRect(ctx, x, y, w, h, 16, 'rgba(239, 68, 68, 0.55)', 2.2);

  // Header bar
  drawFittedText(ctx, title, x + 20, y + 26, w - 200, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#CBD5E1',
    align: 'left',
    baseline: 'middle',
  });

  // Red 没有声音 tag on top-right
  fillRoundRect(ctx, x + w - 172, y + 10, 156, 34, 8, 'rgba(239, 68, 68, 0.22)');
  strokeRoundRect(ctx, x + w - 172, y + 10, 156, 34, 8, '#EF4444', 1.8);
  drawFittedText(ctx, '🔇 没有声音', x + w - 94, y + 27, 144, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#FCA5A5',
    align: 'center',
    baseline: 'middle',
  });

  // Viewport inside silent monitor
  const vx = x + 18;
  const vy = y + 54;
  const vw = w - 36;
  const vh = h - 108;

  fillRoundRect(ctx, vx, vy, vw, vh, 10, '#090D14');
  strokeRoundRect(ctx, vx, vy, vw, vh, 10, 'rgba(148, 163, 184, 0.22)', 1.5);

  const cx = vx + vw * 0.34;
  const cy = vy + vh * 0.54;

  // Minimalist geometric silhouette inside silent monitor
  ctx.save();
  ctx.fillStyle = '#2B3648';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;

  if (variant === 0) {
    // Shoulders
    ctx.beginPath();
    ctx.arc(cx, cy + 56, 52, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.arc(cx, cy - 16, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Animated talking mouth opening silently
    const mouthOpen = 3 + 7 * (0.5 + 0.5 * Math.sin(localT * 7.5));
    ctx.fillStyle = '#090D14';
    ctx.beginPath();
    ctx.ellipse(cx + 12, cy - 6, 9, mouthOpen, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Walking / gesturing figure silhouette in Monitor B
    const step = Math.sin(localT * 4.5) * 14;
    ctx.beginPath();
    ctx.arc(cx, cy - 34, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Torso
    fillRoundRect(ctx, cx - 22, cy - 6, 44, 54, 10, '#2B3648');
    strokeRoundRect(ctx, cx - 22, cy - 6, 44, 54, 10, '#64748B', 2);

    // Stride legs
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 48);
    ctx.lineTo(cx - 14 + step, cy + 86);
    ctx.moveTo(cx + 8, cy + 48);
    ctx.lineTo(cx + 14 - step, cy + 86);
    ctx.stroke();
  }
  ctx.restore();

  // Mute badge on right half of viewport
  drawMuteBadge(ctx, vx + vw * 0.72, vy + vh * 0.5, pulse);

  // Flat dead audio line at bottom
  const lineY = y + h - 28;
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 22, lineY);
  ctx.lineTo(x + w - 148, lineY);
  ctx.stroke();

  drawFittedText(ctx, '完全无声', x + w - 22, lineY, 118, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#F87171',
    align: 'right',
    baseline: 'middle',
  });
}

function drawFractalTreeBadge(ctx, x, y, progress) {
  if (progress <= 0.02) return;
  const pop = easeOutBack(clamp(progress, 0, 1));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);

  const chipW = 636;
  const chipH = 50;
  fillRoundRect(ctx, -chipW, 0, chipW, chipH, 12, 'rgba(30, 22, 6, 0.95)');
  strokeRoundRect(ctx, -chipW, 0, chipW, chipH, 12, '#FFB830', 2.4);

  // Mini golden parallel fractal tree icon on left inside badge
  const tx = -chipW + 26;
  const ty = chipH - 10;
  ctx.strokeStyle = '#FFE082';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx, ty - 14);
  ctx.moveTo(tx, ty - 14);
  ctx.lineTo(tx - 9, ty - 24);
  ctx.moveTo(tx, ty - 14);
  ctx.lineTo(tx + 9, ty - 24);
  ctx.moveTo(tx - 9, ty - 24);
  ctx.lineTo(tx - 14, ty - 31);
  ctx.moveTo(tx - 9, ty - 24);
  ctx.lineTo(tx - 4, ty - 31);
  ctx.moveTo(tx + 9, ty - 24);
  ctx.lineTo(tx + 4, ty - 31);
  ctx.moveTo(tx + 9, ty - 24);
  ctx.lineTo(tx + 14, ty - 31);
  ctx.stroke();

  drawFittedText(ctx, '同期 2.5 深度思考 · 拿下国际数学奥赛金牌', -chipW + 52, chipH * 0.5, chipW - 68, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#FFE082',
    align: 'left',
    baseline: 'middle',
  });

  ctx.restore();
}

function drawVeoCinemaMonitor(ctx, localBar, localT, pulse) {
  const mx = 580;
  const my = 196;
  const mw = 1250;
  const mh = 684;

  const boot = smoothstep(0.05, 0.45, localBar);

  fillRoundRect(ctx, mx, my, mw, mh, 18, 'rgba(10, 16, 26, 0.96)');
  strokeRoundRect(ctx, mx, my, mw, mh, 18, '#00D4FF', 2.6);

  // Monitor header bar (left side label + tally dot)
  ctx.fillStyle = '#FFB830';
  ctx.beginPath();
  ctx.arc(mx + 28, my + 32, 7, 0, Math.PI * 2);
  ctx.fill();

  drawFittedText(ctx, 'Veo 3 · 电影监视器', mx + 46, my + 32, 340, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#E0F7FF',
    align: 'left',
    baseline: 'middle',
  });

  // Top-right Deep Think Gold Badge (pops in Bar 1.45+, crisp clearance >= 240px from left title)
  const dtProg = invLerp(1.38, 1.68, localBar);
  drawFractalTreeBadge(ctx, mx + mw - 18, my + 8, dtProg);

  // Main Cinema Picture Viewport
  const vx = mx + 22;
  const vy = my + 66;
  const vw = mw - 44;
  const vh = 438;

  fillRoundRect(ctx, vx, vy, vw, vh, 12, '#0A1220');
  strokeRoundRect(ctx, vx, vy, vw, vh, 12, 'rgba(0, 212, 255, 0.4)', 2);

  ctx.save();
  ctx.beginPath();
  ctx.rect(vx + 2, vy + 2, vw - 4, vh - 4);
  ctx.clip();

  ctx.globalAlpha = 0.25 + 0.75 * boot;

  // Warm dusk sky gradient
  const skyGrad = ctx.createLinearGradient(0, vy, 0, vy + vh * 0.65);
  skyGrad.addColorStop(0, '#0F1E3A');
  skyGrad.addColorStop(0.55, '#4A2F54');
  skyGrad.addColorStop(0.85, '#D96B43');
  skyGrad.addColorStop(1, '#FFB830');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(vx, vy, vw, vh);

  // Glowing sunset sun disc + water reflection strips
  const sunX = vx + vw * 0.62;
  const sunY = vy + vh * 0.42;
  drawGlowCircle(ctx, sunX, sunY, 160, '#FFB830', 0.45);
  ctx.fillStyle = '#FFE082';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
  ctx.fill();

  // Geometric flying seagulls
  const gulls = [
    { x0: vx + 260, y0: vy + 110, speed: 46, scale: 1.0 },
    { x0: vx + 365, y0: vy + 82, speed: 52, scale: 0.78 },
    { x0: vx + 910, y0: vy + 126, speed: 42, scale: 0.92 },
    { x0: vx + 995, y0: vy + 152, speed: 38, scale: 0.68 },
  ];
  ctx.strokeStyle = '#1E1B2E';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < gulls.length; i++) {
    const g = gulls[i];
    const gx = g.x0 + localT * g.speed;
    const flap = Math.sin(localT * 6.5 + i * 1.4) * 9 * g.scale;
    const wSpan = 22 * g.scale;
    ctx.beginPath();
    ctx.moveTo(gx - wSpan, g.y0 + flap);
    ctx.quadraticCurveTo(gx - wSpan * 0.45, g.y0 - 10 * g.scale, gx, g.y0);
    ctx.quadraticCurveTo(gx + wSpan * 0.45, g.y0 - 10 * g.scale, gx + wSpan, g.y0 + flap);
    ctx.stroke();
  }

  // 3 Layered Bauhaus Geometric Ocean Waves crashing on beat
  const waveLayers = [
    { baseY: vy + vh * 0.56, amp: 14, freq: 0.011, speed: 2.2, color: '#104C7A', crest: '#38BDF8' },
    { baseY: vy + vh * 0.68, amp: 20, freq: 0.014, speed: 3.1, color: '#0A6E9E', crest: '#00D4FF' },
    { baseY: vy + vh * 0.80, amp: 26 + pulse * 10, freq: 0.017, speed: 4.0, color: '#083358', crest: '#E0F7FF' },
  ];

  for (let l = 0; l < waveLayers.length; l++) {
    const wl = waveLayers[l];
    ctx.beginPath();
    ctx.moveTo(vx, vy + vh);
    for (let px = 0; px <= vw; px += 16) {
      const x = vx + px;
      const y =
        wl.baseY +
        Math.sin(px * wl.freq + localT * wl.speed + l * 1.3) * wl.amp +
        Math.cos(px * wl.freq * 0.5 - localT * 1.8) * (wl.amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(vx + vw, vy + vh);
    ctx.closePath();
    ctx.fillStyle = wl.color;
    ctx.fill();

    // Crisp neon crest stroke
    ctx.beginPath();
    for (let px = 0; px <= vw; px += 16) {
      const x = vx + px;
      const y =
        wl.baseY +
        Math.sin(px * wl.freq + localT * wl.speed + l * 1.3) * wl.amp +
        Math.cos(px * wl.freq * 0.5 - localT * 1.8) * (wl.amp * 0.35);
      if (px === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = wl.crest;
    ctx.lineWidth = l === 2 ? 3.5 : 2.2;
    ctx.stroke();
  }

  // Sun reflection bars on water
  ctx.fillStyle = 'rgba(255, 224, 130, 0.38)';
  for (let r = 0; r < 5; r++) {
    const ry = vy + vh * 0.61 + r * 24;
    const rw = (96 - r * 14) + Math.sin(localT * 5 + r) * 14;
    fillRoundRect(ctx, sunX - rw * 0.5, ry, rw, 5, 2.5);
  }

  // Subtle on-screen dialogue/ambience sync caption inside lower-left viewport
  if (localBar >= 0.6) {
    drawHudChip(ctx, vx + 20, vy + vh - 62, '音画同步 · 海浪声 + 海鸥叫 + 说话声', {
      theme: 'dark',
      accent: '#00D4FF',
      bg: 'rgba(8, 14, 24, 0.85)',
      maxWidth: 580,
    });
  }

  ctx.restore();

  // Bottom Stereo Audio-Video Synchronized Oscilloscope Deck
  const ax = vx;
  const ay = vy + vh + 16;
  const aw = vw;
  const ah = mh - (ay - my) - 18;

  fillRoundRect(ctx, ax, ay, aw, ah, 12, '#070B12');
  strokeRoundRect(ctx, ax, ay, aw, ah, 12, 'rgba(0, 212, 255, 0.42)', 2);

  // Audio Deck Header Row
  drawFittedText(ctx, 'Veo 3 · 画面、海浪声和人物说话一次生成', ax + 20, ay + 24, 580, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#7CEEFF',
    align: 'left',
    baseline: 'middle',
  });

  drawFittedText(ctx, '立体声波 · 画面声音严丝合缝', ax + aw - 20, ay + 24, 420, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#FFB830',
    align: 'right',
    baseline: 'middle',
  });

  // High-density 48-bar beat-synced stereo spectrum
  const specX = ax + 20;
  const specY = ay + 48;
  const specW = aw - 40;
  const specH = ah - 60;
  const barGap = 6;
  const barW = (specW - barGap * (AUDIO_BARS.length - 1)) / AUDIO_BARS.length;
  const midY = specY + specH * 0.5;
  const activeReveal = clamp(invLerp(0.15, 0.9, localBar), 0.15, 1);

  for (let i = 0; i < AUDIO_BARS.length; i++) {
    if (i / AUDIO_BARS.length > activeReveal) break;
    const b = AUDIO_BARS[i];
    const waveMod = 0.5 + 0.5 * Math.sin(localT * b.freq + b.phase);
    const amp = (0.28 + 0.72 * waveMod) * b.base * (0.65 + pulse * 0.65);
    const halfH = clamp(amp, 0.12, 0.96) * (specH * 0.48);
    const bx = specX + i * (barW + barGap);

    const barColor = i % 3 === 0 ? '#FFB830' : '#00D4FF';
    fillRoundRect(ctx, bx, midY - halfH, barW, halfH * 2, 3, barColor);
  }

  // Bar 3 scanning playhead across the audio deck
  if (localBar >= 2.0) {
    const scanX = lerp(specX, specX + specW, clamp(invLerp(2.0, 2.9, localBar), 0, 1));
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(scanX, specY - 4);
    ctx.lineTo(scanX, specY + specH + 2);
    ctx.stroke();
    drawGlowCircle(ctx, scanX, midY, 26, '#FFFFFF', 0.45);
  }
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const accent = sc.accent || PALETTE.veoCyan;
  const localBar = state.localBar;
  const pulse = state.beatPulse;

  // Phase 2 Cinema Studio Backdrop
  ctx.fillStyle = '#0A0E14';
  ctx.fillRect(0, 0, W, H);
  drawGlowCircle(ctx, 1200, 440, 620, '#00D4FF', 0.15);
  drawGlowCircle(ctx, 1500, 320, 420, '#FFB830', 0.10);
  drawGrid(ctx, {
    step: 56,
    majorEvery: 4,
    color: 'rgba(0, 212, 255, 0.045)',
    majorColor: 'rgba(0, 212, 255, 0.11)',
  });
  drawVignette(ctx, 0.44);

  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '07',
    theme: 'dark',
    accent,
  });

  // Left: Two legacy silent AI video monitors
  drawSilentMonitor(ctx, 90, 196, 456, 326, '旧 AI 视频 · 哑巴默片', 0, localT, pulse);
  drawSilentMonitor(ctx, 90, 554, 456, 326, '旧 AI 视频 · 哑巴默片', 1, localT, pulse);

  // Right: Widescreen Veo 3 Cinema Monitor + Audio Scope + Deep Think HUD
  drawVeoCinemaMonitor(ctx, localBar, localT, pulse);

  // Gemini Spark choreography: illuminates Veo 3 viewport (Bar 1-2), then dashes into Scene 08 Pop Yellow (Bar 3)
  let sparkX;
  let sparkY;
  let sparkScale = 44;

  if (localBar < 2.2) {
    const enter = easeOutCubic(clamp(invLerp(0, 0.7, localBar), 0, 1));
    sparkX = lerp(380, 700, enter);
    sparkY = lerp(520, 360, enter) + Math.sin(localT * 3.8) * 10;
  } else {
    const dash = easeInOutCubic(clamp(invLerp(2.2, 2.98, localBar), 0, 1));
    sparkX = lerp(700, 1785, dash);
    sparkY = lerp(360, 740, dash) - Math.sin(dash * Math.PI) * 55;
    sparkScale = lerp(44, 48, dash);
  }

  drawGeminiSpark(ctx, sparkX, sparkY, sparkScale, state.t, {
    mood: 'triumphant',
    accent: localBar >= 2.4 ? '#FFE047' : '#00D4FF',
    secondary: '#FFB830',
    glowIntensity: 1.35,
    pulse,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? localT / 2.0;
  if (localBar < 1.5) {
    return '以前的 AI 视频全是没声音的默片，Veo 3 第一次让画面、环境音和说话声同时诞生。';
  }
  return '海浪拍岸与立体声严丝合缝，同期 2.5 深度思考模型还一举拿下了国际数学奥赛金牌。';
}
