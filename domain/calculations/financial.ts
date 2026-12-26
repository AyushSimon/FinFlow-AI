import {
  Budget,
  BudgetPerformance,
  Category,
  CategorySummary,
  DailyTotal,
  FinancialTotals,
  MonthlyTotal,
  RecurringExpense,
  SafeToSpendResult,
  SavingsGoal,
  Transaction,
  YearlyTotal,
} from '../types';
import { addDays, diffDays, formatMonthShort, getDaysInMonth, getMonthKey, getMonthRange, isDateInRange, parseISODate, shiftMonth } from './dates';

/**
 * Single shared financial calculation engine used identically across:
 * - Home Dashboard
 * - Activity & Transactions
 * - Spending Calendar
 * - Reports & Excel/CSV Exports
 * - Budgets & Safe-to-Spend
 * - Savings Garden
 * - AI Finance Coach
 * - What-If Simulator
 *
 * Rules:
 * 1. All monetary values use integer minor units (e.g., INR paise).
 * 2. Failed payments are excluded from all spending and income totals.
 * 3. Internal transfers and credit card repayments are excluded from spending & income.
 * 4. Pending transactions are tracked separately in `pendingExpenseMinor` (excluded from completed net totals).
 * 5. Completed refunds reduce net expense (`netExpense = max(0, grossExpense - refund)` when computing spending,
 *    and net savings = completed income - completed grossExpense + completed refunds).
 * 6. Savings goal allocations are kept strictly separate from expenses.
 */

export function isEligibleCompleted(tx: Transaction): boolean {
  return tx.status === 'completed';
}

export function isCountableExpense(tx: Transaction): boolean {
  return tx.status === 'completed' && tx.type === 'expense' && !tx.isCardRepayment;
}

export function isCountableRefund(tx: Transaction): boolean {
  return tx.status === 'completed' && tx.type === 'refund';
}

export function isCountableIncome(tx: Transaction): boolean {
  return tx.status === 'completed' && tx.type === 'income';
}

export function calculateTotals(transactions: Transaction[]): FinancialTotals {
  let incomeMinor = 0;
  let grossExpenseMinor = 0;
  let refundMinor = 0;
  let transferMinor = 0;
  let pendingExpenseMinor = 0;
  let failedCount = 0;

  for (const tx of transactions) {
    if (tx.status === 'failed') {
      failedCount += 1;
      continue;
    }
    if (tx.status === 'pending') {
      if (tx.type === 'expense' && !tx.isCardRepayment) {
        pendingExpenseMinor += tx.amountMinor;
      }
      continue;
    }
    // Completed transactions
    if (tx.type === 'income') {
      incomeMinor += tx.amountMinor;
    } else if (tx.type === 'expense') {
      if (tx.isCardRepayment) {
        transferMinor += tx.amountMinor;
      } else {
        grossExpenseMinor += tx.amountMinor;
      }
    } else if (tx.type === 'refund') {
      refundMinor += tx.amountMinor;
    } else if (tx.type === 'transfer') {
      transferMinor += tx.amountMinor;
    }
  }

  // Net expense allows refunds to reduce gross expense (clamped at 0 for spending display;
  // netSavings always reflects the exact cash delta: income - grossExpense + refund).
  const netExpenseMinor = Math.max(0, grossExpenseMinor - refundMinor);
  const netSavingsMinor = incomeMinor - grossExpenseMinor + refundMinor;
  const savingsRate = incomeMinor > 0 ? Math.round((netSavingsMinor / incomeMinor) * 1000) / 10 : 0;

  return {
    incomeMinor,
    grossExpenseMinor,
    refundMinor,
    netExpenseMinor,
    netSavingsMinor,
    savingsRate,
    transferMinor,
    pendingExpenseMinor,
    failedCount,
    transactionCount: transactions.length,
  };
}

export function calculateTotalsForRange(
  transactions: Transaction[],
  start: string,
  end: string
): FinancialTotals {
  return calculateTotals(transactions.filter((tx) => isDateInRange(tx.date, start, end)));
}

export function calculateTotalsForMonth(transactions: Transaction[], monthKey: string): FinancialTotals {
  const { start, end } = getMonthRange(monthKey);
  return calculateTotalsForRange(transactions, start, end);
}

