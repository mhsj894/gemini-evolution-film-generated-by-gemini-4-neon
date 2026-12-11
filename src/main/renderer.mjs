import {
  SCENES,
  TOTAL_DURATION,
  BAR_SEC,
  clamp,
  lerp,
  smoothstep,
  easeInOutCubic,
  getTimelineState,
} from '../beat/timeline.mjs';
import {
  W,
  H,
  SAFE,
  SUBTITLE_BAND,
  PALETTE,
  drawGlowCircle,
} from '../kit/canvas.mjs';
import { drawSubtitleBand } from '../kit/ui.mjs';
import { drawTimelineRail, drawGeminiSpark } from '../rig/spark.mjs';
import { SCENE_RENDERERS } from '../scenes/index.mjs';

const DEFAULT_TRANSITION_PRE = 0.22;
const DEFAULT_TRANSITION_POST = 0.28;
const DEFAULT_TRANSITION_DUR = DEFAULT_TRANSITION_PRE + DEFAULT_TRANSITION_POST; // 0.50s (1 beat @ 120 BPM)

const DRAG_MATCH_PRE = 0.16;
const DRAG_MATCH_POST = 0.20;
const DRAG_MATCH_DUR = DRAG_MATCH_PRE + DRAG_MATCH_POST; // 0.36s silky cross-dissolve for 08->09

let offscreenPool = null;

/**
 * Lazily create two reusable 1920x1080 offscreen canvases in browser environments.
 * Returns null in headless Node environments without `document`.
 */
function getOffscreenPool() {
  if (offscreenPool) return offscreenPool;
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const prevCanvas = document.createElement('canvas');
    prevCanvas.width = W;
    prevCanvas.height = H;
    const nextCanvas = document.createElement('canvas');
    nextCanvas.width = W;
    nextCanvas.height = H;
    const prevCtx = prevCanvas.getContext('2d');
    const nextCtx = nextCanvas.getContext('2d');
    if (prevCtx && nextCtx) {
      offscreenPool = { prevCanvas, nextCanvas, prevCtx, nextCtx };
      return offscreenPool;
    }
  }
  return null;
}

/**
 * Resolve UI theme ('light' | 'dark') for global overlays (rail, subtitles).
 */
function resolveOverlayTheme(scene) {
  if (!scene) return 'dark';
  if (scene.id === 'intro') return 'light';
  if (scene.phase === 1) return 'light';
  return 'dark';
}

function getThemeBackdropColor(theme) {
  return theme === 'light'
    ? (PALETTE?.phase1?.bg || '#F4F1E8')
    : (PALETTE?.phase3?.bg || '#06080E');
}

function computeRailAlpha(scene, localT) {
  if (!scene) return 1;
  if (scene.id === 'intro') {
    return smoothstep(3.0, 4.6, localT);
  }
  if (scene.id === 'outro') {
    return 1 - smoothstep(0.4, 2.6, localT);
  }
  return 1;
}

function resolveTransitionStyle(prevIndex) {
  if (prevIndex === 8) return 'drag-match';
  if (prevIndex === 5 || prevIndex === 6 || prevIndex === 11 || prevIndex === 15) return 'iris';
  if (prevIndex === 9 || prevIndex === 10) return 'dramatic';
  if (prevIndex === 16) return 'pullback';
  return 'whip';
}

/**
 * Find active boundary transition window containing timestamp `t`, if any.
 */
function findActiveTransition(t) {
  for (let i = 0; i < SCENES.length - 1; i++) {
    const prevScene = SCENES[i];
    const nextScene = SCENES[i + 1];
    const boundaryT = nextScene.startSec;
    const style = resolveTransitionStyle(i);
    const pre = style === 'drag-match' ? DRAG_MATCH_PRE : DEFAULT_TRANSITION_PRE;
    const post = style === 'drag-match' ? DRAG_MATCH_POST : DEFAULT_TRANSITION_POST;
    const dur = style === 'drag-match' ? DRAG_MATCH_DUR : DEFAULT_TRANSITION_DUR;
    const winStart = boundaryT - pre;
    const winEnd = boundaryT + post;

    if (t >= winStart && t < winEnd) {
      const u = clamp((t - winStart) / dur, 0, 1);
      return {
        prevIndex: i,
        prevScene,
        nextScene,
        boundaryT,
        style,
        winStart,
        winEnd,
        dur,
        u,
        e: easeInOutCubic(u),
      };
    }
  }
  return null;
}

