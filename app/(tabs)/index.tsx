import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react-native';
import {
  AnimatedCounter,
  CategoryDonut,
  EmptyState,
  ExpenseChart,
  GoalCard,
  InsightCard,
  MoneyCard,
  MonthSelector,
  SavingsRing,
  TransactionRow,
} from '../../components';
import { useAppStore } from '../../store/useAppStore';
import {
  calculateBudgetPerformance,
  calculateCategoryBreakdown,
  calculateDailyTotals,
  calculateMonthlyTotals,
  calculateSafeToSpend,
  calculateTotalsForMonth,
  getLastNMonths,
} from '../../domain/calculations/financial';
import { formatDateDisplay, getGreeting, getMonthRange, shiftMonth } from '../../domain/calculations/dates';
import { formatMoney } from '../../domain/calculations/money';
import { getDailyMoneyPulse } from '../../domain/insights/coach';
import { radii, spacing, typography, useTheme } from '../../theme';

export default function HomeDashboardScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const profile = useAppStore((s) => s.activeProfile);
  const preferences = useAppStore((s) => s.preferences);
  const selectedMonth = useAppStore((s) => s.selectedMonth);
  const setSelectedMonth = useAppStore((s) => s.setSelectedMonth);
  const todayStr = useAppStore((s) => s.todayStr);
  const categories = useAppStore((s) => s.categories);
  const transactions = useAppStore((s) => s.transactions);
  const budgets = useAppStore((s) => s.budgets);
  const goals = useAppStore((s) => s.goals);
  const recurringExpenses = useAppStore((s) => s.recurringExpenses);
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);

  const currency = profile?.currency ?? 'INR';
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const monthRange = useMemo(() => getMonthRange(selectedMonth), [selectedMonth]);
  const prevMonthKey = useMemo(() => shiftMonth(selectedMonth, -1), [selectedMonth]);

  const monthTotals = useMemo(
    () => calculateTotalsForMonth(transactions, selectedMonth),
    [transactions, selectedMonth]
  );
  const prevTotals = useMemo(
    () => calculateTotalsForMonth(transactions, prevMonthKey),
    [transactions, prevMonthKey]
  );

  const monthTxs = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const dailyTotals = useMemo(
    () => calculateDailyTotals(monthTxs, monthRange.start, monthRange.end, false),
    [monthTxs, monthRange]
  );

  const cashFlowMonths = useMemo(
    () => calculateMonthlyTotals(transactions, getLastNMonths(selectedMonth, 6)),
    [transactions, selectedMonth]
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(monthTxs, categories),
    [monthTxs, categories]
  );

  const budgetPerf = useMemo(
    () => calculateBudgetPerformance(budgets, transactions, categories, selectedMonth),
    [budgets, transactions, categories, selectedMonth]
  );

  const totalBudgetLimit = budgetPerf.reduce((s, b) => s + b.budget.limitMinor, 0);
  const totalBudgetSpent = budgetPerf.reduce((s, b) => s + b.spentMinor, 0);
  const remainingBudgetMinor = totalBudgetLimit > 0 ? totalBudgetLimit - totalBudgetSpent : 0;

  const safeToSpend = useMemo(
    () =>
      calculateSafeToSpend({
        monthKey: selectedMonth,
        todayStr,
        transactions,
        budgets,
        recurringExpenses,
        monthlyIncomeEstimateMinor: profile?.monthlyIncomeMinor ?? 0,
        monthlySavingsTargetMinor: profile?.monthlySavingsTargetMinor ?? 0,
        openingBalanceMinor: preferences?.safeToSpendOpeningBalanceMinor ?? 0,
        bufferMinor: preferences?.safeToSpendBufferMinor ?? 0,
        includeBills: preferences?.safeToSpendIncludeBills ?? true,
        includeSavingsTarget: preferences?.safeToSpendIncludeSavingsTarget ?? true,
      }),
    [selectedMonth, todayStr, transactions, budgets, recurringExpenses, profile, preferences]
  );

  const pulse = useMemo(
    () =>
      getDailyMoneyPulse({
        monthKey: selectedMonth,
        currency,
        userName: profile?.name ?? 'there',
        monthlySavingsTargetMinor: profile?.monthlySavingsTargetMinor ?? 0,
        transactions,
        categories,
        budgets,
        goals,
        recurringExpenses,
      }),
    [selectedMonth, currency, profile, transactions, categories, budgets, goals, recurringExpenses]
  );

  const savingsTarget = profile?.monthlySavingsTargetMinor ?? 0;
  const savingsProgress =
    savingsTarget > 0
      ? Math.max(0, Math.min(1, monthTotals.netSavingsMinor / savingsTarget))
      : monthTotals.incomeMinor > 0
      ? Math.max(0, Math.min(1, monthTotals.savingsRate / 100))
      : 0;

  const savingsDeltaPrev = monthTotals.netSavingsMinor - prevTotals.netSavingsMinor;

  const upcomingBills = useMemo(
    () =>
      recurringExpenses
        .filter((r) => r.status === 'confirmed')
        .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))
        .slice(0, 3),
    [recurringExpenses]
  );

  const recentTxs = useMemo(() => monthTxs.slice(0, 5), [monthTxs]);
  const activeGoals = useMemo(() => goals.filter((g) => !g.isCompleted).slice(0, 2), [goals]);

  const greeting = getGreeting(profile?.timezone ?? 'Asia/Kolkata');

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: colors.muted }]}>{greeting}</Text>
            <Text style={[typography.h1, { color: colors.text }]} numberOfLines={1}>
              {profile?.name ?? 'FinFlow'}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/settings')}
            style={[styles.avatar, { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` }]}
            accessibilityRole="button"
            accessibilityLabel="Open profile and settings"
          >
            <Text style={{ fontSize: 18 }}>{profile?.avatarEmoji ?? '💎'}</Text>
          </Pressable>
        </View>

        {/* Demo Mode Label */}
        {profile?.workspaceType === 'demo' ? (
          <View style={[styles.demoBanner, { backgroundColor: colors.warningSoft, borderColor: `${colors.warning}55` }]}>
            <Text style={[typography.captionStrong, { color: colors.warning, flex: 1 }]}>
              Demo Mode • Fictional INR data (separate from your real records)
            </Text>
            <Pressable onPress={() => router.push('/settings')}>
              <Text style={[typography.captionStrong, { color: colors.text }]}>Switch</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Month Selector */}
        <View style={styles.monthRow}>
          <MonthSelector monthKey={selectedMonth} onChange={setSelectedMonth} />
          <Pressable
            onPress={() => router.push('/reports')}
            style={[styles.reportPill, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
            accessibilityRole="button"
          >
            <Text style={[typography.captionStrong, { color: colors.primary }]}>Reports</Text>
            <ChevronRight size={14} color={colors.primary} />
          </Pressable>
        </View>

        {/* Hero Savings Card */}
        <LinearGradient
          colors={[colors.heroGradientStart, colors.heroGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroTop}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[typography.captionStrong, { color: 'rgba(255,255,255,0.78)' }]}>
                Monthly Net Savings
              </Text>
              <AnimatedCounter
                valueMinor={monthTotals.netSavingsMinor}
                currency={currency}
                showSign={monthTotals.netSavingsMinor > 0}
                style={[typography.heroAmount, { color: '#FFFFFF' }]}
              />
              {savingsTarget > 0 ? (
                <Text style={[typography.caption, { color: 'rgba(255,255,255,0.74)' }]}>
                  Target: {formatMoney(savingsTarget, { currency })}
                </Text>
              ) : (
                <Text style={[typography.caption, { color: 'rgba(255,255,255,0.74)' }]}>
                  Savings rate: {monthTotals.incomeMinor > 0 ? `${monthTotals.savingsRate}%` : '—'}
                </Text>
              )}
            </View>
            <SavingsRing
              progress={savingsProgress}
              size={94}
              strokeWidth={9}
              sublabel={savingsTarget > 0 ? 'of goal' : 'rate'}
            />
          </View>

          <View style={styles.heroDivider} />

          <View style={styles.heroFooter}>
            <Text style={[typography.micro, { color: 'rgba(255,255,255,0.8)' }]}>
              vs previous month:{' '}
              <Text style={{ color: savingsDeltaPrev >= 0 ? '#36D6B1' : '#FFB454', fontWeight: '700' }}>
                {prevTotals.transactionCount === 0
                  ? 'No prior data'
                  : `${savingsDeltaPrev >= 0 ? '+' : ''}${formatMoney(savingsDeltaPrev, { currency })}`}
              </Text>
            </Text>
            <Pressable onPress={() => router.push('/goals')} style={styles.heroLink}>
              <Text style={[typography.micro, { color: '#36D6B1' }]}>Savings Garden</Text>
              <ChevronRight size={13} color="#36D6B1" />
            </Pressable>
          </View>
        </LinearGradient>

        {/* Summary 2x2 Grid */}
        <View style={styles.summaryGrid}>
          <MoneyCard style={styles.summaryCard} onPress={() => router.push('/(tabs)/activity')}>
            <View style={styles.sumHeader}>
              <View style={[styles.sumIcon, { backgroundColor: colors.accentSoft }]}>
                <ArrowDownLeft size={16} color={colors.accent} />
              </View>
              <Text style={[typography.caption, { color: colors.muted }]}>Income</Text>
            </View>
            <Text style={[typography.amountLg, { color: colors.text }]} numberOfLines={1}>
              {formatMoney(monthTotals.incomeMinor, { currency })}
            </Text>
          </MoneyCard>

          <MoneyCard style={styles.summaryCard} onPress={() => router.push('/(tabs)/activity')}>
            <View style={styles.sumHeader}>
              <View style={[styles.sumIcon, { backgroundColor: colors.errorSoft }]}>
                <ArrowUpRight size={16} color={colors.error} />
              </View>
              <Text style={[typography.caption, { color: colors.muted }]}>Expenses</Text>
            </View>
            <Text style={[typography.amountLg, { color: colors.text }]} numberOfLines={1}>
              {formatMoney(monthTotals.netExpenseMinor, { currency })}
            </Text>
          </MoneyCard>

          <MoneyCard style={styles.summaryCard} onPress={() => router.push('/budgets')}>
            <View style={styles.sumHeader}>
              <View style={[styles.sumIcon, { backgroundColor: colors.primarySoft }]}>
                <Wallet size={16} color={colors.primary} />
              </View>
              <Text style={[typography.caption, { color: colors.muted }]}>Budget Left</Text>
            </View>
            <Text
              style={[
                typography.amountLg,
                { color: totalBudgetLimit > 0 && remainingBudgetMinor < 0 ? colors.error : colors.text },
              ]}
              numberOfLines={1}
            >
              {totalBudgetLimit > 0 ? formatMoney(remainingBudgetMinor, { currency }) : 'Not set'}
            </Text>
          </MoneyCard>

          <MoneyCard style={styles.summaryCard} onPress={() => router.push('/safe-to-spend')}>
            <View style={styles.sumHeader}>
              <View style={[styles.sumIcon, { backgroundColor: colors.infoSoft }]}>
                <ShieldCheck size={16} color={colors.info} />
              </View>
              <Text style={[typography.caption, { color: colors.muted }]}>Safe/Day (Est.)</Text>
            </View>
            <Text style={[typography.amountLg, { color: colors.text }]} numberOfLines={1}>
              {formatMoney(safeToSpend.dailyAllowanceMinor, { currency })}
            </Text>
          </MoneyCard>
        </View>

        {/* Money Pulse / Coach Insight */}
        <InsightCard
          title="Money Pulse"
          headline={pulse.title}
          body={pulse.message}
          tone={pulse.tone}
          actionLabel="Ask FinFlow AI Coach →"
          onPress={() => router.push('/(tabs)/coach')}
        />

        {/* Empty State CTA when user has no records */}
        {transactions.length === 0 ? (
          <EmptyState
            icon={<Sparkles size={26} color={colors.primary} />}
            title="Start tracking your finances"
            description="Add your first income or expense, or import a CSV/Google Pay statement from the Smart Expense Inbox."
            actionLabel="Add First Transaction"
            onAction={() => setQuickAddOpen(true, null)}
          />
        ) : (
          <>
            {/* Daily Spending Chart */}
            <MoneyCard>
              <View style={styles.sectionHeader}>
                <Text style={[typography.h3, { color: colors.text }]}>Daily Spending</Text>
                <Pressable onPress={() => router.push('/(tabs)/calendar')}>
                  <Text style={[typography.captionStrong, { color: colors.primary }]}>Calendar</Text>
                </Pressable>
              </View>
              <ExpenseChart
                data={dailyTotals
                  .filter((d) => d.expenseMinor > 0)
                  .slice(-14)
                  .map((d) => ({
                    key: d.date,
                    label: d.date.slice(8, 10),
                    valueMinor: d.expenseMinor,
                    tooltipTitle: formatDateDisplay(d.date),
                  }))}
                currency={currency}
                primaryColor={colors.primary}
                primaryLabel="Expense"
                emptyText="No daily expenses recorded this month."
              />
            </MoneyCard>

            {/* 6-Month Cash Flow (Income vs Expense) */}
            <MoneyCard>
              <View style={styles.sectionHeader}>
                <Text style={[typography.h3, { color: colors.text }]}>Monthly Cash Flow</Text>
                <Pressable onPress={() => router.push('/reports')}>
                  <Text style={[typography.captionStrong, { color: colors.primary }]}>Excel</Text>
                </Pressable>
              </View>
              <ExpenseChart
                dual
                data={cashFlowMonths.map((m) => ({
                  key: m.month,
                  label: m.label.split(' ')[0],
                  valueMinor: m.expenseMinor,
                  secondaryMinor: m.incomeMinor,
                  tooltipTitle: m.month,
                }))}
                currency={currency}
                primaryColor={colors.warning}
                secondaryColor={colors.accent}
                primaryLabel="Expenses"
                secondaryLabel="Income"
              />
            </MoneyCard>

            {/* Category Breakdown Donut */}
            <MoneyCard>
              <View style={styles.sectionHeader}>
                <Text style={[typography.h3, { color: colors.text }]}>Category Breakdown</Text>
                <Pressable onPress={() => router.push('/budgets')}>
                  <Text style={[typography.captionStrong, { color: colors.primary }]}>Budgets</Text>
                </Pressable>
              </View>
              <CategoryDonut items={categoryBreakdown} currency={currency} />
            </MoneyCard>
          </>
        )}

        {/* Savings Goals Preview */}
        {activeGoals.length > 0 ? (
          <View style={styles.block}>
            <View style={styles.sectionHeader}>
              <Text style={[typography.h3, { color: colors.text }]}>Savings Garden</Text>
              <Pressable onPress={() => router.push('/goals')}>
                <Text style={[typography.captionStrong, { color: colors.primary }]}>See all</Text>
              </Pressable>
            </View>
            {activeGoals.map((g) => (
              <GoalCard key={g.id} goal={g} compact onPress={() => router.push('/goals')} />
            ))}
          </View>
        ) : null}

        {/* Upcoming Bills */}
        {upcomingBills.length > 0 ? (
          <MoneyCard>
            <View style={styles.sectionHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <CalendarClock size={18} color={colors.warning} />
                <Text style={[typography.h3, { color: colors.text }]}>Upcoming Bills</Text>
              </View>
              <Pressable onPress={() => router.push('/subscriptions')}>
                <Text style={[typography.captionStrong, { color: colors.primary }]}>Radar</Text>
              </Pressable>
            </View>
            {upcomingBills.map((bill) => (
              <View key={bill.id} style={[styles.billRow, { borderBottomColor: colors.borderSubtle }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>{bill.name}</Text>
                  <Text style={[typography.micro, { color: colors.muted }]}>
                    Due {formatDateDisplay(bill.nextDueDate)} • {bill.frequency}
                  </Text>
                </View>
                <Text style={[typography.amountSm, { color: colors.warning }]}>
                  {formatMoney(bill.estimatedAmountMinor, { currency: bill.currency })}
                </Text>
              </View>
            ))}
          </MoneyCard>
        ) : null}

        {/* Recent Transactions */}
        <MoneyCard>
          <View style={styles.sectionHeader}>
            <Text style={[typography.h3, { color: colors.text }]}>Recent Transactions</Text>
            <Pressable onPress={() => router.push('/(tabs)/activity')}>
              <Text style={[typography.captionStrong, { color: colors.primary }]}>View all</Text>
            </Pressable>
          </View>
          {recentTxs.length === 0 ? (
            <Pressable
              onPress={() => setQuickAddOpen(true, null)}
              style={[styles.quickEmpty, { borderColor: colors.border }]}
            >
              <Plus size={18} color={colors.primary} />
              <Text style={[typography.captionStrong, { color: colors.primary }]}>
                Log a transaction for this month
              </Text>
            </Pressable>
          ) : (
            recentTxs.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                category={catMap.get(tx.categoryId)}
                showDate
                onPress={(item) => setQuickAddOpen(true, item)}
              />
            ))
          )}
        </MoneyCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: 112,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  reportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  heroCard: {
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: spacing.sm,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  heroLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  summaryCard: {
    width: '48.8%',
    flexGrow: 1,
    gap: spacing.xs,
  },
  sumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sumIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  block: {
    gap: spacing.xs,
  },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  quickEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radii.md,
    paddingVertical: spacing.md,
  },
});
