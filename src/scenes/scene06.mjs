import {
  clamp,
  lerp,
  invLerp,
  smoothstep,
  easeOutCubic,
  easeOutBack,
  easeOutExpo,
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

function buildBrickParticles() {
  const rng = createRng('scene06-brick-shatter');
  const particles = [];
  const colors = ['#FBBC05', '#38BDF8', '#FF4D6D', '#34F5A6', '#FFFFFF'];
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 + rng.range(-0.15, 0.15);
    particles.push({
      angle,
      speed: rng.range(70, 210),
      size: rng.range(6, 15),
      spin: rng.range(-7, 7),
      rot0: rng.range(0, Math.PI * 2),
      color: colors[i % colors.length],
    });
  }
  return particles;
}

const BRICK_SHARDS = buildBrickParticles();

function drawArenaLeaderboard(ctx, localBar, localT, pulse) {
  const px = 90;
  const py = 186;
  const pw = 775;
  const ph = 704;

  fillRoundRect(ctx, px, py, pw, ph, 18, 'rgba(13, 17, 26, 0.94)');
  strokeRoundRect(ctx, px, py, pw, ph, 18, 'rgba(251, 188, 5, 0.48)', 2.2);

  // Header chip inside left panel
  drawHudChip(ctx, px + 24, py + 20, '全球 AI 匿名盲测总榜', {
    theme: 'dark',
    accent: '#FBBC05',
    maxWidth: 460,
  });

  // Chart area
  const cx0 = px + 68;
  const cy0 = py + 94;
  const cw = pw - 104;
  const ch = ph - 140;

  // Inner chart grid
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 175, 220, 0.10)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const gy = cy0 + (ch * i) / 5;
    ctx.beginPath();
    ctx.moveTo(cx0, gy);
    ctx.lineTo(cx0 + cw, gy);
    ctx.stroke();
  }
  for (let j = 0; j <= 6; j++) {
    const gx = cx0 + (cw * j) / 6;
    ctx.beginPath();
    ctx.moveTo(gx, cy0);
    ctx.lineTo(gx, cy0 + ch);
    ctx.stroke();
  }

  // Rival benchmark lines: GPT-4.5 & Claude 3.7 Sonnet
  const gptY = cy0 + ch * 0.56;
  const claudeY = cy0 + ch * 0.36;

  // GPT-4.5 benchmark line
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx0, gptY);
  ctx.lineTo(cx0 + cw, gptY);
  ctx.stroke();

  // Claude 3.7 Sonnet benchmark line
  ctx.strokeStyle = 'rgba(224, 146, 106, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx0, claudeY);
  ctx.lineTo(cx0 + cw, claudeY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rival labels cleanly anchored on left side of lines so climbing curve never overlaps (>= 24px)
  drawFittedText(ctx, 'GPT-4.5', cx0 + 12, gptY - 10, 280, {
    family: FONTS.mono,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#94A3B8',
    align: 'left',
    baseline: 'bottom',
  });

  drawFittedText(ctx, 'Claude 3.7', cx0 + 12, claudeY - 10, 300, {
    family: FONTS.mono,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#E0926A',
    align: 'left',
    baseline: 'bottom',
  });

  // Gemini 2.5 Pro ascending Elo trajectory (Bar 0 -> Bar 0.88)
  const climbT = clamp(invLerp(0.05, 0.86, localBar), 0, 1);
  const startPt = { x: cx0 + 28, y: cy0 + ch - 26 };
  const ctrl1 = { x: cx0 + cw * 0.32, y: cy0 + ch * 0.72 };
  const ctrl2 = { x: cx0 + cw * 0.58, y: cy0 + ch * 0.22 };
  const topPt = { x: cx0 + cw - 42, y: cy0 + 48 };

  const sampleCurve = (u) => {
    const m = 1 - u;
    return {
      x:
        m * m * m * startPt.x +
        3 * m * m * u * ctrl1.x +
        3 * m * u * u * ctrl2.x +
        u * u * u * topPt.x,
      y:
        m * m * m * startPt.y +
        3 * m * m * u * ctrl1.y +
        3 * m * u * u * ctrl2.y +
        u * u * u * topPt.y,
    };
  };

  // Draw golden curve trail up to climbT
  const steps = 42;
  const maxStep = Math.max(1, Math.floor(climbT * steps));
  const tip = sampleCurve(climbT);

  // Glowing under-fill
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 188, 5, 0.32)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startPt.x, startPt.y);
  for (let i = 1; i <= maxStep; i++) {
    const pt = sampleCurve((i / steps) * climbT);
    ctx.lineTo(pt.x, pt.y);
  }
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();

  const curveGrad = ctx.createLinearGradient(startPt.x, startPt.y, topPt.x, topPt.y);
  curveGrad.addColorStop(0, '#38BDF8');
  curveGrad.addColorStop(0.55, '#FBBC05');
  curveGrad.addColorStop(1, '#FFF3B0');
  ctx.strokeStyle = curveGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(startPt.x, startPt.y);
  for (let i = 1; i <= maxStep; i++) {
    const pt = sampleCurve((i / steps) * climbT);
    ctx.lineTo(pt.x, pt.y);
  }
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.restore();

  // Breach shockwaves when crossing GPT-4.5 and Claude 3.7
  const breach1 = invLerp(0.35, 0.65, localBar);
  if (breach1 > 0 && breach1 < 1) {
    const bp = sampleCurve(0.38);
    ctx.strokeStyle = `rgba(56, 189, 248, ${1 - breach1})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bp.x, gptY, 12 + breach1 * 48, 0, Math.PI * 2);
    ctx.stroke();
  }
  const breach2 = invLerp(0.56, 0.88, localBar);
  if (breach2 > 0 && breach2 < 1) {
    const bp = sampleCurve(0.62);
    ctx.strokeStyle = `rgba(251, 188, 5, ${1 - breach2})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(bp.x, claudeY, 12 + breach2 * 56, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Summit #1 Champion Beacon
  if (localBar >= 0.78) {
    const crownPop = easeOutBack(clamp(invLerp(0.78, 1.05, localBar), 0, 1));
    const haloBoost = localBar >= 2.0 ? 0.3 + pulse * 0.25 : 0.22 + pulse * 0.15;
    drawGlowCircle(ctx, topPt.x, topPt.y, 76 * crownPop, '#FBBC05', haloBoost);

    ctx.fillStyle = '#FBBC05';
    ctx.beginPath();
    ctx.arc(topPt.x, topPt.y, 10 * crownPop, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx0 + cw * 0.42, cy0 + 26);
    ctx.scale(crownPop, crownPop);
    drawHudChip(ctx, 0, 0, '冲上全球总榜 & 写代码双第一', {
      align: 'center',
      theme: 'dark',
      accent: '#FBBC05',
      bg: 'rgba(32, 24, 6, 0.94)',
      textColor: '#FFF3C4',
      maxWidth: 480,
    });
    ctx.restore();
  }

  ctx.restore();
  return { tip, topPt, panelRight: px + pw };
}

function drawOneShotWindow(ctx, localBar, localT, pulse) {
  const wx = 900;
  const wy = 186;
  const ww = 930;
  const wh = 704;

  fillRoundRect(ctx, wx, wy, ww, wh, 18, 'rgba(11, 16, 26, 0.95)');
  strokeRoundRect(ctx, wx, wy, ww, wh, 18, 'rgba(56, 189, 248, 0.5)', 2.2);

  // Window Chrome Bar
  fillRoundRect(ctx, wx + 2, wy + 2, ww - 4, 46, 16, 'rgba(18, 26, 42, 0.96)');
  const dots = ['#FF5F56', '#FFBD2E', '#27C93F'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = dots[i];
    ctx.beginPath();
    ctx.arc(wx + 28 + i * 22, wy + 25, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFittedText(ctx, '2.5 Pro · 一句话现场做游戏', wx + ww - 24, wy + 25, 560, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#7DD3FC',
    align: 'right',
    baseline: 'middle',
  });

  // Prompt Command Bar
  const promptX = wx + 24;
  const promptY = wy + 62;
  const promptW = ww - 48;
  const promptH = 54;
  fillRoundRect(ctx, promptX, promptY, promptW, promptH, 12, 'rgba(7, 11, 19, 0.96)');
  strokeRoundRect(ctx, promptX, promptY, promptW, promptH, 12, '#38BDF8', 2);

  const promptStr = '> 一句话指令：做个能玩的弹球小游戏';
  const typeFrac = clamp(invLerp(0.88, 1.25, localBar), 0.12, 1);
  const visibleChars = Math.max(2, Math.floor(promptStr.length * typeFrac));
  const typedText = promptStr.slice(0, visibleChars);

  drawFittedText(ctx, typedText, promptX + 18, promptY + promptH * 0.5, promptW - 36, {
    family: FONTS.mono,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#E0F2FE',
    align: 'left',
    baseline: 'middle',
  });

  // Live Bauhaus Pinball Viewport
  const gx = wx + 24;
  const gy = wy + 134;
  const gw = ww - 48;
  const gh = wh - 158;

  fillRoundRect(ctx, gx, gy, gw, gh, 14, '#070B13');
  strokeRoundRect(ctx, gx, gy, gw, gh, 14, 'rgba(56, 189, 248, 0.35)', 2);

  // Subtle Bauhaus playfield grid
  drawGrid(ctx, {
    x: gx,
    y: gy,
    w: gw,
    h: gh,
    step: 48,
    majorEvery: 4,
    color: 'rgba(56, 189, 248, 0.045)',
    majorColor: 'rgba(251, 188, 5, 0.09)',
  });

  // One-Shot laser scan sweep that materializes the game (localBar 1.05..1.38)
  const scanProg = clamp(invLerp(1.02, 1.38, localBar), 0, 1);
  if (scanProg <= 0.01) {
    drawFittedText(ctx, '等待指令输入 · 准备就绪', gx + gw * 0.5, gy + gh * 0.5, gw - 80, {
      family: FONTS.sans,
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: 'rgba(125, 211, 252, 0.45)',
      align: 'center',
      baseline: 'middle',
    });
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(gx, gy, gw, gh * easeOutCubic(scanProg));
  ctx.clip();

  // Deterministic Bounce Keyframes inside playfield
  const bumpers = [
    { x: gx + 210, y: gy + 245, r: 40, color: '#38BDF8', hitBar: 1.48 },
    { x: gx + 470, y: gy + 175, r: 44, color: '#FF4D6D', hitBar: 1.72 },
    { x: gx + 685, y: gy + 285, r: 38, color: '#34F5A6', hitBar: 1.94 },
  ];

  // Top-right target brick cluster
  const brickCols = [
    { x: gx + 540, y: gy + 58, w: 94, h: 36, color: '#38BDF8', goal: false },
    { x: gx + 648, y: gy + 58, w: 94, h: 36, color: '#FF4D6D', goal: false },
    { x: gx + 756, y: gy + 58, w: 94, h: 36, color: '#34F5A6', goal: false },
    { x: gx + 648, y: gy + 108, w: 202, h: 42, color: '#FBBC05', goal: true },
  ];

  const goalBrick = brickCols[3];
  const goalCenter = { x: goalBrick.x + goalBrick.w * 0.5, y: goalBrick.y + goalBrick.h * 0.5 };
  const cleared = localBar >= 2.06;

  // Draw bricks
  for (const b of brickCols) {
    if (b.goal && cleared) continue;
    fillRoundRect(ctx, b.x, b.y, b.w, b.h, 8, b.goal ? 'rgba(251, 188, 5, 0.25)' : 'rgba(20, 30, 48, 0.92)');
    strokeRoundRect(ctx, b.x, b.y, b.w, b.h, 8, b.color, b.goal ? 3 : 2.2);
    if (b.goal) {
      drawGlowCircle(ctx, goalCenter.x, goalCenter.y, 56, '#FBBC05', 0.26 + pulse * 0.14);
      drawFittedText(ctx, '通关目标', goalCenter.x, goalCenter.y, b.w - 20, {
        family: FONTS.sans,
        fontSize: 24,
        minSize: 24,
        maxLines: 1,
        weight: '800',
        color: '#FFF3C4',
        align: 'center',
        baseline: 'middle',
      });
    }
  }

  // Draw Bumpers with reactive pulse on hit
  for (const bmp of bumpers) {
    const hitAge = localBar - bmp.hitBar;
    const hitFlash = hitAge >= 0 && hitAge < 0.35 ? Math.exp(-hitAge * 7) : 0;
    const r = bmp.r * (1 + hitFlash * 0.22);

    drawGlowCircle(ctx, bmp.x, bmp.y, r * 1.9, bmp.color, 0.18 + hitFlash * 0.45);
    ctx.fillStyle = 'rgba(14, 22, 36, 0.94)';
    ctx.strokeStyle = bmp.color;
    ctx.lineWidth = 4 + hitFlash * 3;
    ctx.beginPath();
    ctx.arc(bmp.x, bmp.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bmp.color;
    ctx.beginPath();
    ctx.arc(bmp.x, bmp.y, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deterministic Ball Trajectory & Paddle Tracking
  const paddleY = gy + gh - 52;
  const waypts = [
    { b: 1.24, x: gx + 290, y: paddleY - 16 },
    { b: 1.48, x: bumpers[0].x + 26, y: bumpers[0].y + 28 },
    { b: 1.72, x: bumpers[1].x - 24, y: bumpers[1].y + 30 },
    { b: 1.84, x: gx + 545, y: paddleY - 16 },
    { b: 1.94, x: bumpers[2].x - 24, y: bumpers[2].y + 20 },
    { b: 2.06, x: goalCenter.x, y: goalCenter.y + 18 },
  ];

  // Interpolate ball position
  let ballPos = waypts[0];
  if (localBar >= waypts[0].b && localBar <= waypts[waypts.length - 1].b) {
    for (let i = 0; i < waypts.length - 1; i++) {
      if (localBar >= waypts[i].b && localBar <= waypts[i + 1].b) {
        const u = invLerp(waypts[i].b, waypts[i + 1].b, localBar);
        ballPos = {
          x: lerp(waypts[i].x, waypts[i + 1].x, u),
          y: lerp(waypts[i].y, waypts[i + 1].y, u),
        };
        break;
      }
    }
  } else if (localBar > waypts[waypts.length - 1].b) {
    ballPos = waypts[waypts.length - 1];
  }

  // Paddle smoothly tracks ball horizontally
  const paddleX = clamp(
    lerp(gx + 290, gx + 545, smoothstep(1.32, 1.84, localBar)),
    gx + 110,
    gx + gw - 110
  );
  const paddleW = 168;
  const paddleH = 20;
  fillRoundRect(ctx, paddleX - paddleW * 0.5, paddleY, paddleW, paddleH, 10, '#FBBC05');
  strokeRoundRect(ctx, paddleX - paddleW * 0.5, paddleY, paddleW, paddleH, 10, '#FFFFFF', 2);

  // Ball trail & ball before clear
  if (localBar >= 1.24 && !cleared) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 243, 176, 0.35)';
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(waypts[0].x, waypts[0].y);
    for (let i = 1; i < waypts.length; i++) {
      if (localBar >= waypts[i].b) {
        ctx.lineTo(waypts[i].x, waypts[i].y);
      } else {
        ctx.lineTo(ballPos.x, ballPos.y);
        break;
      }
    }
    ctx.stroke();
    ctx.restore();

    drawGlowCircle(ctx, ballPos.x, ballPos.y, 26, '#FFF3B0', 0.65);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ballPos.x, ballPos.y, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bar 2 Strong Beat Brick Shatter + ONE-SHOT CLEAR! Stamp
  if (cleared) {
    const clearT = clamp(invLerp(2.06, 2.75, localBar), 0, 1);
    const ringR = easeOutExpo(clearT) * 165;
    const ringAlpha = 1 - clearT;
    if (ringAlpha > 0.02) {
      drawGlowCircle(ctx, goalCenter.x, goalCenter.y, ringR, '#FBBC05', ringAlpha * 0.5);
      ctx.strokeStyle = `rgba(255, 243, 176, ${ringAlpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(goalCenter.x, goalCenter.y, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const sh of BRICK_SHARDS) {
      const dist = sh.speed * easeOutCubic(clearT);
      const sx = goalCenter.x + Math.cos(sh.angle) * dist;
      const sy = goalCenter.y + Math.sin(sh.angle) * dist;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sh.rot0 + sh.spin * clearT);
      ctx.globalAlpha = 1 - clearT * 0.72;
      ctx.fillStyle = sh.color;
      ctx.fillRect(-sh.size * 0.5, -sh.size * 0.5, sh.size, sh.size);
      ctx.restore();
    }

    const pop = easeOutBack(clamp(invLerp(2.05, 2.18, localBar), 0.15, 1));
    ctx.save();
    ctx.translate(gx + gw * 0.5, gy + gh * 0.66);
    ctx.scale(pop, pop);
    drawHudChip(ctx, 0, -24, '一次生成 · 直接通关！', {
      align: 'center',
      theme: 'dark',
      accent: '#FBBC05',
      bg: 'rgba(18, 26, 42, 0.96)',
      textColor: '#FFF3C4',
      maxWidth: 560,
    });
    ctx.restore();
  }

  ctx.restore();

  // Visible scanline bar during materialization
  if (scanProg > 0.02 && scanProg < 0.98) {
    const sy = gy + gh * easeOutCubic(scanProg);
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, sy);
    ctx.lineTo(gx + gw, sy);
    ctx.stroke();
    drawGlowCircle(ctx, gx + gw * 0.5, sy, 85, '#38BDF8', 0.28);
    ctx.restore();
  }
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const accent = sc.accent || '#FBBC05';
  const localBar = state.localBar;
  const pulse = state.beatPulse;

  // Phase 2 High-Contrast Competitive Arena Backdrop
  ctx.fillStyle = '#0D111A';
  ctx.fillRect(0, 0, W, H);
  drawGlowCircle(ctx, 480, 420, 560, '#FBBC05', 0.14);
  drawGlowCircle(ctx, 1380, 520, 540, '#38BDF8', 0.11);
  drawGrid(ctx, {
    step: 56,
    majorEvery: 4,
    color: 'rgba(251, 188, 5, 0.04)',
    majorColor: 'rgba(56, 189, 248, 0.09)',
  });
  drawVignette(ctx, 0.44);

  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '06',
    theme: 'dark',
    accent,
  });

  // Left: Arena Elo Ladder; Right: Live One-Shot Game Window
  const { tip, topPt } = drawArenaLeaderboard(ctx, localBar, localT, pulse);
  drawOneShotWindow(ctx, localBar, localT, pulse);

  // Trigger beam from Spark to One-Shot prompt bar (localBar 0.85..1.35)
  if (localBar >= 0.85 && localBar <= 1.42) {
    const beamAlpha = smoothstep(0.85, 1.0, localBar) * (1 - smoothstep(1.22, 1.42, localBar));
    if (beamAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = beamAlpha;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(topPt.x, topPt.y);
      ctx.lineTo(924, 275);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Gemini Spark choreography: rides Elo curve -> hovers at #1 -> rockets rightward in Bar 3
  let sparkX = tip.x;
  let sparkY = tip.y;
  let sparkScale = 44;

  if (localBar >= 0.86 && localBar < 2.25) {
    const hover = Math.sin(localT * 4.5) * 8;
    sparkX = topPt.x;
    sparkY = topPt.y + hover;
    sparkScale = 46;
  } else if (localBar >= 2.25) {
    const dash = easeInOutCubic(clamp(invLerp(2.25, 2.98, localBar), 0, 1));
    sparkX = lerp(topPt.x, 1785, dash);
    sparkY = lerp(topPt.y, 480, dash) - Math.sin(dash * Math.PI) * 42;
    sparkScale = lerp(46, 42, dash);

    // Golden victory wake trail
    ctx.save();
    const tGrad = ctx.createLinearGradient(sparkX - 240, sparkY, sparkX, sparkY);
    tGrad.addColorStop(0, 'rgba(251, 188, 5, 0)');
    tGrad.addColorStop(1, 'rgba(251, 188, 5, 0.85)');
    ctx.strokeStyle = tGrad;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.max(topPt.x, sparkX - 240), sparkY);
    ctx.lineTo(sparkX, sparkY);
    ctx.stroke();
    ctx.restore();
  }

  drawGeminiSpark(ctx, sparkX, sparkY, sparkScale, state.t, {
    mood: 'triumphant',
    accent: '#FBBC05',
    secondary: '#38BDF8',
    glowIntensity: 1.35,
    pulse,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? localT / 2.0;
  if (localBar < 1.5) {
    return '过去写代码一直被 Claude 压制，2.5 Pro 突然开窍，一举冲上全球 AI 盲测总榜第一。';
  }
  return '只要给它说一句话，右边当场就能变出一个真正能玩、能通关的弹球小游戏。';
}
