import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowUpDown, Search, SlidersHorizontal, UploadCloud, Wallet } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { EmptyState, MonthSelector, TransactionRow } from '../../components';
import { useAppStore } from '../../store/useAppStore';
import { TransactionType } from '../../domain/types';
import { calculateTotals } from '../../domain/calculations/financial';
import { formatMoney } from '../../domain/calculations/money';
import { radii, spacing, typography, useTheme } from '../../theme';

const TYPE_FILTERS: { id: 'all' | TransactionType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'expense', label: 'Expenses' },
  { id: 'income', label: 'Income' },
  { id: 'refund', label: 'Refunds' },
  { id: 'transfer', label: 'Transfers' },
];

const SORT_OPTIONS: { id: 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'; label: string }[] = [
  { id: 'date_desc', label: 'Newest' },
  { id: 'date_asc', label: 'Oldest' },
  { id: 'amount_desc', label: 'Highest' },
  { id: 'amount_asc', label: 'Lowest' },
];

const PAGE_SIZE = 40;

export default function ActivityScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const profile = useAppStore((s) => s.activeProfile);
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const selectedMonth = useAppStore((s) => s.selectedMonth);
  const setSelectedMonth = useAppStore((s) => s.setSelectedMonth);
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);

  const [scopeAllMonths, setScopeAllMonths] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const currency = profile?.currency ?? 'INR';
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((t) => {
      if (!scopeAllMonths && !t.date.startsWith(selectedMonth)) return false;
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;
      if (q) {
        const catName = (catMap.get(t.categoryId)?.name ?? '').toLowerCase();
        if (
          !t.merchant.toLowerCase().includes(q) &&
          !t.notes.toLowerCase().includes(q) &&
          !catName.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date_asc') return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
      if (sortBy === 'amount_desc') return b.amountMinor - a.amountMinor;
      if (sortBy === 'amount_asc') return a.amountMinor - b.amountMinor;
      return `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
    });
  }, [transactions, scopeAllMonths, selectedMonth, typeFilter, categoryFilter, search, sortBy, catMap]);

  const totals = useMemo(() => calculateTotals(filtered), [filtered]);
  const pagedData = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[typography.h1, { color: colors.text, flex: 1 }]}>Activity</Text>
        <Pressable
          onPress={() => router.push('/import-center')}
          style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          accessibilityRole="button"
          accessibilityLabel="Open Smart Expense Inbox to import statements"
        >
          <UploadCloud size={18} color={colors.primary} />
        </Pressable>
        <Pressable
          onPress={() => setShowFilters((p) => !p)}
          style={[
            styles.iconBtn,
            {
              backgroundColor: showFilters ? colors.primarySoft : colors.surface,
              borderColor: showFilters ? colors.primary : colors.borderSubtle,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Toggle filters"
        >
          <SlidersHorizontal size={18} color={showFilters ? colors.primary : colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.controls}>
        <View style={styles.monthBar}>
          <MonthSelector monthKey={selectedMonth} onChange={setSelectedMonth} compact />
          <Pressable
            onPress={() => setScopeAllMonths((v) => !v)}
            style={[
              styles.scopeChip,
              {
                backgroundColor: scopeAllMonths ? colors.primary : colors.surface,
                borderColor: scopeAllMonths ? colors.primary : colors.borderSubtle,
              },
            ]}
          >
            <Text style={[typography.captionStrong, { color: scopeAllMonths ? colors.white : colors.muted }]}>
              All Time
            </Text>
          </Pressable>
        </View>

        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <Search size={18} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={(t) => {
              setSearch(t);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search merchant, category, note..."
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
            accessibilityLabel="Search transactions"
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {TYPE_FILTERS.map((tf) => {
            const active = typeFilter === tf.id;
            return (
              <Pressable
                key={tf.id}
                onPress={() => {
                  setTypeFilter(tf.id);
                  setVisibleCount(PAGE_SIZE);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.borderSubtle,
                  },
                ]}
              >
                <Text style={[typography.micro, { color: active ? colors.white : colors.textSecondary }]}>
                  {tf.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {showFilters ? (
          <View style={[styles.filterDrawer, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ArrowUpDown size={14} color={colors.muted} />
              <Text style={[typography.micro, { color: colors.muted }]}>Sort by</Text>
            </View>
            <View style={styles.wrapRow}>
              {SORT_OPTIONS.map((opt) => {
                const active = sortBy === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setSortBy(opt.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                        borderColor: active ? colors.primary : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[typography.micro, { color: active ? colors.primary : colors.muted }]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[typography.micro, { color: colors.muted, marginTop: 4 }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <Pressable
                onPress={() => setCategoryFilter('all')}
                style={[
                  styles.chip,
                  {
                    backgroundColor: categoryFilter === 'all' ? colors.accentSoft : colors.surfaceAlt,
                    borderColor: categoryFilter === 'all' ? colors.accent : 'transparent',
                  },
                ]}
              >
                <Text style={[typography.micro, { color: categoryFilter === 'all' ? colors.accent : colors.muted }]}>
                  All
                </Text>
              </Pressable>
              {categories.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategoryFilter(cat.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? `${cat.color}25` : colors.surfaceAlt,
                        borderColor: active ? cat.color : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[typography.micro, { color: active ? colors.text : colors.muted }]}>
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* Totals Strip */}
        <View style={[styles.totalsBar, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.totalCell}>
            <Text style={[typography.micro, { color: colors.muted }]}>Income</Text>
            <Text style={[typography.amountSm, { color: colors.accent }]}>
              {formatMoney(totals.incomeMinor, { currency })}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
          <View style={styles.totalCell}>
            <Text style={[typography.micro, { color: colors.muted }]}>Net Spend</Text>
            <Text style={[typography.amountSm, { color: colors.text }]}>
              {formatMoney(totals.netExpenseMinor, { currency })}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
          <View style={styles.totalCell}>
            <Text style={[typography.micro, { color: colors.muted }]}>Entries</Text>
            <Text style={[typography.amountSm, { color: colors.textSecondary }]}>{filtered.length}</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={pagedData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (visibleCount < filtered.length) {
            setVisibleCount((c) => Math.min(filtered.length, c + PAGE_SIZE));
          }
        }}
        renderItem={({ item }) => (
          <TransactionRow
            transaction={item}
            category={catMap.get(item.categoryId)}
            showDate
            onPress={(tx) => setQuickAddOpen(true, tx)}
          />
        )}
        ListEmptyComponent={
          <View style={{ padding: spacing.md }}>
            <EmptyState
              icon={<Wallet size={26} color={colors.primary} />}
              title="No matching transactions"
              description="Try changing your filters or tap below to add a transaction."
              actionLabel="Add Transaction"
              onAction={() => setQuickAddOpen(true, null)}
            />
          </View>
        }
        ListFooterComponent={
          visibleCount < filtered.length ? (
            <Pressable
              onPress={() => setVisibleCount((c) => Math.min(filtered.length, c + PAGE_SIZE))}
              style={[styles.loadMore, { borderColor: colors.border }]}
            >
              <Text style={[typography.captionStrong, { color: colors.primary }]}>
                Load more ({filtered.length - visibleCount} remaining)
              </Text>
            </Pressable>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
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
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  scopeChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  chipRow: {
    gap: 6,
    paddingVertical: 2,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  filterDrawer: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  totalsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: spacing.xs,
  },
  totalCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  divider: {
    width: 1,
    height: 28,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: 112,
  },
  loadMore: {
    marginVertical: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
});
