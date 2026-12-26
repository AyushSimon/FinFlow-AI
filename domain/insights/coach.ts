import {
  Budget,
  Category,
  RecurringExpense,
  SavingsGoal,
  Transaction,
} from '../types';
import {
  calculateBudgetPerformance,
  calculateCategoryBreakdown,
  calculateTotalsForMonth,
  isCountableExpense,
} from '../calculations/financial';
import { formatMonthLabel, shiftMonth } from '../calculations/dates';
import { formatMoney } from '../calculations/money';
import { estimateMonthlyEquivalentMinor } from '../recurring/detector';

export interface CoachInsight {
  id: string;
  intent:
    | 'monthly_savings'
    | 'top_spending'
    | 'spending_change'
    | 'over_budget'
    | 'reduce_next_month'
    | 'savings_goals'
    | 'subscriptions'
    | 'general_summary';
  title: string;
  periodLabel: string;
  headlineFigure: string;
  summary: string;
  explanation: string;
  suggestedAction: string;
  assumptions: string[];
  metrics: { label: string; value: string; tone?: 'neutral' | 'positive' | 'warning' | 'negative' }[];
  relevantTransactionIds: string[];
  tone: 'positive' | 'warning' | 'neutral' | 'info';
}

export interface CoachContext {
  monthKey: string;
  currency: string;
  userName: string;
  monthlySavingsTargetMinor: number;
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  goals: SavingsGoal[];
  recurringExpenses: RecurringExpense[];
}

/**
 * Optional on-device / external language model interface.
 * The core Finance Coach operates 100% deterministically offline without any model.
 * Any future model MUST receive calculated figures as ground truth and never invent numbers.
 */
export interface OptionalLanguageModelAdapter {
  id: string;
  name: string;
  isAvailable(): Promise<boolean>;
  polishResponse(structured: CoachInsight, userPrompt: string): Promise<string>;
}

export const COACH_SUGGESTED_PROMPTS = [
  'How much did I save this month?',
  'Where did most of my money go?',
  'Why did spending increase?',
  'Which category is over budget?',
  'What can I reduce next month?',
  'Am I on track for my savings goal?',
  'What subscriptions do I have?',
];

export function classifyCoachIntent(prompt: string): CoachInsight['intent'] {
  const q = prompt.toLowerCase();
  if (q.includes('subscription') || q.includes('recurring') || q.includes('bill') || q.includes('autopay')) {
    return 'subscriptions';
  }
  if (q.includes('goal') || q.includes('target') || q.includes('garden') || q.includes('on track')) {
    return 'savings_goals';
  }
  if (q.includes('budget') || q.includes('over') || q.includes('limit') || q.includes('exceed')) {
    return 'over_budget';
  }
  if (q.includes('reduce') || q.includes('cut') || q.includes('lower') || q.includes('next month')) {
    return 'reduce_next_month';
  }
  if (q.includes('increase') || q.includes('higher') || q.includes('why') || q.includes('compare') || q.includes('change')) {
    return 'spending_change';
  }
  if (q.includes('where') || q.includes('most') || q.includes('top') || q.includes('category') || q.includes('spent')) {
    return 'top_spending';
  }
  if (q.includes('save') || q.includes('saving') || q.includes('left')) {
    return 'monthly_savings';
  }
  return 'general_summary';
}

