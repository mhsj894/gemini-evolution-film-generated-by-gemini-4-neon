/**
 * Gemini Spark character rig and continuous top timeline rail.
 * Pure deterministic Canvas 2D geometry.
 */

import { SCENES, TOTAL_DURATION, clamp, lerp } from '../beat/timeline.mjs';
import { SAFE, PALETTE, drawGlowCircle, FONTS } from '../kit/canvas.mjs';

function traceAstroid(ctx, cx, cy, rOuter, rInner) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - rOuter);
  ctx.quadraticCurveTo(cx + rInner, cy - rInner, cx + rOuter, cy);
  ctx.quadraticCurveTo(cx + rInner, cy + rInner, cx, cy + rOuter);
  ctx.quadraticCurveTo(cx - rInner, cy + rInner, cx - rOuter, cy);
  ctx.quadraticCurveTo(cx - rInner, cy - rInner, cx, cy - rOuter);
  ctx.closePath();
}

export function drawGeminiSpark(ctx, x, y, radius = 48, t = 0, opts = {}) {
  const {
    mood = 'neutral',
    accent = PALETTE.googleBlue,
    secondary = PALETTE.googleGreen,
    ringTilt = 0.48,
    glowIntensity = 1,
    catProgress = 0,
    alpha = 1,
    pulse = 0,
  } = opts;

  if (alpha <= 0.01 || radius <= 0.5) return;

  const isDim = mood === 'dimmed';
  const isAwkward = mood === 'awkward';
  const isCharging = mood === 'charging';
  const isTriumphant = mood === 'triumphant';
  const isCatMood = mood === 'cat';

  const catAmt = isCatMood ? Math.max(1, clamp(catProgress, 0, 1)) : clamp(catProgress, 0, 1);

  const primaryColor = isDim ? '#7A889E' : (isCatMood ? PALETTE.catGold : accent);
  const subColor = isDim ? '#5A667A' : (isCatMood ? PALETTE.catCream : secondary);

  const wobble = isAwkward ? Math.sin(t * 7.5) * 0.14 : 0;
  const speedMul = isDim ? 0.35 : isCharging ? 2.6 : isTriumphant ? 1.5 : 1.0;
  const scalePulse = isDim
    ? 0.88
    : 1 + (isTriumphant ? 0.09 : 0.04) * pulse + (isCharging ? 0.06 * Math.sin(t * 14) : 0);

  ctx.save();
  ctx.globalAlpha = alpha * (isDim ? 0.72 : 1);
  ctx.translate(x, y);
  ctx.rotate(wobble);
  ctx.scale(scalePulse, scalePulse);

  // Outer radial aura
  const glowR = radius * (isTriumphant ? 2.6 : isCharging ? 2.8 : 2.1);
  const glowAlpha = (isDim ? 0.12 : isTriumphant ? 0.44 : 0.3) * glowIntensity;
  drawGlowCircle(ctx, 0, 0, glowR, primaryColor, glowAlpha);

  // Charging shockwave rings
  if (isCharging) {
    for (let k = 0; k < 2; k++) {
      const rp = ((t * 1.8 + k * 0.5) % 1);
      ctx.strokeStyle = subColor;
      ctx.globalAlpha = alpha * (1 - rp) * 0.65;
      ctx.lineWidth = Math.max(1.5, radius * 0.04);
      ctx.beginPath();
      ctx.arc(0, 0, radius * (0.9 + rp * 1.25), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
  }

  // Twin orbital rings
  const tilt = clamp(ringTilt, 0.15, 1.2);
  const ringSpecs = [
    { rot: 0.45 + t * 0.55 * speedMul, color: primaryColor, rx: radius * 1.18, ry: radius * (1.18 * tilt) },
    { rot: -0.55 - t * 0.42 * speedMul, color: subColor, rx: radius * 1.12, ry: radius * (1.12 * tilt) },
  ];

  for (let i = 0; i < ringSpecs.length; i++) {
    const rs = ringSpecs[i];
    ctx.save();
    ctx.rotate(rs.rot);
    ctx.strokeStyle = rs.color;
    ctx.lineWidth = Math.max(1.6, radius * 0.055);
    ctx.globalAlpha = alpha * (isDim ? 0.36 : 0.78);
    ctx.beginPath();
    ctx.ellipse(0, 0, rs.rx, rs.ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting electron/spark bead
    if (!isDim) {
      const beadAng = t * (2.2 + i * 0.9) * speedMul + i * Math.PI;
      const bx = Math.cos(beadAng) * rs.rx;
      const by = Math.sin(beadAng) * rs.ry;
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = alpha * 0.95;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(2.2, radius * 0.075), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Morphing geometric Cat Ears + Whiskers ("极其猫")
  if (catAmt > 0.02) {
    ctx.save();
    ctx.globalAlpha = alpha * catAmt;
    const earLift = catAmt * radius * 0.62;
    const earSpread = radius * 0.42;

    for (const dir of [-1, 1]) {
      // Outer gold ear
      ctx.fillStyle = PALETTE.catGold;
      ctx.strokeStyle = '#FFF6D1';
      ctx.lineWidth = Math.max(1.5, radius * 0.045);
      ctx.beginPath();
      ctx.moveTo(dir * (earSpread * 0.32), -radius * 0.34);
      ctx.lineTo(dir * (earSpread * 1.05), -radius * 0.34 - earLift);
      ctx.lineTo(dir * (earSpread * 1.25), -radius * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner pink ear accent
      ctx.fillStyle = '#FF5C8A';
      ctx.beginPath();
      ctx.moveTo(dir * (earSpread * 0.46), -radius * 0.33);
      ctx.lineTo(dir * (earSpread * 0.96), -radius * 0.33 - earLift * 0.68);
      ctx.lineTo(dir * (earSpread * 1.08), -radius * 0.2);
      ctx.closePath();
      ctx.fill();

      // 3 sleek geometric whiskers
      ctx.strokeStyle = PALETTE.catCream;
      ctx.lineWidth = Math.max(1.5, radius * 0.042);
      ctx.lineCap = 'round';
      for (let w = -1; w <= 1; w++) {
        ctx.beginPath();
        ctx.moveTo(dir * radius * 0.48, w * radius * 0.13);
        ctx.lineTo(dir * (radius * (0.72 + 0.45 * catAmt)), w * radius * 0.24);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Core 4-pointed Astroid Spark Star
  const starR = radius * (isDim ? 0.68 : 0.84);
  const starInner = starR * (isTriumphant ? 0.28 : 0.24);
  traceAstroid(ctx, 0, 0, starR, starInner);
  const starGrad = ctx.createLinearGradient(-starR, -starR, starR, starR);
  starGrad.addColorStop(0, '#FFFFFF');
  starGrad.addColorStop(0.45, subColor);
  starGrad.addColorStop(1, primaryColor);
  ctx.fillStyle = starGrad;
  ctx.fill();

  ctx.strokeStyle = isDim ? 'rgba(220,230,245,0.4)' : '#FFFFFF';
  ctx.lineWidth = Math.max(1.2, radius * 0.032);
  ctx.stroke();

  // Crisp inner white specular star
  traceAstroid(ctx, 0, 0, starR * 0.42, starR * 0.1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();

  // Awkward sweat-drop / confusion tic
  if (isAwkward) {
    const dropY = -radius * 0.65 + Math.sin(t * 9) * 3;
    ctx.fillStyle = '#5AD2FF';
    ctx.beginPath();
    ctx.moveTo(radius * 0.56, dropY - 8);
    ctx.quadraticCurveTo(radius * 0.68, dropY + 4, radius * 0.56, dropY + 10);
    ctx.quadraticCurveTo(radius * 0.44, dropY + 4, radius * 0.56, dropY - 8);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function getRailYOffset(sceneIndex) {
  // Visual arc: steady baseline -> slight climb -> Scene 10 slump dip -> Scenes 11-16 atomic surge
  if (sceneIndex <= 5) return 0;
  if (sceneIndex <= 9) return -3 - (sceneIndex - 6) * 1.2;
  if (sceneIndex === 10) return 14; // Visible winter slump dip
  if (sceneIndex >= 11 && sceneIndex <= 16) {
    return 4 - (sceneIndex - 11) * 2.6;
  }
  return -9;
}

function timeToRailPoint(t) {
  const x0 = SAFE.left;
  const x1 = SAFE.right;
  const baseY = 58;
  const u = clamp(t / TOTAL_DURATION, 0, 1);
  const x = lerp(x0, x1, u);

  // Smooth curve through scene control points
  let yOff = 0;
  if (t >= 5 && t <= 101) {
    const f = (t - 5) / 6; // 0..16
    const idxA = clamp(Math.floor(f) + 1, 1, 16);
    const idxB = clamp(idxA + 1, 1, 17);
    const frac = f - Math.floor(f);
    const smoothFrac = frac * frac * (3 - 2 * frac);
    yOff = lerp(getRailYOffset(idxA), getRailYOffset(idxB), smoothFrac);
  } else if (t > 101) {
    yOff = getRailYOffset(17);
  }
  return { x, y: baseY + yOff };
}

export function drawTimelineRail(ctx, state, theme = 'dark', opts = {}) {
  const { alpha = 1 } = opts;
  if (alpha <= 0.01) return;

  const isLight = theme === 'light';
  const trackColor = isLight ? 'rgba(26, 34, 48, 0.16)' : 'rgba(220, 234, 255, 0.16)';
  const labelColor = isLight ? 'rgba(26, 34, 48, 0.65)' : 'rgba(220, 234, 255, 0.72)';

  ctx.save();
  ctx.globalAlpha = alpha;

  // Sample smooth baseline curve across timeline
  const samples = 120;
  ctx.strokeStyle = trackColor;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const st = (i / samples) * TOTAL_DURATION;
    const pt = timeToRailPoint(st);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  // Active progress ribbon up to state.t
  const activeSamples = Math.max(2, Math.round((clamp(state.t / TOTAL_DURATION, 0, 1)) * samples));
  const curAccent = state.scene?.accent || PALETTE.googleBlue;
  ctx.strokeStyle = curAccent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= activeSamples; i++) {
    const st = (i / samples) * state.t;
    const pt = timeToRailPoint(st);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  // 16 Scene Node Pips (Scenes 1..16)
  for (let i = 1; i <= 16; i++) {
    const sc = SCENES[i];
    const centerT = (sc.startSec + sc.endSec) * 0.5;
    const pt = timeToRailPoint(centerT);
    const reached = state.t >= sc.startSec;
    const isCurrent = state.sceneIndex === i;

    const pipR = isCurrent ? 7.5 : (reached ? 5.2 : 4);
    if (isCurrent) {
      drawGlowCircle(ctx, pt.x, pt.y, 18, sc.accent, 0.55);
    }

    ctx.fillStyle = reached ? sc.accent : (isLight ? '#D4CEBE' : '#1E283B');
    ctx.strokeStyle = isLight ? '#F4F1E8' : '#080C14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pipR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Live miniature Spark bead traveling along the rail
  const head = timeToRailPoint(state.t);
  drawGeminiSpark(ctx, head.x, head.y, 13, state.t, {
    mood: state.sceneIndex === 10 ? 'dimmed' : (state.sceneIndex === 16 ? 'cat' : 'triumphant'),
    accent: curAccent,
    secondary: state.sceneIndex >= 11 ? PALETTE.catCream : PALETTE.googleYellow,
    glowIntensity: 0.9,
    catProgress: state.sceneIndex === 16 ? 1 : 0,
    pulse: state.beatPulse,
  });

  // Compact bar/time readout on far right above safe zone edge (kept crisp, subtle)
  ctx.fillStyle = labelColor;
  ctx.font = `700 16px ${FONTS.mono}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `BAR ${state.bar.toFixed(1).padStart(4, '0')} · ${state.t.toFixed(1).padStart(5, '0')}s`,
    SAFE.right,
    30,
  );

  ctx.restore();
}
