import type { ImageSourcePropType } from 'react-native';
import type { AudioSource } from 'expo-audio';

import A from './letters/A.json';
import B from './letters/B.json';
import C from './letters/C.json';
import D from './letters/D.json';
import E from './letters/E.json';
import F from './letters/F.json';
import G from './letters/G.json';
import H from './letters/H.json';
import I from './letters/I.json';
import J from './letters/J.json';
import L from './letters/L.json';
import M from './letters/M.json';
import N from './letters/N.json';
import O from './letters/O.json';
import P from './letters/P.json';
import Q from './letters/Q.json';
import R from './letters/R.json';
import S from './letters/S.json';
import T from './letters/T.json';
import U from './letters/U.json';
import W from './letters/W.json';
import X from './letters/X.json';
import Y from './letters/Y.json';
import Z from './letters/Z.json';

/** The text for a letter, from src/data/letters/<letter>.json. */
interface LetterText {
  story: string;
  lyrics: string;
  actionDescription: string;
}

export interface LetterContent extends LetterText {
  songAudio: AudioSource;
  actionImage: ImageSourcePropType;
  /** Illustration under the lyrics; not every letter has one yet. */
  songArtwork?: ImageSourcePropType;
}

// Media must be required with literal paths so Metro can bundle it.
const letter = (
  text: LetterText,
  songAudio: AudioSource,
  actionImage: ImageSourcePropType,
  songArtwork?: ImageSourcePropType,
): LetterContent => ({
  story: text.story,
  lyrics: text.lyrics,
  actionDescription: text.actionDescription,
  songAudio,
  actionImage,
  songArtwork,
});

const LETTERS: Record<string, LetterContent> = {
  A: letter(A, require('../../songs/A.m4a'), require('../../actions/A.png'), require('../../artwork/A/A.png')),
  B: letter(B, require('../../songs/B.m4a'), require('../../actions/B.png'), require('../../artwork/B/B.png')),
  C: letter(C, require('../../songs/C-K.m4a'), require('../../actions/C-K.png'), require('../../artwork/C/C.png')),
  D: letter(D, require('../../songs/D.m4a'), require('../../actions/D.png'), require('../../artwork/D/D.png')),
  E: letter(E, require('../../songs/E.m4a'), require('../../actions/E.png'), require('../../artwork/E/E.png')),
  F: letter(F, require('../../songs/F-V.m4a'), require('../../actions/F-V.png'), require('../../artwork/F/F.png')),
  G: letter(G, require('../../songs/G.m4a'), require('../../actions/G.png'), require('../../artwork/G/G.png')),
  H: letter(H, require('../../songs/H.m4a'), require('../../actions/H.png'), require('../../artwork/H/H.png')),
  I: letter(I, require('../../songs/I.m4a'), require('../../actions/I.png'), require('../../artwork/I/I.png')),
  J: letter(J, require('../../songs/J.m4a'), require('../../actions/J.png'), require('../../artwork/J/J.png')),
  L: letter(L, require('../../songs/L.m4a'), require('../../actions/L.png'), require('../../artwork/L/L.png')),
  M: letter(M, require('../../songs/M.m4a'), require('../../actions/M.png'), require('../../artwork/M/M.png')),
  N: letter(N, require('../../songs/N.m4a'), require('../../actions/N.png'), require('../../artwork/N/N.png')),
  O: letter(O, require('../../songs/O.m4a'), require('../../actions/O.png'), require('../../artwork/O/O.png')),
  P: letter(P, require('../../songs/P.m4a'), require('../../actions/P.png'), require('../../artwork/P/P.png')),
  Q: letter(Q, require('../../songs/Q.m4a'), require('../../actions/Q.png'), require('../../artwork/Q/Q.png')),
  R: letter(R, require('../../songs/R.m4a'), require('../../actions/R.png'), require('../../artwork/R/R.png')),
  S: letter(S, require('../../songs/S.m4a'), require('../../actions/S.png')),
  T: letter(T, require('../../songs/T.m4a'), require('../../actions/T.png'), require('../../artwork/T/T.png')),
  U: letter(U, require('../../songs/U.m4a'), require('../../actions/U.png'), require('../../artwork/U/U.png')),
  W: letter(W, require('../../songs/W.m4a'), require('../../actions/W.png'), require('../../artwork/W/W.png')),
  X: letter(X, require('../../songs/X.m4a'), require('../../actions/X.png')),
  Y: letter(Y, require('../../songs/Y.m4a'), require('../../actions/Y.png'), require('../../artwork/Y/Y.png')),
  Z: letter(Z, require('../../songs/Z.m4a'), require('../../actions/Z.png'), require('../../artwork/Z/Z.png')),
};

// K and V share a song with C and F.
LETTERS.K = LETTERS.C;
LETTERS.V = LETTERS.F;

/** Every letter that has content, in alphabetical order. */
export const ALPHABET = Object.keys(LETTERS).sort();

export function getLetter(letter: string): LetterContent {
  return LETTERS[letter.toUpperCase()];
}