export function generateCoachInsight(prompt: string, ctx: CoachContext): CoachInsight {
  const intent = classifyCoachIntent(prompt);
  const { monthKey, currency, transactions, categories, budgets, goals, recurringExpenses, monthlySavingsTargetMinor } = ctx;
  const periodLabel = formatMonthLabel(monthKey, true);
  const prevMonthKey = shiftMonth(monthKey, -1);

  const monthTxs = transactions.filter((t) => t.date.startsWith(monthKey));
  const prevTxs = transactions.filter((t) => t.date.startsWith(prevMonthKey));
  const totals = calculateTotalsForMonth(transactions, monthKey);
  const prevTotals = calculateTotalsForMonth(transactions, prevMonthKey);
  const breakdown = calculateCategoryBreakdown(monthTxs, categories);
  const prevBreakdown = calculateCategoryBreakdown(prevTxs, categories);
  const budgetPerf = calculateBudgetPerformance(budgets, transactions, categories, monthKey);

  const baseAssumptions = [
    `Calculated from your locally stored ${periodLabel} records only.`,
    'Excludes failed payments, internal transfers, and credit card repayments.',
    'Educational budgeting guidance only — not registered investment advice.',
  ];

  // Empty data safeguard
  if (monthTxs.length === 0 && intent !== 'subscriptions' && intent !== 'savings_goals') {
    return {
      id: `insight_${Date.now()}`,
      intent,
      title: `No records yet for ${periodLabel}`,
      periodLabel,
      headlineFigure: formatMoney(0, { currency }),
      summary: `I don't see any transactions logged for ${periodLabel} yet, so I can't compute accurate figures without guessing.`,
      explanation: 'Add a few expenses or import a CSV/Google Pay statement in the Smart Expense Inbox, or try Demo Mode from Onboarding to preview full insights.',
      suggestedAction: 'Tap the Quick Add (+) button to record today\'s income or first expense.',
      assumptions: baseAssumptions,
      metrics: [
        { label: 'Recorded Transactions', value: '0' },
        { label: 'Period', value: periodLabel },
      ],
      relevantTransactionIds: [],
      tone: 'neutral',
    };
  }

  switch (intent) {
    case 'monthly_savings': {
      const targetDiff = monthlySavingsTargetMinor > 0 ? totals.netSavingsMinor - monthlySavingsTargetMinor : 0;
      const onTarget = monthlySavingsTargetMinor > 0 && totals.netSavingsMinor >= monthlySavingsTargetMinor;
      return {
        id: `insight_${Date.now()}`,
        intent,
        title: `Savings Summary — ${periodLabel}`,
        periodLabel,
        headlineFigure: formatMoney(totals.netSavingsMinor, { currency, showSign: totals.netSavingsMinor > 0 }),
        summary:
          totals.netSavingsMinor >= 0
            ? `You saved ${formatMoney(totals.netSavingsMinor, { currency })} in ${periodLabel}${totals.incomeMinor > 0 ? ` (${totals.savingsRate}% of recorded income)` : ''}.`
            : `Your recorded expenses exceeded income by ${formatMoney(Math.abs(totals.netSavingsMinor), { currency })} in ${periodLabel}.`,
        explanation:
          monthlySavingsTargetMinor > 0
            ? onTarget
              ? `That's ${formatMoney(targetDiff, { currency })} above your monthly savings target of ${formatMoney(monthlySavingsTargetMinor, { currency })}.`
              : `You're ${formatMoney(Math.abs(targetDiff), { currency })} below your monthly target of ${formatMoney(monthlySavingsTargetMinor, { currency })}.`
            : 'Set a monthly savings target in Settings to track how close you are each month.',
        suggestedAction:
          totals.netSavingsMinor > 0
            ? 'Consider allocating part of your unallocated savings into a goal in Savings Garden.'
            : 'Review your top spending category or pause discretionary purchases for the rest of the month.',
        assumptions: [...baseAssumptions, 'Net savings = completed income − completed expenses + completed refunds.'],
        metrics: [
          { label: 'Income', value: formatMoney(totals.incomeMinor, { currency }), tone: 'positive' },
          { label: 'Net Expense', value: formatMoney(totals.netExpenseMinor, { currency }), tone: 'warning' },
          { label: 'Savings Rate', value: totals.incomeMinor > 0 ? `${totals.savingsRate}%` : '—' },
        ],
        relevantTransactionIds: monthTxs
          .filter((t) => t.status === 'completed')
          .sort((a, b) => b.amountMinor - a.amountMinor)
          .slice(0, 4)
          .map((t) => t.id),
        tone: totals.netSavingsMinor >= 0 ? 'positive' : 'warning',
      };
    }

    case 'top_spending': {
      const top = breakdown[0];
      if (!top) {
        return {
          id: `insight_${Date.now()}`,
          intent,
          title: `No expenses in ${periodLabel}`,
          periodLabel,
          headlineFigure: formatMoney(0, { currency }),
          summary: `No completed expenses are recorded for ${periodLabel}.`,
          explanation: 'Pending or failed entries are excluded from spending breakdowns.',
          suggestedAction: 'Check Activity if you expect completed expenses this month.',
          assumptions: baseAssumptions,
          metrics: [{ label: 'Pending Excluded', value: formatMoney(totals.pendingExpenseMinor, { currency }) }],
          relevantTransactionIds: [],
          tone: 'neutral',
        };
      }
      const topTxs = monthTxs
        .filter((t) => isCountableExpense(t) && t.categoryId === top.categoryId)
        .sort((a, b) => b.amountMinor - a.amountMinor)
        .slice(0, 4);
      const second = breakdown[1];
      return {
        id: `insight_${Date.now()}`,
        intent,
        title: `Top Category: ${top.categoryName}`,
        periodLabel,
        headlineFigure: formatMoney(top.netExpenseMinor, { currency }),
        summary: `${top.categoryName} accounted for ${top.percentage}% of your ${periodLabel} spending across ${top.transactionCount} transaction${top.transactionCount === 1 ? '' : 's'}.`,
        explanation: second
          ? `Your second largest category was ${second.categoryName} at ${formatMoney(second.netExpenseMinor, { currency })} (${second.percentage}%).`
          : `${top.categoryName} is currently the only spending category recorded this month.`,
        suggestedAction: `Open the What-If Simulator to test trimming ${top.categoryName} by 10–15% next month.`,
        assumptions: baseAssumptions,
        metrics: breakdown.slice(0, 3).map((b) => ({
          label: b.categoryName,
          value: `${formatMoney(b.netExpenseMinor, { currency })} (${b.percentage}%)`,
        })),
        relevantTransactionIds: topTxs.map((t) => t.id),
        tone: 'info',
      };
    }

    case 'spending_change': {
      const diff = totals.netExpenseMinor - prevTotals.netExpenseMinor;
      const pctChange =
        prevTotals.netExpenseMinor > 0
          ? Math.round((diff / prevTotals.netExpenseMinor) * 1000) / 10
          : null;

      // Find largest category increase
      const prevMap = new Map(prevBreakdown.map((b) => [b.categoryId, b.netExpenseMinor]));
      const deltas = breakdown
        .map((b) => ({
          ...b,
          delta: b.netExpenseMinor - (prevMap.get(b.categoryId) ?? 0),
        }))
        .sort((a, b) => b.delta - a.delta);

      const driver = deltas[0];
      const driverTxs = driver
        ? monthTxs
            .filter((t) => isCountableExpense(t) && t.categoryId === driver.categoryId)
            .sort((a, b) => b.amountMinor - a.amountMinor)
            .slice(0, 3)
        : [];

      const direction = diff > 0 ? 'higher' : diff < 0 ? 'lower' : 'unchanged';
      return {
        id: `insight_${Date.now()}`,
        intent,
        title: `vs ${formatMonthLabel(prevMonthKey, false)} Spending`,
        periodLabel,
        headlineFigure: `${diff >= 0 ? '+' : ''}${formatMoney(diff, { currency })}`,
        summary:
          prevTotals.netExpenseMinor === 0
            ? `No expenses were recorded in ${formatMonthLabel(prevMonthKey, true)} for comparison. Current spending is ${formatMoney(totals.netExpenseMinor, { currency })}.`
            : `Spending in ${periodLabel} is ${direction} by ${formatMoney(Math.abs(diff), { currency })}${pctChange !== null ? ` (${Math.abs(pctChange)}%)` : ''} compared to ${formatMonthLabel(prevMonthKey, true)}.`,
        explanation:
          driver && driver.delta > 0
            ? `The biggest driver of the increase is ${driver.categoryName}, up ${formatMoney(driver.delta, { currency })} month-over-month.`
            : 'No category saw a significant jump compared to the previous month.',
        suggestedAction:
          driver && driver.delta > 0
            ? `Inspect your largest ${driver.categoryName} transactions below to see if they were one-off or recurring.`
            : 'Keep up the steady pace and review your upcoming bills in Subscription Radar.',
        assumptions: [...baseAssumptions, 'Comparisons depend on both months being logged consistently.'],
        metrics: [
          { label: formatMonthLabel(prevMonthKey, false), value: formatMoney(prevTotals.netExpenseMinor, { currency }) },
          { label: formatMonthLabel(monthKey, false), value: formatMoney(totals.netExpenseMinor, { currency }) },
          {
            label: 'Change',
            value: pctChange !== null ? `${diff >= 0 ? '+' : ''}${pctChange}%` : '—',
            tone: diff > 0 ? 'warning' : 'positive',
          },
        ],
        relevantTransactionIds: driverTxs.map((t) => t.id),
        tone: diff > 0 ? 'warning' : 'positive',
      };
    }

    case 'over_budget': {
      if (budgetPerf.length === 0) {
        return {
          id: `insight_${Date.now()}`,
          intent,
          title: 'No budgets set yet',
          periodLabel,
          headlineFigure: '0 budgets',
          summary: `You haven't configured monthly category budgets for ${periodLabel}.`,
          explanation: 'Adding budgets lets FinFlow AI alert you gently at 50%, 80%, and 100% usage.',
          suggestedAction: 'Go to More → Budgets to set limits for Food, Shopping, Transport, and Bills.',
          assumptions: baseAssumptions,
          metrics: [],
          relevantTransactionIds: [],
          tone: 'neutral',
        };
      }
      const over = budgetPerf.filter((b) => b.percentUsed >= 100);
      const near = budgetPerf.filter((b) => b.percentUsed >= 80 && b.percentUsed < 100);
      const focus = over[0] ?? near[0] ?? budgetPerf[0];
      const focusTxs = monthTxs
        .filter((t) => isCountableExpense(t) && t.categoryId === focus.budget.categoryId)
        .sort((a, b) => b.amountMinor - a.amountMinor)
        .slice(0, 3);
      return {
        id: `insight_${Date.now()}`,
        intent,
        title:
          over.length > 0
            ? `${over.length} Categor${over.length === 1 ? 'y' : 'ies'} Over Budget`
            : near.length > 0
            ? `${near.length} Categor${near.length === 1 ? 'y' : 'ies'} Near Limit`
            : 'All Budgets on Track',
        periodLabel,
        headlineFigure: `${focus.categoryName} (${Math.round(focus.percentUsed)}%)`,
        summary:
          over.length > 0
            ? `${over.map((o) => `${o.categoryName} (${Math.round(o.percentUsed)}%)`).join(', ')} exceeded your planned limit.`
            : near.length > 0
            ? `${near.map((n) => `${n.categoryName} (${Math.round(n.percentUsed)}%)`).join(', ')} crossed the 80% caution threshold.`
            : `Every tracked budget is currently under 80% usage. Highest is ${focus.categoryName} at ${Math.round(focus.percentUsed)}%.`,
        explanation: `${focus.categoryName}: spent ${formatMoney(focus.spentMinor, { currency })} of ${formatMoney(focus.budget.limitMinor, { currency })}.`,
        suggestedAction:
          over.length > 0
            ? `Review ${focus.categoryName} transactions or adjust next month's limit if your costs have permanently changed.`
            : 'Keep checking your daily Safe-to-Spend allowance to finish the month comfortably.',
        assumptions: baseAssumptions,
        metrics: budgetPerf.slice(0, 3).map((b) => ({
          label: b.categoryName,
          value: `${Math.round(b.percentUsed)}%`,
          tone: b.percentUsed >= 100 ? 'negative' : b.percentUsed >= 80 ? 'warning' : 'positive',
        })),
        relevantTransactionIds: focusTxs.map((t) => t.id),
        tone: over.length > 0 ? 'warning' : 'positive',
      };
    }

    case 'reduce_next_month': {
      // Focus on flexible discretionary categories
      const flexibleNames = new Set(['food', 'shopping', 'entertainment', 'subscriptions', 'transport', 'travel']);
      const flex = breakdown.filter((b) => flexibleNames.has(b.categoryName.toLowerCase()));
      const candidates = flex.length > 0 ? flex : breakdown;
      const topTwo = candidates.slice(0, 2);
      const potential15 = topTwo.reduce((sum, c) => sum + Math.round(c.netExpenseMinor * 0.15), 0);

      return {
        id: `insight_${Date.now()}`,
        intent,
        title: 'Realistic Trim Opportunities',
        periodLabel,
        headlineFigure: `${formatMoney(potential15, { currency })}/mo`,
        summary:
          topTwo.length > 0
            ? `Trimming 15% from ${topTwo.map((t) => t.categoryName).join(' and ')} could free up roughly ${formatMoney(potential15, { currency })} next month (${formatMoney(potential15 * 12, { currency })}/year).`
            : 'No flexible spending categories were recorded yet this month.',
        explanation:
          topTwo.map((c) => `• ${c.categoryName}: ${formatMoney(c.netExpenseMinor, { currency })} → 15% trim is ${formatMoney(Math.round(c.netExpenseMinor * 0.15), { currency })}`).join('\n'),
        suggestedAction: 'Test exact numbers with sliders in More → What-If Simulator without changing your real ledger.',
        assumptions: [...baseAssumptions, 'Uses a simple illustrative 15% reduction on top discretionary categories.'],
        metrics: topTwo.map((c) => ({
          label: `15% off ${c.categoryName}`,
          value: formatMoney(Math.round(c.netExpenseMinor * 0.15), { currency }),
          tone: 'positive',
        })),
        relevantTransactionIds: monthTxs
          .filter((t) => isCountableExpense(t) && topTwo.some((c) => c.categoryId === t.categoryId))
          .sort((a, b) => b.amountMinor - a.amountMinor)
          .slice(0, 3)
          .map((t) => t.id),
        tone: 'info',
      };
    }

    case 'savings_goals': {
      if (goals.length === 0) {
        return {
          id: `insight_${Date.now()}`,
          intent,
          title: 'Start your Savings Garden',
          periodLabel,
          headlineFigure: '0 goals',
          summary: 'You haven\'t created any savings goals yet.',
          explanation: 'Goals help separate planned reserves (emergency fund, laptop, travel) from day-to-day spending.',
          suggestedAction: 'Open More → Savings Goals to plant your first goal.',
          assumptions: baseAssumptions,
          metrics: [],
          relevantTransactionIds: [],
          tone: 'neutral',
        };
      }
      const totalTarget = goals.reduce((s, g) => s + g.targetMinor, 0);
      const totalAlloc = goals.reduce((s, g) => s + g.allocatedMinor, 0);
      const pct = totalTarget > 0 ? Math.round((totalAlloc / totalTarget) * 1000) / 10 : 0;
      const active = goals.filter((g) => !g.isCompleted);
      const lead = active[0] ?? goals[0];
      const remaining = Math.max(0, lead.targetMinor - lead.allocatedMinor);

      return {
        id: `insight_${Date.now()}`,
        intent,
        title: `Savings Garden Progress`,
        periodLabel,
        headlineFigure: `${pct}% funded`,
        summary: `Across ${goals.length} goal${goals.length === 1 ? '' : 's'}, you have allocated ${formatMoney(totalAlloc, { currency })} toward ${formatMoney(totalTarget, { currency })}.`,
        explanation:
          lead.isCompleted
            ? `Congratulations! "${lead.name}" is 100% funded.`
            : `"${lead.name}" still needs ${formatMoney(remaining, { currency })} (target date: ${lead.targetDate}).`,
        suggestedAction:
          totals.netSavingsMinor > 0
            ? `Even setting aside ${formatMoney(Math.round(Math.min(totals.netSavingsMinor, remaining || totals.netSavingsMinor) * 0.5), { currency })} from this month's surplus keeps your momentum strong.`
            : 'Focus on stabilizing monthly cash flow before increasing goal contributions.',
        assumptions: [...baseAssumptions, 'Goal allocations are tracked separately from expenses and never double-counted.'],
        metrics: goals.slice(0, 3).map((g) => ({
          label: g.name,
          value: `${g.targetMinor > 0 ? Math.min(100, Math.round((g.allocatedMinor / g.targetMinor) * 100)) : 0}%`,
          tone: g.isCompleted ? 'positive' : 'neutral',
        })),
        relevantTransactionIds: [],
        tone: pct >= 50 ? 'positive' : 'info',
      };
    }

    case 'subscriptions': {
      const confirmed = recurringExpenses.filter((r) => r.status === 'confirmed');
      const suggested = recurringExpenses.filter((r) => r.status === 'suggested');
      const monthlyTotal = confirmed.reduce(
        (sum, r) => sum + estimateMonthlyEquivalentMinor(r.estimatedAmountMinor, r.frequency),
        0
      );
      return {
        id: `insight_${Date.now()}`,
        intent,
        title: 'Subscription Radar Snapshot',
        periodLabel,
        headlineFigure: `${formatMoney(monthlyTotal, { currency })}/mo`,
        summary:
          confirmed.length > 0
            ? `You have ${confirmed.length} confirmed recurring payment${confirmed.length === 1 ? '' : 's'} totaling ~${formatMoney(monthlyTotal, { currency })}/month (${formatMoney(monthlyTotal * 12, { currency })}/year).`
            : `No confirmed subscriptions yet, though ${suggested.length} suggestion${suggested.length === 1 ? ' is' : 's are'} waiting for review.`,
        explanation:
          confirmed.length > 0
            ? confirmed
                .slice(0, 4)
                .map((r) => `• ${r.name}: ${formatMoney(r.estimatedAmountMinor, { currency })} (${r.frequency}, next: ${r.nextDueDate})`)
                .join('\n')
            : 'Visit Subscription Radar to confirm or dismiss detected recurring payments.',
        suggestedAction: 'Review whether every recurring service still brings value. FinFlow never cancels subscriptions on your behalf.',
        assumptions: [...baseAssumptions, 'Yearly/quarterly plans are averaged into monthly equivalents for comparison.'],
        metrics: [
          { label: 'Confirmed', value: String(confirmed.length) },
          { label: 'Suggestions', value: String(suggested.length) },
          { label: 'Annualized', value: formatMoney(monthlyTotal * 12, { currency }), tone: 'warning' },
        ],
        relevantTransactionIds: confirmed.flatMap((c) => c.supportingTransactionIds).slice(0, 4),
        tone: 'info',
      };
    }

    default: {
      const top = breakdown[0];
      return {
        id: `insight_${Date.now()}`,
        intent: 'general_summary',
        title: `Money Pulse — ${periodLabel}`,
        periodLabel,
        headlineFigure: formatMoney(totals.netSavingsMinor, { currency, showSign: totals.netSavingsMinor > 0 }),
        summary: `In ${periodLabel}, you recorded ${formatMoney(totals.incomeMinor, { currency })} in income and ${formatMoney(totals.netExpenseMinor, { currency })} in net expenses.`,
        explanation: top
          ? `Your largest category is ${top.categoryName} (${formatMoney(top.netExpenseMinor, { currency })}, ${top.percentage}%). Try asking me about budgets, goals, subscriptions, or ways to save next month.`
          : 'Try asking specific questions using the chips below for deeper breakdowns.',
        suggestedAction: 'Pick any suggested question below to inspect your data in detail.',
        assumptions: baseAssumptions,
        metrics: [
          { label: 'Income', value: formatMoney(totals.incomeMinor, { currency }), tone: 'positive' },
          { label: 'Expenses', value: formatMoney(totals.netExpenseMinor, { currency }), tone: 'warning' },
          { label: 'Savings Rate', value: totals.incomeMinor > 0 ? `${totals.savingsRate}%` : '—' },
        ],
        relevantTransactionIds: monthTxs
          .filter((t) => t.status === 'completed')
          .sort((a, b) => b.amountMinor - a.amountMinor)
          .slice(0, 3)
          .map((t) => t.id),
        tone: totals.netSavingsMinor >= 0 ? 'positive' : 'neutral',
      };
    }
  }
}

