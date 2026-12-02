// The writing lines and coordinates that letter-tracing strokes are drawn in.
// Strokes themselves live with each letter, in content/<Letter>/letter.json.
//
// Coordinates are font units (2048 per em) with y pointing DOWN, x as in the
// font: a letter's left edge is near 0 and its width is about its `advance`
// in glyphs.json. See content/README.md for how to draw strokes.
//
// Keep this file free of imports: scripts/content.mjs reads it with Node.

/** Font y (up) that tracing y = 0 corresponds to. */
export const TOP = 1880;

/** Writing lines, in tracing y. */
export const LINES = {
  top: 45, // capitals and tall letters (b, d, h, k, l) reach here
  middle: 797, // x-height: a, c, e, … reach here
  base: 1551, // everything sits on the baseline
  descender: 2300, // tails of g, j, p, q, y reach here
};
