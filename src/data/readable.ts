// Lays text out for beginner readers, without changing the text itself:
// stories and lyrics stay in content/ exactly as they were written.

const WORD_JOINER = '\u2060'; // invisible; stops a line breaking there

/**
 * The school font's spaces are narrow, so words run together: doubles them.
 * Also keeps hyphenated words (X-strale, x-x-x) whole at the end of a line.
 */
export function spaceWords(text: string): string {
  return text
    .replace(/ +/g, (gap) => (gap.length < 2 ? '  ' : gap))
    .replace(/(\S)-(?=\S)/g, `$1${WORD_JOINER}-${WORD_JOINER}`);
}

/** Splits a story into its sentences, to show each on a line of its own. */
export function splitSentences(text: string): string[] {
  const sentences = text.match(/[^.!?]+(?:[.!?]+[”"]?|$)/g) ?? [text];
  return sentences.map((s) => s.trim()).filter(Boolean);
}

export interface TextPart {
  text: string;
  highlight: boolean;
}

const VOWELS = 'aeiou';

/**
 * Picks out the letter where it starts a word, as in "Susan sleep 'n sak".
 * Left alone: the article ’n, and vowel pairs (aan, oupa, uit), which make a
 * different sound. X hardly ever starts a word, so it's picked out anywhere.
 */
export function highlightLetter(text: string, letter: string): TextPart[] {
  const target = letter.toLowerCase();
  const isLetter = (c: string | undefined) => !!c && /\p{L}/u.test(c);
  const parts: TextPart[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i].toLowerCase();
    const before = text[i - 1];
    const starts = !isLetter(before) && before !== '’';
    const pair = VOWELS.includes(c) && VOWELS.includes(text[i + 1]?.toLowerCase() || ' ');
    const highlight = c === target && (target === 'x' || (starts && !pair));
    const last = parts[parts.length - 1];
    if (last && last.highlight === highlight) last.text += text[i];
    else parts.push({ text: text[i], highlight });
  }
  return parts;
}
