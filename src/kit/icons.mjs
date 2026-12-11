/**
 * Bauhaus / Kurzgesagt geometric vector icon library.
 * Pure Canvas 2D vector paths, crisp strokes, bold highlights, deterministic motion.
 */

import { clamp } from '../beat/timeline.mjs';
import { roundRectPath, drawGlowCircle, FONTS } from './canvas.mjs';

const ELEMENT_CONFIGS = {
  H: {
    number: 1,
    symbol: 'H',
    name: 'Hydrogen',
    shells: [1],
    accent: '#FF2A85',
    secondary: '#00F0FF',
  },
  C: {
    number: 6,
    symbol: 'C',
    name: 'Carbon',
    shells: [2, 4],
    accent: '#F4F8FF',
    secondary: '#7CC4FF',
  },
  Ne: {
    number: 10,
    symbol: 'Ne',
    name: 'Neon',
    shells: [2, 8],
    accent: '#FF4D1A',
    secondary: '#FF9E2C',
  },
  Ar: {
    number: 18,
    symbol: 'Ar',
    name: 'Argon',
    shells: [2, 8, 8],
    accent: '#7B61FF',
    secondary: '#5AD2FF',
  },
};

function drawAstroid(ctx, cx, cy, rOuter, rInner = rOuter * 0.24) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - rOuter);
  ctx.quadraticCurveTo(cx + rInner * 0.65, cy - rInner * 0.65, cx + rOuter, cy);
  ctx.quadraticCurveTo(cx + rInner * 0.65, cy + rInner * 0.65, cx, cy + rOuter);
  ctx.quadraticCurveTo(cx - rInner * 0.65, cy + rInner * 0.65, cx - rOuter, cy);
  ctx.quadraticCurveTo(cx - rInner * 0.65, cy - rInner * 0.65, cx, cy - rOuter);
  ctx.closePath();
}

