import {
  clamp,
  lerp,
  smoothstep,
  easeOutCubic,
  easeInCubic,
  easeInOutCubic,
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
  drawVignette,
  drawGlowCircle,
  fitText,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawBanana } from '../kit/icons.mjs';
import { drawEraHeader } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const S08_RNG = createRng('scene08-nano-banana-v2');

// Deterministic space stars for Panel 3 (Astronaut Helmet)
const SPACE_STARS = Array.from({ length: 34 }, () => ({
  rx: S08_RNG.range(0.06, 0.94),
  ry: S08_RNG.range(0.08, 0.92),
  r: S08_RNG.range(1.2, 3.0),
  phase: S08_RNG.range(0, Math.PI * 2),
  twinkle: S08_RNG.chance(0.45),
}));

// Deterministic terminal lines for Scene 09 dark backdrop peek under dragged window
const TERMINAL_SNIPPETS = [
  '$ agy exec --agent computer-use --target nano-banana',
  '[ok] viewport captured: 1920x1080 @ 120bpm',
  '[action] move_cursor(1748, 191) -> click_and_drag(-1650, +38)',
  '[status] handing off canvas to GEMINI 3 // ANTIGRAVITY CLI...',
  '> pelican_on_bicycle.svg --render-mode=phosphor-vector',
];

const PANELS = [
  {
    id: 0,
    num: '01',
    label: '01 · 原始香蕉',
    sub: '锁定原本模样',
    tag: '基准原图 · 01',
    bg: '#FFFDF2',
    dotColor: 'rgba(18, 20, 24, 0.06)',
    pillBg: '#121418',
    pillText: '#FFE047',
    subColor: '#1A2230',
    variant: 'plain',
    popAt: 0.15,
  },
  {
    id: 1,
    num: '02',
    label: '02 · 戴像素墨镜',
    sub: '换风格不跑偏',
    tag: '墨镜换装 · 02',
    bg: '#7CE8FF',
    dotColor: 'rgba(18, 20, 24, 0.08)',
    pillBg: '#121418',
    pillText: '#7CE8FF',
    subColor: '#121418',
    variant: 'shades',
    popAt: 0.65,
  },
  {
    id: 2,
    num: '03',
    label: '03 · 太空宇航员',
    sub: '戴头盔依然认得出',
    tag: '太空换景 · 03',
    bg: '#161B36',
    dotColor: 'rgba(124, 232, 255, 0.10)',
    pillBg: '#FFE047',
    pillText: '#121418',
    subColor: '#DCE8FF',
    variant: 'astronaut',
    popAt: 1.15,
  },
  {
    id: 3,
    num: '04',
    label: '04 · 3D 收藏手办',
    sub: '秒变亚克力手办盒',
    tag: '立体手办 · 04',
    bg: '#9BF6D8',
    dotColor: 'rgba(18, 20, 24, 0.08)',
    pillBg: '#FF4D6D',
    pillText: '#FFFFFF',
    subColor: '#121418',
    variant: 'box3d',
    popAt: 1.60,
  },
];

/**
 * Draw crisp Ben-Day pop halftone dot grid inside a clipped rect.
 */
