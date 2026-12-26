import * as SQLite from 'expo-sqlite';
import {
  Budget,
  Category,
  GoalContribution,
  ImportBatch,
  ImportItem,
  NewsArticle,
  Profile,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  UserPreferences,
} from '../../domain/types';
import { runMigrations, SqlExecutor } from '../migrations/migrations';
import { DEFAULT_CATEGORIES } from '../../domain/categorization/categorizer';
import { generateId } from '../../domain/calculations/id';
import { buildDemoBundle } from '../../domain/demo/seedData';
import { getLocalDateString } from '../../domain/calculations/dates';

const DB_NAME = 'finflow_ai.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = await SQLite.openDatabaseAsync(DB_NAME);
    await runMigrations(db as unknown as SqlExecutor);
    dbInstance = db;
    return db;
  })();

  return initPromise;
}

/* -------------------- MAPPERS -------------------- */

function mapProfile(r: Record<string, unknown>): Profile {
  return {
    id: String(r.id),
    name: String(r.name),
    currency: String(r.currency),
    timezone: String(r.timezone),
    monthlyIncomeMinor: Number(r.monthly_income_minor ?? 0),
    monthlySavingsTargetMinor: Number(r.monthly_savings_target_minor ?? 0),
    workspaceType: r.workspace_type === 'demo' ? 'demo' : 'real',
    avatarEmoji: r.avatar_emoji ? String(r.avatar_emoji) : '✨',
    onboardingCompleted: Boolean(r.onboarding_completed),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapPreferences(r: Record<string, unknown>): UserPreferences {
  return {
    id: String(r.id),
    profileId: String(r.profile_id),
    themeMode: (r.theme_mode as UserPreferences['themeMode']) || 'dark',
    hapticsEnabled: Boolean(r.haptics_enabled),
    reducedMotion: Boolean(r.reduced_motion),
    budgetRemindersEnabled: Boolean(r.budget_reminders_enabled),
    backupRemindersEnabled: Boolean(r.backup_reminders_enabled),
    billRemindersEnabled: Boolean(r.bill_reminders_enabled),
    lastBackupAt: r.last_backup_at ? String(r.last_backup_at) : null,
    safeToSpendBufferMinor: Number(r.safe_to_spend_buffer_minor ?? 0),
    safeToSpendIncludeBills: Boolean(r.safe_to_spend_include_bills),
    safeToSpendIncludeSavingsTarget: Boolean(r.safe_to_spend_include_savings_target),
    safeToSpendOpeningBalanceMinor: Number(r.safe_to_spend_opening_balance_minor ?? 0),
    updatedAt: String(r.updated_at),
  };
}

function mapCategory(r: Record<string, unknown>): Category {
  return {
    id: String(r.id),
    profileId: String(r.profile_id),
    name: String(r.name),
    icon: String(r.icon),
    color: String(r.color),
    kind: (r.kind as Category['kind']) || 'expense',
    isDefault: Boolean(r.is_default),
    sortOrder: Number(r.sort_order ?? 0),
    createdAt: String(r.created_at),
  };
}

function mapTransaction(r: Record<string, unknown>): Transaction {
  return {
    id: String(r.id),
    profileId: String(r.profile_id),
    amountMinor: Number(r.amount_minor ?? 0),
    currency: String(r.currency),
    type: r.type as Transaction['type'],
    categoryId: String(r.category_id),
    merchant: String(r.merchant),
    date: String(r.date),
    time: String(r.time ?? '12:00'),
    paymentMethod: r.payment_method as Transaction['paymentMethod'],
    status: r.status as Transaction['status'],
    notes: String(r.notes ?? ''),
    importSource: (r.import_source as Transaction['importSource']) || 'manual',
    importBatchId: r.import_batch_id ? String(r.import_batch_id) : null,
    externalRef: r.external_ref ? String(r.external_ref) : null,
    isCardRepayment: Boolean(r.is_card_repayment),
    linkedTransactionId: r.linked_transaction_id ? String(r.linked_transaction_id) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapBudget(r: Record<string, unknown>): Budget {
  let thresholds = [50, 80, 100];
  try {
    const parsed = JSON.parse(String(r.alert_thresholds || '[50,80,100]'));
    if (Array.isArray(parsed)) thresholds = parsed.map(Number);
  } catch {
    // default
  }
  return {
    id: String(r.id),
    profileId: String(r.profile_id),
    categoryId: String(r.category_id),
    month: String(r.month),
    limitMinor: Number(r.limit_minor ?? 0),
    currency: String(r.currency),
    alertThresholds: thresholds,
    reminderEnabled: Boolean(r.reminder_enabled),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapGoal(r: Record<string, unknown>): SavingsGoal {
  return {
    id: String(r.id),
    profileId: String(r.profile_id),
    name: String(r.name),
    icon: (r.icon as SavingsGoal['icon']) || 'custom',
    targetMinor: Number(r.target_minor ?? 0),
    allocatedMinor: Number(r.allocated_minor ?? 0),
    currency: String(r.currency),
    targetDate: String(r.target_date),
    color: String(r.color ?? '#36D6B1'),
    notes: String(r.notes ?? ''),
    isCompleted: Boolean(r.is_completed),
    completedAt: r.completed_at ? String(r.completed_at) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapContribution(r: Record<string, unknown>): GoalContribution {
  return {
    id: String(r.id),
    profileId: String(r.profile_id),
    goalId: String(r.goal_id),
    amountMinor: Number(r.amount_minor ?? 0),
    date: String(r.date),
    note: String(r.note ?? ''),
    createdAt: String(r.created_at),
  };
}

function mapRecurring(r: Record<string, unknown>): RecurringExpense {
  let ids: string[] = [];
  try {
    const parsed = JSON.parse(String(r.supporting_transaction_ids || '[]'));
    if (Array.isArray(parsed)) ids = parsed.map(String);
  } catch {
    // default
  }
  return {
    id: String(r.id),
    profileId: String(r.profile_id),
    name: String(r.name),
    categoryId: String(r.category_id),
    estimatedAmountMinor: Number(r.estimated_amount_minor ?? 0),
    currency: String(r.currency),
    frequency: r.frequency as RecurringExpense['frequency'],
    nextDueDate: String(r.next_due_date),
    status: r.status as RecurringExpense['status'],
    confidenceScore: Number(r.confidence_score ?? 50),
    confidenceReason: String(r.confidence_reason ?? ''),
    supportingTransactionIds: ids,
    reminderEnabled: Boolean(r.reminder_enabled),
    notes: String(r.notes ?? ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapImportBatch(r: Record<string, unknown>): ImportBatch {
  return {
    id: String(r.id),
    profileId: String(r.profile_id),
    source: r.source as ImportBatch['source'],
    fileName: String(r.file_name),
    totalRows: Number(r.total_rows ?? 0),
    importedRows: Number(r.imported_rows ?? 0),
    skippedDuplicates: Number(r.skipped_duplicates ?? 0),
    pendingRows: Number(r.pending_rows ?? 0),
    status: (r.status as ImportBatch['status']) || 'completed',
    createdAt: String(r.created_at),
  };
}

/* -------------------- APP META -------------------- */

export async function getAppMeta(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_meta WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setAppMeta(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO app_meta (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    key,
    value,
    new Date().toISOString()
  );
}

/* -------------------- PROFILES & WORKSPACES -------------------- */

export async function listProfiles(): Promise<Profile[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM profiles ORDER BY created_at ASC');
  return rows.map(mapProfile);
}

export async function getProfile(profileId: string): Promise<Profile | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM profiles WHERE id = ?', profileId);
  return row ? mapProfile(row) : null;
}

export async function createLocalProfile(params: {
  id?: string;
  name: string;
  currency?: string;
  timezone?: string;
  monthlyIncomeMinor?: number;
  monthlySavingsTargetMinor?: number;
  themeMode?: 'dark' | 'light' | 'system';
  avatarEmoji?: string;
}): Promise<{ profile: Profile; preferences: UserPreferences; categories: Category[] }> {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = params.id ?? generateId('profile');

  const profile: Profile = {
    id,
    name: params.name.trim() || 'My Workspace',
    currency: params.currency ?? 'INR',
    timezone: params.timezone ?? 'Asia/Kolkata',
    monthlyIncomeMinor: params.monthlyIncomeMinor ?? 0,
    monthlySavingsTargetMinor: params.monthlySavingsTargetMinor ?? 0,
    workspaceType: 'real',
    avatarEmoji: params.avatarEmoji ?? '💎',
    onboardingCompleted: true,
    createdAt: now,
    updatedAt: now,
  };

  const preferences: UserPreferences = {
    id: generateId('pref'),
    profileId: id,
    themeMode: params.themeMode ?? 'dark',
    hapticsEnabled: true,
    reducedMotion: false,
    budgetRemindersEnabled: true,
    backupRemindersEnabled: true,
    billRemindersEnabled: true,
    lastBackupAt: null,
    safeToSpendBufferMinor: 0,
    safeToSpendIncludeBills: true,
    safeToSpendIncludeSavingsTarget: true,
    safeToSpendOpeningBalanceMinor: 0,
    updatedAt: now,
  };

  const categories: Category[] = DEFAULT_CATEGORIES.map((d) => ({
    id: `cat_${id}_${d.key}`,
    profileId: id,
    name: d.name,
    icon: d.icon,
    color: d.color,
    kind: d.kind,
    isDefault: true,
    sortOrder: d.sortOrder,
    createdAt: now,
  }));

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO profiles (id, name, currency, timezone, monthly_income_minor, monthly_savings_target_minor, workspace_type, avatar_emoji, onboarding_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      profile.id, profile.name, profile.currency, profile.timezone, profile.monthlyIncomeMinor,
      profile.monthlySavingsTargetMinor, profile.workspaceType, profile.avatarEmoji ?? '💎', 1, profile.createdAt, profile.updatedAt
    );

    await db.runAsync(
      `INSERT INTO user_preferences (id, profile_id, theme_mode, haptics_enabled, reduced_motion, budget_reminders_enabled, backup_reminders_enabled, bill_reminders_enabled, last_backup_at, safe_to_spend_buffer_minor, safe_to_spend_include_bills, safe_to_spend_include_savings_target, safe_to_spend_opening_balance_minor, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      preferences.id, preferences.profileId, preferences.themeMode, 1, 0, 1, 1, 1, null, 0, 1, 1, 0, preferences.updatedAt
    );

    for (const c of categories) {
      await db.runAsync(
        `INSERT INTO categories (id, profile_id, name, icon, color, kind, is_default, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        c.id, c.profileId, c.name, c.icon, c.color, c.kind, 1, c.sortOrder, c.createdAt
      );
    }
  });

  await setAppMeta('active_profile_id', profile.id);
  return { profile, preferences, categories };
}

export async function updateProfile(profileId: string, patch: Partial<Profile>): Promise<void> {
  const db = await getDb();
  const current = await getProfile(profileId);
  if (!current) return;
  const merged = { ...current, ...patch, updatedAt: new Date().toISOString() };
  await db.runAsync(
    `UPDATE profiles SET name = ?, currency = ?, timezone = ?, monthly_income_minor = ?, monthly_savings_target_minor = ?, avatar_emoji = ?, onboarding_completed = ?, updated_at = ? WHERE id = ?`,
    merged.name, merged.currency, merged.timezone, merged.monthlyIncomeMinor,
    merged.monthlySavingsTargetMinor, merged.avatarEmoji ?? '✨', merged.onboardingCompleted ? 1 : 0, merged.updatedAt, profileId
  );
}

export async function deleteProfile(profileId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM profiles WHERE id = ?', profileId);
  const active = await getAppMeta('active_profile_id');
  if (active === profileId) {
    const remaining = await listProfiles();
    if (remaining.length > 0) {
      await setAppMeta('active_profile_id', remaining[0].id);
    } else {
      await db.runAsync('DELETE FROM app_meta WHERE key = ?', 'active_profile_id');
    }
  }
}

export async function seedOrResetDemoWorkspace(timezone = 'Asia/Kolkata'): Promise<Profile> {
  const db = await getDb();
  const todayStr = getLocalDateString(new Date(), timezone);
  const bundle = buildDemoBundle(todayStr, timezone);

  await db.withTransactionAsync(async () => {
    // Delete only demo profile so real workspaces are never touched
    await db.runAsync('DELETE FROM profiles WHERE id = ?', bundle.profile.id);

    await db.runAsync(
      `INSERT INTO profiles (id, name, currency, timezone, monthly_income_minor, monthly_savings_target_minor, workspace_type, avatar_emoji, onboarding_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      bundle.profile.id, bundle.profile.name, bundle.profile.currency, bundle.profile.timezone,
      bundle.profile.monthlyIncomeMinor, bundle.profile.monthlySavingsTargetMinor,
      bundle.profile.workspaceType, bundle.profile.avatarEmoji ?? '✨', 1,
      bundle.profile.createdAt, bundle.profile.updatedAt
    );

    await db.runAsync(
      `INSERT INTO user_preferences (id, profile_id, theme_mode, haptics_enabled, reduced_motion, budget_reminders_enabled, backup_reminders_enabled, bill_reminders_enabled, last_backup_at, safe_to_spend_buffer_minor, safe_to_spend_include_bills, safe_to_spend_include_savings_target, safe_to_spend_opening_balance_minor, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      bundle.preferences.id, bundle.preferences.profileId, bundle.preferences.themeMode,
      1, 0, 1, 1, 1, null, bundle.preferences.safeToSpendBufferMinor, 1, 1,
      bundle.preferences.safeToSpendOpeningBalanceMinor, bundle.preferences.updatedAt
    );

    for (const c of bundle.categories) {
      await db.runAsync(
        `INSERT INTO categories (id, profile_id, name, icon, color, kind, is_default, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        c.id, c.profileId, c.name, c.icon, c.color, c.kind, c.isDefault ? 1 : 0, c.sortOrder, c.createdAt
      );
    }

    for (const tx of bundle.transactions) {
      await db.runAsync(
        `INSERT INTO transactions (id, profile_id, amount_minor, currency, type, category_id, merchant, date, time, payment_method, status, notes, import_source, import_batch_id, external_ref, is_card_repayment, linked_transaction_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        tx.id, tx.profileId, tx.amountMinor, tx.currency, tx.type, tx.categoryId, tx.merchant,
        tx.date, tx.time, tx.paymentMethod, tx.status, tx.notes, tx.importSource,
        tx.importBatchId ?? null, tx.externalRef ?? null, tx.isCardRepayment ? 1 : 0,
        tx.linkedTransactionId ?? null, tx.createdAt, tx.updatedAt
      );
    }

    for (const b of bundle.budgets) {
      await db.runAsync(
        `INSERT INTO budgets (id, profile_id, category_id, month, limit_minor, currency, alert_thresholds, reminder_enabled, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        b.id, b.profileId, b.categoryId, b.month, b.limitMinor, b.currency,
        JSON.stringify(b.alertThresholds), b.reminderEnabled ? 1 : 0, b.createdAt, b.updatedAt
      );
    }

    for (const g of bundle.goals) {
      await db.runAsync(
        `INSERT INTO savings_goals (id, profile_id, name, icon, target_minor, allocated_minor, currency, target_date, color, notes, is_completed, completed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        g.id, g.profileId, g.name, g.icon, g.targetMinor, g.allocatedMinor, g.currency,
        g.targetDate, g.color, g.notes, g.isCompleted ? 1 : 0, g.completedAt ?? null, g.createdAt, g.updatedAt
      );
    }

    for (const gc of bundle.contributions) {
      await db.runAsync(
        `INSERT INTO goal_contributions (id, profile_id, goal_id, amount_minor, date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        gc.id, gc.profileId, gc.goalId, gc.amountMinor, gc.date, gc.note, gc.createdAt
      );
    }

    for (const r of bundle.recurringExpenses) {
      await db.runAsync(
        `INSERT INTO recurring_expenses (id, profile_id, name, category_id, estimated_amount_minor, currency, frequency, next_due_date, status, confidence_score, confidence_reason, supporting_transaction_ids, reminder_enabled, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        r.id, r.profileId, r.name, r.categoryId, r.estimatedAmountMinor, r.currency,
        r.frequency, r.nextDueDate, r.status, r.confidenceScore, r.confidenceReason,
        JSON.stringify(r.supportingTransactionIds), r.reminderEnabled ? 1 : 0, r.notes, r.createdAt, r.updatedAt
      );
    }
  });

  await setAppMeta('active_profile_id', bundle.profile.id);
  return bundle.profile;
}

/* -------------------- PREFERENCES -------------------- */

export async function getPreferences(profileId: string): Promise<UserPreferences | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM user_preferences WHERE profile_id = ?', profileId);
  return row ? mapPreferences(row) : null;
}

export async function updatePreferences(profileId: string, patch: Partial<UserPreferences>): Promise<void> {
  const db = await getDb();
  const current = await getPreferences(profileId);
  if (!current) return;
  const m = { ...current, ...patch, updatedAt: new Date().toISOString() };
  await db.runAsync(
    `UPDATE user_preferences SET
      theme_mode = ?, haptics_enabled = ?, reduced_motion = ?,
      budget_reminders_enabled = ?, backup_reminders_enabled = ?, bill_reminders_enabled = ?,
      last_backup_at = ?, safe_to_spend_buffer_minor = ?, safe_to_spend_include_bills = ?,
      safe_to_spend_include_savings_target = ?, safe_to_spend_opening_balance_minor = ?, updated_at = ?
     WHERE profile_id = ?`,
    m.themeMode, m.hapticsEnabled ? 1 : 0, m.reducedMotion ? 1 : 0,
    m.budgetRemindersEnabled ? 1 : 0, m.backupRemindersEnabled ? 1 : 0, m.billRemindersEnabled ? 1 : 0,
    m.lastBackupAt ?? null, m.safeToSpendBufferMinor, m.safeToSpendIncludeBills ? 1 : 0,
    m.safeToSpendIncludeSavingsTarget ? 1 : 0, m.safeToSpendOpeningBalanceMinor, m.updatedAt, profileId
  );
}

/* -------------------- CATEGORIES -------------------- */

export async function listCategories(profileId: string): Promise<Category[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM categories WHERE profile_id = ? ORDER BY sort_order ASC, name ASC',
    profileId
  );
  return rows.map(mapCategory);
}

export async function addCategory(cat: Omit<Category, 'createdAt'>): Promise<Category> {
  const db = await getDb();
  const created: Category = { ...cat, createdAt: new Date().toISOString() };
  await db.runAsync(
    `INSERT INTO categories (id, profile_id, name, icon, color, kind, is_default, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    created.id, created.profileId, created.name, created.icon, created.color,
    created.kind, created.isDefault ? 1 : 0, created.sortOrder, created.createdAt
  );
  return created;
}

/* -------------------- TRANSACTIONS -------------------- */

export interface TransactionQuery {
  profileId: string;
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  type?: Transaction['type'];
  status?: Transaction['status'];
  paymentMethod?: Transaction['paymentMethod'];
  search?: string;
  sortBy?: 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';
  limit?: number;
  offset?: number;
}

export async function queryTransactions(q: TransactionQuery): Promise<Transaction[]> {
  const db = await getDb();
  const clauses: string[] = ['profile_id = ?'];
  const params: unknown[] = [q.profileId];

  if (q.startDate) {
    clauses.push('date >= ?');
    params.push(q.startDate);
  }
  if (q.endDate) {
    clauses.push('date <= ?');
    params.push(q.endDate);
  }
  if (q.categoryId) {
    clauses.push('category_id = ?');
    params.push(q.categoryId);
  }
  if (q.type) {
    clauses.push('type = ?');
    params.push(q.type);
  }
  if (q.status) {
    clauses.push('status = ?');
    params.push(q.status);
  }
  if (q.paymentMethod) {
    clauses.push('payment_method = ?');
    params.push(q.paymentMethod);
  }
  if (q.search && q.search.trim()) {
    clauses.push('(LOWER(merchant) LIKE ? OR LOWER(notes) LIKE ?)');
    const like = `%${q.search.trim().toLowerCase()}%`;
    params.push(like, like);
  }

  let orderBy = 'date DESC, time DESC, created_at DESC';
  if (q.sortBy === 'date_asc') orderBy = 'date ASC, time ASC, created_at ASC';
  else if (q.sortBy === 'amount_desc') orderBy = 'amount_minor DESC, date DESC';
  else if (q.sortBy === 'amount_asc') orderBy = 'amount_minor ASC, date DESC';

  let sql = `SELECT * FROM transactions WHERE ${clauses.join(' AND ')} ORDER BY ${orderBy}`;
  if (q.limit !== undefined) {
    sql += ' LIMIT ? OFFSET ?';
    params.push(q.limit, q.offset ?? 0);
  }

  const rows = await db.getAllAsync<Record<string, unknown>>(sql, ...(params as SQLite.SQLiteBindValue[]));
  return rows.map(mapTransaction);
}

export async function listAllTransactions(profileId: string): Promise<Transaction[]> {
  return queryTransactions({ profileId, sortBy: 'date_desc' });
}

export async function upsertTransaction(tx: Transaction): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO transactions (id, profile_id, amount_minor, currency, type, category_id, merchant, date, time, payment_method, status, notes, import_source, import_batch_id, external_ref, is_card_repayment, linked_transaction_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       amount_minor = excluded.amount_minor,
       currency = excluded.currency,
       type = excluded.type,
       category_id = excluded.category_id,
       merchant = excluded.merchant,
       date = excluded.date,
       time = excluded.time,
       payment_method = excluded.payment_method,
       status = excluded.status,
       notes = excluded.notes,
       is_card_repayment = excluded.is_card_repayment,
       updated_at = excluded.updated_at`,
    tx.id, tx.profileId, Math.max(0, Math.round(tx.amountMinor)), tx.currency, tx.type,
    tx.categoryId, tx.merchant, tx.date, tx.time, tx.paymentMethod, tx.status, tx.notes,
    tx.importSource, tx.importBatchId ?? null, tx.externalRef ?? null,
    tx.isCardRepayment ? 1 : 0, tx.linkedTransactionId ?? null, tx.createdAt, tx.updatedAt
  );
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}

/* -------------------- BUDGETS -------------------- */

export async function listBudgets(profileId: string): Promise<Budget[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM budgets WHERE profile_id = ? ORDER BY month DESC, created_at ASC',
    profileId
  );
  return rows.map(mapBudget);
}

export async function upsertBudget(budget: Budget): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO budgets (id, profile_id, category_id, month, limit_minor, currency, alert_thresholds, reminder_enabled, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(profile_id, category_id, month) DO UPDATE SET
       limit_minor = excluded.limit_minor,
       alert_thresholds = excluded.alert_thresholds,
       reminder_enabled = excluded.reminder_enabled,
       updated_at = excluded.updated_at`,
    budget.id, budget.profileId, budget.categoryId, budget.month, Math.max(0, Math.round(budget.limitMinor)),
    budget.currency, JSON.stringify(budget.alertThresholds), budget.reminderEnabled ? 1 : 0,
    budget.createdAt, budget.updatedAt
  );
}

export async function deleteBudget(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM budgets WHERE id = ?', id);
}

/* -------------------- SAVINGS GOALS -------------------- */

export async function listGoals(profileId: string): Promise<SavingsGoal[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM savings_goals WHERE profile_id = ? ORDER BY is_completed ASC, created_at DESC',
    profileId
  );
  return rows.map(mapGoal);
}

export async function upsertGoal(goal: SavingsGoal): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO savings_goals (id, profile_id, name, icon, target_minor, allocated_minor, currency, target_date, color, notes, is_completed, completed_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       icon = excluded.icon,
       target_minor = excluded.target_minor,
       allocated_minor = excluded.allocated_minor,
       target_date = excluded.target_date,
       color = excluded.color,
       notes = excluded.notes,
       is_completed = excluded.is_completed,
       completed_at = excluded.completed_at,
       updated_at = excluded.updated_at`,
    goal.id, goal.profileId, goal.name, goal.icon, Math.max(1, Math.round(goal.targetMinor)),
    Math.max(0, Math.round(goal.allocatedMinor)), goal.currency, goal.targetDate,
    goal.color, goal.notes, goal.isCompleted ? 1 : 0, goal.completedAt ?? null,
    goal.createdAt, goal.updatedAt
  );
}

export async function deleteGoal(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM savings_goals WHERE id = ?', id);
}

export async function listGoalContributions(profileId: string, goalId?: string): Promise<GoalContribution[]> {
  const db = await getDb();
  const rows = goalId
    ? await db.getAllAsync<Record<string, unknown>>(
        'SELECT * FROM goal_contributions WHERE profile_id = ? AND goal_id = ? ORDER BY date DESC, created_at DESC',
        profileId, goalId
      )
    : await db.getAllAsync<Record<string, unknown>>(
        'SELECT * FROM goal_contributions WHERE profile_id = ? ORDER BY date DESC, created_at DESC',
        profileId
      );
  return rows.map(mapContribution);
}

export async function addGoalContribution(contrib: GoalContribution): Promise<{ goalCompletedNow: boolean; updatedGoal: SavingsGoal | null }> {
  const db = await getDb();
  let goalCompletedNow = false;
  let updatedGoal: SavingsGoal | null = null;

  await db.withTransactionAsync(async () => {
    const goalRow = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM savings_goals WHERE id = ?', contrib.goalId);
    if (!goalRow) return;
    const goal = mapGoal(goalRow);

    await db.runAsync(
      `INSERT INTO goal_contributions (id, profile_id, goal_id, amount_minor, date, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      contrib.id, contrib.profileId, contrib.goalId, Math.round(contrib.amountMinor),
      contrib.date, contrib.note, contrib.createdAt
    );

    const newAllocated = Math.max(0, goal.allocatedMinor + Math.round(contrib.amountMinor));
    const wasCompleted = goal.isCompleted;
    const nowCompleted = newAllocated >= goal.targetMinor;
    goalCompletedNow = !wasCompleted && nowCompleted;
    const nowIso = new Date().toISOString();

    await db.runAsync(
      `UPDATE savings_goals SET allocated_minor = ?, is_completed = ?, completed_at = ?, updated_at = ? WHERE id = ?`,
      newAllocated, nowCompleted ? 1 : 0, nowCompleted ? (goal.completedAt ?? contrib.date) : null, nowIso, goal.id
    );

    updatedGoal = {
      ...goal,
      allocatedMinor: newAllocated,
      isCompleted: nowCompleted,
      completedAt: nowCompleted ? (goal.completedAt ?? contrib.date) : null,
      updatedAt: nowIso,
    };
  });

  return { goalCompletedNow, updatedGoal };
}

/* -------------------- RECURRING EXPENSES -------------------- */

export async function listRecurringExpenses(profileId: string): Promise<RecurringExpense[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM recurring_expenses WHERE profile_id = ? ORDER BY next_due_date ASC',
    profileId
  );
  return rows.map(mapRecurring);
}

export async function upsertRecurringExpense(rec: RecurringExpense): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO recurring_expenses (id, profile_id, name, category_id, estimated_amount_minor, currency, frequency, next_due_date, status, confidence_score, confidence_reason, supporting_transaction_ids, reminder_enabled, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       category_id = excluded.category_id,
       estimated_amount_minor = excluded.estimated_amount_minor,
       frequency = excluded.frequency,
       next_due_date = excluded.next_due_date,
       status = excluded.status,
       reminder_enabled = excluded.reminder_enabled,
       notes = excluded.notes,
       updated_at = excluded.updated_at`,
    rec.id, rec.profileId, rec.name, rec.categoryId, Math.max(0, Math.round(rec.estimatedAmountMinor)),
    rec.currency, rec.frequency, rec.nextDueDate, rec.status, rec.confidenceScore, rec.confidenceReason,
    JSON.stringify(rec.supportingTransactionIds), rec.reminderEnabled ? 1 : 0, rec.notes, rec.createdAt, rec.updatedAt
  );
}

export async function deleteRecurringExpense(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM recurring_expenses WHERE id = ?', id);
}

/* -------------------- IMPORT BATCHES & ITEMS -------------------- */

export async function listImportBatches(profileId: string): Promise<ImportBatch[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM import_batches WHERE profile_id = ? ORDER BY created_at DESC',
    profileId
  );
  return rows.map(mapImportBatch);
}

export async function saveImportBatchAtomic(
  batch: ImportBatch,
  transactions: Transaction[],
  items: ImportItem[]
): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO import_batches (id, profile_id, source, file_name, total_rows, imported_rows, skipped_duplicates, pending_rows, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      batch.id, batch.profileId, batch.source, batch.fileName, batch.totalRows,
      batch.importedRows, batch.skippedDuplicates, batch.pendingRows, batch.status, batch.createdAt
    );

    for (const tx of transactions) {
      await db.runAsync(
        `INSERT INTO transactions (id, profile_id, amount_minor, currency, type, category_id, merchant, date, time, payment_method, status, notes, import_source, import_batch_id, external_ref, is_card_repayment, linked_transaction_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        tx.id, tx.profileId, Math.max(0, Math.round(tx.amountMinor)), tx.currency, tx.type,
        tx.categoryId, tx.merchant, tx.date, tx.time, tx.paymentMethod, tx.status, tx.notes,
        tx.importSource, batch.id, tx.externalRef ?? null, tx.isCardRepayment ? 1 : 0,
        tx.linkedTransactionId ?? null, tx.createdAt, tx.updatedAt
      );
    }

    for (const item of items) {
      await db.runAsync(
        `INSERT INTO import_items (id, batch_id, profile_id, transaction_id, raw_text, row_hash, status, error_message, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        item.id, batch.id, item.profileId, item.transactionId ?? null, item.rawText.slice(0, 500),
        item.rowHash, item.status, item.errorMessage ?? null, item.createdAt
      );
    }
  });
}

export async function undoImportBatch(batchId: string): Promise<number> {
  const db = await getDb();
  let removedCount = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync('DELETE FROM transactions WHERE import_batch_id = ?', batchId);
    removedCount = Number((res as { changes?: number }).changes ?? 0);
    await db.runAsync('UPDATE import_batches SET status = ? WHERE id = ?', 'undone', batchId);
  });
  return removedCount;
}

export async function getExistingImportHashes(profileId: string): Promise<Set<string>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ row_hash: string }>(
    `SELECT ii.row_hash FROM import_items ii
     INNER JOIN import_batches ib ON ib.id = ii.batch_id
     WHERE ii.profile_id = ? AND ii.status = 'imported' AND ib.status = 'completed'`,
    profileId
  );
  return new Set(rows.map((r) => r.row_hash));
}

/* -------------------- NEWS CACHE & BOOKMARKS -------------------- */

export async function listCachedNews(limit = 120): Promise<NewsArticle[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT a.*, CASE WHEN b.article_id IS NOT NULL THEN 1 ELSE 0 END AS is_bookmarked
     FROM news_articles a
     LEFT JOIN news_bookmarks b ON b.article_id = a.id
     ORDER BY a.published_at DESC
     LIMIT ?`,
    limit
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    summary: String(r.summary ?? ''),
    source: String(r.source),
    sourceUrl: String(r.source_url ?? ''),
    link: String(r.link),
    category: r.category as NewsArticle['category'],
    publishedAt: String(r.published_at),
    fetchedAt: String(r.fetched_at),
    isBookmarked: Boolean(r.is_bookmarked),
  }));
}

export async function saveCachedNews(articles: NewsArticle[], maxCache = 200): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const a of articles) {
      await db.runAsync(
        `INSERT INTO news_articles (id, title, summary, source, source_url, link, category, published_at, fetched_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           summary = excluded.summary,
           fetched_at = excluded.fetched_at`,
        a.id, a.title, a.summary, a.source, a.sourceUrl, a.link, a.category, a.publishedAt, a.fetchedAt
      );
    }
    // Bounded cache cleanup
    await db.runAsync(
      `DELETE FROM news_articles WHERE id NOT IN (
         SELECT id FROM news_articles ORDER BY published_at DESC LIMIT ?
       )`,
      maxCache
    );
  });
}

export async function listNewsBookmarks(): Promise<NewsArticle[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM news_bookmarks ORDER BY bookmarked_at DESC'
  );
  return rows.map((r) => ({
    id: String(r.article_id),
    title: String(r.title),
    summary: String(r.summary ?? ''),
    source: String(r.source),
    sourceUrl: String(r.source_url ?? ''),
    link: String(r.link),
    category: r.category as NewsArticle['category'],
    publishedAt: String(r.published_at),
    fetchedAt: String(r.bookmarked_at),
    isBookmarked: true,
  }));
}

export async function toggleNewsBookmark(article: NewsArticle): Promise<boolean> {
  const db = await getDb();
  const exists = await db.getFirstAsync<{ article_id: string }>(
    'SELECT article_id FROM news_bookmarks WHERE article_id = ?',
    article.id
  );
  if (exists) {
    await db.runAsync('DELETE FROM news_bookmarks WHERE article_id = ?', article.id);
    return false;
  }
  await db.runAsync(
    `INSERT INTO news_bookmarks (article_id, title, summary, source, source_url, link, category, published_at, bookmarked_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    article.id, article.title, article.summary, article.source, article.sourceUrl,
    article.link, article.category, article.publishedAt, new Date().toISOString()
  );
  return true;
}
