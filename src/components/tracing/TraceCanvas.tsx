import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { LINES, type Point, type SampledStroke, type TraceLetter } from '../../data/tracing';
import { FONTS } from '../../theme';
import { haptic } from './haptics';
import { USE_NATIVE_DRIVER } from '../../animation';

// ── Tolerances (font units; the letter's x-height is about 750) ─────────────
const START_TOL = 230; // how close a touch must land to the dot to begin
const TRACE_TOL = 190; // how far the finger may wander from the line
const LOOK_AHEAD = 260; // how far along the line one move may jump
const END_SLACK = 50; // this close to the end counts as finished
// Ink is clipped to the letter. It's wider than the letter's line (measured
// per letter), so curves that aren't perfectly even are covered right to
// their edges as they're written, rather than left with pale slivers until
// the letter is finished. Its tip is flat, so it stops at the finger instead
// of bulging ahead into the next part of the letter.
const INK_SCALE = 1.6;
// Guide dots closer than this to one already shown are left out, so a line
// that's gone over twice (up and back down a stem) shows one row of dots.
const DOT_SPACING = 30;
const DOT_R = 82; // the green dot where the finger goes
const PULSE_R = 150; // outer radius of the pulse around it

// ── Demo timing ─────────────────────────────────────────────────────────────
const DEMO_SPEED = 1.15; // font units per ms
const DEMO_PEN_LIFT = 380; // ms between strokes

export const COLORS = {
  card: '#EEF5FF',
  road: '#DCE7F5',
  ink: '#4A90E2',
  guide: '#FFFFFF',
  start: '#2ECC71',
  line: '#BCCBDD',
  base: '#8FA6C0',
  text: '#2C3E50',
};

export type Mode = 'demo' | 'trace' | 'celebrate';

