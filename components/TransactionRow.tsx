import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Category, Transaction } from '../domain/types';
import { formatMoney } from '../domain/calculations/money';
import { formatDateDisplay, formatTimeDisplay } from '../domain/calculations/dates';
import { radii, spacing, typography, useTheme } from '../theme';
import { CategoryIcon } from './CategoryIcon';

const PAYMENT_LABELS: Record<Transaction['paymentMethod'], string> = {
  upi: 'UPI',
  cash: 'Cash',
  debit_card: 'Debit',
  credit_card: 'Credit',
  bank_transfer: 'Bank',
  other: 'Other',
};

interface TransactionRowProps {
  transaction: Transaction;
  category?: Category;
  onPress?: (tx: Transaction) => void;
  showDate?: boolean;
}

export function TransactionRow({
  transaction,
  category,
  onPress,
  showDate = false,
}: TransactionRowProps) {
  const { colors } = useTheme();
  const isIncome = transaction.type === 'income';
  const isRefund = transaction.type === 'refund';
  const isTransfer = transaction.type === 'transfer' || transaction.isCardRepayment;
  const isFailed = transaction.status === 'failed';
  const isPending = transaction.status === 'pending';

  let amountColor = colors.text;
  let prefix = '-';
  if (isFailed) {
    amountColor = colors.muted;
    prefix = '';
  } else if (isIncome || isRefund) {
    amountColor = colors.accent;
    prefix = '+';
  } else if (isTransfer) {
    amountColor = colors.info;
    prefix = '';
  }

  const amountStr = `${prefix}${formatMoney(transaction.amountMinor, { currency: transaction.currency })}`;
  const metaParts = [
    category?.name ?? 'Other',
    PAYMENT_LABELS[transaction.paymentMethod],
    showDate ? formatDateDisplay(transaction.date, false) : formatTimeDisplay(transaction.time),
  ];

  return (
    <Pressable
      onPress={() => onPress?.(transaction)}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
          borderBottomColor: colors.borderSubtle,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${transaction.merchant}, ${amountStr}, ${metaParts.join(', ')}, status ${transaction.status}`}
    >
      <CategoryIcon
        name={category?.icon ?? 'MoreHorizontal'}
        color={isFailed ? colors.muted : category?.color ?? colors.primary}
        size={19}
        badgeSize={42}
      />

      <View style={styles.mid}>
        <View style={styles.titleRow}>
          <Text
            style={[
              typography.bodyStrong,
              {
                color: isFailed ? colors.muted : colors.text,
                textDecorationLine: isFailed ? 'line-through' : 'none',
                flexShrink: 1,
              },
            ]}
            numberOfLines={1}
          >
            {transaction.merchant}
          </Text>
          {isPending ? (
            <View style={[styles.badge, { backgroundColor: colors.warningSoft }]}>
              <Text style={[styles.badgeText, { color: colors.warning }]}>Pending</Text>
            </View>
          ) : null}
          {isFailed ? (
            <View style={[styles.badge, { backgroundColor: colors.errorSoft }]}>
              <Text style={[styles.badgeText, { color: colors.error }]}>Failed</Text>
            </View>
          ) : null}
          {isRefund ? (
            <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.badgeText, { color: colors.accent }]}>Refund</Text>
            </View>
          ) : null}
          {transaction.isCardRepayment ? (
            <View style={[styles.badge, { backgroundColor: colors.infoSoft }]}>
              <Text style={[styles.badgeText, { color: colors.info }]}>Card bill</Text>
            </View>
          ) : null}
        </View>
        <Text style={[typography.caption, { color: colors.muted }]} numberOfLines={1}>
          {metaParts.join(' • ')}
        </Text>
      </View>

      <View style={styles.right}>
        <Text
          style={[
            typography.amount,
            {
              color: amountColor,
              textDecorationLine: isFailed ? 'line-through' : 'none',
            },
          ]}
        >
          {amountStr}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.xs,
    minHeight: 62,
  },
  mid: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  right: {
    alignItems: 'flex-end',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
