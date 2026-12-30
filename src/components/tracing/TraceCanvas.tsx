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
  useWindowDimensions,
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
// Guide dots closer than this to one already shown are left out, so a line
// that's gone over twice (up and back down a stem) shows one row of dots.
const DOT_SPACING = 30;
const DOT_R = 82; // the green dot where the finger goes
const ARROW_ROOM = 130; // no arrow with less of the stroke than this to go (or on i's dot)
const PULSE_R = 150; // outer radius of the pulse around it

const MAX_SCREEN = 0.55; // tallest the canvas gets, as a share of the screen

// ── Ink ─────────────────────────────────────────────────────────────────────
const CATCH_UP = 70; // ms for the ink to cover most of the way to the finger
const MIN_FLOW = 0.05; // slowest the ink flows, in stroke points per ms

// ── Demo timing ─────────────────────────────────────────────────────────────
const DEMO_SETTLE = 600; // ms on screen before the first demo starts by itself
const DEMO_SPEED = 0.95; // font units per ms, on average
const DEMO_TURN = 160; // extra ms for each straight run or curve, to slow into turns
const DEMO_START = 450; // ms the pen waits at the start of each stroke
const DEMO_END = 800; // ms the finished letter stays

export const COLORS = {
  card: '#EEF5FF',
  road: '#DCE7F5',
  dots: '#8FB4E3',
  ink: '#4A90E2',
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
  /** True while the canvas is on screen; the first demo waits for it. */
  visible: boolean;
  /** Play the demo by itself the first time the canvas is seen. */
  autoDemo: boolean;
  onAutoDemoDone: () => void;
  /** Bump to play the "watch how" demo. */
  demoRequest: number;
  /** Bump to wipe the canvas and start again. */
  clearRequest: number;
  /** Disables tracing (for example once all the stars are earned). */
  locked?: boolean;
  onTouchActive?: (active: boolean) => void;
  onLetterDone: () => void;
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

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

/** A small chevron pointing along the stroke, a little way ahead; none once it's nearly done. */
function directionArrow({ points, along, length }: SampledStroke, from: number): string | null {
  if (length - along[from] < ARROW_ROOM) return null;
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
  visible,
  autoDemo,
  onAutoDemoDone,
  demoRequest,
  clearRequest,
  locked = false,
  onTouchActive,
  onLetterDone,
}) => {
  const { strokes } = letter;
  const left = (letter.left + letter.right - view.width) / 2;

  // Tracing state lives in refs so the pan responder (made once) sees it;
  // `repaint` redraws after each change.
  const progress = useRef<number[]>(strokes.map(() => 0)); // sample reached, per stroke
  const shown = useRef<number[]>(strokes.map(() => 0)); // ink drawn so far; flows after `progress`
  const touched = useRef<boolean[]>(strokes.map(() => false)); // strokes that have been started
  const active = useRef(0); // stroke being written
  const tracing = useRef(false); // finger is on the line, following it
  const touchId = useRef<string | number | null>(null); // the finger that's writing
  const scale = useRef(1); // screen px per font unit
  const [canvasWidth, setCanvasWidth] = useState(0);
  const modeRef = useRef<Mode>('trace');
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const callbacks = useRef({ onTouchActive, onLetterDone, onAutoDemoDone });
  callbacks.current = { onTouchActive, onLetterDone, onAutoDemoDone };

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
  };

  const reset = () => {
    progress.current = strokes.map(() => 0);
    shown.current = strokes.map(() => 0);
    touched.current = strokes.map(() => false);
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

  const startTracing = () => {
    stopTimers();
    reset();
    setMode('trace');
    repaint();
  };

  // ── Demo: draw the letter the right way, then hand over ──────────────────
  const playDemo = () => {
    stopTimers();
    reset();
    setMode('demo');
    // Each stretch between turns speeds up and slows down, like a hand does.
    const steps = strokes.flatMap(({ along }, s) =>
      letter.ink[s].corners.slice(1).map((to, i) => {
        const from = letter.ink[s].corners[i];
        const duration = DEMO_TURN + (along[to] - along[from]) / DEMO_SPEED;
        return { s, from, to, duration, wait: i === 0 ? DEMO_START : 0 };
      }),
    );
    const t0 = Date.now();
    const step = () => {
      let t = Date.now() - t0;
      for (const { s, from, to, duration, wait } of steps) {
        active.current = s;
        if (t < wait + duration) {
          const part = Math.max(0, t - wait) / duration;
          const eased = (1 - Math.cos(Math.PI * part)) / 2;
          // Points are evenly spaced, so this moves evenly along the stroke.
          shown.current[s] = Math.max(shown.current[s], from + (to - from) * eased);
          touched.current[s] = t >= wait;
          repaint();
          frame.current = requestAnimationFrame(step);
          return;
        }
        shown.current[s] = to;
        t -= wait + duration;
      }
      frame.current = null;
      repaint();
      timer.current = setTimeout(() => {
        callbacks.current.onAutoDemoDone();
        startTracing();
      }, DEMO_END);
    };
    frame.current = requestAnimationFrame(step);
  };

  // The first demo waits until the child can see it, and stops if they scroll
  // away. With Reduce Motion on it only plays when asked for.
  useEffect(() => {
    if (!visible) {
      if (modeRef.current === 'demo') startTracing();
      return;
    }
    if (!autoDemo || lockedRef.current) return;
    let cancelled = false;
    const start = () => {
      const untouched = modeRef.current === 'trace' && !touched.current.some(Boolean);
      if (!cancelled && untouched) playDemo();
    };
    const settle = setTimeout(() => {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((reduce) => !reduce && start())
        .catch(start);
    }, DEMO_SETTLE);
    return () => {
      cancelled = true;
      clearTimeout(settle);
    };
  }, [visible, autoDemo]);

  const lastDemo = useRef(demoRequest);
  useEffect(() => {
    if (demoRequest !== lastDemo.current) playDemo();
    lastDemo.current = demoRequest;
  }, [demoRequest]);

  const lastClear = useRef(clearRequest);
  useEffect(() => {
    if (clearRequest !== lastClear.current) startTracing();
    lastClear.current = clearRequest;
  }, [clearRequest]);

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
    timer.current = setTimeout(startTracing, 1250);
  };

  /** Lets the ink flow smoothly up to where the finger has got to. */
  const flow = () => {
    if (frame.current != null) return;
    let last = Date.now();
    const step = () => {
      const now = Date.now();
      const dt = Math.min(50, now - last);
      last = now;
      let behind = false;
      for (let i = 0; i < strokes.length; i++) {
        const gap = progress.current[i] - shown.current[i];
        if (gap <= 0) continue;
        const move = Math.max(gap * (1 - Math.exp(-dt / CATCH_UP)), dt * MIN_FLOW);
        shown.current[i] += Math.min(gap, move);
        if (gap > move) behind = true;
      }
      frame.current = behind ? requestAnimationFrame(step) : null;
      if (!behind && written()) finishLetter();
      repaint();
    };
    frame.current = requestAnimationFrame(step);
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
      touched.current[s] = true;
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
      }
      // After the last stroke, the letter is finished once the ink catches up.
    }
  };

  /** Where the writing finger is, ignoring any other finger or a resting palm. */
  const writingFinger = (e: GestureResponderEvent): Point | null => {
    const { touches } = e.nativeEvent;
    const touch = touches?.length
      ? touches.find((t) => String(t.identifier) === String(touchId.current))
      : e.nativeEvent;
    if (!touch) return null;
    return { x: touch.locationX / scale.current + left, y: touch.locationY / scale.current };
  };

  const written = () => progress.current.every((p, i) => p === strokes[i].points.length - 1);

  const touch = (e: GestureResponderEvent) => {
    if (modeRef.current !== 'trace' || lockedRef.current || written()) return;
    const p = writingFinger(e);
    if (!p) {
      tracing.current = false;
      return;
    }
    follow(p);
    flow();
  };

  const endTouch = () => {
    callbacks.current.onTouchActive?.(false);
    touchId.current = null;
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
          touchId.current = e.nativeEvent.identifier;
          // Touching during the demo means "let me try".
          if (modeRef.current === 'demo') {
            callbacks.current.onAutoDemoDone();
            startTracing();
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
  const at = Math.floor(shown.current[s]); // last whole point the ink has reached
  const between = (a: Point, b: Point | undefined, t: number): Point =>
    b ? { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t } : a;
  const head = between(current.points[at], current.points[at + 1], shown.current[s] - at);
  const complete =
    mode === 'celebrate' ||
    (locked && mode !== 'demo') ||
    strokes.every((st, i) => shown.current[i] === st.points.length - 1);
  const showGuides = !complete;
  const arrow = showGuides ? directionArrow(current, at) : null;
  const clipId = `trace-clip-${letter.char}`;
  // On a tablet or a wide window, keep the whole letter on screen at once.
  const maxWidth = (useWindowDimensions().height * MAX_SCREEN * view.width) / view.height;
  const px = canvasWidth / view.width;
  const right = left + view.width;
  const writingLine = (y: number, props: object) => (
    <Line x1={left} x2={right} y1={y} y2={y} stroke={COLORS.line} strokeWidth={8} {...props} />
  );

  return (
    <View
      style={[styles.canvas, { aspectRatio: view.width / view.height, maxWidth }]}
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

        {/* Ink written so far, shaped to the letter (see data/tracing/ink.ts).
            A finished letter is filled whole, so no corner stays pale. */}
        {complete ? (
          <Path d={letter.outline} fill={COLORS.ink} />
        ) : (
          <G clipPath={`url(#${clipId})`}>
            {strokes.map((_, i) => {
              // The start fills as soon as the finger (or the demo) goes down on it.
              if (!touched.current[i]) return null;
              const { pieces, tips } = letter.ink[i];
              const k = Math.floor(shown.current[i]);
              const t = shown.current[i] - k;
              const tip = between(tips[k], tips[k + 1], t);
              const r = tips[k + 1] ? tips[k].r + (tips[k + 1].r - tips[k].r) * t : tips[k].r;
              return (
                <G key={i} fill={COLORS.ink}>
                  <Path d={pieces.slice(0, k + 1).join('')} />
                  <Circle cx={tip.x} cy={tip.y} r={r} />
                </G>
              );
            })}
          </G>
        )}

        {showGuides && (
          <>
            {/* One row of dots along what's left of the stroke, and an arrow */}
            {guideDots(current, at).map((p, i) => (
              <Circle key={i} cx={p.x} cy={p.y} r={11} fill={COLORS.dots} />
            ))}
            {arrow && (
              <Path
                d={arrow}
                stroke={COLORS.start}
                strokeWidth={22}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}

            {/* Dot where the finger should go: the start, or where the ink has got to */}
            <Circle cx={head.x} cy={head.y} r={DOT_R} fill={COLORS.start} />
            {!touched.current[s] && (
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
      </Svg>

      {/* Pulse around that dot until the finger is on it, also after a miss; a View so it can animate on the native thread */}
      {showGuides && mode === 'trace' && !tracing.current && px > 0 && (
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
    alignSelf: 'center',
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
