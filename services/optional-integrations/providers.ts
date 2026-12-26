import { Transaction } from '../../domain/types';

/**
 * Optional Financial Data Provider interface for legitimate future integrations
 * (e.g., RBI Account Aggregator framework or licensed aggregators).
 *
 * FinFlow AI v1 does NOT require bank partnerships, paid APIs, or live bank access.
 * Core expense tracking uses manual entry, user-provided statements (CSV/XLSX), and
 * explicitly shared transaction details.
 */
export interface FinancialDataProvider {
  id: string;
  name: string;
  requiresPartnerCredentials: boolean;
  isConfigured(): Promise<boolean>;
  fetchTransactions?(params: { fromDate: string; toDate: string }): Promise<Transaction[]>;
}

/**
 * Optional Cloud Sync Adapter (e.g., Supabase) for future cross-device sync.
 * Local SQLite remains the primary source of truth.
 */
export interface OptionalCloudSyncAdapter {
  id: string;
  name: string;
  isConfigured(): boolean;
  pushBackup?(serializedBackup: string): Promise<{ syncedAt: string }>;
  pullLatestBackup?(): Promise<string | null>;
}

/**
 * Google Sign-In note:
 * In FinFlow AI v1, optional Google Sign-In is NOT wired to live OAuth client IDs
 * because doing so requires a developer-registered Google Cloud OAuth project.
 * Importantly, Google Sign-In does NOT connect to Google Pay or grant access to
 * UPI / bank transaction history.
 */
export const GOOGLE_SIGN_IN_STATUS = {
  configured: false,
  reason: 'Optional OAuth client ID not configured in this standalone offline release.',
  disclosure:
    'Even when enabled, Google Sign-In is for identity/optional cloud backup only — it does NOT connect Google Pay or automatically retrieve bank transactions.',
};

export const LOCAL_AI_MODEL_STATUS = {
  bundled: false,
  engine: 'deterministic-local-engine',
  description:
    'FinFlow AI uses a fast, zero-cost deterministic financial engine that runs 100% offline with exact SQLite calculations. Large on-device LLMs (1–3 GB) are intentionally not bundled or auto-downloaded to protect storage, battery, and mid-range Android RAM.',
};
