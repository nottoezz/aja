import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import StoryCard from '../components/StoryCard';
import SongCard from '../components/SongCard';
import TraceCard, { hasTracing } from '../components/TraceCard';
import type { RootStackParamList } from '../navigation/types';

type LetterDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'LetterDetail'>;

const LetterDetailScreen: React.FC<LetterDetailScreenProps> = ({ route }) => {
  const { letter } = route.params;
  // Pause scrolling while a finger is tracing, so the page doesn't move under it.
  const [tracing, setTracing] = useState(false);

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      scrollEnabled={!tracing}
    >
      <StoryCard letter={letter} />
      <View style={styles.spacer} />
      <SongCard letter={letter} />
      {hasTracing(letter) && (
        <>
          <View style={styles.spacer} />
          <TraceCard letter={letter} onTouchActive={setTracing} />
        </>
      )}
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

