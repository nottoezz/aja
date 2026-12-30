import React, { useRef, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import StoryCard from '../components/StoryCard';
import SongCard from '../components/SongCard';
import TraceCard, { hasTracing } from '../components/TraceCard';
import type { RootStackParamList } from '../navigation/types';

/**
 * Letter tracing ("Skryf") is finished but held back for a later version.
 * Set this to true to bring it back.
 */
const SHOW_TRACING: boolean = false;

/** How much of the tracing card (or of the screen, if that's smaller) must show to count as seen. */
const TRACE_SEEN = 0.8;

type LetterDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'LetterDetail'>;

const LetterDetailScreen: React.FC<LetterDetailScreenProps> = ({ route }) => {
  const { letter } = route.params;
  // Pause scrolling while a finger is tracing, so the page doesn't move under it.
  const [tracing, setTracing] = useState(false);

  // The tracing card is well below the fold, so it's told when it can be seen.
  const [traceVisible, setTraceVisible] = useState(false);
  const layout = useRef({ scroll: 0, screen: 0, top: 0, height: 0 }).current;
  const updateVisible = (change: Partial<typeof layout>) => {
    const { scroll, screen, top, height } = Object.assign(layout, change);
    const seen = Math.min(scroll + screen, top + height) - Math.max(scroll, top);
    setTraceVisible(height > 0 && screen > 0 && seen >= TRACE_SEEN * Math.min(height, screen));
  };

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      scrollEnabled={!tracing}
      scrollEventThrottle={100}
      onScroll={(e) => updateVisible({ scroll: e.nativeEvent.contentOffset.y })}
      onLayout={(e) => updateVisible({ screen: e.nativeEvent.layout.height })}
    >
      <StoryCard letter={letter} />
      <View style={styles.spacer} />
      <SongCard letter={letter} />
      {SHOW_TRACING && hasTracing(letter) && (
        <>
          <View style={styles.spacer} />
          <View
            onLayout={({ nativeEvent: { layout: card } }) =>
              updateVisible({ top: card.y, height: card.height })
            }
          >
            <TraceCard letter={letter} visible={traceVisible} onTouchActive={setTracing} />
          </View>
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
    // On a tablet, keep the lines short enough to follow.
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  spacer: {
    height: 24,
  },
});

export default LetterDetailScreen;

