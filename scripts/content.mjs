// Turns the content/ folder into app code, and checks it.
//
//   npm run content          (also runs by itself before npm start)
//
// For every content/<Letter>/ folder it checks the files and text, then writes:
//   src/data/content.generated.ts  requires for each letter's text and media
//                                  (Metro can only bundle literal require paths)
//   src/data/tracing/glyphs.json   letter outlines from the app's font
//   tracing-preview.html           (gitignored) every letter on writing lines
//                                  with its tracing strokes, for drawing them
//
// See content/README.md for how to add a letter.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import { svgPathProperties } from 'svg-path-properties';
import { LINES, TOP } from '../src/data/tracing/lines.ts';
import { measureStrokes } from './glyph-geometry.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content');
const rel = (p) => path.relative(root, p);

const errors = [];
const warnings = [];

const font = opentype.parse(fs.readFileSync(path.join(root, 'assets/fonts/EduAidSolid.ttf')).buffer);
// getPath(x, y, size) puts the baseline (font y = 0) at `y`, y pointing down,
// so font y = TOP lands on tracing y = 0. Font size = unitsPerEm keeps units 1:1.
const glyphPath = (char) => font.charToGlyph(char).getPath(0, TOP, font.unitsPerEm);

// ── Read and check every letter folder ──────────────────────────────────────
const REQUIRED_TEXT = ['story', 'lyrics', 'actionDescription'];
const KNOWN_FILES = new Set(['letter.json', 'song.m4a', 'action.png', 'artwork.png']);
const MB = 1024 * 1024;