export function calculateCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[]
): CategorySummary[] {
  const catMap = new Map<string, Category>();
  for (const c of categories) catMap.set(c.id, c);

  const buckets = new Map<string, { gross: number; refund: number; count: number }>();

  for (const tx of transactions) {
    if (isCountableExpense(tx)) {
      const b = buckets.get(tx.categoryId) ?? { gross: 0, refund: 0, count: 0 };
      b.gross += tx.amountMinor;
      b.count += 1;
      buckets.set(tx.categoryId, b);
    } else if (isCountableRefund(tx)) {
      const b = buckets.get(tx.categoryId) ?? { gross: 0, refund: 0, count: 0 };
      b.refund += tx.amountMinor;
      b.count += 1;
      buckets.set(tx.categoryId, b);
    }
  }

  const summaries: CategorySummary[] = [];
  let totalNet = 0;

  for (const [categoryId, b] of buckets.entries()) {
    const net = Math.max(0, b.gross - b.refund);
    if (net === 0 && b.gross === 0) continue;
    totalNet += net;
    const cat = catMap.get(categoryId);
    summaries.push({
      categoryId,
      categoryName: cat?.name ?? 'Other',
      color: cat?.color ?? '#7C5CFC',
      icon: cat?.icon ?? 'MoreHorizontal',
      grossExpenseMinor: b.gross,
      refundMinor: b.refund,
      netExpenseMinor: net,
      percentage: 0,
      transactionCount: b.count,
    });
  }

  summaries.sort((a, b) => b.netExpenseMinor - a.netExpenseMinor);
  if (totalNet > 0) {
    for (const s of summaries) {
      s.percentage = Math.round((s.netExpenseMinor / totalNet) * 1000) / 10;
    }
  }
  return summaries;
}

export function calculateDailyTotals(
  transactions: Transaction[],
  start: string,
  end: string,
  fillMissingDays = true
): DailyTotal[] {
  const map = new Map<string, DailyTotal>();

  if (fillMissingDays) {
    const totalDays = Math.min(diffDays(start, end) + 1, 400);
    for (let i = 0; i < totalDays; i++) {
      const d = addDays(start, i);
      map.set(d, {
        date: d,
        incomeMinor: 0,
        expenseMinor: 0,
        refundMinor: 0,
        netMinor: 0,
        transactionCount: 0,
      });
    }
  }

  for (const tx of transactions) {
    if (!isDateInRange(tx.date, start, end)) continue;
    if (tx.status !== 'completed') continue;
    const key = tx.date.slice(0, 10);
    const entry = map.get(key) ?? {
      date: key,
      incomeMinor: 0,
      expenseMinor: 0,
      refundMinor: 0,
      netMinor: 0,
      transactionCount: 0,
    };
    entry.transactionCount += 1;
    if (tx.type === 'income') {
      entry.incomeMinor += tx.amountMinor;
    } else if (tx.type === 'expense' && !tx.isCardRepayment) {
      entry.expenseMinor += tx.amountMinor;
    } else if (tx.type === 'refund') {
      entry.refundMinor += tx.amountMinor;
    }
    entry.netMinor = entry.incomeMinor - entry.expenseMinor + entry.refundMinor;
    map.set(key, entry);
  }

  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function calculateMonthlyTotals(
  transactions: Transaction[],
  months?: string[]
): MonthlyTotal[] {
  const monthSet = new Set<string>(months ?? []);
  if (!months) {
    for (const tx of transactions) {
      if (tx.date && tx.date.length >= 7) monthSet.add(getMonthKey(tx.date));
    }
  }
  const ordered = Array.from(monthSet).sort();
  return ordered.map((month) => {
    const totals = calculateTotalsForMonth(transactions, month);
    return {
      month,
      label: formatMonthShort(month),
      incomeMinor: totals.incomeMinor,
      expenseMinor: totals.netExpenseMinor,
      refundMinor: totals.refundMinor,
      netSavingsMinor: totals.netSavingsMinor,
      savingsRate: totals.savingsRate,
    };
  });
}

export function getLastNMonths(anchorMonth: string, count: number): string[] {
  const list: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    list.push(shiftMonth(anchorMonth, -i));
  }
  return list;
}

export function calculateYearlyTotals(transactions: Transaction[]): YearlyTotal[] {
  const map = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const y = tx.date.slice(0, 4);
    if (!/^\d{4}$/.test(y)) continue;
    const list = map.get(y) ?? [];
    list.push(tx);
    map.set(y, list);
  }
  return Array.from(map.keys())
    .sort()
    .map((year) => {
      const t = calculateTotals(map.get(year) ?? []);
      return {
        year,
        incomeMinor: t.incomeMinor,
        expenseMinor: t.netExpenseMinor,
        refundMinor: t.refundMinor,
        netSavingsMinor: t.netSavingsMinor,
        savingsRate: t.savingsRate,
      };
    });
}

