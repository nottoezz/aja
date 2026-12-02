import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import LetterCard from './LetterCard';
import ScalePressable from './ScalePressable';
import TraceCanvas, { COLORS } from './tracing/TraceCanvas';
import { getTraceLetters, LINES } from '../data/tracing';
import { FONTS } from '../theme';

const REPS = 3; // traces of a form to earn all its stars
const MIN_VIEW_WIDTH = 1300;
const SIDE_ROOM = 360;

interface TraceCardProps {
  letter: string;
  /** True while a finger is on the canvas, so the screen can stop scrolling. */
  onTouchActive?: (active: boolean) => void;
}

export function hasTracing(letter: string) {
  return getTraceLetters(letter).length > 0;
}

const Star: React.FC<{ filled: boolean }> = ({ filled }) => (
  <Svg width={28} height={28} viewBox="0 0 24 24">
    <Path
      d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"
      fill={filled ? '#F5B700' : '#D5DEE9'}
    />
  </Svg>
);

/** "Skryf": trace the letter, lowercase and capital, to earn three stars each. */
const TraceCard: React.FC<TraceCardProps> = ({ letter, onTouchActive }) => {
  const forms = useMemo(() => getTraceLetters(letter), [letter]);
  const [index, setIndex] = useState(0);
  const [reps, setReps] = useState<Record<string, number>>({});
  const [demoRequest, setDemoRequest] = useState(0);

  // One canvas size for every form, so switching between a and A doesn't jump.
  const view = useMemo(
    () => ({
      width: Math.max(MIN_VIEW_WIDTH, ...forms.map((f) => f.right - f.left + SIDE_ROOM)),
      height: forms.some((f) => f.descends) ? LINES.descender + 130 : LINES.base + 180,
    }),
    [forms],
  );

  const form = forms[index];
  const earned = reps[form.char] ?? 0;
  const done = earned >= REPS;

  const addStar = () => setReps((r) => ({ ...r, [form.char]: Math.min(REPS, (r[form.char] ?? 0) + 1) }));
  const startOver = () => setReps((r) => ({ ...r, [form.char]: 0 }));

  return (
    <LetterCard letter={letter} title="Skryf" backgroundColor={COLORS.card} minHeight={0} delay={400}>
      <View style={styles.toolbar}>
        <View style={styles.forms}>
          {forms.length > 1 &&
            forms.map((f, i) => (
              <ScalePressable
                key={f.char}
                style={[styles.formButton, i === index && styles.formButtonActive]}
                onPress={() => setIndex(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: i === index }}
                accessibilityLabel={f.char === f.char.toLowerCase() ? `Klein ${f.char}` : `Hoofletter ${f.char}`}
              >
                <Text style={[styles.formText, i === index && styles.formTextActive]}>{f.char}</Text>
              </ScalePressable>
            ))}
        </View>
        <View style={styles.stars} accessibilityLabel={`${earned} van ${REPS} sterre`}>
          {Array.from({ length: REPS }, (_, i) => (
            <Star key={i} filled={i < earned} />
          ))}
        </View>
      </View>

      <TraceCanvas
        key={form.char}
        letter={form}
        view={view}
        demoRequest={demoRequest}
        locked={done}
        onTouchActive={onTouchActive}
        onLetterDone={addStar}
      />

      <View style={styles.actions}>
        <ScalePressable
          style={styles.button}
          onPress={() => {
            if (done) startOver();
            setDemoRequest((n) => n + 1);
          }}
          accessibilityRole="button"
          accessibilityLabel="Kyk hoe"
        >
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path d="M7 4.5v15l12-7.5z" fill={COLORS.ink} />
          </Svg>
          <Text style={styles.buttonText}>Kyk</Text>
        </ScalePressable>
        <ScalePressable
          style={[styles.button, done && styles.buttonPrimary]}
          onPress={startOver}
          accessibilityRole="button"
          accessibilityLabel="Begin weer"
        >
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path
              d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"
              stroke={done ? '#FFFFFF' : COLORS.ink}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
          <Text style={[styles.buttonText, done && styles.buttonTextPrimary]}>Weer</Text>
        </ScalePressable>
      </View>
    </LetterCard>
  );
};

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  forms: {
    flexDirection: 'row',
    gap: 8,
  },
  formButton: {
    minWidth: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#D6E4F5',
  },
  formButtonActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  formText: {
    fontSize: 30,
    color: COLORS.ink,
    fontFamily: FONTS.bold,
  },
  formTextActive: {
    color: '#FFFFFF',
  },
  stars: {
    flexDirection: 'row',
    gap: 2,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 14,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#D6E4F5',
  },
  buttonPrimary: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  buttonText: {
    fontSize: 20,
    color: COLORS.ink,
    fontFamily: FONTS.bold,
  },
  buttonTextPrimary: {
    color: '#FFFFFF',
  },
});

export default TraceCard;
