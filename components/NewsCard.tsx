import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bookmark, ExternalLink, Lightbulb } from 'lucide-react-native';
import { NewsArticle } from '../domain/types';
import { formatRelativeUpdated } from '../domain/calculations/dates';
import { radii, spacing, typography, useTheme } from '../theme';

interface NewsCardProps {
  article: NewsArticle;
  onPress: () => void;
  onToggleBookmark: () => void;
  onWhyItMatters: () => void;
}

export function NewsCard({ article, onPress, onToggleBookmark, onWhyItMatters }: NewsCardProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${article.title} from ${article.source}`}
    >
      <View style={styles.topRow}>
        <View style={[styles.catBadge, { backgroundColor: colors.primarySoft }]}>
          <Text style={[typography.micro, { color: colors.primary }]}>{article.category}</Text>
        </View>
        <Text style={[typography.micro, { color: colors.muted, flex: 1 }]} numberOfLines={1}>
          {article.source} • {formatRelativeUpdated(article.publishedAt)}
        </Text>
        <Pressable
          onPress={onToggleBookmark}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={article.isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
        >
          <Bookmark
            size={18}
            color={article.isBookmarked ? colors.accent : colors.muted}
            fill={article.isBookmarked ? colors.accent : 'transparent'}
          />
        </Pressable>
      </View>

      <Text style={[typography.title, { color: colors.text }]} numberOfLines={3}>
        {article.title}
      </Text>

      {article.summary ? (
        <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
          {article.summary}
        </Text>
      ) : null}

      <View style={styles.footer}>
        <Pressable
          onPress={onWhyItMatters}
          style={[styles.whyBtn, { backgroundColor: colors.accentSoft, borderColor: `${colors.accent}44` }]}
          accessibilityRole="button"
          accessibilityLabel="Why it matters"
        >
          <Lightbulb size={13} color={colors.accent} />
          <Text style={[typography.micro, { color: colors.accent }]}>Why It Matters</Text>
        </Pressable>

        <View style={styles.linkHint}>
          <Text style={[typography.micro, { color: colors.muted }]}>Original source</Text>
          <ExternalLink size={12} color={colors.muted} />
        </View>
      </View>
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  whyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  linkHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
