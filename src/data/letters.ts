import type { ImageSourcePropType } from 'react-native';
import type { AudioSource } from 'expo-audio';
import { LETTER_FILES } from './content.generated';

// Every letter comes from its folder in content/ (see content/README.md).
// Nothing here needs changing to add one: run `npm run content`.

/** content/<Letter>/letter.json */
interface LetterJson {
  story: string;
  lyrics: string;
  actionDescription: string;
  /** Other letters that share this content, like K with C. */
  alsoFor?: string[];
  /** Their own stories, where they differ; the song and action stay shared. */
  storyFor?: Record<string, string>;
  /** Tallest the picture under the lyrics may be drawn. */
  artworkHeight?: number;
  /** Tracing strokes per letter form ("a", "A"): SVG paths in writing order. */
  tracing?: Record<string, string[]>;
}

export interface LetterContent {
  story: string;
  lyrics: string;
  actionDescription: string;
  songAudio: AudioSource;
  actionImage: ImageSourcePropType;
  /** Illustration under the lyrics; not every letter has one yet. */
  songArtwork?: ImageSourcePropType;
  /** Width / height of songArtwork. */
  songArtworkAspect?: number;
  songArtworkHeight: number;
}

const DEFAULT_ARTWORK_HEIGHT = 260;

const LETTERS: Record<string, LetterContent> = {};
/** Tracing strokes for every letter form that has them, by character. */
export const TRACING_STROKES: Record<string, string[]> = {};

for (const [letter, files] of Object.entries(LETTER_FILES)) {
  const text = files.text as LetterJson;
  const content: LetterContent = {
    story: text.story,
    lyrics: text.lyrics,
    actionDescription: text.actionDescription,
    songAudio: files.song,
    actionImage: files.action,
    songArtwork: files.artwork,
    songArtworkAspect: files.artworkAspect,
    songArtworkHeight: text.artworkHeight ?? DEFAULT_ARTWORK_HEIGHT,
  };
  for (const screen of [letter, ...(text.alsoFor ?? [])]) {
    LETTERS[screen] = { ...content, story: text.storyFor?.[screen] ?? text.story };
  }
  Object.assign(TRACING_STROKES, text.tracing);
}

/** Every letter that has content, in alphabetical order. */
export const ALPHABET = Object.keys(LETTERS).sort();

export function getLetter(letter: string): LetterContent {
  return LETTERS[letter.toUpperCase()];
}
