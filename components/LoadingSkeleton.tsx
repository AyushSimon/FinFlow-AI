import React, { useEffect } from 'react';
import { DimensionValue, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { radii, useTheme } from '../theme';
import { useAppStore } from '../store/useAppStore';

export function LoadingSkeleton({
  width = '100%',
  height = 20,
  borderRadius = radii.sm,
}: {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
}) {
  const { colors } = useTheme();
  const reducedMotion = useAppStore((s) => s.preferences?.reducedMotion ?? false);
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    if (reducedMotion) return;
    opacity.value = withRepeat(
      withSequence(withTiming(0.35, { duration: 650 }), withTiming(0.75, { duration: 650 })),
      -1,
      true
    );
  }, [reducedMotion, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.skel,
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.surfaceAlt,
        },
        animStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  skel: {},
});
