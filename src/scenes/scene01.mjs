/**
 * Scene 01 — 2023.12 · Gemini 1.0 (Native Multimodal & "Rock-Paper-Scissors")
 * Duration: 6.0s (5.0s - 11.0s, 3 bars @ 120 BPM)
 * Phase 1 Engineering Blueprint + Bauhaus Prism & Take 2 Clapperboard.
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
import { drawClapperboard, drawScissorsHand } from '../kit/icons.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const MULTIMODAL_STREAMS = [
  { label: '文字', color: PALETTE.googleBlue, y: 344, phase: 0.0 },
  { label: '图片', color: PALETTE.googleRed, y: 460, phase: 0.8 },
  { label: '声音', color: PALETTE.googleYellow, y: 576, phase: 1.6 },
  { label: '视频', color: PALETTE.googleGreen, y: 692, phase: 2.4 },
];

const STREAM_PULSES = (() => {
  const rng = createRng('scene01-stream-pulses');
  return MULTIMODAL_STREAMS.map((s) =>
    Array.from({ length: 4 }, (_, k) => ({
      offset: k * 0.25 + rng.range(0, 0.08),
      size: rng.range(5, 8),
    }))
  );
})();

function drawDuctTapeStrip(ctx, x, y, w, h, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Subtle shadow
  ctx.fillStyle = 'rgba(26, 34, 48, 0.18)';
  ctx.fillRect(-w * 0.5 + 3, -h * 0.5 + 4, w, h);

  // Kraft/beige duct tape body
  ctx.fillStyle = '#DFC48E';
  ctx.strokeStyle = '#6E5A38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -h * 0.5);
  ctx.lineTo(w * 0.5, -h * 0.5);
  ctx.lineTo(w * 0.46, 0);
  ctx.lineTo(w * 0.5, h * 0.5);
  ctx.lineTo(-w * 0.5, h * 0.5);
  ctx.lineTo(-w * 0.46, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tape specular highlight
  ctx.strokeStyle = 'rgba(255, 250, 232, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h * 0.16);
  ctx.lineTo(w * 0.36, -h * 0.16);
  ctx.stroke();

  ctx.restore();
}

function drawRivalTower(ctx, localT, localBar) {
  const baseX = 390;
  const baseY = 786;

  // Blueprint pedestal
  fillRoundRect(ctx, 180, baseY, 420, 22, 6, '#C9C1B0');
  strokeRoundRect(ctx, 180, baseY, 420, 22, 6, PALETTE.ink, 2.5);

  const wobbleBase = Math.sin(localT * 4.4) * 0.038;
  const boxes = [
    { name: '文字模块', sub: '只管读写文字', fill: '#2B374B', offset: 0, tilt: wobbleBase * 0.4 },
    { name: '外挂眼睛（看图）', sub: '临时加装才能看图', fill: '#3B4A63', offset: Math.sin(localT * 4.4 + 0.8) * 9, tilt: -wobbleBase * 0.9 },
    { name: '外挂耳朵（听音）', sub: '再套一层才能听音', fill: '#4E5F7A', offset: Math.sin(localT * 4.4 + 1.6) * 16, tilt: wobbleBase * 1.4 },
  ];

  const boxW = 336;
  const boxH = 122;
  const gap = 14;

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const cx = baseX + b.offset;
    const cy = baseY - (i + 1) * boxH - i * gap + boxH * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(b.tilt);

    fillRoundRect(ctx, -boxW * 0.5, -boxH * 0.5, boxW, boxH, 10, b.fill);
    strokeRoundRect(ctx, -boxW * 0.5, -boxH * 0.5, boxW, boxH, 10, PALETTE.ink, 3);

    // Rivets
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (const rx of [-boxW * 0.5 + 14, boxW * 0.5 - 14]) {
      for (const ry of [-boxH * 0.5 + 14, boxH * 0.5 - 14]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawFittedText(ctx, b.name, 0, -28, boxW - 40, {
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      family: FONTS.sans,
      color: '#F4F8FF',
      align: 'center',
    });
    drawFittedText(ctx, b.sub, 0, 10, boxW - 44, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '600',
      color: '#CBD8EE',
      align: 'center',
    });
    ctx.restore();
  }

  // Diagonal duct-tape bandages desperately holding the seams together
  const seam1Y = baseY - boxH - gap * 0.5;
  const seam2Y = baseY - boxH * 2 - gap * 1.5;
  drawDuctTapeStrip(ctx, baseX - 115, seam1Y, 108, 28, -0.45 + wobbleBase);
  drawDuctTapeStrip(ctx, baseX + 122, seam1Y, 104, 28, 0.42 - wobbleBase);
  drawDuctTapeStrip(ctx, baseX - 102, seam2Y, 114, 28, 0.52 + wobbleBase);
  drawDuctTapeStrip(ctx, baseX + 114, seam2Y, 112, 28, -0.48 - wobbleBase);

  // Caption cleanly below pedestal
  drawFittedText(ctx, 'GPT-4V · 胶带拼装机器', baseX, 828, 520, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: PALETTE.ink,
    align: 'center',
  });

  // Subtle warning pill on top
  drawHudChip(ctx, baseX, 184, '胶带硬拼 · 各管各的', {
    align: 'center',
    theme: 'light',
    accent: PALETTE.googleRed,
    alpha: clamp(localBar * 2.2, 0.3, 1),
  });
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const pulse = state.beatPulse;
  const accent = sc.accent || PALETTE.googleBlue;

  // 1. Blueprint parchment background
  drawBlueprintPaper(ctx, { seed: 101, bg: PALETTE.parchment });
  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '01',
    theme: 'light',
    accent,
  });

  // 2. Left Zone: Wobbly Duct-Taped GPT-4V Tower
  drawRivalTower(ctx, localT, localBar);

  // Blueprint separator axis
  ctx.save();
  ctx.strokeStyle = 'rgba(26, 34, 48, 0.22)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(695, 190);
  ctx.lineTo(695, 875);
  ctx.stroke();
  ctx.restore();

  // 3. Right Zone: Native Multimodal Prism + 4 Data Streams + Take 2 Clapperboard + Scissors
  const prismX = 1235;
  const prismY = 518;
  const prismR = 178;

  // Top-right Tier Badge
  drawHudChip(ctx, 1824, 184, '大中小三档：Ultra / Pro / Nano', {
    align: 'right',
    theme: 'light',
    accent: PALETTE.googleBlue,
    maxWidth: 560,
  });

  // Incoming 4-color multimodal streams converging into the prism left face
  const streamBuild = easeOutCubic(clamp(localBar / 0.55, 0, 1));
  const prismLeftX = prismX - prismR * 0.54;

  for (let i = 0; i < MULTIMODAL_STREAMS.length; i++) {
    const st = MULTIMODAL_STREAMS[i];
    const startX = 738;
    const targetY = lerp(prismY - 78, prismY + 78, i / 3);

    // Crisp stream pill on left
    fillRoundRect(ctx, startX, st.y - 22, 196, 44, 10, 'rgba(255, 252, 245, 0.96)');
    strokeRoundRect(ctx, startX, st.y - 22, 196, 44, 10, st.color, 2.5);
    drawFittedText(ctx, st.label, startX + 98, st.y, 174, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: PALETTE.ink,
      align: 'center',
      baseline: 'middle',
    });

    // Bezier beam into prism
    const beamStartX = startX + 196;
    const beamEndX = lerp(beamStartX, prismLeftX, streamBuild);
    const cpX = lerp(beamStartX, prismLeftX, 0.55);

    ctx.save();
    ctx.strokeStyle = st.color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(beamStartX, st.y);
    ctx.bezierCurveTo(cpX, st.y, cpX, targetY, beamEndX, targetY);
    ctx.stroke();

    // Animated traveling data beads along each bezier
    if (streamBuild > 0.6) {
      for (const pDot of STREAM_PULSES[i]) {
        const u = (localT * 0.85 + pDot.offset) % 1;
        const inv = 1 - u;
        const bx = inv * inv * inv * beamStartX +
          3 * inv * inv * u * cpX +
          3 * inv * u * u * cpX +
          u * u * u * beamEndX;
        const by = inv * inv * inv * st.y +
          3 * inv * inv * u * st.y +
          3 * inv * u * u * targetY +
          u * u * u * targetY;

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, by, pDot.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Unified output beam shooting rightward out of the prism
  const beamReveal = easeOutCubic(clamp((localBar - 0.35) / 0.55, 0, 1));
  const beamOutStart = prismX + prismR * 0.52;
  const beamOutEnd = lerp(beamOutStart, 1810, beamReveal);
  if (beamReveal > 0.02) {
    ctx.save();
    const outGrad = ctx.createLinearGradient(beamOutStart, prismY, beamOutEnd, prismY);
    outGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    outGrad.addColorStop(0.35, 'rgba(66, 133, 244, 0.85)');
    outGrad.addColorStop(1, 'rgba(52, 168, 83, 0.25)');
    ctx.fillStyle = outGrad;
    ctx.beginPath();
    ctx.moveTo(beamOutStart, prismY - 16);
    ctx.lineTo(beamOutEnd, prismY - 58);
    ctx.lineTo(beamOutEnd, prismY + 58);
    ctx.lineTo(beamOutStart, prismY + 16);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.googleBlue;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(beamOutStart, prismY);
    ctx.lineTo(beamOutEnd, prismY);
    ctx.stroke();
    ctx.restore();
  }

  // Geometric Bauhaus Prism Triangle enclosing Gemini Spark
  ctx.save();
  const topPt = [prismX, prismY - prismR];
  const leftPt = [prismX - prismR * 0.88, prismY + prismR * 0.62];
  const rightPt = [prismX + prismR * 0.88, prismY + prismR * 0.62];

  drawGlowCircle(ctx, prismX, prismY + 12, prismR * 1.15, PALETTE.googleBlue, 0.22 + pulse * 0.08);

  const prismGrad = ctx.createLinearGradient(leftPt[0], topPt[1], rightPt[0], rightPt[1]);
  prismGrad.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
  prismGrad.addColorStop(0.5, 'rgba(210, 232, 255, 0.68)');
  prismGrad.addColorStop(1, 'rgba(66, 133, 244, 0.28)');

  ctx.fillStyle = prismGrad;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(topPt[0], topPt[1]);
  ctx.lineTo(rightPt[0], rightPt[1]);
  ctx.lineTo(leftPt[0], leftPt[1]);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Internal Bauhaus prism refraction facets
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(topPt[0], topPt[1] + 10);
  ctx.lineTo(prismX, prismY + 26);
  ctx.lineTo(leftPt[0] + 14, leftPt[1] - 8);
  ctx.moveTo(prismX, prismY + 26);
  ctx.lineTo(rightPt[0] - 14, rightPt[1] - 8);
  ctx.stroke();
  ctx.restore();

  // Prism footer label
  drawFittedText(ctx, '天生全能：听看读一次学会', prismX, 742, 560, {
    fontSize: 26,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: PALETTE.ink,
    align: 'center',
  });

  // 4. Bar 2 Meme: Clapperboard "TAKE 2" snapping at localBar = 1.35 + Scissors Hand!
  if (localBar >= 0.92 && localBar <= 2.35) {
    const clapIn = easeOutBack(clamp((localBar - 0.92) / 0.25, 0, 1));
    const clapOut = localBar > 2.05 ? clamp(1 - (localBar - 2.05) / 0.3, 0, 1) : 1;
    const snapDone = localBar >= 1.35;
    const openAngle = snapDone
      ? Math.max(0.02, 0.42 * Math.exp(-(localBar - 1.35) * 18))
      : 0.48;

    ctx.save();
    ctx.globalAlpha = clapIn * clapOut;
    const cx = 1235;
    const cy = 278;
    ctx.translate(cx, cy);
    ctx.scale(clapIn * 0.92, clapIn * 0.92);
    drawClapperboard(ctx, 0, 0, 1, openAngle, {
      accent: PALETTE.googleBlue,
      stripeAlt: PALETTE.googleYellow,
      hasSoundWave: true,
    });
    ctx.restore();

    // TAKE 2 chip cleanly positioned beside clapperboard (no overlap)
    drawHudChip(ctx, 1345, 255, snapDone ? '重拍！TAKE 2' : '第一遍 · 演示片段', {
      theme: 'light',
      accent: snapDone ? PALETTE.googleYellow : PALETTE.googleRed,
      alpha: clapIn * clapOut,
    });

    // Crisp impact shockwave right at snap moment
    if (snapDone && localBar < 1.58) {
      const sp = (localBar - 1.35) / 0.23;
      ctx.save();
      ctx.globalAlpha = (1 - sp) * 0.85;
      ctx.strokeStyle = PALETTE.googleYellow;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(1235, 240, 42 + sp * 78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Projected Bauhaus Scissors Hand emerging on Bar 2 (localBar >= 1.38)
  const scissorsIn = smoothstep(1.36, 1.56, localBar);
  if (scissorsIn > 0.02) {
    const sPop = easeOutBack(scissorsIn);
    const sx = 1618;
    const sy = 518;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(sPop, sPop);

    drawGlowCircle(ctx, 0, 0, 128, PALETTE.googleBlue, 0.26 * scissorsIn);
    fillRoundRect(ctx, -124, -124, 248, 248, 124, 'rgba(255, 252, 245, 0.94)');
    strokeRoundRect(ctx, -124, -124, 248, 248, 124, PALETTE.googleBlue, 4);

    drawScissorsHand(ctx, 0, 4, 1.24, {
      accent: PALETTE.googleBlue,
      openAngle: 0.42 + Math.sin(localT * 6) * 0.06,
    });
    ctx.restore();

    drawHudChip(ctx, sx, sy + 144, '稳稳出剪刀 · 过关', {
      align: 'center',
      theme: 'light',
      accent: PALETTE.googleGreen,
      alpha: clamp((scissorsIn - 0.1) * 2, 0, 1),
    });
  }

  // 5. Gemini Spark inside prism -> awkward blink on Bar 2 -> dashing right on Bar 3
  let sparkX = prismX;
  let sparkY = prismY + 12;
  let sparkMood = 'neutral';

  if (localBar < 1.35) {
    sparkMood = localBar > 0.6 ? 'charging' : 'neutral';
  } else if (localBar < 1.72) {
    sparkMood = 'awkward';
  } else if (localBar < 2.05) {
    sparkMood = 'triumphant';
  } else {
    const dash = easeInOutCubic(smoothstep(2.05, 2.95, localBar));
    sparkX = lerp(prismX, 1890, dash);
    sparkY = prismY + 12 - Math.sin(dash * Math.PI) * 26;
    sparkMood = 'triumphant';
  }

  drawGeminiSpark(ctx, sparkX, sparkY, 46, state.t, {
    mood: sparkMood,
    accent: PALETTE.googleBlue,
    secondary: PALETTE.googleYellow,
    glowIntensity: 1.2,
    pulse,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2);
  if (localBar < 1.5) {
    return '别的 AI 还在把文字、看图、听音用胶带硬拼在一起，Gemini 1.0 第一次天生全能。';
  }
  return '虽然首发演示因剪辑争议被全网调侃，打板重拍后，四芒星还是淡定比出了剪刀手。';
}