/**
 * Render a single scene (backdrop + scene content) cleanly into a target 2D context.
 */
function renderSceneToContext(targetCtx, scene, state) {
  const renderer = SCENE_RENDERERS[scene.id];
  const theme = resolveOverlayTheme(scene);

  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.globalAlpha = 1;
  targetCtx.globalCompositeOperation = 'source-over';
  targetCtx.clearRect(0, 0, W, H);

  targetCtx.fillStyle = getThemeBackdropColor(theme);
  targetCtx.fillRect(0, 0, W, H);

  const zoom = Number.isFinite(state.transitionZoom) ? state.transitionZoom : 1;
  targetCtx.save();
  if (Math.abs(zoom - 1) > 0.0001) {
    targetCtx.translate(W * 0.5, H * 0.5);
    targetCtx.scale(zoom, zoom);
    targetCtx.translate(-W * 0.5, -H * 0.5);
  }
  if (renderer && typeof renderer.render === 'function') {
    renderer.render(targetCtx, state.localT, state);
  }
  targetCtx.restore();
  targetCtx.restore();
}

function drawTransformedCanvas(ctx, canvas, opts = {}) {
  const {
    dx = 0,
    dy = 0,
    scale = 1,
    pivotX = W * 0.5,
    pivotY = H * 0.5,
    alpha = 1,
  } = opts;
  if (alpha <= 0.005) return;

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  if (dx !== 0 || dy !== 0 || Math.abs(scale - 1) > 0.0001) {
    ctx.translate(pivotX + dx, pivotY + dy);
    ctx.scale(scale, scale);
    ctx.translate(-pivotX, -pivotY);
  }
  ctx.drawImage(canvas, 0, 0);
  ctx.restore();
}

