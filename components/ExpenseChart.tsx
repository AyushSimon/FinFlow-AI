import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { radii, spacing, typography, useTheme } from '../theme';
import { formatMoney } from '../domain/calculations/money';

export interface ChartBarPoint {
  key: string;
  label: string;
  valueMinor: number;
  secondaryMinor?: number; // e.g., income vs expense comparison
  tooltipTitle?: string;
}

interface ExpenseChartProps {
  data: ChartBarPoint[];
  currency?: string;
  height?: number;
  primaryColor?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  emptyText?: string;
  dual?: boolean;
}

export function ExpenseChart({
  data,
  currency = 'INR',
  height = 176,
  primaryColor,
  secondaryColor,
  primaryLabel = 'Expenses',
  secondaryLabel = 'Income',
  emptyText = 'No chart data for this period yet.',
  dual = false,
}: ExpenseChartProps) {
  const { colors } = useTheme();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const pColor = primaryColor ?? colors.primary;
  const sColor = secondaryColor ?? colors.accent;

  if (!data || data.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={[typography.caption, { color: colors.muted }]}>{emptyText}</Text>
      </View>
    );
  }

  const maxVal = Math.max(
    100,
    ...data.map((d) => Math.max(d.valueMinor, dual ? d.secondaryMinor ?? 0 : 0))
  );

  const barAreaHeight = height - 38;
  const slotWidth = data.length > 10 ? 30 : data.length > 6 ? 42 : 54;
  const barWidth = dual ? Math.max(8, Math.floor((slotWidth - 14) / 2)) : Math.max(10, slotWidth - 16);
  const svgWidth = Math.max(280, data.length * slotWidth + 16);

  const selected = selectedIndex !== null ? data[selectedIndex] : null;

  return (
    <View>
      {selected ? (
        <View
          style={[
            styles.tooltip,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.captionStrong, { color: colors.text }]}>
            {selected.tooltipTitle ?? selected.label}
          </Text>
          <View style={styles.tooltipValues}>
            {dual && selected.secondaryMinor !== undefined ? (
              <Text style={[typography.captionStrong, { color: sColor }]}>
                {secondaryLabel}: {formatMoney(selected.secondaryMinor, { currency })}
              </Text>
            ) : null}
            <Text style={[typography.captionStrong, { color: pColor }]}>
              {primaryLabel}: {formatMoney(selected.valueMinor, { currency })}
            </Text>
          </View>
        </View>
      ) : (
        <Text style={[typography.micro, { color: colors.muted, marginBottom: spacing.xs }]}>
          Tap any bar to inspect exact amount
        </Text>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <Svg width={svgWidth} height={height}>
            {/* baseline */}
            <Rect x={0} y={barAreaHeight} width={svgWidth} height={1} fill={colors.borderSubtle} />

            {data.map((point, idx) => {
              const xCenter = 8 + idx * slotWidth + slotWidth / 2;
              const isSelected = selectedIndex === idx;
              const primaryH = point.valueMinor > 0 ? Math.max(4, (point.valueMinor / maxVal) * (barAreaHeight - 12)) : 0;
              const secH =
                dual && (point.secondaryMinor ?? 0) > 0
                  ? Math.max(4, ((point.secondaryMinor ?? 0) / maxVal) * (barAreaHeight - 12))
                  : 0;

              return (
                <React.Fragment key={point.key}>
                  {dual ? (
                    <>
                      <Rect
                        x={xCenter - barWidth - 2}
                        y={barAreaHeight - secH}
                        width={barWidth}
                        height={secH}
                        rx={4}
                        fill={sColor}
                        opacity={selectedIndex === null || isSelected ? 1 : 0.35}
                      />
                      <Rect
                        x={xCenter + 2}
                        y={barAreaHeight - primaryH}
                        width={barWidth}
                        height={primaryH}
                        rx={4}
                        fill={pColor}
                        opacity={selectedIndex === null || isSelected ? 1 : 0.35}
                      />
                    </>
                  ) : (
                    <Rect
                      x={xCenter - barWidth / 2}
                      y={barAreaHeight - primaryH}
                      width={barWidth}
                      height={primaryH}
                      rx={6}
                      fill={isSelected ? colors.accent : pColor}
                      opacity={selectedIndex === null || isSelected ? 1 : 0.38}
                    />
                  )}
                  <SvgText
                    x={xCenter}
                    y={barAreaHeight + 18}
                    fontSize={10}
                    fill={isSelected ? colors.text : colors.muted}
                    fontWeight={isSelected ? '700' : '500'}
                    textAnchor="middle"
                  >
                    {point.label}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>

          {/* Accessible touch targets overlaid per slot */}
          <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', paddingLeft: 8 }]}>
            {data.map((point, idx) => (
              <Pressable
                key={`hit_${point.key}`}
                onPress={() => setSelectedIndex((prev) => (prev === idx ? null : idx))}
                style={{ width: slotWidth, height }}
                accessibilityRole="button"
                accessibilityLabel={`${point.tooltipTitle ?? point.label}: ${formatMoney(point.valueMinor, { currency })}`}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      {dual ? (
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: sColor }]} />
            <Text style={[typography.micro, { color: colors.muted }]}>{secondaryLabel}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: pColor }]} />
            <Text style={[typography.micro, { color: colors.muted }]}>{primaryLabel}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tooltip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  tooltipValues: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  legendRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
    justifyContent: 'flex-end',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
