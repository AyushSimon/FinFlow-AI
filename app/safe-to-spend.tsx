import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { AnimatedCounter, MoneyCard, PrimaryButton, ScreenHeader } from '../components';
import { useAppStore } from '../store/useAppStore';
import { calculateSafeToSpend } from '../domain/calculations/financial';
import { formatMoney, minorToMajor, parseAmountToMinor } from '../domain/calculations/money';
import { radii, spacing, typography, useTheme } from '../theme';
import { triggerHaptic } from '../services/device/deviceHelpers';

export default function SafeToSpendScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const preferences = useAppStore((s) => s.preferences);
  const selectedMonth = useAppStore((s) => s.selectedMonth);
  const todayStr = useAppStore((s) => s.todayStr);
  const transactions = useAppStore((s) => s.transactions);
  const budgets = useAppStore((s) => s.budgets);
  const recurringExpenses = useAppStore((s) => s.recurringExpenses);
  const updateActivePreferences = useAppStore((s) => s.updateActivePreferences);

  const currency = profile?.currency ?? 'INR';
  const [openingText, setOpeningText] = useState(
    String(minorToMajor(preferences?.safeToSpendOpeningBalanceMinor ?? 0))
  );
  const [bufferText, setBufferText] = useState(
    String(minorToMajor(preferences?.safeToSpendBufferMinor ?? 0))
  );
  const [includeBills, setIncludeBills] = useState(preferences?.safeToSpendIncludeBills ?? true);
  const [includeSavings, setIncludeSavings] = useState(preferences?.safeToSpendIncludeSavingsTarget ?? true);

  const result = useMemo(
    () =>
      calculateSafeToSpend({
        monthKey: selectedMonth,
        todayStr,
        transactions,
        budgets,
        recurringExpenses,
        monthlyIncomeEstimateMinor: profile?.monthlyIncomeMinor ?? 0,
        monthlySavingsTargetMinor: profile?.monthlySavingsTargetMinor ?? 0,
        openingBalanceMinor: parseAmountToMinor(openingText) ?? 0,
        bufferMinor: parseAmountToMinor(bufferText) ?? 0,
        includeBills,
        includeSavingsTarget: includeSavings,
      }),
    [selectedMonth, todayStr, transactions, budgets, recurringExpenses, profile, openingText, bufferText, includeBills, includeSavings]
  );

  const handleSave = async () => {
    await updateActivePreferences({
      safeToSpendOpeningBalanceMinor: Math.max(0, parseAmountToMinor(openingText) ?? 0),
      safeToSpendBufferMinor: Math.max(0, parseAmountToMinor(bufferText) ?? 0),
      safeToSpendIncludeBills: includeBills,
      safeToSpendIncludeSavingsTarget: includeSavings,
    });
    triggerHaptic('success', preferences?.hapticsEnabled ?? true);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader title="Safe-to-Spend" subtitle="Transparent daily spending estimate" />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <MoneyCard style={{ alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.lg }}>
          <View style={[styles.badge, { backgroundColor: colors.infoSoft }]}>
            <ShieldCheck size={14} color={colors.info} />
            <Text style={[typography.micro, { color: colors.info }]}>ESTIMATED DAILY ALLOWANCE</Text>
          </View>
          <AnimatedCounter
            valueMinor={result.dailyAllowanceMinor}
            currency={currency}
            style={[typography.display, { color: colors.text, fontSize: 40 }]}
          />
          <Text style={[typography.caption, { color: colors.muted, textAlign: 'center' }]}>
            {formatMoney(result.remainingSpendableMinor, { currency })} across {result.remainingDays} remaining day
            {result.remainingDays === 1 ? '' : 's'} • Method: {result.method.replace('_', ' ')}
          </Text>
        </MoneyCard>

        <MoneyCard style={{ gap: spacing.xs }}>
          <Text style={[typography.h3, { color: colors.text, marginBottom: 4 }]}>Calculation Breakdown</Text>
          <Row label="Estimated Available Funds" value={formatMoney(result.availableFundsMinor, { currency })} color={colors.accent} />
          <Row label="Remaining Budget Pool" value={formatMoney(result.remainingBudgetMinor, { currency })} color={colors.text} />
          <Row label="Upcoming Unpaid Bills" value={`-${formatMoney(result.upcomingBillsMinor, { currency })}`} color={colors.warning} />
          <Row label="Savings Target Reserve" value={`-${formatMoney(result.savingsReserveMinor, { currency })}`} color={colors.primary} />
          <Row label="Safety Buffer" value={`-${formatMoney(parseAmountToMinor(bufferText) ?? 0, { currency })}`} color={colors.muted} />
        </MoneyCard>

        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>Adjust Assumptions</Text>

          <View style={{ gap: 4 }}>
            <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
              Opening wallet / account balance ({currency})
            </Text>
            <TextInput
              value={openingText}
              onChangeText={setOpeningText}
              keyboardType="decimal-pad"
              style={[styles.input, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}
            />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
              Extra safety buffer ({currency})
            </Text>
            <TextInput
              value={bufferText}
              onChangeText={setBufferText}
              keyboardType="decimal-pad"
              style={[styles.input, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={[typography.body, { color: colors.text, flex: 1 }]}>Reserve upcoming unpaid bills</Text>
            <Switch value={includeBills} onValueChange={setIncludeBills} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.white} />
          </View>
          <View style={styles.switchRow}>
            <Text style={[typography.body, { color: colors.text, flex: 1 }]}>Reserve monthly savings target</Text>
            <Switch value={includeSavings} onValueChange={setIncludeSavings} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.white} />
          </View>

          <PrimaryButton label="Save Preferences" onPress={handleSave} />
        </MoneyCard>

        {result.missingInfo.length > 0 ? (
          <MoneyCard style={{ gap: spacing.xs, borderColor: `${colors.warning}55` }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AlertCircle size={16} color={colors.warning} />
              <Text style={[typography.captionStrong, { color: colors.warning }]}>Missing Information</Text>
            </View>
            {result.missingInfo.map((m, i) => (
              <Text key={i} style={[typography.caption, { color: colors.textSecondary }]}>• {m}</Text>
            ))}
          </MoneyCard>
        ) : null}

        <MoneyCard style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={16} color={colors.accent} />
            <Text style={[typography.captionStrong, { color: colors.accent }]}>Assumptions & Disclaimer</Text>
          </View>
          {result.assumptions.map((a, i) => (
            <Text key={i} style={[typography.caption, { color: colors.muted }]}>• {a}</Text>
          ))}
        </MoneyCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, color }: { label: string; value: string; color: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.kvRow}>
      <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>{label}</Text>
      <Text style={[typography.amountSm, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 11,
    fontSize: 15,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
