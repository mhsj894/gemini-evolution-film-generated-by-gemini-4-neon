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
  drawSpectralBackdrop,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const S11_RNG = createRng('scene11-table-flip-v2');

// Deterministic electrical error sparks when split-flap jams
const JAM_SPARKS = Array.from({ length: 18 }, () => ({
  angle: S11_RNG.range(0, Math.PI * 2),
  dist: S11_RNG.range(30, 120),
  speed: S11_RNG.range(2.5, 6.0),
  phase: S11_RNG.range(0, Math.PI * 2),
  color: S11_RNG.chance(0.55) ? '#FF4D4D' : '#FFB830',
}));

// Deterministic split-flap shatter fragments transforming into Periodic Table cells
const FRAGMENT_LABELS = ['3.9', '4.0?', 'v4.x', '3.99', '.0', '3.8', '?', 'v4', '9', '4'];
const SHATTER_FRAGMENTS = Array.from({ length: 24 }, (_, idx) => ({
  label: FRAGMENT_LABELS[idx % FRAGMENT_LABELS.length],
  startDx: S11_RNG.range(-240, 240),
  startDy: S11_RNG.range(-120, 120),
  burstAngle: S11_RNG.range(0, Math.PI * 2),
  burstDist: S11_RNG.range(160, 420),
  spin: S11_RNG.range(-7, 7),
  w: S11_RNG.range(46, 86),
  h: S11_RNG.range(36, 58),
  targetRow: Math.floor((idx * 7) / 24),
  targetCol: (idx * 5) % 18,
}));

// Compact authentic 18x7 periodic table mask + 4 hero Gemini 4 elements
const HERO_CELLS = {
  '0,0': { sym: 'H', z: 1, color: '#FF2A85', alt: '#00F0FF' },
  '1,13': { sym: 'C', z: 6, color: '#E8F4FF', alt: '#7CC4FF' },
  '1,17': { sym: 'Ne', z: 10, color: '#FF4D1A', alt: '#FF8C24' },
  '2,17': { sym: 'Ar', z: 18, color: '#7B61FF', alt: '#5AD2FF' },
};

function isPeriodicSlot(row, col) {
  if (row === 0) return col === 0 || col === 17;
  if (row === 1 || row === 2) return col <= 1 || col >= 12;
  return true;
}

/**
 * Draw menacing dark rival monolith tower with dynamic inward creep or post-smash cracks/recoil.
 */
