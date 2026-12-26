export type TransactionType = 'income' | 'expense' | 'transfer' | 'refund';
export type TransactionStatus = 'completed' | 'pending' | 'failed';
export type PaymentMethod = 'upi' | 'cash' | 'debit_card' | 'credit_card' | 'bank_transfer' | 'other';
export type ImportSource = 'manual' | 'csv' | 'xlsx' | 'gpay_statement' | 'pdf' | 'shared_text' | 'demo' | 'restore';
export type WorkspaceType = 'real' | 'demo';

export type PeriodPreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'previous_month'
  | 'this_year'
  | 'custom';

export interface Profile {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  monthlyIncomeMinor: number;
  monthlySavingsTargetMinor: number;
  workspaceType: WorkspaceType;
  avatarEmoji?: string;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  profileId: string;
  name: string;
  icon: string;
  color: string;
  kind: 'expense' | 'income' | 'both';
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  profileId: string;
  /** Integer minor units (e.g., INR paise: ₹10.50 = 1050). Always non-negative. */
  amountMinor: number;
  currency: string;
  type: TransactionType;
  categoryId: string;
  merchant: string;
  /** Local ISO date YYYY-MM-DD in the user's workspace timezone */
  date: string;
  /** Local 24h time HH:mm */
  time: string;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  notes: string;
  importSource: ImportSource;
  importBatchId?: string | null;
  externalRef?: string | null;
  isCardRepayment?: boolean;
  linkedTransactionId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  profileId: string;
  categoryId: string;
  /** Month key YYYY-MM */
  month: string;
  limitMinor: number;
  currency: string;
  alertThresholds: number[]; // e.g. [50, 80, 100]
  reminderEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type GoalIconType = 'emergency' | 'laptop' | 'travel' | 'education' | 'phone' | 'home' | 'vehicle' | 'custom';

export interface SavingsGoal {
  id: string;
  profileId: string;
  name: string;
  icon: GoalIconType;
  targetMinor: number;
  allocatedMinor: number;
  currency: string;
  targetDate: string; // YYYY-MM-DD
  color: string;
  notes: string;
  isCompleted: boolean;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoalContribution {
  id: string;
  profileId: string;
  goalId: string;
  /** Positive for contribution, negative for withdrawal/correction */
  amountMinor: number;
  date: string;
  note: string;
  createdAt: string;
}

export type RecurrenceFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type RecurringStatus = 'suggested' | 'confirmed' | 'dismissed';

export interface RecurringExpense {
  id: string;
  profileId: string;
  name: string;
  categoryId: string;
  estimatedAmountMinor: number;
  currency: string;
  frequency: RecurrenceFrequency;
  nextDueDate: string; // YYYY-MM-DD
  status: RecurringStatus;
  confidenceScore: number; // 0-100
  confidenceReason: string;
  supportingTransactionIds: string[];
  reminderEnabled: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImportBatch {
  id: string;
  profileId: string;
  source: ImportSource;
  fileName: string;
  totalRows: number;
  importedRows: number;
  skippedDuplicates: number;
  pendingRows: number;
  status: 'completed' | 'undone';
  createdAt: string;
}

export interface ImportItem {
  id: string;
  batchId: string;
  profileId: string;
  transactionId?: string | null;
  rawText: string;
  rowHash: string;
  status: 'imported' | 'skipped_duplicate' | 'skipped_user' | 'failed';
  errorMessage?: string | null;
  createdAt: string;
}

export interface UserPreferences {
  id: string;
  profileId: string;
  themeMode: 'dark' | 'light' | 'system';
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  budgetRemindersEnabled: boolean;
  backupRemindersEnabled: boolean;
  billRemindersEnabled: boolean;
  lastBackupAt?: string | null;
  safeToSpendBufferMinor: number;
  safeToSpendIncludeBills: boolean;
  safeToSpendIncludeSavingsTarget: boolean;
  safeToSpendOpeningBalanceMinor: number;
  updatedAt: string;
}

export type NewsCategory =
  | 'India'
  | 'Economy'
  | 'Banking'
  | 'RBI'
  | 'UPI'
  | 'Government'
  | 'Personal Finance'
  | 'Technology'
  | 'World'
  | 'State News';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  source: string;
  sourceUrl: string;
  link: string;
  category: NewsCategory;
  publishedAt: string;
  fetchedAt: string;
  isBookmarked?: boolean;
}

export interface FinancialTotals {
  incomeMinor: number;
  grossExpenseMinor: number;
  refundMinor: number;
  netExpenseMinor: number;
  netSavingsMinor: number;
  savingsRate: number; // 0..100+ or negative; 0 when income === 0
  transferMinor: number;
  pendingExpenseMinor: number;
  failedCount: number;
  transactionCount: number;
}

export interface CategorySummary {
  categoryId: string;
  categoryName: string;
  color: string;
  icon: string;
  grossExpenseMinor: number;
  refundMinor: number;
  netExpenseMinor: number;
  percentage: number;
  transactionCount: number;
}

export interface DailyTotal {
  date: string; // YYYY-MM-DD
  incomeMinor: number;
  expenseMinor: number;
  refundMinor: number;
  netMinor: number;
  transactionCount: number;
}

export interface MonthlyTotal {
  month: string; // YYYY-MM
  label: string;
  incomeMinor: number;
  expenseMinor: number;
  refundMinor: number;
  netSavingsMinor: number;
  savingsRate: number;
}

export interface YearlyTotal {
  year: string; // YYYY
  incomeMinor: number;
  expenseMinor: number;
  refundMinor: number;
  netSavingsMinor: number;
  savingsRate: number;
}

export interface BudgetPerformance {
  budget: Budget;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  spentMinor: number;
  remainingMinor: number;
  percentUsed: number;
  alertLevel: 'ok' | 'info_50' | 'warning_80' | 'over_100';
}

export interface SafeToSpendResult {
  dailyAllowanceMinor: number;
  remainingSpendableMinor: number;
  remainingDays: number;
  availableFundsMinor: number;
  remainingBudgetMinor: number;
  upcomingBillsMinor: number;
  savingsReserveMinor: number;
  assumptions: string[];
  missingInfo: string[];
  method: 'budget_based' | 'funds_based' | 'blended';
}
