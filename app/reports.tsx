import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FileSpreadsheet, FileText } from 'lucide-react-native';
import {
  CategoryDonut,
  ExpenseChart,
  MoneyCard,
  PeriodSelector,
  PrimaryButton,
  ScreenHeader,
} from '../components';
import { useAppStore } from '../store/useAppStore';
import { PeriodPreset } from '../domain/types';
import {
  calculateCategoryBreakdown,
  calculateDailyTotals,
  calculateMonthlyTotals,
  calculateTotals,
  calculateYearlyTotals,
} from '../domain/calculations/financial';
import { formatDateDisplay, getPeriodRange, isDateInRange } from '../domain/calculations/dates';
import { formatMoney } from '../domain/calculations/money';
import { exportAndShareCsv, exportAndShareExcel } from '../services/exports/exportService';
import { radii, spacing, typography, useTheme } from '../theme';
import { triggerHaptic } from '../services/device/deviceHelpers';

export default function ReportsScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const categories = useAppStore((s) => s.categories);
  const transactions = useAppStore((s) => s.transactions);
  const budgets = useAppStore((s) => s.budgets);
  const goals = useAppStore((s) => s.goals);
  const todayStr = useAppStore((s) => s.todayStr);
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);

  const [preset, setPreset] = useState<PeriodPreset>('this_month');
  const [customStart, setCustomStart] = useState(`${todayStr.slice(0, 7)}-01`);
  const [customEnd, setCustomEnd] = useState(todayStr);
  const [exporting, setExporting] = useState<'xlsx' | 'csv' | null>(null);

  const currency = profile?.currency ?? 'INR';
  const range = useMemo(
    () => getPeriodRange(preset, todayStr, { start: customStart, end: customEnd }),
    [preset, todayStr, customStart, customEnd]
  );

  const rangeTxs = useMemo(
    () => transactions.filter((t) => isDateInRange(t.date, range.start, range.end)),
    [transactions, range]
  );
  const totals = useMemo(() => calculateTotals(rangeTxs), [rangeTxs]);
  const daily = useMemo(
    () => calculateDailyTotals(rangeTxs, range.start, range.end, false),
    [rangeTxs, range]
  );
  const monthly = useMemo(() => calculateMonthlyTotals(transactions), [transactions]);
  const yearly = useMemo(() => calculateYearlyTotals(transactions), [transactions]);
  const breakdown = useMemo(() => calculateCategoryBreakdown(rangeTxs, categories), [rangeTxs, categories]);

  const handleExportExcel = async () => {
    if (!profile) return;
    setExporting('xlsx');
    try {
      await exportAndShareExcel({
        profile,
        categories,
        transactions,
        budgets,
        goals,
        startDate: range.start,
        endDate: range.end,
        periodLabel: range.label,
      });
      triggerHaptic('success', hapticsEnabled);
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Unable to generate Excel workbook.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportCsv = async () => {
    setExporting('csv');
    try {
      await exportAndShareCsv(
        rangeTxs,
        categories,
        currency,
        `FinFlow-Transactions-${range.start}-to-${range.end}`
      );
      triggerHaptic('success', hapticsEnabled);
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Unable to generate CSV.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader title="Reports & Excel" subtitle={range.label} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <PeriodSelector value={preset} onChange={setPreset} />

        {/* Custom Range Toggle Row */}
        <MoneyCard style={{ gap: spacing.xs }}>
          <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
            {preset === 'custom' ? 'Custom date range' : `Active range: ${range.start} → ${range.end}`}
          </Text>
          {preset === 'custom' ? (
            <View style={styles.row2}>
              <TextInput
                value={customStart}
                onChangeText={setCustomStart}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.muted}
                style={[styles.input, { flex: 1, backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}
              />
              <TextInput
                value={customEnd}
                onChangeText={setCustomEnd}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.muted}
                style={[styles.input, { flex: 1, backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}
              />
            </View>
          ) : (
            <Text
              onPress={() => setPreset('custom')}
              style={[typography.captionStrong, { color: colors.primary }]}
            >
              Switch to custom range
            </Text>
          )}
        </MoneyCard>

        {/* Export Actions */}
        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>Local Exports</Text>
          <Text style={[typography.caption, { color: colors.muted }]}>
            Generates an 8-sheet Excel workbook offline: Summary, Transactions, Daily, Monthly, Yearly, Categories, Budgets & Savings Goals.
          </Text>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Export Excel"
                variant="accent"
                loading={exporting === 'xlsx'}
                icon={<FileSpreadsheet size={18} color="#072420" />}
                onPress={handleExportExcel}
              />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Export CSV"
                variant="secondary"
                loading={exporting === 'csv'}
                icon={<FileText size={18} color={colors.text} />}
                onPress={handleExportCsv}
              />
            </View>
          </View>
        </MoneyCard>

        {/* Period KPIs */}
        <View style={styles.kpiGrid}>
          <MoneyCard style={styles.kpi}>
            <Text style={[typography.micro, { color: colors.muted }]}>INCOME</Text>
            <Text style={[typography.amountLg, { color: colors.accent }]}>{formatMoney(totals.incomeMinor, { currency })}</Text>
          </MoneyCard>
          <MoneyCard style={styles.kpi}>
            <Text style={[typography.micro, { color: colors.muted }]}>NET EXPENSE</Text>
            <Text style={[typography.amountLg, { color: colors.text }]}>{formatMoney(totals.netExpenseMinor, { currency })}</Text>
          </MoneyCard>
          <MoneyCard style={styles.kpi}>
            <Text style={[typography.micro, { color: colors.muted }]}>NET SAVINGS</Text>
            <Text style={[typography.amountLg, { color: totals.netSavingsMinor >= 0 ? colors.accent : colors.error }]}>
              {formatMoney(totals.netSavingsMinor, { currency, showSign: totals.netSavingsMinor > 0 })}
            </Text>
          </MoneyCard>
          <MoneyCard style={styles.kpi}>
            <Text style={[typography.micro, { color: colors.muted }]}>SAVINGS RATE</Text>
            <Text style={[typography.amountLg, { color: colors.primary }]}>
              {totals.incomeMinor > 0 ? `${totals.savingsRate}%` : '—'}
            </Text>
          </MoneyCard>
        </View>

        {/* Daily Spending */}
        <MoneyCard>
          <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.xs }]}>Daily Spending</Text>
          <ExpenseChart
            data={daily.slice(-20).map((d) => ({
              key: d.date,
              label: d.date.slice(8, 10),
              valueMinor: d.expenseMinor,
              tooltipTitle: formatDateDisplay(d.date),
            }))}
            currency={currency}
            primaryColor={colors.primary}
          />
        </MoneyCard>

        {/* Monthly Income vs Expense */}
        <MoneyCard>
          <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.xs }]}>Monthly Income vs Expenses</Text>
          <ExpenseChart
            dual
            data={monthly.slice(-12).map((m) => ({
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

        {/* Savings Trend */}
        <MoneyCard>
          <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.xs }]}>Monthly Savings Trend</Text>
          <ExpenseChart
            data={monthly.slice(-12).map((m) => ({
              key: m.month,
              label: m.label.split(' ')[0],
              valueMinor: Math.max(0, m.netSavingsMinor),
              tooltipTitle: `${m.month} (${m.savingsRate}%)`,
            }))}
            currency={currency}
            primaryColor={colors.accent}
            primaryLabel="Net Savings"
          />
        </MoneyCard>

        {/* Yearly Summary */}
        <MoneyCard>
          <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.xs }]}>Yearly Expenses</Text>
          <ExpenseChart
            data={yearly.map((y) => ({
              key: y.year,
              label: y.year,
              valueMinor: y.expenseMinor,
              tooltipTitle: `${y.year} Net Savings: ${formatMoney(y.netSavingsMinor, { currency })}`,
            }))}
            currency={currency}
            primaryColor={colors.info}
            primaryLabel="Yearly Expense"
          />
        </MoneyCard>

        {/* Category Distribution */}
        <MoneyCard>
          <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.xs }]}>Category Distribution</Text>
          <CategoryDonut items={breakdown} currency={currency} />
        </MoneyCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  row2: { flexDirection: 'row', gap: spacing.xs },
  input: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    fontSize: 14,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  kpi: {
    width: '48.8%',
    flexGrow: 1,
    gap: 2,
  },
});
