import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DailyTotal } from '../domain/types';
import { getCalendarMatrix } from '../domain/calculations/dates';
import { formatMoney } from '../domain/calculations/money';
import { radii, spacing, typography, useTheme } from '../theme';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface CalendarHeatmapProps {
  monthKey: string;
  dailyTotals: DailyTotal[];
  selectedDate: string;
  todayStr: string;
  currency?: string;
  onSelectDate: (date: string) => void;
}

export function CalendarHeatmap({
  monthKey,
  dailyTotals,
  selectedDate,
  todayStr,
  currency = 'INR',
  onSelectDate,
}: CalendarHeatmapProps) {
  const { colors, isDark } = useTheme();
  const weeks = getCalendarMatrix(monthKey);
  const byDate = new Map(dailyTotals.map((d) => [d.date, d]));
  const maxSpend = Math.max(10000, ...dailyTotals.map((d) => d.expenseMinor));

  const getIntensityColor = (expenseMinor: number): string => {
    if (expenseMinor <= 0) return colors.heatmap[0];
    const ratio = expenseMinor / maxSpend;
    if (ratio < 0.2) return colors.heatmap[1];
    if (ratio < 0.45) return colors.heatmap[2];
    if (ratio < 0.75) return colors.heatmap[3];
    return colors.heatmap[4];
  };

  return (
    <View>
      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((wd) => (
          <Text key={wd} style={[typography.micro, styles.weekdayText, { color: colors.muted }]}>
            {wd}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {weeks.map((week, wIdx) => (
          <View key={`w_${wIdx}`} style={styles.weekRow}>
            {week.map((dateStr, dIdx) => {
              if (!dateStr) {
                return <View key={`e_${wIdx}_${dIdx}`} style={styles.cellSpacer} />;
              }
              const dayNum = Number(dateStr.slice(8, 10));
              const totals = byDate.get(dateStr);
              const exp = totals?.expenseMinor ?? 0;
              const inc = totals?.incomeMinor ?? 0;
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === todayStr;
              const bg = getIntensityColor(exp);
              const highIntensity = exp / maxSpend >= 0.45;
              const numColor = highIntensity ? (isDark ? '#061A16' : '#FFFFFF') : colors.text;

              return (
                <Pressable
                  key={dateStr}
                  onPress={() => onSelectDate(dateStr)}
                  style={[
                    styles.cell,
                    {
                      backgroundColor: bg,
                      borderColor: isSelected ? colors.primary : isToday ? colors.accent : 'transparent',
                      borderWidth: isSelected ? 2 : isToday ? 1.5 : 0,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`${dateStr}, spent ${formatMoney(exp, { currency })}, income ${formatMoney(inc, { currency })}`}
                >
                  <Text style={[typography.captionStrong, { color: numColor }]}>{dayNum}</Text>
                  <View style={styles.indicatorRow}>
                    {exp > 0 ? (
                      <Text
                        style={[
                          styles.miniAmt,
                          { color: highIntensity ? (isDark ? '#07241E' : '#F0FDF9') : colors.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {formatMoney(exp, { currency, compact: true }).replace(/^₹/, '')}
                      </Text>
                    ) : null}
                  </View>
                  {inc > 0 ? <View style={[styles.incomeDot, { backgroundColor: colors.accent }]} /> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.scaleRow}>
        <Text style={[typography.micro, { color: colors.muted }]}>Less</Text>
        {colors.heatmap.map((c, idx) => (
          <View key={idx} style={[styles.scaleSwatch, { backgroundColor: c }]} />
        ))}
        <Text style={[typography.micro, { color: colors.muted }]}>More</Text>
        <View style={styles.scaleIncome}>
          <View style={[styles.incomeDotInline, { backgroundColor: colors.accent }]} />
          <Text style={[typography.micro, { color: colors.muted }]}>Income</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
  },
  grid: {
    gap: 6,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
  },
  cellSpacer: {
    flex: 1,
    aspectRatio: 0.92,
  },
  cell: {
    flex: 1,
    aspectRatio: 0.92,
    borderRadius: radii.xs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    position: 'relative',
  },
  indicatorRow: {
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAmt: {
    fontSize: 9,
    fontWeight: '600',
  },
  incomeDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  scaleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.sm,
    justifyContent: 'flex-end',
  },
  scaleSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  scaleIncome: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: spacing.sm,
  },
  incomeDotInline: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