export function drawBanana(ctx, x, y, scale = 1, opts = {}) {
  const {
    variant = 'plain',
    glow = 0,
    rotation = 0,
    stroke = '#1A2230',
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);

  if (glow > 0) {
    drawGlowCircle(ctx, 0, 0, 110, '#FFE047', 0.35 * glow);
  }

  // Optional 3D figurine display box behind banana
  if (variant === 'box3d') {
    ctx.save();
    // Pedestal shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    roundRectPath(ctx, -68, 56, 136, 22, 6);
    ctx.fill();

    // Back translucent glass panel
    ctx.fillStyle = 'rgba(0, 212, 255, 0.14)';
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 3;
    roundRectPath(ctx, -64, -76, 128, 136, 10);
    ctx.fill();
    ctx.stroke();

    // Isometric bevel header
    ctx.fillStyle = '#FFE047';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, -64, -76, 128, 24, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#10131C';
    ctx.font = `700 13px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NANO FIG · 01', 0, -64);

    // Pedestal base
    ctx.fillStyle = '#1E283B';
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, -56, 44, 112, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Astronaut helmet dome behind banana
  if (variant === 'astronaut') {
    ctx.save();
    const domeGrad = ctx.createRadialGradient(-18, -28, 8, 0, -6, 78);
    domeGrad.addColorStop(0, 'rgba(210, 248, 255, 0.36)');
    domeGrad.addColorStop(0.7, 'rgba(0, 212, 255, 0.14)');
    domeGrad.addColorStop(1, 'rgba(0, 212, 255, 0.34)');
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = '#7CE8FF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -6, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Collar ring
    ctx.fillStyle = '#E6EEF8';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3.5;
    roundRectPath(ctx, -42, 46, 84, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EA4335';
    ctx.fillRect(-20, 51, 14, 8);
    ctx.fillStyle = '#4285F4';
    ctx.fillRect(6, 51, 14, 8);
    ctx.restore();
  }

  // Geometric Bauhaus banana crescent
  ctx.save();
  if (variant === 'box3d') ctx.translate(0, -4);
  ctx.beginPath();
  ctx.moveTo(-42, 28);
  ctx.bezierCurveTo(-18, 52, 42, 42, 46, -26);
  ctx.lineTo(54, -38);
  ctx.lineTo(42, -46);
  ctx.lineTo(32, -32);
  ctx.bezierCurveTo(22, 16, -12, 26, -34, 16);
  ctx.closePath();

  ctx.fillStyle = '#FFE047';
  ctx.fill();

  // Inner warm shadow crescent
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#F7AE1B';
  ctx.beginPath();
  ctx.moveTo(-44, 34);
  ctx.bezierCurveTo(-12, 54, 48, 42, 52, -12);
  ctx.lineTo(40, -12);
  ctx.bezierCurveTo(32, 26, -8, 36, -42, 24);
  ctx.closePath();
  ctx.fill();

  // Crisp highlight band
  ctx.strokeStyle = '#FFF9C4';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, 26);
  ctx.bezierCurveTo(4, 32, 28, 16, 34, -14);
  ctx.stroke();
  ctx.restore();

  // Bold outline
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Stem cap
  ctx.fillStyle = '#6B4E2E';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(41, -45);
  ctx.lineTo(53, -37);
  ctx.lineTo(56, -44);
  ctx.lineTo(44, -51);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shades variant
  if (variant === 'shades') {
    ctx.save();
    ctx.translate(22, -4);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#111622';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, -26, -9, 24, 15, 3);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 2, -9, 24, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-3, -5, 6, 4);

    // Glint stripes
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-20, 2);
    ctx.lineTo(-10, -6);
    ctx.moveTo(8, 2);
    ctx.lineTo(18, -6);
    ctx.stroke();
    ctx.restore();
  }

  // Astronaut visor reflection arc on top of dome
  if (variant === 'astronaut') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -6, 56, -Math.PI * 0.78, -Math.PI * 0.42);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

export function drawScissorsHand(ctx, x, y, scale = 1, opts = {}) {
  const {
    accent = '#4285F4',
    skin = '#F8D8B0',
    skinShadow = '#E2B480',
    stroke = '#1A2230',
    openAngle = 0.42,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const half = clamp(openAngle, 0.15, 0.65) * 0.55;

  // Background Bauhaus badge circle
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.16;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Index & Middle fingers in V-shape
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 10, -10);
    ctx.rotate(dir * half);
    ctx.fillStyle = skin;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    roundRectPath(ctx, -11, -68, 22, 68, 11);
    ctx.fill();
    ctx.stroke();

    // Fingernail / knuckle detail
    ctx.fillStyle = '#FFF2DF';
    roundRectPath(ctx, -6, -63, 12, 13, 5);
    ctx.fill();
    ctx.restore();
  }

  // Palm block
  ctx.fillStyle = skin;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  roundRectPath(ctx, -34, -14, 68, 62, 22);
  ctx.fill();
  ctx.stroke();

  // Folded ring & pinky capsules
  ctx.fillStyle = skinShadow;
  roundRectPath(ctx, 2, -8, 26, 28, 10);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, 14, 2, 22, 24, 9);
  ctx.fill();
  ctx.stroke();

  // Thumb crossing across palm
  ctx.save();
  ctx.translate(-18, 12);
  ctx.rotate(0.45);
  ctx.fillStyle = skin;
  roundRectPath(ctx, -11, -24, 22, 42, 11);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Wrist cuff
  ctx.fillStyle = accent;
  roundRectPath(ctx, -26, 44, 52, 18, 6);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawClapperboard(ctx, x, y, scale = 1, openAngle = 0.35, opts = {}) {
  const {
    accent = '#00D4FF',
    stripeAlt = '#FFE047',
    bodyColor = '#141B29',
    stroke = '#E8F4FF',
    hasSoundWave = true,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Main slate rectangle
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  roundRectPath(ctx, -72, -26, 144, 92, 10);
  ctx.fill();
  ctx.stroke();

  // Top fixed clap bar
  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, -72, -46, 144, 22, 5);
  ctx.fillStyle = '#1E283D';
  ctx.fill();
  ctx.clip();
  for (let i = -80; i < 160; i += 32) {
    ctx.fillStyle = i % 64 === 0 ? accent : stripeAlt;
    ctx.beginPath();
    ctx.moveTo(i, -46);
    ctx.lineTo(i + 16, -46);
    ctx.lineTo(i + 4, -24);
    ctx.lineTo(i - 12, -24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, -72, -46, 144, 22, 5);
  ctx.stroke();

  // Hinged upper clap arm
  ctx.save();
  ctx.translate(-68, -44);
  ctx.rotate(-clamp(openAngle, 0, 1.0));
  ctx.beginPath();
  roundRectPath(ctx, -4, -22, 144, 22, 5);
  ctx.fillStyle = '#1E283D';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = -16; i < 160; i += 32) {
    ctx.fillStyle = i % 64 === 0 ? stripeAlt : accent;
    ctx.beginPath();
    ctx.moveTo(i, -22);
    ctx.lineTo(i + 16, -22);
    ctx.lineTo(i + 28, 0);
    ctx.lineTo(i + 12, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, -4, -22, 144, 22, 5);
  ctx.stroke();

  // Hinge pivot dot
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(8, -10, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Slate internal geometric lines & soundwave bars
  ctx.strokeStyle = 'rgba(232, 244, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-54, -4);
  ctx.lineTo(54, -4);
  ctx.moveTo(-54, 44);
  ctx.lineTo(54, 44);
  ctx.stroke();

  if (hasSoundWave) {
    const bars = [14, 28, 38, 22, 34, 18, 26];
    const barW = 7;
    const gap = 6;
    const startX = -((bars.length * (barW + gap) - gap) * 0.5);
    for (let i = 0; i < bars.length; i++) {
      ctx.fillStyle = i % 2 === 0 ? accent : stripeAlt;
      const h = bars[i];
      roundRectPath(ctx, startX + i * (barW + gap), 20 - h * 0.5, barW, h, 3);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawGlasses(ctx, x, y, scale = 1, opts = {}) {
  const {
    accent = '#4285F4',
    stroke = '#1A2230',
    lensTint = 'rgba(66, 133, 244, 0.22)',
    scanLine = 0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle temple arms going back
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-76, -12);
  ctx.lineTo(-92, -30);
  ctx.moveTo(76, -12);
  ctx.lineTo(92, -30);
  ctx.stroke();

  // Left and right lenses
  for (const dir of [-1, 1]) {
    const lx = dir * 42;
    ctx.fillStyle = lensTint;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 5;
    roundRectPath(ctx, lx - 32, -22, 64, 44, 12);
    ctx.fill();
    ctx.stroke();

    // Diagonal glass specular gleam
    ctx.save();
    roundRectPath(ctx, lx - 30, -20, 60, 40, 10);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lx - 18, 22);
    ctx.lineTo(lx + 4, -22);
    ctx.moveTo(lx - 4, 22);
    ctx.lineTo(lx + 18, -22);
    ctx.stroke();

    if (scanLine > 0) {
      const sy = -16 + ((scanLine % 1) * 32);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lx - 28, sy);
      ctx.lineTo(lx + 28, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Bridge
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.quadraticCurveTo(0, -15, 10, -8);
  ctx.stroke();

  // Smart camera sensor dot on right frame corner
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(68, -14, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(67, -15, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawPixelGloveCursor(ctx, x, y, scale = 1, opts = {}) {
  const {
    fill = '#FFFFFF',
    stroke = '#10131C',
    accent = '#FFE047',
    clicking = false,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (clicking) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Crisp Bauhaus pixel-stepped pointer arrow (tip at 0,0)
  const pts = [
    [0, 0],
    [0, 58],
    [15, 44],
    [26, 66],
    [36, 61],
    [25, 39],
    [44, 39],
  ];

  // Hard offset shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(px + 5, py + 6);
    else ctx.lineTo(px + 5, py + 6);
  });
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Accent pixel dot
  ctx.fillStyle = accent;
  ctx.fillRect(10, 24, 8, 8);

  ctx.restore();
}

export function drawMagnifierCrawler(ctx, x, y, scale = 1, phase = 0, opts = {}) {
  const {
    accent = '#EA4335',
    secondary = '#4285F4',
    stroke = '#1A2230',
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // 4 articulated mechanical crawler legs
  const legDefs = [
    { side: -1, yOff: -12, ph: 0 },
    { side: -1, yOff: 12, ph: Math.PI },
    { side: 1, yOff: -12, ph: Math.PI },
    { side: 1, yOff: 12, ph: 0 },
  ];
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const leg of legDefs) {
    const stride = Math.sin(phase * Math.PI * 2 + leg.ph) * 8;
    const lift = Math.max(0, Math.cos(phase * Math.PI * 2 + leg.ph)) * 6;
    const sx = leg.side * 34;
    const sy = leg.yOff;
    const kx = leg.side * 56 + stride * 0.4;
    const ky = leg.yOff - 16 - lift;
    const fx = leg.side * 68 + stride;
    const fy = leg.yOff + 18 - lift * 0.5;

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(kx, ky, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Handle
  ctx.save();
  ctx.rotate(0.75);
  ctx.fillStyle = accent;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  roundRectPath(ctx, 34, -8, 38, 16, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Outer bezel ring
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lens glass + sweeping scanner
  ctx.fillStyle = 'rgba(66, 133, 244, 0.16)';
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.clip();
  const scanX = -26 + ((phase % 1) * 52);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(scanX, -28);
  ctx.lineTo(scanX, 28);
  ctx.stroke();

  // Reticle crosshair
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(10, 0);
  ctx.moveTo(0, -10);
  ctx.lineTo(0, 10);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawPelicanBike(ctx, x, y, scale = 1, drawProgress = 1, opts = {}) {
  const {
    accent = '#2DFF8F',
    secondary = '#00D4FF',
    wheelSpin = 0,
    strokeWidth = 3.5,
  } = opts;

  const p = clamp(drawProgress, 0, 1);
  if (p <= 0) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const wheelAlpha = clamp(p / 0.35, 0, 1);
  const frameAlpha = clamp((p - 0.18) / 0.35, 0, 1);
  const pelicanAlpha = clamp((p - 0.42) / 0.48, 0, 1);

  const rearX = -56;
  const frontX = 56;
  const wheelY = 30;
  const wheelR = 28;

  // Wheels + rotating spokes
  if (wheelAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = wheelAlpha;
    for (const wx of [rearX, frontX]) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = strokeWidth;
      ctx.beginPath();
      ctx.arc(wx, wheelY, wheelR, 0, Math.PI * 2 * wheelAlpha);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(45, 255, 143, 0.42)';
      ctx.lineWidth = 2;
      for (let s = 0; s < 6; s++) {
        const a = wheelSpin + (s * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(wx, wheelY);
        ctx.lineTo(wx + Math.cos(a) * (wheelR - 3), wheelY + Math.sin(a) * (wheelR - 3));
        ctx.stroke();
      }
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(wx, wheelY, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Bicycle frame, handlebars, seat, crank
  if (frameAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = frameAlpha;
    ctx.strokeStyle = secondary;
    ctx.lineWidth = strokeWidth;

    const crankX = -6;
    const crankY = 30;
    const seatX = -24;
    const seatY = -4;
    const headX = 34;
    const headY = -6;

    ctx.beginPath();
    // Rear triangle
    ctx.moveTo(rearX, wheelY);
    ctx.lineTo(crankX, crankY);
    ctx.lineTo(seatX, seatY);
    ctx.lineTo(rearX, wheelY);
    // Main diamond
    ctx.moveTo(seatX, seatY);
    ctx.lineTo(headX, headY);
    ctx.lineTo(crankX, crankY);
    // Fork + handlebar stem
    ctx.moveTo(frontX, wheelY);
    ctx.lineTo(headX, headY);
    ctx.lineTo(30, -22);
    ctx.lineTo(44, -22);
    // Seat post
    ctx.moveTo(seatX, seatY);
    ctx.lineTo(seatX - 4, seatY - 12);
    ctx.stroke();

    // Saddle
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(seatX - 15, seatY - 13);
    ctx.lineTo(seatX + 6, seatY - 13);
    ctx.stroke();

    // Crank pedal
    const pa = wheelSpin * 1.4;
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(crankX, crankY);
    ctx.lineTo(crankX + Math.cos(pa) * 14, crankY + Math.sin(pa) * 14);
    ctx.stroke();
    ctx.restore();
  }

  // Geometric Bauhaus Pelican riding the bike
  if (pelicanAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = pelicanAlpha;

    // Pelican body
    ctx.fillStyle = 'rgba(232, 248, 242, 0.16)';
    ctx.strokeStyle = '#E8FFF4';
    ctx.lineWidth = strokeWidth;
    ctx.beginPath();
    ctx.ellipse(-18, -26, 26, 17, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wing chevron reaching toward handlebar
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(8, -16);
    ctx.lineTo(38, -22);
    ctx.stroke();

    // Leg to pedal
    const pa = wheelSpin * 1.4;
    const px = -6 + Math.cos(pa) * 14;
    const py = 30 + Math.sin(pa) * 14;
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(-14, 10);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Neck & Head
    ctx.fillStyle = '#0A1016';
    ctx.strokeStyle = '#E8FFF4';
    ctx.lineWidth = strokeWidth;
    ctx.beginPath();
    ctx.moveTo(-6, -38);
    ctx.quadraticCurveTo(6, -54, 4, -66);
    ctx.arc(10, -66, 11, Math.PI, 0, false);
    ctx.quadraticCurveTo(18, -50, 4, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Iconic huge geometric pelican beak & gular pouch
    ctx.fillStyle = 'rgba(255, 224, 71, 0.28)';
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(20, -70);
    ctx.lineTo(68, -62);
    ctx.lineTo(20, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pouch arc under upper beak
    ctx.fillStyle = 'rgba(255, 136, 36, 0.35)';
    ctx.beginPath();
    ctx.moveTo(20, -58);
    ctx.lineTo(64, -62);
    ctx.quadraticCurveTo(46, -42, 18, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp eye
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(12, -68, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawAtomDiagram(ctx, x, y, radius, element = 'Ar', t = 0, opts = {}) {
  const cfg = ELEMENT_CONFIGS[element] || ELEMENT_CONFIGS.Ar;
  const {
    accent = cfg.accent,
    secondary = cfg.secondary,
    showLabel = false,
    shellOpacity = 0.45,
    electronScale = 1,
    nucleusGlow = 1,
  } = opts;

  ctx.save();
  ctx.translate(x, y);

  if (nucleusGlow > 0) {
    drawGlowCircle(ctx, 0, 0, radius * 1.15, accent, 0.24 * nucleusGlow);
  }

  const shells = cfg.shells;
  const shellCount = shells.length;
  const minR = radius * 0.38;
  const maxR = radius * 0.94;

  for (let s = 0; s < shellCount; s++) {
    const r = shellCount === 1
      ? radius * 0.78
      : minR + ((maxR - minR) * s) / (shellCount - 1);

    ctx.strokeStyle = accent;
    ctx.globalAlpha = shellOpacity;
    ctx.lineWidth = Math.max(1.6, radius * 0.018);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    const count = shells[s];
    const dir = s % 2 === 0 ? 1 : -1;
    const speed = dir * (1.25 - s * 0.25);

    for (let e = 0; e < count; e++) {
      const ang = (e / count) * Math.PI * 2 + t * speed + s * 0.4;
      const ex = Math.cos(ang) * r;
      const ey = Math.sin(ang) * r;
      const er = Math.max(3.2, radius * 0.052) * electronScale;

      drawGlowCircle(ctx, ex, ey, er * 2.4, secondary, 0.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Nucleus core
  const nucR = Math.max(8, radius * 0.17);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, nucR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-nucR * 0.25, -nucR * 0.25, nucR * 0.42, 0, Math.PI * 2);
  ctx.fill();

  if (showLabel) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.max(24, Math.round(radius * 0.28))}px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${cfg.number} ${cfg.symbol}`, 0, radius + 12);
  }

  ctx.restore();
}

