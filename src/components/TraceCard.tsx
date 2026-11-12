import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  GestureResponderEvent,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { Point, sampleStroke, TRACE_LETTERS, TRACE_LINES } from '../data/tracing';

// ── Canvas geometry (font units) ────────────────────────────────────────────
// The canvas shows the three school writing lines with the letter centred.
const VIEW_LEFT = -175;
const VIEW_TOP = 1880; // font y at the top edge of the canvas
const VIEW_W = 1200;
const VIEW_H = 1680;
const FLIP = `translate(${-VIEW_LEFT} ${VIEW_TOP}) scale(1 -1)`;

// ── Tracing tolerances (font units) ─────────────────────────────────────────
const START_TOL = 210; // how close a touch must start to the green dot
const TRACE_TOL = 170; // how far the finger may drift from the centreline
const LOOK_AHEAD = 240; // how far along the path one move may advance
const END_SLACK = 45; // finishing this close to the end counts as done
const REPS = 3; // traces needed to fill all the stars

const COLORS = {
  card: '#EEF5FF',
  road: '#DCE7F5',
  ink: '#4A90E2',
  guide: '#FFFFFF',
  start: '#2ECC71',
  line: '#BCCBDD',
  base: '#8FA6C0',
  star: '#F5B700',
  starEmpty: '#D5DEE9',
  text: '#2C3E50',
};

type Mode = 'demo' | 'trace' | 'celebrate' | 'done';

interface TraceCardProps {
  letter: string;
  /** Called with true while a finger is on the canvas, so the parent can pause scrolling. */
  onTouchActive?: (active: boolean) => void;
}

const toScreen = (p: Point) => ({ x: p.x - VIEW_LEFT, y: VIEW_TOP - p.y });
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pathFrom = (pts: Point[], upto: number) =>
  pts
    .slice(0, upto + 1)
    .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join('');

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function hasTracing(letter: string) {
  return Boolean(TRACE_LETTERS[letter.toLowerCase()]);
}

