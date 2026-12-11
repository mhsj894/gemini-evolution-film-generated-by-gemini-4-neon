/**
 * Deterministic PRNG and procedural noise utilities.
 * Strictly deterministic: no non-seeded randomness or wall-clock calls.
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  const s = String(str ?? '');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seedOrKey = 0) {
  const seed = typeof seedOrKey === 'number'
    ? (seedOrKey >>> 0)
    : hashString(seedOrKey);
  const rand = mulberry32(seed || 0x9E3779B9);

  return {
    next() {
      return rand();
    },
    range(min, max) {
      return min + (max - min) * rand();
    },
    int(min, maxInclusive) {
      const lo = Math.ceil(min);
      const hi = Math.floor(maxInclusive);
      return lo + Math.floor(rand() * (hi - lo + 1));
    },
    pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      return arr[Math.floor(rand() * arr.length)];
    },
    chance(p = 0.5) {
      return rand() < p;
    },
    signed() {
      return rand() * 2 - 1;
    },
  };
}

function hashInt1D(n, seed = 0) {
  let x = (n ^ (seed * 374761393)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x = x ^ (x >>> 16);
  return ((x >>> 0) / 4294967295) * 2 - 1;
}

function hashInt2D(ix, iy, seed = 0) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function noise1D(x, seed = 0) {
  const i0 = Math.floor(x);
  const f = x - i0;
  const u = fade(f);
  const a = hashInt1D(i0, seed);
  const b = hashInt1D(i0 + 1, seed);
  return a + (b - a) * u;
}

export function noise2D(x, y, seed = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fade(fx);
  const uy = fade(fy);

  const n00 = hashInt2D(ix, iy, seed);
  const n10 = hashInt2D(ix + 1, iy, seed);
  const n01 = hashInt2D(ix, iy + 1, seed);
  const n11 = hashInt2D(ix + 1, iy + 1, seed);

  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uy;
}