export function drawGeminiCatBadge(ctx, x, y, scale = 1, t = 0, opts = {}) {
  const {
    accent = '#FFB830',
    secondary = '#FFE082',
    bg = '#0C101C',
    showLabel = true,
    pulse = 0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  drawGlowCircle(ctx, 0, 0, 120, accent, 0.28 + pulse * 0.14);

  // Outer geometric seal ring
  ctx.fillStyle = bg;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = secondary;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, 64, t * 0.4, t * 0.4 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cat ears rising from top arc of Spark
  ctx.fillStyle = accent;
  ctx.strokeStyle = '#FFF6D1';
  ctx.lineWidth = 2.5;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 12, -22);
    ctx.lineTo(dir * 32, -52);
    ctx.lineTo(dir * 38, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner ear triangle
    ctx.fillStyle = '#FF5C8A';
    ctx.beginPath();
    ctx.moveTo(dir * 17, -23);
    ctx.lineTo(dir * 29, -42);
    ctx.lineTo(dir * 32, -19);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
  }

  // Central Spark astroid star
  drawAstroid(ctx, 0, 2, 34 + pulse * 3, 10);
  const starGrad = ctx.createLinearGradient(-30, -30, 30, 30);
  starGrad.addColorStop(0, '#FFFFFF');
  starGrad.addColorStop(0.5, secondary);
  starGrad.addColorStop(1, accent);
  ctx.fillStyle = starGrad;
  ctx.fill();

  // 3 sleek whiskers on each side
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    for (let w = -1; w <= 1; w++) {
      ctx.beginPath();
      ctx.moveTo(dir * 26, 2 + w * 7);
      ctx.lineTo(dir * 52, w * 12);
      ctx.stroke();
    }
  }

  if (showLabel) {
    ctx.fillStyle = secondary;
    ctx.font = `700 24px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('极其猫', 0, 82);
  }

  ctx.restore();
}
