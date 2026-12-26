import { formatMoney, parseAmountToMinor, numberToMinor } from '../../domain/calculations/money';
import {
  addDays,
  getDaysInMonth,
  getLocalDateString,
  getPeriodRange,
  isLeapYear,
  shiftMonth,
} from '../../domain/calculations/dates';
import {
  calculateBudgetPerformance,
  calculateCategoryBreakdown,
  calculateGoalAllocationSummary,
  calculateSafeToSpend,
  calculateTotals,
  calculateTotalsForMonth,
} from '../../domain/calculations/financial';
import { Budget, Category, RecurringExpense, SavingsGoal, Transaction } from '../../domain/types';

const cats: Category[] = [
  { id: 'c_food', profileId: 'p1', name: 'Food', icon: 'UtensilsCrossed', color: '#FFB454', kind: 'expense', isDefault: true, sortOrder: 1, createdAt: '' },
  { id: 'c_shop', profileId: 'p1', name: 'Shopping', icon: 'ShoppingBag', color: '#FF647C', kind: 'expense', isDefault: true, sortOrder: 2, createdAt: '' },
  { id: 'c_sal', profileId: 'p1', name: 'Salary', icon: 'Briefcase', color: '#36D6B1', kind: 'income', isDefault: true, sortOrder: 3, createdAt: '' },
];

function makeTx(partial: Partial<Transaction>): Transaction {
  return {
    id: partial.id ?? 'tx_1',
    profileId: 'p1',
    amountMinor: partial.amountMinor ?? 10000,
    currency: 'INR',
    type: partial.type ?? 'expense',
    categoryId: partial.categoryId ?? 'c_food',
    merchant: partial.merchant ?? 'Test Merchant',
    date: partial.date ?? '2026-12-10',
    time: partial.time ?? '12:00',
    paymentMethod: partial.paymentMethod ?? 'upi',
    status: partial.status ?? 'completed',
    notes: '',
    importSource: 'manual',
    isCardRepayment: partial.isCardRepayment ?? false,
    createdAt: '',
    updatedAt: '',
  };
}

describe('Monetary precision & Indian formatting', () => {
  test('parses INR decimals cleanly into integer paise without float errors', () => {
    expect(parseAmountToMinor('10.50')).toBe(1050);
    expect(parseAmountToMinor('₹1,25,000')).toBe(12500000);
    expect(parseAmountToMinor('0.10')! + parseAmountToMinor('0.20')!).toBe(30);
    expect(numberToMinor(19.99)).toBe(1999);
    expect(parseAmountToMinor('invalid')).toBeNull();
  });

  test('formats Indian lakhs and crores grouping accurately', () => {
    expect(formatMoney(12500000, { currency: 'INR' })).toBe('₹1,25,000');
    expect(formatMoney(1050, { currency: 'INR' })).toBe('₹10.50');
    expect(formatMoney(1234567800, { currency: 'INR', showDecimals: false })).toBe('₹1,23,45,678');
    expect(formatMoney(-50000, { currency: 'INR' })).toBe('-₹500');
    expect(formatMoney(50000, { currency: 'INR', showSign: true })).toBe('+₹500');
  });
});

describe('Date boundaries, leap years, and timezones', () => {
  test('handles leap years and month lengths', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
  });

  test('shifts months across year boundaries cleanly', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  });

  test('respects Asia/Kolkata timezone at UTC midnight boundary', () => {
    // 2026-12-26T20:00:00Z is 2026-12-27 01:30 IST
    const utcDate = new Date('2026-12-26T20:00:00.000Z');
    expect(getLocalDateString(utcDate, 'Asia/Kolkata')).toBe('2026-12-27');
    expect(getLocalDateString(utcDate, 'UTC')).toBe('2026-12-26');
  });

  test('computes period preset ranges accurately', () => {
    const prev = getPeriodRange('previous_month', '2026-01-15');
    expect(prev.start).toBe('2025-12-01');
    expect(prev.end).toBe('2025-12-31');
  });
});

