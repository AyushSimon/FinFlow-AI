import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bookmark, ExternalLink, Newspaper, RefreshCw, Search } from 'lucide-react-native';
import {
  BottomSheet,
  EmptyState,
  LoadingSkeleton,
  NewsCard,
  PrimaryButton,
  ScreenHeader,
} from '../components';
import { useAppStore } from '../store/useAppStore';
import { ALL_NEWS_CATEGORIES } from '../services/news/rssService';
import { buildWhyItMatters } from '../domain/insights/whyItMatters';
import { formatRelativeUpdated } from '../domain/calculations/dates';
import { NewsArticle, NewsCategory } from '../domain/types';
import { radii, spacing, typography, useTheme } from '../theme';
import { triggerHaptic } from '../services/device/deviceHelpers';

export default function NewsHubScreen() {
  const { colors } = useTheme();
  const articles = useAppStore((s) => s.newsArticles);
  const bookmarks = useAppStore((s) => s.newsBookmarks);
  const lastUpdated = useAppStore((s) => s.newsLastUpdated);
  const refreshing = useAppStore((s) => s.isNewsRefreshing);
  const newsError = useAppStore((s) => s.newsError);
  const refreshNews = useAppStore((s) => s.refreshNews);
  const toggleBookmark = useAppStore((s) => s.toggleBookmark);
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);

  const [tab, setTab] = useState<'feed' | 'saved'>('feed');
  const [selectedCat, setSelectedCat] = useState<'All' | NewsCategory>('All');
  const [search, setSearch] = useState('');
  const [whyArticle, setWhyArticle] = useState<NewsArticle | null>(null);

  useEffect(() => {
    // Auto-fetch once on entry if cache is empty
    if (articles.length === 0 && !refreshing) {
      refreshNews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const src = tab === 'saved' ? bookmarks : articles;
    const q = search.trim().toLowerCase();
    return src.filter((a) => {
      if (selectedCat !== 'All' && a.category !== selectedCat) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.source.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tab, bookmarks, articles, selectedCat, search]);

  const whyInfo = useMemo(() => (whyArticle ? buildWhyItMatters(whyArticle) : null), [whyArticle]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader
        title="India News Hub"
        subtitle={`Updated: ${formatRelativeUpdated(lastUpdated)} • Public RSS`}
        right={
          <Pressable
            onPress={() => refreshNews()}
            style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
            accessibilityRole="button"
            accessibilityLabel="Refresh news"
          >
            <RefreshCw size={18} color={colors.primary} />
          </Pressable>
        }
      />

      <View style={styles.controls}>
        <View style={[styles.tabRow, { backgroundColor: colors.surfaceAlt }]}>
          <Pressable
            onPress={() => setTab('feed')}
            style={[styles.tabBtn, tab === 'feed' && { backgroundColor: colors.primary }]}
          >
            <Text style={[typography.captionStrong, { color: tab === 'feed' ? colors.white : colors.muted }]}>
              Daily Briefing ({articles.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('saved')}
            style={[styles.tabBtn, tab === 'saved' && { backgroundColor: colors.accent }]}
          >
            <Bookmark size={14} color={tab === 'saved' ? '#072420' : colors.muted} />
            <Text style={[typography.captionStrong, { color: tab === 'saved' ? '#072420' : colors.muted }]}>
              Saved ({bookmarks.length})
            </Text>
          </Pressable>
        </View>

        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <Search size={16} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search PIB, RBI, UPI, economy..."
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {(['All', ...ALL_NEWS_CATEGORIES] as ('All' | NewsCategory)[]).map((cat) => {
            const active = selectedCat === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCat(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surface,
                    borderColor: active ? colors.primary : colors.borderSubtle,
                  },
                ]}
              >
                <Text style={[typography.micro, { color: active ? colors.primary : colors.muted }]}>{cat}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {newsError ? (
          <View style={[styles.errBanner, { backgroundColor: colors.warningSoft, borderColor: `${colors.warning}44` }]}>
            <Text style={[typography.micro, { color: colors.warning }]}>{newsError}</Text>
          </View>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void refreshNews(); }} tintColor={colors.primary} />}
      >
        {refreshing && articles.length === 0 ? (
          <View style={{ gap: spacing.sm }}>
            <LoadingSkeleton height={116} borderRadius={radii.lg} />
            <LoadingSkeleton height={116} borderRadius={radii.lg} />
            <LoadingSkeleton height={116} borderRadius={radii.lg} />
          </View>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Newspaper size={26} color={colors.primary} />}
            title={tab === 'saved' ? 'No bookmarked stories' : 'No cached headlines yet'}
            description={
              tab === 'saved'
                ? 'Bookmark any headline to read or review "Why It Matters" offline.'
                : 'Pull down to refresh public RSS feeds from PIB, RBI, and financial publishers when connected to the internet.'
            }
            actionLabel={tab === 'feed' ? 'Fetch Live Headlines' : undefined}
            onAction={tab === 'feed' ? () => refreshNews() : undefined}
          />
        ) : (
          filtered.map((article) => (
            <NewsCard
              key={article.id}
              article={article}
              onPress={() => Linking.openURL(article.link).catch(() => {})}
              onToggleBookmark={async () => {
                await toggleBookmark(article);
                triggerHaptic('light', hapticsEnabled);
              }}
              onWhyItMatters={() => setWhyArticle(article)}
            />
          ))
        )}
      </ScrollView>

      {/* Why It Matters Educational Sheet */}
      <BottomSheet
        visible={Boolean(whyArticle && whyInfo)}
        onClose={() => setWhyArticle(null)}
        title="Why It Matters"
        subtitle={whyInfo?.topic}
      >
        {whyArticle && whyInfo ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.title, { color: colors.text }]}>{whyArticle.title}</Text>

            <View style={[styles.infoBlock, { backgroundColor: colors.surface }]}>
              <Text style={[typography.micro, { color: colors.info }]}>REPORTED FACT ATTRIBUTION</Text>
              <Text style={[typography.body, { color: colors.textSecondary }]}>{whyInfo.reportedFactNote}</Text>
            </View>

            <View style={[styles.infoBlock, { backgroundColor: colors.surface }]}>
              <Text style={[typography.micro, { color: colors.primary }]}>GENERAL INTERPRETATION</Text>
              <Text style={[typography.body, { color: colors.textSecondary }]}>{whyInfo.interpretation}</Text>
            </View>

            <View style={[styles.infoBlock, { backgroundColor: colors.accentSoft }]}>
              <Text style={[typography.micro, { color: colors.accent }]}>EDUCATIONAL TAKEAWAY</Text>
              <Text style={[typography.body, { color: colors.text }]}>{whyInfo.personalFinanceTakeaway}</Text>
            </View>

            <Text style={[typography.micro, { color: colors.muted }]}>
              Generated locally using educational templates. FinFlow never claims a news story caused changes in your personal spending.
            </Text>

            <PrimaryButton
              label="Read Original Source"
              icon={<ExternalLink size={16} color={colors.white} />}
              onPress={() => Linking.openURL(whyArticle.link).catch(() => {})}
            />
          </View>
        ) : null}
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
    paddingBottom: spacing.xs,
  },
  tabRow: {
    flexDirection: 'row',
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: radii.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    minHeight: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  chips: { gap: 6 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  errBanner: {
    padding: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  scroll: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: 48,
  },
  infoBlock: {
    padding: spacing.sm,
    borderRadius: radii.md,
    gap: 4,
  },
});
