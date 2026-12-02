// Measures tracing strokes against a letter's outline, for scripts/content.mjs.
//
// Answers, for one letter form: does every stroke stay inside the letter and
// away from its edges, do the strokes together reach all of it, and how thick
// is the letter's line (which sets the width of the ink brush in the app)?

import { svgPathProperties } from 'svg-path-properties';

/** Outline of an opentype.js path as closed polygons (curves sampled). */
function polygons(commands) {
  const polys = [];
  let poly = [];
  let at = [0, 0];
  const curve = (point) => {
    for (let i = 1; i <= 12; i++) poly.push(point(i / 12));
  };
  for (const c of commands) {
    if (c.type === 'M') {
      if (poly.length) polys.push(poly);
      poly = [[c.x, c.y]];
    } else if (c.type === 'L') {
      poly.push([c.x, c.y]);
    } else if (c.type === 'Q') {
      const [x0, y0] = at;
      curve((t) => {
        const u = 1 - t;
        return [u * u * x0 + 2 * u * t * c.x1 + t * t * c.x, u * u * y0 + 2 * u * t * c.y1 + t * t * c.y];
      });
    } else if (c.type === 'C') {
      const [x0, y0] = at;
      curve((t) => {
        const u = 1 - t;
        return [
          u * u * u * x0 + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x,
          u * u * u * y0 + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y,
        ];
      });
    } else if (c.type === 'Z') {
      if (poly.length) polys.push(poly);
      poly = [];
    }
    if (c.x !== undefined) at = [c.x, c.y];
  }
  if (poly.length) polys.push(poly);
  return polys;
}

function edges(polys) {
  const out = [];
  for (const p of polys) {
    for (let i = 0; i < p.length; i++) out.push([p[i], p[(i + 1) % p.length]]);
  }
  return out;
}

/** Even-odd fill rule, as fonts are drawn. */
function inside([x, y], segs) {
  let hit = false;
  for (const [[x1, y1], [x2, y2]] of segs) {
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
}

function edgeDistance([x, y], segs) {
  let best = Infinity;
  for (const [[x1, y1], [x2, y2]] of segs) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)));
  }
  return best;
}

const END = 60; // stroke ends may touch the edge: that's where the letter ends
const NEAR_EDGE = 30; // closer than this, a small wobble leaves the letter
const REACH = 100; // a point of the letter this close to a stroke gets inked
const MIN_COVER = 98; // percent of the letter the strokes should reach

/**
 * @param commands opentype.js path commands of the letter, in tracing coordinates
 * @param strokes SVG path strings
 * @returns {{ brush: number, problems: string[] }}
 */
export function measureStrokes(commands, strokes) {
  const polys = polygons(commands);
  const segs = edges(polys);
  const problems = [];
  const samples = [];
  const halfWidths = [];
  const round = (p) => `${Math.round(p[0])},${Math.round(p[1])}`;

  strokes.forEach((d, i) => {
    const path = new svgPathProperties(d);
    const length = path.getTotalLength();
    let outside = null;
    let closest = null;
    for (let l = 0; l <= length; l += 10) {
      const { x, y } = path.getPointAtLength(l);
      const p = [x, y];
      samples.push(p);
      if (l < END || l > length - END) continue;
      if (!inside(p, segs)) {
        outside ??= p;
        continue;
      }
      const e = edgeDistance(p, segs);
      halfWidths.push(e);
      if (!closest || e < closest.e) closest = { p, e };
    }
    if (outside) problems.push(`stroke ${i + 1} goes outside the letter near ${round(outside)}`);
    else if (closest && closest.e < NEAR_EDGE) {
      problems.push(`stroke ${i + 1} runs close to the edge near ${round(closest.p)}; move it toward the middle of the line`);
    }
  });

  // Coverage: sample the letter on a grid; which points are no stroke near?
  const xs = polys.flat().map((p) => p[0]);
  const ys = polys.flat().map((p) => p[1]);
  let total = 0;
  const missed = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 20) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 20) {
      if (!inside([x, y], segs)) continue;
      total++;
      if (!samples.some((s) => Math.hypot(s[0] - x, s[1] - y) <= REACH)) missed.push([x, y]);
    }
  }
  const cover = 100 - (100 * missed.length) / total;
  if (cover < MIN_COVER) {
    const mid = missed.reduce((a, p) => [a[0] + p[0] / missed.length, a[1] + p[1] / missed.length], [0, 0]);
    problems.push(`the strokes miss part of the letter (${cover.toFixed(1)}% reached), around ${round(mid)}`);
  }

  // The letter's line thickness: twice the typical distance from a stroke to the edge.
  halfWidths.sort((a, b) => a - b);
  const median = halfWidths[Math.floor(halfWidths.length / 2)] ?? 70;
  return { brush: Math.round(2 * median), problems };
}
