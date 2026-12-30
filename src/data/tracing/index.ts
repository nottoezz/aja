import { svgPathProperties } from 'svg-path-properties';
import glyphs from './glyphs.json';
import { inkPieces, outlineEdges } from './ink';
import { LINES } from './lines';
import { TRACING_STROKES } from '../letters';

export { LINES };

export type Point = { x: number; y: number };

/** A stroke sampled into evenly spaced points, with the distance to each. */
export interface SampledStroke {
  points: Point[];
  /** Distance along the stroke to each point. */
  along: number[];
  length: number;
  /** Guide dots along the stroke: the index of the point each sits at. */
  dots: number[];
}

export interface TraceLetter {
  char: string;
  /** Filled outline of the letter, from the app's font. */
  outline: string;
  /** Left and right edges of the drawn letter, for centring it on the canvas. */
  left: number;
  right: number;
  /** True when it has a tail below the baseline (g, j, p, q, y). */
  descends: boolean;
  /** Thickness of the letter's line, measured by `npm run content`; limits how far the ink reaches. */
  brush: number;
  /** The strokes from the letter's letter.json, in writing order. */
  strokes: SampledStroke[];
  /**
   * The ink for each stroke, as SVG path data per point: draw pieces 0 to k
   * when the ink has reached point k (see ink.ts).
   */
  ink: string[][];
}

const SAMPLE_STEP = 12;
const DOT_GAP = 44; // between guide dots
const FALLBACK_BRUSH = 140;

function sample(d: string): SampledStroke {
  const path = new svgPathProperties(d);
  const length = path.getTotalLength();
  const n = Math.max(2, Math.ceil(length / SAMPLE_STEP));
  const along = Array.from({ length: n + 1 }, (_, i) => (length * i) / n);
  const points = along.map((l) => {
    const { x, y } = path.getPointAtLength(l);
    return { x, y };
  });
  const dots: number[] = [];
  for (let i = 0; i < points.length; i++) {
    if (!dots.length || along[i] - along[dots[dots.length - 1]] >= DOT_GAP) dots.push(i);
  }
  return { points, along, length, dots };
}

const cache = new Map<string, TraceLetter>();

function load(char: string): TraceLetter | undefined {
  const strokePaths = TRACING_STROKES[char];
  const glyph = (glyphs as Record<string, { d: string; left: number; right: number; descends: boolean; brush?: number }>)[char];
  if (!strokePaths || !glyph) return undefined;
  let letter = cache.get(char);
  if (!letter) {
    const strokes = strokePaths.map(sample);
    const brush = glyph.brush ?? FALLBACK_BRUSH;
    letter = {
      char,
      outline: glyph.d,
      left: glyph.left,
      right: glyph.right,
      descends: glyph.descends,
      brush,
      strokes,
      ink: inkPieces(strokes, outlineEdges(glyph.d), brush),
    };
    cache.set(char, letter);
  }
  return letter;
}

/**
 * The traceable forms of a letter, lowercase first. Empty when no strokes
 * have been added for it yet (see content/README.md).
 */
export function getTraceLetters(letter: string): TraceLetter[] {
  return [letter.toLowerCase(), letter.toUpperCase()]
    .map(load)
    .filter((l): l is TraceLetter => l !== undefined);
}
