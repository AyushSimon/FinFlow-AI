import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BudgetPerformance } from '../domain/types';
import { formatMoney } from '../domain/calculations/money';
import { radii, spacing, typography, useTheme } from '../theme';
import { CategoryIcon } from './CategoryIcon';
import { useAppStore } from '../store/useAppStore';

interface BudgetProgressProps {
  performance: BudgetPerformance;
  currency?: string;
  onPress?: () => void;
}

export function BudgetProgress({ performance, currency = 'INR', onPress }: BudgetProgressProps) {
  const { colors } = useTheme();
  const reducedMotion = useAppStore((s) => s.preferences?.reducedMotion ?? false);
  const clampedPct = Math.min(100, Math.max(0, performance.percentUsed));
  const widthPct = useSharedValue(reducedMotion ? clampedPct : 0);

  useEffect(() => {
    if (reducedMotion) {
      widthPct.value = clampedPct;
    } else {
      widthPct.value = withTiming(clampedPct, { duration: 600 });
    }
  }, [clampedPct, reducedMotion, widthPct]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }));

  let statusColor = colors.accent;
  let statusText = 'Healthy pace';
  if (performance.alertLevel === 'over_100') {
    statusColor = colors.error;
    statusText = 'Over budget';
  } else if (performance.alertLevel === 'warning_80') {
    statusColor = colors.warning;
    statusText = 'Nearing limit (80%+)';
  } else if (performance.alertLevel === 'info_50') {
    statusColor = colors.primary;
    statusText = 'Halfway used (50%+)';
  }

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${performance.categoryName} budget: ${Math.round(performance.percentUsed)} percent used`}
    >
      <View style={styles.header}>
        <CategoryIcon
          name={performance.categoryIcon}
          color={performance.categoryColor}
          size={18}
          badgeSize={38}
        />
        <View style={{ flex: 1 }}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>{performance.categoryName}</Text>
          <Text style={[typography.micro, { color: statusColor }]}>{statusText}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[typography.amountSm, { color: colors.text }]}>
            {formatMoney(performance.spentMinor, { currency })}
          </Text>
          <Text style={[typography.micro, { color: colors.muted }]}>
            of {formatMoney(performance.budget.limitMinor, { currency })}
          </Text>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
        <Animated.View style={[styles.fill, { backgroundColor: statusColor }, barStyle]} />
      </View>

      <View style={styles.footer}>
        <Text style={[typography.micro, { color: colors.muted }]}>
          {Math.round(performance.percentUsed)}% used
        </Text>
        <Text
          style={[
            typography.micro,
            { color: performance.remainingMinor < 0 ? colors.error : colors.textSecondary },
          ]}
        >
          {performance.remainingMinor < 0
            ? `${formatMoney(Math.abs(performance.remainingMinor), { currency })} over`
            : `${formatMoney(performance.remainingMinor, { currency })} left`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  track: {
    height: 9,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
