// The shape the ink takes as a stroke is written: a round-tipped marker, as
// wide as the letter's line.
//
// The line isn't equally thick everywhere, so at every point along a stroke the
// marker is measured out to the letter's edge, each side on its own. Where
// another part of the letter joins on (b's bowl on its stem) the edge turns away
// on that side, so there the width carries straight through from either side of
// the join. That keeps the ink from bulging into parts not written yet.
//
// The canvas clips the ink to the letter and draws the round tip itself.

type Point = { x: number; y: number };
type Seg = [number, number, number, number];

interface Stroke {
  points: Point[];
}

/** One stroke's ink, by sample point. */
export interface StrokeInk {
  /** SVG path data that appears when the ink reaches each point. */
  pieces: string[];
  /** The marker's round tip at each point. */
  tips: { x: number; y: number; r: number }[];
  /** Points where the stroke turns sharply, including its two ends. */
  corners: number[];
}

const OVERSHOOT = 4; // past the letter's edge (the ink is clipped to it), so no hairline shows
const TURN = Math.cos((50 * Math.PI) / 180); // turning more sharply than this is a corner
const STRAIGHT = 0.12; // an edge drifting from the stroke faster than this is turning away at a join
const SMOOTH = 4; // points either side to even the width out over
const CAP_SIDES = 20;

/** The letter's outline (M, L, Q and Z commands, as the font gives them) as straight edges. */
export function outlineEdges(d: string): Seg[] {
  const edges: Seg[] = [];
  const tokens = d.match(/[MLQZ]|-?\d*\.?\d+/gi) ?? [];
  let i = 0;
  const num = () => Number(tokens[i++]);
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  const close = () => {
    if (x !== sx || y !== sy) edges.push([x, y, sx, sy]);
  };
  while (i < tokens.length) {
    const c = tokens[i++].toUpperCase();
    if (c === 'M') {
      close();
      x = sx = num();
      y = sy = num();
    } else if (c === 'L') {
      const nx = num();
      const ny = num();
      edges.push([x, y, nx, ny]);
      x = nx;
      y = ny;
    } else if (c === 'Q') {
      const cx = num();
      const cy = num();
      const nx = num();
      const ny = num();
      let px = x;
      let py = y;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const u = 1 - t;
        const qx = u * u * x + 2 * u * t * cx + t * t * nx;
        const qy = u * u * y + 2 * u * t * cy + t * t * ny;
        edges.push([px, py, qx, qy]);
        px = qx;
        py = qy;
      }
      x = nx;
      y = ny;
    } else if (c === 'Z') {
      close();
      x = sx;
      y = sy;
    }
  }
  close();
  return edges;
}

