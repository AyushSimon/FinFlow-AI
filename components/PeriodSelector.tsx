import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { formatMonthLabel, shiftMonth } from '../domain/calculations/dates';
import { PeriodPreset } from '../domain/types';
import { radii, spacing, typography, useTheme } from '../theme';

export function MonthSelector({
  monthKey,
  onChange,
  compact = false,
}: {
  monthKey: string;
  onChange: (next: string) => void;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.monthWrap,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
      ]}
    >
      <Pressable
        onPress={() => onChange(shiftMonth(monthKey, -1))}
        hitSlop={8}
        style={styles.arrowBtn}
        accessibilityRole="button"
        accessibilityLabel="Previous month"
      >
        <ChevronLeft size={18} color={colors.textSecondary} />
      </Pressable>
      <Text style={[typography.captionStrong, { color: colors.text, minWidth: compact ? 84 : 112, textAlign: 'center' }]}>
        {formatMonthLabel(monthKey, !compact)}
      </Text>
      <Pressable
        onPress={() => onChange(shiftMonth(monthKey, 1))}
        hitSlop={8}
        style={styles.arrowBtn}
        accessibilityRole="button"
        accessibilityLabel="Next month"
      >
        <ChevronRight size={18} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const PRESETS: { id: PeriodPreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'this_week', label: 'This week' },
  { id: 'this_month', label: 'This month' },
  { id: 'previous_month', label: 'Prev month' },
  { id: 'this_year', label: 'This year' },
];

export function PeriodSelector({
  value,
  onChange,
}: {
  value: PeriodPreset;
  onChange: (preset: PeriodPreset) => void;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
    >
      {PRESETS.map((p) => {
        const active = value === p.id;
        return (
          <Pressable
            key={p.id}
            onPress={() => onChange(p.id)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.primary : colors.surface,
                borderColor: active ? colors.primary : colors.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[typography.captionStrong, { color: active ? colors.white : colors.textSecondary }]}>
              {p.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  monthWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  arrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    minHeight: 36,
    justifyContent: 'center',
  },
});
