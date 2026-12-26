import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Check, Radar, RefreshCw, Trash2, X } from 'lucide-react-native';
import { EmptyState, MoneyCard, PrimaryButton, ScreenHeader } from '../components';
import { useAppStore } from '../store/useAppStore';
import { estimateMonthlyEquivalentMinor } from '../domain/recurring/detector';
import { formatMoney } from '../domain/calculations/money';
import { formatDateDisplay } from '../domain/calculations/dates';
import { radii, spacing, typography, useTheme } from '../theme';
import { scheduleLocalReminder, triggerHaptic } from '../services/device/deviceHelpers';

export default function SubscriptionsScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const recurring = useAppStore((s) => s.recurringExpenses);
  const refreshRecurringSuggestions = useAppStore((s) => s.refreshRecurringSuggestions);
  const saveRecurring = useAppStore((s) => s.saveRecurring);
  const removeRecurring = useAppStore((s) => s.removeRecurring);
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);

  const [scanning, setScanning] = useState(false);
  const currency = profile?.currency ?? 'INR';

  const confirmed = useMemo(() => recurring.filter((r) => r.status === 'confirmed'), [recurring]);
  const suggested = useMemo(() => recurring.filter((r) => r.status === 'suggested'), [recurring]);

  const monthlyEquivalent = useMemo(
    () =>
      confirmed.reduce(
        (sum, r) => sum + estimateMonthlyEquivalentMinor(r.estimatedAmountMinor, r.frequency),
        0
      ),
    [confirmed]
  );

  const handleScan = async () => {
    setScanning(true);
    try {
      const added = await refreshRecurringSuggestions();
      triggerHaptic('success', hapticsEnabled);
      Alert.alert(
        'Scan complete',
        added > 0
          ? `Found ${added} new possible recurring expense(s) from your local history.`
          : 'No new recurring patterns detected right now.'
      );
    } finally {
      setScanning(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader
        title="Subscription Radar"
        subtitle="Detects repeated payments locally"
        right={
          <Pressable
            onPress={handleScan}
            style={[styles.scanBtn, { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` }]}
            accessibilityRole="button"
            accessibilityLabel="Scan transactions for subscriptions"
          >
            <RefreshCw size={18} color={colors.primary} />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <MoneyCard style={{ gap: 6 }}>
          <Text style={[typography.micro, { color: colors.muted }]}>ESTIMATED MONTHLY RECURRING TOTAL</Text>
          <Text style={[typography.display, { color: colors.warning }]}>
            {formatMoney(monthlyEquivalent, { currency })}
          </Text>
          <Text style={[typography.caption, { color: colors.muted }]}>
            ~{formatMoney(monthlyEquivalent * 12, { currency })}/year across {confirmed.length} confirmed item
            {confirmed.length === 1 ? '' : 's'}. FinFlow never cancels subscriptions on your behalf.
          </Text>
          <View style={{ marginTop: 4 }}>
            <PrimaryButton
              label={scanning ? 'Scanning...' : 'Scan Transaction History'}
              variant="secondary"
              loading={scanning}
              icon={<Radar size={16} color={colors.text} />}
              onPress={handleScan}
            />
          </View>
        </MoneyCard>

        {/* Suggestions */}
        {suggested.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <Text style={[typography.micro, { color: colors.primary, textTransform: 'uppercase', marginLeft: 4 }]}>
              Suggested Patterns ({suggested.length})
            </Text>
            {suggested.map((item) => (
              <MoneyCard key={item.id} style={{ gap: spacing.xs }}>
                <View style={styles.rowTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyStrong, { color: colors.text }]}>{item.name}</Text>
                    <Text style={[typography.micro, { color: colors.muted }]}>
                      {item.frequency} • Next est. {formatDateDisplay(item.nextDueDate)} • {item.confidenceScore}% match
                    </Text>
                  </View>
                  <Text style={[typography.amount, { color: colors.warning }]}>
                    {formatMoney(item.estimatedAmountMinor, { currency })}
                  </Text>
                </View>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {item.confidenceReason}
                </Text>
                <View style={styles.actions}>
                  <Pressable
                    onPress={async () => {
                      await saveRecurring({ ...item, status: 'confirmed', updatedAt: new Date().toISOString() });
                      triggerHaptic('success', hapticsEnabled);
                    }}
                    style={[styles.pillBtn, { backgroundColor: colors.accentSoft, borderColor: `${colors.accent}44` }]}
                  >
                    <Check size={14} color={colors.accent} />
                    <Text style={[typography.captionStrong, { color: colors.accent }]}>Confirm</Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      await saveRecurring({ ...item, status: 'dismissed', updatedAt: new Date().toISOString() });
                    }}
                    style={[styles.pillBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                  >
                    <X size={14} color={colors.muted} />
                    <Text style={[typography.captionStrong, { color: colors.muted }]}>Dismiss</Text>
                  </Pressable>
                </View>
              </MoneyCard>
            ))}
          </View>
        ) : null}

        {/* Confirmed */}
        <View style={{ gap: spacing.xs }}>
          <Text style={[typography.micro, { color: colors.accent, textTransform: 'uppercase', marginLeft: 4 }]}>
            Confirmed Recurring ({confirmed.length})
          </Text>
          {confirmed.length === 0 ? (
            <EmptyState
              icon={<Radar size={26} color={colors.warning} />}
              title="No confirmed subscriptions yet"
              description="Tap Scan Transaction History above to detect repeated monthly bills, OTT plans, or memberships."
            />
          ) : (
            confirmed.map((item) => (
              <MoneyCard key={item.id} style={{ gap: spacing.xs }}>
                <View style={styles.rowTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyStrong, { color: colors.text }]}>{item.name}</Text>
                    <Text style={[typography.micro, { color: colors.muted }]}>
                      {item.frequency} • Next due {formatDateDisplay(item.nextDueDate)}
                    </Text>
                  </View>
                  <Text style={[typography.amount, { color: colors.text }]}>
                    {formatMoney(item.estimatedAmountMinor, { currency })}
                  </Text>
                </View>
                <View style={styles.actions}>
                  <Pressable
                    onPress={async () => {
                      const nextVal = !item.reminderEnabled;
                      await saveRecurring({ ...item, reminderEnabled: nextVal, updatedAt: new Date().toISOString() });
                      if (nextVal) {
                        await scheduleLocalReminder({
                          title: `Upcoming bill: ${item.name}`,
                          body: `Estimated ${formatMoney(item.estimatedAmountMinor, { currency })} due around ${formatDateDisplay(item.nextDueDate)}.`,
                          secondsFromNow: 60 * 60 * 24,
                        });
                      }
                      triggerHaptic('light', hapticsEnabled);
                    }}
                    style={[
                      styles.pillBtn,
                      {
                        backgroundColor: item.reminderEnabled ? colors.primarySoft : colors.surfaceAlt,
                        borderColor: item.reminderEnabled ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Bell size={14} color={item.reminderEnabled ? colors.primary : colors.muted} />
                    <Text style={[typography.micro, { color: item.reminderEnabled ? colors.primary : colors.muted }]}>
                      {item.reminderEnabled ? 'Reminder On' : 'Set Reminder'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      Alert.alert('Remove recurring item', `Delete "${item.name}" from Subscription Radar?`, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: () => removeRecurring(item.id) },
                      ])
                    }
                    style={[styles.pillBtn, { backgroundColor: colors.errorSoft, borderColor: `${colors.error}44` }]}
                  >
                    <Trash2 size={14} color={colors.error} />
                    <Text style={[typography.micro, { color: colors.error }]}>Remove</Text>
                  </Pressable>
                </View>
              </MoneyCard>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  scanBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: 4,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
});
