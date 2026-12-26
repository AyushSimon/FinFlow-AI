import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Minus, Plus, RotateCcw } from 'lucide-react-native';
import { ExpenseChart, MoneyCard, ScreenHeader } from '../components';
import { useAppStore } from '../store/useAppStore';
import { calculateCategoryBreakdown, calculateTotalsForMonth } from '../domain/calculations/financial';
import { runWhatIfSimulation } from '../domain/insights/simulator';
import { formatMoney } from '../domain/calculations/money';
import { formatDateDisplay } from '../domain/calculations/dates';
import { radii, spacing, typography, useTheme } from '../theme';

function StepperControl({
  label,
  currentMinor,
  reductionMinor,
  currency,
  stepMinor,
  onChange,
}: {
  label: string;
  currentMinor: number;
  reductionMinor: number;
  currency: string;
  stepMinor: number;
  onChange: (next: number) => void;
}) {
  const { colors } = useTheme();
  const pct = currentMinor > 0 ? Math.min(100, Math.round((reductionMinor / currentMinor) * 100)) : 0;

  return (
    <View style={[styles.controlBox, { borderBottomColor: colors.borderSubtle }]}>
      <View style={styles.controlTop}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>{label}</Text>
          <Text style={[typography.micro, { color: colors.muted }]}>
            Current: {formatMoney(currentMinor, { currency })}
          </Text>
        </View>
        <Text style={[typography.amountSm, { color: reductionMinor > 0 ? colors.accent : colors.muted }]}>
          -{formatMoney(reductionMinor, { currency })}
        </Text>
      </View>

      <View style={[styles.barTrack, { backgroundColor: colors.surfaceAlt }]}>
        <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: colors.accent }]} />
      </View>

      <View style={styles.stepBtns}>
        <Pressable
          onPress={() => onChange(Math.max(0, reductionMinor - stepMinor))}
          style={[styles.stepBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          accessibilityLabel={`Decrease ${label} reduction`}
        >
          <Minus size={16} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => onChange(Math.min(Math.max(currentMinor, stepMinor * 20), reductionMinor + stepMinor))}
          style={[styles.stepBtn, { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` }]}
          accessibilityLabel={`Increase ${label} reduction`}
        >
          <Plus size={16} color={colors.primary} />
        </Pressable>
        <Text style={[typography.micro, { color: colors.muted, marginLeft: 4 }]}>
          {currentMinor > 0 ? `${pct}% reduction` : 'Extra monthly savings'}
        </Text>
      </View>
    </View>
  );
}

export default function SimulatorScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const selectedMonth = useAppStore((s) => s.selectedMonth);
  const todayStr = useAppStore((s) => s.todayStr);
  const goals = useAppStore((s) => s.goals);

  const currency = profile?.currency ?? 'INR';
  const monthTxs = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );
  const totals = useMemo(() => calculateTotalsForMonth(transactions, selectedMonth), [transactions, selectedMonth]);
  const breakdown = useMemo(() => calculateCategoryBreakdown(monthTxs, categories), [monthTxs, categories]);

  const getCatMinor = (name: string) =>
    breakdown.find((b) => b.categoryName.toLowerCase() === name)?.netExpenseMinor ?? 0;

  const foodMinor = getCatMinor('food');
  const shoppingMinor = getCatMinor('shopping');
  const subsMinor = getCatMinor('subscriptions');
  const transportMinor = getCatMinor('transport');
  const trackedSum = foodMinor + shoppingMinor + subsMinor + transportMinor;
  const otherExpenseMinor = Math.max(0, totals.netExpenseMinor - trackedSum);

  const [foodCut, setFoodCut] = useState(Math.min(foodMinor, 150000));
  const [shoppingCut, setShoppingCut] = useState(0);
  const [subsCut, setSubsCut] = useState(0);
  const [transportCut, setTransportCut] = useState(0);
  const [extraSavings, setExtraSavings] = useState(0);

  const activeGoal = useMemo(() => goals.find((g) => !g.isCompleted) ?? null, [goals]);

  const sim = useMemo(
    () =>
      runWhatIfSimulation(
        {
          currentFoodMinor: foodMinor,
          currentShoppingMinor: shoppingMinor,
          currentSubscriptionsMinor: subsMinor,
          currentTransportMinor: transportMinor,
          currentOtherExpenseMinor: otherExpenseMinor,
          currentIncomeMinor: Math.max(totals.incomeMinor, profile?.monthlyIncomeMinor ?? 0),
          foodReductionMinor: foodCut,
          shoppingReductionMinor: shoppingCut,
          subscriptionsReductionMinor: subsCut,
          transportReductionMinor: transportCut,
          extraMonthlySavingsMinor: extraSavings,
        },
        todayStr,
        activeGoal
      ),
    [foodMinor, shoppingMinor, subsMinor, transportMinor, otherExpenseMinor, totals.incomeMinor, profile?.monthlyIncomeMinor, foodCut, shoppingCut, subsCut, transportCut, extraSavings, todayStr, activeGoal]
  );

  const resetAll = () => {
    setFoodCut(0);
    setShoppingCut(0);
    setSubsCut(0);
    setTransportCut(0);
    setExtraSavings(0);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader
        title="What-If Simulator"
        subtitle="Hypothetical scenarios — never changes real records"
        right={
          <Pressable
            onPress={resetAll}
            style={[styles.resetBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
            accessibilityRole="button"
            accessibilityLabel="Reset simulator"
          >
            <RotateCcw size={18} color={colors.textSecondary} />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <MoneyCard style={{ gap: spacing.xs }}>
          <Text style={[typography.micro, { color: colors.accent }]}>ESTIMATED ANNUAL DIFFERENCE</Text>
          <Text style={[typography.display, { color: colors.accent }]}>
            +{formatMoney(sim.annualDifferenceMinor, { currency })}
          </Text>
          <View style={styles.kpiRow}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.micro, { color: colors.muted }]}>Current Savings / mo</Text>
              <Text style={[typography.amount, { color: colors.text }]}>
                {formatMoney(sim.currentMonthlySavingsMinor, { currency })}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.micro, { color: colors.muted }]}>Projected Savings / mo</Text>
              <Text style={[typography.amount, { color: colors.accent }]}>
                {formatMoney(sim.hypotheticalMonthlySavingsMinor, { currency })}
              </Text>
            </View>
          </View>
          {activeGoal ? (
            <View style={[styles.goalNote, { backgroundColor: colors.primarySoft }]}>
              <Text style={[typography.captionStrong, { color: colors.primary }]}>
                Goal impact ({activeGoal.name}):{' '}
                {sim.projectedGoalDate
                  ? `est. completion ${formatDateDisplay(sim.projectedGoalDate)} (~${sim.monthsToGoalHypothetical} mo)`
                  : 'Increase monthly savings to project a date'}
              </Text>
            </View>
          ) : null}
        </MoneyCard>

        <MoneyCard>
          <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.xs }]}>
            Current vs Hypothetical
          </Text>
          <ExpenseChart
            dual
            data={[
              {
                key: 'spend',
                label: 'Spend',
                secondaryMinor: sim.currentTotalExpenseMinor,
                valueMinor: sim.hypotheticalTotalExpenseMinor,
                tooltipTitle: 'Monthly Spending',
              },
              {
                key: 'save',
                label: 'Savings',
                secondaryMinor: Math.max(0, sim.currentMonthlySavingsMinor),
                valueMinor: Math.max(0, sim.hypotheticalMonthlySavingsMinor),
                tooltipTitle: 'Monthly Savings',
              },
            ]}
            currency={currency}
            secondaryColor={colors.primary}
            primaryColor={colors.accent}
            secondaryLabel="Current"
            primaryLabel="Hypothetical"
          />
        </MoneyCard>

        <MoneyCard style={{ gap: spacing.xs }}>
          <Text style={[typography.h3, { color: colors.text }]}>Adjust Monthly Levers</Text>
          <StepperControl
            label="Food spending"
            currentMinor={foodMinor}
            reductionMinor={foodCut}
            currency={currency}
            stepMinor={50000}
            onChange={setFoodCut}
          />
          <StepperControl
            label="Shopping"
            currentMinor={shoppingMinor}
            reductionMinor={shoppingCut}
            currency={currency}
            stepMinor={50000}
            onChange={setShoppingCut}
          />
          <StepperControl
            label="Subscriptions"
            currentMinor={subsMinor}
            reductionMinor={subsCut}
            currency={currency}
            stepMinor={20000}
            onChange={setSubsCut}
          />
          <StepperControl
            label="Transport"
            currentMinor={transportMinor}
            reductionMinor={transportCut}
            currency={currency}
            stepMinor={30000}
            onChange={setTransportCut}
          />
          <StepperControl
            label="Extra monthly savings"
            currentMinor={0}
            reductionMinor={extraSavings}
            currency={currency}
            stepMinor={100000}
            onChange={setExtraSavings}
          />
        </MoneyCard>

        <Text style={[typography.micro, { color: colors.muted, textAlign: 'center' }]}>
          Assumptions: Projections multiply monthly deltas by 12 and do not assume investment returns or compounding.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  resetBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  goalNote: {
    borderRadius: radii.sm,
    padding: spacing.sm,
    marginTop: 4,
  },
  controlBox: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  controlTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barTrack: {
    height: 7,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  stepBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  stepBtn: {
    width: 38,
    height: 36,
    borderRadius: radii.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
