import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
} from 'react-native';

interface ParentalGateModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

function buildChallenge() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 8) + 2;
  const answer = a + b;
  const options = new Set<number>([answer]);

  while (options.size < 3) {
    const wrong = answer + Math.floor(Math.random() * 7) - 3;
    if (wrong > 0 && wrong !== answer) {
      options.add(wrong);
    }
  }

  return {
    prompt: `What is ${a} + ${b}?`,
    answer,
    options: Array.from(options).sort(() => Math.random() - 0.5),
  };
}

const ParentalGateModal: React.FC<ParentalGateModalProps> = ({
  visible,
  onCancel,
  onSuccess,
}) => {
  const challenge = useMemo(() => buildChallenge(), [visible]);
  const [error, setError] = useState('');

  const handleAnswer = (value: number) => {
    if (value === challenge.answer) {
      setError('');
      onSuccess();
      return;
    }
    setError('That answer is not correct. Please try again.');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>Grown-ups only</Text>
          <Text style={styles.subtitle}>
            This link opens outside the app. A parent or teacher can continue below.
          </Text>
          <Text style={styles.prompt}>{challenge.prompt}</Text>
          <View style={styles.optionsRow}>
            {challenge.options.map((option) => (
              <TouchableOpacity
                key={option}
                style={styles.optionButton}
                onPress={() => handleAnswer(option)}
                activeOpacity={0.8}
              >
                <Text style={styles.optionText}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <TouchableOpacity onPress={onCancel} style={styles.cancelButton} activeOpacity={0.7}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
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
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
    fontFamily: 'EduAidBold',
  },
  subtitle: {
    fontSize: 16,
    color: '#34495E',
    lineHeight: 22,
    marginBottom: 20,
    fontFamily: 'EduAidSolid',
  },
  prompt: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 16,
    fontFamily: 'EduAidBold',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  optionButton: {
    flex: 1,
    backgroundColor: '#4A90E2',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  optionText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'EduAidBold',
  },
  errorText: {
    color: '#E74C3C',
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'EduAidSolid',
  },
  cancelButton: {
    alignItems: 'center',
    paddingTop: 8,
  },
  cancelText: {
    color: '#7F8C8D',
    fontSize: 16,
    fontFamily: 'EduAidSolid',
  },
});

export default ParentalGateModal;
