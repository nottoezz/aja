import React, { useRef } from 'react';
import { Animated, TouchableOpacity, type TouchableOpacityProps } from 'react-native';
import { USE_NATIVE_DRIVER } from '../animation';

interface ScalePressableProps extends TouchableOpacityProps {
  /** Scale while pressed; springs back to 1 on release. */
  pressedScale?: number;
}

/** A TouchableOpacity that shrinks slightly while pressed. */
const ScalePressable: React.FC<ScalePressableProps> = ({
  pressedScale = 0.95,
  onPressIn,
  onPressOut,
  ...touchableProps
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const springTo = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: USE_NATIVE_DRIVER }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        {...touchableProps}
        onPressIn={(e) => {
          springTo(pressedScale);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          springTo(1);
          onPressOut?.(e);
        }}
      />
    </Animated.View>
  );
};

export default ScalePressable;
