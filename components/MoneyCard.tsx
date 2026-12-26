import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme, radii, spacing, motion } from '../theme';
import { useAppStore } from '../store/useAppStore';

interface MoneyCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  variant?: 'default' | 'alt' | 'outlined';
  accessibilityLabel?: string;
}

export function MoneyCard({
  children,
  style,
  onPress,
  variant = 'default',
  accessibilityLabel,
}: MoneyCardProps) {
  const { colors, isDark } = useTheme();
  const reducedMotion = useAppStore((s) => s.preferences?.reducedMotion ?? false);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bg = variant === 'alt' ? colors.surfaceAlt : variant === 'outlined' ? 'transparent' : colors.surface;
  const cardStyle = [
    styles.card,
    {
      backgroundColor: bg,
      borderColor: variant === 'outlined' ? colors.border : colors.borderSubtle,
      shadowOpacity: isDark ? 0.25 : 0.06,
      shadowColor: colors.shadowColor,
    },
    style,
  ];

  if (!onPress) {
    return (
      <View style={cardStyle} accessibilityLabel={accessibilityLabel}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (!reducedMotion) scale.value = withSpring(0.982, motion.snappySpring);
      }}
      onPressOut={() => {
        if (!reducedMotion) scale.value = withSpring(1, motion.snappySpring);
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={[cardStyle, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 2,
  },
});
