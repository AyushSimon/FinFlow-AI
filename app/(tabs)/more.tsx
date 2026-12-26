import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  BarChart3,
  ChevronRight,
  DatabaseBackup,
  Newspaper,
  Radar,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  Target,
  UploadCloud,
} from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import { radii, spacing, typography, useTheme } from '../../theme';

interface MenuItem {
  title: string;
  subtitle: string;
  route: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  color: string;
}

const SECTIONS: { heading: string; items: MenuItem[] }[] = [
  {
    heading: 'Planning & Growth',
    items: [
      { title: 'Budgets', subtitle: 'Monthly category limits & 50/80/100% alerts', route: '/budgets', Icon: Target, color: '#7C5CFC' },
      { title: 'Savings Goals', subtitle: 'Savings Garden with growing goal plants', route: '/goals', Icon: Sprout, color: '#36D6B1' },
      { title: 'Safe-to-Spend', subtitle: 'Daily spending allowance & assumptions', route: '/safe-to-spend', Icon: ShieldCheck, color: '#5AA9FF' },
      { title: 'What-If Simulator', subtitle: 'Model spending cuts & goal dates', route: '/simulator', Icon: SlidersHorizontal, color: '#B68AFF' },
    ],
  },
  {
    heading: 'Intelligence & Tracking',
    items: [
      { title: 'Reports & Excel', subtitle: 'Charts, 8-sheet XLSX & CSV exports', route: '/reports', Icon: BarChart3, color: '#36D6B1' },
      { title: 'Subscription Radar', subtitle: 'Detect recurring bills & renewal reminders', route: '/subscriptions', Icon: Radar, color: '#FFB454' },
      { title: 'Import Center', subtitle: 'Smart Expense Inbox for GPay, CSV & Excel', route: '/import-center', Icon: UploadCloud, color: '#7C5CFC' },
      { title: 'India News Hub', subtitle: 'PIB, RBI & finance RSS + Why It Matters', route: '/news', Icon: Newspaper, color: '#5AA9FF' },
    ],
  },
  {
    heading: 'Data & System',
    items: [
      { title: 'Backup & Restore', subtitle: 'Portable versioned backup & conflict preview', route: '/backup', Icon: DatabaseBackup, color: '#FFB454' },
      { title: 'Settings', subtitle: 'Profile, currency, theme, privacy & reset', route: '/settings', Icon: Settings, color: '#A2ADC1' },
    ],
  },
];

export default function MoreScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const profile = useAppStore((s) => s.activeProfile);
  const transactions = useAppStore((s) => s.transactions);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[typography.h1, { color: colors.text }]}>More</Text>

        {/* Active Workspace Summary Card */}
        <Pressable
          onPress={() => router.push('/settings')}
          style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          accessibilityRole="button"
        >
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Text style={{ fontSize: 22 }}>{profile?.avatarEmoji ?? '💎'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.title, { color: colors.text }]}>{profile?.name ?? 'My Workspace'}</Text>
            <Text style={[typography.caption, { color: colors.muted }]}>
              {profile?.workspaceType === 'demo' ? 'Demo Workspace (Fictional)' : 'Local SQLite Workspace'} • {transactions.length} entries
            </Text>
          </View>
          <ChevronRight size={20} color={colors.muted} />
        </Pressable>

        {SECTIONS.map((sec) => (
          <View key={sec.heading} style={styles.section}>
            <Text style={[typography.micro, { color: colors.muted, textTransform: 'uppercase', marginLeft: 4 }]}>
              {sec.heading}
            </Text>
            <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              {sec.items.map((item, idx) => {
                const Icon = item.Icon;
                const isLast = idx === sec.items.length - 1;
                return (
                  <Pressable
                    key={item.route}
                    onPress={() => router.push(item.route as never)}
                    style={({ pressed }) => [
                      styles.itemRow,
                      {
                        backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
                        borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                        borderBottomColor: colors.borderSubtle,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                  >
                    <View style={[styles.iconBox, { backgroundColor: `${item.color}20` }]}>
                      <Icon size={20} color={item.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.bodyStrong, { color: colors.text }]}>{item.title}</Text>
                      <Text style={[typography.caption, { color: colors.muted }]} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.muted} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        <Text style={[typography.micro, { color: colors.muted, textAlign: 'center', marginTop: spacing.xs }]}>
          FinFlow AI v1.0.0 • Local-First Personal Finance Intelligence
        </Text>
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    gap: spacing.xs,
  },
  group: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    minHeight: 64,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
