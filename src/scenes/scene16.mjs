import {
  clamp,
  lerp,
  smoothstep,
  easeOutCubic,
  easeOutBack,
  easeOutElastic,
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
  drawSpectralBackdrop,
  drawGlowCircle,
  fitText,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawAtomDiagram } from '../kit/icons.mjs';
import { drawEraHeader } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const S16_RNG = createRng('scene16-gemini-cat-v2');

const ELEMENTS = [
  { sym: '1 H', el: 'H', color: '#FF2A85', alt: '#00F0FF', baseAng: -Math.PI * 0.75 },
  { sym: '6 C', el: 'C', color: '#E8F4FF', alt: '#7CC4FF', baseAng: -Math.PI * 0.25 },
  { sym: '10 Ne', el: 'Ne', color: '#FF4D1A', alt: '#FF8C24', baseAng: Math.PI * 0.25 },
  { sym: '18 Ar', el: 'Ar', color: '#7B61FF', alt: '#5AD2FF', baseAng: Math.PI * 0.75 },
];

const CELEBRATION_SPARKLES = Array.from({ length: 36 }, () => ({
  angle: S16_RNG.range(0, Math.PI * 2),
  dist: S16_RNG.range(120, 420),
  r: S16_RNG.range(2.0, 5.2),
  phase: S16_RNG.range(0, Math.PI * 2),
  speed: S16_RNG.range(1.5, 3.6),
}));

const DANMAKU_PILLS = [
  { text: '0.39 秒超快看屏', side: 'left', y: 318, delay: 1.42, thumb: true, color: '#00F0FF' },
  { text: '元素军团杀回来了', side: 'left', y: 495, delay: 1.48, thumb: false, color: '#7B61FF' },
  { text: '重回牌桌中央', side: 'left', y: 672, delay: 1.54, thumb: true, color: '#FFB830' },
  { text: '极其猫封神', side: 'right', y: 318, delay: 1.44, thumb: true, color: '#FFB830' },
  { text: '70+ 种语言同传', side: 'right', y: 495, delay: 1.50, thumb: false, color: '#FF4D1A' },
  { text: '网友都爱极其猫', side: 'right', y: 672, delay: 1.56, thumb: true, color: '#FFE082' },
];

/**
 * Draw crisp Bauhaus geometric thumbs-up icon inside a danmaku pill.
 */
