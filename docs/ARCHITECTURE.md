# FinFlow AI — Architecture Overview

## Local-First Principle
FinFlow AI keeps each user's financial workspace strictly on their own device inside an **Expo SQLite** database (`finflow_ai.db`). There is no mandatory central server, no shared database between users, and no cloud authentication required.

```mermaid
flowchart TD
  UI["Expo Router Screens (app/)"] --> Store["Zustand Store (store/useAppStore.ts)"]
  UI --> Comp["Reusable UI & SVG Charts (components/)"]
  Store --> Domain["Pure TS Domain Engine (domain/)"]
  Store --> Repo["SQLite Repositories (database/repositories/db.ts)"]
  Store --> Services["Local Services (services/)"]
  Repo --> SQLite["Expo SQLite (finflow_ai.db, WAL + FK)"]
  Services --> Export["SheetJS 8-Sheet XLSX / CSV"]
  Services --> News["Public RSS Parser + SQLite Cache"]
  Services --> Backup["Versioned JSON Backup + Checksum"]
  Services --> Device["Haptics & Local Notifications"]
```

## Layer Separation
1. **`domain/` (Pure TypeScript, zero React/SQLite imports):**
   - `calculations/money.ts` — Integer minor-unit (`paise`) parsing, conversion, Indian lakh/crore grouping.
   - `calculations/dates.ts` — Timezone-safe ISO local date helpers (`Asia/Kolkata` default), leap years, month shifts, period presets, calendar matrices.
   - `calculations/financial.ts` — Single shared calculation engine used identically by Dashboard, Activity, Calendar, Reports, Budgets, Goals, Safe-to-Spend, Coach, and Simulator.
   - `categorization/categorizer.ts` — Indian merchant auto-categorization and pasted UPI confirmation parser.
   - `recurring/detector.ts` — Deterministic cadence & amount similarity scanner for Subscription Radar.
   - `insights/coach.ts` — Offline deterministic conversational engine + `OptionalLanguageModelAdapter` interface.
   - `insights/simulator.ts` — What-If projection math.
   - `insights/whyItMatters.ts` — Fact-vs-interpretation educational news templates.
   - `demo/seedData.ts` — Isolated 12-month fictional INR fixture generator.
2. **`database/`:**
   - `schema/schema.ts` — Normalized SQLite schema with foreign keys, check constraints, and date/category indexes.
   - `migrations/migrations.ts` — Append-only transactional migration runner.
   - `repositories/db.ts` — Typed CRUD + paginated query API.
   - `backup/backupService.ts` — Versioned `.finflow.json` serializer, integrity validator, and conflict detector.
3. **`services/`:**
   - `exports/exportService.ts` — Local SheetJS XLSX/CSV exporter and statement parser.
   - `news/rssService.ts` — Pure-TS RSS/Atom fetcher with timeouts, deduplication, and bounded cache.
   - `device/deviceHelpers.ts` — Safe haptic and notification wrappers.
   - `optional-integrations/providers.ts` — Future extension contracts for Account Aggregator/data providers, cloud sync, Google Sign-In disclosures, and optional local LLM status.
4. **`app/` + `components/` + `features/`:**
   - Expo Router navigation, global `QuickAddSheet`, animated brand splash, Dark/Light theme provider, accessible touch targets (`>= 48dp`), and Reanimated motion honoring reduced-motion preferences.

## Multi-User Isolation (100+ Devices)
- Each Android installation maintains its own isolated sandboxed SQLite database.
- Within a single device, multiple workspaces (`profiles`) are strictly isolated by `profile_id` foreign keys and indexed queries, including separating `profile_demo` from real user workspaces.
- Performance verified via Jest benchmark across **100 synthetic users / 102,000 transactions** (aggregated in `295 ms` in Node).
