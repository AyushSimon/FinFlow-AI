import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { BottomSheet, CategoryIcon, PrimaryButton } from '../../components';
import { useAppStore } from '../../store/useAppStore';
import { PaymentMethod, Transaction, TransactionStatus, TransactionType } from '../../domain/types';
import { minorToMajor, parseAmountToMinor, getCurrencyMeta } from '../../domain/calculations/money';
import { getLocalTimeString } from '../../domain/calculations/dates';
import { generateId } from '../../domain/calculations/id';
import { suggestCategory } from '../../domain/categorization/categorizer';
import { radii, spacing, typography, useTheme } from '../../theme';
import { triggerHaptic } from '../../services/device/deviceHelpers';

const TX_TYPES: { id: TransactionType; label: string }[] = [
  { id: 'expense', label: 'Expense' },
  { id: 'income', label: 'Income' },
  { id: 'refund', label: 'Refund' },
  { id: 'transfer', label: 'Transfer' },
];

const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'upi', label: 'UPI' },
  { id: 'cash', label: 'Cash' },
  { id: 'debit_card', label: 'Debit Card' },
  { id: 'credit_card', label: 'Credit Card' },
  { id: 'bank_transfer', label: 'Bank Transfer' },
  { id: 'other', label: 'Other' },
];

