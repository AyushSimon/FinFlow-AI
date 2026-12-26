import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Target, Trash2 } from 'lucide-react-native';
import {
  BottomSheet,
  BudgetProgress,
  CategoryIcon,
  EmptyState,
  MoneyCard,
  MonthSelector,
  PrimaryButton,
  ScreenHeader,
  TransactionRow,
} from '../components';
import { useAppStore } from '../store/useAppStore';
import { Budget, BudgetPerformance } from '../domain/types';
import { calculateBudgetPerformance } from '../domain/calculations/financial';
import { formatMoney, minorToMajor, parseAmountToMinor } from '../domain/calculations/money';
import { generateId } from '../domain/calculations/id';
import { radii, spacing, typography, useTheme } from '../theme';
import { scheduleLocalReminder, triggerHaptic } from '../services/device/deviceHelpers';

export default function BudgetsScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const categories = useAppStore((s) => s.categories);
  const transactions = useAppStore((s) => s.transactions);
  const budgets = useAppStore((s) => s.budgets);
  const selectedMonth = useAppStore((s) => s.selectedMonth);
  const setSelectedMonth = useAppStore((s) => s.setSelectedMonth);
  const saveBudget = useAppStore((s) => s.saveBudget);
  const removeBudget = useAppStore((s) => s.removeBudget);
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);

  const currency = profile?.currency ?? 'INR';
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.kind === 'expense' || c.kind === 'both'),
    [categories]
  );

  const perfList = useMemo(
    () => calculateBudgetPerformance(budgets, transactions, categories, selectedMonth),
    [budgets, transactions, categories, selectedMonth]
  );

  const totalLimit = perfList.reduce((s, p) => s + p.budget.limitMinor, 0);
  const totalSpent = perfList.reduce((s, p) => s + p.spentMinor, 0);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [limitText, setLimitText] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [detailPerf, setDetailPerf] = useState<BudgetPerformance | null>(null);

  const openAdd = () => {
    setEditingBudget(null);
    setCategoryId(expenseCategories[0]?.id ?? '');
    setLimitText('');
    setReminderEnabled(true);
    setSheetOpen(true);
  };

  const openEdit = (p: BudgetPerformance) => {
    setEditingBudget(p.budget);
    setCategoryId(p.budget.categoryId);
    setLimitText(String(minorToMajor(p.budget.limitMinor)));
    setReminderEnabled(p.budget.reminderEnabled);
    setDetailPerf(p);
  };

  const handleSave = async () => {
    if (!profile) return;
    const limitMinor = parseAmountToMinor(limitText);
    if (!limitMinor || limitMinor <= 0) {
      Alert.alert('Invalid limit', 'Please enter a budget limit greater than 0.');
      return;
    }
    if (!categoryId) return;
    const now = new Date().toISOString();
    const budget: Budget = {
      id: editingBudget?.id ?? generateId('bgt'),
      profileId: profile.id,
      categoryId,
      month: selectedMonth,
      limitMinor,
      currency,
      alertThresholds: [50, 80, 100],
      reminderEnabled,
      createdAt: editingBudget?.createdAt ?? now,
      updatedAt: now,
    };
    await saveBudget(budget);
    if (reminderEnabled) {
      await scheduleLocalReminder({
        title: `Budget check: ${catMap.get(categoryId)?.name ?? 'Category'}`,
        body: `Your monthly limit is ${formatMoney(limitMinor, { currency })}. Tap FinFlow to review progress.`,
        secondsFromNow: 60 * 60 * 24,
      });
    }
    triggerHaptic('success', hapticsEnabled);
    setSheetOpen(false);
    setDetailPerf(null);
  };

  const handleDelete = (budget: Budget) => {
    Alert.alert('Delete Budget', 'Remove this category budget for the selected month?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await removeBudget(budget.id);
          setDetailPerf(null);
          setSheetOpen(false);
        },
      },
    ]);
  };

  const relatedTxs = useMemo(() => {
    if (!detailPerf) return [];
    return transactions.filter(
      (t) =>
        t.date.startsWith(selectedMonth) &&
        t.categoryId === detailPerf.budget.categoryId &&
        t.type === 'expense'
    );
  }, [detailPerf, transactions, selectedMonth]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader
        title="Budgets"
        subtitle="Mindful limits with 50% / 80% / 100% guides"
        right={
          <Pressable
            onPress={openAdd}
            style={[styles.addIcon, { backgroundColor: colors.primary }]}
            accessibilityRole="button"
            accessibilityLabel="Add budget"
          >
            <Plus size={20} color={colors.white} />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.monthRow}>
          <MonthSelector monthKey={selectedMonth} onChange={setSelectedMonth} />
        </View>

        {perfList.length > 0 ? (
          <MoneyCard>
            <View style={styles.summaryRow}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.micro, { color: colors.muted }]}>TOTAL BUDGETED</Text>
                <Text style={[typography.amountLg, { color: colors.text }]}>
                  {formatMoney(totalLimit, { currency })}
                </Text>
              </View>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={[typography.micro, { color: colors.muted }]}>SPENT</Text>
                <Text style={[typography.amountLg, { color: colors.warning }]}>
                  {formatMoney(totalSpent, { currency })}
                </Text>
              </View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text style={[typography.micro, { color: colors.muted }]}>REMAINING</Text>
                <Text
                  style={[
                    typography.amountLg,
                    { color: totalLimit - totalSpent < 0 ? colors.error : colors.accent },
                  ]}
                >
                  {formatMoney(totalLimit - totalSpent, { currency })}
                </Text>
              </View>
            </View>
          </MoneyCard>
        ) : null}

        {perfList.length === 0 ? (
          <EmptyState
            icon={<Target size={26} color={colors.primary} />}
            title="No budgets for this month"
            description="Set gentle monthly limits for Food, Rent, Transport, Shopping, or Bills to stay informed."
            actionLabel="Create First Budget"
            onAction={openAdd}
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {perfList.map((p) => (
              <BudgetProgress key={p.budget.id} performance={p} currency={currency} onPress={() => openEdit(p)} />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Budget Create/Edit Sheet */}
      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingBudget ? 'Edit Budget' : 'New Category Budget'}
        subtitle={`For ${selectedMonth}`}
      >
        <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {expenseCategories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategoryId(cat.id)}
                disabled={Boolean(editingBudget)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? `${cat.color}28` : colors.surface,
                    borderColor: active ? cat.color : colors.borderSubtle,
                  },
                ]}
              >
                <CategoryIcon name={cat.icon} color={cat.color} size={14} withBadge={false} />
                <Text style={[typography.captionStrong, { color: active ? colors.text : colors.muted }]}>
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Monthly limit ({currency})</Text>
        <TextInput
          value={limitText}
          onChangeText={setLimitText}
          placeholder="e.g. 8000"
          placeholderTextColor={colors.muted}
          keyboardType="decimal-pad"
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
        />

        <View style={[styles.switchRow, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.captionStrong, { color: colors.text }]}>Local reminder</Text>
            <Text style={[typography.micro, { color: colors.muted }]}>
              Gentle app-generated notification if enabled on device
            </Text>
          </View>
          <Switch
            value={reminderEnabled}
            onValueChange={setReminderEnabled}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
          />
        </View>

        <PrimaryButton label={editingBudget ? 'Update Budget' : 'Save Budget'} onPress={handleSave} size="lg" />
      </BottomSheet>

      {/* Budget Detail + Related Transactions Sheet */}
      <BottomSheet
        visible={Boolean(detailPerf)}
        onClose={() => setDetailPerf(null)}
        title={detailPerf ? `${detailPerf.categoryName} Budget` : 'Budget'}
        subtitle={
          detailPerf
            ? `${formatMoney(detailPerf.spentMinor, { currency })} spent of ${formatMoney(detailPerf.budget.limitMinor, { currency })} (${Math.round(detailPerf.percentUsed)}%)`
            : ''
        }
      >
        {detailPerf ? (
          <>
            <View style={styles.detailBtns}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Edit Limit"
                  variant="secondary"
                  onPress={() => {
                    setDetailPerf(null);
                    setSheetOpen(true);
                  }}
                />
              </View>
              <Pressable
                onPress={() => handleDelete(detailPerf.budget)}
                style={[styles.delBtn, { backgroundColor: colors.errorSoft, borderColor: `${colors.error}44` }]}
                accessibilityRole="button"
                accessibilityLabel="Delete budget"
              >
                <Trash2 size={20} color={colors.error} />
              </Pressable>
            </View>

            <Text style={[typography.captionStrong, { color: colors.textSecondary, marginTop: spacing.xs }]}>
              Related Transactions ({relatedTxs.length})
            </Text>
            {relatedTxs.length === 0 ? (
              <Text style={[typography.caption, { color: colors.muted }]}>
                No expenses recorded in this category this month.
              </Text>
            ) : (
              relatedTxs.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  category={catMap.get(tx.categoryId)}
                  showDate
                  onPress={(item) => {
                    setDetailPerf(null);
                    setQuickAddOpen(true, item);
                  }}
                />
              ))
            )}
          </>
        ) : null}
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  addIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  chipRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 12,
    fontSize: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  detailBtns: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  delBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
