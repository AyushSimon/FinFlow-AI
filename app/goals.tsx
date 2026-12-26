import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Plus, Sprout, Trash2 } from 'lucide-react-native';
import {
  BottomSheet,
  EmptyState,
  GardenPlantSvg,
  GoalCard,
  MoneyCard,
  PrimaryButton,
  ScreenHeader,
} from '../components';
import { useAppStore } from '../store/useAppStore';
import { GoalIconType, SavingsGoal } from '../domain/types';
import { calculateGoalAllocationSummary, calculateTotals } from '../domain/calculations/financial';
import { formatMoney, parseAmountToMinor } from '../domain/calculations/money';
import { addDays, formatDateDisplay } from '../domain/calculations/dates';
import { generateId } from '../domain/calculations/id';
import { radii, spacing, typography, useTheme } from '../theme';
import { triggerHaptic } from '../services/device/deviceHelpers';

const GOAL_PRESETS: { icon: GoalIconType; label: string; color: string }[] = [
  { icon: 'emergency', label: 'Emergency', color: '#36D6B1' },
  { icon: 'laptop', label: 'Laptop', color: '#7C5CFC' },
  { icon: 'travel', label: 'Travel', color: '#5AA9FF' },
  { icon: 'education', label: 'Education', color: '#4CD4E8' },
  { icon: 'phone', label: 'Phone', color: '#FFB454' },
  { icon: 'custom', label: 'Custom', color: '#B68AFF' },
];