const STATUSES: { id: TransactionStatus; label: string }[] = [
  { id: 'completed', label: 'Completed' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
];

export function QuickAddSheet() {
  const { colors } = useTheme();
  const visible = useAppStore((s) => s.quickAddOpen);
  const editing = useAppStore((s) => s.editingTransaction);
  const setOpen = useAppStore((s) => s.setQuickAddOpen);
  const profile = useAppStore((s) => s.activeProfile);
  const categories = useAppStore((s) => s.categories);
  const todayStr = useAppStore((s) => s.todayStr);
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);
  const saveTransaction = useAppStore((s) => s.saveTransaction);
  const removeTransaction = useAppStore((s) => s.removeTransaction);

  const [type, setType] = useState<TransactionType>('expense');
  const [amountText, setAmountText] = useState('');
  const [merchant, setMerchant] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(todayStr);
  const [time, setTime] = useState('12:00');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [status, setStatus] = useState<TransactionStatus>('completed');
  const [isCardRepayment, setIsCardRepayment] = useState(false);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const currency = profile?.currency ?? 'INR';
  const currencyMeta = getCurrencyMeta(currency);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    if (editing) {
      setType(editing.type);
      setAmountText(String(minorToMajor(editing.amountMinor)));
      setMerchant(editing.merchant);
      setCategoryId(editing.categoryId);
      setDate(editing.date);
      setTime(editing.time);
      setPaymentMethod(editing.paymentMethod);
      setStatus(editing.status);
      setIsCardRepayment(Boolean(editing.isCardRepayment));
      setNotes(editing.notes);
    } else {
      setType('expense');
      setAmountText('');
      setMerchant('');
      const defaultCat = categories.find((c) => c.name.toLowerCase() === 'food') ?? categories[0];
      setCategoryId(defaultCat?.id ?? '');
      setDate(todayStr);
      setTime(getLocalTimeString(new Date(), profile?.timezone ?? 'Asia/Kolkata'));
      setPaymentMethod('upi');
      setStatus('completed');
      setIsCardRepayment(false);
      setNotes('');
    }
  }, [visible, editing, categories, todayStr, profile?.timezone]);

  const handleMerchantChange = (val: string) => {
    setMerchant(val);
    if (!editing && val.trim().length >= 3) {
      const suggested = suggestCategory(val, categories, type);
      if (suggested) setCategoryId(suggested.id);
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    const minor = parseAmountToMinor(amountText, currencyMeta.decimals);
    if (minor === null || minor <= 0) {
      setErrorMsg('Please enter a valid amount greater than 0.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      setErrorMsg('Use date format YYYY-MM-DD.');
      return;
    }
    const cleanMerchant = merchant.trim() || (type === 'income' ? 'Income' : 'Expense');
    const chosenCat = categoryId || categories[0]?.id;
    if (!chosenCat) {
      setErrorMsg('Please pick a category.');
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const tx: Transaction = {
        id: editing?.id ?? generateId('tx'),
        profileId: profile.id,
        amountMinor: minor,
        currency,
        type,
        categoryId: chosenCat,
        merchant: cleanMerchant,
        date: date.trim(),
        time: /^\d{2}:\d{2}$/.test(time.trim()) ? time.trim() : '12:00',
        paymentMethod,
        status,
        notes: notes.trim(),
        importSource: editing?.importSource ?? 'manual',
        importBatchId: editing?.importBatchId ?? null,
        externalRef: editing?.externalRef ?? null,
        isCardRepayment: type === 'expense' ? isCardRepayment : false,
        linkedTransactionId: editing?.linkedTransactionId ?? null,
        createdAt: editing?.createdAt ?? now,
        updatedAt: now,
      };
      await saveTransaction(tx);
      triggerHaptic('success', hapticsEnabled);
      setOpen(false);
    } catch {
      setErrorMsg('Could not save transaction. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!editing) return;
    Alert.alert('Delete Transaction', `Remove "${editing.merchant}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await removeTransaction(editing.id);
          triggerHaptic('warning', hapticsEnabled);
          setOpen(false);
        },
      },
    ]);
  };

  const filteredCategories = categories.filter((c) => {
    if (type === 'income') return c.kind === 'income' || c.kind === 'both';
    return c.kind === 'expense' || c.kind === 'both';
  });

  return (
    <BottomSheet
      visible={visible}
      onClose={() => setOpen(false)}
      title={editing ? 'Edit Transaction' : 'Quick Add'}
      subtitle={profile?.workspaceType === 'demo' ? 'Saving to Demo Workspace' : 'Stored privately on this device'}
    >
      {/* Type Segmented Picker */}
      <View style={[styles.typeRow, { backgroundColor: colors.surfaceAlt }]}>
        {TX_TYPES.map((t) => {
          const active = type === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => {
                setType(t.id);
                const nextMatch = categories.find((c) =>
                  t.id === 'income' ? c.kind === 'income' : c.kind === 'expense'
                );
                if (nextMatch && !editing) setCategoryId(nextMatch.id);
              }}
              style={[
                styles.typeTab,
                active && {
                  backgroundColor:
                    t.id === 'income' || t.id === 'refund'
                      ? colors.accent
                      : t.id === 'transfer'
                      ? colors.info
                      : colors.primary,
                },
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  typography.captionStrong,
                  { color: active ? (t.id === 'income' || t.id === 'refund' ? '#072420' : colors.white) : colors.muted },
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Amount Input */}
      <View style={[styles.amountBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.display, { color: colors.primary }]}>{currencyMeta.symbol}</Text>
        <TextInput
          value={amountText}
          onChangeText={(val) => {
            setAmountText(val);
            setErrorMsg(null);
          }}
          placeholder="0.00"
          placeholderTextColor={colors.muted}
          keyboardType="decimal-pad"
          style={[typography.display, styles.amountInput, { color: colors.text }]}
          accessibilityLabel="Transaction amount"
        />
      </View>

      {/* Merchant */}
      <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Merchant / Description</Text>
      <TextInput
        value={merchant}
        onChangeText={handleMerchantChange}
        placeholder={type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Swiggy, Uber, Grocery'}
        placeholderTextColor={colors.muted}
        style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
        accessibilityLabel="Merchant or description"
      />

      {/* Category Chips */}
      <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {filteredCategories.map((cat) => {
          const active = cat.id === categoryId;
          return (
            <Pressable
              key={cat.id}
              onPress={() => setCategoryId(cat.id)}
              style={[
                styles.catChip,
                {
                  backgroundColor: active ? `${cat.color}28` : colors.surface,
                  borderColor: active ? cat.color : colors.borderSubtle,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <CategoryIcon name={cat.icon} color={cat.color} size={14} withBadge={false} />
              <Text style={[typography.captionStrong, { color: active ? colors.text : colors.muted }]}>
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Date & Time */}
      <View style={styles.row2}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Date (YYYY-MM-DD)</Text>
          <TextInput
            value={date}
            onChangeText={setDate}
            placeholder="2026-12-26"
            placeholderTextColor={colors.muted}
            style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          />
        </View>
        <View style={{ width: 110, gap: 4 }}>
          <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Time</Text>
          <TextInput
            value={time}
            onChangeText={setTime}
            placeholder="14:30"
            placeholderTextColor={colors.muted}
            style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          />
        </View>
      </View>

      {/* Payment Method */}
      <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Payment Method</Text>
      <View style={styles.wrapRow}>
        {PAYMENT_METHODS.map((pm) => {
          const active = paymentMethod === pm.id;
          return (
            <Pressable
              key={pm.id}
              onPress={() => setPaymentMethod(pm.id)}
              style={[
                styles.smallChip,
                {
                  backgroundColor: active ? colors.primarySoft : colors.surface,
                  borderColor: active ? colors.primary : colors.borderSubtle,
                },
              ]}
            >
              <Text style={[typography.micro, { color: active ? colors.primary : colors.muted }]}>
                {pm.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Status */}
      <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Status</Text>
      <View style={styles.wrapRow}>
        {STATUSES.map((st) => {
          const active = status === st.id;
          const stColor = st.id === 'failed' ? colors.error : st.id === 'pending' ? colors.warning : colors.accent;
          return (
            <Pressable
              key={st.id}
              onPress={() => setStatus(st.id)}
              style={[
                styles.smallChip,
                {
                  backgroundColor: active ? `${stColor}22` : colors.surface,
                  borderColor: active ? stColor : colors.borderSubtle,
                },
              ]}
            >
              <Text style={[typography.micro, { color: active ? stColor : colors.muted }]}>{st.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {type === 'expense' ? (
        <View style={[styles.switchRow, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.captionStrong, { color: colors.text }]}>Credit card bill repayment</Text>
            <Text style={[typography.micro, { color: colors.muted }]}>
              Prevents double-counting if purchases are already logged
            </Text>
          </View>
          <Switch
            value={isCardRepayment}
            onValueChange={setIsCardRepayment}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
          />
        </View>
      ) : null}

      {/* Notes */}
      <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>Notes (optional)</Text>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder="Add context or receipt reference"
        placeholderTextColor={colors.muted}
        multiline
        style={[
          styles.input,
          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text, minHeight: 56, textAlignVertical: 'top' },
        ]}
      />

      {errorMsg ? (
        <Text style={[typography.captionStrong, { color: colors.error }]}>{errorMsg}</Text>
      ) : null}

      <View style={styles.btnRow}>
        {editing ? (
          <Pressable
            onPress={handleDelete}
            style={[styles.deleteBtn, { backgroundColor: colors.errorSoft, borderColor: `${colors.error}44` }]}
            accessibilityRole="button"
            accessibilityLabel="Delete transaction"
          >
            <Trash2 size={20} color={colors.error} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label={editing ? 'Update Transaction' : `Save ${type.charAt(0).toUpperCase() + type.slice(1)}`}
            onPress={handleSave}
            loading={saving}
            size="lg"
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  typeRow: {
    flexDirection: 'row',
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  typeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    gap: spacing.xs,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 11,
    fontSize: 15,
  },
  chipRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  row2: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  smallChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  deleteBtn: {
    width: 54,
    height: 54,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
