# FinFlow AI — Database Schema & Migrations

Primary database: **SQLite** (`finflow_ai.db`) with `PRAGMA foreign_keys = ON;` and `PRAGMA journal_mode = WAL;`.

## Tables (Schema Version 1)

| Table | Purpose | Key Indexes / Constraints |
| --- | --- | --- |
| `schema_migrations` | Tracks applied migration versions | `version PRIMARY KEY` |
| `profiles` | Independent user/demo workspaces | `workspace_type IN ('real','demo')` |
| `user_preferences` | Per-workspace theme, motion, reminders, Safe-to-Spend config | `profile_id UNIQUE FK` |
| `categories` | Expense/income categories (defaults + custom) | `profile_id FK CASCADE` |
| `transactions` | Monetary ledger stored in integer `amount_minor` (`>= 0`) | `idx_tx_profile_date`, `idx_tx_profile_category`, `idx_tx_profile_type_status`, `idx_tx_batch`, `idx_tx_external_ref` |
| `budgets` | Monthly category budget limits (`YYYY-MM`) | `UNIQUE(profile_id, category_id, month)`, `idx_budgets_profile_month` |
| `savings_goals` | Savings Garden goals & allocated balances | `idx_goals_profile`, `target_minor > 0` |
| `goal_contributions` | Signed contribution/withdrawal history per goal | `idx_contrib_goal` |
| `recurring_expenses` | Subscription Radar suggested/confirmed/dismissed items | `idx_recurring_profile_status` |
| `import_batches` | Audit log for CSV/XLSX/text imports + undo status | `status IN ('completed','undone')` |
| `import_items` | Row-level import hashes for duplicate detection | `idx_import_items_hash` |
| `news_articles` | Bounded offline RSS headline cache (max 200) | `idx_news_category_pub` |
| `news_bookmarks` | Saved news stories available permanently offline | `article_id PRIMARY KEY` |
| `app_meta` | Active profile ID, news last updated timestamp | `key PRIMARY KEY` |

## Migration Policy
- Defined in `database/migrations/migrations.ts` (`MIGRATIONS` array).
- Strictly **append-only**: never drop, truncate, or reset user tables during upgrades.
- Each migration runs inside `withTransactionAsync` so partial upgrades roll back automatically.