function drawRivalTower(ctx, x, y, w, h, opts) {
  const { name, badge, accent, tiltRad, crackP, isLeft } = opts;
  const cx = x + w * 0.5;
  const cy = y + h;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  ctx.translate(-cx, -cy);

  // Ominous glow silhouette
  fillRoundRect(ctx, x + (isLeft ? -10 : 10), y + 12, w, h, 10, 'rgba(0, 0, 0, 0.58)');
  fillRoundRect(ctx, x, y, w, h, 10, '#0B0F1A');
  strokeRoundRect(ctx, x, y, w, h, 10, crackP > 0 ? '#FFB830' : '#4A5568', crackP > 0 ? 2.5 : 2.2);

  // Top metallic crown bar
  fillRoundRect(ctx, x, y, w, 14, 6, crackP > 0 ? '#FFB830' : '#8B9BB4');

  // Vertical industrial fortress ribs
  ctx.strokeStyle = 'rgba(139, 155, 180, 0.14)';
  ctx.lineWidth = 2;
  for (let r = 1; r <= 3; r++) {
    const rx = x + (w * r) / 4;
    ctx.beginPath();
    ctx.moveTo(rx, y + 30);
    ctx.lineTo(rx, y + h - 24);
    ctx.stroke();
  }

  // Labels >= 24px
  drawFittedText(ctx, name, x + w * 0.5, y + 150, w - 30, {
    family: FONTS.sans, fontSize: 30, minSize: 24, maxLines: 2, weight: '800',
    color: '#DCE6F5', align: 'center', baseline: 'middle',
  });
  drawFittedText(ctx, badge, x + w * 0.5, y + 250, w - 28, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '700',
    color: accent, align: 'center', baseline: 'middle',
  });

  // Pressure arrow before smash; shockwave cracks after smash
  if (crackP <= 0.02) {
    const dir = isLeft ? 1 : -1;
    const ax = isLeft ? x + w - 42 : x + 42;
    const ay = y + 360;
    ctx.strokeStyle = '#FF4D4D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ax - dir * 32, ay);
    ctx.lineTo(ax, ay);
    ctx.lineTo(ax - dir * 14, ay - 12);
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - dir * 14, ay + 12);
    ctx.stroke();
  } else {
    // Jagged golden shockwave fracture lines on the inner face of the tower
    ctx.save();
    ctx.globalAlpha = clamp(crackP * 1.4, 0, 1);
    ctx.strokeStyle = '#FFB830';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    const edgeX = isLeft ? x + w : x;
    const dir = isLeft ? -1 : 1;
    const crackSeeds = [210, 320, 430];
    for (let k = 0; k < crackSeeds.length; k++) {
      const sy = y + crackSeeds[k];
      ctx.beginPath();
      ctx.moveTo(edgeX, sy);
      ctx.lineTo(edgeX + dir * 48, sy - 18);
      ctx.lineTo(edgeX + dir * 82, sy + 14);
      ctx.lineTo(edgeX + dir * 135, sy - 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw central giant industrial split-flap counter jamming at 3.9 -> 4.0?
 */
function drawSplitFlapCounter(ctx, cx, cy, localT, localBar, shakeX, shakeY) {
  const w = 620;
  const h = 300;
  const x = cx - w * 0.5 + shakeX;
  const y = cy - h * 0.5 + shakeY;

  ctx.save();
  // Heavy outer industrial chassis
  fillRoundRect(ctx, x, y, w, h, 18, '#121622');
  strokeRoundRect(ctx, x, y, w, h, 18, '#64748B', 3.5);

  // Corner industrial bolts
  const bolts = [
    [x + 20, y + 20], [x + w - 20, y + 20],
    [x + 20, y + h - 20], [x + w - 20, y + h - 20],
  ];
  ctx.fillStyle = '#475569';
  for (const [bx, by] of bolts) {
    ctx.beginPath();
    ctx.arc(bx, by, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Three split-flap digit windows: [3] [.] [9 / 4.0?]
  const jitter = Math.sin(localT * 36) * 0.045;
  const flicker = Math.sin(localT * 22) > 0.15;
  const leftChar = flicker ? '3' : '4';
  const rightChar = flicker ? '9' : '0?';

  const cards = [
    { cx: x + 150, text: leftChar, w: 148, tilt: -0.02 + jitter * 0.4, err: false },
    { cx: x + 286, text: '.', w: 64, tilt: 0, err: false },
    { cx: x + 448, text: rightChar, w: 186, tilt: 0.07 + jitter, err: true },
  ];

  for (const c of cards) {
    ctx.save();
    ctx.translate(c.cx, cy + shakeY);
    ctx.rotate(c.tilt);

    fillRoundRect(ctx, -c.w * 0.5, -104, c.w, 208, 12, '#07090F');
    strokeRoundRect(ctx, -c.w * 0.5, -104, c.w, 208, 12, c.err ? '#FF4D4D' : '#475569', c.err ? 3 : 2);

    // Split-flap horizontal hinge bar
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 116px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.err ? '#FF5E5E' : '#E2E8F0';
    ctx.fillText(c.text, 0, 6);

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-c.w * 0.5 + 4, -3, c.w - 8, 6);
    ctx.restore();
  }

  // Error sparks shooting out from jammed right flap
  for (const sp of JAM_SPARKS) {
    const p = (localT * sp.speed + sp.phase) % 1;
    const sx = x + 448 + Math.cos(sp.angle) * (40 + p * sp.dist);
    const sy = cy + shakeY + Math.sin(sp.angle) * (40 + p * sp.dist);
    ctx.fillStyle = sp.color;
    ctx.globalAlpha = 1 - p;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.5 * (1 - p) + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Jammed status label below counter (>= 24px)
  fillRoundRect(ctx, cx - 240 + shakeX, y + h + 18, 480, 48, 10, 'rgba(42, 14, 18, 0.92)');
  strokeRoundRect(ctx, cx - 240 + shakeX, y + h + 18, 480, 48, 10, '#FF4D4D', 2);
  drawFittedText(ctx, '3.9 → 4.0? 小数点数字内卷卡死', cx + shakeX, y + h + 42, 450, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '800',
    color: '#FF9E9E', align: 'center', baseline: 'middle',
  });

  ctx.restore();
}

/**
 * Draw the assembling glowing Periodic Table grid after the smash (localBar >= 1.38).
 */
function drawAssemblingPeriodicTable(ctx, cx, cy, assembleP, localT, beatPulse) {
  const tableW = 972;
  const tableH = 420;
  const x0 = cx - tableW * 0.5;
  const y0 = cy - tableH * 0.5;
  const cols = 18;
  const rows = 7;
  const gap = 5;
  const cellW = (tableW - gap * (cols - 1)) / cols;
  const cellH = (tableH - gap * (rows - 1)) / rows;

  ctx.save();
  // Soft golden cosmic halo behind periodic table
  drawGlowCircle(ctx, cx, cy, 460 * assembleP + 60, '#FFB830', 0.22 * assembleP);

  // Subtle glass framing plate around table
  ctx.globalAlpha = smoothstep(0.05, 0.45, assembleP);
  fillRoundRect(ctx, x0 - 24, y0 - 24, tableW + 48, tableH + 48, 16, 'rgba(8, 12, 24, 0.78)');
  strokeRoundRect(ctx, x0 - 24, y0 - 24, tableW + 48, tableH + 48, 16, 'rgba(255, 184, 48, 0.42)', 2);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!isPeriodicSlot(r, c)) continue;
      const key = `${r},${c}`;
      const hero = HERO_CELLS[key];
      const revealDelay = hero ? (c / 18) * 0.18 : (c / 18) * 0.32;
      const cellReveal = easeOutBack(clamp((assembleP - revealDelay) / 0.45, 0, 1));
      if (cellReveal <= 0.02) continue;

      const rx = x0 + c * (cellW + gap);
      const ry = y0 + r * (cellH + gap);
      const cellCx = rx + cellW * 0.5;
      const cellCy = ry + cellH * 0.5;

      // Magnetic fly-in offset from center explosion
      const flyOffX = (cx - cellCx) * (1 - easeOutCubic(clamp(assembleP * 1.4, 0, 1))) * 0.6;
      const flyOffY = (cy - cellCy) * (1 - easeOutCubic(clamp(assembleP * 1.4, 0, 1))) * 0.6;

      ctx.save();
      ctx.translate(cellCx + flyOffX, cellCy + flyOffY);
      ctx.scale(cellReveal, cellReveal);
      ctx.translate(-cellW * 0.5, -cellH * 0.5);

      if (!hero) {
        fillRoundRect(ctx, 0, 0, cellW, cellH, 5, 'rgba(24, 34, 58, 0.58)');
        strokeRoundRect(ctx, 0, 0, cellW, cellH, 5, 'rgba(148, 178, 224, 0.36)', 1.2);
      } else {
        drawGlowCircle(ctx, cellW * 0.5, cellH * 0.5, cellW * (0.9 + 0.25 * beatPulse), hero.color, 0.48);
        fillRoundRect(ctx, 0, 0, cellW, cellH, 6, 'rgba(10, 14, 26, 0.96)');
        strokeRoundRect(ctx, 0, 0, cellW, cellH, 6, hero.color, 2.6);

        ctx.fillStyle = hero.alt;
        ctx.font = `700 11px ${FONTS.mono}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(hero.z), 5, 4);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 18px ${FONTS.sans}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hero.sym, cellW * 0.5, cellH * 0.62);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const globalT = state.t;
  const accent = sc.accent || '#FFB830';

  const smashAt = 1.35;
  const smashed = localBar >= smashAt;
  const postSmash = Math.max(0, localBar - smashAt);

  drawSpectralBackdrop(ctx, {
    bg: '#06080E',
    accent,
    secondary: '#7B61FF',
    t: globalT,
    seed: 1101,
    intensity: smashed ? 1.35 : 0.9,
  });

  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '11',
    theme: 'dark',
    accent,
  });

  // 1. Flanking Rival Towers: creep inward in Bar 1, blasted back & cracked on Bar 2 smash!
  const creepP = clamp(localBar / smashAt, 0, 1);
  const recoilP = smashed ? easeOutCubic(clamp(postSmash / 0.42, 0, 1)) : 0;

  const leftTowerX = smashed
    ? lerp(225, 86, recoilP)
    : lerp(136, 225, easeInOutCubic(creepP));
  const rightTowerX = smashed
    ? lerp(1425, 1564, recoilP)
    : lerp(1514, 1425, easeInOutCubic(creepP));

  drawRivalTower(ctx, leftTowerX, 210, 270, 625, {
    name: 'GPT-6.1sol',
    badge: '还在卷版本号 6.1',
    accent: '#8B9BB4',
    tiltRad: smashed ? -0.065 * recoilP : 0.015 * creepP,
    crackP: recoilP,
    isLeft: true,
  });

  drawRivalTower(ctx, rightTowerX, 210, 270, 625, {
    name: 'Claude Opus 5.5',
    badge: '还在卷版本号 5.5',
    accent: '#8B9BB4',
    tiltRad: smashed ? 0.065 * recoilP : -0.015 * creepP,
    crackP: recoilP,
    isLeft: false,
  });

  // 2. Center Split-Flap Counter (Pre-smash) vs Shatter + Periodic Table (Post-smash)
  const centerX = W * 0.5;
  const centerY = 448;

  if (!smashed) {
    const jamIntensity = smoothstep(0.3, 1.35, localBar);
    const shakeX = Math.sin(localT * 42) * 5 * jamIntensity;
    const shakeY = Math.cos(localT * 37) * 4 * jamIntensity;
    drawSplitFlapCounter(ctx, centerX, centerY, localT, localBar, shakeX, shakeY);
  } else {
    // Rapid fade-out of shattered counter housing in first 0.14 bars
    const remnantAlpha = 1 - smoothstep(0, 0.14, postSmash);
    if (remnantAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = remnantAlpha;
      drawSplitFlapCounter(ctx, centerX, centerY, localT, localBar, 0, 0);
      ctx.restore();
    }

    // Expanding Golden Shockwave Rings at smash moment!
    if (postSmash < 0.85) {
      const sw = clamp(postSmash / 0.85, 0, 1);
      ctx.save();
      ctx.strokeStyle = '#FFB830';
      ctx.lineWidth = 8 * (1 - sw) + 1;
      ctx.globalAlpha = (1 - sw) * 0.9;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 90 + sw * 680, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4 * (1 - sw) + 1;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 45 + sw * 520, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Assembling Glowing Periodic Table Grid (fast magnetic snap so H/C/Ne/Ar all ignite cleanly in Bar 2)
    const assembleP = clamp((postSmash - 0.02) / 0.36, 0, 1);
    drawAssemblingPeriodicTable(ctx, centerX, 465, assembleP, localT, state.beatPulse);

    // Flying split-flap decimal fragments bursting outward (clamped cleanly inside stage y:205..865) then magnetically snapping into table
    if (postSmash < 0.85) {
      const burstP = easeOutCubic(clamp(postSmash / 0.28, 0, 1));
      const snapP = easeInOutCubic(clamp((postSmash - 0.22) / 0.55, 0, 1));
      const fragFade = 1 - smoothstep(0.55, 0.85, postSmash);
      const tableX0 = centerX - 972 * 0.5;
      const tableY0 = 465 - 420 * 0.5;

      ctx.save();
      ctx.globalAlpha = fragFade;
      for (const fr of SHATTER_FRAGMENTS) {
        const bx = clamp(centerX + fr.startDx + Math.cos(fr.burstAngle) * fr.burstDist * burstP, 385, 1535);
        const by = clamp(centerY + fr.startDy * 0.65 + Math.sin(fr.burstAngle) * (fr.burstDist * 0.55) * burstP, 215, 855);
        const tx = tableX0 + (fr.targetCol + 0.5) * (972 / 18);
        const ty = tableY0 + (fr.targetRow + 0.5) * (420 / 7);
        const fx = lerp(bx, tx, snapP);
        const fy = lerp(by, ty, snapP);

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(fr.spin * postSmash * (1 - snapP));
        const scF = lerp(1, 0.45, snapP);
        ctx.scale(scF, scF);

        fillRoundRect(ctx, -fr.w * 0.5, -fr.h * 0.5, fr.w, fr.h, 6, '#121622');
        strokeRoundRect(ctx, -fr.w * 0.5, -fr.h * 0.5, fr.w, fr.h, 6, '#FFB830', 2);
        ctx.fillStyle = '#FFE082';
        ctx.font = `800 22px ${FONTS.mono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fr.label, 0, 1);
        ctx.restore();
      }
      ctx.restore();
    }

    // Popping Golden Banner below Periodic Table (y = 752..810, strictly < 905)
    if (postSmash >= 0.15) {
      const banP = easeOutBack(clamp((postSmash - 0.15) / 0.25, 0, 1));
      ctx.save();
      ctx.translate(centerX, 765);
      ctx.scale(banP, banP);
      fillRoundRect(ctx, -330, -30, 660, 60, 30, 'rgba(18, 14, 8, 0.96)');
      strokeRoundRect(ctx, -330, -30, 660, 60, 30, '#FFB830', 3);
      drawFittedText(ctx, '掀翻牌桌！改用化学元素周期表区分特长', 0, 0, 620, {
        family: FONTS.sans, fontSize: 28, minSize: 24, maxLines: 1, weight: '800',
        color: '#FFE082', align: 'center', baseline: 'middle',
      });
      ctx.restore();
    }
  }

  // 3. Gemini Spark Meteor Smash Choreography
  let sparkX = centerX;
  let sparkY = 768;
  let sparkR = 44;
  let sparkMood = 'charging';

  if (localBar < 1.15) {
    // Charging up at bottom center
    const chargeU = clamp(localBar / 1.15, 0, 1);
    sparkY = lerp(790, 755, chargeU) + Math.sin(localT * 14) * 4;
    sparkR = lerp(38, 56, chargeU);
  } else if (localBar < 1.50) {
    // Blasting straight upward through the split-flap board at localBar = 1.35!
    const launchU = easeInOutCubic(clamp((localBar - 1.15) / 0.24, 0, 1));
    sparkY = lerp(755, centerY, launchU);
    sparkR = lerp(56, 62, launchU);
    sparkMood = 'triumphant';

    // Blazing meteor tail
    ctx.save();
    const tailGrad = ctx.createLinearGradient(sparkX, sparkY, sparkX, sparkY + 260);
    tailGrad.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
    tailGrad.addColorStop(1, 'rgba(255, 184, 48, 0)');
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sparkX, sparkY);
    ctx.lineTo(sparkX, Math.min(860, sparkY + 240));
    ctx.stroke();
    ctx.restore();
  } else if (localBar < 2.05) {
    // Hovering triumphantly over the newly assembled Periodic Table
    const hoverU = easeOutCubic(clamp((localBar - 1.50) / 0.40, 0, 1));
    sparkX = lerp(centerX, centerX + 260, hoverU);
    sparkY = lerp(centerY, 330, hoverU);
    sparkR = lerp(56, 46, hoverU);
    sparkMood = 'triumphant';
  } else {
    // Bar 3: Dash right into Scene 12 (18 Ar)
    const dashU = easeInOutCubic(clamp((localBar - 2.05) / 0.88, 0, 1));
    sparkX = lerp(centerX + 260, 1790, dashU);
    sparkY = lerp(330, 440, dashU) - Math.sin(dashU * Math.PI) * 50;
    sparkR = 46;
    sparkMood = 'triumphant';
  }

  drawGlowCircle(ctx, sparkX, sparkY, sparkR * 2.4, '#FFB830', 0.42);
  drawGeminiSpark(ctx, sparkX, sparkY, sparkR, globalT, {
    mood: sparkMood,
    accent: '#FFB830',
    secondary: '#FFE082',
    glowIntensity: 1.35,
    pulse: state.beatPulse,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2.0);
  if (localBar < 1.35) {
    return '眼看对手把版本号卷到 5.5 和 6.1，中央老式翻牌器卡在 3.9 和 4.0 之间彻底罢工。';
  }
  return '蓄满能量的四芒星撞碎牌面——谷歌直接掀翻牌桌：不按数字排队了，改用化学元素周期表！';
}
