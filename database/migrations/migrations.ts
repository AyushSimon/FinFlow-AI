import { INITIAL_SCHEMA_SQL } from '../schema/schema';

export interface Migration {
  version: number;
  name: string;
  sql: string;
}

export interface SqlExecutor {
  execAsync(sql: string): Promise<void>;
  getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]>;
  runAsync(sql: string, ...params: unknown[]): Promise<unknown>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

/**
 * Append-only versioned migrations.
 * Never drops or resets user tables during upgrades.
 */
export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'initial_finflow_schema',
    sql: INITIAL_SCHEMA_SQL,
  },
];

export async function runMigrations(db: SqlExecutor): Promise<number> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');

  // Ensure schema_migrations exists before querying applied versions
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const rows = await db.getAllAsync<{ version: number }>('SELECT version FROM schema_migrations ORDER BY version ASC');
  const applied = new Set(rows.map((r) => r.version));
  let latest = rows.length > 0 ? Math.max(...rows.map((r) => r.version)) : 0;

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration.sql);
      await db.runAsync(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
        migration.version,
        migration.name,
        new Date().toISOString()
      );
    });
    latest = migration.version;
  }

  return latest;
}
