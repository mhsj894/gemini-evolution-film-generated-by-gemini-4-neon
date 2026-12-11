import {
  SCENES,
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
  FONTS,
  PALETTE,
  fillRoundRect,
  strokeRoundRect,
  drawSpectralBackdrop,
  drawVignette,
  drawGlowCircle,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawAtomDiagram, drawGeminiCatBadge } from '../kit/icons.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const OUTRO_RNG = createRng('outro-periodic-table-v2');

// Standard 90-cell 18x7 Periodic Table
const PERIODIC_ELEMENTS = [
  { z: 1, sym: 'H', row: 1, col: 1 },
  { z: 2, sym: 'He', row: 1, col: 18 },
  { z: 3, sym: 'Li', row: 2, col: 1 },
  { z: 4, sym: 'Be', row: 2, col: 2 },
  { z: 5, sym: 'B', row: 2, col: 13 },
  { z: 6, sym: 'C', row: 2, col: 14 },
  { z: 7, sym: 'N', row: 2, col: 15 },
  { z: 8, sym: 'O', row: 2, col: 16 },
  { z: 9, sym: 'F', row: 2, col: 17 },
  { z: 10, sym: 'Ne', row: 2, col: 18 },
  { z: 11, sym: 'Na', row: 3, col: 1 },
  { z: 12, sym: 'Mg', row: 3, col: 2 },
  { z: 13, sym: 'Al', row: 3, col: 13 },
  { z: 14, sym: 'Si', row: 3, col: 14 },
  { z: 15, sym: 'P', row: 3, col: 15 },
  { z: 16, sym: 'S', row: 3, col: 16 },
  { z: 17, sym: 'Cl', row: 3, col: 17 },
  { z: 18, sym: 'Ar', row: 3, col: 18 },
  ...[
    'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co',
    'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr',
  ].map((sym, idx) => ({ z: 19 + idx, sym, row: 4, col: idx + 1 })),
  ...[
    'Rb', 'Sr', 'Y', 'Zr', 'Nb', 'Mo', 'Tc', 'Ru', 'Rh',
    'Pd', 'Ag', 'Cd', 'In', 'Sn', 'Sb', 'Te', 'I', 'Xe',
  ].map((sym, idx) => ({ z: 37 + idx, sym, row: 5, col: idx + 1 })),
  ...[
    ['55', 'Cs'], ['56', 'Ba'], ['57-71', 'La*'], ['72', 'Hf'], ['73', 'Ta'], ['74', 'W'],
    ['75', 'Re'], ['76', 'Os'], ['77', 'Ir'], ['78', 'Pt'], ['79', 'Au'], ['80', 'Hg'],
    ['81', 'Tl'], ['82', 'Pb'], ['83', 'Bi'], ['84', 'Po'], ['85', 'At'], ['86', 'Rn'],
  ].map(([z, sym], idx) => ({ z, sym, row: 6, col: idx + 1 })),
  ...[
    ['87', 'Fr'], ['88', 'Ra'], ['89-103', 'Ac*'], ['104', 'Rf'], ['105', 'Db'], ['106', 'Sg'],
    ['107', 'Bh'], ['108', 'Hs'], ['109', 'Mt'], ['110', 'Ds'], ['111', 'Rg'], ['112', 'Cn'],
    ['113', 'Nh'], ['114', 'Fl'], ['115', 'Mc'], ['116', 'Lv'], ['117', 'Ts'], ['118', 'Og'],
  ].map(([z, sym], idx) => ({ z, sym, row: 7, col: idx + 1 })),
].map((el, idx) => ({
  ...el,
  breathPhase: OUTRO_RNG.range(0, Math.PI * 2),
  morphDelay: OUTRO_RNG.range(0, 0.35),
  originIdx: idx % 16,
}));

const HERO_ELEMENTS = {
  H: {
    name: 'Hydrogen',
    color: '#FF2A85',
    secondary: '#00F0FF',
    spotlightBar: 2.0,
    tag: '1 氢 · 极速行动',
  },
  C: {
    name: 'Carbon',
    color: '#E8F4FF',
    secondary: '#9ED8FF',
    spotlightBar: 2.75,
    tag: '6 碳 · 深度思考',
  },
  Ne: {
    name: 'Neon',
    color: '#FF4D1A',
    secondary: '#FF8C24',
    spotlightBar: 3.5,
    tag: '10 霓虹 · 颜值创意',
  },
  Ar: {
    name: 'Argon',
    color: '#7B61FF',
    secondary: '#5AD2FF',
    spotlightBar: 4.25,
    tag: '18 氩 · 超长输出',
  },
};

