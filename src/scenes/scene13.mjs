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
  FONTS,
  PALETTE,
  fillRoundRect,
  strokeRoundRect,
  drawSpectralBackdrop,
  drawGlowCircle,
  drawGrid,
  drawFittedText,
} from '../kit/canvas.mjs';
import { drawEraHeader, drawHudChip } from '../kit/ui.mjs';
import { drawGeminiSpark } from '../rig/spark.mjs';

const PRISM_COLORS = ['#FF3B6B', '#FFAA2B', '#34F5A6', '#4CC9FF', '#9B6BFF'];

// Deterministic 3D sp3 Tetrahedral Diamond Cubic Cluster
function buildDiamondGeometry() {
  const s = 1 / Math.sqrt(3);
  // Core atom + 4 tetrahedral sp3 vertices + 6 octahedral edge-crown vertices + 4 outer apex tips
  const rawVerts = [
    // 0: Center Carbon
    { x: 0, y: 0, z: 0, kind: 'core' },
    // 1..4: Inner sp3 Tetrahedral shell
    { x: s * 0.48, y: s * 0.48, z: s * 0.48, kind: 'sp3' },
    { x: s * 0.48, y: -s * 0.48, z: -s * 0.48, kind: 'sp3' },
    { x: -s * 0.48, y: s * 0.48, z: -s * 0.48, kind: 'sp3' },
    { x: -s * 0.48, y: -s * 0.48, z: s * 0.48, kind: 'sp3' },
    // 5..10: Octahedral girdle forming faceted diamond cut
    { x: 0.96, y: 0, z: 0, kind: 'crown' },
    { x: -0.96, y: 0, z: 0, kind: 'crown' },
    { x: 0, y: 0.96, z: 0, kind: 'crown' },
    { x: 0, y: -0.96, z: 0, kind: 'crown' },
    { x: 0, y: 0, z: 0.96, kind: 'crown' },
    { x: 0, y: 0, z: -0.96, kind: 'crown' },
    // 11..14: Outer tetrahedral crystal vertices
    { x: s * 1.12, y: s * 1.12, z: s * 1.12, kind: 'apex' },
    { x: s * 1.12, y: -s * 1.12, z: -s * 1.12, kind: 'apex' },
    { x: -s * 1.12, y: s * 1.12, z: -s * 1.12, kind: 'apex' },
    { x: -s * 1.12, y: -s * 1.12, z: s * 1.12, kind: 'apex' },
  ];

  // sp3 covalent bonds + crystal lattice struts
  const edges = [
    // Center to inner tetrahedron
    [0, 1], [0, 2], [0, 3], [0, 4],
    // Inner tetrahedron frame
    [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4],
    // Inner sp3 to outer apex
    [1, 11], [2, 12], [3, 13], [4, 14],
    // Inner sp3 to octahedral girdle
    [1, 5], [1, 7], [1, 9],
    [2, 5], [2, 8], [2, 10],
    [3, 6], [3, 7], [3, 10],
    [4, 6], [4, 8], [4, 9],
    // Octahedral facets
    [5, 7], [5, 8], [5, 9], [5, 10],
    [6, 7], [6, 8], [6, 9], [6, 10],
    [7, 9], [9, 8], [8, 10], [10, 7],
    // Apex to girdle
    [11, 5], [11, 7], [11, 9],
    [12, 5], [12, 8], [12, 10],
    [13, 6], [13, 7], [13, 10],
    [14, 6], [14, 8], [14, 9],
  ];

  // Translucent diamond cut faces (octahedral + tetrahedral crown facets)
  const faces = [
    [5, 7, 9], [5, 9, 8], [5, 8, 10], [5, 10, 7],
    [6, 9, 7], [6, 8, 9], [6, 10, 8], [6, 7, 10],
    [11, 5, 7], [11, 7, 9], [11, 9, 5],
    [12, 5, 10], [12, 10, 8], [12, 8, 5],
    [13, 6, 7], [13, 7, 10], [13, 10, 6],
    [14, 6, 9], [14, 9, 8], [14, 8, 6],
  ];

  return { rawVerts, edges, faces };
}

const DIAMOND = buildDiamondGeometry();