interface TraceCanvasProps {
  letter: TraceLetter;
  /** Visible area, shared by every form on the card so switching doesn't jump. */
  view: { width: number; height: number };
  /** Bump to play the "watch how" demo. */
  demoRequest: number;
  /** Disables tracing (for example once all the stars are earned). */
  locked?: boolean;
  onTouchActive?: (active: boolean) => void;
  onLetterDone: () => void;
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const polyline = (pts: Point[], upto: number) =>
  pts
    .slice(0, upto + 1)
    .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join('');

/**
 * Guide dots for the part of a stroke still to write, skipping any that would
 * land on one already placed, so a retraced line or a closed loop shows one
 * clean row instead of two overlapping ones.
 */
function guideDots({ points, dots }: SampledStroke, from: number): Point[] {
  const shown: Point[] = [];
  for (const i of dots) {
    if (i <= from) continue;
    const p = points[i];
    if (shown.every((q) => dist(p, q) >= DOT_SPACING)) shown.push(p);
  }
  return shown;
}

/** A small chevron pointing along the stroke, a little way after its start. */
function directionArrow({ points, along }: SampledStroke, from: number): string {
  let i = from;
  while (i < along.length - 2 && along[i] - along[from] < 200) i++;
  const a = points[i];
  const b = points[i + 1];
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const wing = (o: number) => `${a.x + 48 * Math.cos(angle + o)} ${a.y + 48 * Math.sin(angle + o)}`;
  return `M${wing(Math.PI * 0.78)}L${a.x + 18 * Math.cos(angle)} ${a.y + 18 * Math.sin(angle)}L${wing(-Math.PI * 0.78)}`;
}

/**
 * One letter on school writing lines that a child traces with a finger.
 *
 * Kind to small fingers: lifting or wandering off the line keeps what was
 * written, and putting the finger back where the ink stopped carries on.
 * Strokes must still be written in order and in the right direction.
 */
const TraceCanvas: React.FC<TraceCanvasProps> = ({
  letter,
  view,
  demoRequest,
  locked = false,
  onTouchActive,
  onLetterDone,
}) => {
  const { strokes } = letter;
  const left = (letter.left + letter.right - view.width) / 2;

  // Tracing state lives in refs so the pan responder (made once) sees it;
  // `repaint` redraws after each change.
  const progress = useRef<number[]>(strokes.map(() => 0)); // sample reached, per stroke
  const active = useRef(0); // stroke being written
  const tracing = useRef(false); // finger is on the line, following it
  const finger = useRef<Point | null>(null);
  const demoPen = useRef<Point | null>(null);
  const scale = useRef(1); // screen px per font unit
  const [canvasWidth, setCanvasWidth] = useState(0);
  const modeRef = useRef<Mode>('trace');
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const callbacks = useRef({ onTouchActive, onLetterDone });
  callbacks.current = { onTouchActive, onLetterDone };

  const [mode, setModeState] = useState<Mode>('trace');
  const [, setFrame] = useState(0);
  const repaint = () => setFrame((f) => f + 1);
  const setMode = (m: Mode) => {
    modeRef.current = m;
    setModeState(m);
  };

  const pulse = useRef(new Animated.Value(0)).current;
  const praise = useRef(new Animated.Value(0)).current;
  const frame = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTimers = () => {
    if (frame.current != null) cancelAnimationFrame(frame.current);
    if (timer.current) clearTimeout(timer.current);
    frame.current = null;
    timer.current = null;
    demoPen.current = null;
  };

  const reset = () => {
    progress.current = strokes.map(() => 0);
    active.current = 0;
    tracing.current = false;
  };

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      stopTimers();
    };
  }, []);

  // ── Demo: draw the letter the right way, then hand over ──────────────────
  const playDemo = () => {
    stopTimers();
    reset();
    setMode('demo');
    const t0 = Date.now();
    const step = () => {
      let t = Date.now() - t0 - 250;
      for (let s = 0; s < strokes.length; s++) {
        const { points, along, length } = strokes[s];
        const duration = length / DEMO_SPEED;
        if (t < duration) {
          const d = Math.max(0, t) * DEMO_SPEED;
          let i = 0;
          while (i < along.length - 1 && along[i + 1] <= d) i++;
          active.current = s;
          progress.current[s] = i;
          demoPen.current = t >= 0 ? points[i] : null;
          repaint();
          frame.current = requestAnimationFrame(step);
          return;
        }
        progress.current[s] = points.length - 1;
        t -= duration + DEMO_PEN_LIFT;
        if (t < 0) {
          demoPen.current = null;
          active.current = Math.min(s + 1, strokes.length - 1);
          repaint();
          frame.current = requestAnimationFrame(step);
          return;
        }
      }
      frame.current = null;
      demoPen.current = null;
      repaint();
      timer.current = setTimeout(() => {
        reset();
        setMode('trace');
        repaint();
      }, 700);
    };
    frame.current = requestAnimationFrame(step);
  };

  // Show the demo once on arrival (unless Reduce Motion is on), then on request.
  const firstDemo = useRef(true);
  useEffect(() => {
    if (!firstDemo.current) {
      playDemo();
      return;
    }
    firstDemo.current = false;
    if (lockedRef.current) return;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => !cancelled && !reduce && playDemo())
      .catch(() => !cancelled && playDemo());
    return () => {
      cancelled = true;
    };
  }, [demoRequest]);

  // ── Tracing ──────────────────────────────────────────────────────────────
  const finishLetter = () => {
    tracing.current = false;
    setMode('celebrate');
    haptic('success');
    Animated.sequence([
      Animated.timing(praise, { toValue: 1, duration: 220, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.delay(800),
      Animated.timing(praise, { toValue: 0, duration: 220, useNativeDriver: USE_NATIVE_DRIVER }),
    ]).start();
    callbacks.current.onLetterDone();
    timer.current = setTimeout(() => {
      reset();
      setMode('trace');
      repaint();
    }, 1250);
  };

  /** Moves the ink forward if the finger is following the active stroke. */
  const follow = (p: Point) => {
    const s = active.current;
    const { points, along, length } = strokes[s];
    const cur = progress.current[s];

    // Not on the line yet: begin (or carry on) only from where the ink stopped.
    if (!tracing.current) {
      if (dist(p, points[cur]) > START_TOL) return;
      tracing.current = true;
    }

    let best = cur;
    let bestD = Infinity;
    for (let j = cur; j < points.length && along[j] - along[cur] <= LOOK_AHEAD; j++) {
      const d = dist(p, points[j]);
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    if (bestD > TRACE_TOL) {
      // Wandered off: keep the ink, wait for the finger to come back.
      tracing.current = false;
      return;
    }
    if (best > cur) progress.current[s] = best;

    // Done once near the end. A dot (the top of i or j) is shorter than the
    // slack, so touching it is enough.
    if (length - along[progress.current[s]] <= END_SLACK) {
      progress.current[s] = points.length - 1;
      tracing.current = false;
      if (s + 1 < strokes.length) {
        haptic('light');
        active.current = s + 1;
        follow(p); // carry straight on if the finger is already at the next start
      } else {
        finishLetter();
      }
    }
  };

  const toFont = (e: GestureResponderEvent): Point => ({
    x: e.nativeEvent.locationX / scale.current + left,
    y: e.nativeEvent.locationY / scale.current,
  });

  const touch = (e: GestureResponderEvent) => {
    if (modeRef.current !== 'trace' || lockedRef.current) return;
    const p = toFont(e);
    finger.current = p;
    follow(p);
    repaint();
  };

  const endTouch = () => {
    callbacks.current.onTouchActive?.(false);
    finger.current = null;
    tracing.current = false;
    repaint();
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (e) => {
          callbacks.current.onTouchActive?.(true);
          if (modeRef.current === 'demo') {
            // Touching during the demo means "let me try".
            stopTimers();
            reset();
            setMode('trace');
          }
          touch(e);
        },
        onPanResponderMove: touch,
        onPanResponderRelease: endTouch,
        onPanResponderTerminate: endTouch,
      }),
    // `left` changes only with the letter, and the canvas is keyed by letter.
    [],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    scale.current = e.nativeEvent.layout.width / view.width;
    setCanvasWidth(e.nativeEvent.layout.width);
  };

  // ── Drawing ──────────────────────────────────────────────────────────────
  const s = active.current;
  const current = strokes[s];
  const head = current.points[progress.current[s]];
  const showGuides = mode === 'trace' && !locked;
  const inkWidth = letter.brush * INK_SCALE;
  const complete = locked || strokes.every((st, i) => progress.current[i] === st.points.length - 1);
  const clipId = `trace-clip-${letter.char}`;
  const px = canvasWidth / view.width;
  const right = left + view.width;
  const writingLine = (y: number, props: object) => (
    <Line x1={left} x2={right} y1={y} y2={y} stroke={COLORS.line} strokeWidth={8} {...props} />
  );

  return (
    <View
      style={[styles.canvas, { aspectRatio: view.width / view.height }]}
      onLayout={onLayout}
      accessible
      accessibilityLabel={`Skryf die letter ${letter.char} met jou vinger`}
      {...responder.panHandlers}
    >
      <Svg width="100%" height="100%" viewBox={`${left} 0 ${view.width} ${view.height}`} pointerEvents="none">
        <Defs>
          <ClipPath id={clipId}>
            <Path d={letter.outline} />
          </ClipPath>
        </Defs>

        {writingLine(LINES.top, {})}
        {writingLine(LINES.middle, { strokeDasharray: '36 28' })}
        {writingLine(LINES.base, { stroke: COLORS.base, strokeWidth: 12 })}
        {view.height > LINES.descender && writingLine(LINES.descender, { strokeDasharray: '8 24' })}

        {/* The letter as a soft road to write along */}
        <Path d={letter.outline} fill={COLORS.road} />

        {/* Ink written so far, clipped to the exact letter. A finished letter is
            filled whole, so no corner the strokes don't reach stays pale. */}
        {complete ? (
          <Path d={letter.outline} fill={COLORS.ink} />
        ) : (
          <G clipPath={`url(#${clipId})`}>
            {strokes.map((stroke, i) => {
              // Ink the start as soon as the finger (or demo pen) goes down on it:
              // a dot the size of the line, so it doesn't reach the next part.
              const started =
                progress.current[i] > 0 || (i === s && (tracing.current || demoPen.current !== null));
              if (!started) return null;
              const start = stroke.points[0];
              return (
                <G key={i}>
                  <Circle cx={start.x} cy={start.y} r={letter.brush / 2 + 6} fill={COLORS.ink} />
                  {progress.current[i] > 0 && (
                    <Path
                      d={polyline(stroke.points, progress.current[i])}
                      stroke={COLORS.ink}
                      strokeWidth={inkWidth}
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  )}
                </G>
              );
            })}
          </G>
        )}

        {showGuides && (
          <>
            {/* One row of dots along what's left of the stroke, and an arrow */}
            {guideDots(current, progress.current[s]).map((p, i) => (
              <Circle key={i} cx={p.x} cy={p.y} r={10} fill={COLORS.guide} />
            ))}
            <Path
              d={directionArrow(current, progress.current[s])}
              stroke={COLORS.start}
              strokeWidth={22}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            {/* Dot where the finger should go: the start, or where the ink stopped */}
            <Circle cx={head.x} cy={head.y} r={DOT_R} fill={COLORS.start} />
            {progress.current[s] === 0 && (
              <SvgText
                x={head.x}
                y={head.y + 34}
                fontSize={96}
                fontFamily={FONTS.bold}
                fill="#FFFFFF"
                textAnchor="middle"
              >
                {s + 1}
              </SvgText>
            )}
          </>
        )}

        {demoPen.current && (
          <Circle
            cx={demoPen.current.x}
            cy={demoPen.current.y}
            r={48}
            fill="#FFFFFF"
            stroke={COLORS.ink}
            strokeWidth={14}
          />
        )}

        {finger.current && mode === 'trace' && (
          <Circle cx={finger.current.x} cy={finger.current.y} r={44} fill={COLORS.ink} opacity={0.25} />
        )}
      </Svg>

      {/* Pulse around that dot; a View so it can animate on the native thread */}
      {showGuides && !finger.current && px > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulse,
            {
              left: (head.x - left - PULSE_R) * px,
              top: (head.y - PULSE_R) * px,
              width: PULSE_R * 2 * px,
              height: PULSE_R * 2 * px,
              borderRadius: PULSE_R * px,
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }],
            },
          ]}
        />
      )}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.praise,
          {
            opacity: praise,
            transform: [{ scale: praise.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
          },
        ]}
      >
        <Text style={styles.praiseText}>Mooi so!</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  canvas: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
  },
  pulse: {
    position: 'absolute',
    backgroundColor: COLORS.start,
  },
  praise: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    backgroundColor: COLORS.start,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 999,
  },
  praiseText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontFamily: FONTS.bold,
  },
});

export default TraceCanvas;