function compositeWhipTransition(ctx, prevCanvas, nextCanvas, tr, t) {
  const { u, e, nextScene } = tr;
  const slant = 180;
  const accent = nextScene.accent || '#4285F4';

  // 1. Outgoing scene glides left & settles slightly back
  const prevDx = -e * 320;
  const prevScale = 1 - e * 0.05;
  const prevAlpha = 1 - smoothstep(0.15, 0.95, u);
  drawTransformedCanvas(ctx, prevCanvas, {
    dx: prevDx,
    scale: prevScale,
    alpha: prevAlpha,
  });

  // 2. Diagonal clip wipe revealing incoming scene gliding in from right
  const seamTopX = lerp(W + slant + 8, -8, e);
  const seamBotX = seamTopX - slant;
  const nextDx = (1 - e) * 380 * (1 - smoothstep(0.50, 0.82, u));
  const nextScale = 1 + (1 - e) * 0.04;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(seamTopX, 0);
  ctx.lineTo(W + 40, 0);
  ctx.lineTo(W + 40, H);
  ctx.lineTo(seamBotX, H);
  ctx.closePath();
  ctx.clip();

  // Ensure crisp solid fill inside clip if nextCanvas edge is slightly right-shifted
  ctx.fillStyle = getThemeBackdropColor(resolveOverlayTheme(nextScene));
  ctx.fillRect(0, 0, W, H);
  drawTransformedCanvas(ctx, nextCanvas, {
    dx: nextDx,
    scale: nextScale,
    alpha: 1,
  });
  ctx.restore();

  // 3. Sleek glowing accent light ribbon + subtle Gemini Spark comet streak along diagonal seam
  const ribbonEnv = Math.sin(u * Math.PI);
  if (ribbonEnv > 0.01) {
    ctx.save();
    // Soft perpendicular glow ribbon
    const midX = (seamTopX + seamBotX) * 0.5;
    const glowGrad = ctx.createLinearGradient(midX - 54, 0, midX + 54, 0);
    glowGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    glowGrad.addColorStop(0.35, accent);
    glowGrad.addColorStop(0.5, '#FFFFFF');
    glowGrad.addColorStop(0.65, accent);
    glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.strokeStyle = glowGrad;
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.globalAlpha = ribbonEnv * 0.34;
    ctx.beginPath();
    ctx.moveTo(seamTopX, -10);
    ctx.lineTo(seamBotX, H + 10);
    ctx.stroke();

    // Crisp specular edge hairline
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = ribbonEnv * 0.78;
    ctx.beginPath();
    ctx.moveTo(seamTopX, -10);
    ctx.lineTo(seamBotX, H + 10);
    ctx.stroke();

    // Subtle Gemini Spark comet streak racing down the diagonal seam
    const cometFrac = lerp(0.14, 0.86, e);
    const cometX = lerp(seamTopX, seamBotX, cometFrac);
    const cometY = lerp(0, H, cometFrac);
    const tailFrac = Math.max(0, cometFrac - 0.16);
    const tailX = lerp(seamTopX, seamBotX, tailFrac);
    const tailY = lerp(0, H, tailFrac);

    const trailGrad = ctx.createLinearGradient(tailX, tailY, cometX, cometY);
    trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    trailGrad.addColorStop(0.5, accent);
    trailGrad.addColorStop(1, '#FFFFFF');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 6;
    ctx.globalAlpha = ribbonEnv * 0.85;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(cometX, cometY);
    ctx.stroke();

    drawGeminiSpark(ctx, cometX, cometY, 20 * (0.65 + 0.35 * ribbonEnv), t, {
      mood: 'triumphant',
      accent,
      secondary: '#FFFFFF',
      glowIntensity: 1.15,
      alpha: ribbonEnv * 0.92,
      pulse: ribbonEnv,
    });
    ctx.restore();
  }
}

function compositeIrisTransition(ctx, prevCanvas, nextCanvas, tr) {
  const { u, e, prevScene, nextScene } = tr;
  const cx = W * 0.5;
  const cy = H * 0.48;
  const radius = e * 2350;

  // 1. Outgoing scene gently pushes in underneath
  const prevScale = 1 + e * 0.06;
  drawTransformedCanvas(ctx, prevCanvas, {
    scale: prevScale,
    pivotX: cx,
    pivotY: cy,
    alpha: 1,
  });

  // 2. Expanding circular/star-portal iris revealing incoming scene
  if (radius > 0.5) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(nextCanvas, 0, 0);
    ctx.restore();
  }

  // 3. Soft glowing spectral ring edge along the portal perimeter
  const ringFade = smoothstep(0.0, 0.08, u) * (1 - smoothstep(0.50, 0.86, u));
  if (radius > 4 && radius < 1550 && ringFade > 0.01) {
    const accent = nextScene.accent || '#FFB830';
    const prevAccent = prevScene.accent || '#4285F4';
    ctx.save();

    // Outer spectral aura ring
    ctx.strokeStyle = prevAccent;
    ctx.lineWidth = 36;
    ctx.globalAlpha = ringFade * 0.24;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Mid accent glow ring
    ctx.strokeStyle = accent;
    ctx.lineWidth = 14;
    ctx.globalAlpha = ringFade * 0.56;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp luminous inner portal rim
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = ringFade * 0.88;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}

function compositeDragMatchTransition(ctx, prevCanvas, nextCanvas, tr) {
  const { u } = tr;
  const prevAlpha = 1 - smoothstep(0.0, 0.48, u);
  const nextAlpha = smoothstep(0.44, 1.0, u);

  ctx.save();
  ctx.fillStyle = '#06080E';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  drawTransformedCanvas(ctx, prevCanvas, { alpha: prevAlpha });
  drawTransformedCanvas(ctx, nextCanvas, { alpha: nextAlpha });
}

