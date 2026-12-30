// The shape the ink takes as a stroke is written.
//
// A plain wide brush can't fit a letter: too thin and uneven curves stay pale
// until the letter is finished, too thick and it floods the next part of the
// letter before the child gets there (b's bowl from its stem, Q's tail from
// its ring). So the ink is measured instead. At each point along a stroke,
// rays go out to either side until they leave the letter, or until they reach
// ground that's nearer to some other part of the strokes (a part not written
// yet, say). Joining those up gives a ribbon exactly as wide as the letter is
// there. The ends of a stroke, and any sharp turn in it, get a fan of rays the
// same way, so a stroke's start fills as soon as it's touched and its tip
// fills when it's reached, not when the whole letter is done.

type Point = { x: number; y: number };
type Seg = [number, number, number, number];

interface Stroke {
  points: Point[];
}

const OVERSHOOT = 8; // past the letter's edge (the ink is clipped to it), so no hairline shows
const MARGIN = 10; // ground must be this much nearer another stroke part to stop a ray
const TURN = Math.cos((50 * Math.PI) / 180); // turning more sharply than this is a corner
const FAN_RAYS = 9; // across a half circle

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

/**
 * The ink for each stroke, split by sample: piece k is the ink that appears
 * when the ink reaches the stroke's point k (piece 0 when it's touched).
 * Each piece is SVG path data made of triangles.
 */
export function inkPieces(strokes: Stroke[], edges: Seg[], brush: number): string[][] {
  const reach = brush; // longest ray: twice the typical half-width of the line
  // Nearer ground never stops a ray before the edge of the stroke's own line,
  // so where another stroke crosses (t, X, Q's tail) the ink isn't pinched.
  const floor = brush / 2 + OVERSHOOT;
  const all = strokes.flatMap((s) => s.points);

  /** How far a ray from p goes before leaving the letter or nearing another part. */
  const ray = (p: Point, dx: number, dy: number): Point => {
    let t = reach;
    let edge = false;
    for (const [x1, y1, x2, y2] of edges) {
      // p + t·d = a + u·(b − a)
      const ex = x2 - x1;
      const ey = y2 - y1;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const wx = x1 - p.x;
      const wy = y1 - p.y;
      const tt = (wx * ey - wy * ex) / den;
      const u = (wx * dy - wy * dx) / den;
      if (tt > 0 && tt < t && u >= 0 && u <= 1) {
        t = tt;
        edge = true;
      }
    }
    for (const s of all) {
      const wx = p.x - s.x;
      const wy = p.y - s.y;
      const w2 = wx * wx + wy * wy;
      if (w2 > 4 * reach * reach) continue;
      // First t where |p + t·d − s| ≤ t − MARGIN.
      const dw = dx * wx + dy * wy + MARGIN;
      if (dw >= 0) continue;
      const tt = Math.max(floor, (w2 - MARGIN * MARGIN) / (-2 * dw));
      if (tt < t) {
        t = tt;
        edge = false;
      }
    }
    if (edge) t += OVERSHOOT;
    return { x: p.x + t * dx, y: p.y + t * dy };
  };

  const f = (n: number) => Math.round(n);
  const triangle = (a: Point, b: Point, c: Point) => {
    // All counter-clockwise, so overlapping triangles add up under the nonzero rule.
    const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (Math.abs(area) < 1) return '';
    const [p, q] = area > 0 ? [b, c] : [c, b];
    return `M${f(a.x)} ${f(a.y)}L${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}Z`;
  };

  /** A half circle of rays from p, facing (fx, fy). */
  const fan = (p: Point, fx: number, fy: number) => {
    let out = '';
    let prev: Point | null = null;
    for (let k = 0; k < FAN_RAYS; k++) {
      const a = -Math.PI / 2 + (Math.PI * k) / (FAN_RAYS - 1);
      const c = Math.cos(a);
      const s = Math.sin(a);
      const q = ray(p, c * fx - s * fy, s * fx + c * fy);
      if (prev) out += triangle(p, prev, q);
      prev = q;
    }
    return out;
  };

  return strokes.map(({ points }) => {
    const n = points.length;
    const dir = (a: Point, b: Point) => {
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
    };
    // The cross-section where the ribbon arrives at each point, and where it leaves.
    const arrive: [Point, Point][] = [];
    const leave: [Point, Point][] = [];
    const corner: boolean[] = [];
    const across = (p: Point, d: Point): [Point, Point] => [ray(p, d.y, -d.x), ray(p, -d.y, d.x)];
    for (let k = 0; k < n; k++) {
      const p = points[k];
      const din = k > 0 ? dir(points[k - 1], p) : null;
      const dout = k < n - 1 ? dir(p, points[k + 1]) : null;
      corner[k] = !!din && !!dout && din.x * dout.x + din.y * dout.y < TURN;
      if (din && dout && !corner[k]) {
        const both = across(p, dir({ x: 0, y: 0 }, { x: din.x + dout.x, y: din.y + dout.y }));
        arrive[k] = both;
        leave[k] = both;
      } else {
        if (din) arrive[k] = across(p, din);
        if (dout) leave[k] = across(p, dout);
      }
    }

    const pieces: string[] = [];
    for (let k = 0; k < n; k++) {
      const p = points[k];
      let piece = '';
      if (k === 0) {
        const d = dir(p, points[1]);
        piece += fan(p, -d.x, -d.y);
      } else {
        const a = points[k - 1];
        const [l0, r0] = leave[k - 1];
        const [l1, r1] = arrive[k];
        piece += triangle(a, l0, l1) + triangle(a, l1, p) + triangle(a, r0, r1) + triangle(a, r1, p);
        if (corner[k] || k === n - 1) {
          const d = dir(a, p);
          piece += fan(p, d.x, d.y);
        }
        if (corner[k]) {
          const d = dir(p, points[k + 1]);
          piece += fan(p, -d.x, -d.y);
        }
      }
      pieces.push(piece);
    }
    return pieces;
  });
}
