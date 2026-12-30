import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useEntranceAnimation } from '../hooks/useEntranceAnimation';
import { FONTS } from '../theme';

interface LetterCardProps {
  letter: string;
  title: string;
  /** Show the big upper- and lowercase letter above the title. */
  showLetter?: boolean;
  backgroundColor: string;
  minHeight: number;
  /** Entrance animation delay in ms, to stagger cards. */
  delay?: number;
  children: React.ReactNode;
}

/** A rounded card headed by a title, and on the first card the letter itself. */
const LetterCard: React.FC<LetterCardProps> = ({
  letter,
  title,
  showLetter = false,
  backgroundColor,
  minHeight,
  delay = 0,
  children,
}) => {
  const entrance = useEntranceAnimation({ delay });

  return (
    <Animated.View style={[styles.card, { backgroundColor, minHeight }, entrance]}>
      <View style={styles.header}>
        {showLetter && (
          <View style={styles.letterPair}>
            <Text style={styles.letter}>{letter.toUpperCase()}</Text>
            <Text style={styles.letter}>{letter.toLowerCase()}</Text>
          </View>
        )}
        <Text style={styles.title}>{title}</Text>
      </View>
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    borderBottomWidth: 2,
    borderBottomColor: '#E0E0E0',
    paddingBottom: 16,
  },
  letterPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 8,
  },
  letter: {
    fontSize: 80,
    fontWeight: 'bold',
    color: '#4A90E2',
    fontFamily: FONTS.bold,
  },
  title: {
    fontSize: 26,
    fontWeight: '600',
    color: '#2C3E50',
    fontFamily: FONTS.bold,
  },
});

export default LetterCard;
