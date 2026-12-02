import React from 'react';
import { Text, StyleSheet } from 'react-native';
import LetterCard from './LetterCard';
import { getLetter } from '../data/letters';
import { FONTS } from '../theme';

interface StoryCardProps {
  letter: string;
}

const StoryCard: React.FC<StoryCardProps> = ({ letter }) => (
  <LetterCard letter={letter} title="Storie" backgroundColor="#FFF0F5" minHeight={400}>
    <Text style={styles.storyText}>{getLetter(letter).story}</Text>
  </LetterCard>
);

const styles = StyleSheet.create({
  storyText: {
    fontSize: 22,
    lineHeight: 32,
    color: '#34495E',
    fontFamily: FONTS.regular,
  },
});

export default StoryCard;