export function getDailyMoneyPulse(ctx: CoachContext): { title: string; message: string; tone: 'positive' | 'warning' | 'info' } {
  const totals = calculateTotalsForMonth(ctx.transactions, ctx.monthKey);
  if (totals.transactionCount === 0) {
    return {
      title: 'Fresh month, clean slate',
      message: 'Log your first expense or import a statement to unlock your live Money Pulse.',
      tone: 'info',
    };
  }
  const budgetPerf = calculateBudgetPerformance(ctx.budgets, ctx.transactions, ctx.categories, ctx.monthKey);
  const over = budgetPerf.find((b) => b.percentUsed >= 100);
  if (over) {
    return {
      title: `${over.categoryName} crossed its budget`,
      message: `Spent ${formatMoney(over.spentMinor, { currency: ctx.currency })} of ${formatMoney(over.budget.limitMinor, { currency: ctx.currency })}. Tap to ask Coach for ideas.`,
      tone: 'warning',
    };
  }
  if (totals.netSavingsMinor > 0 && totals.incomeMinor > 0) {
    return {
      title: `Saving ${totals.savingsRate}% this month`,
      message: `Net savings stand at ${formatMoney(totals.netSavingsMinor, { currency: ctx.currency })} after ${totals.transactionCount} recorded entries.`,
      tone: 'positive',
    };
  }
  return {
    title: 'Stay mindful of daily spending',
    message: `Net spending is ${formatMoney(totals.netExpenseMinor, { currency: ctx.currency })} so far in ${formatMonthLabel(ctx.monthKey, false)}.`,
    tone: 'info',
  };
}