function compositeDramaticTransition(ctx, prevCanvas, nextCanvas, tr) {
  const { u, prevScene } = tr;
  const cx = W * 0.5;
  const cy = H * 0.48;

  ctx.save();
  ctx.fillStyle = '#06080E';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  if (prevScene.id === 'scene09') {
    // 09 -> 10: Cinema dip-through-shadow crossfade + soft scanline veil
    const prevAlpha = 1 - smoothstep(0.0, 0.54, u);
    const nextAlpha = smoothstep(0.42, 1.0, u);

    drawTransformedCanvas(ctx, prevCanvas, { alpha: prevAlpha });
    drawTransformedCanvas(ctx, nextCanvas, { alpha: nextAlpha });

    const veilAlpha = Math.sin(u * Math.PI);
    if (veilAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 12, 18, 0.58)';
      ctx.globalAlpha = veilAlpha * 0.42;
      for (let sy = 0; sy < H; sy += 6) {
        ctx.fillRect(0, sy, W, 2);
      }
      ctx.restore();
    }
    return;
  }

  // 10 -> 11: Subtle zoom-in + warm golden radial flare peaking at u = 0.44 (exact downbeat)
  const prevScale = 1 + 0.042 * smoothstep(0.0, 0.44, u);
  const prevAlpha = 1 - smoothstep(0.06, 0.42, u);
  const nextScale = 1 + 0.032 * (1 - smoothstep(0.44, 1.0, u));
  const nextAlpha = smoothstep(0.45, 0.88, u);

  drawTransformedCanvas(ctx, prevCanvas, {
    scale: prevScale,
    pivotX: cx,
    pivotY: cy,
    alpha: prevAlpha,
  });
  drawTransformedCanvas(ctx, nextCanvas, {
    scale: nextScale,
    pivotX: cx,
    pivotY: cy,
    alpha: nextAlpha,
  });

  const flareEnv = u <= 0.44
    ? Math.pow(smoothstep(0.0, 0.44, u), 1.35)
    : Math.pow(1 - smoothstep(0.44, 1.0, u), 1.35);

  if (flareEnv > 0.01) {
    ctx.save();
    const flareR = lerp(220, 1240, flareEnv);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, flareR);
    grad.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
    grad.addColorStop(0.28, 'rgba(255, 184, 48, 0.72)');
    grad.addColorStop(0.65, 'rgba(255, 140, 36, 0.24)');
    grad.addColorStop(1, 'rgba(255, 184, 48, 0)');
    ctx.globalAlpha = flareEnv * 0.72;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

function compositePullbackTransition(ctx, prevCanvas, nextCanvas, tr) {
  const { u, e } = tr;
  const cx = W * 0.5;
  const cy = H * 0.5;

  ctx.save();
  ctx.fillStyle = PALETTE?.phase3?.bg || '#06080E';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  drawGlowCircle(ctx, cx, cy, 620, '#FFB830', 0.16 * Math.sin(u * Math.PI));

  // Outro 4x4 matrix gracefully scales in (1.08 -> 1.0)
  const nextScale = lerp(1.08, 1.0, e);
  const nextAlpha = smoothstep(0.12, 0.94, u);
  drawTransformedCanvas(ctx, nextCanvas, {
    scale: nextScale,
    pivotX: cx,
    pivotY: cy,
    alpha: nextAlpha,
  });

  // Scene 16 warm Cat crest zooms back (1.0 -> 0.78) and fades out
  const prevScale = lerp(1.0, 0.78, e);
  const prevAlpha = 1 - smoothstep(0.04, 0.84, u);
  drawTransformedCanvas(ctx, prevCanvas, {
    scale: prevScale,
    pivotX: cx,
    pivotY: cy,
    alpha: prevAlpha,
  });
}