function drawBenDayDots(ctx, x, y, w, h, step = 28, r = 2.4, color = 'rgba(18, 20, 24, 0.08)') {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = color;
  const cols = Math.ceil(w / step) + 1;
  const rows = Math.ceil(h / step) + 1;
  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * (step * 0.5);
    const cy = y + row * step;
    for (let col = -1; col < cols; col++) {
      const cx = x + col * step + offset;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draw comic pop starburst rays behind a newly flashed panel.
 */
function drawPopStarburst(ctx, cx, cy, rInner, rOuter, spikes, color, alpha, rot = 0) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  const total = spikes * 2;
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2;
    const rad = i % 2 === 0 ? rOuter : rInner;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw underlying Scene 09 dark terminal grid revealed during Bar 3 drag-off.
 */
function drawTerminalUnderlay(ctx, localT, revealMix) {
  ctx.save();
  ctx.fillStyle = PALETTE.terminalBg;
  ctx.fillRect(0, 0, W, H);

  drawGlowCircle(ctx, 1320, 480, 620, PALETTE.phosphor, 0.11 * revealMix);
  drawGrid(ctx, {
    step: 52,
    majorEvery: 4,
    color: 'rgba(45, 255, 143, 0.055)',
    majorColor: 'rgba(45, 255, 143, 0.14)',
  });

  // Preview terminal card sitting underneath the dragged window
  const tx = 220;
  const ty = 220;
  const tw = 1480;
  const th = 580;
  ctx.globalAlpha = clamp(revealMix * 1.15, 0, 1);
  fillRoundRect(ctx, tx, ty, tw, th, 16, 'rgba(8, 14, 20, 0.92)');
  strokeRoundRect(ctx, tx, ty, tw, th, 16, PALETTE.phosphor, 2.5);

  // Terminal header strip
  fillRoundRect(ctx, tx, ty, tw, 44, 16, 'rgba(45, 255, 143, 0.14)');
  drawFittedText(ctx, 'Antigravity 工作台 · 下一幕即将开启', tx + 24, ty + 22, 800, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: PALETTE.phosphor,
    align: 'left',
    baseline: 'middle',
  });

  // Terminal log lines
  for (let i = 0; i < TERMINAL_SNIPPETS.length; i++) {
    ctx.fillStyle = i === TERMINAL_SNIPPETS.length - 1 ? '#FFE047' : '#2DFF8F';
    ctx.font = `600 24px ${FONTS.mono}`;
    ctx.fillText(TERMINAL_SNIPPETS[i], tx + 38, ty + 104 + i * 54);
  }

  // Blinking deterministic cursor block
  const blink = Math.floor(localT * 4) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.phosphor;
    ctx.fillRect(tx + 38, ty + 388, 18, 30);
  }

  drawFittedText(ctx, '下一幕 · AI 自己组队干活的时代来了', tx + 38, ty + 470, 900, {
    family: FONTS.sans,
    fontSize: 32,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#E8FFF4',
    align: 'left',
    baseline: 'middle',
  });

  drawVignette(ctx, 0.42);
  ctx.restore();
}

/**
 * Draw crisp Bauhaus pixel white-glove cursor (pointing or grabbing).
 */
