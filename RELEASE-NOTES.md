# FinFlow AI — Release Notes

## v1.0.0 (Build 1) — Initial Production Release

### Highlights
- Complete local-first personal finance application built with Expo SDK 58, React Native `0.88.2`, TypeScript, Expo Router, and Expo SQLite.
- Standalone Android APK (`FinFlow-AI.apk`) with bundled Hermes JS bytecode, icons, splash screen, animations, and native SQLite.
- Zero mandatory subscriptions, zero hosted database requirement, zero paid AI/news/export APIs.

### What's Included
1. **Onboarding & Demo Mode:** Animated splash, 4-slide intro, local workspace creation (`INR` / `Asia/Kolkata` defaults), and isolated 12-month fictional INR demo workspace.
2. **Home Dashboard:** Animated savings counter & progress ring, 2×2 KPI summary cards, interactive daily & 6-month charts, category donut, Money Pulse, upcoming bills, Savings Garden preview, and recent transactions.
3. **Transactions & Quick Add:** Integer minor-unit (`paise`) precision, search, filters, sorting, pagination, edit/delete, refund handling, internal transfers, failed/pending exclusions, and credit card bill repayment protection.
4. **Spending Calendar:** Swipeable monthly heatmap, daily totals, today indicator, and tap-to-inspect transactions.
5. **Reports & Exports:** 7 time presets + custom range, interactive charts, CSV export, and local 8-sheet `.xlsx` workbook generation.
6. **Budgets:** Category limits with 50% / 80% / 100% progress alerts, related transactions view, and local reminder scheduling.
7. **Savings Garden:** Growing original vector plant illustrations across 5 stages, contribution/withdrawal history, double-allocation prevention, and completion celebration.
8. **Safe-to-Spend Estimator:** Daily allowance calculation with full breakdown, assumptions, missing info warnings, and customizable opening balance & buffer.
9. **AI Finance Coach:** 100% offline deterministic financial engine with suggested prompts, animated typing indicator, insight cards, and clickable supporting transactions.
10. **What-If Simulator:** Interactive category spending cut levers with live comparison chart and projected goal dates.
11. **Subscription Radar:** Automated recurring expense detection with confidence scores, confirm/dismiss workflow, and local reminders.
12. **Smart Expense Inbox:** CSV/XLSX statement import with auto-column mapping, duplicate hashing, category suggestion, batch undo, and pasted UPI/GPay confirmation parsing.
13. **India News Hub:** Public RSS reader (PIB, RBI, public business feeds) with offline cache, bookmarks, search, and "Why It Matters" educational templates.
14. **Backup & Restore:** Versioned `.finflow.json` backup with checksum validation, preview, conflict detection, and safe restore options.
15. **Settings & Themes:** Dark & Light fintech themes, system theme support, multi-workspace switching, currency/timezone customization, haptics & reduced motion toggles, and privacy disclosures.

### Known Limitations
- Google Sign-In OAuth and optional cloud sync (e.g. Supabase) are not activated in this standalone offline release; interfaces are ready in `services/optional-integrations/providers.ts`.
- Direct arbitrary PDF statement parsing is intentionally disabled to prevent misread amounts.
- News fetching requires internet access; previously fetched headlines and bookmarks remain available offline.
- Signing uses the local debug keystore by default unless a private production keystore is configured in `android/app/build.gradle` (see `docs/BUILD-INSTRUCTIONS.md`).
