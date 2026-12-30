import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Picture labels for buttons, for children who can't read the words yet.
interface IconProps {
  size?: number;
  color?: string;
}

export const PlayIcon: React.FC<IconProps> = ({ size = 22, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 4.5v15l12-7.5z" fill={color} />
  </Svg>
);

export const StopIcon: React.FC<IconProps> = ({ size = 22, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={5} y={5} width={14} height={14} rx={2.5} fill={color} />
  </Svg>
);

/** A child jumping with arms in the air. */
export const ActionIcon: React.FC<IconProps> = ({ size = 22, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={4.6} r={3} fill={color} />
    <Path
      d="M4 5.5L12 11L20 5.5M12 11V15.5M6 21.5L12 15.5L18 21.5"
      stroke={color}
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);
