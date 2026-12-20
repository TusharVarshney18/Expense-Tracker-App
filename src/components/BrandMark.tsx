import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/theme';

interface BrandMarkProps {
  size?: number;
  variant?: 'solid' | 'outline';
}

/** Split Coin mark: a shared coin peeking out behind the rupee coin. */
export function BrandMark({ size = 48, variant = 'solid' }: BrandMarkProps) {
  const { colors } = useTheme();
  const solid = variant === 'solid';
  const glyph = solid ? colors.onPrimary : colors.primary;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle
        cx={40}
        cy={23}
        r={10.5}
        fill={solid ? colors.primary : 'transparent'}
        fillOpacity={solid ? 0.4 : 1}
        stroke={solid ? 'transparent' : colors.primary}
        strokeOpacity={0.6}
        strokeWidth={2}
      />
      <Circle
        cx={27.5}
        cy={33.5}
        r={14.5}
        fill={solid ? colors.primary : 'transparent'}
        stroke={solid ? 'transparent' : colors.primary}
        strokeWidth={2.4}
      />
      <Path
        d="M19 18h18M19 25h18M26 18c6.5 0 10 3.1 10 8s-3.5 8-10 8l12 10"
        stroke={glyph}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        transform="translate(27.5 33.5) scale(0.75) translate(-29.5 -31)"
      />
    </Svg>
  );
}