function resolveSubtitleInfo(scene, renderer, state, theme) {
  let subtitleResult = '';
  if (renderer && typeof renderer.getSubtitle === 'function') {
    subtitleResult = renderer.getSubtitle(state.localT, state);
  } else if (scene.subtitle) {
    subtitleResult = scene.subtitle;
  }
  if (!subtitleResult) return null;

  if (typeof subtitleResult === 'string') {
    if (subtitleResult.trim().length === 0) return null;
    const dur = Math.max(0.5, scene.endSec - scene.startSec);
    const subFadeIn = smoothstep(0.08, 0.35, state.localT);
    const subFadeOut = 1 - smoothstep(Math.max(0.5, dur - 0.3), dur, state.localT);
    const alpha = clamp(Math.min(subFadeIn, subFadeOut), 0, 1);
    return alpha > 0.01 ? { text: subtitleResult, alpha, theme } : null;
  }

  if (typeof subtitleResult === 'object' && subtitleResult.text) {
    return {
      text: subtitleResult.text,
      alpha: subtitleResult.alpha ?? 1,
      theme: subtitleResult.theme ?? theme,
      citation: subtitleResult.citation,
      italic: subtitleResult.italic,
      secondaryText: subtitleResult.secondaryText,
    };
  }
  return null;
}

