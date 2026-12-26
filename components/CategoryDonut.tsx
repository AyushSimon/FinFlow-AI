import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { CategorySummary } from '../domain/types';
import { formatMoney } from '../domain/calculations/money';
import { radii, spacing, typography, useTheme } from '../theme';

interface CategoryDonutProps {
  items: CategorySummary[];
  currency?: string;
  size?: number;
  strokeWidth?: number;
  onSelectCategory?: (categoryId: string) => void;
}

export function CategoryDonut({
  items,
  currency = 'INR',
  size = 160,
  strokeWidth = 22,
  onSelectCategory,
}: CategoryDonutProps) {
  const { colors } = useTheme();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = items.filter((i) => i.netExpenseMinor > 0).slice(0, 7);
  const totalMinor = items.reduce((s, i) => s + i.netExpenseMinor, 0);

  if (visible.length === 0 || totalMinor === 0) {
    return (
      <View style={styles.empty}>
        <Text style={[typography.caption, { color: colors.muted }]}>No expenses recorded to break down yet.</Text>
      </View>
    );
  }

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let runningPct = 0;

  const activeItem = selectedId ? items.find((i) => i.categoryId === selectedId) : null;

  return (
    <View style={styles.wrapper}>
      <View style={[styles.donutBox, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={colors.surfaceAlt}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {visible.map((item) => {
              const frac = item.netExpenseMinor / totalMinor;
              const segLen = Math.max(0, frac * circumference - 2);
              const dashOffset = -runningPct * circumference;
              runningPct += frac;
              const isSelected = selectedId === item.categoryId;
              return (
                <Circle
                  key={item.categoryId}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={item.color}
                  strokeWidth={isSelected ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={`${segLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  fill="none"
                  opacity={selectedId === null || isSelected ? 1 : 0.35}
                />
              );
            })}
          </G>
        </Svg>
        <View style={styles.center}>
          <Text style={[typography.micro, { color: colors.muted }]} numberOfLines={1}>
            {activeItem ? activeItem.categoryName : 'Total Spend'}
          </Text>
          <Text style={[typography.amount, { color: colors.text }]} numberOfLines={1}>
            {formatMoney(activeItem ? activeItem.netExpenseMinor : totalMinor, {
              currency,
              compact: (activeItem ? activeItem.netExpenseMinor : totalMinor) >= 10000000,
            })}
          </Text>
          {activeItem ? (
            <Text style={[typography.micro, { color: activeItem.color }]}>{activeItem.percentage}%</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.legend}>
        {visible.map((item) => {
          const isSelected = selectedId === item.categoryId;
          return (
            <Pressable
              key={item.categoryId}
              onPress={() => {
                setSelectedId((prev) => (prev === item.categoryId ? null : item.categoryId));
                onSelectCategory?.(item.categoryId);
              }}
              style={[
                styles.legendRow,
                {
                  backgroundColor: isSelected ? colors.surfaceAlt : 'transparent',
                  borderColor: isSelected ? colors.border : 'transparent',
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${item.categoryName}: ${formatMoney(item.netExpenseMinor, { currency })}, ${item.percentage} percent`}
            >
              <View style={[styles.swatch, { backgroundColor: item.color }]} />
              <Text style={[typography.caption, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                {item.categoryName}
              </Text>
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
                {item.percentage}%
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  donutBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  legend: {
    flex: 1,
    minWidth: 130,
    gap: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 5,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.xs,
    borderWidth: 1,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  empty: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
});
