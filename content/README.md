# Letter content

Each letter has its own folder here, and everything the app shows for that
letter comes from it. The app finds the folders itself: no code changes are needed.

```
content/B/
├── letter.json   story, song lyrics, action text, tracing strokes
├── song.m4a      the song
├── action.png    the action picture
└── artwork.png   picture under the lyrics (optional)
```

## Adding or changing a letter

1. Make the folder, named with the capital letter: `content/K/`.
2. Add the files above. Copy `letter.json` from another letter and change the text.
3. Run `npm start` (or `npm run content`). It checks the folder, says what's
   missing or wrong, and updates the app. If the app was already running,
   run `npm run content` and reload it.

Then commit the folder together with `src/data/content.generated.ts`.

### letter.json

```json
{
  "story": "Anna stap verby die akkerboom ...",
  "lyrics": "A  a\na  a  a  a\nAnna  eet  ’n  appel\n",
  "actionDescription": "Maak soos Anna wat 'n appel eet ...",
  "tracing": {
    "a": ["M582 910 A310 310 0 1 0 737 1178 L737 847 L737 1551"],
    "A": ["M745 110 L149 1551", "M745 110 L1339 1551", "M452 818 L1037 818"]
  }
}
```

- `\n` starts a new line in the lyrics.
- Write the story as normal text. The app itself widens the word spacing, puts
  each sentence on its own line and colours the letter where it starts a word.
- `tracing` is optional; leave it out until the strokes are drawn (see below).
  Without it, the letter screen simply has no "Skryf" card.
- Letters that share a song, like C and K, live in one folder with
  `"alsoFor": ["K"]` in its letter.json. To give the other letter its own
  story, add `"storyFor": { "K": "Carla werk ..." }`.
- `artworkHeight` is optional: the tallest artwork.png may be drawn (260 if
  left out). Pictures fill the card's width up to that height, so trim blank
  edges off a picture to make it show bigger.

### Media

- **song.m4a**: AAC at about 128 kbps. From a WAV:
  `ffmpeg -i song.wav -c:a aac -b:a 128k song.m4a`
- **action.png**, **artwork.png**: PNG, at most about 1400 px tall. Larger
  files make the app bigger without looking any sharper.

`npm run content` warns about files that are too big, in the wrong format or
named differently, and about text that still says TODO.

## Tracing strokes

The "Skryf" card traces the letter as it looks in the app's font. The font
supplies the letter's shape; `tracing` only says how it's written: one SVG
path per stroke (each time the pen goes down), in order, drawn in the
direction the pen moves, along the middle of the letter's line.

1. Run `npm run content` and open `tracing-preview.html` (in the project
   folder) in a browser. Every letter is drawn on writing lines with a
   100-unit grid; hover to read coordinates.
2. Write the paths. `M x y` puts the pen down; `L x y` draws a straight line;
   `A r r 0 large sweep x y` draws an arc (sweep `0` goes anticlockwise, `1`
   clockwise); `Q` and `C` draw curves. You can also draw them in Figma or
   Inkscape over the preview and copy the path.
3. Run `npm run content` again and reload the preview to check the numbered
   start dots and arrows. It also measures the strokes against the letter
   and warns if one goes outside it, runs close to its edge, or if the
   strokes miss part of the letter. The app shapes the ink to the letter from
   the strokes, so strokes that run down the middle of the line fill it best.

Tips:

- One continuous movement is one path. `a` is a single stroke ("around, up,
  down"): `M582 910 A310 310 0 1 0 737 1178 L737 847 L737 1551`.
- Where a curve flows into a line, end the curve where it already points
  that way, so the demo doesn't jerk. The `a` circle ends at 3 o'clock,
  where it heads straight up into the stem.
- Going back over a line (up then down a stem) is fine: the child must do
  the "up" before the "down" counts. Turn about 50 units inside the letter
  rather than right at its edge, so small fingers can reach the turn.
- Draw a full circle as three arcs, not two half circles, like `o`:
  `M570 910 A308 308 0 0 0 108 1177 A308 308 0 0 0 570 1444 A308 308 0 0 0 570 910`.
  Half circles go wrong when the numbers are rounded.
- A dot (on i and j) is a tiny stroke, like `M148 465 L148 495`. Touching it
  is enough.
- Writing lines (y): top 45, middle 797, baseline 1551, tails 2300. They're
  set in `src/data/tracing/lines.ts`.
- Check the order and direction with the way the school teaches the letter.