export function calculateBudgetPerformance(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  monthKey: string
): BudgetPerformance[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const monthTxs = transactions.filter((tx) => tx.date.startsWith(monthKey));

  const spendByCat = new Map<string, number>();
  const refundByCat = new Map<string, number>();
  for (const tx of monthTxs) {
    if (isCountableExpense(tx)) {
      spendByCat.set(tx.categoryId, (spendByCat.get(tx.categoryId) ?? 0) + tx.amountMinor);
    } else if (isCountableRefund(tx)) {
      refundByCat.set(tx.categoryId, (refundByCat.get(tx.categoryId) ?? 0) + tx.amountMinor);
    }
  }

  return budgets
    .filter((b) => b.month === monthKey)
    .map((budget) => {
      const gross = spendByCat.get(budget.categoryId) ?? 0;
      const refund = refundByCat.get(budget.categoryId) ?? 0;
      const spentMinor = Math.max(0, gross - refund);
      const remainingMinor = budget.limitMinor - spentMinor;
      const percentUsed = budget.limitMinor > 0 ? Math.round((spentMinor / budget.limitMinor) * 1000) / 10 : 0;
      let alertLevel: BudgetPerformance['alertLevel'] = 'ok';
      if (percentUsed >= 100) alertLevel = 'over_100';
      else if (percentUsed >= 80) alertLevel = 'warning_80';
      else if (percentUsed >= 50) alertLevel = 'info_50';

      const cat = catMap.get(budget.categoryId);
      return {
        budget,
        categoryName: cat?.name ?? 'Category',
        categoryColor: cat?.color ?? '#7C5CFC',
        categoryIcon: cat?.icon ?? 'Tag',
        spentMinor,
        remainingMinor,
        percentUsed,
        alertLevel,
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);
}

/**
 * Total allocated savings across active goals.
 * Guarantees we never double-count available savings in Safe-to-Spend or goal allocation checks.
 */
export function calculateGoalAllocationSummary(
  goals: SavingsGoal[],
  cumulativeNetSavingsMinor: number
) {
  const totalAllocatedMinor = goals.reduce((acc, g) => acc + Math.max(0, g.allocatedMinor), 0);
  const totalTargetMinor = goals.reduce((acc, g) => acc + Math.max(0, g.targetMinor), 0);
  const unallocatedSavingsMinor = Math.max(0, cumulativeNetSavingsMinor - totalAllocatedMinor);
  const overallProgress =
    totalTargetMinor > 0 ? Math.min(100, Math.round((totalAllocatedMinor / totalTargetMinor) * 1000) / 10) : 0;
  return {
    totalAllocatedMinor,
    totalTargetMinor,
    unallocatedSavingsMinor,
    overallProgress,
  };
}

export interface SafeToSpendInput {
  monthKey: string;
  todayStr: string;
  transactions: Transaction[];
  budgets: Budget[];
  recurringExpenses: RecurringExpense[];
  monthlyIncomeEstimateMinor: number;
  monthlySavingsTargetMinor: number;
  openingBalanceMinor: number;
  bufferMinor: number;
  includeBills: boolean;
  includeSavingsTarget: boolean;
}

/**
 * Transparent Safe-to-Spend estimator.
 * Avoids double-counting upcoming bills that have already been recorded this month.
 * Never presents an estimate as a verified bank balance.
 */
export function calculateSafeToSpend(input: SafeToSpendInput): SafeToSpendResult {
  const {
    monthKey,
    todayStr,
    transactions,
    budgets,
    recurringExpenses,
    monthlyIncomeEstimateMinor,
    monthlySavingsTargetMinor,
    openingBalanceMinor,
    bufferMinor,
    includeBills,
    includeSavingsTarget,
  } = input;

  const { year, month } = parseISODate(`${monthKey}-01`);
  const daysInMonth = getDaysInMonth(year, month);
  const currentMonthKey = getMonthKey(todayStr);

  let remainingDays = daysInMonth;
  if (monthKey === currentMonthKey) {
    const todayDay = parseISODate(todayStr).day;
    remainingDays = Math.max(1, daysInMonth - todayDay + 1);
  } else if (monthKey < currentMonthKey) {
    remainingDays = 1;
  }

  const monthTotals = calculateTotalsForMonth(transactions, monthKey);
  const monthBudgets = budgets.filter((b) => b.month === monthKey);
  const totalBudgetLimit = monthBudgets.reduce((s, b) => s + b.limitMinor, 0);
  const budgetCategoryIds = new Set(monthBudgets.map((b) => b.categoryId));

  // Total spent in budgeted categories
  const budgetedSpent = transactions
    .filter((tx) => tx.date.startsWith(monthKey) && budgetCategoryIds.has(tx.categoryId))
    .reduce((sum, tx) => {
      if (isCountableExpense(tx)) return sum + tx.amountMinor;
      if (isCountableRefund(tx)) return Math.max(0, sum - tx.amountMinor);
      return sum;
    }, 0);

  const remainingBudgetMinor = totalBudgetLimit > 0 ? totalBudgetLimit - budgetedSpent : 0;

  // Upcoming confirmed recurring bills NOT already paid this month (avoid double counting)
  const { start: monthStart, end: monthEnd } = getMonthRange(monthKey);
  const monthTxList = transactions.filter((tx) => isDateInRange(tx.date, monthStart, monthEnd) && isCountableExpense(tx));

  let upcomingBillsMinor = 0;
  if (includeBills) {
    for (const r of recurringExpenses) {
      if (r.status !== 'confirmed') continue;
      const isDueInMonth = r.nextDueDate >= (monthKey === currentMonthKey ? todayStr : monthStart) && r.nextDueDate <= monthEnd;
      if (!isDueInMonth) continue;
      const alreadyRecorded = monthTxList.some((tx) => {
        const nameMatch = tx.merchant.toLowerCase().includes(r.name.toLowerCase().slice(0, 5));
        const amountClose = Math.abs(tx.amountMinor - r.estimatedAmountMinor) <= Math.max(5000, r.estimatedAmountMinor * 0.15);
        return nameMatch && amountClose;
      });
      if (!alreadyRecorded) {
        upcomingBillsMinor += r.estimatedAmountMinor;
      }
    }
  }

  const effectiveIncome = Math.max(monthTotals.incomeMinor, monthlyIncomeEstimateMinor);
  const availableFundsMinor = openingBalanceMinor + effectiveIncome - monthTotals.netExpenseMinor;
  const savingsReserveMinor = includeSavingsTarget ? monthlySavingsTargetMinor : 0;

  const assumptions: string[] = [];
  const missingInfo: string[] = [];

  if (monthTotals.incomeMinor === 0 && monthlyIncomeEstimateMinor > 0) {
    assumptions.push('Uses your profile monthly income estimate because no income is recorded this month.');
  } else if (monthTotals.incomeMinor === 0) {
    missingInfo.push('No monthly income recorded or set in Profile.');
  }

  if (totalBudgetLimit === 0) {
    missingInfo.push('No monthly category budgets set yet.');
  }

  if (openingBalanceMinor === 0) {
    missingInfo.push('Opening wallet/bank balance is not set (defaults to ₹0).');
  }

  assumptions.push(`Calculated over ${remainingDays} remaining day${remainingDays === 1 ? '' : 's'} in the month.`);
  if (includeBills) {
    assumptions.push('Confirmed unpaid recurring bills are reserved once (duplicates skipped).');
  }
  if (includeSavingsTarget && savingsReserveMinor > 0) {
    assumptions.push('Subtracts your monthly savings target.');
  }
  if (bufferMinor > 0) {
    assumptions.push('Subtracts your configured safety buffer.');
  }
  assumptions.push('This is a local planning estimate, not a verified bank balance.');

  const fundsBasedPool = availableFundsMinor - upcomingBillsMinor - savingsReserveMinor - bufferMinor;

  let remainingSpendableMinor: number;
  let method: SafeToSpendResult['method'];

  if (totalBudgetLimit > 0 && effectiveIncome > 0) {
    const budgetPool = remainingBudgetMinor - upcomingBillsMinor;
    remainingSpendableMinor = Math.min(fundsBasedPool, Math.max(budgetPool, 0));
    method = 'blended';
    assumptions.push('Uses the more conservative of remaining budget and available cash estimate.');
  } else if (totalBudgetLimit > 0) {
    remainingSpendableMinor = remainingBudgetMinor - upcomingBillsMinor - bufferMinor;
    method = 'budget_based';
  } else {
    remainingSpendableMinor = fundsBasedPool;
    method = 'funds_based';
  }

  const dailyAllowanceMinor = Math.floor(Math.max(0, remainingSpendableMinor) / remainingDays);

  return {
    dailyAllowanceMinor,
    remainingSpendableMinor: Math.max(0, remainingSpendableMinor),
    remainingDays,
    availableFundsMinor,
    remainingBudgetMinor,
    upcomingBillsMinor,
    savingsReserveMinor,
    assumptions,
    missingInfo,
    method,
  };
}
