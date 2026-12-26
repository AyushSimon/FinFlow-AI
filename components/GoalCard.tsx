import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { SavingsGoal } from '../domain/types';
import { formatMoney } from '../domain/calculations/money';
import { formatDateDisplay } from '../domain/calculations/dates';
import { radii, spacing, typography, useTheme } from '../theme';

/**
 * Original SVG Savings Garden plant illustration.
 * Grows across 5 stages based on progress: seed -> sprout -> leafy -> budding -> blooming flower!
 */
export function GardenPlantSvg({
  progress,
  color = '#36D6B1',
  size = 64,
}: {
  progress: number;
  color?: string;
  size?: number;
}) {
  const p = Math.max(0, Math.min(1, progress));
  const stemHeight = 10 + p * 26;
  const stemTop = 48 - stemHeight;

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {/* Pot */}
      <Path d="M20 48 L44 48 L40 60 L24 60 Z" fill="#6F4E37" opacity={0.9} />
      <Rect x={17} y={45} width={30} height={5} rx={2.5} fill="#8D6447" />
      {/* Soil mound */}
      <Ellipse cx={32} cy={47} rx={12} ry={2.5} fill="#3E2A1E" />

      {/* Seed stage */}
      {p < 0.08 ? <Ellipse cx={32} cy={44} rx={4} ry={2.5} fill={color} /> : null}

      {/* Stem */}
      {p >= 0.08 ? (
        <Path
          d={`M32 46 Q31 ${46 - stemHeight * 0.5} 32 ${stemTop}`}
          stroke="#2FA889"
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      ) : null}

      {/* Early sprout leaves */}
      {p >= 0.15 ? (
        <>
          <Path d={`M32 ${stemTop + 8} Q20 ${stemTop + 2} 18 ${stemTop - 4} Q26 ${stemTop - 2} 32 ${stemTop + 6}`} fill="#36D6B1" />
          <Path d={`M32 ${stemTop + 10} Q44 ${stemTop + 4} 46 ${stemTop - 2} Q38 ${stemTop} 32 ${stemTop + 8}`} fill="#28B998" />
        </>
      ) : null}

      {/* Mid growth second pair of leaves */}
      {p >= 0.45 ? (
        <>
          <Path d="M32 34 Q18 32 14 26 Q24 25 32 32" fill="#26A989" />
          <Path d="M32 36 Q46 34 50 28 Q40 27 32 34" fill="#36D6B1" />
        </>
      ) : null}

      {/* Bud */}
      {p >= 0.72 && p < 1 ? <Circle cx={32} cy={stemTop - 3} r={5} fill={color} /> : null}

      {/* Full bloom when completed */}
      {p >= 1 ? (
        <>
          <Circle cx={32} cy={stemTop - 9} r={5.5} fill={color} opacity={0.95} />
          <Circle cx={25} cy={stemTop - 4} r={5.5} fill={color} opacity={0.9} />
          <Circle cx={39} cy={stemTop - 4} r={5.5} fill={color} opacity={0.9} />
          <Circle cx={27} cy={stemTop + 3} r={5.5} fill={color} opacity={0.85} />
          <Circle cx={37} cy={stemTop + 3} r={5.5} fill={color} opacity={0.85} />
          <Circle cx={32} cy={stemTop - 3} r={4.5} fill="#FFB454" />
        </>
      ) : null}
    </Svg>
  );
}

interface GoalCardProps {
  goal: SavingsGoal;
  onPress?: () => void;
  onContribute?: () => void;
  compact?: boolean;
}

export function GoalCard({ goal, onPress, onContribute, compact = false }: GoalCardProps) {
  const { colors } = useTheme();
  const progress = goal.targetMinor > 0 ? Math.min(1, goal.allocatedMinor / goal.targetMinor) : 0;
  const pct = Math.round(progress * 100);
  const stageLabel =
    progress >= 1 ? 'Full Bloom' : progress >= 0.72 ? 'Budding' : progress >= 0.45 ? 'Growing' : progress >= 0.15 ? 'Sprout' : 'Seed';

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: goal.isCompleted ? `${colors.accent}66` : colors.borderSubtle,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${goal.name}, ${pct} percent funded`}
    >
      <View style={styles.topRow}>
        <View style={[styles.plantWrap, { backgroundColor: `${goal.color}16` }]}>
          <GardenPlantSvg progress={progress} color={goal.color} size={compact ? 52 : 66} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.titleRow}>
            <Text style={[typography.bodyStrong, { color: colors.text, flex: 1 }]} numberOfLines={1}>
              {goal.name}
            </Text>
            <View style={[styles.stagePill, { backgroundColor: `${goal.color}22` }]}>
              <Text style={[typography.micro, { color: goal.color }]}>{stageLabel}</Text>
            </View>
          </View>
          <Text style={[typography.amount, { color: colors.text }]}>
            {formatMoney(goal.allocatedMinor, { currency: goal.currency })}{' '}
            <Text style={[typography.caption, { color: colors.muted, fontWeight: '400' }]}>
              / {formatMoney(goal.targetMinor, { currency: goal.currency })}
            </Text>
          </Text>
          {!compact ? (
            <Text style={[typography.micro, { color: colors.muted }]}>
              Target: {formatDateDisplay(goal.targetDate)} • {pct}%
            </Text>
          ) : null}
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
        <View
          style={[
            styles.fill,
            { width: `${pct}%`, backgroundColor: goal.isCompleted ? colors.accent : goal.color },
          ]}
        />
      </View>

      {onContribute && !compact ? (
        <View style={styles.actions}>
          <Text style={[typography.caption, { color: colors.muted }]}>
            {goal.isCompleted
              ? 'Goal completed'
              : `${formatMoney(Math.max(0, goal.targetMinor - goal.allocatedMinor), { currency: goal.currency })} to go`}
          </Text>
          <Pressable
            onPress={onContribute}
            style={[styles.addBtn, { backgroundColor: `${goal.color}22`, borderColor: `${goal.color}55` }]}
            accessibilityRole="button"
            accessibilityLabel={`Add savings to ${goal.name}`}
          >
            <Text style={[typography.captionStrong, { color: goal.color }]}>
              {goal.isCompleted ? 'Manage' : '+ Water Goal'}
            </Text>
          </Pressable>
        </View>
      ) : null}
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  plantWrap: {
    borderRadius: radii.md,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stagePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  track: {
    height: 8,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
});