function drawPixelWhiteGlove(ctx, x, y, scale, grabbing, clickAge) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Expanding click ripple rings right at grab point
  if (clickAge >= 0 && clickAge < 0.7) {
    const rp = clamp(clickAge / 0.7, 0, 1);
    ctx.save();
    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 4 * (1 - rp) + 1;
    ctx.globalAlpha = 1 - rp;
    ctx.beginPath();
    ctx.arc(0, 0, 16 + rp * 64, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2.5 * (1 - rp) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, 8 + rp * 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Offset drop shadow
  ctx.save();
  ctx.translate(6, 7);
  ctx.fillStyle = 'rgba(18, 20, 24, 0.42)';
  if (!grabbing) {
    roundRectPath(ctx, -18, -2, 38, 44, 10);
    ctx.fill();
  } else {
    roundRectPath(ctx, -22, -4, 44, 38, 12);
    ctx.fill();
  }
  ctx.restore();

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#121418';
  ctx.lineWidth = 4;

  if (!grabbing) {
    // Pointing pixel-Bauhaus white glove (tip near 0,0)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(6, 18);
    // Index -> Middle -> Ring -> Pinky stepped knuckles
    ctx.lineTo(15, 18);
    ctx.lineTo(15, 22);
    ctx.lineTo(24, 22);
    ctx.lineTo(24, 26);
    ctx.lineTo(31, 26);
    ctx.lineTo(31, 46);
    ctx.lineTo(22, 54);
    ctx.lineTo(-10, 54);
    ctx.lineTo(-22, 34);
    ctx.lineTo(-22, 24);
    ctx.lineTo(-14, 24);
    ctx.lineTo(-6, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Closed grabbing white glove gripping the window bar
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, -22, -4, 44, 38, 11);
    ctx.fill();
    ctx.stroke();

    // Knuckle crease lines
    ctx.strokeStyle = '#121418';
    ctx.lineWidth = 3;
    for (const kx of [-8, 3, 14]) {
      ctx.beginPath();
      ctx.moveTo(kx, -2);
      ctx.lineTo(kx, 14);
      ctx.stroke();
    }
    // Thumb wrap
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, -28, 10, 18, 14, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Wrist cuff with pop cyan stripe
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#121418';
  ctx.lineWidth = 4;
  roundRectPath(ctx, -14, grabbing ? 34 : 52, 38, 14, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#00D4FF';
  ctx.fillRect(-8, grabbing ? 38 : 56, 26, 6);

  // Floating "AI 自主控屏 · 会看屏点鼠标" pill tag to the LEFT of glove so it never clips at right edge
  const gloveTag = 'AI 自主控屏 · 会看屏点鼠标';
  const tagLayout = fitText(ctx, gloveTag, 420, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
  });
  const tagW = tagLayout.maxLineWidth + 28;
  const tagX = -tagW - 34;
  const tagY = 8;
  fillRoundRect(ctx, tagX, tagY, tagW, 44, 8, '#121418');
  strokeRoundRect(ctx, tagX, tagY, tagW, 44, 8, '#FFE047', 2.5);
  ctx.fillStyle = '#FFE047';
  ctx.font = tagLayout.font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagLayout.lines[0], tagX + 14, tagY + 22);

  ctx.restore();
}

/**
 * Draw one of the 4 Bauhaus Pop Quad cards sharing exact banana baseline geometry.
 */
function drawQuadPanel(ctx, panel, x, y, w, h, localBar, localT, globalT, beatPulse) {
  const age = localBar - panel.popAt;
  const popped = age >= 0;
  const popP = popped ? easeOutBack(clamp(age / 0.28, 0, 1)) : 0;
  const activeFlash = popped && age < 0.42 ? 1 - smoothstep(0, 0.42, age) : 0;

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  ctx.save();

  if (!popped) {
    // Crisp Bauhaus standby blueprint wireframe card before shutter flash hits
    fillRoundRect(ctx, x, y, w, h, 14, 'rgba(255, 253, 242, 0.42)');
    ctx.save();
    ctx.setLineDash([10, 8]);
    strokeRoundRect(ctx, x, y, w, h, 14, 'rgba(18, 20, 24, 0.45)', 3);
    ctx.restore();

    drawFittedText(ctx, panel.label, x + 28, y + 36, w - 56, {
      family: FONTS.sans,
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: 'rgba(18, 20, 24, 0.55)',
      align: 'left',
      baseline: 'middle',
    });

    // Faint ghost guide silhouette so 2x2 grid reads clearly
    ctx.globalAlpha = 0.22;
    drawBanana(ctx, x + w * 0.62, y + h * 0.56, 1.42, {
      variant: 'plain',
      glow: 0,
      stroke: 'rgba(18, 20, 24, 0.5)',
    });
    ctx.restore();
    return;
  }

  // Elastic pop scale around card center
  const cardScale = lerp(0.84, 1.0, popP) + activeFlash * 0.03;
  ctx.translate(cx, cy);
  ctx.scale(cardScale, cardScale);
  ctx.translate(-cx, -cy);

  // Hard 4px comic offset shadow
  fillRoundRect(ctx, x + 8, y + 8, w, h, 14, '#121418');

  // Card surface
  fillRoundRect(ctx, x, y, w, h, 14, panel.bg);
  drawBenDayDots(ctx, x, y, w, h, 26, 2.3, panel.dotColor);

  // Panel-specific atmospheric details clipped cleanly inside card
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.clip();

  if (panel.id === 0) {
    // Bauhaus registration crosshairs behind plain banana
    ctx.strokeStyle = 'rgba(18, 20, 24, 0.14)';
    ctx.lineWidth = 2;
    const bx = x + w * 0.62;
    const by = y + h * 0.56;
    ctx.beginPath();
    ctx.arc(bx, by, 108, 0, Math.PI * 2);
    ctx.moveTo(bx - 130, by);
    ctx.lineTo(bx + 130, by);
    ctx.moveTo(bx, by - 125);
    ctx.lineTo(bx, by + 125);
    ctx.stroke();
  } else if (panel.id === 1) {
    // Comic radial speed stripes for Sunglasses Banana
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 4;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.45 + k * 46, y - 10);
      ctx.lineTo(x + w * 0.34 + k * 46, y + h + 10);
      ctx.stroke();
    }
  } else if (panel.id === 2) {
    // Cosmic stars & orbital ring inside deep indigo card
    for (const st of SPACE_STARS) {
      const tw = st.twinkle ? (0.45 + 0.55 * Math.sin(localT * 3.5 + st.phase)) : 0.7;
      ctx.fillStyle = `rgba(220, 242, 255, ${tw})`;
      ctx.beginPath();
      ctx.arc(x + st.rx * w, y + st.ry * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.32)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(x + w * 0.62, y + h * 0.56, 136, 46, -0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (panel.id === 3) {
    // Coral pop diagonal corner stripe + golden glow behind collector box
    ctx.fillStyle = 'rgba(255, 77, 109, 0.18)';
    ctx.beginPath();
    ctx.moveTo(x + w - 210, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + 210);
    ctx.closePath();
    ctx.fill();
  }

  // Pop starburst behind banana on shutter impact
  if (activeFlash > 0.02) {
    drawPopStarburst(
      ctx,
      x + w * 0.62,
      y + h * 0.56,
      88,
      152 + activeFlash * 35,
      12,
      panel.id === 2 ? '#00D4FF' : '#FFFFFF',
      activeFlash * 0.85,
      age * 1.4
    );
  }

  // EXACT SAME geometric banana arc silhouette across all 4 panels!
  const bx = x + w * 0.62;
  const by = y + h * 0.57;
  drawBanana(ctx, bx, by, 1.42, {
    variant: panel.variant,
    glow: panel.id >= 2 ? 0.65 + beatPulse * 0.25 : 0,
    stroke: '#121418',
  });

  // Panel 4 extra collector box polish: "NANO BANANA · 1/7" plaque + pedestal engraving + animated acrylic sheen sweep
  if (panel.id === 3) {
    // Crisp collector box label on top header
    fillRoundRect(ctx, bx - 90, by - 114, 180, 30, 6, '#FFE047');
    strokeRoundRect(ctx, bx - 90, by - 114, 180, 30, 6, '#121418', 2.5);
    ctx.fillStyle = '#121418';
    ctx.font = `800 15px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NANO BANANA · 1/7', bx, by - 99);

    // Pedestal nameplate text
    ctx.fillStyle = '#FFE047';
    ctx.font = `700 14px ${FONTS.sans}`;
    ctx.fillText('1/7 限量收藏版', bx, by + 75);

    // Animated specular glass sheen sweep across the acrylic box
    const sweepP = ((localT - 3.2) * 0.75) % 1.4;
    if (localBar >= 1.6) {
      const sx = bx - 140 + clamp(sweepP, 0, 1.4) * 240;
      ctx.save();
      roundRectPath(ctx, bx - 91, by - 110, 182, 194, 12);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.moveTo(sx, by - 120);
      ctx.lineTo(sx + 34, by - 120);
      ctx.lineTo(sx - 24, by + 95);
      ctx.lineTo(sx - 58, by + 95);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore(); // end panel clip

  // Bold 4px Bauhaus border
  strokeRoundRect(ctx, x, y, w, h, 14, '#121418', 4);

  // Top-left panel pill badge (>= 24px)
  const pillLayout = fitText(ctx, panel.label, 340, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
  });
  const pillW = pillLayout.maxLineWidth + 32;
  fillRoundRect(ctx, x + 20, y + 18, pillW, 44, 10, panel.pillBg);
  strokeRoundRect(ctx, x + 20, y + 18, pillW, 44, 10, '#121418', 2.5);
  ctx.fillStyle = panel.pillText;
  ctx.font = pillLayout.font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillLayout.lines[0], x + 36, y + 40);

  // Left-side descriptor & consistency readout (>= 24px Chinese)
  drawFittedText(ctx, panel.sub, x + 24, y + 96, w * 0.40, {
    family: FONTS.sans,
    fontSize: 26,
    minSize: 24,
    maxLines: 2,
    weight: '800',
    color: panel.subColor,
    align: 'left',
    baseline: 'top',
  });

  // Bottom-left crisp tag chip (>= 24px)
  const tagChipLayout = fitText(ctx, panel.tag, 260, {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
  });
  const tagChipW = tagChipLayout.maxLineWidth + 24;
  fillRoundRect(ctx, x + 22, y + h - 58, tagChipW, 38, 8, panel.id === 2 ? 'rgba(0, 212, 255, 0.2)' : 'rgba(18, 20, 24, 0.10)');
  ctx.fillStyle = panel.id === 2 ? '#7CE8FF' : '#121418';
  ctx.font = tagChipLayout.font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagChipLayout.lines[0], x + 34, y + h - 39);

  // White studio camera flash overlay fading out rapidly after pop
  if (activeFlash > 0.05) {
    ctx.save();
    ctx.globalAlpha = activeFlash * 0.45;
    fillRoundRect(ctx, x, y, w, h, 14, '#FFFFFF');
    ctx.restore();
  }

  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const globalT = state.t;

  // Bar 3 drag physics: cursor arrives 2.0..2.38, clicks at 2.38, drags whole window left 2.38..2.98
  const isBar3 = localBar >= 2.0;
  const dragRaw = clamp((localBar - 2.38) / 0.58, 0, 1);
  const dragP = Math.pow(dragRaw, 1.15);
  const dragX = lerp(0, -1680, dragP);
  const dragY = lerp(0, 42, dragP);
  const dragRot = lerp(0, -4 * (Math.PI / 180), dragP);

  // 1. Underlying backdrop: Pop Yellow in Bars 1-2, transitioning to Dark Terminal Scene 09 peek in Bar 3
  if (!isBar3) {
    ctx.fillStyle = PALETTE.popYellow;
    ctx.fillRect(0, 0, W, H);
    drawBenDayDots(ctx, 0, 0, W, H, 34, 3.0, 'rgba(18, 20, 24, 0.085)');

    // Sleek dark studio top rail band (y=0..86) so global timeline rail reads at 100% contrast
    ctx.fillStyle = '#121418';
    ctx.fillRect(0, 0, W, 86);
    ctx.fillStyle = '#FF4D6D';
    ctx.fillRect(0, 86, W, 4);
  } else {
    const termReveal = smoothstep(2.0, 2.45, localBar);
    drawTerminalUnderlay(ctx, localT, termReveal);
  }

  // Era header (high-contrast vivid pink pill in Bars 1-2, phosphor dark theme in Bar 3)
  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '08',
    theme: isBar3 ? 'dark' : 'light',
    accent: isBar3 ? PALETTE.phosphor : '#FF2A85',
  });

  // 2. Entire 2x2 Framed Pop Canvas Window (x: 120..1800, y: 168..895)
  const winX = 120;
  const winY = 168;
  const winW = 1680;
  const winH = 727;
  const grabBtnX = winX + winW - 56;
  const grabBtnY = winY + 24;

  ctx.save();
  // Pivot drag slightly from top-right grab handle
  ctx.translate(grabBtnX + dragX, grabBtnY + dragY);
  ctx.rotate(dragRot);
  ctx.translate(-grabBtnX, -grabBtnY);

  // Hard comic shadow under framed window
  fillRoundRect(ctx, winX + 12, winY + 12, winW, winH, 18, 'rgba(18, 20, 24, 0.45)');

  // Outer Pop Yellow window body
  fillRoundRect(ctx, winX, winY, winW, winH, 18, PALETTE.popYellow);
  drawBenDayDots(ctx, winX, winY, winW, winH, 28, 2.4, 'rgba(18, 20, 24, 0.075)');

  // Window Top Chrome Bar (y: 168..216)
  fillRoundRect(ctx, winX, winY, winW, 48, 16, '#121418');
  ctx.fillRect(winX, winY + 32, winW, 16); // square bottom corners of titlebar

  // Left traffic dots + title
  const dotColors = ['#FF4D6D', '#FFE047', '#2DFF8F'];
  for (let d = 0; d < 3; d++) {
    ctx.fillStyle = dotColors[d];
    ctx.beginPath();
    ctx.arc(winX + 28 + d * 24, winY + 24, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFittedText(ctx, 'Nano Banana · 怎么改图都不走样', winX + 112, winY + 25, 1100, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#FFE047',
    align: 'left',
    baseline: 'middle',
  });

  // Top-right [ - ] [ □ ] [ ✕ / GRAB ] chrome buttons
  const btnSpecs = ['—', '□', '✕'];
  for (let b = 0; b < 3; b++) {
    const bx = winX + winW - 144 + b * 44;
    const by = winY + 9;
    const isGrabTarget = b === 2;
    const highlightGrab = isGrabTarget && localBar >= 2.25;
    fillRoundRect(ctx, bx, by, 34, 30, 6, highlightGrab ? '#FFE047' : '#262C3A');
    strokeRoundRect(ctx, bx, by, 34, 30, 6, highlightGrab ? '#FFFFFF' : 'rgba(255,255,255,0.28)', 2);
    ctx.fillStyle = highlightGrab ? '#121418' : '#FFFFFF';
    ctx.font = `800 18px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(btnSpecs[b], bx + 17, by + 16);
  }

  // 2x2 Quad Grid inside window (x: 144..1776, y: 236..875)
  const padX = 24;
  const gap = 22;
  const panelW = (winW - padX * 2 - gap) * 0.5;
  const panelH = (winH - 48 - 40 - gap) * 0.5;

  const panelCenters = [];
  for (let i = 0; i < PANELS.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const px = winX + padX + col * (panelW + gap);
    const py = winY + 48 + 20 + row * (panelH + gap);
    panelCenters.push({ x: px + panelW * 0.5, y: py + panelH * 0.5 });
    drawQuadPanel(ctx, PANELS[i], px, py, panelW, panelH, localBar, localT, globalT, state.beatPulse);
  }

  // Bar 2 Climax Ribbon Badge (localBar >= 1.60): "全网玩疯“手办化” · 怎么改都不走样"
  if (localBar >= 1.60) {
    const ribP = easeOutBack(clamp((localBar - 1.60) / 0.30, 0, 1));
    const rx = winX + winW * 0.5;
    const ry = winY + 48 + 20 + panelH + gap * 0.5;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.scale(ribP, ribP);

    const ribW = 580;
    const ribH = 56;
    fillRoundRect(ctx, -ribW * 0.5 + 6, -ribH * 0.5 + 6, ribW, ribH, 28, '#121418');
    fillRoundRect(ctx, -ribW * 0.5, -ribH * 0.5, ribW, ribH, 28, '#FF4D6D');
    strokeRoundRect(ctx, -ribW * 0.5, -ribH * 0.5, ribW, ribH, 28, '#121418', 4);
    drawFittedText(ctx, '全网玩疯“手办化” · 怎么改都不走样', 0, 0, ribW - 44, {
      family: FONTS.sans,
      fontSize: 28,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: '#FFFFFF',
      align: 'center',
      baseline: 'middle',
    });
    ctx.restore();
  }

  // Window crisp 4px outer Bauhaus frame
  strokeRoundRect(ctx, winX, winY, winW, winH, 18, '#121418', 4.5);

  ctx.restore(); // end dragged window transform

  // 3. Gemini Spark choreography:
  //    Bars 1-2: Camera shutter flash hopping Panel 1 -> 2 -> 3 -> 4
  //    Bar 3: Rockets rightward across the revealed terminal stage
  let sparkX = panelCenters[0].x;
  let sparkY = panelCenters[0].y;
  let sparkR = 42;
  let sparkGlow = 1.1;

  if (localBar < 2.0) {
    // Determine which panel Spark is snapping / leaping between
    let activeIdx = 0;
    let hopT = 1;
    if (localBar < 0.65) {
      activeIdx = 0;
      hopT = clamp((localBar - 0.15) / 0.22, 0, 1);
    } else if (localBar < 1.15) {
      const u = easeInOutCubic(clamp((localBar - 0.45) / 0.22, 0, 1));
      sparkX = lerp(panelCenters[0].x, panelCenters[1].x, u);
      sparkY = lerp(panelCenters[0].y, panelCenters[1].y, u) - Math.sin(u * Math.PI) * 50;
      activeIdx = -1;
      hopT = u;
    } else if (localBar < 1.60) {
      const u = easeInOutCubic(clamp((localBar - 0.95) / 0.22, 0, 1));
      sparkX = lerp(panelCenters[1].x, panelCenters[2].x, u);
      sparkY = lerp(panelCenters[1].y, panelCenters[2].y, u) - Math.sin(u * Math.PI) * 40;
      activeIdx = -1;
      hopT = u;
    } else {
      const u = easeInOutCubic(clamp((localBar - 1.40) / 0.22, 0, 1));
      sparkX = lerp(panelCenters[2].x, panelCenters[3].x, u);
      sparkY = lerp(panelCenters[2].y, panelCenters[3].y, u) - Math.sin(u * Math.PI) * 45;
      activeIdx = -1;
      hopT = u;
    }

    if (activeIdx === 0) {
      sparkX = panelCenters[0].x + 255;
      sparkY = panelCenters[0].y - 78;
    } else {
      sparkX += 255;
      sparkY -= 78;
    }

    // Studio camera shutter flash rays around Spark right on pop beats
    const distToBeat = Math.min(
      Math.abs(localBar - 0.15),
      Math.abs(localBar - 0.65),
      Math.abs(localBar - 1.15),
      Math.abs(localBar - 1.60)
    );
    const shutterFlash = clamp(1 - distToBeat / 0.18, 0, 1);
    if (shutterFlash > 0.02) {
      drawPopStarburst(ctx, sparkX, sparkY, 34, 115 * shutterFlash + 30, 8, '#FFFFFF', shutterFlash * 0.85, localT * 2);
      sparkR = 42 + shutterFlash * 16;
      sparkGlow = 1.2 + shutterFlash * 0.9;
    }
  } else {
    // Bar 3: Spark rockets off to the right edge into Scene 09
    const dashP = easeInOutCubic(clamp((localBar - 2.05) / 0.90, 0, 1));
    sparkX = lerp(1280, 1785, dashP);
    sparkY = lerp(700, 520, dashP) - Math.sin(dashP * Math.PI) * 60;
    sparkR = lerp(42, 48, dashP);
    sparkGlow = 1.35;
  }

  drawGeminiSpark(ctx, sparkX, sparkY, sparkR, globalT, {
    mood: 'triumphant',
    accent: isBar3 && dragP > 0.3 ? PALETTE.phosphor : '#FFFFFF',
    secondary: '#FFE047',
    glowIntensity: sparkGlow,
    pulse: state.beatPulse,
  });

  // 4. Computer Use White-Glove Cursor (Bar 3: localBar 2.0..3.0)
  if (localBar >= 1.98) {
    const enterP = easeOutCubic(clamp((localBar - 1.98) / 0.38, 0, 1));
    const targetX = grabBtnX - 8 + dragX;
    const targetY = grabBtnY + 4 + dragY;
    const startX = 1840;
    const startY = 460;

    const cursorX = localBar < 2.38 ? lerp(startX, targetX, enterP) : targetX;
    const cursorY = localBar < 2.38 ? lerp(startY, targetY, enterP) : targetY;
    const grabbing = localBar >= 2.38;
    const clickAge = localBar >= 2.38 ? (localBar - 2.38) * 2.0 : -1;

    drawPixelWhiteGlove(ctx, cursorX, cursorY, 1.25, grabbing, clickAge);
  }
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2.0);
  if (localBar < 2.0) {
    return '画图模型 Nano Banana 火遍全网——不管怎么换装改造型，香蕉主角始终不走样。';
  }
  return '紧接着 AI 还学会了像人一样看屏幕、点鼠标，直接一把把整幕画面拖走！';
}