function drawBauhausThumb(ctx, cx, cy, scale, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#121418';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';

  // Cuff
  roundRectPath(ctx, -13, -3, 7, 14, 2);
  ctx.fill();
  ctx.stroke();

  // Fist + thumb up
  ctx.beginPath();
  ctx.moveTo(-5, -3);
  ctx.lineTo(-2, -13);
  ctx.quadraticCurveTo(2, -16, 4, -11);
  ctx.lineTo(3, -4);
  ctx.lineTo(12, -4);
  ctx.quadraticCurveTo(15, -4, 14, 0);
  ctx.lineTo(12, 9);
  ctx.quadraticCurveTo(11, 11, 8, 11);
  ctx.lineTo(-5, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw tasteful non-overlapping danmaku pill with optional thumbs-up badge.
 */
function drawDanmakuPill(ctx, item, localBar, localT) {
  const age = localBar - item.delay;
  if (age < 0) return;

  const pop = easeOutBack(clamp(age / 0.18, 0, 1));
  const floatY = Math.sin(localT * 2.2 + item.y * 0.02) * 8;
  const floatX = (item.side === 'left' ? -1 : 1) * Math.cos(localT * 1.5 + item.delay) * 10;

  const layout = fitText(ctx, item.text, 340, {
    fontSize: 25,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
  });

  const thumbPad = item.thumb ? 38 : 0;
  const pillW = layout.maxLineWidth + 46 + thumbPad;
  const pillH = 54;

  // Placed strictly in left wing (x: 110..620) or right wing (x: 1300..1810)
  const cx = item.side === 'left'
    ? 120 + pillW * 0.5 + 35 + floatX
    : 1800 - pillW * 0.5 - 35 + floatX;
  const cy = item.y + floatY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);

  fillRoundRect(ctx, -pillW * 0.5, -pillH * 0.5, pillW, pillH, 27, 'rgba(18, 14, 10, 0.90)');
  strokeRoundRect(ctx, -pillW * 0.5, -pillH * 0.5, pillW, pillH, 27, item.color, 2.4);

  if (item.thumb) {
    drawBauhausThumb(ctx, -pillW * 0.5 + 28, 0, 0.95, item.color);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = layout.font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(layout.lines[0], -pillW * 0.5 + 24 + thumbPad, 1);
  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const globalT = state.t;
  const accent = sc.accent || PALETTE.catGold;

  // Warm golden-orange atmospheric blend starting Bar 2 (localBar >= 1.05)
  const liveWarmth = smoothstep(1.00, 1.38, localBar);

  drawSpectralBackdrop(ctx, {
    bg: '#06080E',
    accent: liveWarmth > 0.3 ? PALETTE.catGold : '#7B61FF',
    secondary: liveWarmth > 0.3 ? PALETTE.catCream : '#00F0FF',
    t: globalT,
    seed: 1601,
    intensity: 1.05 + liveWarmth * 0.45,
  });

  // Warm radial golden studio aura in Bar 2-3
  if (liveWarmth > 0.01) {
    ctx.save();
    ctx.globalAlpha = liveWarmth;
    const warmGrad = ctx.createRadialGradient(W * 0.5, 520, 40, W * 0.5, 520, 880);
    warmGrad.addColorStop(0, 'rgba(255, 184, 48, 0.28)');
    warmGrad.addColorStop(0.45, 'rgba(255, 120, 36, 0.12)');
    warmGrad.addColorStop(1, 'rgba(6, 8, 14, 0)');
    ctx.fillStyle = warmGrad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '16',
    theme: 'dark',
    accent,
  });

  const centerX = W * 0.5;
  const centerY = 530;

  // =========================================================================
  // 1. TOP DATA BADGE (y = 184..238, well clear of EraHeader and central hero)
  // =========================================================================
  if (localBar < 1.08) {
    const bAlpha = 1 - smoothstep(0.95, 1.08, localBar);
    ctx.save();
    ctx.globalAlpha = bAlpha;
    fillRoundRect(ctx, centerX - 360, 184, 720, 52, 26, 'rgba(10, 14, 26, 0.92)');
    strokeRoundRect(ctx, centerX - 360, 184, 720, 52, 26, '#7B61FF', 2.4);
    drawFittedText(ctx, '四大元素合体分工 · 各自发挥看家本领', centerX, 210, 680, {
      family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '800',
      color: '#FFFFFF', align: 'center', baseline: 'middle',
    });
    ctx.restore();
  } else {
    const liveBadgeP = easeOutBack(clamp((localBar - 1.08) / 0.24, 0, 1));
    ctx.save();
    ctx.translate(centerX, 210);
    ctx.scale(liveBadgeP, liveBadgeP);
    fillRoundRect(ctx, -480, -27, 960, 54, 27, 'rgba(22, 16, 8, 0.94)');
    strokeRoundRect(ctx, -480, -27, 960, 54, 27, '#FFB830', 2.8);
    drawFittedText(ctx, 'Gemini 4 Live · 0.39 秒极速回应（快 3 倍）· 听懂 70+ 种语言', 0, 0, 910, {
      family: FONTS.sans, fontSize: 26, minSize: 24, maxLines: 1, weight: '800',
      color: '#FFE082', align: 'center', baseline: 'middle',
    });
    ctx.restore();
  }

  // =========================================================================
  // 2. BAR 1: COVALENT STAR RING + 4 ORBITING ATOMS CONVERGING TO CENTER
  // =========================================================================
  const orbitFade = 1 - smoothstep(1.05, 1.40, localBar);
  if (orbitFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = orbitFade;
    const rx = 430;
    const ry = 215;

    // Covalent elliptical star ring
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(123, 97, 255, 0.28)';
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, rx * 0.72, ry * 0.72, 0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < ELEMENTS.length; i++) {
      const el = ELEMENTS[i];
      const ang = el.baseAng + localT * 0.55;
      const ax = centerX + Math.cos(ang) * rx;
      const ay = centerY + Math.sin(ang) * ry;

      // Converging spectral beam into center Orchestrator prism
      const beamGrad = ctx.createLinearGradient(ax, ay, centerX, centerY);
      beamGrad.addColorStop(0, el.color);
      beamGrad.addColorStop(1, '#FFFFFF');
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 5 + state.beatPulse * 3;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(centerX, centerY);
      ctx.stroke();

      drawGlowCircle(ctx, ax, ay, 88, el.color, 0.35);
      drawAtomDiagram(ctx, ax, ay, 58, el.el, globalT, {
        accent: el.color,
        secondary: el.alt,
        showLabel: true,
      });
    }
    ctx.restore();
  }

  // =========================================================================
  // 3. BAR 2–3: WARM GOLDEN GEMINI 4 LIVE CONCENTRIC AUDIOVISUAL RIPPLES
  // =========================================================================
  if (localBar >= 1.05) {
    const ripAlpha = smoothstep(1.05, 1.32, localBar);
    ctx.save();
    ctx.globalAlpha = ripAlpha;
    const rippleCount = 6;
    for (let r = 0; r < rippleCount; r++) {
      const phase = ((localT * 0.68 + r / rippleCount) % 1);
      const rad = 110 + phase * 330;
      ctx.strokeStyle = r % 2 === 0 ? '#FFB830' : '#FF8C24';
      ctx.globalAlpha = ripAlpha * (1 - phase) * 0.52;
      ctx.lineWidth = 3.5 * (1 - phase) + 1.2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Audio-reactive radial equalizer tick ring around central crest
    const bars = 48;
    ctx.globalAlpha = ripAlpha * 0.72;
    for (let b = 0; b < bars; b++) {
      const a = (b / bars) * Math.PI * 2 + localT * 0.25;
      const amp = 14 + (0.5 + 0.5 * Math.sin(b * 3 + localT * 9)) * (26 + state.beatPulse * 20);
      const r0 = 152;
      const r1 = r0 + amp;
      ctx.strokeStyle = b % 2 === 0 ? '#FFE082' : '#FFB830';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(centerX + Math.cos(a) * r0, centerY + Math.sin(a) * r0);
      ctx.lineTo(centerX + Math.cos(a) * r1, centerY + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // 4. STRONG BEAT (localBar = 1.40 "DING!"): GOLDEN "极其猫" TRANSFORMATION
  // =========================================================================
  const dingAt = 1.40;
  const dingAge = localBar - dingAt;
  const catProg = dingAge >= 0 ? clamp(easeOutElastic(clamp(dingAge / 0.55, 0, 1)), 0, 1.05) : 0;

  // "DING!" chime shockwave & golden celebratory sparkles
  if (dingAge >= 0 && dingAge < 0.75) {
    const dp = clamp(dingAge / 0.75, 0, 1);
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 7 * (1 - dp) + 1;
    ctx.globalAlpha = (1 - dp) * 0.9;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 95 + dp * 380, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (dingAge >= 0) {
    const spAlpha = smoothstep(0, 0.25, dingAge);
    ctx.save();
    for (const sp of CELEBRATION_SPARKLES) {
      const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(localT * sp.speed + sp.phase));
      ctx.fillStyle = '#FFE082';
      ctx.globalAlpha = spAlpha * tw * 0.65;
      const sx = centerX + Math.cos(sp.angle) * sp.dist;
      const sy = centerY + Math.sin(sp.angle) * sp.dist * 0.72;
      ctx.beginPath();
      ctx.arc(sx, sy, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Central Spark -> Golden "极其猫" Geometric Crest
  const sparkRadius = lerp(74, 96, smoothstep(1.05, 1.48, localBar));
  drawGlowCircle(ctx, centerX, centerY, sparkRadius * 2.5, '#FFB830', 0.35 + liveWarmth * 0.25);
  drawGeminiSpark(ctx, centerX, centerY, sparkRadius, globalT, {
    mood: dingAge >= 0 ? 'cat' : 'triumphant',
    catProgress: clamp(catProg, 0, 1),
    accent: liveWarmth > 0.2 ? '#FFB830' : '#7B61FF',
    secondary: '#FFE082',
    glowIntensity: 1.35 + state.beatPulse * 0.25,
    pulse: state.beatPulse,
  });

  // Golden "极其猫" Crest Banner strictly below Cat Spark (y = 752..814, < 905)
  if (dingAge >= 0.05) {
    const crestPop = easeOutBack(clamp((dingAge - 0.05) / 0.28, 0, 1));
    ctx.save();
    ctx.translate(centerX, 782);
    ctx.scale(crestPop, crestPop);

    fillRoundRect(ctx, -290, -31, 580, 62, 31, 'rgba(24, 16, 6, 0.95)');
    strokeRoundRect(ctx, -290, -31, 580, 62, 31, '#FFB830', 3.2);
    drawFittedText(ctx, '全网喜提爱称：“极其猫”正式封神！', 0, 0, 540, {
      family: FONTS.sans, fontSize: 28, minSize: 24, maxLines: 1, weight: '800',
      color: '#FFE082', align: 'center', baseline: 'middle',
    });
    ctx.restore();
  }

  // Tasteful Danmaku & Thumbs-up Pills in Left/Right Wings (Bar 2-3)
  if (localBar >= 1.42) {
    for (const pill of DANMAKU_PILLS) {
      drawDanmakuPill(ctx, pill, localBar, localT);
    }
  }
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2.0);
  if (localBar < 1.2) {
    return '四大元素不再单打独斗，智能管家统一调度它们分工合作，一举夺回牌桌中央。';
  }
  return '加上 0.39 秒超快回应、会看屏幕的语音视频助手，网友直接给它起了个萌昵称——“极其猫”！';
}