describe('Financial calculations engine', () => {
  test('excludes failed payments, internal transfers, and card repayments; handles refunds & pending', () => {
    const txs: Transaction[] = [
      makeTx({ id: '1', type: 'income', categoryId: 'c_sal', amountMinor: 10000000 }), // ₹1,00,000
      makeTx({ id: '2', type: 'expense', categoryId: 'c_food', amountMinor: 200000 }), // ₹2,000
      makeTx({ id: '3', type: 'expense', categoryId: 'c_shop', amountMinor: 500000 }), // ₹5,000
      makeTx({ id: '4', type: 'refund', categoryId: 'c_shop', amountMinor: 150000 }),  // ₹1,500 refund
      makeTx({ id: '5', type: 'transfer', amountMinor: 2500000 }),                    // Excluded
      makeTx({ id: '6', type: 'expense', amountMinor: 800000, isCardRepayment: true }), // Excluded
      makeTx({ id: '7', type: 'expense', amountMinor: 99900, status: 'failed' }),     // Excluded
      makeTx({ id: '8', type: 'expense', amountMinor: 75000, status: 'pending' }),    // Tracked separately
    ];

    const totals = calculateTotals(txs);
    expect(totals.incomeMinor).toBe(10000000);
    expect(totals.grossExpenseMinor).toBe(700000);
    expect(totals.refundMinor).toBe(150000);
    expect(totals.netExpenseMinor).toBe(550000);
    expect(totals.netSavingsMinor).toBe(9450000);
    expect(totals.savingsRate).toBe(94.5);
    expect(totals.transferMinor).toBe(3300000);
    expect(totals.pendingExpenseMinor).toBe(75000);
    expect(totals.failedCount).toBe(1);

    const breakdown = calculateCategoryBreakdown(txs, cats);
    expect(breakdown[0].categoryName).toBe('Shopping');
    expect(breakdown[0].netExpenseMinor).toBe(350000);
    expect(breakdown[1].categoryName).toBe('Food');
    expect(breakdown[1].netExpenseMinor).toBe(200000);
  });

  test('handles zero income and negative savings gracefully', () => {
    const totals = calculateTotals([makeTx({ amountMinor: 50000 })]);
    expect(totals.incomeMinor).toBe(0);
    expect(totals.savingsRate).toBe(0);
    expect(totals.netSavingsMinor).toBe(-50000);
  });

  test('computes budget alert thresholds at 50%, 80%, 100%', () => {
    const budgets: Budget[] = [
      { id: 'b1', profileId: 'p1', categoryId: 'c_food', month: '2026-12', limitMinor: 100000, currency: 'INR', alertThresholds: [50, 80, 100], reminderEnabled: true, createdAt: '', updatedAt: '' },
      { id: 'b2', profileId: 'p1', categoryId: 'c_shop', month: '2026-12', limitMinor: 100000, currency: 'INR', alertThresholds: [50, 80, 100], reminderEnabled: true, createdAt: '', updatedAt: '' },
    ];
    const txs = [
      makeTx({ id: 't1', categoryId: 'c_food', amountMinor: 85000 }), // 85%
      makeTx({ id: 't2', categoryId: 'c_shop', amountMinor: 120000 }), // 120%
    ];
    const perf = calculateBudgetPerformance(budgets, txs, cats, '2026-12');
    expect(perf[0].alertLevel).toBe('over_100');
    expect(perf[0].remainingMinor).toBe(-20000);
    expect(perf[1].alertLevel).toBe('warning_80');
  });

  test('keeps goal allocations separate and avoids double allocation', () => {
    const goals: SavingsGoal[] = [
      { id: 'g1', profileId: 'p1', name: 'Emergency', icon: 'emergency', targetMinor: 1000000, allocatedMinor: 400000, currency: 'INR', targetDate: '2027-06-01', color: '#36D6B1', notes: '', isCompleted: false, createdAt: '', updatedAt: '' },
      { id: 'g2', profileId: 'p1', name: 'Laptop', icon: 'laptop', targetMinor: 500000, allocatedMinor: 250000, currency: 'INR', targetDate: '2027-03-01', color: '#7C5CFC', notes: '', isCompleted: false, createdAt: '', updatedAt: '' },
    ];
    const summary = calculateGoalAllocationSummary(goals, 800000);
    expect(summary.totalAllocatedMinor).toBe(650000);
    expect(summary.unallocatedSavingsMinor).toBe(150000);
  });

  test('safe-to-spend avoids double-counting already paid recurring bills', () => {
    const recurring: RecurringExpense[] = [
      {
        id: 'r1', profileId: 'p1', name: 'Netflix India', categoryId: 'c_shop',
        estimatedAmountMinor: 64900, currency: 'INR', frequency: 'monthly',
        nextDueDate: '2026-12-28', status: 'confirmed', confidenceScore: 95,
        confidenceReason: '', supportingTransactionIds: [], reminderEnabled: false, notes: '', createdAt: '', updatedAt: '',
      },
    ];
    // Already recorded Netflix payment this month
    const txs = [
      makeTx({ id: 'inc', type: 'income', categoryId: 'c_sal', amountMinor: 5000000, date: '2026-12-01' }),
      makeTx({ id: 'nf', type: 'expense', merchant: 'Netflix India', amountMinor: 64900, date: '2026-12-04' }),
    ];
    const result = calculateSafeToSpend({
      monthKey: '2026-12',
      todayStr: '2026-12-26',
      transactions: txs,
      budgets: [],
      recurringExpenses: recurring,
      monthlyIncomeEstimateMinor: 5000000,
      monthlySavingsTargetMinor: 1000000,
      openingBalanceMinor: 0,
      bufferMinor: 0,
      includeBills: true,
      includeSavingsTarget: true,
    });
    expect(result.upcomingBillsMinor).toBe(0); // Not double-counted!
    expect(result.remainingDays).toBe(6); // Dec 26..31 inclusive
    expect(result.dailyAllowanceMinor).toBeGreaterThan(0);
  });

  test('month boundary filtering works accurately', () => {
    const txs = [
      makeTx({ id: 'm1', date: '2026-11-30', amountMinor: 10000 }),
      makeTx({ id: 'm2', date: '2026-12-01', amountMinor: 20000 }),
      makeTx({ id: 'm3', date: '2026-12-31', amountMinor: 30000 }),
      makeTx({ id: 'm4', date: '2027-01-01', amountMinor: 40000 }),
    ];
    const dec = calculateTotalsForMonth(txs, '2026-12');
    expect(dec.netExpenseMinor).toBe(50000);
  });
});
