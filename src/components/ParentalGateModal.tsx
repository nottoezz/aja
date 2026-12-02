import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
} from 'react-native';
import { FONTS } from '../theme';

const HOLD_DURATION_MS = 3000;
const PROGRESS_TRACK_WIDTH = 260;

interface ParentalGateModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

const ParentalGateModal: React.FC<ParentalGateModalProps> = ({
  visible,
  onCancel,
  onSuccess,
}) => {
  const progress = useRef(new Animated.Value(0)).current;
  const holdAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const [holding, setHolding] = useState(false);

  const resetHold = () => {
    holdAnimation.current?.stop();
    holdAnimation.current = null;
    progress.setValue(0);
    setHolding(false);
  };

  useEffect(() => {
    if (!visible) {
      resetHold();
    }
  }, [visible]);

  const handlePressIn = () => {
    setHolding(true);
    holdAnimation.current = Animated.timing(progress, {
      toValue: 1,
      duration: HOLD_DURATION_MS,
      useNativeDriver: false,
    });
    holdAnimation.current.start(({ finished }) => {
      if (finished) {
        resetHold();
        onSuccess();
      }
    });
  };

  const handlePressOut = () => {
    resetHold();
  };

  const fillWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, PROGRESS_TRACK_WIDTH],
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>Grown-ups only</Text>
          <Text style={styles.subtitle}>
            This link opens outside the app. Press and hold the button below to continue.
          </Text>

          <Pressable
            style={[styles.holdButton, holding && styles.holdButtonActive]}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
          >
            <Text style={styles.holdButtonText}>
              {holding ? 'Keep holding…' : 'Press and hold'}
            </Text>
          </Pressable>

          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: fillWidth }]} />
          </View>

          <Text style={styles.hintText}>Release early to cancel.</Text>

          <Pressable onPress={onCancel} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
    fontFamily: FONTS.bold,
    alignSelf: 'flex-start',
  },
  subtitle: {
    fontSize: 16,
    color: '#34495E',
    lineHeight: 22,
    marginBottom: 24,
    fontFamily: FONTS.regular,
    alignSelf: 'flex-start',
  },
  holdButton: {
    width: '100%',
    backgroundColor: '#4A90E2',
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  holdButtonActive: {
    backgroundColor: '#357ABD',
  },
  holdButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: FONTS.bold,
  },
  progressTrack: {
    width: PROGRESS_TRACK_WIDTH,
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4A90E2',
    borderRadius: 4,
  },
  hintText: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 16,
    fontFamily: FONTS.regular,
  },
  cancelButton: {
    alignItems: 'center',
    paddingTop: 4,
  },
  cancelText: {
    color: '#7F8C8D',
    fontSize: 16,
    fontFamily: FONTS.regular,
  },
});

export default ParentalGateModal;