// Precompute deterministic crystal shatter shards & ambient lab motes
function buildShards() {
  const rng = createRng('scene13-shatter-shards');
  const shards = [];
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2 + rng.range(-0.14, 0.14);
    const speed = rng.range(115, 340);
    shards.push({
      angle,
      speed,
      size: rng.range(9, 25),
      aspect: rng.range(0.45, 0.85),
      spin: rng.range(-6, 6),
      rot0: rng.range(0, Math.PI * 2),
      color: i % 4 === 0 ? '#FFFFFF' : PRISM_COLORS[i % PRISM_COLORS.length],
      trail: rng.range(22, 62),
    });
  }
  return shards;
}

const SHARDS = buildShards();

function rotateAndProject(verts, cx, cy, scale, yaw, pitch, roll) {
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const fov = 960;

  return verts.map((v) => {
    // Yaw (Y axis)
    const x1 = v.x * cyaw + v.z * syaw;
    const z1 = -v.x * syaw + v.z * cyaw;
    const y1 = v.y;

    // Pitch (X axis)
    const y2 = y1 * cp - z1 * sp;
    const z2 = y1 * sp + z1 * cp;
    const x2 = x1;

    // Roll (Z axis)
    const x3 = x2 * cr - y2 * sr;
    const y3 = x2 * sr + y2 * cr;
    const z3 = z2;

    const wx = x3 * scale;
    const wy = y3 * scale;
    const wz = z3 * scale;
    const persp = fov / (fov - wz);

    return {
      sx: cx + wx * persp,
      sy: cy + wy * persp,
      z: wz,
      persp,
      kind: v.kind,
    };
  });
}