const TraceCard: React.FC<TraceCardProps> = ({ letter, onTouchActive }) => {
  const data = TRACE_LETTERS[letter.toLowerCase()];

  // Sampled centreline points + cumulative length for each stroke.
  const strokes = useMemo(
    () =>
      data.strokes.map((s) => {
        const pts = sampleStroke(s);
        const cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
        return { pts, cum, length: cum[cum.length - 1] };
      }),
    [data],
  );

  // Logic lives in refs (the pan responder is created once); `render()` repaints.
  const progress = useRef<number[]>(strokes.map(() => 0)); // index reached per stroke
  const active = useRef(0); // stroke being traced
  const tracing = useRef(false); // finger is currently following the active stroke
  const finger = useRef<Point | null>(null);
  const scale = useRef(1); // px per font unit
  const modeRef = useRef<Mode>('trace');
  const demoHead = useRef<Point | null>(null);
  const demoFrame = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [, setFrame] = useState(0);
  const render = useCallback(() => setFrame((f) => f + 1), []);
  const [mode, setModeState] = useState<Mode>('trace');
  const [reps, setReps] = useState(0);
  const repsRef = useRef(0);
  const setMode = (m: Mode) => {
    modeRef.current = m;
    setModeState(m);
  };

  // Gentle pulse on the start dot, and a fade for the praise bubble.
  const pulse = useRef(new Animated.Value(0)).current;
  const praise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: false }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const clearProgress = () => {
    progress.current = strokes.map(() => 0);
    active.current = 0;
    tracing.current = false;
  };

  const stopDemo = () => {
    if (demoFrame.current != null) cancelAnimationFrame(demoFrame.current);
    demoFrame.current = null;
    demoHead.current = null;
  };

  // ── Watch: animate the correct formation once ─────────────────────────────
  const playDemo = useCallback(() => {
    stopDemo();
    if (timer.current) clearTimeout(timer.current);
    clearProgress();
    setMode('demo');
    const SPEED = 1.15; // font units per ms
    const PAUSE = 380; // pen lift between strokes
    const t0 = Date.now();
    const step = () => {
      let t = Date.now() - t0 - 250;
      for (let s = 0; s < strokes.length; s++) {
        const dur = strokes[s].length / SPEED;
        if (t < dur) {
          const d = Math.max(0, t) * SPEED;
          const { pts, cum } = strokes[s];
          let i = 0;
          while (i < cum.length - 1 && cum[i + 1] <= d) i++;
          active.current = s;
          progress.current[s] = i;
          demoHead.current = t >= 0 ? pts[i] : null;
          render();
          demoFrame.current = requestAnimationFrame(step);
          return;
        }
        progress.current[s] = strokes[s].pts.length - 1;
        t -= dur + PAUSE;
        if (t < 0) {
          demoHead.current = null;
          active.current = Math.min(s + 1, strokes.length - 1);
          render();
          demoFrame.current = requestAnimationFrame(step);
          return;
        }
      }
      // Finished: hold the full letter briefly, then hand over to the learner.
      demoFrame.current = null;
      demoHead.current = null;
      render();
      timer.current = setTimeout(() => {
        clearProgress();
        setMode('trace');
        render();
      }, 700);
    };
    demoFrame.current = requestAnimationFrame(step);
  }, [strokes, render]);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => !cancelled && !reduce && playDemo())
      .catch(() => !cancelled && playDemo());
    return () => {
      cancelled = true;
      stopDemo();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [playDemo]);

  // ── Trace: follow the finger along the active stroke ──────────────────────
  const letterDone = () => {
    tracing.current = false;
    setMode('celebrate');
    Animated.sequence([
      Animated.timing(praise, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.delay(800),
      Animated.timing(praise, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
    const next = Math.min(REPS, repsRef.current + 1);
    repsRef.current = next;
    setReps(next);
    timer.current = setTimeout(() => {
      if (next < REPS) {
        clearProgress();
        setMode('trace');
      } else {
        setMode('done');
      }
      render();
    }, 1250);
  };

  const advance = (p: Point) => {
    const s = active.current;
    const { pts, cum } = strokes[s];

    if (!tracing.current) {
      // Pen down (or sliding on from the previous stroke) must be at the start dot.
      if (dist(p, pts[0]) > START_TOL) return;
      tracing.current = true;
    }

    const cur = progress.current[s];
    let best = cur;
    let bestD = Infinity;
    for (let j = cur; j < pts.length && cum[j] - cum[cur] <= LOOK_AHEAD; j++) {
      const d = dist(p, pts[j]);
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    if (bestD > TRACE_TOL || best <= cur) return;
    progress.current[s] = best;

    if (cum[cum.length - 1] - cum[best] <= END_SLACK) {
      progress.current[s] = pts.length - 1;
      tracing.current = false;
      if (s + 1 < strokes.length) {
        active.current = s + 1;
        advance(p); // allow writing on without lifting, if the finger is already at the next start
      } else {
        letterDone();
      }
    }
  };

  const toFont = (e: GestureResponderEvent): Point => ({
    x: e.nativeEvent.locationX / scale.current + VIEW_LEFT,
    y: VIEW_TOP - e.nativeEvent.locationY / scale.current,
  });

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => {
        onTouchActiveRef.current?.(true);
        const m = modeRef.current;
        if (m === 'celebrate' || m === 'done') return;
        if (m === 'demo') {
          // Touching during the demo means "let me try".
          stopDemo();
          if (timer.current) clearTimeout(timer.current);
          clearProgress();
          setMode('trace');
        }
        const p = toFont(e);
        finger.current = p;
        advance(p);
        render();
      },
      onPanResponderMove: (e) => {
        if (modeRef.current !== 'trace') return;
        const p = toFont(e);
        finger.current = p;
        advance(p);
        render();
      },
      onPanResponderRelease: () => endTouch(),
      onPanResponderTerminate: () => endTouch(),
    }),
  ).current;

  const onTouchActiveRef = useRef(onTouchActive);
  onTouchActiveRef.current = onTouchActive;

  function endTouch() {
    onTouchActiveRef.current?.(false);
    finger.current = null;
    // A stroke must be written in one go: lifting part-way starts that stroke again.
    if (modeRef.current === 'trace' && tracing.current) {
      progress.current[active.current] = 0;
    }
    tracing.current = false;
    render();
  }

  const startOver = () => {
    stopDemo();
    if (timer.current) clearTimeout(timer.current);
    clearProgress();
    repsRef.current = 0;
    setReps(0);
    setMode('trace');
    render();
  };

  const onLayout = (e: LayoutChangeEvent) => {
    scale.current = e.nativeEvent.layout.width / VIEW_W;
  };

  // ── Drawing ───────────────────────────────────────────────────────────────
  const clipId = `trace-clip-${data.char}`;
  const inkWidth = data.width + 60; // a little wider than the glyph; clipped to its outline
  const s = active.current;
  const showGuides = mode === 'trace';
  const activePts = strokes[s].pts;
  const startPt = toScreen(activePts[0]);

  // Direction chevron a short way along the active stroke.
  const arrow = (() => {
    const { pts, cum } = strokes[s];
    let i = 0;
    while (i < cum.length - 2 && cum[i] < 190) i++;
    const a = pts[i];
    const b = pts[i + 1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const L = 46;
    const wing = (o: number) => `${a.x + L * Math.cos(ang + o)} ${a.y + L * Math.sin(ang + o)}`;
    const tip = `${a.x + 18 * Math.cos(ang)} ${a.y + 18 * Math.sin(ang)}`;
    return `M${wing(Math.PI * 0.78)}L${tip}L${wing(-Math.PI * 0.78)}`;
  })();

  const pulseR = pulse.interpolate({ inputRange: [0, 1], outputRange: [66, 120] });
  const pulseO = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  const head = demoHead.current ? toScreen(demoHead.current) : null;
  const touch = finger.current ? toScreen(finger.current) : null;
  const lineY = (v: number) => VIEW_TOP - v;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.letter}>{data.char}</Text>
        <Text style={styles.title}>Skryf</Text>
        <View style={styles.stars} accessibilityLabel={`${reps} van ${REPS} sterre`}>
          {Array.from({ length: REPS }, (_, i) => (
            <Svg key={i} width={26} height={26} viewBox="0 0 24 24">
              <Path
                d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"
                fill={i < reps ? COLORS.star : COLORS.starEmpty}
              />
            </Svg>
          ))}
        </View>
      </View>

      <View
        style={styles.canvas}
        onLayout={onLayout}
        accessible
        accessibilityLabel={`Spoor die letter ${data.char} met jou vinger`}
        {...responder.panHandlers}
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} pointerEvents="none">
          <Defs>
            <ClipPath id={clipId}>
              <Path d={data.glyphPath} />
            </ClipPath>
          </Defs>

          {/* Writing lines: top, dashed middle, baseline */}
          <Line x1={0} x2={VIEW_W} y1={lineY(TRACE_LINES.top)} y2={lineY(TRACE_LINES.top)} stroke={COLORS.line} strokeWidth={8} />
          <Line
            x1={0}
            x2={VIEW_W}
            y1={lineY(TRACE_LINES.middle)}
            y2={lineY(TRACE_LINES.middle)}
            stroke={COLORS.line}
            strokeWidth={8}
            strokeDasharray="36 28"
          />
          <Line x1={0} x2={VIEW_W} y1={lineY(TRACE_LINES.base)} y2={lineY(TRACE_LINES.base)} stroke={COLORS.base} strokeWidth={12} />

          <G transform={FLIP}>
            {/* The letter as a soft "road" to write inside */}
            <Path d={data.glyphPath} fill={COLORS.road} />

            {/* Ink: what has been written so far, clipped to the exact glyph */}
            <G clipPath={`url(#${clipId})`}>
              {strokes.map((st, i) =>
                progress.current[i] > 0 ? (
                  <Path
                    key={i}
                    d={pathFrom(st.pts, progress.current[i])}
                    stroke={COLORS.ink}
                    strokeWidth={inkWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ) : null,
              )}
            </G>

            {/* Dotted centreline + direction arrow for the stroke to write next */}
            {showGuides && (
              <>
                <Path
                  d={pathFrom(activePts, activePts.length - 1)}
                  stroke={COLORS.guide}
                  strokeWidth={20}
                  strokeLinecap="round"
                  strokeDasharray="0 44"
                  fill="none"
                />
                <Path d={arrow} stroke={COLORS.start} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </>
            )}
          </G>

          {/* Numbered start dot */}
          {showGuides && progress.current[s] === 0 && (
            <>
              <AnimatedCircle cx={startPt.x} cy={startPt.y} r={pulseR} fill={COLORS.start} opacity={pulseO} />
              <Circle cx={startPt.x} cy={startPt.y} r={64} fill={COLORS.start} />
              <SvgText
                x={startPt.x}
                y={startPt.y + 34}
                fontSize={64}
                fontFamily="EduAidBold"
                fill="#FFFFFF"
                textAnchor="middle"
              >
                {s + 1}
              </SvgText>
            </>
          )}

          {/* Demo pen tip */}
          {head && <Circle cx={head.x} cy={head.y} r={48} fill="#FFFFFF" stroke={COLORS.ink} strokeWidth={14} />}

          {/* Finger position while tracing */}
          {touch && mode === 'trace' && <Circle cx={touch.x} cy={touch.y} r={40} fill={COLORS.ink} opacity={0.25} />}
        </Svg>

        <Animated.View
          pointerEvents="none"
          style={[styles.praise, { opacity: praise, transform: [{ scale: praise.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}
        >
          <Text style={styles.praiseText}>Mooi so!</Text>
        </Animated.View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.button} onPress={playDemo} accessibilityRole="button" accessibilityLabel="Kyk hoe">
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path d="M7 4.5v15l12-7.5z" fill={COLORS.ink} />
          </Svg>
          <Text style={styles.buttonText}>Kyk</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, mode === 'done' && styles.buttonPrimary]}
          onPress={startOver}
          accessibilityRole="button"
          accessibilityLabel="Begin weer"
        >
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path
              d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"
              stroke={mode === 'done' ? '#FFFFFF' : COLORS.ink}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
          <Text style={[styles.buttonText, mode === 'done' && styles.buttonTextPrimary]}>Weer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  letter: {
    fontSize: 44,
    color: COLORS.ink,
    fontFamily: 'EduAidBold',
  },
  title: {
    flex: 1,
    fontSize: 26,
    color: COLORS.text,
    fontFamily: 'EduAidBold',
  },
  stars: {
    flexDirection: 'row',
    gap: 2,
  },
  canvas: {
    width: '100%',
    aspectRatio: VIEW_W / VIEW_H,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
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
    fontFamily: 'EduAidBold',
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
    paddingHorizontal: 20,
    paddingVertical: 10,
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
    fontFamily: 'EduAidBold',
  },
  buttonTextPrimary: {
    color: '#FFFFFF',
  },
});

export default TraceCard;
