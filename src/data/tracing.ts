// Letter-tracing data for the Edu-Aid Gr 1 Solid font.
//
// Everything is in raw font units (2048 units per em, y pointing UP), taken
// straight from assets/fonts/EduAidSolid.ttf so the traced letter is exactly
// the letter the learner sees everywhere else in the app.
//
// Writing lines in this font (font units):
//   top line (ascender)  ≈ 1835
//   middle line (x-height) = 1083
//   baseline              = 329
//
// Each stroke is a centreline the learner's finger follows, in the order and
// direction it should be written. `width` is the stroke thickness of the glyph,
// used to paint the letter in as the learner traces.

export type Point = { x: number; y: number };

export type TraceStroke =
  | { kind: 'arc'; cx: number; cy: number; r: number; startDeg: number; sweepDeg: number }
  | { kind: 'line'; from: Point; to: Point };

export interface TraceLetter {
  char: string;
  glyphPath: string; // outline from the font, font units, y-up
  width: number; // stroke thickness in font units
  strokes: TraceStroke[];
}

export const TRACE_LINES = {
  top: 1835,
  middle: 1083,
  base: 329,
};

export const TRACE_LETTERS: Record<string, TraceLetter> = {
  a: {
    char: 'a',
    glyphPath:
      'M423 944Q322 944 250.5 872.5Q179 801 179 699Q179 598 250.5 526Q322 454 423 454Q525 454 596.5 526Q668 598 668 699Q668 801 596.5 872.5Q525 944 423 944ZM672 421Q568 329 426 329Q270 329 160 439Q50 549 50 705Q50 860 160 970Q270 1080 426 1080Q568 1080 672 988V1083H802V329H672Z',
    width: 130,
    strokes: [
      // 1. Start just below the middle line on the right (≈1 o'clock), go back
      //    over the top and all the way round anticlockwise, like a "c" that closes.
      { kind: 'arc', cx: 425, cy: 702, r: 310, startDeg: 60, sweepDeg: 360 },
      // 2. Pen to the middle line on the right, straight down to the baseline.
      { kind: 'line', from: { x: 737, y: 1083 }, to: { x: 737, y: 329 } },
    ],
  },
};

/** Sample a stroke into evenly spaced points (font units). */
export function sampleStroke(stroke: TraceStroke, step = 12): Point[] {
  if (stroke.kind === 'line') {
    const dx = stroke.to.x - stroke.from.x;
    const dy = stroke.to.y - stroke.from.y;
    const n = Math.max(2, Math.ceil(Math.hypot(dx, dy) / step));
    return Array.from({ length: n + 1 }, (_, i) => ({
      x: stroke.from.x + (dx * i) / n,
      y: stroke.from.y + (dy * i) / n,
    }));
  }
  const length = (Math.abs(stroke.sweepDeg) * Math.PI * stroke.r) / 180;
  const n = Math.max(8, Math.ceil(length / step));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((stroke.startDeg + (stroke.sweepDeg * i) / n) * Math.PI) / 180;
    return { x: stroke.cx + stroke.r * Math.cos(a), y: stroke.cy + stroke.r * Math.sin(a) };
  });
}
