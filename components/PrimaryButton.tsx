import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { radii, sizes, spacing, typography, useTheme, motion } from '../theme';
import { triggerHaptic } from '../services/device/deviceHelpers';
import { useAppStore } from '../store/useAppStore';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'secondary' | 'danger' | 'ghost';
  size?: 'md' | 'lg' | 'sm';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

export function PrimaryButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  fullWidth = true,
  accessibilityLabel,
}: PrimaryButtonProps) {
  const { colors } = useTheme();
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);
  const reducedMotion = useAppStore((s) => s.preferences?.reducedMotion ?? false);
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  let bg = colors.primary;
  let textColor = colors.white;
  let borderColor = 'transparent';

  if (variant === 'accent') {
    bg = colors.accent;
    textColor = '#072420';
  } else if (variant === 'secondary') {
    bg = colors.surfaceAlt;
    textColor = colors.text;
    borderColor = colors.border;
  } else if (variant === 'danger') {
    bg = colors.errorSoft;
    textColor = colors.error;
    borderColor = `${colors.error}44`;
  } else if (variant === 'ghost') {
    bg = 'transparent';
    textColor = colors.primary;
  }

  const height = size === 'lg' ? 54 : size === 'sm' ? 40 : sizes.touchTarget;

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={() => {
        triggerHaptic('light', hapticsEnabled);
        onPress();
      }}
      onPressIn={() => {
        if (!reducedMotion) scale.value = withSpring(0.97, motion.snappySpring);
      }}
      onPressOut={() => {
        if (!reducedMotion) scale.value = withSpring(1, motion.snappySpring);
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading }}
      style={fullWidth ? { width: '100%' } : undefined}
    >
      <Animated.View
        style={[
          styles.btn,
          {
            backgroundColor: bg,
            borderColor,
            minHeight: height,
            opacity: disabled ? 0.5 : 1,
          },
          animStyle,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={textColor} size="small" />
        ) : (
          <>
            {icon}
            <Text style={[size === 'sm' ? typography.captionStrong : typography.bodyStrong, { color: textColor }]}>
              {label}
            </Text>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
