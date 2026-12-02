// Builds the letter-tracing data from the app's own font.
//
//   npm run tracing
//
// 1. Writes src/data/tracing/glyphs.json: the outline of every letter a–z and
//    A–Z in Edu-Aid Gr 1 Solid, in tracing coordinates (see strokes.ts).
// 2. Writes tracing-preview.html (gitignored): every letter on writing lines
//    with its strokes drawn on top, numbered and with arrows, plus a grid to
//    read coordinates from. Open it in a browser while adding strokes.
//
// Run it again after changing the font or strokes.ts.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import { STROKES, LINES, TOP } from '../src/data/tracing/strokes.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const font = opentype.parse(fs.readFileSync(path.join(root, 'assets/fonts/EduAidSolid.ttf')).buffer);

const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

// getPath(x, y, size) puts the baseline (font y = 0) at `y`, y pointing down,
// so font y = TOP lands on tracing y = 0. Font size = unitsPerEm keeps units 1:1.
const glyphs = {};
for (const char of CHARS) {
  const glyph = font.charToGlyph(char);
  const p = glyph.getPath(0, TOP, font.unitsPerEm);
  const box = p.getBoundingBox();
  glyphs[char] = {
    d: p.toPathData(1),
    advance: glyph.advanceWidth,
    descends: box.y2 > LINES.base + 60,
  };
}

const glyphFile = path.join(root, 'src/data/tracing/glyphs.json');
fs.writeFileSync(glyphFile, JSON.stringify(glyphs, null, 2) + '\n');
console.log(`Wrote ${path.relative(root, glyphFile)} (${CHARS.length} letters)`);

// ── Preview page ────────────────────────────────────────────────────────────
const HEIGHT = LINES.descender + 150;
const cell = (char) => {
  const g = glyphs[char];
  const strokes = STROKES[char] ?? [];
  const width = Math.max(g.advance + 300, 1100);
  const x0 = (g.advance - width) / 2;
  const grid = [];
  for (let x = Math.ceil(x0 / 100) * 100; x < x0 + width; x += 100) {
    grid.push(`<line x1="${x}" x2="${x}" y1="0" y2="${HEIGHT}" class="grid${x % 500 ? '' : ' major'}"/>`);
  }
  for (let y = 0; y < HEIGHT; y += 100) {
    grid.push(`<line x1="${x0}" x2="${x0 + width}" y1="${y}" y2="${y}" class="grid${y % 500 ? '' : ' major'}"/>`);
  }
  const lines = Object.entries(LINES).map(
    ([name, y]) => `<line x1="${x0}" x2="${x0 + width}" y1="${y}" y2="${y}" class="line ${name}"/>`,
  );
  const paths = strokes.map((d, i) => `<path d="${d}" class="stroke" data-n="${i + 1}" marker-end="url(#arrow)"/>`);
  return `<figure class="${strokes.length ? '' : 'todo'}">
  <svg viewBox="${x0} 0 ${width} ${HEIGHT}">
    ${grid.join('')}${lines.join('')}
    <path d="${g.d}" class="glyph"/>
    ${paths.join('\n    ')}
  </svg>
  <figcaption>${char} ${strokes.length ? `· ${strokes.length} stroke${strokes.length > 1 ? 's' : ''}` : '· no strokes yet'}</figcaption>
</figure>`;
};

const done = CHARS.split('').filter((c) => STROKES[c]).length;
const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Tracing strokes (${done}/${CHARS.length})</title>
<style>
  body { font: 14px system-ui, sans-serif; margin: 24px; background: #f4f6f9; color: #2c3e50; }
  main { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
  figure { margin: 0; background: #fff; border-radius: 12px; padding: 8px; }
  figure.todo { opacity: .55; }
  svg { width: 100%; display: block; }
  figcaption { text-align: center; font-weight: 600; padding-top: 4px; }
  .grid { stroke: #eef1f5; stroke-width: 4; } .grid.major { stroke: #dde3ea; stroke-width: 6; }
  .line { stroke: #bccbdd; stroke-width: 8; } .line.middle { stroke-dasharray: 36 28; }
  .line.base { stroke: #8fa6c0; stroke-width: 12; } .line.descender { stroke-dasharray: 8 24; }
  .glyph { fill: #dce7f5; }
  .stroke { fill: none; stroke: #e67e22; stroke-width: 22; stroke-linecap: round; stroke-linejoin: round; }
  .num { fill: #2ecc71; } .numtext { fill: #fff; font: bold 70px system-ui; text-anchor: middle; }
</style></head>
<body>
<h1>Tracing strokes: ${done} of ${CHARS.length} letters</h1>
<p>Add strokes in <code>src/data/tracing/strokes.ts</code>, then run <code>npm run tracing</code> and reload.
Grid squares are 100 units, darker every 500. Hover a letter to read coordinates.</p>
<svg width="0" height="0" style="position:absolute"><defs>
  <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
    <path d="M0 0L10 5L0 10z" fill="#e67e22"/></marker></defs></svg>
<main>
${CHARS.split('').map(cell).join('\n')}
</main>
<p id="coords" style="position:fixed;bottom:8px;right:12px;background:#fff;padding:4px 8px;border-radius:6px"></p>
<script>
  // Numbered green dot at the start of each stroke.
  for (const p of document.querySelectorAll('.stroke')) {
    const s = p.getPointAtLength(0);
    p.insertAdjacentHTML('afterend',
      '<circle class="num" r="55" cx="' + s.x + '" cy="' + s.y + '"/>' +
      '<text class="numtext" x="' + s.x + '" y="' + (s.y + 25) + '">' + p.dataset.n + '</text>');
  }
  // Hover readout in tracing coordinates.
  const out = document.getElementById('coords');
  for (const svg of document.querySelectorAll('main svg')) {
    svg.addEventListener('mousemove', (e) => {
      const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      out.textContent = 'x ' + Math.round(pt.x) + '  y ' + Math.round(pt.y);
    });
  }
</script>
</body></html>
`;
fs.writeFileSync(path.join(root, 'tracing-preview.html'), html);
console.log(`Wrote tracing-preview.html (${done} of ${CHARS.length} letters have strokes)`);
