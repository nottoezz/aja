import { svgPathProperties } from 'svg-path-properties';
import glyphs from './glyphs.json';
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
  /** The SVG paths from the letter's letter.json, in writing order. */
  strokePaths: string[];
  strokes: SampledStroke[];
}

const SAMPLE_STEP = 12;

function sample(d: string): SampledStroke {
  const path = new svgPathProperties(d);
  const length = path.getTotalLength();
  const n = Math.max(2, Math.ceil(length / SAMPLE_STEP));
  const along = Array.from({ length: n + 1 }, (_, i) => (length * i) / n);
  const points = along.map((l) => {
    const { x, y } = path.getPointAtLength(l);
    return { x, y };
  });
  return { points, along, length };
}

const cache = new Map<string, TraceLetter>();

function load(char: string): TraceLetter | undefined {
  const strokePaths = TRACING_STROKES[char];
  const glyph = (glyphs as Record<string, { d: string; left: number; right: number; descends: boolean }>)[char];
  if (!strokePaths || !glyph) return undefined;
  let letter = cache.get(char);
  if (!letter) {
    letter = {
      char,
      outline: glyph.d,
      left: glyph.left,
      right: glyph.right,
      descends: glyph.descends,
      strokePaths,
      strokes: strokePaths.map(sample),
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
