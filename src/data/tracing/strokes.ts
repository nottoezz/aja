// How each letter is written: the strokes a learner's finger follows, in
// order, each as an SVG path drawn in the direction the pen moves.
//
// ── Adding a letter ─────────────────────────────────────────────────────────
// 1. Run `npm run tracing` and open tracing-preview.html in a browser. It
//    shows every letter of the app's font on writing lines, with a 100-unit
//    grid and a hover readout of coordinates.
// 2. Add the letter below: one path per stroke, along the middle of the
//    letter's line, starting where the pen goes down. `M x y` moves to the
//    start, `L x y` draws a straight line, `A r r 0 large sweep x y` an arc
//    (sweep 0 = anticlockwise, 1 = clockwise), `Q`/`C` curves.
//    Paths can also be drawn in Figma or Inkscape on the preview and pasted.
// 3. Run `npm run tracing` again and check the numbers and arrows.
// The letter shows up on its letter screen by itself; nothing else to change.
//
// ── Coordinates ─────────────────────────────────────────────────────────────
// Font units (2048 per em), y pointing DOWN, x as in the font: the letter's
// left edge is near 0 and its width is about its `advance` in glyphs.json.
// The writing lines sit at the heights in LINES.
//
// Keep this file free of imports: scripts/tracing.mjs reads it with Node.

/** Font y (up) that tracing y = 0 corresponds to. */
export const TOP = 1880;

/** Writing lines, in tracing y. */
export const LINES = {
  top: 45, // capitals and tall letters (b, d, h, k, l) reach here
  middle: 797, // x-height: a, c, e, … reach here
  base: 1551, // everything sits on the baseline
  descender: 2300, // tails of g, j, p, q, y reach here
};

export const STROKES: Record<string, string[]> = {
  a: [
    // "Around, up, down", in one movement: start below the middle line on the
    // right, round anticlockwise like a "c" and on up the right side (the
    // circle meets the stem going straight up, so there's no corner), up to
    // the middle line, then back down the same line to the baseline.
    'M582 910 A310 310 0 1 0 737 1178 L737 797 L737 1551',
  ],
  A: [
    // From the top, down to the left; from the top, down to the right; across.
    'M745 110 L149 1551',
    'M745 110 L1339 1551',
    'M452 818 L1037 818',
  ],
};