const folders = fs
  .readdirSync(contentDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

// Width / height, from the size stored at the start of every PNG.
const pngAspect = (file) => {
  const png = fs.readFileSync(file);
  return Number((png.readUInt32BE(16) / png.readUInt32BE(20)).toFixed(4));
};

const letters = []; // { letter, alsoFor, hasArtwork, artworkAspect, tracing }
const brushes = {}; // traced letter form -> line thickness
const screens = new Map(); // screen letter -> folder letter

for (const letter of folders) {
  const dir = path.join(contentDir, letter);
  const where = `content/${letter}`;
  if (!/^[A-Z]$/.test(letter)) {
    errors.push(`${where}: folder names must be one capital letter, like content/B`);
    continue;
  }

  const files = fs.readdirSync(dir).filter((f) => !f.startsWith('.'));
  for (const f of files) {
    if (KNOWN_FILES.has(f)) continue;
    if (/^song\.(wav|mp3|aac|ogg|flac)$/i.test(f)) {
      warnings.push(`${where}/${f}: convert it to song.m4a (AAC, about 128 kbps) to be used`);
    } else if (/^(action|artwork)\.(jpe?g|webp)$/i.test(f)) {
      warnings.push(`${where}/${f}: save it as ${f.split('.')[0]}.png to be used`);
    } else {
      warnings.push(`${where}/${f}: not used (expected ${[...KNOWN_FILES].join(', ')})`);
    }
  }
  for (const f of ['letter.json', 'song.m4a', 'action.png']) {
    if (!files.includes(f)) errors.push(`${where}: missing ${f}`);
  }
  if (!files.includes('artwork.png')) warnings.push(`${where}: no artwork.png yet (optional)`);
  for (const f of files.filter((f) => KNOWN_FILES.has(f))) {
    const size = fs.statSync(path.join(dir, f)).size;
    const limit = f.endsWith('.m4a') ? 6 * MB : 1.5 * MB;
    if (size > limit) {
      warnings.push(`${where}/${f}: ${(size / MB).toFixed(1)} MB is large for the app; compress it`);
    }
  }
  if (!files.includes('letter.json')) continue;

  let json;
  try {
    json = JSON.parse(fs.readFileSync(path.join(dir, 'letter.json'), 'utf8'));
  } catch (e) {
    errors.push(`${where}/letter.json: not valid JSON (${e.message})`);
    continue;
  }

  for (const key of REQUIRED_TEXT) {
    if (typeof json[key] !== 'string' || !json[key].trim()) {
      errors.push(`${where}/letter.json: "${key}" is missing or empty`);
    } else if (/TODO/i.test(json[key])) {
      warnings.push(`${where}/letter.json: "${key}" still says TODO, and children will see it`);
    }
  }
  for (const key of Object.keys(json)) {
    if (![...REQUIRED_TEXT, 'alsoFor', 'storyFor', 'artworkHeight', 'tracing'].includes(key)) {
      warnings.push(`${where}/letter.json: "${key}" is not used`);
    }
  }

  const alsoFor = json.alsoFor ?? [];
  if (!Array.isArray(alsoFor) || alsoFor.some((l) => !/^[A-Z]$/.test(l))) {
    errors.push(`${where}/letter.json: "alsoFor" must be a list of capital letters, like ["K"]`);
    continue;
  }
  for (const screen of [letter, ...alsoFor]) {
    if (screens.has(screen)) {
      errors.push(`${where}: letter ${screen} already comes from content/${screens.get(screen)}`);
    }
    screens.set(screen, letter);
  }

  const storyFor = json.storyFor ?? {};
  for (const [other, story] of Object.entries(storyFor)) {
    if (!alsoFor.includes(other)) {
      errors.push(`${where}/letter.json: "storyFor" has ${other}, which isn't in "alsoFor"`);
    } else if (typeof story !== 'string' || !story.trim()) {
      errors.push(`${where}/letter.json: "storyFor" ${other} is empty`);
    } else if (/TODO/i.test(story)) {
      warnings.push(`${where}/letter.json: "storyFor" ${other} still says TODO, and children will see it`);
    }
  }
  if (json.artworkHeight !== undefined && !(json.artworkHeight > 0)) {
    errors.push(`${where}/letter.json: "artworkHeight" must be a number, like 360`);
  }

  const tracing = json.tracing ?? {};
  const allowed = [letter, ...alsoFor].flatMap((l) => [l, l.toLowerCase()]);
  for (const [char, strokes] of Object.entries(tracing)) {
    const at = `${where}/letter.json tracing "${char}"`;
    if (!allowed.includes(char)) {
      errors.push(`${at}: only ${allowed.join(', ')} can be traced from this folder`);
      continue;
    }
    if (!Array.isArray(strokes) || strokes.length === 0) {
      errors.push(`${at}: must be a list of SVG paths, one per stroke`);
      continue;
    }
    let usable = true;
    strokes.forEach((d, i) => {
      try {
        if (!(new svgPathProperties(d).getTotalLength() > 0)) throw new Error('it has no length');
      } catch (e) {
        usable = false;
        errors.push(`${at}, stroke ${i + 1}: not a usable SVG path (${e.message ?? e})`);
      }
    });
    if (!usable) continue;
    // Check the strokes against the letter's shape, and measure its line (the ink's reach).
    const { brush, problems } = measureStrokes(glyphPath(char).commands, strokes);
    brushes[char] = brush;
    for (const problem of problems) warnings.push(`${at}: ${problem}`);
  }

  const hasArtwork = files.includes('artwork.png');
  const artworkAspect = hasArtwork ? pngAspect(path.join(dir, 'artwork.png')) : undefined;
  letters.push({ letter, alsoFor, hasArtwork, artworkAspect, tracing });
}

for (const w of warnings) console.warn(`  warning  ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`  ERROR    ${e}`);
  console.error(`\n${errors.length} problem(s) in content/. Nothing was written; fix them and run npm run content again.`);
  process.exit(1);
}

// ── src/data/content.generated.ts ───────────────────────────────────────────
const entry = ({ letter, hasArtwork, artworkAspect }) => {
  const file = (name) => `require('../../content/${letter}/${name}')`;
  return `  ${letter}: {
    text: ${file('letter.json')},
    song: ${file('song.m4a')},
    action: ${file('action.png')},
    artwork: ${hasArtwork ? file('artwork.png') : 'undefined'},
    artworkAspect: ${artworkAspect},
  },`;
};
const generated = `// Generated by \`npm run content\` from the content/ folder. Don't edit by hand:
// add or change a letter's folder and run it again.

export const LETTER_FILES = {
${letters.map(entry).join('\n')}
};
`;
const generatedFile = path.join(root, 'src/data/content.generated.ts');
fs.writeFileSync(generatedFile, generated);

// ── Glyph outlines from the font ────────────────────────────────────────────
const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const glyphs = {};
for (const char of CHARS) {
  const p = glyphPath(char);
  const box = p.getBoundingBox();
  glyphs[char] = {
    d: p.toPathData(1),
    // Drawn extent, which can overhang the letter's spacing (f's hook, j's tail).
    left: Math.round(box.x1),
    right: Math.round(box.x2),
    descends: box.y2 > LINES.base + 60,
    // Thickness of the letter's line, for letters with strokes: how far the ink reaches.
    ...(brushes[char] && { brush: brushes[char] }),
  };
}
fs.writeFileSync(path.join(root, 'src/data/tracing/glyphs.json'), JSON.stringify(glyphs, null, 2) + '\n');

// ── Tracing preview page ────────────────────────────────────────────────────
const strokesFor = Object.assign({}, ...letters.map((l) => l.tracing));
const HEIGHT = LINES.descender + 150;
const cell = (char) => {
  const g = glyphs[char];
  const strokes = strokesFor[char] ?? [];
  const width = Math.max(g.right - g.left + 400, 1100);
  const x0 = (g.left + g.right - width) / 2;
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
  const folder = screens.get(char.toUpperCase());
  const label = strokes.length
    ? `${strokes.length} stroke${strokes.length > 1 ? 's' : ''}`
    : folder
      ? 'no strokes yet'
      : 'no content folder';
  return `<figure class="${strokes.length ? '' : 'todo'}">
  <svg viewBox="${x0} 0 ${width} ${HEIGHT}">
    ${grid.join('')}${lines.join('')}
    <path d="${g.d}" class="glyph"/>
    ${paths.join('\n    ')}
  </svg>
  <figcaption>${char} · ${label}</figcaption>
</figure>`;
};

const traced = CHARS.split('').filter((c) => strokesFor[c]).length;
const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Tracing strokes (${traced}/${CHARS.length})</title>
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
<h1>Tracing strokes: ${traced} of ${CHARS.length} letters</h1>
<p>Strokes live in <code>content/&lt;Letter&gt;/letter.json</code> under <code>"tracing"</code>; see
<code>content/README.md</code>. Run <code>npm run content</code> and reload after changing them.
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

// ── Summary ─────────────────────────────────────────────────────────────────
const all = [...screens.keys()].sort();
const missing = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((l) => !screens.has(l));
console.log(
  `Content: ${all.length} letters (${all.join(' ')})` +
    (missing.length ? `, none yet for ${missing.join(' ')}` : '') +
    `\nTracing: ${traced} of ${CHARS.length} letter forms (open tracing-preview.html)` +
    `\nWrote ${rel(generatedFile)}, src/data/tracing/glyphs.json, tracing-preview.html` +
    (warnings.length ? `\n${warnings.length} warning(s) above.` : ''),
);
