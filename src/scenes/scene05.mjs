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
import { drawMagnifierCrawler } from '../kit/icons.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const S05_RNG = createRng('scene05-deep-research-v2');

// 48 deterministic stacked web tab cards
const WEB_TABS = Array.from({ length: 48 }, (_, idx) => ({
  id: idx + 1,
  col: idx % 4,
  row: Math.floor(idx / 4),
  jitterX: S05_RNG.range(-8, 8),
  jitterY: S05_RNG.range(-5, 5),
  tint: idx % 3 === 0 ? '#4285F4' : (idx % 3 === 1 ? '#EA4335' : '#34A853'),
  eatOrder: idx / 48,
}));

// 6 deterministic crawler paths sweeping across the web tab stack
const CRAWLERS = [
  { x0: 760, y0: 440, x1: 1120, y1: 370, x2: 1190, y2: 520, scale: 0.72 },
  { x0: 780, y0: 540, x1: 1320, y1: 350, x2: 1210, y2: 500, scale: 0.68 },
  { x0: 820, y0: 620, x1: 1520, y1: 420, x2: 1230, y2: 530, scale: 0.75 },
  { x0: 740, y0: 680, x1: 1240, y1: 600, x2: 1170, y2: 540, scale: 0.70 },
  { x0: 860, y0: 360, x1: 1460, y1: 580, x2: 1220, y2: 515, scale: 0.66 },
  { x0: 900, y0: 700, x1: 1620, y1: 640, x2: 1195, y2: 525, scale: 0.72 },
];

const CITATIONS = ['[1]', '[2]', '[8]', '[15]', '[24]', '[31]', '[42]', '[48]'];

/**
 * Draw editorial Thinking Chain nodes in the upper-left of the hero plate.
 */
function drawThinkingChain(ctx, x, y, w, localBar) {
  const nodes = ['先打草稿', '分头查网页', '核对再回答'];
  const nodeW = 152;
  const gap = 36;

  ctx.save();
  for (let i = 0; i < nodes.length; i++) {
    const nx = x + i * (nodeW + gap);
    const active = localBar >= i * 0.35;
    if (i > 0) {
      ctx.strokeStyle = active ? '#4285F4' : 'rgba(26, 34, 48, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(nx - gap + 4, y + 24);
      ctx.lineTo(nx - 4, y + 24);
      ctx.stroke();
    }

    fillRoundRect(ctx, nx, y, nodeW, 48, 10, active ? '#1A2230' : 'rgba(255,255,255,0.75)');
    strokeRoundRect(ctx, nx, y, nodeW, 48, 10, active ? '#4285F4' : 'rgba(26,34,48,0.28)', 2);
    drawFittedText(ctx, nodes[i], nx + nodeW * 0.5, y + 24, nodeW - 18, {
      family: FONTS.sans,
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      color: active ? '#FFFFFF' : '#4A5568',
      align: 'center',
      baseline: 'middle',
    });
  }
  ctx.restore();
}

/**
 * Draw the thick stamped Deep Research Report Cover on Bar 2 strong beat (localBar >= 1.50).
 */
