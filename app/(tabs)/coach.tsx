import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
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
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Send, ShieldCheck, Sparkles } from 'lucide-react-native';
import { MonthSelector, TransactionRow } from '../../components';
import { useAppStore } from '../../store/useAppStore';
import {
  COACH_SUGGESTED_PROMPTS,
  CoachInsight,
  generateCoachInsight,
} from '../../domain/insights/coach';
import { radii, spacing, typography, useTheme } from '../../theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'coach';
  text?: string;
  insight?: CoachInsight;
}

function TypingDots() {
  const { colors } = useTheme();
  const d1 = useSharedValue(0.35);
  const d2 = useSharedValue(0.35);
  const d3 = useSharedValue(0.35);

  useEffect(() => {
    d1.value = withRepeat(withSequence(withTiming(1, { duration: 300 }), withTiming(0.35, { duration: 300 })), -1);
    d2.value = withDelay(120, withRepeat(withSequence(withTiming(1, { duration: 300 }), withTiming(0.35, { duration: 300 })), -1));
    d3.value = withDelay(240, withRepeat(withSequence(withTiming(1, { duration: 300 }), withTiming(0.35, { duration: 300 })), -1));
  }, [d1, d2, d3]);

  const s1 = useAnimatedStyle(() => ({ opacity: d1.value }));
  const s2 = useAnimatedStyle(() => ({ opacity: d2.value }));
  const s3 = useAnimatedStyle(() => ({ opacity: d3.value }));

  return (
    <View style={[styles.typingBubble, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
      <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, s1]} />
      <Animated.View style={[styles.dot, { backgroundColor: colors.accent }, s2]} />
      <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, s3]} />
      <Text style={[typography.micro, { color: colors.muted, marginLeft: 4 }]}>Analyzing local ledger...</Text>
    </View>
  );
}

