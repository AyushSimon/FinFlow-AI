import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DatabaseBackup, FileSpreadsheet, RotateCcw, ShieldCheck, Trash2, Users } from 'lucide-react-native';
import { MoneyCard, PrimaryButton, ScreenHeader } from '../components';
import { useAppStore } from '../store/useAppStore';
import { CURRENCY_CONFIG, minorToMajor, parseAmountToMinor } from '../domain/calculations/money';
import { radii, spacing, typography, useTheme } from '../theme';
import { ThemeMode } from '../theme/colors';
import { GOOGLE_SIGN_IN_STATUS, LOCAL_AI_MODEL_STATUS } from '../services/optional-integrations/providers';

const CURRENCIES = Object.keys(CURRENCY_CONFIG);
const TIMEZONES = ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York', 'UTC'];

export default function SettingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const profile = useAppStore((s) => s.activeProfile);
  const profiles = useAppStore((s) => s.profiles);
  const preferences = useAppStore((s) => s.preferences);
  const updateActiveProfile = useAppStore((s) => s.updateActiveProfile);
  const updateActivePreferences = useAppStore((s) => s.updateActivePreferences);
  const switchProfile = useAppStore((s) => s.switchProfile);
  const switchToDemo = useAppStore((s) => s.switchToDemo);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const deleteActiveWorkspace = useAppStore((s) => s.deleteActiveWorkspace);

  const [name, setName] = useState(profile?.name ?? '');
  const [incomeText, setIncomeText] = useState(String(minorToMajor(profile?.monthlyIncomeMinor ?? 0)));
  const [targetText, setTargetText] = useState(String(minorToMajor(profile?.monthlySavingsTargetMinor ?? 0)));

  const handleSaveProfile = async () => {
    await updateActiveProfile({
      name: name.trim() || 'My Workspace',
      monthlyIncomeMinor: Math.max(0, parseAmountToMinor(incomeText) ?? 0),
      monthlySavingsTargetMinor: Math.max(0, parseAmountToMinor(targetText) ?? 0),
    });
    Alert.alert('Saved', 'Profile settings updated.');
  };

  const handleDeleteWorkspace = () => {
    Alert.alert(
      'Delete Active Workspace',
      `Permanently delete "${profile?.name}" and all its local transactions, budgets, and goals? Export a backup first if you need to keep them.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Workspace',
          style: 'destructive',
          onPress: async () => {
            await deleteActiveWorkspace();
            const remaining = useAppStore.getState().activeProfile;
            if (!remaining) router.replace('/onboarding');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader title="Settings" subtitle="Local workspace & preferences" />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile */}
        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>Profile</Text>
          <View style={styles.field}>
            <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Display Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={[styles.input, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}
            />
          </View>
          <View style={styles.row2}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Monthly Income</Text>
              <TextInput
                value={incomeText}
                onChangeText={setIncomeText}
                keyboardType="decimal-pad"
                style={[styles.input, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}
              />
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Savings Target</Text>
              <TextInput
                value={targetText}
                onChangeText={setTargetText}
                keyboardType="decimal-pad"
                style={[styles.input, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}
              />
            </View>
          </View>
          <PrimaryButton label="Save Profile" onPress={handleSaveProfile} />
        </MoneyCard>

        {/* Currency & Timezone */}
        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>Currency & Time Zone</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {CURRENCIES.map((c) => {
              const active = profile?.currency === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => updateActiveProfile({ currency: c })}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[typography.captionStrong, { color: active ? colors.white : colors.textSecondary }]}>
                    {CURRENCY_CONFIG[c].symbol.trim()} {c}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {TIMEZONES.map((tz) => {
              const active = profile?.timezone === tz;
              return (
                <Pressable
                  key={tz}
                  onPress={() => updateActiveProfile({ timezone: tz })}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[typography.caption, { color: active ? colors.primary : colors.muted }]}>{tz}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </MoneyCard>

        {/* Theme & Accessibility */}
        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>Appearance & Motion</Text>
          <View style={styles.row2}>
            {(['dark', 'light', 'system'] as ThemeMode[]).map((tm) => {
              const active = (preferences?.themeMode ?? 'dark') === tm;
              return (
                <Pressable
                  key={tm}
                  onPress={() => updateActivePreferences({ themeMode: tm })}
                  style={[
                    styles.chip,
                    {
                      flex: 1,
                      alignItems: 'center',
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[typography.captionStrong, { color: active ? colors.white : colors.textSecondary }]}>
                    {tm.charAt(0).toUpperCase() + tm.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <ToggleRow
            label="Haptic feedback"
            value={preferences?.hapticsEnabled ?? true}
            onChange={(v) => updateActivePreferences({ hapticsEnabled: v })}
          />
          <ToggleRow
            label="Reduced motion"
            value={preferences?.reducedMotion ?? false}
            onChange={(v) => updateActivePreferences({ reducedMotion: v })}
          />
        </MoneyCard>

        {/* Reminders */}
        <MoneyCard style={{ gap: spacing.xs }}>
          <Text style={[typography.h3, { color: colors.text }]}>Local Reminders</Text>
          <ToggleRow
            label="Budget alerts (50 / 80 / 100%)"
            value={preferences?.budgetRemindersEnabled ?? true}
            onChange={(v) => updateActivePreferences({ budgetRemindersEnabled: v })}
          />
          <ToggleRow
            label="Upcoming bill reminders"
            value={preferences?.billRemindersEnabled ?? true}
            onChange={(v) => updateActivePreferences({ billRemindersEnabled: v })}
          />
          <ToggleRow
            label="Weekly backup reminders"
            value={preferences?.backupRemindersEnabled ?? true}
            onChange={(v) => updateActivePreferences({ backupRemindersEnabled: v })}
          />
        </MoneyCard>

        {/* Workspaces & Demo */}
        <MoneyCard style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Users size={18} color={colors.primary} />
            <Text style={[typography.h3, { color: colors.text }]}>Workspaces</Text>
          </View>
          {profiles.map((p) => {
            const active = p.id === profile?.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => switchProfile(p.id)}
                style={[
                  styles.wsRow,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                    borderColor: active ? colors.primary : colors.borderSubtle,
                  },
                ]}
              >
                <Text style={{ fontSize: 18 }}>{p.avatarEmoji ?? '💎'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>{p.name}</Text>
                  <Text style={[typography.micro, { color: colors.muted }]}>
                    {p.workspaceType === 'demo' ? 'Demo (Fictional)' : 'Local Real'} • {p.currency}
                  </Text>
                </View>
                {active ? <Text style={[typography.micro, { color: colors.primary }]}>Active</Text> : null}
              </Pressable>
            );
          })}
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Open Demo"
                variant="secondary"
                size="sm"
                onPress={async () => {
                  await switchToDemo();
                  Alert.alert('Demo Active', 'Viewing separate 12-month fictional INR workspace.');
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Reset Demo"
                variant="secondary"
                size="sm"
                icon={<RotateCcw size={14} color={colors.text} />}
                onPress={async () => {
                  await resetDemo();
                  Alert.alert('Demo Reset', 'Fresh 12-month fictional INR demo data restored.');
                }}
              />
            </View>
          </View>
          <PrimaryButton
            label="Create New Local Workspace"
            variant="ghost"
            size="sm"
            onPress={() => router.push('/onboarding')}
          />
        </MoneyCard>

        {/* Data Actions */}
        <MoneyCard style={{ gap: spacing.xs }}>
          <Text style={[typography.h3, { color: colors.text }]}>Data Management</Text>
          <PrimaryButton
            label="Backup & Restore"
            variant="secondary"
            icon={<DatabaseBackup size={16} color={colors.text} />}
            onPress={() => router.push('/backup')}
          />
          <PrimaryButton
            label="Export Reports (Excel / CSV)"
            variant="secondary"
            icon={<FileSpreadsheet size={16} color={colors.text} />}
            onPress={() => router.push('/reports')}
          />
          <PrimaryButton
            label="Delete Active Workspace"
            variant="danger"
            icon={<Trash2 size={16} color={colors.error} />}
            onPress={handleDeleteWorkspace}
          />
        </MoneyCard>

        {/* Privacy & About */}
        <MoneyCard style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={18} color={colors.accent} />
            <Text style={[typography.h3, { color: colors.text }]}>Privacy & Architecture</Text>
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            • Storage: Your financial data lives in a local SQLite database on this phone.
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            • Zero Bank Credentials: FinFlow never asks for bank logins, UPI PINs, or OTPs.
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            • AI Coach: {LOCAL_AI_MODEL_STATUS.description}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            • Google Sign-In: {GOOGLE_SIGN_IN_STATUS.disclosure}
          </Text>
          <Text style={[typography.caption, { color: colors.muted, marginTop: 4 }]}>
            No advertising trackers. Note: Device-local storage is protected by your phone's OS security; always review security independently before broad public distribution.
          </Text>
          <Text style={[typography.micro, { color: colors.primary, marginTop: spacing.xs }]}>
            FinFlow AI v1.0.0 (Build 1) • Personal Finance Intelligence
          </Text>
        </MoneyCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (val: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.toggleRow}>
      <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  field: { gap: 4 },
  row2: { flexDirection: 'row', gap: spacing.xs },
  input: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 11,
    fontSize: 15,
  },
  chipRow: { gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  wsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
});
