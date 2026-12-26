export const CURRENT_SCHEMA_VERSION = 1;

export const INITIAL_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  monthly_income_minor INTEGER NOT NULL DEFAULT 0,
  monthly_savings_target_minor INTEGER NOT NULL DEFAULT 0,
  workspace_type TEXT NOT NULL DEFAULT 'real' CHECK (workspace_type IN ('real', 'demo')),
  avatar_emoji TEXT DEFAULT '✨',
  onboarding_completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_preferences (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL UNIQUE,
  theme_mode TEXT NOT NULL DEFAULT 'dark' CHECK (theme_mode IN ('dark', 'light', 'system')),
  haptics_enabled INTEGER NOT NULL DEFAULT 1,
  reduced_motion INTEGER NOT NULL DEFAULT 0,
  budget_reminders_enabled INTEGER NOT NULL DEFAULT 1,
  backup_reminders_enabled INTEGER NOT NULL DEFAULT 1,
  bill_reminders_enabled INTEGER NOT NULL DEFAULT 1,
  last_backup_at TEXT,
  safe_to_spend_buffer_minor INTEGER NOT NULL DEFAULT 0,
  safe_to_spend_include_bills INTEGER NOT NULL DEFAULT 1,
  safe_to_spend_include_savings_target INTEGER NOT NULL DEFAULT 1,
  safe_to_spend_opening_balance_minor INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'expense' CHECK (kind IN ('expense', 'income', 'both')),
  is_default INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL,
  amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer', 'refund')),
  category_id TEXT NOT NULL,
  merchant TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '12:00',
  payment_method TEXT NOT NULL DEFAULT 'upi' CHECK (payment_method IN ('upi', 'cash', 'debit_card', 'credit_card', 'bank_transfer', 'other')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'pending', 'failed')),
  notes TEXT NOT NULL DEFAULT '',
  import_source TEXT NOT NULL DEFAULT 'manual',
  import_batch_id TEXT,
  external_ref TEXT,
  is_card_repayment INTEGER NOT NULL DEFAULT 0,
  linked_transaction_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_tx_profile_date ON transactions(profile_id, date DESC, time DESC);
CREATE INDEX IF NOT EXISTS idx_tx_profile_category ON transactions(profile_id, category_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_tx_profile_type_status ON transactions(profile_id, type, status);
CREATE INDEX IF NOT EXISTS idx_tx_batch ON transactions(import_batch_id);
CREATE INDEX IF NOT EXISTS idx_tx_external_ref ON transactions(profile_id, external_ref);

CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  month TEXT NOT NULL,
  limit_minor INTEGER NOT NULL CHECK (limit_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  alert_thresholds TEXT NOT NULL DEFAULT '[50,80,100]',
  reminder_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(profile_id, category_id, month),
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_budgets_profile_month ON budgets(profile_id, month);

CREATE TABLE IF NOT EXISTS savings_goals (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'custom',
  target_minor INTEGER NOT NULL CHECK (target_minor > 0),
  allocated_minor INTEGER NOT NULL DEFAULT 0 CHECK (allocated_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  target_date TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#36D6B1',
  notes TEXT NOT NULL DEFAULT '',
  is_completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_goals_profile ON savings_goals(profile_id, is_completed);

CREATE TABLE IF NOT EXISTS goal_contributions (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL,
  goal_id TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (goal_id) REFERENCES savings_goals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_contrib_goal ON goal_contributions(goal_id, date DESC);

CREATE TABLE IF NOT EXISTS recurring_expenses (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category_id TEXT NOT NULL,
  estimated_amount_minor INTEGER NOT NULL CHECK (estimated_amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'suggested' CHECK (status IN ('suggested', 'confirmed', 'dismissed')),
  confidence_score INTEGER NOT NULL DEFAULT 50,
  confidence_reason TEXT NOT NULL DEFAULT '',
  supporting_transaction_ids TEXT NOT NULL DEFAULT '[]',
  reminder_enabled INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_recurring_profile_status ON recurring_expenses(profile_id, status, next_due_date);

CREATE TABLE IF NOT EXISTS import_batches (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL,
  source TEXT NOT NULL,
  file_name TEXT NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  imported_rows INTEGER NOT NULL DEFAULT 0,
  skipped_duplicates INTEGER NOT NULL DEFAULT 0,
  pending_rows INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'undone')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS import_items (
  id TEXT PRIMARY KEY NOT NULL,
  batch_id TEXT NOT NULL,
  profile_id TEXT NOT NULL,
  transaction_id TEXT,
  raw_text TEXT NOT NULL DEFAULT '',
  row_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('imported', 'skipped_duplicate', 'skipped_user', 'failed')),
  error_message TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (batch_id) REFERENCES import_batches(id) ON DELETE CASCADE,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_import_items_hash ON import_items(profile_id, row_hash);

CREATE TABLE IF NOT EXISTS news_articles (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL,
  source_url TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL,
  category TEXT NOT NULL,
  published_at TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_news_category_pub ON news_articles(category, published_at DESC);

CREATE TABLE IF NOT EXISTS news_bookmarks (
  article_id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL,
  source_url TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL,
  category TEXT NOT NULL,
  published_at TEXT NOT NULL,
  bookmarked_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;
