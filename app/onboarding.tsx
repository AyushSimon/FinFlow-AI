import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeInRight } from 'react-native-reanimated';
import {
  PieChart,
  ShieldCheck,
  Sparkles,
  Sprout,
  Wallet,
  ChevronRight,
  Info,
} from 'lucide-react-native';
import { PrimaryButton } from '../components';
import { useAppStore } from '../store/useAppStore';
import { parseAmountToMinor, CURRENCY_CONFIG } from '../domain/calculations/money';
import { radii, spacing, typography, useTheme } from '../theme';
import { GOOGLE_SIGN_IN_STATUS } from '../services/optional-integrations/providers';
import { ThemeMode } from '../theme/colors';

const SLIDES = [
  {
    key: 'track',
    title: 'Track your money',
    description: 'Log UPI, cash, card, and bank transactions in seconds with integer-accurate INR tracking — 100% offline.',
    Icon: Wallet,
    color: '#7C5CFC',
  },
  {
    key: 'understand',
    title: 'Understand spending',
    description: 'Interactive heatmaps, monthly cash flow charts, and Smart Expense Inbox imports from your CSV or Excel statements.',
    Icon: PieChart,
    color: '#5AA9FF',
  },
  {
    key: 'grow',
    title: 'Grow your savings',
    description: 'Set mindful category budgets and watch your Savings Garden plants bloom as you allocate reserves toward real goals.',
    Icon: Sprout,
    color: '#36D6B1',
  },
  {
    key: 'insights',
    title: 'Get financial insights',
    description: 'Ask the deterministic offline AI Finance Coach anything about your spending, subscriptions, and What-If scenarios.',
    Icon: Sparkles,
    color: '#FFB454',
  },
];