const COSMOS_STARS = Array.from({ length: 96 }, () => ({
  x: OUTRO_RNG.range(60, 1860),
  y: OUTRO_RNG.range(80, 900),
  r: OUTRO_RNG.range(0.8, 2.4),
  phase: OUTRO_RNG.range(0, Math.PI * 2),
}));

const ARC_STARDUST = Array.from({ length: 44 }, (_, i) => ({
  tFrac: i / 43,
  offsetX: OUTRO_RNG.range(-18, 18),
  offsetY: OUTRO_RNG.range(-22, 22),
  size: OUTRO_RNG.range(2.2, 5.5),
  twinklePhase: OUTRO_RNG.range(0, Math.PI * 2),
}));

// Table geometry inside safe bounds even at 1.035x push-in
const TABLE_X = 114;
const TABLE_Y = 176;
const TABLE_W = 1692;
const TABLE_H = 660;
const COLS = 18;
const ROWS = 7;
const GAP = 6;
const CELL_W = (TABLE_W - GAP * (COLS - 1)) / COLS;
const CELL_H = (TABLE_H - GAP * (ROWS - 1)) / ROWS;

function getCellRect(row, col) {
  return {
    x: TABLE_X + (col - 1) * (CELL_W + GAP),
    y: TABLE_Y + (row - 1) * (CELL_H + GAP),
    w: CELL_W,
    h: CELL_H,
  };
}

// 4x4 Evolution Matrix cell positions (Scenes 01..16)
function getMatrixRect(index0to15) {
  const col = index0to15 % 4;
  const row = Math.floor(index0to15 / 4);
  const mx = 230;
  const my = 184;
  const mw = 1460;
  const mh = 510;
  const gx = 20;
  const gy = 16;
  const cw = (mw - gx * 3) / 4;
  const ch = (mh - gy * 3) / 4;
  return {
    x: mx + col * (cw + gx),
    y: my + row * (ch + gy),
    w: cw,
    h: ch,
  };
}

const MOMENTUM_CURVE = [
  0.22, 0.42, 0.48, 0.54,
  0.59, 0.72, 0.78, 0.84,
  0.88, 0.20, // Scene 10 dramatic slump dip!
  0.68, 0.84, 0.91, 0.94,
  0.97, 1.0,
];