function drawOpticalBench(ctx, t, accent) {
  // Subtle calibrated optical-bench grid & axis
  drawGrid(ctx, {
    x: 90,
    y: 175,
    w: 1740,
    h: 720,
    step: 60,
    majorEvery: 3,
    color: 'rgba(180, 212, 255, 0.035)',
    majorColor: 'rgba(200, 226, 255, 0.075)',
  });

  // Carbon 6 C orbital watermark behind center lattice
  ctx.save();
  const cx = 920;
  const cy = 535;
  ctx.strokeStyle = 'rgba(200, 224, 255, 0.09)';
  ctx.lineWidth = 1.5;
  for (const r of [310, 385]) {
    ctx.beginPath();
    ctx.setLineDash([8, 12]);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // 2-4 valence electrons drifting silently on watermark shells
  for (let i = 0; i < 2; i++) {
    const a = t * 0.35 + i * Math.PI;
    ctx.fillStyle = 'rgba(200, 228, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 310, cy + Math.sin(a) * 310, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const a = -t * 0.24 + (i * Math.PI) / 2;
    ctx.fillStyle = 'rgba(140, 200, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 385, cy + Math.sin(a) * 385, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint atomic watermark tag
  ctx.fillStyle = 'rgba(220, 236, 255, 0.13)';
  ctx.font = `800 30px ${FONTS.sans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('6 号元素 碳 · 金刚石晶格', cx, 202);

  // Horizontal optical bench baseline at y = 835
  const railY = 836;
  ctx.strokeStyle = 'rgba(200, 224, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(130, railY);
  ctx.lineTo(1790, railY);
  ctx.stroke();

  for (let x = 160; x <= 1760; x += 80) {
    const major = (x - 160) % 240 === 0;
    ctx.strokeStyle = major ? 'rgba(232, 244, 255, 0.42)' : 'rgba(180, 210, 255, 0.18)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, railY - (major ? 10 : 5));
    ctx.lineTo(x, railY + (major ? 10 : 5));
    ctx.stroke();
  }

  // Optical centerline dashed guide
  ctx.strokeStyle = 'rgba(180, 212, 255, 0.12)';
  ctx.setLineDash([6, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(140, 535);
  ctx.lineTo(1780, 535);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawDiamondLattice(ctx, proj, localBar, pulse, blastStrength) {
  ctx.save();

  // 1. Depth-sorted translucent diamond facets
  const sortedFaces = DIAMOND.faces
    .map((indices) => {
      const pts = indices.map((idx) => proj[idx]);
      const avgZ = (pts[0].z + pts[1].z + pts[2].z) / 3;
      // 2D cross product for pseudo-normal lighting
      const ax = pts[1].sx - pts[0].sx;
      const ay = pts[1].sy - pts[0].sy;
      const bx = pts[2].sx - pts[0].sx;
      const by = pts[2].sy - pts[0].sy;
      const cross = ax * by - ay * bx;
      return { pts, avgZ, cross };
    })
    .sort((a, b) => a.avgZ - b.avgZ);

  const dispersionGlow = smoothstep(0.95, 1.5, localBar);

  for (let i = 0; i < sortedFaces.length; i++) {
    const { pts, avgZ, cross } = sortedFaces[i];
    const facing = cross > 0;
    const fresnel = clamp(0.06 + (avgZ + 220) / 1400, 0.05, 0.24);
    const facetAlpha = (facing ? fresnel * 1.15 : fresnel * 0.55) + blastStrength * 0.08;

    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    ctx.lineTo(pts[1].sx, pts[1].sy);
    ctx.lineTo(pts[2].sx, pts[2].sy);
    ctx.closePath();

    const grad = ctx.createLinearGradient(pts[0].sx, pts[0].sy, pts[2].sx, pts[2].sy);
    if (dispersionGlow > 0.1 && i % 5 === 0) {
      grad.addColorStop(0, `rgba(235, 246, 255, ${facetAlpha})`);
      grad.addColorStop(1, `rgba(120, 210, 255, ${facetAlpha * 0.65})`);
    } else {
      grad.addColorStop(0, `rgba(244, 248, 255, ${facetAlpha})`);
      grad.addColorStop(1, `rgba(145, 195, 255, ${facetAlpha * 0.4})`);
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = facing
      ? `rgba(232, 244, 255, ${0.26 + blastStrength * 0.22})`
      : 'rgba(155, 195, 255, 0.12)';
    ctx.lineWidth = facing ? 1.4 : 0.9;
    ctx.stroke();
  }

  // 2. Depth-sorted crystal lattice bonds
  const sortedEdges = DIAMOND.edges
    .map(([a, b]) => {
      const pa = proj[a];
      const pb = proj[b];
      const isCoreBond = a === 0 || b === 0 || (a <= 4 && b <= 4);
      return { pa, pb, z: (pa.z + pb.z) * 0.5, isCoreBond };
    })
    .sort((a, b) => a.z - b.z);

  for (const edge of sortedEdges) {
    const depthAlpha = clamp(0.28 + (edge.z + 240) / 600, 0.2, 0.92);
    ctx.strokeStyle = edge.isCoreBond
      ? `rgba(255, 255, 255, ${Math.min(1, depthAlpha + 0.18)})`
      : `rgba(195, 228, 255, ${depthAlpha * 0.8})`;
    ctx.lineWidth = edge.isCoreBond ? 2.8 + pulse * 0.7 : 1.7;
    ctx.beginPath();
    ctx.moveTo(edge.pa.sx, edge.pa.sy);
    ctx.lineTo(edge.pb.sx, edge.pb.sy);
    ctx.stroke();
  }

  // 3. Carbon atom nodes (sorted back-to-front)
  const sortedVerts = proj
    .map((p, idx) => ({ ...p, idx }))
    .sort((a, b) => a.z - b.z);

  for (const v of sortedVerts) {
    const baseR = v.kind === 'core' ? 11 : v.kind === 'sp3' ? 7.5 : v.kind === 'apex' ? 6.5 : 5;
    const r = baseR * v.persp;
    if (v.kind === 'core' || v.kind === 'sp3') {
      drawGlowCircle(ctx, v.sx, v.sy, r * 3.2, '#E8F4FF', 0.28 + blastStrength * 0.25);
    }
    ctx.fillStyle = v.kind === 'core' ? '#FFFFFF' : '#E8F4FF';
    ctx.beginPath();
    ctx.arc(v.sx, v.sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7CC4FF';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  ctx.restore();
}

function drawCheckBadge(ctx, x, y, progress, color) {
  if (progress <= 0.01) return;
  const s = easeOutBack(clamp(progress, 0, 1));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  drawGlowCircle(ctx, 0, 0, 26, color, 0.35);

  ctx.fillStyle = 'rgba(8, 13, 24, 0.92)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp vector checkmark
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 0.5);
  ctx.lineTo(-1.5, 5);
  ctx.lineTo(6.5, -4.5);
  ctx.stroke();
  ctx.restore();
}

function drawLaserAndDispersion(ctx, proj, localBar, localT, pulse) {
  const cx = 920;
  const cy = 535;
  const emitterX = 240;

  // Find leftmost & rightmost projected diamond vertices for clean optical entry/exit
  let entryPt = proj[6];
  let exitPt = proj[5];
  for (const p of proj) {
    if (p.sx < entryPt.sx) entryPt = p;
    if (p.sx > exitPt.sx) exitPt = p;
  }
  const entryX = lerp(entryPt.sx, cx - 185, 0.4);
  const entryY = lerp(entryPt.sy, cy, 0.45);
  const exitX = lerp(exitPt.sx, cx + 185, 0.4);
  const exitY = lerp(exitPt.sy, cy, 0.45);

  // Bar 1 (0..1.0): Crimson-amber incoming problem laser
  const beamProgress = clamp(invLerp(0.18, 0.72, localBar), 0, 1);
  if (beamProgress > 0.01) {
    const endX = lerp(emitterX, entryX, easeOutCubic(beamProgress));
    const endY = lerp(cy, entryY, easeOutCubic(beamProgress));

    ctx.save();
    // Outer glow
    ctx.strokeStyle = 'rgba(255, 77, 42, 0.34)';
    ctx.lineWidth = 18 + pulse * 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(emitterX, cy);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Inner amber-crimson beam
    const inGrad = ctx.createLinearGradient(emitterX, cy, endX, endY);
    inGrad.addColorStop(0, '#FF4D2A');
    inGrad.addColorStop(0.65, '#FF9E2C');
    inGrad.addColorStop(1, '#FFF1C2');
    ctx.strokeStyle = inGrad;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(emitterX, cy);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Traveling energy pulses along incoming beam
    for (let k = 0; k < 3; k++) {
      const f = ((localT * 1.45 + k * 0.33) % 1) * beamProgress;
      const px = lerp(emitterX, entryX, f);
      const py = lerp(cy, entryY, f);
      drawGlowCircle(ctx, px, py, 16, '#FFAA2B', 0.65);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (beamProgress > 0.95) {
      drawGlowCircle(ctx, entryX, entryY, 34 + pulse * 10, '#FFAA2B', 0.55);
    }
    ctx.restore();

    // Incoming problem label chip
    const tagAlpha = smoothstep(0.22, 0.55, localBar);
    drawHudChip(ctx, 465, 450, '最难的数学与科研题', {
      align: 'center',
      theme: 'dark',
      accent: '#FF6B35',
      alpha: tagAlpha,
      maxWidth: 420,
    });
  }

  // Bar 1.85..2.0: Multi-bounce prismatic dispersion inside the 3D diamond
  const dispProgress = clamp(invLerp(0.75, 1.85, localBar), 0, 1);
  if (dispProgress > 0.01) {
    // 5 internal bounce paths through distinct sp3 / crown vertices
    const routes = [
      [1, 7, 11],
      [3, 10, 2],
      [0, 1, 5],
      [4, 8, 12],
      [2, 9, 4],
    ];

    ctx.save();
    for (let i = 0; i < PRISM_COLORS.length; i++) {
      const color = PRISM_COLORS[i];
      const [v1, v2] = routes[i];
      const p1 = proj[v1];
      const p2 = proj[v2];
      const pathNodes = [
        { x: entryX, y: entryY },
        { x: p1.sx, y: p1.sy },
        { x: p2.sx, y: p2.sy },
        { x: exitX, y: exitY },
      ];

      // Draw segmented prismatic ray up to local progress
      const segProgress = clamp((dispProgress - i * 0.06) / 0.72, 0, 1);
      if (segProgress <= 0.01) continue;

      const totalSegs = pathNodes.length - 1;
      const maxPos = segProgress * totalSegs;

      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2 + (localBar > 1.8 ? 1.4 : 0);
      ctx.globalAlpha = 0.85;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pathNodes[0].x, pathNodes[0].y);
      for (let s = 0; s < totalSegs; s++) {
        const frac = clamp(maxPos - s, 0, 1);
        if (frac <= 0) break;
        const nx = lerp(pathNodes[s].x, pathNodes[s + 1].x, frac);
        const ny = lerp(pathNodes[s].y, pathNodes[s + 1].y, frac);
        ctx.lineTo(nx, ny);
      }
      ctx.stroke();

      // Glowing prism bead
      const curSeg = Math.min(totalSegs - 1, Math.floor(maxPos));
      const curFrac = maxPos - curSeg;
      const bx = lerp(pathNodes[curSeg].x, pathNodes[curSeg + 1].x, clamp(curFrac, 0, 1));
      const by = lerp(pathNodes[curSeg].y, pathNodes[curSeg + 1].y, clamp(curFrac, 0, 1));
      drawGlowCircle(ctx, bx, by, 14, color, 0.7);

      // Verification ring & checkmark at vertex p1 in Bar 2 (fades cleanly after Bar 3 blast)
      const checkTime = 1.08 + i * 0.15;
      const checkProg = invLerp(checkTime, checkTime + 0.16, localBar);
      const checkFade = 1 - smoothstep(2.04, 2.24, localBar);
      if (checkProg > 0 && checkFade > 0.02) {
        const ringExpand = invLerp(checkTime, checkTime + 0.35, localBar);
        if (ringExpand < 1) {
          ctx.strokeStyle = color;
          ctx.globalAlpha = (1 - ringExpand) * 0.85 * checkFade;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p1.sx, p1.sy, 14 + ringExpand * 34, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.save();
        ctx.globalAlpha = checkFade;
        drawCheckBadge(ctx, p1.sx, p1.sy - 20, checkProg, color);
        ctx.restore();
      }
    }
    ctx.restore();

    // HUD chip for Bar 2 dispersion verification
    const verifyAlpha = smoothstep(1.05, 1.32, localBar) * (1 - smoothstep(2.02, 2.22, localBar));
    if (verifyAlpha > 0.02) {
      drawHudChip(ctx, 920, 224, '像金刚石一样反复推演、层层核对', {
        align: 'center',
        theme: 'dark',
        accent: '#4CC9FF',
        alpha: verifyAlpha,
        maxWidth: 560,
      });
    }
  }

  // Recombination focal flare at exit apex just before Bar 3 blast
  if (localBar >= 1.72) {
    const charge = clamp(invLerp(1.72, 2.05, localBar), 0, 1);
    const flareR = 26 + charge * 56 + pulse * 14;
    drawGlowCircle(ctx, exitX, exitY, flareR, '#FFFFFF', 0.45 + charge * 0.45);
  }

  // Bar 3 (localBar >= 2.05): Coherent Pure-White Laser Blast!
  if (localBar >= 2.03) {
    const blastT = clamp(invLerp(2.03, 2.20, localBar), 0, 1);
    const blastEnd = lerp(exitX, 1840, easeOutExpo(blastT));
    const decay = 1 - 0.22 * clamp(invLerp(2.55, 3.0, localBar), 0, 1);
    const alignX = Math.max(exitX + 32, cx + 235);

    ctx.save();
    // Prismatic outer sheath along main horizontal beam
    const sheath = ctx.createLinearGradient(exitX, cy - 26, exitX, cy + 26);
    sheath.addColorStop(0, 'rgba(76, 201, 255, 0)');
    sheath.addColorStop(0.28, `rgba(124, 196, 255, ${0.42 * decay})`);
    sheath.addColorStop(0.5, `rgba(255, 255, 255, ${0.88 * decay})`);
    sheath.addColorStop(0.72, `rgba(255, 59, 107, ${0.32 * decay})`);
    sheath.addColorStop(1, 'rgba(255, 59, 107, 0)');

    ctx.fillStyle = sheath;
    ctx.beginPath();
    ctx.moveTo(exitX, exitY - 10);
    ctx.lineTo(alignX, cy - 26);
    ctx.lineTo(blastEnd, cy - 26);
    ctx.lineTo(blastEnd, cy + 26);
    ctx.lineTo(alignX, cy + 26);
    ctx.lineTo(exitX, exitY + 10);
    ctx.closePath();
    ctx.fill();

    // Razor-sharp pure white laser core
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.98 * decay})`;
    ctx.lineWidth = 10 + pulse * 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(exitX, exitY);
    if (blastEnd > alignX) {
      ctx.lineTo(alignX, cy);
      ctx.lineTo(blastEnd, cy);
    } else {
      ctx.lineTo(blastEnd, lerp(exitY, cy, blastT));
    }
    ctx.stroke();

    // Inner bright filament
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(exitX, exitY);
    if (blastEnd > alignX) {
      ctx.lineTo(alignX, cy);
      ctx.lineTo(blastEnd, cy);
    } else {
      ctx.lineTo(blastEnd, lerp(exitY, cy, blastT));
    }
    ctx.stroke();
    ctx.restore();
  }

  return { entryX, entryY, exitX, exitY };
}

function drawRivalShieldsAndTarget(ctx, localBar, localT, pulse) {
  const cy = 535;
  const isShattered = localBar >= 2.08;
  const pierce = clamp(invLerp(2.05, 2.24, localBar), 0, 1);

  // Two heavy dark defense barriers (GPT-6.1sol & Claude Opus 5.5)
  const shields = [
    { x: 1365, name: 'GPT-6.1sol', sub: '重型推理防线', accent: '#7CE8A6', splitOffset: 44 },
    { x: 1490, name: 'Claude Opus 5.5', sub: '长程验证壁垒', accent: '#E0926A', splitOffset: 44 },
  ];

  shields.forEach((sh, idx) => {
    const gap = pierce * (42 + idx * 10);
    const dimAlpha = pierce > 0.2 ? lerp(1, 0.38, pierce) : 1;

    ctx.save();
    ctx.globalAlpha = dimAlpha;

    // Upper and lower shield monolith halves that split open when laser pierces
    const w = 104;
    const halfH = 118;
    const topY = cy - halfH - 6 - gap;
    const botY = cy + 6 + gap;

    for (const [sy, isTop] of [[topY, true], [botY, false]]) {
      fillRoundRect(ctx, sh.x - w / 2, sy, w, halfH, 10, 'rgba(11, 16, 28, 0.94)');
      strokeRoundRect(
        ctx,
        sh.x - w / 2,
        sy,
        w,
        halfH,
        10,
        isShattered ? 'rgba(180, 200, 230, 0.4)' : sh.accent,
        2.2
      );
      // Inner architectural armor chevrons & vertical ribs
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sh.x - w / 2 + 16, sy + 16);
      ctx.lineTo(sh.x - w / 2 + 16, sy + halfH - 16);
      ctx.moveTo(sh.x + w / 2 - 16, sy + 16);
      ctx.lineTo(sh.x + w / 2 - 16, sy + halfH - 16);
      for (let c = 0; c < 3; c++) {
        const cyOff = sy + 28 + c * 30;
        ctx.moveTo(sh.x - 18, cyOff + (isTop ? 10 : -10));
        ctx.lineTo(sh.x, cyOff);
        ctx.lineTo(sh.x + 18, cyOff + (isTop ? 10 : -10));
      }
      ctx.stroke();

      // Glow seam on laser cut edge
      if (pierce > 0.05) {
        const edgeY = isTop ? sy + halfH : sy;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sh.x - w / 2 + 6, edgeY);
        ctx.lineTo(sh.x + w / 2 - 6, edgeY);
        ctx.stroke();
      }
    }

    // Rival nameplates positioned cleanly right above / below each shield monolith (>= 24px)
    const labelY = idx === 0 ? topY - 26 : botY + halfH + 26;
    drawFittedText(ctx, sh.name, sh.x, labelY, 220, {
      family: FONTS.mono,
      fontSize: 24,
      minSize: 24,
      maxLines: 1,
      weight: '800',
      color: isShattered ? 'rgba(210, 224, 245, 0.50)' : sh.accent,
      align: 'center',
      baseline: 'middle',
    });

    ctx.restore();
  });

  // Concentric Bullseye Target at x = 1675, y = 535
  const tx = 1675;
  const ty = cy;
  const shatterT = clamp(invLerp(2.08, 2.95, localBar), 0, 1);

  if (shatterT < 0.18) {
    const fade = 1 - invLerp(0.05, 0.18, shatterT);
    const jitter = shatterT > 0 ? Math.sin(localT * 60) * 6 : 0;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(tx + jitter, ty);

    drawGlowCircle(ctx, 0, 0, 118, '#FF4D6D', 0.28 + pulse * 0.12);

    const rings = [
      { r: 86, stroke: '#6E82A8', fill: 'rgba(16, 22, 36, 0.88)' },
      { r: 58, stroke: '#E8F4FF', fill: 'rgba(24, 34, 54, 0.92)' },
      { r: 30, stroke: '#FF4D6D', fill: 'rgba(255, 77, 109, 0.28)' },
    ];
    for (const ring of rings) {
      ctx.fillStyle = ring.fill;
      ctx.strokeStyle = ring.stroke;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Bullseye center core
    ctx.fillStyle = '#FF4D6D';
    ctx.beginPath();
    ctx.arc(0, 0, 11 + pulse * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Precision crosshair
    ctx.strokeStyle = 'rgba(232, 244, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-104, 0);
    ctx.lineTo(104, 0);
    ctx.moveTo(0, -104);
    ctx.lineTo(0, 104);
    ctx.stroke();
    ctx.restore();
  }

  // Deterministic Crystal Shatter Explosion (Bar 3)
  if (shatterT > 0.01) {
    const dt = shatterT * 0.95;
    const shockR = easeOutExpo(clamp(shatterT * 2.2, 0, 1)) * 210;
    const shockAlpha = 1 - clamp(shatterT * 1.8, 0, 1);

    ctx.save();
    if (shockAlpha > 0.01) {
      drawGlowCircle(ctx, tx, ty, shockR * 0.9, '#FFFFFF', shockAlpha * 0.55);
      ctx.strokeStyle = `rgba(232, 244, 255, ${shockAlpha})`;
      ctx.lineWidth = 4 * shockAlpha + 1;
      ctx.beginPath();
      ctx.arc(tx, ty, shockR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial flying diamond crystal shards (naturally suspended inside safe bounds)
    for (const sh of SHARDS) {
      const dist = sh.speed * easeOutCubic(clamp(dt * 1.15, 0, 1));
      const sx = tx + Math.cos(sh.angle) * dist;
      const sy = ty + Math.sin(sh.angle) * dist;
      const edgeFade =
        smoothstep(1830, 1775, sx) *
        smoothstep(195, 245, sy) *
        smoothstep(895, 845, sy);
      const shardAlpha = clamp(1 - shatterT * 0.65, 0.22, 1) * edgeFade;
      if (shardAlpha <= 0.02) continue;
      const rot = sh.rot0 + sh.spin * dt;

      // Motion streak
      ctx.strokeStyle = sh.color;
      ctx.globalAlpha = shardAlpha * 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(
        sx - Math.cos(sh.angle) * sh.trail * (1 - shatterT * 0.5),
        sy - Math.sin(sh.angle) * sh.trail * (1 - shatterT * 0.5)
      );
      ctx.stroke();

      // Faceted rhombus shard
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.globalAlpha = shardAlpha;
      ctx.fillStyle = sh.color;
      ctx.beginPath();
      ctx.moveTo(0, -sh.size);
      ctx.lineTo(sh.size * sh.aspect, 0);
      ctx.lineTo(0, sh.size);
      ctx.lineTo(-sh.size * sh.aspect, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

export function render(ctx, localT, state) {
  const sc = state.scene;
  const accent = sc.accent || PALETTE.carbon;
  const localBar = state.localBar;
  const pulse = state.beatPulse;

  // 1. Phase 3 Deep-Black Spectral Optical Lab
  drawSpectralBackdrop(ctx, {
    bg: '#05070D',
    accent: '#4CC9FF',
    secondary: '#9B6BFF',
    t: state.t,
    seed: 113,
    grid: false,
    intensity: 0.95 + (localBar >= 2.0 ? 0.35 : 0),
    centerX: 920,
    centerY: 535,
  });

  drawOpticalBench(ctx, state.t, accent);

  // 2. Era Header (top-left safe zone y=116..160)
  drawEraHeader(ctx, {
    era: sc.era,
    title: sc.title,
    number: '13',
    theme: 'dark',
    accent,
  });

  // 3. Project 3D Rotating Tetrahedral Diamond Cubic Lattice (Centerpiece)
  const yaw = state.t * 0.52 + 0.35;
  const pitch = 0.36 + Math.sin(state.t * 0.6) * 0.14;
  const roll = 0.16;
  const beatScale = 232 + pulse * 8 + (localBar >= 2.03 ? 12 * Math.exp(-(localBar - 2.03) * 4) : 0);
  const proj = rotateAndProject(DIAMOND.rawVerts, 920, 535, beatScale, yaw, pitch, roll);

  const blastGlow = localBar >= 2.0 ? Math.exp(-Math.max(0, localBar - 2.05) * 2.5) : 0;
  drawGlowCircle(ctx, 920, 535, 320, '#E8F4FF', 0.14 + blastGlow * 0.25);

  // 4. Right Rival Defense Barriers + Concentric Target / Crystal Shatter
  drawRivalShieldsAndTarget(ctx, localBar, localT, pulse);

  // 5. Diamond Lattice + Internal Dispersion & White Laser
  drawDiamondLattice(ctx, proj, localBar, pulse, blastGlow);
  drawLaserAndDispersion(ctx, proj, localBar, localT, pulse);

  // 6. Gemini Spark Actor (Left optical emitter -> rides white laser rightward on Bar 3)
  const dashProgress = easeInOutCubic(clamp(invLerp(2.24, 2.98, localBar), 0, 1));
  const sparkX = lerp(220, 1775, dashProgress);
  const sparkY = 535 - Math.sin(dashProgress * Math.PI) * 18;
  const sparkMood = localBar < 2.05 ? 'charging' : 'triumphant';
  const sparkScale = localBar < 2.05 ? 48 : lerp(52, 46, dashProgress);

  if (dashProgress > 0.02) {
    // High-speed white-cyan slipstream trail
    ctx.save();
    const trailGrad = ctx.createLinearGradient(sparkX - 240, sparkY, sparkX, sparkY);
    trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    trailGrad.addColorStop(1, 'rgba(232, 244, 255, 0.85)');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.max(220, sparkX - 240), sparkY);
    ctx.lineTo(sparkX, sparkY);
    ctx.stroke();
    ctx.restore();
  }

  drawGeminiSpark(ctx, sparkX, sparkY, sparkScale, state.t, {
    mood: sparkMood,
    accent: '#FFFFFF',
    secondary: '#4CC9FF',
    glowIntensity: localBar >= 2.0 ? 1.45 : 1.15,
    pulse,
  });

  // 7. Victory Spectral Stamp on Bar 3 ("6 C · 击穿重型推理防线")
  if (localBar >= 2.12) {
    const pop = easeOutBack(clamp(invLerp(2.12, 2.42, localBar), 0, 1));
    ctx.save();
    ctx.translate(1545, 232);
    ctx.scale(pop, pop);
    drawHudChip(ctx, 0, -24, '6 C · 击穿重型推理防线', {
      align: 'center',
      theme: 'dark',
      accent: '#E8F4FF',
      bg: 'rgba(12, 18, 34, 0.94)',
      textColor: '#FFFFFF',
      maxWidth: 520,
    });
    ctx.restore();
  }

  // 8. Bottom-left subtle lab instrumentation tag (safely above optical rail y=836)
  drawHudChip(ctx, 110, 762, '6 号元素 碳（Carbon）· 深度思考大师', {
    align: 'left',
    theme: 'dark',
    accent: '#7CC4FF',
    alpha: 0.9,
    maxWidth: 580,
  });
}

export function getSubtitle(localT, state) {
  const localBar = state?.localBar ?? localT / 2.0;
  if (localBar < 1.5) {
    return '6 号元素“碳”就像一颗高压炼成的金刚石，专门攻克最烧脑的数学证明和科学难题。';
  }
  return '难题在晶体里反复折射推演、确认无误，最终聚成一道白光击穿两大强敌的推理防线。';
}