function drawStampedReport(ctx, cx, cy, slamP, impactRingP, localBar, beatPulse) {
  const w = 680;
  const h = 490;
  const x = cx - w * 0.5;
  const y = cy - h * 0.5;

  // Printing shockwave rings on impact
  if (impactRingP > 0 && impactRingP < 1) {
    ctx.save();
    ctx.strokeStyle = '#EA4335';
    ctx.lineWidth = 6 * (1 - impactRingP) + 1;
    ctx.globalAlpha = (1 - impactRingP) * 0.85;
    ctx.beginPath();
    ctx.arc(cx, cy, 120 + impactRingP * 380, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#1A2230';
    ctx.lineWidth = 3 * (1 - impactRingP) + 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 80 + impactRingP * 290, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  const s = lerp(1.22, 1.0, slamP);
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.translate(-cx, -cy);

  // Thick layered paper stack edges (3D depth at bottom-right)
  for (let layer = 4; layer >= 1; layer--) {
    const off = layer * 5;
    fillRoundRect(ctx, x + off, y + off, w, h, 10, layer % 2 === 0 ? '#E4DEC9' : '#FAF7EE');
    strokeRoundRect(ctx, x + off, y + off, w, h, 10, '#1A2230', 1.8);
  }

  // Main report cover
  fillRoundRect(ctx, x, y, w, h, 10, '#FFFDF7');
  strokeRoundRect(ctx, x, y, w, h, 10, '#1A2230', 3.5);

  // Vermilion editorial spine strip
  fillRoundRect(ctx, x, y, 24, h, 8, '#EA4335');
  ctx.fillRect(x + 12, y, 12, h);

  // Top publication header
  drawFittedText(ctx, '深度研究报告 · 自动整理 48 处参考来源', x + 48, y + 36, w - 76, {
    family: FONTS.sans,
    fontSize: 32,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    color: '#1A2230',
  });

  // Crimson rule
  ctx.fillStyle = '#EA4335';
  ctx.fillRect(x + 48, y + 84, w - 84, 4);

  // Structured executive report skeleton + numbered citation badges [1]..[48]
  const lineSpecs = [
    { yOff: 112, len: 430, cite: '[1] [2]' },
    { yOff: 162, len: 390, cite: '[8] [15]' },
    { yOff: 212, len: 445, cite: '[24] [31]' },
    { yOff: 262, len: 360, cite: '[42] [48]' },
  ];
  for (const ln of lineSpecs) {
    fillRoundRect(ctx, x + 48, y + ln.yOff, ln.len, 18, 5, 'rgba(26, 34, 48, 0.16)');
    fillRoundRect(ctx, x + 48, y + ln.yOff, ln.len * 0.35, 18, 5, 'rgba(66, 133, 244, 0.32)');
    fillRoundRect(ctx, x + w - 165, y + ln.yOff - 7, 132, 32, 6, '#1A2230');
    ctx.fillStyle = '#FFE047';
    ctx.font = `700 18px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ln.cite, x + w - 99, y + ln.yOff + 9);
  }

  // Citation chips bar at bottom of cover
  ctx.fillStyle = 'rgba(26, 34, 48, 0.06)';
  roundRectPath(ctx, x + 48, y + 322, w - 84, 72, 10);
  ctx.fill();

  const chipW = 64;
  const chipGap = 10;
  for (let c = 0; c < CITATIONS.length; c++) {
    const cxp = x + 64 + c * (chipW + chipGap);
    const cyp = y + 340;
    fillRoundRect(ctx, cxp, cyp, chipW, 36, 7, c === CITATIONS.length - 1 ? '#EA4335' : '#4285F4');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 18px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(CITATIONS[c], cxp + chipW * 0.5, cyp + 18);
  }

  // Bottom stamp badge
  drawFittedText(ctx, '每条结论都有出处 · 48 处来源已核对', x + 48, y + 432, w - 240, {
    family: FONTS.sans,
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    color: '#1A2230',
    align: 'left',
    baseline: 'middle',
  });

  // Red ink verification seal on bottom-right of cover
  if (localBar >= 1.52) {
    const sealP = easeOutBack(clamp((localBar - 1.52) / 0.22, 0, 1));
    ctx.save();
    ctx.translate(x + w - 115, y + 434);
    ctx.rotate(-0.12);
    ctx.scale(sealP, sealP);
    strokeRoundRect(ctx, -78, -22, 156, 44, 8, '#EA4335', 3);
    ctx.fillStyle = '#EA4335';
    ctx.font = `800 24px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('已核验 ✓', 0, 1);
    ctx.restore();
  }

  ctx.restore();
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const localBar = state.localBar;
  const globalT = state.t;
  const accent = sc.accent || PALETTE.googleRed;

  // Phase 1 Editorial Print Grid backdrop
  drawBlueprintPaper(ctx, { seed: 505, bg: PALETTE.parchment });

  // Era header (y = 116..158)
  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '05',
    theme: 'light',
    accent,
  });

  // =========================================================================
  // 1. LEFT NARROW ZONE: Rival Single-Turn Bubble ("o1 / 单轮问答")
  // =========================================================================
  const leftX = 96;
  const leftY = 180;
  const leftW = 432;
  const leftH = 714;
  const leftDim = localBar >= 1.50 ? 0.68 : 1.0;

  ctx.save();
  ctx.globalAlpha = leftDim;
  fillRoundRect(ctx, leftX, leftY, leftW, leftH, 16, 'rgba(255, 252, 246, 0.88)');
  strokeRoundRect(ctx, leftX, leftY, leftW, leftH, 16, 'rgba(26, 34, 48, 0.28)', 2.2);

  drawFittedText(ctx, '传统对话 · 只能一句句慢慢聊', leftX + 26, leftY + 28, leftW - 52, {
    family: FONTS.sans, fontSize: 28, minSize: 24, maxLines: 1, weight: '800', color: '#4A5568',
  });
  ctx.fillStyle = 'rgba(74, 85, 104, 0.28)';
  ctx.fillRect(leftX + 26, leftY + 72, leftW - 52, 2);

  // Slow typing chat bubble
  const bx = leftX + 26;
  const by = leftY + 102;
  const bw = leftW - 52;
  const bh = 380;
  fillRoundRect(ctx, bx, by, bw, bh, 14, '#E8E3D5');
  strokeRoundRect(ctx, bx, by, bw, bh, 14, '#8B9BB4', 2);

  const fullStr = '正在慢慢打字回复...\n一次只能回答一小段\n没法自己上网翻 48 个网页';
  const charCount = Math.floor(lerp(4, fullStr.length, clamp(localT / 5.2, 0, 1)));
  const typedText = fullStr.slice(0, charCount);

  drawFittedText(ctx, typedText, bx + 20, by + 26, bw - 40, {
    family: FONTS.sans,
    fontSize: 25,
    minSize: 24,
    maxLines: 5,
    weight: '600',
    color: '#2D3748',
    lineHeight: 1.48,
  });

  // Blinking cursor dot at bottom of rival bubble
  const dotPulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(localT * 4.5));
  ctx.fillStyle = `rgba(74, 85, 104, ${dotPulse})`;
  ctx.beginPath();
  ctx.arc(bx + 36, by + bh - 36, 9, 0, Math.PI * 2);
  ctx.fill();
  drawFittedText(ctx, '一句句慢吞吞回复', bx + 58, by + bh - 36, bw - 80, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '700', color: '#4A5568',
    baseline: 'middle',
  });

  // Footer warning pill (>= 24px, clear margin)
  fillRoundRect(ctx, leftX + 26, leftY + leftH - 76, leftW - 52, 48, 10, '#2D3748');
  drawFittedText(ctx, '不会自动查资料 · 只能干等', leftX + leftW * 0.5, leftY + leftH - 52, leftW - 72, {
    family: FONTS.sans, fontSize: 24, minSize: 24, maxLines: 1, weight: '700', color: '#CBD5E0',
    align: 'center', baseline: 'middle',
  });
  ctx.restore();

  // =========================================================================
  // 2. RIGHT 70% HERO STAGE: Crawlers Devouring 48 Web Tabs -> Stamped Report
  // =========================================================================
  const rightX = 560;
  const rightY = 180;
  const rightW = 1264;
  const rightH = 714;

  fillRoundRect(ctx, rightX + 6, rightY + 6, rightW, rightH, 16, 'rgba(26, 34, 48, 0.14)');
  fillRoundRect(ctx, rightX, rightY, rightW, rightH, 16, 'rgba(255, 253, 248, 0.94)');
  strokeRoundRect(ctx, rightX, rightY, rightW, rightH, 16, '#1A2230', 3);

  // Vermilion editorial top rule inside right plate
  fillRoundRect(ctx, rightX, rightY, rightW, 10, 4, accent);

  // Top-left Thinking Chain + Top-right Page Counter Chip (well separated)
  drawThinkingChain(ctx, rightX + 28, rightY + 30, 560, localBar);

  const eatenCount = localBar < 1.50
    ? Math.min(48, Math.max(1, Math.round(lerp(6, 48, clamp(localBar / 1.42, 0, 1)))))
    : 48;
  const counterLabel = `AI 自动上网查资料 · 已翻阅 ${eatenCount} 个网页`;
  drawHudChip(ctx, rightX + rightW - 28, rightY + 32, counterLabel, {
    align: 'right',
    theme: 'light',
    accent: localBar >= 1.50 ? '#34A853' : accent,
    bg: '#1A2230',
    textColor: '#FFFFFF',
    border: localBar >= 1.50 ? '#34A853' : accent,
    maxWidth: 620,
  });

  // Stage center area (x: 590..1796, y: 276..866)
  const devourProgress = clamp(localBar / 1.45, 0, 1);

  // 48 Stacked Web Tabs (visible & progressively devoured during Bar 1..1.5)
  if (localBar < 1.72) {
    const stackAlpha = 1 - smoothstep(1.42, 1.72, localBar);
    ctx.save();
    ctx.globalAlpha = stackAlpha;

    const gridX = rightX + 365;
    const gridY = rightY + 115;
    const cardW = 195;
    const cardH = 112;

    for (const tab of WEB_TABS) {
      const eaten = devourProgress >= tab.eatOrder;
      const eatingNow = !eaten && devourProgress >= tab.eatOrder - 0.10;
      if (eaten && localBar >= 1.35) continue;

      const tx = gridX + tab.col * 204 + (tab.row % 2) * 14 + tab.jitterX;
      const ty = gridY + tab.row * 42 + tab.jitterY;
      const s = eaten ? 0.01 : (eatingNow ? 0.82 : 1.0);
      if (s <= 0.05) continue;

      ctx.save();
      ctx.translate(tx + cardW * 0.5, ty + cardH * 0.5);
      ctx.scale(s, s);
      ctx.translate(-cardW * 0.5, -cardH * 0.5);

      fillRoundRect(ctx, 0, 0, cardW, cardH, 8, '#FFFFFF');
      strokeRoundRect(ctx, 0, 0, cardW, cardH, 8, eaten ? accent : '#1A2230', 1.8);
      // Browser tab bar
      fillRoundRect(ctx, 0, 0, cardW, 24, 6, tab.tint);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 15px ${FONTS.sans}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`网页 #${String(tab.id).padStart(2, '0')}`, 10, 12);

      // Mini wireframe lines inside web card
      fillRoundRect(ctx, 12, 36, cardW - 24, 12, 3, 'rgba(26, 34, 48, 0.16)');
      fillRoundRect(ctx, 12, 58, cardW - 54, 10, 3, 'rgba(26, 34, 48, 0.12)');
      fillRoundRect(ctx, 12, 78, cardW - 38, 10, 3, 'rgba(26, 34, 48, 0.10)');
      ctx.restore();
    }
    ctx.restore();
  }

  // Bar 2 Strong Beat (localBar >= 1.50): Slam down thick numbered-citation Deep Research Report!
  if (localBar >= 1.48) {
    const slamP = easeOutBack(clamp((localBar - 1.48) / 0.24, 0, 1));
    const impactRingP = clamp((localBar - 1.50) / 0.55, 0, 1);
    drawStampedReport(ctx, rightX + 715, rightY + 415, slamP, impactRingP, localBar, state.beatPulse);
  }

  // 6 Magnifier Crawlers swarming tabs in Bar 1, converging into the stamp & parking cleanly outside the report edges in Bar 2
  const convergeP = smoothstep(1.25, 1.52, localBar);
  const crawlerFadeOut = 1 - smoothstep(1.90, 2.35, localBar);
  if (crawlerFadeOut > 0.01) {
    // 6 clean perimeter patrol spots strictly outside the 680x490 stamped report (report center: rightX+715, rightY+415)
    const perimeterSpots = [
      { x: rightX + 275, y: rightY + 215 },
      { x: rightX + 265, y: rightY + 595 },
      { x: rightX + 1145, y: rightY + 215 },
      { x: rightX + 1155, y: rightY + 415 },
      { x: rightX + 1145, y: rightY + 615 },
      { x: rightX + 315, y: rightY + 385 },
    ];
    ctx.save();
    ctx.globalAlpha = crawlerFadeOut;
    for (let i = 0; i < CRAWLERS.length; i++) {
      const cr = CRAWLERS[i];
      const swarmP = easeInOutCubic(clamp(localBar / 1.25, 0, 1));
      let cx = lerp(cr.x0, cr.x1, swarmP) + Math.sin(localT * 4.5 + i) * 18;
      let cy = lerp(cr.y0, cr.y1, swarmP) + Math.cos(localT * 3.8 + i * 1.3) * 14;
      if (convergeP > 0) {
        const spot = perimeterSpots[i];
        cx = lerp(cx, spot.x, convergeP);
        cy = lerp(cy, spot.y, convergeP);
      }
      drawMagnifierCrawler(ctx, cx, cy, cr.scale, localT * 1.4 + i * 0.3, {
        accent,
        secondary: PALETTE.googleBlue,
      });
    }
    ctx.restore();
  }

  // Gemini Spark: Commander on left of stage in Bar 1 -> impacts stamp at Bar 1.5 -> rockets right in Bar 3
  let sparkX = rightX + 165;
  let sparkY = rightY + 425;
  if (localBar < 1.5) {
    const bob = Math.sin(localT * 4.2) * 14;
    sparkX = lerp(rightX + 150, rightX + 260, clamp(localBar / 1.5, 0, 1));
    sparkY = rightY + 425 + bob;
  } else if (localBar < 2.15) {
    const u = easeInOutCubic(clamp((localBar - 1.5) / 0.55, 0, 1));
    sparkX = lerp(rightX + 260, rightX + 1090, u);
    sparkY = lerp(rightY + 425, rightY + 215, u) - Math.sin(u * Math.PI) * 55;
  } else {
    const dashU = easeInOutCubic(clamp((localBar - 2.15) / 0.80, 0, 1));
    sparkX = lerp(rightX + 1090, 1790, dashU);
    sparkY = lerp(rightY + 215, rightY + 340, dashU);
  }

  drawGlowCircle(ctx, sparkX, sparkY, 72, accent, 0.25);
  drawGeminiSpark(ctx, sparkX, sparkY, 44, globalT, {
    mood: localBar >= 1.35 && localBar < 1.65 ? 'charging' : 'triumphant',
    accent,
    secondary: PALETTE.googleBlue,
    glowIntensity: 1.25,
    pulse: state.beatPulse,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? (localT / 2.0);
  if (localBar < 1.5) {
    return '面对“会深度思考的 AI”热潮，Gemini 学会先打草稿再回答，还上线了自动调研助手。';
  }
  return '别人还在对话框里慢吞吞一句句聊，它已自动翻完 48 个网页，直接压印出带出处的厚报告。';
}