function drawEvolutionMatrix(ctx, localBar, pulse) {
  if (localBar >= 1.72) return;

  const enter = easeOutCubic(clamp(invLerp(0.0, 0.45, localBar), 0, 1));
  const dissolve = clamp(invLerp(1.0, 1.65, localBar), 0, 1);
  const alpha = enter * (1 - dissolve);
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Matrix header label
  drawHudChip(ctx, 230, 126, '01–16 成长历程一览 · 从不停改版本号到低谷翻盘', {
    theme: 'dark',
    accent: '#4285F4',
    maxWidth: 740,
  });

  // 4x4 Tiles for Scenes 01..16
  for (let i = 0; i < 16; i++) {
    const sc = SCENES[i + 1];
    if (!sc) continue;
    const rect = getMatrixRect(i);
    const isSlump = i === 9;
    const isPhase3 = i >= 10;

    // During dissolve, tiles shrink slightly & drift toward center
    const dScale = lerp(1, 0.78, easeInOutCubic(dissolve));
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(dScale, dScale);
    ctx.translate(-cx, -cy);

    const bg = isSlump
      ? 'rgba(20, 24, 34, 0.92)'
      : isPhase3
      ? 'rgba(18, 16, 38, 0.94)'
      : 'rgba(14, 20, 34, 0.92)';
    fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, bg);
    strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, sc.accent, isSlump ? 1.8 : 2.2);

    // Number badge + short label
    const numStr = String(i + 1).padStart(2, '0');
    drawFittedText(ctx, numStr, rect.x + 16, rect.y + 16, 60, {
      family: FONTS.mono,
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: sc.accent,
      align: 'left',
      baseline: 'top',
    });

    const shortName = (sc.label || '').replace(/^\d+\s*·\s*/, '');
    drawFittedText(ctx, shortName, rect.x + 68, rect.y + 17, rect.w - 86, {
      family: FONTS.sans,
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: isSlump ? '#94A3B8' : '#F4F8FF',
      align: 'left',
      baseline: 'top',
    });

    // Mini momentum indicator bar at bottom of tile
    const barW = rect.w - 32;
    const val = MOMENTUM_CURVE[i];
    fillRoundRect(ctx, rect.x + 16, rect.y + rect.h - 22, barW, 8, 4, 'rgba(255, 255, 255, 0.08)');
    fillRoundRect(ctx, rect.x + 16, rect.y + rect.h - 22, barW * val, 8, 4, sc.accent);

    ctx.restore();
  }

  // Bottom Performance & Momentum Trend Strip showing Scene 10 Dip & 11-16 Surge
  const gx = 230;
  const gy = 716;
  const gw = 1460;
  const gh = 142;

  fillRoundRect(ctx, gx, gy, gw, gh, 14, 'rgba(9, 13, 24, 0.94)');
  strokeRoundRect(ctx, gx, gy, gw, gh, 14, 'rgba(148, 175, 224, 0.35)', 2);

  drawFittedText(ctx, '实力变化趋势 (01 → 16)', gx + 24, gy + 24, 340, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#DCE8FF',
    align: 'left',
    baseline: 'middle',
  });

  // Draw polyline curve across 16 points
  const cx0 = gx + 380;
  const cw = gw - 420;
  const cyBot = gy + gh - 26;
  const cyTop = gy + 26;
  const pts = MOMENTUM_CURVE.map((v, i) => ({
    x: cx0 + (i / 15) * cw,
    y: lerp(cyBot, cyTop, v),
    accent: SCENES[i + 1]?.accent || '#FFB830',
  }));

  const drawLimit = clamp(invLerp(0.02, 0.50, localBar), 0.1, 1);
  const segCount = Math.floor(drawLimit * 15);

  ctx.save();
  const cGrad = ctx.createLinearGradient(cx0, 0, cx0 + cw, 0);
  cGrad.addColorStop(0, '#4285F4');
  cGrad.addColorStop(0.55, '#2DFF8F');
  cGrad.addColorStop(0.62, '#8B9BB4');
  cGrad.addColorStop(0.75, '#FFB830');
  cGrad.addColorStop(1, '#FF4D1A');

  ctx.strokeStyle = cGrad;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i <= segCount; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();

  // Plot node dots & highlight Scene 10 Dip
  for (let i = 0; i <= segCount; i++) {
    const p = pts[i];
    const isDip = i === 9;
    ctx.fillStyle = isDip ? '#94A3B8' : p.accent;
    ctx.beginPath();
    ctx.arc(p.x, p.y, isDip ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();

    if (isDip) {
      drawGlowCircle(ctx, p.x, p.y, 24, '#8B9BB4', 0.3);
      drawFittedText(ctx, '10 · 低谷', p.x, p.y - 24, 160, {
        family: FONTS.sans,
        fontSize: 24,
        minSize: 24,
        maxLines: 1,
        weight: '700',
        color: '#CBD5E1',
        align: 'center',
        baseline: 'bottom',
      });
    }
  }
  ctx.restore();

  ctx.restore();
}

