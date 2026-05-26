import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import StoryCard from '../components/StoryCard';
import SongCard from '../components/SongCard';
import type { RootStackParamList } from '../navigation/types';

type LetterDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'LetterDetail'>;

const LetterDetailScreen: React.FC<LetterDetailScreenProps> = ({ route }) => {
  const { letter } = route.params;

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <StoryCard letter={letter} />
      <View style={styles.spacer} />
      <SongCard letter={letter} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA', // Soft pastel gray
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  spacer: {
    height: 24,
  },
});

export default LetterDetailScreen;

