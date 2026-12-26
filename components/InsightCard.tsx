import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Sparkles, AlertTriangle, TrendingUp, Info, ChevronRight } from 'lucide-react-native';
import { radii, spacing, typography, useTheme } from '../theme';

interface InsightCardProps {
  title: string;
  body: string;
  headline?: string;
  actionLabel?: string;
  tone?: 'positive' | 'warning' | 'info' | 'neutral';
  onPress?: () => void;
}

export function InsightCard({
  title,
  body,
  headline,
  actionLabel,
  tone = 'info',
  onPress,
}: InsightCardProps) {
  const { colors } = useTheme();
  const toneColor =
    tone === 'positive'
      ? colors.accent
      : tone === 'warning'
      ? colors.warning
      : tone === 'info'
      ? colors.primary
      : colors.muted;
  const toneSoft =
    tone === 'positive'
      ? colors.accentSoft
      : tone === 'warning'
      ? colors.warningSoft
      : tone === 'info'
      ? colors.primarySoft
      : colors.surfaceAlt;

  const Icon =
    tone === 'positive' ? TrendingUp : tone === 'warning' ? AlertTriangle : tone === 'info' ? Sparkles : Info;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: `${toneColor}44`,
        },
      ]}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${title}. ${body}`}
    >
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: toneSoft }]}>
          <Icon size={18} color={toneColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.micro, { color: toneColor, textTransform: 'uppercase' }]}>
            {title}
          </Text>
          {headline ? (
            <Text style={[typography.amountLg, { color: colors.text, marginTop: 2 }]}>{headline}</Text>
          ) : null}
        </View>
        {onPress ? <ChevronRight size={18} color={colors.muted} /> : null}
      </View>

      <Text style={[typography.body, { color: colors.textSecondary }]}>{body}</Text>

      {actionLabel ? (
        <Text style={[typography.captionStrong, { color: toneColor }]}>{actionLabel}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