function drawSubtitleBridgeBacking(ctx, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const bandTop = SUBTITLE_BAND.y - 6;
  const grad = ctx.createLinearGradient(0, bandTop, 0, H);
  grad.addColorStop(0, 'rgba(6, 9, 16, 0.0)');
  grad.addColorStop(0.22, 'rgba(6, 9, 16, 0.80)');
  grad.addColorStop(1, 'rgba(4, 6, 12, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, bandTop, W, H - bandTop);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(SAFE.left, SUBTITLE_BAND.y + 4);
  ctx.lineTo(SAFE.right, SUBTITLE_BAND.y + 4);
  ctx.stroke();
  ctx.restore();
}

function drawBlendedSubtitleBand(ctx, prevScene, nextScene, prevState, nextState, tr) {
  const { u, e, winStart, winEnd } = tr;
  const prevRenderer = SCENE_RENDERERS[prevScene.id];
  const nextRenderer = SCENE_RENDERERS[nextScene.id];
  const prevTheme = resolveOverlayTheme(prevScene);
  const nextTheme = resolveOverlayTheme(nextScene);

  const prevSub = resolveSubtitleInfo(prevScene, prevRenderer, prevState, prevTheme);
  const nextSub = resolveSubtitleInfo(nextScene, nextRenderer, nextState, nextTheme);

  // Also check subtitle state at transition edges so backing band never flickers when bridging two subtitled scenes
  const prevEdgeState = getTimelineState(clamp(winStart, prevScene.startSec, prevScene.endSec - 0.001));
  const nextEdgeState = getTimelineState(clamp(winEnd, nextScene.startSec, nextScene.endSec));
  const prevEdgeSub = resolveSubtitleInfo(prevScene, prevRenderer, prevEdgeState, prevTheme);
  const nextEdgeSub = resolveSubtitleInfo(nextScene, nextRenderer, nextEdgeState, nextTheme);

  if (prevEdgeSub && nextEdgeSub) {
    const bridgeAlpha = lerp(prevEdgeSub.alpha, nextEdgeSub.alpha, e);
    drawSubtitleBridgeBacking(ctx, bridgeAlpha);
  }

  if (prevSub) {
    const outAlpha = prevSub.alpha * (1 - smoothstep(0.0, 0.50, u));
    if (outAlpha > 0.01) {
      drawSubtitleBand(ctx, prevSub.text, {
        alpha: outAlpha,
        theme: prevSub.theme,
        citation: prevSub.citation,
        italic: prevSub.italic,
        secondaryText: prevSub.secondaryText,
      });
    }
  }

  if (nextSub) {
    const inAlpha = nextSub.alpha * smoothstep(0.46, 1.0, u);
    if (inAlpha > 0.01) {
      drawSubtitleBand(ctx, nextSub.text, {
        alpha: inAlpha,
        theme: nextSub.theme,
        citation: nextSub.citation,
        italic: nextSub.italic,
        secondaryText: nextSub.secondaryText,
      });
    }
  }
}

function drawBlendedTimelineRail(ctx, safeT, liveState, prevScene, nextScene, prevState, nextState, tr) {
  const { u } = tr;
  const prevTheme = resolveOverlayTheme(prevScene);
  const nextTheme = resolveOverlayTheme(nextScene);
  const prevBaseAlpha = computeRailAlpha(prevScene, prevState.localT);
  const nextBaseAlpha = computeRailAlpha(nextScene, nextState.localT);

  // Use continuous live timestamp for rail bead & BAR readout so spark moves smoothly across cut
  const prevRailState = { ...liveState, scene: prevScene, sceneIndex: prevScene.index };
  const nextRailState = { ...liveState, scene: nextScene, sceneIndex: nextScene.index };

  const outWeight = 1 - smoothstep(0.32, 0.96, u);
  const inWeight = smoothstep(0.04, 0.68, u);

  if (prevBaseAlpha * outWeight > 0.01) {
    drawTimelineRail(ctx, prevRailState, prevTheme, {
      alpha: prevBaseAlpha * outWeight,
    });
  }
  if (nextBaseAlpha * inWeight > 0.01) {
    drawTimelineRail(ctx, nextRailState, nextTheme, {
      alpha: nextBaseAlpha * inWeight,
    });
  }
}

/**
 * Pure deterministic master renderer for a given timestamp `t` in [0, TOTAL_DURATION].
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} t
 * @param {object} [options]
 */
export function renderAt(ctx, t, options = {}) {
  const safeT = clamp(Number.isFinite(t) ? t : 0, 0, TOTAL_DURATION);
  const state = getTimelineState(safeT);
  const transition = findActiveTransition(safeT);
  const pool = transition ? getOffscreenPool() : null;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  if (transition && pool) {
    const { prevScene, nextScene, style } = transition;
    const prevT = Math.min(safeT, prevScene.endSec - 0.001);
    const nextT = Math.max(safeT, nextScene.startSec);
    const prevState = getTimelineState(prevT);
    const nextState = getTimelineState(nextT);

    // Render outgoing & incoming scenes independently into deterministic offscreen buffers
    renderSceneToContext(pool.prevCtx, prevScene, prevState);
    renderSceneToContext(pool.nextCtx, nextScene, nextState);

    // Composite story-matched transition onto main canvas
    if (style === 'iris') {
      compositeIrisTransition(ctx, pool.prevCanvas, pool.nextCanvas, transition);
    } else if (style === 'drag-match') {
      compositeDragMatchTransition(ctx, pool.prevCanvas, pool.nextCanvas, transition);
    } else if (style === 'dramatic') {
      compositeDramaticTransition(ctx, pool.prevCanvas, pool.nextCanvas, transition);
    } else if (style === 'pullback') {
      compositePullbackTransition(ctx, pool.prevCanvas, pool.nextCanvas, transition);
    } else {
      compositeWhipTransition(ctx, pool.prevCanvas, pool.nextCanvas, transition, safeT);
    }

    // Smoothly cross-blend top timeline rail & bottom subtitle band across boundary
    drawBlendedTimelineRail(ctx, safeT, state, prevScene, nextScene, prevState, nextState, transition);
    drawBlendedSubtitleBand(ctx, prevScene, nextScene, prevState, nextState, transition);

    ctx.restore();
    return;
  }

  // Steady-state single-scene render
  const scene = state.scene || SCENES[0];
  const renderer = SCENE_RENDERERS[scene.id];
  const theme = resolveOverlayTheme(scene);

  renderSceneToContext(ctx, scene, state);

  const railAlpha = computeRailAlpha(scene, state.localT);
  if (railAlpha > 0.01) {
    drawTimelineRail(ctx, state, theme, { alpha: railAlpha });
  }

  const subInfo = resolveSubtitleInfo(scene, renderer, state, theme);
  if (subInfo) {
    drawSubtitleBand(ctx, subInfo.text, {
      alpha: subInfo.alpha,
      theme: subInfo.theme,
      citation: subInfo.citation,
      italic: subInfo.italic,
      secondaryText: subInfo.secondaryText,
    });
  }

  ctx.restore();
}