export default function CoachScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const selectedMonth = useAppStore((s) => s.selectedMonth);
  const setSelectedMonth = useAppStore((s) => s.setSelectedMonth);
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const budgets = useAppStore((s) => s.budgets);
  const goals = useAppStore((s) => s.goals);
  const recurringExpenses = useAppStore((s) => s.recurringExpenses);
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);

  const txMap = useMemo(() => new Map(transactions.map((t) => [t.id, t])), [transactions]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'coach',
      text: `Hi ${profile?.name ?? 'there'}! I'm your offline FinFlow Finance Coach. Every figure I share is calculated directly from your local SQLite ledger — never guessed or sent to a third-party server.`,
    },
  ]);

  const sendPrompt = (prompt: string) => {
    const clean = prompt.trim();
    if (!clean || typing) return;
    setInput('');
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);

    setTimeout(() => {
      const insight = generateCoachInsight(clean, {
        monthKey: selectedMonth,
        currency: profile?.currency ?? 'INR',
        userName: profile?.name ?? 'there',
        monthlySavingsTargetMinor: profile?.monthlySavingsTargetMinor ?? 0,
        transactions,
        categories,
        budgets,
        goals,
        recurringExpenses,
      });
      setMessages((prev) => [
        ...prev,
        { id: `c_${Date.now()}`, role: 'coach', insight },
      ]);
      setTyping(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    }, 320);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sparkles size={20} color={colors.primary} />
              <Text style={[typography.h1, { color: colors.text }]}>AI Coach</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <ShieldCheck size={12} color={colors.accent} />
              <Text style={[typography.micro, { color: colors.accent }]}>
                100% Offline • Deterministic local math
              </Text>
            </View>
          </View>
          <MonthSelector monthKey={selectedMonth} onChange={setSelectedMonth} compact />
        </View>

        {/* Suggested Prompt Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.promptsRow}
          style={{ flexGrow: 0 }}
        >
          {COACH_SUGGESTED_PROMPTS.map((prompt) => (
            <Pressable
              key={prompt}
              onPress={() => sendPrompt(prompt)}
              style={[
                styles.promptChip,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
              accessibilityRole="button"
            >
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>{prompt}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.chatScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <View key={msg.id} style={[styles.userBubble, { backgroundColor: colors.primary }]}>
                  <Text style={[typography.body, { color: colors.white }]}>{msg.text}</Text>
                </View>
              );
            }

            if (msg.text) {
              return (
                <View
                  key={msg.id}
                  style={[styles.coachBubble, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                >
                  <Text style={[typography.body, { color: colors.text }]}>{msg.text}</Text>
                </View>
              );
            }

            const ins = msg.insight!;
            const toneColor =
              ins.tone === 'positive'
                ? colors.accent
                : ins.tone === 'warning'
                ? colors.warning
                : ins.tone === 'info'
                ? colors.primary
                : colors.muted;
            const relatedTxs = ins.relevantTransactionIds
              .map((id) => txMap.get(id))
              .filter(Boolean) as NonNullable<ReturnType<typeof txMap.get>>[];

            return (
              <View
                key={msg.id}
                style={[styles.insightCard, { backgroundColor: colors.surface, borderColor: `${toneColor}44` }]}
              >
                <View style={styles.insTop}>
                  <Text style={[typography.micro, { color: toneColor, textTransform: 'uppercase' }]}>
                    {ins.title} • {ins.periodLabel}
                  </Text>
                  <Text style={[typography.amountLg, { color: colors.text, marginTop: 2 }]}>
                    {ins.headlineFigure}
                  </Text>
                </View>

                <Text style={[typography.bodyStrong, { color: colors.text }]}>{ins.summary}</Text>
                <Text style={[typography.body, { color: colors.textSecondary }]}>{ins.explanation}</Text>

                {ins.metrics.length > 0 ? (
                  <View style={styles.metricsRow}>
                    {ins.metrics.map((m, idx) => (
                      <View
                        key={idx}
                        style={[styles.metricBox, { backgroundColor: colors.surfaceAlt }]}
                      >
                        <Text style={[typography.micro, { color: colors.muted }]} numberOfLines={1}>
                          {m.label}
                        </Text>
                        <Text
                          style={[
                            typography.captionStrong,
                            {
                              color:
                                m.tone === 'positive'
                                  ? colors.accent
                                  : m.tone === 'warning'
                                  ? colors.warning
                                  : m.tone === 'negative'
                                  ? colors.error
                                  : colors.text,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {m.value}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={[styles.actionBox, { backgroundColor: `${toneColor}16` }]}>
                  <Text style={[typography.micro, { color: toneColor }]}>SUGGESTED NEXT STEP</Text>
                  <Text style={[typography.caption, { color: colors.text }]}>{ins.suggestedAction}</Text>
                </View>

                {relatedTxs.length > 0 ? (
                  <View style={{ marginTop: 4 }}>
                    <Text style={[typography.micro, { color: colors.muted, marginBottom: 2 }]}>
                      Supporting Transactions
                    </Text>
                    {relatedTxs.map((tx) => (
                      <TransactionRow
                        key={tx.id}
                        transaction={tx}
                        category={catMap.get(tx.categoryId)}
                        showDate
                        onPress={(item) => setQuickAddOpen(true, item)}
                      />
                    ))}
                  </View>
                ) : null}

                <Text style={[typography.micro, { color: colors.muted, marginTop: 4 }]}>
                  Assumptions: {ins.assumptions.join(' ')}
                </Text>
              </View>
            );
          })}
          {typing ? <TypingDots /> : null}
        </ScrollView>

        {/* Input Composer */}
        <View style={[styles.composer, { backgroundColor: colors.backgroundElevated, borderTopColor: colors.borderSubtle }]}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask about savings, budgets, goals..."
            placeholderTextColor={colors.muted}
            onSubmitEditing={() => sendPrompt(input)}
            returnKeyType="send"
            style={[
              styles.input,
              { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
            ]}
          />
          <Pressable
            onPress={() => sendPrompt(input)}
            style={[styles.sendBtn, { backgroundColor: colors.primary, opacity: input.trim() ? 1 : 0.5 }]}
            disabled={!input.trim()}
            accessibilityRole="button"
            accessibilityLabel="Send question"
          >
            <Send size={18} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  promptsRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  promptChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  chatScroll: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '84%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
    borderBottomRightRadius: 6,
  },
  coachBubble: {
    alignSelf: 'flex-start',
    maxWidth: '90%',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
  },
  insightCard: {
    alignSelf: 'stretch',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: spacing.xs,
  },
  insTop: {
    marginBottom: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 4,
  },
  metricBox: {
    flex: 1,
    minWidth: 92,
    padding: spacing.xs,
    borderRadius: radii.sm,
    gap: 2,
  },
  actionBox: {
    padding: spacing.sm,
    borderRadius: radii.sm,
    gap: 2,
    marginTop: 4,
  },
  typingBubble: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    marginBottom: Platform.OS === 'android' ? 4 : 0,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
