import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { AlertTriangle, CheckCircle2, Download, Upload } from 'lucide-react-native';
import { MoneyCard, PrimaryButton, ScreenHeader } from '../components';
import { useAppStore } from '../store/useAppStore';
import {
  BackupConflictReport,
  BackupValidationResult,
  detectBackupConflicts,
  serializeWorkspaceBackup,
  validateBackupJson,
} from '../database/backup/backupService';
import { exportAndShareBackupFile } from '../services/exports/exportService';
import { getDb } from '../database/repositories/db';
import { formatDateDisplay } from '../domain/calculations/dates';
import { radii, spacing, typography, useTheme } from '../theme';
import { scheduleLocalReminder, triggerHaptic } from '../services/device/deviceHelpers';

export default function BackupScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const preferences = useAppStore((s) => s.preferences);
  const categories = useAppStore((s) => s.categories);
  const transactions = useAppStore((s) => s.transactions);
  const budgets = useAppStore((s) => s.budgets);
  const goals = useAppStore((s) => s.goals);
  const contributions = useAppStore((s) => s.contributions);
  const recurringExpenses = useAppStore((s) => s.recurringExpenses);
  const importBatches = useAppStore((s) => s.importBatches);
  const updateActivePreferences = useAppStore((s) => s.updateActivePreferences);
  const loadWorkspace = useAppStore((s) => s.loadWorkspace);

  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<BackupValidationResult | null>(null);
  const [conflicts, setConflicts] = useState<BackupConflictReport | null>(null);

  const handleExport = async () => {
    if (!profile || !preferences) return;
    setBusy(true);
    try {
      const json = serializeWorkspaceBackup({
        profile,
        preferences,
        categories,
        transactions,
        budgets,
        goals,
        contributions,
        recurringExpenses,
        importBatches,
      });
      await exportAndShareBackupFile(json, profile.name);
      await updateActivePreferences({ lastBackupAt: new Date().toISOString() });
      triggerHaptic('success', preferences.hapticsEnabled);
    } catch (err) {
      Alert.alert('Backup failed', err instanceof Error ? err.message : 'Unable to export backup.');
    } finally {
      setBusy(false);
    }
  };

  const handlePickBackup = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/json', '*/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const content = await FileSystem.readAsStringAsync(res.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const validation = validateBackupJson(content);
      setPreview(validation);
      if (validation.valid && validation.backup) {
        setConflicts(
          detectBackupConflicts(validation.backup, { transactions, goals, budgets })
        );
      } else {
        setConflicts(null);
      }
    } catch (err) {
      Alert.alert('Could not read file', err instanceof Error ? err.message : 'Invalid file selected.');
    }
  };

  const handleRestore = async (mode: 'merge' | 'new_workspace') => {
    if (!preview?.valid || !preview.backup) return;
    const b = preview.backup.data;
    setBusy(true);
    try {
      const db = await getDb();
      const targetProfileId = mode === 'new_workspace' ? `${b.profile.id}_restored_${Date.now().toString(36)}` : b.profile.id;
      const catIdMap = new Map<string, string>();
      const goalIdMap = new Map<string, string>();

      for (const c of b.categories) {
        catIdMap.set(c.id, mode === 'new_workspace' ? `${c.id}_${targetProfileId.slice(-4)}` : c.id);
      }
      for (const g of b.goals) {
        goalIdMap.set(g.id, mode === 'new_workspace' ? `${g.id}_${targetProfileId.slice(-4)}` : g.id);
      }

      await db.withTransactionAsync(async () => {
        const name = mode === 'new_workspace' ? `${b.profile.name} (Restored)` : b.profile.name;
        await db.runAsync(
          `INSERT OR REPLACE INTO profiles (id, name, currency, timezone, monthly_income_minor, monthly_savings_target_minor, workspace_type, avatar_emoji, onboarding_completed, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          targetProfileId, name, b.profile.currency, b.profile.timezone, b.profile.monthlyIncomeMinor,
          b.profile.monthlySavingsTargetMinor, b.profile.workspaceType === 'demo' ? 'demo' : 'real',
          b.profile.avatarEmoji ?? '💎', 1, b.profile.createdAt, new Date().toISOString()
        );

        const prefId = mode === 'new_workspace' ? `pref_${targetProfileId}` : (b.preferences?.id ?? `pref_${targetProfileId}`);
        await db.runAsync(
          `INSERT OR REPLACE INTO user_preferences (id, profile_id, theme_mode, haptics_enabled, reduced_motion, budget_reminders_enabled, backup_reminders_enabled, bill_reminders_enabled, last_backup_at, safe_to_spend_buffer_minor, safe_to_spend_include_bills, safe_to_spend_include_savings_target, safe_to_spend_opening_balance_minor, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          prefId, targetProfileId, b.preferences?.themeMode ?? 'dark',
          b.preferences?.hapticsEnabled ? 1 : 0, b.preferences?.reducedMotion ? 1 : 0,
          b.preferences?.budgetRemindersEnabled ? 1 : 0, b.preferences?.backupRemindersEnabled ? 1 : 0,
          b.preferences?.billRemindersEnabled ? 1 : 0, b.preferences?.lastBackupAt ?? null,
          b.preferences?.safeToSpendBufferMinor ?? 0, b.preferences?.safeToSpendIncludeBills ? 1 : 0,
          b.preferences?.safeToSpendIncludeSavingsTarget ? 1 : 0,
          b.preferences?.safeToSpendOpeningBalanceMinor ?? 0, new Date().toISOString()
        );

        for (const c of b.categories) {
          await db.runAsync(
            `INSERT OR REPLACE INTO categories (id, profile_id, name, icon, color, kind, is_default, sort_order, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            catIdMap.get(c.id) ?? c.id, targetProfileId, c.name, c.icon, c.color, c.kind,
            c.isDefault ? 1 : 0, c.sortOrder, c.createdAt
          );
        }

        for (const tx of b.transactions) {
          await db.runAsync(
            `INSERT OR REPLACE INTO transactions (id, profile_id, amount_minor, currency, type, category_id, merchant, date, time, payment_method, status, notes, import_source, import_batch_id, external_ref, is_card_repayment, linked_transaction_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            mode === 'new_workspace' ? `${tx.id}_${targetProfileId.slice(-4)}` : tx.id,
            targetProfileId, tx.amountMinor, tx.currency, tx.type,
            catIdMap.get(tx.categoryId) ?? tx.categoryId, tx.merchant, tx.date, tx.time,
            tx.paymentMethod, tx.status, tx.notes, tx.importSource, null, tx.externalRef ?? null,
            tx.isCardRepayment ? 1 : 0, null, tx.createdAt, tx.updatedAt
          );
        }

        for (const bg of b.budgets) {
          await db.runAsync(
            `INSERT OR REPLACE INTO budgets (id, profile_id, category_id, month, limit_minor, currency, alert_thresholds, reminder_enabled, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            mode === 'new_workspace' ? `${bg.id}_${targetProfileId.slice(-4)}` : bg.id,
            targetProfileId, catIdMap.get(bg.categoryId) ?? bg.categoryId, bg.month,
            bg.limitMinor, bg.currency, JSON.stringify(bg.alertThresholds ?? [50, 80, 100]),
            bg.reminderEnabled ? 1 : 0, bg.createdAt, bg.updatedAt
          );
        }

        for (const g of b.goals) {
          await db.runAsync(
            `INSERT OR REPLACE INTO savings_goals (id, profile_id, name, icon, target_minor, allocated_minor, currency, target_date, color, notes, is_completed, completed_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            goalIdMap.get(g.id) ?? g.id, targetProfileId, g.name, g.icon, g.targetMinor,
            g.allocatedMinor, g.currency, g.targetDate, g.color, g.notes,
            g.isCompleted ? 1 : 0, g.completedAt ?? null, g.createdAt, g.updatedAt
          );
        }

        for (const gc of b.contributions ?? []) {
          await db.runAsync(
            `INSERT OR REPLACE INTO goal_contributions (id, profile_id, goal_id, amount_minor, date, note, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            mode === 'new_workspace' ? `${gc.id}_${targetProfileId.slice(-4)}` : gc.id,
            targetProfileId, goalIdMap.get(gc.goalId) ?? gc.goalId, gc.amountMinor, gc.date, gc.note, gc.createdAt
          );
        }

        for (const r of b.recurringExpenses ?? []) {
          await db.runAsync(
            `INSERT OR REPLACE INTO recurring_expenses (id, profile_id, name, category_id, estimated_amount_minor, currency, frequency, next_due_date, status, confidence_score, confidence_reason, supporting_transaction_ids, reminder_enabled, notes, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            mode === 'new_workspace' ? `${r.id}_${targetProfileId.slice(-4)}` : r.id,
            targetProfileId, r.name, catIdMap.get(r.categoryId) ?? r.categoryId,
            r.estimatedAmountMinor, r.currency, r.frequency, r.nextDueDate, r.status,
            r.confidenceScore, r.confidenceReason, JSON.stringify(r.supportingTransactionIds ?? []),
            r.reminderEnabled ? 1 : 0, r.notes, r.createdAt, r.updatedAt
          );
        }
      });

      await loadWorkspace(targetProfileId);
      setPreview(null);
      setConflicts(null);
      triggerHaptic('success', preferences?.hapticsEnabled ?? true);
      Alert.alert('Restore Complete', `Restored ${b.transactions.length} transactions successfully.`);
    } catch (err) {
      Alert.alert('Restore Failed', err instanceof Error ? err.message : 'Unable to restore backup.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader title="Backup & Restore" subtitle="Versioned portable workspace JSON" />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.warnBox, { backgroundColor: colors.warningSoft, borderColor: `${colors.warning}44` }]}>
          <AlertTriangle size={18} color={colors.warning} />
          <Text style={[typography.caption, { color: colors.text, flex: 1 }]}>
            Uninstalling FinFlow AI, losing your phone, or device failure may erase local SQLite data. Keep a separate backup file regularly — recovery is not possible without a saved backup.
          </Text>
        </View>

        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>Export Full Workspace Backup</Text>
          <Text style={[typography.caption, { color: colors.muted }]}>
            Last backup:{' '}
            {preferences?.lastBackupAt ? formatDateDisplay(preferences.lastBackupAt.slice(0, 10)) : 'Never backed up'}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Includes {transactions.length} transactions, {categories.length} categories, {budgets.length} budgets, {goals.length} goals, preferences, and import history. (Distinct from Excel reports.)
          </Text>
          <PrimaryButton
            label="Export Backup (.finflow.json)"
            variant="accent"
            loading={busy}
            icon={<Download size={18} color="#072420" />}
            onPress={handleExport}
          />
          <View style={styles.switchRow}>
            <Text style={[typography.body, { color: colors.text, flex: 1 }]}>Backup reminder</Text>
            <Switch
              value={preferences?.backupRemindersEnabled ?? true}
              onValueChange={async (val) => {
                await updateActivePreferences({ backupRemindersEnabled: val });
                if (val) {
                  await scheduleLocalReminder({
                    title: 'FinFlow AI backup check',
                    body: 'Export a fresh workspace backup to keep your financial history safe.',
                    secondsFromNow: 60 * 60 * 24 * 7,
                  });
                }
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>
        </MoneyCard>

        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>Restore From Backup</Text>
          <Text style={[typography.caption, { color: colors.muted }]}>
            Select a `.finflow.json` backup file to validate, preview contents, and review any conflicts before restoring.
          </Text>
          <PrimaryButton
            label="Select Backup File"
            variant="secondary"
            icon={<Upload size={18} color={colors.text} />}
            onPress={handlePickBackup}
          />
        </MoneyCard>

        {preview ? (
          <MoneyCard style={{ gap: spacing.sm, borderColor: preview.valid ? `${colors.accent}66` : `${colors.error}66` }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {preview.valid ? (
                <CheckCircle2 size={18} color={colors.accent} />
              ) : (
                <AlertTriangle size={18} color={colors.error} />
              )}
              <Text style={[typography.h3, { color: preview.valid ? colors.accent : colors.error }]}>
                {preview.valid ? 'Valid Backup File' : 'Validation Failed'}
              </Text>
            </View>

            {preview.errors.map((e, i) => (
              <Text key={i} style={[typography.caption, { color: colors.error }]}>• {e}</Text>
            ))}
            {preview.warnings.map((w, i) => (
              <Text key={i} style={[typography.caption, { color: colors.warning }]}>• {w}</Text>
            ))}

            {preview.summary ? (
              <View style={[styles.summaryBox, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[typography.captionStrong, { color: colors.text }]}>
                  Workspace: {preview.summary.profileName} ({preview.summary.currency})
                </Text>
                <Text style={[typography.micro, { color: colors.muted }]}>
                  Exported: {preview.summary.exportedAt.slice(0, 10)}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                  {preview.summary.transactionCount} transactions • {preview.summary.categoryCount} categories •{' '}
                  {preview.summary.budgetCount} budgets • {preview.summary.goalCount} goals
                </Text>
              </View>
            ) : null}

            {conflicts ? (
              <Text style={[typography.micro, { color: colors.muted }]}>
                Conflict check: {conflicts.overlappingTransactionIds} matching tx IDs, {conflicts.overlappingGoalIds} goals, {conflicts.overlappingBudgetKeys} budgets already exist on device.
              </Text>
            ) : null}

            {preview.valid ? (
              <View style={{ gap: spacing.xs }}>
                <PrimaryButton
                  label="Restore as Separate Workspace (Safe)"
                  variant="accent"
                  loading={busy}
                  onPress={() => handleRestore('new_workspace')}
                />
                <PrimaryButton
                  label="Merge / Replace Matching IDs"
                  variant="secondary"
                  loading={busy}
                  onPress={() =>
                    Alert.alert(
                      'Confirm Merge',
                      'Matching record IDs in this backup will update existing records. Continue?',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Restore & Merge', onPress: () => handleRestore('merge') },
                      ]
                    )
                  }
                />
              </View>
            ) : null}
          </MoneyCard>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  warnBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  summaryBox: {
    padding: spacing.sm,
    borderRadius: radii.sm,
    gap: 2,
  },
});
