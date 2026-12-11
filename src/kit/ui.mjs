/**
 * Shared HUD, Era Header, Rival Monolith Cards, and Subtitle Band UI components.
 * All Chinese info labels enforce >= 24px via fitText / drawFittedText.
 */

import {
  W,
  H,
  SAFE,
  SUBTITLE_BAND,
  FONTS,
  PALETTE,
  roundRectPath,
  fillRoundRect,
  strokeRoundRect,
  fitText,
  drawFittedText,
} from './canvas.mjs';

export function drawEraHeader(ctx, opts = {}) {
  const {
    era = '',
    title = '',
    number = '',
    theme = 'dark',
    accent = PALETTE.googleBlue,
    alpha = 1,
  } = opts;

  if (alpha <= 0.01) return;

  const isLight = theme === 'light';
  const pillBg = isLight ? 'rgba(255, 252, 244, 0.92)' : 'rgba(12, 18, 30, 0.84)';
  const pillBorder = isLight ? 'rgba(26, 34, 48, 0.22)' : 'rgba(220, 234, 255, 0.22)';
  const titleColor = isLight ? PALETTE.ink : '#F4F8FF';
  const eraColor = isLight ? PALETTE.ink : '#DCE8FF';

  ctx.save();
  ctx.globalAlpha = alpha;

  const x = SAFE.left;
  const y = 116;

  // Optional Scene number badge
  let cursorX = x;
  if (number !== '' && number !== undefined && number !== null) {
    const badgeStr = String(number).padStart(2, '0');
    const badgeW = 62;
    const badgeH = 42;
    fillRoundRect(ctx, cursorX, y, badgeW, badgeH, 10, accent);
    ctx.fillStyle = isLight && accent === '#FBBC05' ? PALETTE.ink : '#0A0E16';
    if (accent === '#4285F4' || accent === '#EA4335' || accent === '#7B61FF' || accent === '#FF2A85') {
      ctx.fillStyle = '#FFFFFF';
    }
    ctx.font = `800 24px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeStr, cursorX + badgeW * 0.5, y + badgeH * 0.5 + 1);
    cursorX += badgeW + 14;
  }

  // Era pill
  if (era) {
    const eraLayout = fitText(ctx, era, 680, {
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      family: FONTS.sans,
    });
    const pillW = eraLayout.maxLineWidth + 32;
    const pillH = 42;
    fillRoundRect(ctx, cursorX, y, pillW, pillH, 10, pillBg);
    strokeRoundRect(ctx, cursorX, y, pillW, pillH, 10, pillBorder, 1.5);

    // Accent bar inside pill
    fillRoundRect(ctx, cursorX + 10, y + 10, 5, pillH - 20, 2.5, accent);

    ctx.fillStyle = eraColor;
    ctx.font = eraLayout.font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(eraLayout.lines[0], cursorX + 22, y + pillH * 0.5 + 1);
    cursorX += pillW + 18;
  }

  // Main scene title to the right of era pill if room, else neatly on second line inside y <= 185
  if (title) {
    const remainingW = SAFE.right - cursorX;
    if (remainingW >= 420) {
      drawFittedText(ctx, title, cursorX, y + 6, remainingW, {
        fontSize: 28,
        minSize: 24,
        maxLines: 1,
        weight: '700',
        family: FONTS.sans,
        color: titleColor,
        align: 'left',
        baseline: 'top',
      });
    } else {
      drawFittedText(ctx, title, x, y + 50, SAFE.width, {
        fontSize: 28,
        minSize: 24,
        maxLines: 1,
        weight: '700',
        family: FONTS.sans,
        color: titleColor,
        align: 'left',
        baseline: 'top',
      });
    }
  }

  ctx.restore();
}

export function drawHudChip(ctx, x, y, text, opts = {}) {
  const {
    align = 'left',
    accent = PALETTE.googleBlue,
    theme = 'dark',
    bg = null,
    border = null,
    textColor = null,
    maxWidth = 520,
    paddingX = 18,
    paddingY = 9,
    dot = true,
    alpha = 1,
  } = opts;

  if (!text || alpha <= 0.01) return { width: 0, height: 0 };

  const isLight = theme === 'light';
  const fill = bg ?? (isLight ? 'rgba(255, 252, 244, 0.94)' : 'rgba(11, 16, 28, 0.88)');
  const stroke = border ?? (isLight ? 'rgba(26, 34, 48, 0.25)' : accent);
  const fg = textColor ?? (isLight ? PALETTE.ink : '#F4F8FF');

  const dotSpace = dot ? 20 : 0;
  const layout = fitText(ctx, text, Math.max(80, maxWidth - paddingX * 2 - dotSpace), {
    fontSize: 24,
    minSize: 24,
    maxLines: 1,
    weight: '700',
    family: FONTS.sans,
  });

  const chipW = layout.maxLineWidth + paddingX * 2 + dotSpace;
  const chipH = Math.max(44, layout.totalHeight + paddingY * 2);

  let boxX = x;
  if (align === 'center') boxX = x - chipW * 0.5;
  else if (align === 'right') boxX = x - chipW;

  ctx.save();
  ctx.globalAlpha = alpha;
  fillRoundRect(ctx, boxX, y, chipW, chipH, 10, fill);
  strokeRoundRect(ctx, boxX, y, chipW, chipH, 10, stroke, 2);

  if (dot) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(boxX + paddingX + 5, y + chipH * 0.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = fg;
  ctx.font = layout.font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(layout.lines[0], boxX + paddingX + dotSpace, y + chipH * 0.5 + 1);
  ctx.restore();

  return { width: chipW, height: chipH };
}

export function drawRivalCard(ctx, x, y, w, h, opts = {}) {
  const {
    name = 'RIVAL',
    sublabel = '',
    metric = '',
    accent = '#8B9BB4',
    dim = false,
    theme = 'dark',
    monolith = false,
    alpha = 1,
  } = opts;

  if (alpha <= 0.01) return;

  const isLight = theme === 'light';
  const cardBg = monolith
    ? (isLight ? '#232B3B' : '#090D16')
    : (isLight ? 'rgba(255, 252, 246, 0.95)' : 'rgba(16, 22, 36, 0.92)');
  const titleColor = monolith || !isLight ? '#F4F8FF' : PALETTE.ink;
  const subColor = monolith || !isLight ? '#B6C4DC' : PALETTE.inkMuted;

  ctx.save();
  ctx.globalAlpha = alpha * (dim ? 0.52 : 1);

  if (monolith) {
    // Imposing architectural monolith silhouette
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    roundRectPath(ctx, x + 8, y + 10, w, h, 8);
    ctx.fill();

    fillRoundRect(ctx, x, y, w, h, 8, cardBg);
    strokeRoundRect(ctx, x, y, w, h, 8, accent, 2.5);

    // Top geometric crown bar
    fillRoundRect(ctx, x, y, w, 12, 4, accent);

    // Vertical structural ribs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 26);
    ctx.lineTo(x + 20, y + h - 18);
    ctx.moveTo(x + w - 20, y + 26);
    ctx.lineTo(x + w - 20, y + h - 18);
    ctx.stroke();
  } else {
    fillRoundRect(ctx, x, y, w, h, 14, cardBg);
    strokeRoundRect(ctx, x, y, w, h, 14, accent, dim ? 1.5 : 2.5);
    fillRoundRect(ctx, x + 14, y + 14, 6, h - 28, 3, accent);
  }

  const innerX = monolith ? x + w * 0.5 : x + 32;
  const align = monolith ? 'center' : 'left';
  const maxTextW = monolith ? w - 48 : w - 52;

  const nameY = monolith ? y + h * 0.28 : y + 18;
  drawFittedText(ctx, name, innerX, nameY, maxTextW, {
    fontSize: 30,
    minSize: 24,
    maxLines: 1,
    weight: '800',
    family: FONTS.sans,
    color: titleColor,
    align,
    baseline: 'top',
  });

  if (sublabel) {
    drawFittedText(ctx, sublabel, innerX, nameY + 42, maxTextW, {
      fontSize: 24,
      minSize: 24,
      maxLines: 2,
      weight: '500',
      family: FONTS.sans,
      color: subColor,
      align,
      baseline: 'top',
    });
  }

  if (metric) {
    drawFittedText(ctx, metric, innerX, y + h - 46, maxTextW, {
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '700',
      family: FONTS.mono,
      color: accent,
      align,
      baseline: 'top',
    });
  }

  ctx.restore();
}

export function drawSubtitleBand(ctx, text, opts = {}) {
  const {
    alpha = 1,
    theme = 'dark',
    citation = '',
    italic = false,
    secondaryText = '',
  } = opts;

  const hasText = Boolean(text && String(text).trim().length > 0);
  const hasSecondary = Boolean(secondaryText && String(secondaryText).trim().length > 0);
  const hasCitation = Boolean(citation && String(citation).trim().length > 0);
  if ((!hasText && !hasSecondary && !hasCitation) || alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Strictly confined dark gradient backing inside y = 924..1080
  const bandTop = SUBTITLE_BAND.y - 6;
  const grad = ctx.createLinearGradient(0, bandTop, 0, H);
  if (theme === 'light') {
    grad.addColorStop(0, 'rgba(20, 26, 38, 0.0)');
    grad.addColorStop(0.22, 'rgba(18, 24, 34, 0.78)');
    grad.addColorStop(1, 'rgba(12, 16, 24, 0.92)');
  } else {
    grad.addColorStop(0, 'rgba(4, 6, 12, 0.0)');
    grad.addColorStop(0.22, 'rgba(6, 9, 16, 0.82)');
    grad.addColorStop(1, 'rgba(4, 6, 12, 0.95)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, bandTop, W, H - bandTop);

  // Subtle hairlines bracketing the subtitle exclusive band
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(SAFE.left, SUBTITLE_BAND.y + 4);
  ctx.lineTo(SAFE.right, SUBTITLE_BAND.y + 4);
  ctx.stroke();

  const maxW = SAFE.width - 120;
  const family = italic ? FONTS.serif : FONTS.sans;
  const weight = italic ? 'italic 600' : '600';

  if (hasText && hasSecondary) {
    drawFittedText(ctx, text, W * 0.5, SUBTITLE_BAND.y + 18, maxW, {
      fontSize: 30,
      minSize: 24,
      maxLines: 1,
      weight,
      family,
      color: '#F8FAFF',
      align: 'center',
      baseline: 'top',
      shadowColor: 'rgba(0, 0, 0, 0.75)',
      shadowBlur: 8,
      shadowOffsetY: 2,
    });
    drawFittedText(ctx, secondaryText, W * 0.5, SUBTITLE_BAND.y + 62, maxW, {
      fontSize: 26,
      minSize: 24,
      maxLines: 1,
      weight: '500',
      family: FONTS.sans,
      color: '#CBD8F0',
      align: 'center',
      baseline: 'top',
      shadowColor: 'rgba(0, 0, 0, 0.75)',
      shadowBlur: 8,
      shadowOffsetY: 2,
    });
  } else if (hasText) {
    const cy = hasCitation ? SUBTITLE_BAND.centerY - 12 : SUBTITLE_BAND.centerY;
    drawFittedText(ctx, text, W * 0.5, cy, maxW, {
      fontSize: 32,
      minSize: 24,
      maxLines: 2,
      weight,
      family,
      color: '#F8FAFF',
      align: 'center',
      baseline: 'middle',
      shadowColor: 'rgba(0, 0, 0, 0.8)',
      shadowBlur: 10,
      shadowOffsetY: 2,
    });
  }

  if (hasCitation) {
    drawFittedText(ctx, citation, SAFE.right, SUBTITLE_BAND.y + SUBTITLE_BAND.h - 14, 700, {
      fontSize: 20,
      minSize: 18,
      maxLines: 1,
      weight: '500',
      family: FONTS.serif,
      color: 'rgba(220, 232, 255, 0.72)',
      align: 'right',
      baseline: 'bottom',
      allowMicro: true,
    });
  }

  ctx.restore();
}