const CURRENCIES = Object.keys(CURRENCY_CONFIG);
const TIMEZONES = ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York', 'UTC'];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const createWorkspace = useAppStore((s) => s.createWorkspace);
  const switchToDemo = useAppStore((s) => s.switchToDemo);

  const [step, setStep] = useState<'slides' | 'setup'>('slides');
  const [slideIdx, setSlideIdx] = useState(0);

  // Setup fields
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [incomeText, setIncomeText] = useState('');
  const [targetText, setTargetText] = useState('');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [busy, setBusy] = useState(false);

  const currentSlide = SLIDES[slideIdx];
  const SlideIcon = currentSlide.Icon;

  const handleStartLocal = async () => {
    setBusy(true);
    try {
      const incomeMinor = incomeText.trim() ? parseAmountToMinor(incomeText) ?? 0 : 0;
      const targetMinor = targetText.trim() ? parseAmountToMinor(targetText) ?? 0 : 0;
      await createWorkspace({
        name: name.trim() || 'My FinFlow',
        currency,
        timezone,
        monthlyIncomeMinor: Math.max(0, incomeMinor),
        monthlySavingsTargetMinor: Math.max(0, targetMinor),
        themeMode,
      });
      router.replace('/(tabs)');
    } finally {
      setBusy(false);
    }
  };

  const handleExploreDemo = async () => {
    setBusy(true);
    try {
      await switchToDemo();
      router.replace('/(tabs)');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleInfo = () => {
    Alert.alert(
      'Optional Google Sign-In',
      `${GOOGLE_SIGN_IN_STATUS.reason}\n\n${GOOGLE_SIGN_IN_STATUS.disclosure}\n\nYou can use every core feature locally without an account.`,
      [{ text: 'Got it' }]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      {step === 'slides' ? (
        <View style={styles.slideContainer}>
          <View style={styles.topSkipRow}>
            <Text style={[typography.captionStrong, { color: colors.primary }]}>FinFlow AI</Text>
            <Pressable
              onPress={() => setStep('setup')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Skip intro"
            >
              <Text style={[typography.captionStrong, { color: colors.muted }]}>Skip</Text>
            </Pressable>
          </View>

          <Animated.View key={currentSlide.key} entering={FadeInRight.duration(300)} style={styles.slideCenter}>
            <View
              style={[
                styles.heroCircle,
                {
                  backgroundColor: `${currentSlide.color}20`,
                  borderColor: `${currentSlide.color}4D`,
                },
              ]}
            >
              <SlideIcon size={64} color={currentSlide.color} strokeWidth={1.8} />
            </View>
            <Text style={[typography.display, { color: colors.text, textAlign: 'center', marginTop: spacing.lg }]}>
              {currentSlide.title}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm, maxWidth: 320 },
              ]}
            >
              {currentSlide.description}
            </Text>
          </Animated.View>

          <View style={styles.bottomArea}>
            <View style={styles.dotsRow}>
              {SLIDES.map((s, idx) => (
                <View
                  key={s.key}
                  style={[
                    styles.dot,
                    {
                      width: idx === slideIdx ? 26 : 8,
                      backgroundColor: idx === slideIdx ? colors.primary : colors.border,
                    },
                  ]}
                />
              ))}
            </View>

            <PrimaryButton
              label={slideIdx < SLIDES.length - 1 ? 'Continue' : 'Set Up Workspace'}
              size="lg"
              icon={<ChevronRight size={18} color={colors.white} />}
              onPress={() => {
                if (slideIdx < SLIDES.length - 1) setSlideIdx(slideIdx + 1);
                else setStep('setup');
              }}
            />
            <PrimaryButton
              label="Explore Demo (12 Months INR)"
              variant="secondary"
              loading={busy}
              onPress={handleExploreDemo}
            />
          </View>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.setupScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={{ gap: 4 }}>
              <Text style={[typography.h1, { color: colors.text }]}>Create local workspace</Text>
              <Text style={[typography.body, { color: colors.muted }]}>
                All records stay privately on your phone. Optional fields can be skipped.
              </Text>
            </View>

            <View style={[styles.privacyBanner, { backgroundColor: colors.accentSoft, borderColor: `${colors.accent}44` }]}>
              <ShieldCheck size={18} color={colors.accent} />
              <Text style={[typography.caption, { color: colors.text, flex: 1 }]}>
                No bank login, UPI PIN, or paid subscription required. Works offline.
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Preferred name (optional)</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Priya"
                placeholderTextColor={colors.muted}
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Currency</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {CURRENCIES.map((c) => {
                  const active = currency === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCurrency(c)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.surface,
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
            </View>

            <View style={styles.field}>
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Time zone</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {TIMEZONES.map((tz) => {
                  const active = timezone === tz;
                  return (
                    <Pressable
                      key={tz}
                      onPress={() => setTimezone(tz)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primarySoft : colors.surface,
                          borderColor: active ? colors.primary : colors.borderSubtle,
                        },
                      ]}
                    >
                      <Text style={[typography.caption, { color: active ? colors.primary : colors.muted }]}>
                        {tz}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.row2}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Monthly income (opt.)</Text>
                <TextInput
                  value={incomeText}
                  onChangeText={setIncomeText}
                  placeholder="e.g. 85000"
                  placeholderTextColor={colors.muted}
                  keyboardType="decimal-pad"
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                />
              </View>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Savings target (opt.)</Text>
                <TextInput
                  value={targetText}
                  onChangeText={setTargetText}
                  placeholder="e.g. 20000"
                  placeholderTextColor={colors.muted}
                  keyboardType="decimal-pad"
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Theme preference</Text>
              <View style={styles.chipRow}>
                {(['dark', 'light', 'system'] as ThemeMode[]).map((tm) => {
                  const active = themeMode === tm;
                  return (
                    <Pressable
                      key={tm}
                      onPress={() => setThemeMode(tm)}
                      style={[
                        styles.chip,
                        {
                          flex: 1,
                          alignItems: 'center',
                          backgroundColor: active ? colors.primary : colors.surface,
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
            </View>

            <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
              <PrimaryButton label="Continue Locally" size="lg" loading={busy} onPress={handleStartLocal} />
              <PrimaryButton
                label="Explore Demo Workspace"
                variant="accent"
                loading={busy}
                onPress={handleExploreDemo}
              />
              <Pressable onPress={handleGoogleInfo} style={styles.googleNote} accessibilityRole="button">
                <Info size={14} color={colors.muted} />
                <Text style={[typography.micro, { color: colors.muted, flex: 1 }]}>
                  Optional Google Sign-In (identity only — does not connect Google Pay or retrieve bank transactions)
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  slideContainer: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    justifyContent: 'space-between',
  },
  topSkipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slideCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  heroCircle: {
    width: 148,
    height: 148,
    borderRadius: 48,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomArea: {
    gap: spacing.sm,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  setupScroll: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  field: {
    gap: 6,
  },
  row2: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 12,
    fontSize: 15,
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  googleNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
});
