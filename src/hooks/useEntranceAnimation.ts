import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { USE_NATIVE_DRIVER } from '../animation';

interface EntranceOptions {
  /** How far below its final position the view starts, in points. */
  offset?: number;
  /** Fade-in duration in ms. */
  duration?: number;
  delay?: number;
  friction?: number;
}

/**
 * Fades a view in while it springs up into place. Spread the returned
 * style onto an Animated.View.
 */
export function useEntranceAnimation({
  offset = 30,
  duration = 600,
  delay = 0,
  friction = 7,
}: EntranceOptions = {}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offset)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration, delay, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.spring(translateY, {
        toValue: 0,
        tension: 50,
        friction,
        delay,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
    // Runs once on mount; the options are fixed for a view's lifetime.
  }, []);

  return { opacity, transform: [{ translateY }] };
}
