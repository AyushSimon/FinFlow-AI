jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: '/tmp/',
  EncodingType: { Base64: 'base64', UTF8: 'utf8' },
  writeAsStringAsync: jest.fn(),
  readAsStringAsync: jest.fn(),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(false),
  shareAsync: jest.fn(),
}));

import * as XLSX from 'xlsx';
import { buildDemoBundle } from '../../domain/demo/seedData';
import { buildExcelWorkbookBase64, buildTransactionsCsv } from '../../services/exports/exportService';
import { calculateCategoryBreakdown, calculateTotalsForMonth } from '../../domain/calculations/financial';

describe('Exports & 100-user / 100,000-transaction scale benchmark', () => {
  test('generates valid Excel workbook with all 8 required sheets and CSV', () => {
    const demo = buildDemoBundle('2026-12-26');
    const base64 = buildExcelWorkbookBase64({
      profile: demo.profile,
      categories: demo.categories,
      transactions: demo.transactions,
      budgets: demo.budgets,
      goals: demo.goals,
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      periodLabel: '2026',
    });

    const wb = XLSX.read(base64, { type: 'base64' });
    expect(wb.SheetNames).toEqual([
      'Summary',
      'Transactions',
      'Daily Totals',
      'Monthly Totals',
      'Yearly Totals',
      'Category Breakdown',
      'Budget Performance',
      'Savings Goals',
    ]);

    const csv = buildTransactionsCsv(demo.transactions.slice(0, 10), demo.categories, 'INR');
    expect(csv.split('\n').length).toBe(11);
  });

  test('processes 100 independent users with 100,000+ transactions cleanly', () => {
    const demo = buildDemoBundle('2026-12-26');
    const startMs = Date.now();
    let totalProcessed = 0;

    for (let u = 0; u < 100; u++) {
      // Synthesize ~1,020 transactions per user (102,000 total across 100 independent workspaces)
      const userTxs = [];
      for (let m = 0; m < 12; m++) {
        const mk = `2026-${String(m + 1).padStart(2, '0')}`;
        for (let i = 0; i < 85; i++) {
          const day = String((i % 28) + 1).padStart(2, '0');
          userTxs.push({
            ...demo.transactions[i % demo.transactions.length],
            id: `u${u}_m${m}_i${i}`,
            profileId: `user_${u}`,
            date: `${mk}-${day}`,
            amountMinor: ((i + u) % 50 + 1) * 10000,
          });
        }
      }
      totalProcessed += userTxs.length;
      const monthTotals = calculateTotalsForMonth(userTxs, '2026-12');
      const catBreak = calculateCategoryBreakdown(userTxs, demo.categories);
      expect(monthTotals.transactionCount).toBe(85);
      expect(catBreak.length).toBeGreaterThan(0);
    }

    const elapsedMs = Date.now() - startMs;
    expect(totalProcessed).toBeGreaterThanOrEqual(100000);
    // eslint-disable-next-line no-console
    console.log(`[SCALE BENCHMARK] 100 users, ${totalProcessed} transactions aggregated in ${elapsedMs}ms`);
    expect(elapsedMs).toBeLessThan(15000);
  });
});
