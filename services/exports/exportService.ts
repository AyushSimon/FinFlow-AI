import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  Budget,
  Category,
  Profile,
  SavingsGoal,
  Transaction,
} from '../../domain/types';
import {
  calculateBudgetPerformance,
  calculateCategoryBreakdown,
  calculateDailyTotals,
  calculateMonthlyTotals,
  calculateTotals,
  calculateYearlyTotals,
} from '../../domain/calculations/financial';
import { formatMoney, minorToMajor } from '../../domain/calculations/money';
import { getMonthKey } from '../../domain/calculations/dates';

export interface ExportWorkbookInput {
  profile: Profile;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  startDate: string;
  endDate: string;
  periodLabel: string;
}

/**
 * Generates an 8-sheet local Excel workbook (.xlsx) using SheetJS with zero paid APIs.
 * Sheets:
 * 1. Summary
 * 2. Transactions
 * 3. Daily Totals
 * 4. Monthly Totals
 * 5. Yearly Totals
 * 6. Category Breakdown
 * 7. Budget Performance
 * 8. Savings Goals
 */
export function buildExcelWorkbookBase64(input: ExportWorkbookInput): string {
  const { profile, categories, transactions, budgets, goals, startDate, endDate, periodLabel } = input;
  const currency = profile.currency || 'INR';
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  const rangeTxs = transactions.filter((t) => t.date >= startDate && t.date <= endDate);
  const totals = calculateTotals(rangeTxs);
  const daily = calculateDailyTotals(rangeTxs, startDate, endDate, false);
  const monthly = calculateMonthlyTotals(transactions);
  const yearly = calculateYearlyTotals(transactions);
  const catBreakdown = calculateCategoryBreakdown(rangeTxs, categories);
  const monthKey = getMonthKey(endDate);
  const budgetPerf = calculateBudgetPerformance(budgets, transactions, categories, monthKey);

  const wb = XLSX.utils.book_new();

  // 1. Summary
  const summaryRows = [
    ['FinFlow AI — Financial Report', ''],
    ['Workspace', profile.name],
    ['Workspace Type', profile.workspaceType === 'demo' ? 'Demo (Fictional Data)' : 'Local Personal Workspace'],
    ['Period', periodLabel],
    ['Date Range', `${startDate} to ${endDate}`],
    ['Currency', currency],
    ['Generated At', new Date().toISOString()],
    ['', ''],
    ['Metric', `Amount (${currency})`],
    ['Completed Income', minorToMajor(totals.incomeMinor)],
    ['Gross Completed Expenses', minorToMajor(totals.grossExpenseMinor)],
    ['Completed Refunds', minorToMajor(totals.refundMinor)],
    ['Net Expenses', minorToMajor(totals.netExpenseMinor)],
    ['Net Savings', minorToMajor(totals.netSavingsMinor)],
    ['Savings Rate (%)', totals.incomeMinor > 0 ? totals.savingsRate : 0],
    ['Internal Transfers / Card Repayments (Excluded)', minorToMajor(totals.transferMinor)],
    ['Pending Expenses (Excluded from Completed Totals)', minorToMajor(totals.pendingExpenseMinor)],
    ['Failed Payments Count (Excluded)', totals.failedCount],
    ['Total Transactions in Period', totals.transactionCount],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 44 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  // 2. Transactions
  const txRows = rangeTxs.map((t) => ({
    Date: t.date,
    Time: t.time,
    Type: t.type,
    Category: catMap.get(t.categoryId) ?? 'Other',
    Merchant: t.merchant,
    [`Amount (${currency})`]: minorToMajor(t.amountMinor),
    Formatted: formatMoney(t.amountMinor, { currency }),
    PaymentMethod: t.paymentMethod.replace('_', ' '),
    Status: t.status,
    CardRepayment: t.isCardRepayment ? 'Yes' : 'No',
    Source: t.importSource,
    Notes: t.notes,
  }));
  const wsTx = XLSX.utils.json_to_sheet(txRows.length ? txRows : [{ Note: 'No transactions in selected period' }]);
  wsTx['!cols'] = [{ wch: 12 }, { wch: 8 }, { wch: 10 }, { wch: 16 }, { wch: 26 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transactions');

  // 3. Daily Totals
  const dailyRows = daily.map((d) => ({
    Date: d.date,
    [`Income (${currency})`]: minorToMajor(d.incomeMinor),
    [`Expense (${currency})`]: minorToMajor(d.expenseMinor),
    [`Refund (${currency})`]: minorToMajor(d.refundMinor),
    [`Net (${currency})`]: minorToMajor(d.netMinor),
    Count: d.transactionCount,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(dailyRows.length ? dailyRows : [{ Note: 'No completed transactions in range' }]),
    'Daily Totals'
  );

  // 4. Monthly Totals
  const monthlyRows = monthly.map((m) => ({
    Month: m.month,
    [`Income (${currency})`]: minorToMajor(m.incomeMinor),
    [`Net Expense (${currency})`]: minorToMajor(m.expenseMinor),
    [`Refunds (${currency})`]: minorToMajor(m.refundMinor),
    [`Net Savings (${currency})`]: minorToMajor(m.netSavingsMinor),
    'Savings Rate (%)': m.savingsRate,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(monthlyRows.length ? monthlyRows : [{ Note: 'No monthly history yet' }]),
    'Monthly Totals'
  );

  // 5. Yearly Totals
  const yearlyRows = yearly.map((y) => ({
    Year: y.year,
    [`Income (${currency})`]: minorToMajor(y.incomeMinor),
    [`Net Expense (${currency})`]: minorToMajor(y.expenseMinor),
    [`Refunds (${currency})`]: minorToMajor(y.refundMinor),
    [`Net Savings (${currency})`]: minorToMajor(y.netSavingsMinor),
    'Savings Rate (%)': y.savingsRate,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(yearlyRows.length ? yearlyRows : [{ Note: 'No yearly history yet' }]),
    'Yearly Totals'
  );

  // 6. Category Breakdown
  const catRows = catBreakdown.map((c) => ({
    Category: c.categoryName,
    [`Gross Expense (${currency})`]: minorToMajor(c.grossExpenseMinor),
    [`Refunds (${currency})`]: minorToMajor(c.refundMinor),
    [`Net Expense (${currency})`]: minorToMajor(c.netExpenseMinor),
    'Share (%)': c.percentage,
    Transactions: c.transactionCount,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(catRows.length ? catRows : [{ Note: 'No expenses in selected period' }]),
    'Category Breakdown'
  );

  // 7. Budget Performance
  const budgetRows = budgetPerf.map((b) => ({
    Month: b.budget.month,
    Category: b.categoryName,
    [`Budget Limit (${currency})`]: minorToMajor(b.budget.limitMinor),
    [`Spent (${currency})`]: minorToMajor(b.spentMinor),
    [`Remaining (${currency})`]: minorToMajor(b.remainingMinor),
    'Used (%)': b.percentUsed,
    Status: b.alertLevel,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(budgetRows.length ? budgetRows : [{ Note: `No budgets set for ${monthKey}` }]),
    'Budget Performance'
  );

  // 8. Savings Goals
  const goalRows = goals.map((g) => ({
    Goal: g.name,
    [`Target (${currency})`]: minorToMajor(g.targetMinor),
    [`Allocated (${currency})`]: minorToMajor(g.allocatedMinor),
    [`Remaining (${currency})`]: minorToMajor(Math.max(0, g.targetMinor - g.allocatedMinor)),
    'Progress (%)': g.targetMinor > 0 ? Math.min(100, Math.round((g.allocatedMinor / g.targetMinor) * 1000) / 10) : 0,
    'Target Date': g.targetDate,
    Completed: g.isCompleted ? 'Yes' : 'No',
    Notes: g.notes,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(goalRows.length ? goalRows : [{ Note: 'No savings goals yet' }]),
    'Savings Goals'
  );

  return XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  categories: Category[],
  currency = 'INR'
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const headers = ['Date', 'Time', 'Type', 'Category', 'Merchant', `Amount (${currency})`, 'Payment Method', 'Status', 'Card Repayment', 'Source', 'Notes'];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const t of transactions) {
    lines.push(
      [
        t.date,
        t.time,
        t.type,
        catMap.get(t.categoryId) ?? 'Other',
        t.merchant,
        minorToMajor(t.amountMinor).toFixed(2),
        t.paymentMethod,
        t.status,
        t.isCardRepayment ? 'Yes' : 'No',
        t.importSource,
        t.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}

export async function exportAndShareExcel(input: ExportWorkbookInput): Promise<string> {
  const base64 = buildExcelWorkbookBase64(input);
  const safeName = `FinFlow-Report-${input.startDate}-to-${input.endDate}.xlsx`.replace(/[^a-zA-Z0-9._-]/g, '-');
  const uri = `${FileSystem.cacheDirectory}${safeName}`;
  await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Share FinFlow Excel Report',
      UTI: 'com.microsoft.excel.xlsx',
    });
  }
  return uri;
}

export async function exportAndShareCsv(
  transactions: Transaction[],
  categories: Category[],
  currency: string,
  fileNameBase: string
): Promise<string> {
  const csv = buildTransactionsCsv(transactions, categories, currency);
  const safeName = `${fileNameBase}.csv`.replace(/[^a-zA-Z0-9._-]/g, '-');
  const uri = `${FileSystem.cacheDirectory}${safeName}`;
  await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Share FinFlow CSV Export',
    });
  }
  return uri;
}

export async function exportAndShareBackupFile(jsonContent: string, profileName: string): Promise<string> {
  const dateTag = new Date().toISOString().slice(0, 10);
  const safeProfile = profileName.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'workspace';
  const fileName = `FinFlow-Backup-${safeProfile}-${dateTag}.finflow.json`;
  const uri = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(uri, jsonContent, { encoding: FileSystem.EncodingType.UTF8 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/json',
      dialogTitle: 'Save FinFlow Workspace Backup',
    });
  }
  return uri;
}

/**
 * Parse user-selected CSV or XLSX statement file into row objects for column mapping.
 */
export function parseTabularFileContent(
  content: string,
  isBase64Excel: boolean
): { headers: string[]; rows: Record<string, string>[] } {
  const wb = isBase64Excel
    ? XLSX.read(content, { type: 'base64' })
    : XLSX.read(content, { type: 'string' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return { headers: [], rows: [] };
  const sheet = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '', raw: false });
  if (rawRows.length === 0) return { headers: [], rows: [] };
  const headers = Object.keys(rawRows[0]);
  const rows = rawRows.map((r) => {
    const out: Record<string, string> = {};
    for (const h of headers) out[h] = String(r[h] ?? '').trim();
    return out;
  });
  return { headers, rows };
}

export function autoMapStatementColumns(headers: string[]) {
  const find = (patterns: string[]) =>
    headers.find((h) => patterns.some((p) => h.toLowerCase().includes(p))) ?? '';
  return {
    date: find(['date', 'time', 'txn date', 'value date']),
    merchant: find(['description', 'merchant', 'narration', 'particular', 'name', 'to', 'payee', 'details']),
    amount: find(['amount', 'amt', 'value', 'total', 'inr', 'rs']),
    debit: find(['debit', 'withdrawal', 'paid', 'dr']),
    credit: find(['credit', 'deposit', 'received', 'cr']),
    type: find(['type', 'dr/cr', 'direction', 'status']),
    ref: find(['ref', 'utr', 'upi id', 'transaction id', 'txn id', 'order id']),
    notes: find(['note', 'remark', 'comment']),
  };
}
