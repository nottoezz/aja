import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import LetterCard from './LetterCard';
import { getLetter } from '../data/letters';
import { highlightLetter, spaceWords, splitSentences } from '../data/readable';
import { FONTS } from '../theme';

interface StoryCardProps {
  letter: string;
}

const StoryCard: React.FC<StoryCardProps> = ({ letter }) => (
  <LetterCard letter={letter} title="Storie" showLetter backgroundColor="#FFF0F5" minHeight={400}>
    <View style={styles.story}>
      {splitSentences(getLetter(letter).story).map((sentence, i) => (
        <Text key={i} style={styles.storyText}>
          {highlightLetter(spaceWords(sentence), letter).map((part, j) =>
            part.highlight ? (
              <Text key={j} style={styles.highlight}>
                {part.text}
              </Text>
            ) : (
              part.text
            ),
          )}
        </Text>
      ))}
    </View>
  </LetterCard>
);

const styles = StyleSheet.create({
  story: {
    gap: 16,
  },
  storyText: {
    fontSize: 22,
    lineHeight: 32,
    color: '#34495E',
    fontFamily: FONTS.regular,
  },
  highlight: {
    color: '#C2185B',
    fontFamily: FONTS.bold,
  },
});

export default StoryCard;
