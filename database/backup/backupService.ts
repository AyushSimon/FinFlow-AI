import {
  Budget,
  Category,
  GoalContribution,
  ImportBatch,
  Profile,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  UserPreferences,
} from '../../domain/types';
import { CURRENT_SCHEMA_VERSION } from '../schema/schema';

export const BACKUP_FORMAT_ID = 'finflow-ai-workspace-backup';
export const BACKUP_FORMAT_VERSION = 1;

export interface WorkspaceBackupFile {
  format: typeof BACKUP_FORMAT_ID;
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  data: {
    profile: Profile;
    preferences: UserPreferences;
    categories: Category[];
    transactions: Transaction[];
    budgets: Budget[];
    goals: SavingsGoal[];
    contributions: GoalContribution[];
    recurringExpenses: RecurringExpense[];
    importBatches: ImportBatch[];
  };
  checksum: string;
}

export interface BackupValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  backup?: WorkspaceBackupFile;
  summary?: {
    profileName: string;
    currency: string;
    exportedAt: string;
    transactionCount: number;
    categoryCount: number;
    budgetCount: number;
    goalCount: number;
    contributionCount: number;
    recurringCount: number;
    batchCount: number;
  };
}

export interface BackupConflictReport {
  overlappingTransactionIds: number;
  overlappingGoalIds: number;
  overlappingBudgetKeys: number;
  totalExistingTransactions: number;
}

function computeSimpleChecksum(payloadJson: string): string {
  let h1 = 0xdeadbeef ^ payloadJson.length;
  let h2 = 0x41c6ce57 ^ payloadJson.length;
  for (let i = 0; i < payloadJson.length; i++) {
    const ch = payloadJson.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'));
}

export function serializeWorkspaceBackup(
  data: WorkspaceBackupFile['data'],
  appVersion = '1.0.0'
): string {
  const payloadJson = JSON.stringify(data);
  const backup: WorkspaceBackupFile = {
    format: BACKUP_FORMAT_ID,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    appVersion,
    data,
    checksum: computeSimpleChecksum(payloadJson),
  };
  return JSON.stringify(backup, null, 2);
}

export function validateBackupJson(rawJson: string): BackupValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { valid: false, errors: ['File is not valid JSON.'], warnings };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, errors: ['Backup structure is empty or invalid.'], warnings };
  }

  const b = parsed as Partial<WorkspaceBackupFile>;
  if (b.format !== BACKUP_FORMAT_ID) {
    errors.push('Not a recognized FinFlow AI workspace backup file. Note: Excel reports cannot be restored as backups.');
  }
  if (typeof b.formatVersion !== 'number' || b.formatVersion > BACKUP_FORMAT_VERSION) {
    errors.push(`Unsupported backup format version (${String(b.formatVersion)}). Please update FinFlow AI.`);
  }
  if (!b.data || typeof b.data !== 'object') {
    errors.push('Backup is missing workspace data.');
    return { valid: false, errors, warnings };
  }

  const d = b.data;
  if (!d.profile?.id || !d.profile?.name) errors.push('Backup is missing valid profile metadata.');
  if (!Array.isArray(d.categories)) errors.push('Backup is missing categories array.');
  if (!Array.isArray(d.transactions)) errors.push('Backup is missing transactions array.');
  if (!Array.isArray(d.budgets)) errors.push('Backup is missing budgets array.');
  if (!Array.isArray(d.goals)) errors.push('Backup is missing savings goals array.');

  // Verify checksum integrity
  if (b.checksum) {
    const expected = computeSimpleChecksum(JSON.stringify(d));
    if (expected !== b.checksum) {
      warnings.push('Checksum mismatch detected — this backup file may have been edited externally.');
    }
  } else {
    warnings.push('Backup file does not contain an integrity checksum.');
  }

  if (typeof b.schemaVersion === 'number' && b.schemaVersion > CURRENT_SCHEMA_VERSION) {
    errors.push(`Backup schema version (${b.schemaVersion}) is newer than this app (${CURRENT_SCHEMA_VERSION}).`);
  }

  // Validate monetary fields are finite integers
  const badTxCount = (d.transactions ?? []).filter(
    (t) => !t?.id || typeof t.amountMinor !== 'number' || !Number.isFinite(t.amountMinor) || t.amountMinor < 0
  ).length;
  if (badTxCount > 0) {
    errors.push(`${badTxCount} transaction record(s) have invalid ID or amount fields.`);
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  return {
    valid: true,
    errors,
    warnings,
    backup: b as WorkspaceBackupFile,
    summary: {
      profileName: d.profile.name,
      currency: d.profile.currency || 'INR',
      exportedAt: b.exportedAt || 'Unknown',
      transactionCount: d.transactions.length,
      categoryCount: d.categories.length,
      budgetCount: d.budgets.length,
      goalCount: d.goals.length,
      contributionCount: (d.contributions ?? []).length,
      recurringCount: (d.recurringExpenses ?? []).length,
      batchCount: (d.importBatches ?? []).length,
    },
  };
}

export function detectBackupConflicts(
  backup: WorkspaceBackupFile,
  existing: {
    transactions: Transaction[];
    goals: SavingsGoal[];
    budgets: Budget[];
  }
): BackupConflictReport {
  const existingTxIds = new Set(existing.transactions.map((t) => t.id));
  const existingGoalIds = new Set(existing.goals.map((g) => g.id));
  const existingBudgetKeys = new Set(existing.budgets.map((b) => `${b.categoryId}_${b.month}`));

  return {
    overlappingTransactionIds: backup.data.transactions.filter((t) => existingTxIds.has(t.id)).length,
    overlappingGoalIds: backup.data.goals.filter((g) => existingGoalIds.has(g.id)).length,
    overlappingBudgetKeys: backup.data.budgets.filter((b) => existingBudgetKeys.has(`${b.categoryId}_${b.month}`)).length,
    totalExistingTransactions: existing.transactions.length,
  };
}
