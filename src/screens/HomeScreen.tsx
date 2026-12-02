import React from 'react';
import { View, Text, StyleSheet, ScrollView, Animated } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import ScalePressable from '../components/ScalePressable';
import { ALPHABET } from '../data/letters';
import { useEntranceAnimation } from '../hooks/useEntranceAnimation';
import type { RootStackParamList } from '../navigation/types';
import { FONTS } from '../theme';

// Color palette for letter buttons - vibrant, kid-friendly colors
const LETTER_COLORS = [
  '#4A90E2', // Blue
  '#E74C3C', // Red
  '#27AE60', // Green
  '#F39C12', // Orange
  '#9B59B6', // Purple
  '#1ABC9C', // Turquoise
  '#E67E22', // Dark Orange
  '#3498DB', // Light Blue
  '#E91E63', // Pink
  '#00BCD4', // Cyan
  '#FF9800', // Amber
  '#8BC34A', // Light Green
  '#FF5722', // Deep Orange
  '#673AB7', // Deep Purple
  '#009688', // Teal
  '#CDDC39', // Lime
  '#FFC107', // Yellow
  '#FF4081', // Pink Accent
  '#3F51B5', // Indigo
  '#795548', // Brown
  '#607D8B', // Blue Grey
  '#FF6F00', // Orange Accent
  '#4CAF50', // Green Accent
  '#2196F3', // Blue Accent
  '#9C27B0', // Purple Accent
  '#00E676', // Green Accent
];

interface LetterButtonProps {
  letter: string;
  index: number;
  onPress: (letter: string) => void;
}

const LetterButton: React.FC<LetterButtonProps> = ({ letter, index, onPress }) => {
  // Buttons appear one after another.
  const entrance = useEntranceAnimation({ duration: 500, delay: 300 + index * 100 });

  return (
    <Animated.View style={entrance}>
      <ScalePressable
        pressedScale={0.9}
        style={[styles.letterButton, { backgroundColor: LETTER_COLORS[index % LETTER_COLORS.length] }]}
        onPress={() => onPress(letter)}
        activeOpacity={0.7}
      >
        <Text style={styles.letterText}>{letter}</Text>
      </ScalePressable>
    </Animated.View>
  );
};

type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const headerEntrance = useEntranceAnimation({ offset: 20, duration: 800, friction: 8 });
  const openLetter = (letter: string) => navigation.navigate('LetterDetail', { letter });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Animated.View style={[styles.header, headerEntrance]}>
        <Text style={styles.title}>Kies 'n Letter</Text>
        <Text style={styles.subtitle}>Choose a Letter</Text>
      </Animated.View>

      <View style={styles.grid}>
        {ALPHABET.map((letter, index) => (
          <LetterButton key={letter} letter={letter} index={index} onPress={openLetter} />
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F0F4F8', // Slightly more vibrant background
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
    fontFamily: FONTS.bold,
  },
  subtitle: {
    fontSize: 20,
    color: '#7F8C8D',
    fontFamily: FONTS.regular,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 20,
  },
  letterButton: {
    width: 100,
    height: 100,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  letterText: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    marginTop: 20, // push text slightly down to center better within the square
  },
});

export default HomeScreen;

