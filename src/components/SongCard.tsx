import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  ScrollView,
} from "react-native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { ActionIcon, PlayIcon, StopIcon } from "./icons";
import LetterCard from "./LetterCard";
import ScalePressable from "./ScalePressable";
import { getLetter } from "../data/letters";
import { spaceWords } from "../data/readable";
import { FONTS } from "../theme";

interface SongCardProps {
  letter: string;
}

const SongCard: React.FC<SongCardProps> = ({ letter }) => {
  const content = getLetter(letter);
  const player = useAudioPlayer(content.songAudio);
  // `player.playing` is not reactive; the status hook re-renders on changes.
  const status = useAudioPlayerStatus(player);
  const [isActionModalVisible, setIsActionModalVisible] = useState(false);

  const togglePlayback = async () => {
    try {
      if (status.playing) {
        // Pressing the button while playing stops the song completely.
        player.pause();
        await player.seekTo(0);
      } else {
        // Start from the beginning again once the song has finished.
        if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration)) {
          await player.seekTo(0);
        }
        player.play();
      }
    } catch (error) {
      if (__DEV__) console.warn("Song playback failed", error);
    }
  };

  return (
    <LetterCard
      letter={letter}
      title="Liedjie"
      backgroundColor="#FFF5E6"
      minHeight={500}
      delay={200}
    >
      <View style={styles.lyricsContainer}>
        <Text style={styles.lyricsText}>{spaceWords(content.lyrics)}</Text>
        {content.songArtwork && (
          <Image
            source={content.songArtwork}
            style={[
              styles.songArtwork,
              {
                aspectRatio: content.songArtworkAspect,
                maxHeight: content.songArtworkHeight,
              },
            ]}
            resizeMode="contain"
          />
        )}
      </View>

      <View style={styles.controls}>
        <ScalePressable
          style={[styles.button, styles.playButton]}
          onPress={togglePlayback}
          accessibilityRole="button"
        >
          {status.playing ? <StopIcon /> : <PlayIcon />}
          <Text style={styles.buttonText}>
            {status.playing ? "Stop" : "Speel"}
          </Text>
        </ScalePressable>

        <ScalePressable
          style={[styles.button, styles.actionButton]}
          onPress={() => setIsActionModalVisible(true)}
          accessibilityRole="button"
        >
          <ActionIcon />
          <Text style={styles.buttonText}>Aksie</Text>
        </ScalePressable>
      </View>

      <Modal
        visible={isActionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsActionModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Aksie vir {letter.toUpperCase()}
            </Text>
            <Image
              source={content.actionImage}
              style={styles.modalImage}
              resizeMode="contain"
            />
            <ScrollView style={styles.modalDescriptionContainer}>
              <Text style={styles.modalDescription}>
                {spaceWords(content.actionDescription)}
              </Text>
            </ScrollView>
            <TouchableOpacity
              style={[styles.button, styles.modalCloseButton]}
              onPress={() => setIsActionModalVisible(false)}
            >
              <Text style={styles.buttonText}>Maak toe</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </LetterCard>
  );
};

const styles = StyleSheet.create({
  lyricsContainer: {
    backgroundColor: "#FFFFFF", // White section behind lyrics and artwork
    borderRadius: 12,
    padding: 20,
    marginVertical: 20,
    minHeight: 200,
  },
  lyricsText: {
    fontSize: 20,
    lineHeight: 32,
    color: "#34495E",
    textAlign: "center",
    fontFamily: FONTS.regular,
  },
  songArtwork: {
    width: "100%",
    height: "auto", // from the picture's shape, not its size in pixels
    marginTop: 16,
    borderRadius: 12,
  },
  controls: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginTop: 20,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: "row",
    gap: 8,
    borderRadius: 12,
    minWidth: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  playButton: {
    backgroundColor: "#1E8449",
  },
  actionButton: {
    backgroundColor: "#B9560B", // orange, dark enough for white words
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
    fontFamily: FONTS.bold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 16,
    color: "#2C3E50",
    fontFamily: FONTS.bold,
  },
  modalImage: {
    width: "100%",
    height: 200,
    marginBottom: 16,
  },
  modalDescriptionContainer: {
    maxHeight: 160,
    marginBottom: 16,
  },
  modalDescription: {
    fontSize: 20,
    color: "#34495E",
    textAlign: "center",
    fontFamily: FONTS.regular,
  },
  modalCloseButton: {
    backgroundColor: "#2F6FBF",
  },
});

export default SongCard;