export default function GoalsScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const transactions = useAppStore((s) => s.transactions);
  const goals = useAppStore((s) => s.goals);
  const contributions = useAppStore((s) => s.contributions);
  const todayStr = useAppStore((s) => s.todayStr);
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);
  const saveGoal = useAppStore((s) => s.saveGoal);
  const removeGoal = useAppStore((s) => s.removeGoal);
  const contributeToGoal = useAppStore((s) => s.contributeToGoal);

  const currency = profile?.currency ?? 'INR';
  const cumulativeTotals = useMemo(() => calculateTotals(transactions), [transactions]);
  const summary = useMemo(
    () => calculateGoalAllocationSummary(goals, Math.max(0, cumulativeTotals.netSavingsMinor)),
    [goals, cumulativeTotals.netSavingsMinor]
  );

  // Create/Edit goal sheet
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [targetText, setTargetText] = useState('');
  const [targetDate, setTargetDate] = useState(addDays(todayStr, 180));
  const [preset, setPreset] = useState(GOAL_PRESETS[0]);

  // Contribute/Manage sheet
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [contribText, setContribText] = useState('');
  const [contribNote, setContribNote] = useState('');
  const [isWithdrawal, setIsWithdrawal] = useState(false);

  // Celebration overlay
  const [celebrateName, setCelebrateName] = useState<string | null>(null);

  const handleCreateGoal = async () => {
    if (!profile) return;
    const targetMinor = parseAmountToMinor(targetText);
    if (!name.trim() || !targetMinor || targetMinor <= 0) {
      Alert.alert('Check fields', 'Enter a goal name and a positive target amount.');
      return;
    }
    const now = new Date().toISOString();
    await saveGoal({
      id: generateId('goal'),
      profileId: profile.id,
      name: name.trim(),
      icon: preset.icon,
      targetMinor,
      allocatedMinor: 0,
      currency,
      targetDate: /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? targetDate : addDays(todayStr, 180),
      color: preset.color,
      notes: '',
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    });
    triggerHaptic('success', hapticsEnabled);
    setCreateOpen(false);
    setName('');
    setTargetText('');
  };

  const handleContribution = async () => {
    if (!selectedGoal) return;
    const amt = parseAmountToMinor(contribText);
    if (!amt || amt <= 0) {
      Alert.alert('Invalid amount', 'Enter an amount greater than 0.');
      return;
    }
    if (isWithdrawal && amt > selectedGoal.allocatedMinor) {
      Alert.alert('Insufficient allocation', 'Cannot withdraw more than allocated to this goal.');
      return;
    }
    const signed = isWithdrawal ? -amt : amt;
    const { goalCompletedNow } = await contributeToGoal(
      selectedGoal.id,
      signed,
      todayStr,
      contribNote.trim() || (isWithdrawal ? 'Withdrawal' : 'Contribution')
    );
    setContribText('');
    setContribNote('');
    setSelectedGoal(null);

    if (goalCompletedNow) {
      triggerHaptic('success', hapticsEnabled);
      setCelebrateName(selectedGoal.name);
      setTimeout(() => setCelebrateName(null), 2600);
    } else {
      triggerHaptic('light', hapticsEnabled);
    }
  };

  const handleDeleteGoal = (goal: SavingsGoal) => {
    Alert.alert('Delete Goal', `Remove "${goal.name}" and its contribution history?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await removeGoal(goal.id);
          setSelectedGoal(null);
        },
      },
    ]);
  };

  const goalHistory = useMemo(() => {
    if (!selectedGoal) return [];
    return contributions.filter((c) => c.goalId === selectedGoal.id);
  }, [selectedGoal, contributions]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader
        title="Savings Garden"
        subtitle="Watch your goals grow — separate from expenses"
        right={
          <Pressable
            onPress={() => setCreateOpen(true)}
            style={[styles.addIcon, { backgroundColor: colors.accent }]}
            accessibilityRole="button"
            accessibilityLabel="Create savings goal"
          >
            <Plus size={20} color="#072420" />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Garden Summary */}
        <MoneyCard>
          <View style={styles.summaryRow}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.micro, { color: colors.muted }]}>TOTAL ALLOCATED</Text>
              <Text style={[typography.amountLg, { color: colors.accent }]}>
                {formatMoney(summary.totalAllocatedMinor, { currency })}
              </Text>
              <Text style={[typography.micro, { color: colors.muted }]}>
                of {formatMoney(summary.totalTargetMinor, { currency })} ({summary.overallProgress}%)
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[typography.micro, { color: colors.muted }]}>UNALLOCATED SURPLUS</Text>
              <Text style={[typography.amount, { color: colors.text }]}>
                {formatMoney(summary.unallocatedSavingsMinor, { currency })}
              </Text>
              <Text style={[typography.micro, { color: colors.muted }]}>Never double-counted</Text>
            </View>
          </View>
        </MoneyCard>

        {goals.length === 0 ? (
          <EmptyState
            icon={<Sprout size={28} color={colors.accent} />}
            title="Plant your first savings goal"
            description="Create goals for an Emergency Fund, Laptop, Travel, or Education. Each contribution helps your plant grow."
            actionLabel="Create Goal"
            onAction={() => setCreateOpen(true)}
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {goals.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                onPress={() => {
                  setSelectedGoal(g);
                  setIsWithdrawal(false);
                }}
                onContribute={() => {
                  setSelectedGoal(g);
                  setIsWithdrawal(false);
                }}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Subtle Goal Completion Celebration */}
      {celebrateName ? (
        <Animated.View
          entering={FadeIn.duration(250)}
          exiting={FadeOut.duration(350)}
          style={[styles.celebration, { backgroundColor: colors.backgroundElevated, borderColor: colors.accent }]}
        >
          <GardenPlantSvg progress={1} color={colors.accent} size={86} />
          <Text style={[typography.h2, { color: colors.accent }]}>Goal in Full Bloom! 🎉</Text>
          <Text style={[typography.body, { color: colors.text, textAlign: 'center' }]}>
            You completed "{celebrateName}". Amazing consistency!
          </Text>
        </Animated.View>
      ) : null}

      {/* Create Goal Sheet */}
      <BottomSheet visible={createOpen} onClose={() => setCreateOpen(false)} title="Plant New Goal">
        <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Goal Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {GOAL_PRESETS.map((p) => {
            const active = preset.icon === p.icon;
            return (
              <Pressable
                key={p.icon}
                onPress={() => {
                  setPreset(p);
                  if (!name) setName(p.label === 'Custom' ? '' : `${p.label} Fund`);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? `${p.color}28` : colors.surface,
                    borderColor: active ? p.color : colors.borderSubtle,
                  },
                ]}
              >
                <Text style={[typography.captionStrong, { color: active ? colors.text : colors.muted }]}>
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Goal name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Emergency Fund"
          placeholderTextColor={colors.muted}
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
        />

        <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Target amount ({currency})</Text>
        <TextInput
          value={targetText}
          onChangeText={setTargetText}
          placeholder="e.g. 100000"
          placeholderTextColor={colors.muted}
          keyboardType="decimal-pad"
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
        />

        <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Target date (YYYY-MM-DD)</Text>
        <TextInput
          value={targetDate}
          onChangeText={setTargetDate}
          placeholder="2027-06-30"
          placeholderTextColor={colors.muted}
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
        />

        <PrimaryButton label="Plant Goal" variant="accent" size="lg" onPress={handleCreateGoal} />
      </BottomSheet>

      {/* Contribute / Withdraw / History Sheet */}
      <BottomSheet
        visible={Boolean(selectedGoal)}
        onClose={() => setSelectedGoal(null)}
        title={selectedGoal?.name ?? 'Goal'}
        subtitle={
          selectedGoal
            ? `${formatMoney(selectedGoal.allocatedMinor, { currency })} / ${formatMoney(selectedGoal.targetMinor, { currency })}`
            : ''
        }
      >
        {selectedGoal ? (
          <>
            <View style={{ alignItems: 'center', paddingVertical: spacing.xs }}>
              <GardenPlantSvg
                progress={selectedGoal.targetMinor > 0 ? selectedGoal.allocatedMinor / selectedGoal.targetMinor : 0}
                color={selectedGoal.color}
                size={92}
              />
            </View>

            <View style={[styles.modeRow, { backgroundColor: colors.surfaceAlt }]}>
              <Pressable
                onPress={() => setIsWithdrawal(false)}
                style={[styles.modeTab, !isWithdrawal && { backgroundColor: colors.accent }]}
              >
                <Text style={[typography.captionStrong, { color: !isWithdrawal ? '#072420' : colors.muted }]}>
                  Add Savings
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setIsWithdrawal(true)}
                style={[styles.modeTab, isWithdrawal && { backgroundColor: colors.warning }]}
              >
                <Text style={[typography.captionStrong, { color: isWithdrawal ? '#231600' : colors.muted }]}>
                  Withdraw
                </Text>
              </Pressable>
            </View>

            <TextInput
              value={contribText}
              onChangeText={setContribText}
              placeholder={`Amount (${currency})`}
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
            />
            <TextInput
              value={contribNote}
              onChangeText={setContribNote}
              placeholder="Note (optional)"
              placeholderTextColor={colors.muted}
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
            />

            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              <Pressable
                onPress={() => handleDeleteGoal(selectedGoal)}
                style={[styles.delBtn, { backgroundColor: colors.errorSoft, borderColor: `${colors.error}44` }]}
                accessibilityRole="button"
                accessibilityLabel="Delete goal"
              >
                <Trash2 size={20} color={colors.error} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label={isWithdrawal ? 'Record Withdrawal' : 'Water Goal'}
                  variant={isWithdrawal ? 'secondary' : 'accent'}
                  onPress={handleContribution}
                />
              </View>
            </View>

            <Text style={[typography.captionStrong, { color: colors.textSecondary, marginTop: spacing.xs }]}>
              Contribution History ({goalHistory.length})
            </Text>
            {goalHistory.length === 0 ? (
              <Text style={[typography.caption, { color: colors.muted }]}>No entries yet.</Text>
            ) : (
              goalHistory.map((h) => (
                <View key={h.id} style={[styles.histRow, { borderBottomColor: colors.borderSubtle }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.captionStrong, { color: colors.text }]}>{h.note || 'Allocation'}</Text>
                    <Text style={[typography.micro, { color: colors.muted }]}>{formatDateDisplay(h.date)}</Text>
                  </View>
                  <Text style={[typography.amountSm, { color: h.amountMinor >= 0 ? colors.accent : colors.warning }]}>
                    {h.amountMinor >= 0 ? '+' : ''}
                    {formatMoney(h.amountMinor, { currency })}
                  </Text>
                </View>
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
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  chipRow: { gap: spacing.xs },
  chip: {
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
    fontSize: 15,
  },
  modeRow: {
    flexDirection: 'row',
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  delBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  celebration: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    top: '32%',
    borderRadius: radii.xl,
    borderWidth: 2,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
    elevation: 12,
  },
});
