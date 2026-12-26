import { Category, RecurrenceFrequency, RecurringExpense, Transaction } from '../types';
import { addDays, diffDays } from '../calculations/dates';
import { generateId } from '../calculations/id';
import { isCountableExpense } from '../calculations/financial';

export interface RecurringCandidate {
  id: string;
  name: string;
  categoryId: string;
  estimatedAmountMinor: number;
  frequency: RecurrenceFrequency;
  nextDueDate: string;
  confidenceScore: number;
  confidenceReason: string;
  supportingTransactionIds: string[];
  averageIntervalDays: number;
}

function normalizeMerchantKey(merchant: string): string {
  return merchant
    .toLowerCase()
    .replace(/\b(upi|gpay|paytm|phonepe|autopay|mandate|pvt|ltd|india|online|order|ref|txn)\b/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
}

function classifyFrequency(avgInterval: number): { freq: RecurrenceFrequency; expected: number } | null {
  if (avgInterval >= 5 && avgInterval <= 9) return { freq: 'weekly', expected: 7 };
  if (avgInterval >= 25 && avgInterval <= 36) return { freq: 'monthly', expected: 30 };
  if (avgInterval >= 80 && avgInterval <= 102) return { freq: 'quarterly', expected: 90 };
  if (avgInterval >= 340 && avgInterval <= 390) return { freq: 'yearly', expected: 365 };
  return null;
}

/**
 * Deterministic Subscription Radar detector.
 * Groups completed expenses by normalized merchant description, checks amount similarity
 * and regular interval cadence, and computes a transparent confidence score.
 */
export function detectRecurringExpenses(
  transactions: Transaction[],
  categories: Category[],
  existingRecurring: RecurringExpense[]
): RecurringCandidate[] {
  const existingKeys = new Set(
    existingRecurring
      .filter((r) => r.status === 'confirmed' || r.status === 'dismissed')
      .map((r) => normalizeMerchantKey(r.name))
  );

  const grouped = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    if (!isCountableExpense(tx)) continue;
    const key = normalizeMerchantKey(tx.merchant);
    if (!key || key.length < 3) continue;
    if (existingKeys.has(key)) continue;
    const list = grouped.get(key) ?? [];
    list.push(tx);
    grouped.set(key, list);
  }

  const candidates: RecurringCandidate[] = [];
  const subCat = categories.find((c) => c.name.toLowerCase() === 'subscriptions');

  for (const [key, list] of grouped.entries()) {
    if (list.length < 2) continue;

    // Sort chronologically ascending
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));

    // Calculate consecutive intervals
    const intervals: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const gap = diffDays(sorted[i - 1].date, sorted[i].date);
      if (gap >= 4) intervals.push(gap);
    }
    if (intervals.length === 0) continue;

    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const classified = classifyFrequency(avgInterval);
    if (!classified) continue;

    // Check amount consistency
    const amounts = sorted.map((t) => t.amountMinor);
    const avgAmount = Math.round(amounts.reduce((a, b) => a + b, 0) / amounts.length);
    if (avgAmount <= 0) continue;
    const maxDeviationRatio = Math.max(...amounts.map((a) => Math.abs(a - avgAmount) / avgAmount));
    if (maxDeviationRatio > 0.25) continue; // Allow minor tax/rounding differences up to 25%

    // Compute interval regularity
    const avgGapDeviation =
      intervals.reduce((s, gap) => s + Math.abs(gap - classified.expected), 0) / intervals.length;

    let score = 45;
    if (sorted.length >= 4) score += 22;
    else if (sorted.length === 3) score += 14;
    else score += 6;

    if (maxDeviationRatio <= 0.02) score += 20;
    else if (maxDeviationRatio <= 0.1) score += 12;
    else score += 5;

    if (avgGapDeviation <= 3) score += 13;
    else if (avgGapDeviation <= 6) score += 7;

    score = Math.min(98, Math.max(40, score));

    const lastTx = sorted[sorted.length - 1];
    const nextDueDate = addDays(lastTx.date, classified.expected);

    const amountDesc =
      maxDeviationRatio <= 0.02
        ? 'exact same amount'
        : `similar amounts (±${Math.round(maxDeviationRatio * 100)}%)`;

    const reason = `${sorted.length} payments spaced ~${Math.round(avgInterval)} days apart with ${amountDesc}.`;

    candidates.push({
      id: generateId('rec'),
      name: lastTx.merchant,
      categoryId: lastTx.categoryId || subCat?.id || categories[0]?.id || 'other',
      estimatedAmountMinor: avgAmount,
      frequency: classified.freq,
      nextDueDate,
      confidenceScore: score,
      confidenceReason: reason,
      supportingTransactionIds: sorted.map((t) => t.id),
      averageIntervalDays: Math.round(avgInterval),
    });
  }

  return candidates.sort((a, b) => b.confidenceScore - a.confidenceScore || b.estimatedAmountMinor - a.estimatedAmountMinor);
}

export function estimateMonthlyEquivalentMinor(amountMinor: number, frequency: RecurrenceFrequency): number {
  switch (frequency) {
    case 'weekly':
      return Math.round((amountMinor * 52) / 12);
    case 'monthly':
      return amountMinor;
    case 'quarterly':
      return Math.round(amountMinor / 3);
    case 'yearly':
      return Math.round(amountMinor / 12);
  }
}
