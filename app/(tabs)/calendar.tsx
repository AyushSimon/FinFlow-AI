import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { CalendarDays } from 'lucide-react-native';
import {
  CalendarHeatmap,
  EmptyState,
  MoneyCard,
  MonthSelector,
  TransactionRow,
} from '../../components';
import { useAppStore } from '../../store/useAppStore';
import { calculateDailyTotals, calculateTotals, calculateTotalsForMonth } from '../../domain/calculations/financial';
import { formatDayHeader, getMonthRange, shiftMonth } from '../../domain/calculations/dates';
import { formatMoney } from '../../domain/calculations/money';
import { spacing, typography, useTheme } from '../../theme';

export default function CalendarScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const selectedMonth = useAppStore((s) => s.selectedMonth);
  const setSelectedMonth = useAppStore((s) => s.setSelectedMonth);
  const todayStr = useAppStore((s) => s.todayStr);
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const currency = profile?.currency ?? 'INR';
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const monthRange = useMemo(() => getMonthRange(selectedMonth), [selectedMonth]);
  const monthTxs = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const dailyTotals = useMemo(
    () => calculateDailyTotals(monthTxs, monthRange.start, monthRange.end, true),
    [monthTxs, monthRange]
  );

  const monthTotals = useMemo(
    () => calculateTotalsForMonth(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const selectedDayTxs = useMemo(
    () => transactions.filter((t) => t.date === selectedDate),
    [transactions, selectedDate]
  );
  const selectedDayTotals = useMemo(() => calculateTotals(selectedDayTxs), [selectedDayTxs]);

  // Swipe left/right to navigate months
  const selectedMonthRef = useRef(selectedMonth);
  selectedMonthRef.current = selectedMonth;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 28 && Math.abs(gs.dy) < 20,
      onPanResponderRelease: (_, gs) => {
        if (gs.dx < -55) {
          const next = shiftMonth(selectedMonthRef.current, 1);
          setSelectedMonth(next);
          setSelectedDate(`${next}-01`);
        } else if (gs.dx > 55) {
          const prev = shiftMonth(selectedMonthRef.current, -1);
          setSelectedMonth(prev);
          setSelectedDate(`${prev}-01`);
        }
      },
    })
  ).current;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[typography.h1, { color: colors.text, flex: 1 }]}>Calendar</Text>
          <MonthSelector
            monthKey={selectedMonth}
            onChange={(m) => {
              setSelectedMonth(m);
              setSelectedDate(m === todayStr.slice(0, 7) ? todayStr : `${m}-01`);
            }}
            compact
          />
        </View>

        {/* Monthly Summary Strip */}
        <View style={styles.monthSummaryRow}>
          <MoneyCard style={styles.miniCard}>
            <Text style={[typography.micro, { color: colors.muted }]}>Income</Text>
            <Text style={[typography.amount, { color: colors.accent }]} numberOfLines={1}>
              {formatMoney(monthTotals.incomeMinor, { currency })}
            </Text>
          </MoneyCard>
          <MoneyCard style={styles.miniCard}>
            <Text style={[typography.micro, { color: colors.muted }]}>Spent</Text>
            <Text style={[typography.amount, { color: colors.text }]} numberOfLines={1}>
              {formatMoney(monthTotals.netExpenseMinor, { currency })}
            </Text>
          </MoneyCard>
          <MoneyCard style={styles.miniCard}>
            <Text style={[typography.micro, { color: colors.muted }]}>Net</Text>
            <Text
              style={[
                typography.amount,
                { color: monthTotals.netSavingsMinor >= 0 ? colors.accent : colors.error },
              ]}
              numberOfLines={1}
            >
              {formatMoney(monthTotals.netSavingsMinor, { currency, showSign: monthTotals.netSavingsMinor > 0 })}
            </Text>
          </MoneyCard>
        </View>

        {/* Heatmap Card with Swipe Gestures */}
        <View {...panResponder.panHandlers}>
          <Animated.View key={selectedMonth} entering={FadeIn.duration(240)}>
            <MoneyCard>
              <CalendarHeatmap
                monthKey={selectedMonth}
                dailyTotals={dailyTotals}
                selectedDate={selectedDate}
                todayStr={todayStr}
                currency={currency}
                onSelectDate={setSelectedDate}
              />
              <Text style={[typography.micro, { color: colors.muted, marginTop: spacing.xs, textAlign: 'center' }]}>
                Swipe left or right to switch months
              </Text>
            </MoneyCard>
          </Animated.View>
        </View>

        {/* Daily Summary + Transactions */}
        <MoneyCard>
          <View style={styles.dayHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.h3, { color: colors.text }]}>
                {formatDayHeader(selectedDate, todayStr)}
              </Text>
              <Text style={[typography.micro, { color: colors.muted }]}>
                {selectedDayTxs.length} transaction{selectedDayTxs.length === 1 ? '' : 's'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[typography.amountSm, { color: colors.text }]}>
                -{formatMoney(selectedDayTotals.netExpenseMinor, { currency })}
              </Text>
              {selectedDayTotals.incomeMinor > 0 ? (
                <Text style={[typography.micro, { color: colors.accent }]}>
                  +{formatMoney(selectedDayTotals.incomeMinor, { currency })}
                </Text>
              ) : null}
            </View>
          </View>

          {selectedDayTxs.length === 0 ? (
            <EmptyState
              icon={<CalendarDays size={24} color={colors.primary} />}
              title="Quiet spending day"
              description="No transactions were logged on this date."
            />
          ) : (
            selectedDayTxs.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                category={catMap.get(tx.categoryId)}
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
    gap: spacing.xs,
  },
  monthSummaryRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  miniCard: {
    flex: 1,
    padding: spacing.sm,
    gap: 2,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
});