/** Shapes the ink for every stroke of a letter whose line is about `brush` thick. */
export function shapeInk(strokes: Stroke[], edges: Seg[], brush: number): StrokeInk[] {
  const half = brush / 2;

  /** Distance from p to the letter's edge in a direction. */
  const toEdge = (p: Point, d: Point) => {
    let t = Infinity;
    for (const [x1, y1, x2, y2] of edges) {
      // p + t·d = a + u·(b − a)
      const ex = x2 - x1;
      const ey = y2 - y1;
      const den = d.x * ey - d.y * ex;
      if (Math.abs(den) < 1e-9) continue;
      const wx = x1 - p.x;
      const wy = y1 - p.y;
      const tt = (wx * ey - wy * ex) / den;
      const u = (wx * d.y - wy * d.x) / den;
      if (tt >= 0 && tt < t && u >= 0 && u <= 1) t = tt;
    }
    return t;
  };

  const f = (n: number) => Math.round(n * 10) / 10;
  const triangle = (a: Point, b: Point, c: Point) => {
    // All the same way round, so overlapping triangles add up under the nonzero rule.
    const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (Math.abs(area) < 1) return '';
    const [p, q] = area > 0 ? [b, c] : [c, b];
    return `M${f(a.x)} ${f(a.y)}L${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}Z`;
  };
  /** Width of the marker to the left and right of the stroke. */
  type Width = [number, number];
  /** The marker's band from a to b, square to the directions da and db. */
  const band = (a: Point, da: Point, [la, ra]: Width, b: Point, db: Point, [lb, rb]: Width) => {
    const al = { x: a.x + da.y * la, y: a.y - da.x * la };
    const ar = { x: a.x - da.y * ra, y: a.y + da.x * ra };
    const bl = { x: b.x + db.y * lb, y: b.y - db.x * lb };
    const br = { x: b.x - db.y * rb, y: b.y + db.x * rb };
    return triangle(al, ar, br) + triangle(al, br, bl);
  };
  const disc = (p: Point, r: number) => {
    let d = '';
    for (let i = 0; i < CAP_SIDES; i++) {
      const a = (2 * Math.PI * i) / CAP_SIDES;
      d += `${i ? 'L' : 'M'}${f(p.x + r * Math.cos(a))} ${f(p.y + r * Math.sin(a))}`;
    }
    return d + 'Z';
  };

  return strokes.map(({ points }) => {
    const n = points.length;
    const dir = (a: Point, b: Point): Point => {
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
    };
    // Direction the stroke arrives at and leaves each point in; the same except at corners.
    const arrive: Point[] = [];
    const leave: Point[] = [];
    const corners: number[] = [];
    for (let k = 0; k < n; k++) {
      const din = dir(points[Math.max(0, k - 1)], points[Math.max(1, k)]);
      const dout = dir(points[Math.min(n - 2, k)], points[Math.min(n - 1, k + 1)]);
      if (k === 0 || k === n - 1 || din.x * dout.x + din.y * dout.y < TURN) {
        corners.push(k);
        arrive[k] = din;
        leave[k] = dout;
      } else {
        arrive[k] = leave[k] = dir({ x: 0, y: 0 }, { x: din.x + dout.x, y: din.y + dout.y });
      }
    }

    /** The marker's width on one side (1 left, -1 right) at every point. */
    const side = (sign: 1 | -1) => {
      const edge = points.map((p, k) => toEdge(p, { x: sign * arrive[k].y, y: -sign * arrive[k].x }));
      const steady = (k: number) => {
        const a = Math.max(0, k - 1);
        const b = Math.min(n - 1, k + 1);
        const run = Math.hypot(points[b].x - points[a].x, points[b].y - points[a].y) || 1;
        return edge[k] <= half * 1.6 && Math.abs(edge[b] - edge[a]) / run <= STRAIGHT;
      };
      const known = points.map((_, k) => k).filter(steady);
      let next = 0; // first known point at or after k
      const carried = points.map((_, k) => {
        if (!known.length) return half;
        while (next < known.length && known[next] < k) next++;
        const after = known[Math.min(next, known.length - 1)];
        const before = after === k ? k : known[Math.max(next - 1, 0)];
        const t = after > before ? (k - before) / (after - before) : 0;
        return edge[before] * (1 - t) + edge[after] * t;
      });
      return carried.map((w, k) => {
        const near = carried.slice(Math.max(0, k - SMOOTH), k + SMOOTH + 1);
        return Math.max(w, near.reduce((a, b) => a + b, 0) / near.length) + OVERSHOOT;
      });
    };
    const left = side(1);
    const right = side(-1);
    const width = points.map((_, k): Width => [left[k], right[k]]);
    const tips = points.map((p, k) => {
      const shift = (left[k] - right[k]) / 2;
      const d = arrive[k];
      return { x: p.x + d.y * shift, y: p.y - d.x * shift, r: (left[k] + right[k]) / 2 };
    });

    // Where the letter ends just past a corner, fill it square instead of round.
    const squareOff = (p: Point, d: Point, w: Width) => {
      const gap = toEdge(p, d);
      if (gap > half * 1.4) return '';
      const end = { x: p.x + d.x * (gap + OVERSHOOT), y: p.y + d.y * (gap + OVERSHOOT) };
      return band(p, d, w, end, d, w);
    };

    const isCorner = new Set(corners);
    const pieces = points.map((p, k) => {
      const w = width[k];
      let piece = k ? band(points[k - 1], leave[k - 1], width[k - 1], p, arrive[k], w) : '';
      if (isCorner.has(k)) {
        piece += disc(tips[k], tips[k].r);
        if (k > 0) piece += squareOff(p, arrive[k], w);
        // Facing backwards, left and right swap.
        if (k < n - 1) piece += squareOff(p, { x: -leave[k].x, y: -leave[k].y }, [w[1], w[0]]);
      }
      return piece;
    });
    return { pieces, tips, corners };
  });
}