function drawSpotlightCone(ctx, targetX, targetY, color, alpha, pulse) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const sourceX = clamp(lerp(targetX, 960, 0.35), 260, 1660);
  const sourceY = 60;
  const coneHalfW = 74 + pulse * 8;

  const coneGrad = ctx.createLinearGradient(sourceX, sourceY, targetX, targetY);
  coneGrad.addColorStop(0, 'rgba(255, 255, 255, 0.0)');
  coneGrad.addColorStop(0.25, color);
  coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0.02)');

  ctx.globalAlpha = alpha * 0.24;
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(sourceX - 10, sourceY);
  ctx.lineTo(sourceX + 10, sourceY);
  ctx.lineTo(targetX + coneHalfW, targetY + 28);
  ctx.lineTo(targetX - coneHalfW, targetY + 28);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function render(ctx, localT, state) {
  const globalT = state?.t ?? localT;
  const localBar = state?.localBar ?? localT / 2.0;
  const pulse = state?.beatPulse ?? 0;

  drawSpectralBackdrop(ctx, {
    bg: PALETTE.labBg,
    accent: '#FFB830',
    secondary: '#7B61FF',
    t: globalT,
    seed: 99,
  });

  // Starfield
  ctx.save();
  for (const s of COSMOS_STARS) {
    const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(localT * 1.8 + s.phase));
    ctx.fillStyle = `rgba(220, 234, 255, ${twinkle * 0.45})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Stage 1A: 4x4 Evolution Matrix (Bars 0..1.7)
  drawEvolutionMatrix(ctx, localBar, pulse);

  // Stage 1B..4: 18x7 Periodic Table fades/morphs in from localBar 1.0..1.85
  const tableReveal = smoothstep(1.0, 1.82, localBar);
  if (tableReveal > 0.01) {
    // Gentle camera push-in during Bars 2-5
    const pushIn = lerp(1.0, 1.034, smoothstep(2.0, 5.0, localBar));

    ctx.save();
    ctx.translate(960, 505);
    ctx.scale(pushIn, pushIn);
    ctx.translate(-960, -505);

    drawEraHeader(ctx, {
      era: '尾声 · 智能元素周期表',
      title: 'Gemini 4 · 智能元素周期表',
      number: '',
      theme: 'dark',
      accent: '#FFB830',
      alpha: tableReveal,
    });

    // Central open Periodic Table alcove (cols 3..12, rows 1..3)
    const wellX = TABLE_X + 2 * (CELL_W + GAP) + 18;
    const wellW = 10 * (CELL_W + GAP) - 36;
    ctx.save();
    ctx.globalAlpha = tableReveal;

    drawFittedText(
      ctx,
      'GEMINI 4 · 智能元素周期表',
      wellX + wellW * 0.42,
      TABLE_Y + 42,
      wellW * 0.72,
      {
        family: FONTS.sans,
        fontSize: 28,
        minSize: 24,
        maxLines: 1,
        weight: '800',
        color: '#FFE082',
        align: 'center',
        baseline: 'middle',
      }
    );

    drawFittedText(
      ctx,
      '已点亮四大元素：1 氢 · 6 碳 · 10 霓虹 · 18 氩',
      wellX + wellW * 0.42,
      TABLE_Y + 88,
      wellW * 0.74,
      {
        family: FONTS.sans,
        fontSize: 24,
        minSize: 24,
        maxLines: 1,
        weight: '600',
        color: 'rgba(216, 230, 255, 0.85)',
        align: 'center',
        baseline: 'middle',
      }
    );

    // Mini glowing "极其猫" Gemini Spark Seal in upper-right of alcove
    const catSealX = wellX + wellW - 74;
    const catSealY = TABLE_Y + 102;
    const sealBoost = localBar >= 5.0 ? 1.35 : 0.9;
    drawGlowCircle(ctx, catSealX, catSealY, 72 * sealBoost, '#FFB830', localBar >= 5.0 ? 0.34 : 0.18);
    drawGeminiCatBadge(ctx, catSealX, catSealY, 0.64, globalT, {
      accent: '#FFB830',
      showLabel: true,
      pulse,
    });
    ctx.restore();

    // Render all 90 standard cells of 18x7 Periodic Table
    for (const el of PERIODIC_ELEMENTS) {
      const targetRect = getCellRect(el.row, el.col);
      const originRect = getMatrixRect(el.originIdx);
      const morphP = easeOutCubic(clamp((localBar - 1.0 - el.morphDelay) / 0.65, 0, 1));
      const rx = lerp(originRect.x + originRect.w * 0.5 - targetRect.w * 0.5, targetRect.x, morphP);
      const ry = lerp(originRect.y + originRect.h * 0.5 - targetRect.h * 0.5, targetRect.y, morphP);
      const rect = { x: rx, y: ry, w: targetRect.w, h: targetRect.h };

      const hero = HERO_ELEMENTS[el.sym];
      const breath = 0.5 + 0.5 * Math.sin(localT * 2.1 + el.breathPhase);

      ctx.save();
      ctx.globalAlpha = tableReveal * clamp(morphP * 1.15, 0.1, 1);

      if (!hero) {
        // Clearly visible translucent dashed glass cells with authentic symbols & breathing glow
        const strokeAlpha = lerp(0.30, 0.54, breath);
        ctx.save();
        ctx.setLineDash([5, 4]);
        strokeRoundRect(
          ctx,
          rect.x,
          rect.y,
          rect.w,
          rect.h,
          7,
          `rgba(162, 194, 242, ${strokeAlpha})`,
          1.5
        );
        ctx.restore();

        fillRoundRect(
          ctx,
          rect.x + 1,
          rect.y + 1,
          rect.w - 2,
          rect.h - 2,
          6,
          `rgba(18, 28, 48, ${lerp(0.32, 0.48, breath)})`
        );

        ctx.font = `700 13px ${FONTS.mono}`;
        ctx.fillStyle = `rgba(186, 210, 245, ${lerp(0.55, 0.80, breath)})`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(el.z), rect.x + 7, rect.y + 6);

        ctx.font = `700 ${el.sym.length > 2 ? 18 : 22}px ${FONTS.sans}`;
        ctx.fillStyle = `rgba(222, 236, 255, ${lerp(0.62, 0.88, breath)})`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.sym, rect.x + rect.w * 0.5, rect.y + rect.h * 0.58);
      } else {
        // Faceted spectral gem cells: 1 H, 6 C, 10 Ne, 18 Ar
        const spotAge = localBar - hero.spotlightBar;
        const isLit = spotAge >= 0;
        const isHarmony = localBar >= 5.0;
        const spotIntensity = isHarmony
          ? 0.92 + pulse * 0.2
          : isLit
          ? 0.85 + Math.exp(-spotAge * 1.1) * 0.45
          : 0.28;

        const scaleBoost = isLit && spotAge < 0.75
          ? 1 + 0.09 * Math.sin(clamp(spotAge / 0.75, 0, 1) * Math.PI)
          : 1;

        const cx = rect.x + rect.w * 0.5;
        const cy = rect.y + rect.h * 0.5;

        // Volumetric spotlight beam during Bars 2-5
        if (isLit && localBar < 5.35) {
          const beamFade = 1 - smoothstep(4.85, 5.35, localBar);
          drawSpotlightCone(ctx, cx, cy, hero.color, beamFade, pulse);
        }

        drawGlowCircle(ctx, cx, cy, rect.w * (0.95 + spotIntensity * 0.5), hero.color, 0.25 + spotIntensity * 0.35);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scaleBoost, scaleBoost);
        ctx.translate(-cx, -cy);

        fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8, 'rgba(10, 14, 26, 0.94)');
        strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8, hero.color, isLit ? 3.2 : 2.0);

        drawAtomDiagram(ctx, cx, cy + 7, 23, el.sym, globalT, {
          accent: hero.color,
          secondary: hero.secondary,
          nucleusGlow: isLit ? 1.1 : 0.5,
        });

        ctx.font = `700 13px ${FONTS.mono}`;
        ctx.fillStyle = hero.secondary;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(el.z), rect.x + 7, rect.y + 6);

        ctx.font = `800 17px ${FONTS.sans}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(el.sym, rect.x + rect.w - 7, rect.y + 5);
        ctx.restore();
      }

      ctx.restore();
    }

    // Bars 2..5: Sequential trait pill in central alcove pointing to currently lit gem
    if (localBar >= 2.0 && localBar < 5.35) {
      const litOrder = ['H', 'C', 'Ne', 'Ar']
        .map((sym) => ({ sym, ...HERO_ELEMENTS[sym] }))
        .filter((item) => localBar >= item.spotlightBar)
        .sort((a, b) => b.spotlightBar - a.spotlightBar);

      if (litOrder.length > 0) {
        const active = litOrder[0];
        const age = localBar - active.spotlightBar;
        const pop = easeOutBack(clamp(age / 0.35, 0, 1));
        const fadeOut = 1 - smoothstep(4.9, 5.35, localBar);
        const elObj = PERIODIC_ELEMENTS.find((e) => e.sym === active.sym);

        if (elObj && fadeOut > 0.02) {
          const targetRect = getCellRect(elObj.row, elObj.col);
          const pillX = wellX + wellW * 0.42;
          const pillY = TABLE_Y + 186;

          ctx.save();
          ctx.globalAlpha = fadeOut;
          ctx.strokeStyle = active.color;
          ctx.lineWidth = 2.2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(pillX, pillY);
          ctx.lineTo(targetRect.x + targetRect.w * 0.5, targetRect.y + targetRect.h * 0.5);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.translate(pillX, pillY);
          ctx.scale(pop, pop);
          drawHudChip(ctx, 0, -24, active.tag, {
            align: 'center',
            theme: 'dark',
            accent: active.color,
            bg: 'rgba(8, 12, 22, 0.96)',
            maxWidth: 420,
          });
          ctx.restore();
        }
      }
    }

    // Bars 5..7.5: 4-Element Harmony Trait Row in central alcove
    if (localBar >= 5.0 && localBar < 8.8) {
      const hAlpha = smoothstep(5.0, 5.5, localBar) * (1 - smoothstep(8.2, 8.8, localBar));
      if (hAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = hAlpha;
        drawHudChip(ctx, wellX + wellW * 0.42, TABLE_Y + 162, '1 氢 极速 · 6 碳 深度 · 10 霓虹 创意 · 18 氩 长输出', {
          align: 'center',
          theme: 'dark',
          accent: '#FFB830',
          bg: 'rgba(14, 16, 28, 0.94)',
          maxWidth: 680,
        });
        ctx.restore();
      }
    }

    // Bars 7.5..9.0: Golden Cat-Eared Spark launches from 1 H across Periodic Table into deep space
    if (localBar >= 7.5) {
      const hRect = getCellRect(1, 1);
      const startX = hRect.x + hRect.w * 0.5;
      const startY = hRect.y + hRect.h * 0.5;
      const endX = 1835;
      const endY = 148;
      const flyP = easeInOutCubic(clamp(invLerp(7.5, 8.85, localBar), 0, 1));
      const ctrlX = 960;
      const ctrlY = 72;

      const sampleArc = (tp) => ({
        x: (1 - tp) * (1 - tp) * startX + 2 * (1 - tp) * tp * ctrlX + tp * tp * endX,
        y: (1 - tp) * (1 - tp) * startY + 2 * (1 - tp) * tp * ctrlY + tp * tp * endY,
      });

      const cur = sampleArc(flyP);

      // Luminous golden stardust trajectory arc
      ctx.save();
      const trailGrad = ctx.createLinearGradient(startX, startY, cur.x, cur.y);
      trailGrad.addColorStop(0, 'rgba(255, 184, 48, 0.16)');
      trailGrad.addColorStop(0.5, 'rgba(255, 224, 130, 0.72)');
      trailGrad.addColorStop(1, '#FFFFFF');
      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const pt = sampleArc((i / 32) * flyP);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      // Golden stardust motes along wake
      for (const sd of ARC_STARDUST) {
        if (sd.tFrac > flyP) break;
        const pt = sampleArc(sd.tFrac);
        const age = flyP - sd.tFrac;
        const mAlpha = clamp(1 - age * 1.15, 0.18, 0.95) * (0.65 + 0.35 * Math.sin(globalT * 6 + sd.twinklePhase));
        ctx.fillStyle = `rgba(255, 224, 130, ${mAlpha})`;
        ctx.beginPath();
        ctx.arc(pt.x + sd.offsetX * age, pt.y + sd.offsetY * age, sd.size * (1 - age * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const sparkAlpha = 1 - smoothstep(8.7, 9.0, localBar);
      if (sparkAlpha > 0.02) {
        drawGlowCircle(ctx, cur.x, cur.y, 78, '#FFB830', 0.48 * sparkAlpha);
        drawGeminiSpark(ctx, cur.x, cur.y, lerp(30, 42, Math.sin(flyP * Math.PI)), globalT, {
          mood: 'cat',
          catProgress: 1,
          accent: '#FFB830',
          secondary: '#FFE082',
          glowIntensity: 1.35,
          alpha: sparkAlpha,
          pulse,
        });
      }
    }

    ctx.restore(); // end pushIn camera transform
  }

  // Bottom elevation caption (safely above y=930 subtitle band)
  if (localBar >= 5.0) {
    const bannerAlpha = smoothstep(5.0, 5.6, localBar);
    ctx.save();
    ctx.globalAlpha = bannerAlpha;
    drawFittedText(
      ctx,
      '从 1.0 到元素周期表 · 属于 AI 的下一颗新元素，正在路上',
      W * 0.5,
      882,
      1420,
      {
        family: FONTS.sans,
        fontSize: 26,
        minSize: 24,
        maxLines: 1,
        weight: '700',
        color: 'rgba(255, 224, 130, 0.90)',
        align: 'center',
        baseline: 'middle',
      }
    );
    ctx.restore();
  }

  drawVignette(ctx, 0.28);
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? localT / 2.0;
  if (localBar < 2.0) {
    return '从 1.0 到 3.8，大模型在版本号里卷了三年，也曾被对手抢尽风头。';
  }
  if (localBar < 5.0) {
    return '1 H 敏捷 · 6 C 深度 · 10 Ne 创意 · 18 Ar 破界——四元素军团重新定义智能。';
  }
  if (localBar < 7.5) {
    return '而当 Gemini 4 掏出元素周期表，这只备受喜爱的「极其猫」，终于开启了属于自己的新纪元。';
  }
  return '';
}
