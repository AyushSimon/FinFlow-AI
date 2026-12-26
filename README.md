# FinFlow AI — Personal Finance Intelligence

<!-- finflow-visual-header -->
<p align="center"><img src="docs/visuals/hero.svg" alt="FinFlow AI illustrated finance dashboard" width="100%"></p>

<p align="center">
<img src="https://img.shields.io/badge/Local--first-36D6B1?style=for-the-badge" alt="Local--first">
<img src="https://img.shields.io/badge/Android-3DDC84?style=for-the-badge" alt="Android">
<img src="https://img.shields.io/badge/Expo_SDK_58-7C5CFC?style=for-the-badge" alt="Expo SDK 58">
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge" alt="TypeScript">
<img src="https://img.shields.io/badge/SQLite-4CC9F0?style=for-the-badge" alt="SQLite">
<img src="https://img.shields.io/badge/INR_%E2%82%B9-FFB454?style=for-the-badge" alt="INR ₹">
</p>

<p align="center"><a href="#-release-apk-and-verification">Install APK</a> · <a href="#-key-features">Features</a> · <a href="#-architecture-at-a-glance">Architecture</a> · <a href="#-local-development-setup">Development</a> · <a href="#-offline-vs-online-functionality">Offline support</a></p>

**FinFlow AI** is a local-first, offline-capable personal finance mobile application designed for individual users (initially focused on India and INR formatting). Built with **React Native, Expo SDK 58, TypeScript, Expo Router, Expo SQLite, Reanimated, and React Native SVG**, it delivers real financial intelligence without mandatory subscriptions, paid APIs, or hosted databases.

---


## 🧭 Project overview

FinFlow AI helps individuals understand where their money goes. It brings income,
expenses, budgets and savings goals into one mobile workspace, with a particular
focus on Indian users and INR. Financial calculations and records live on the
device, so everyday tracking works without a hosted backend.

The app is designed for someone who wants to record expenses manually or import
supported statements, review spending over time, and plan savings with clear
calculations. The Finance Coach explains recorded data using a local insight
engine. It does not provide regulated investment advice.

### A typical day in FinFlow

<p align="center"><img src="docs/visuals/journey.svg" alt="Set up, record, review, plan and export" width="100%"></p>

1. **Set up a workspace.** Choose local setup or explore the fictional 12-month demo.
2. **Record spending.** Use Quick Add or review a CSV, Excel file or pasted payment
   confirmation in the Expense Inbox.
3. **Review the month.** Open Home for savings and cash flow, or tap a date in
   Calendar to see that day's transactions.
4. **Plan ahead.** Set category budgets, allocate savings to goals and explore
   hypothetical changes in the What-If Simulator.
5. **Review and export.** Ask the Coach about a period, export an Excel report or
   save a full workspace backup for later restoration.

### Example financial calculation

<p align="center"><img src="docs/visuals/savings-example.svg" alt="₹40,000 income minus ₹28,000 expenses gives ₹12,000 savings, a 30% rate" width="100%"></p>

For a fictional month with ₹40,000 in completed income and ₹28,000 in net
completed expenses, the recorded net savings are ₹12,000. The savings rate is
30%. Transfers between the user's own accounts do not change these totals.
Goal allocations organize savings and are not counted as additional expenses.
The result reflects recorded entries and may differ from the bank balance.

### How data flows

- Screens collect input and display the selected workspace.
- The shared domain module calculates totals, budget progress and insights.
- SQLite repositories persist records on the device across app launches.
- Reports and backup files are generated locally. A backup can be restored into
  a separate workspace or reviewed for a merge.
- News refresh requests public feeds when online and caches headlines for offline
  reading. Opening the publisher's article requires internet access.

## 📦 Release APK and verification

The installable Android APK is included at:

```text
release/FinFlow-AI.apk
```

### Install on Android

1. Transfer `release/FinFlow-AI.apk` to your Android phone.
2. Open the file and follow Android's installation prompts.
3. Launch **FinFlow AI** and choose Demo Mode for an initial walkthrough.
4. Add a test expense, check the dashboard and calendar, then close and reopen the app to confirm the record remains.

The standalone APK includes the Android JavaScript bundle and can run core features without Metro, Expo Go, or a computer. News refresh requires internet access. Keep a separate workspace backup before uninstalling or changing phones.

### Verification performed on 26 December 2026

- TypeScript check passed (`tsc --noEmit --incremental false`).
- Jest passed: **3 suites, 22 tests** (`jest --runInBand --no-cache`).
- The release APK was present (57,481,962 bytes) and its archive contained the Android application bundle and manifest.
- Installation, screen interactions and persistence on a physical Android phone have not been verified in this check.

### Current integration limits

> [!IMPORTANT]
> FinFlow does not connect live to your bank or Google Pay.

- Google Sign-In and cloud sync are not enabled in this release.
- Google Pay transactions are not synced live. Use supported CSV/Excel imports or pasted transaction details.
- Arbitrary PDF statement parsing is unsupported.
- The offline Finance Coach uses local calculations and response templates.

> [!TIP]
> For build details, see `docs/BUILD-INSTRUCTIONS.md`. For backup and recovery, see `docs/BACKUP-RESTORE.md`.

## 🔍 Explore FinFlow

<table>
<tr>
<td align="center" width="25%"><img src="docs/visuals/icons/dashboard.svg" width="48" alt=""><br><b>Dashboard</b><br><sub>Animated cash flow</sub></td>
<td align="center" width="25%"><img src="docs/visuals/icons/calendar.svg" width="48" alt=""><br><b>Calendar</b><br><sub>Daily spending view</sub></td>
<td align="center" width="25%"><img src="docs/visuals/icons/coach.svg" width="48" alt=""><br><b>Finance Coach</b><br><sub>Local insights</sub></td>
<td align="center" width="25%"><img src="docs/visuals/icons/garden.svg" width="48" alt=""><br><b>Savings Garden</b><br><sub>Visual goals</sub></td>
</tr>
<tr>
<td align="center" width="25%"><img src="docs/visuals/icons/reports.svg" width="48" alt=""><br><b>Reports</b><br><sub>Excel and CSV</sub></td>
<td align="center" width="25%"><img src="docs/visuals/icons/import.svg" width="48" alt=""><br><b>Expense Inbox</b><br><sub>Review imports</sub></td>
<td align="center" width="25%"><img src="docs/visuals/icons/news.svg" width="48" alt=""><br><b>India News</b><br><sub>Cached headlines</sub></td>
<td align="center" width="25%"><img src="docs/visuals/icons/backup.svg" width="48" alt=""><br><b>Backup</b><br><sub>Portable workspaces</sub></td>
</tr>
</table>

## 🏗️ Architecture at a glance

<p align="center"><img src="docs/visuals/architecture.svg" alt="Local-first architecture from mobile screens through the app store and repositories to SQLite" width="100%"></p>

See [architecture details](docs/ARCHITECTURE.md) and the [project map](docs/PROJECT-MAP.md). SVG motion is decorative and may be static in some GitHub viewers.

## ✨ Key Features

- 🏠 **Home Dashboard:** Animated savings counter & ring, month switcher, Income / Expense / Remaining Budget / Safe-to-Spend cards, interactive daily spending bar chart, 6-month cash flow chart, category donut, Money Pulse, upcoming bills, Savings Garden preview, and recent transactions.
- 💸 **Full Transaction Management:** Add, edit, delete, search, filter, sort, refunds, internal transfers, pending/failed status exclusions, and credit card repayment double-count protection — all stored in **integer minor units (`paise`)**.
- 📥 **Smart Expense Inbox:** User-controlled CSV & Excel statement imports with auto-column mapping, category suggestion for Indian merchants (Swiggy, Zomato, Blinkit, Zepto, Uber, Airtel, Jio, Netflix, etc.), duplicate detection, batch undo, and pasted UPI/GPay confirmation parsing. *Never fabricates live GPay access or claims Google Sign-In retrieves bank history.*
- 📅 **Spending Calendar:** Interactive monthly heatmap with swipe month transitions, daily income dots, today indicator, and tap-to-inspect daily transactions.
- 📊 **Reports & Local Excel Export:** Time filters (`Today`, `Yesterday`, `This week`, `This month`, `Previous month`, `This year`, `Custom range`), interactive charts, CSV export, and **8-sheet local `.xlsx` workbooks** (`Summary`, `Transactions`, `Daily Totals`, `Monthly Totals`, `Yearly Totals`, `Category Breakdown`, `Budget Performance`, `Savings Goals`).
- 🎯 **Budgets:** Monthly category limits with configurable **50% / 80% / 100%** progress indicators, related transaction drill-down, and optional local reminders.
- 🌱 **Savings Garden:** Visual goal tracker where each goal grows an original vector plant (seed → sprout → growing → budding → full bloom) with completion celebration, haptics, and separate contribution/withdrawal history.
- 🛡️ **Safe-to-Spend Estimator:** Transparent daily spending allowance factoring in recorded funds, remaining budget, unpaid recurring bills (deduplicated), savings target, and safety buffer.
- 💬 **AI Finance Coach (100% Offline):** Deterministic local financial engine answering natural-language prompts directly from SQLite with structured metrics, assumptions, suggested actions, and clickable supporting transactions. Includes an optional `OptionalLanguageModelAdapter` interface without auto-downloading large models.
- 🎛️ **What-If Simulator:** Interactive monthly spending cut levers with live chart comparison and projected goal completion dates (separate from real records).
- 🔁 **Subscription Radar:** Local pattern detector identifying repeated merchants, amounts, and intervals with confidence scores, confirm/dismiss controls, and reminders.
- 📰 **India News Hub & "Why It Matters":** Fetches permitted public RSS feeds (Press Information Bureau, RBI Press Releases, RBI Notifications, and public business/economy feeds) with offline SQLite caching, search, bookmarks, and local educational explanations separating reported facts from interpretation.
- 💾 **Backup & Restore:** Versioned portable `.finflow.json` backups with checksum integrity validation, preview, conflict detection, and safe restore options (separate workspace or merge).
- 🧪 **12-Month Fictional INR Demo Mode:** Strictly isolated demo workspace (`profile_demo`) allowing instant exploration and reset without touching real data.
- 🎨 **Dark & Light Themes:** Deep midnight fintech dark theme (`#0B1020`, `#151D30`, `#7C5CFC`, `#36D6B1`) and complementary crisp light theme with system-theme support.

---

## 🧰 Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88.2`, Expo SDK `~58.1.5`, TypeScript `~6.0.3` |
| Navigation | Expo Router `~58.1.2` (5 tabs + stack feature screens) |
| UI & Motion | React Native Reanimated `4.7.1`, Worklets `0.13.3`, Gesture Handler `~3.3.0`, SVG `15.16.0`, Lucide Icons, Linear Gradient |
| Database | Expo SQLite `~58.0.20` with versioned migrations & typed repositories |
| State | Zustand `^5.1.1` |
| Validation & Forms | React Hook Form, Zod (available for structured validation) |
| Files & Exports | Expo FileSystem (`/legacy`), Expo DocumentPicker, Expo Sharing, SheetJS `xlsx@0.18.5` |
| Device APIs | Expo Haptics, Expo Notifications, Expo Localization, Expo Clipboard |
| Testing | Jest `30`, `ts-jest` |

---

## 🗂️ Project Structure

```text
app/                      # Expo Router screens & navigation
  (tabs)/                 # Home, Activity, Calendar, Coach, More
  onboarding.tsx          # Splash, 4-slide intro, local setup & demo launch
  budgets.tsx             # Monthly category budgets
  goals.tsx               # Savings Garden
  reports.tsx             # Reports & 8-sheet Excel/CSV export
  news.tsx                # India News Hub + Why It Matters
  subscriptions.tsx       # Subscription Radar
  simulator.tsx           # What-If Simulator
  import-center.tsx       # Smart Expense Inbox
  backup.tsx              # Backup & Restore
  safe-to-spend.tsx       # Daily Safe-to-Spend estimator
  settings.tsx            # Profile, currency, theme, workspaces, privacy
components/               # Reusable fintech UI & SVG chart library
database/                 # SQLite schema, versioned migrations, repos, backup
domain/                   # Pure TS calculations, categorizer, radar, coach, demo
features/                 # QuickAddSheet & feature-scoped components
services/                 # Public RSS news, XLSX/CSV exports, haptics/notifications, provider interfaces
store/                    # Zustand application state store
theme/                    # Dark/Light palettes, 8pt spacing, typography, motion
tests/                    # Unit & integration/scale test suites
assets/                   # FinFlow AI icon, adaptive icon, splash & favicon
release/                  # Standalone APK & release documentation bundle
```

---

## 🤖 Android Studio development

The native project is in `android/`. Open that folder in Android Studio after installing the JavaScript dependencies from the project root.

1. In PowerShell, run `npm ci --legacy-peer-deps` from the FinFlow AI project folder.
2. Open `android/` in Android Studio and wait for Gradle Sync. Use the project's existing Gradle wrapper.
3. Start an emulator from **Tools → Device Manager**.
4. Select the **app** run configuration and the emulator, then click **Run**.

For Expo-driven development, run `npx expo run:android` from the project root. This builds the app and starts Metro. Keep Metro running while using the debug build.

### Windows build notes

- The wrapper currently specifies **Gradle 9.4.1**. Keep the project versions aligned with the installed Expo/React Native dependencies; avoid accepting an optional Android Studio upgrade while troubleshooting.
- The current app Gradle configuration sets `CMAKE_OBJECT_PATH_MAX=100` and disables CMake precompiled headers. The previous fixed `C:/c/a` staging directory is no longer present in `android/app/build.gradle`.
- The first sync/build may take a long time while Gradle downloads Android and React Native dependencies. Check Build Output for progress or the first error.
- If PowerShell cannot find Java, use the Android Studio JDK for that terminal session. The default Windows installation location is often `C:\Program Files\Android\Android Studio\jbr`. Check that it exists before setting `JAVA_HOME`.
- If a renamed project triggers a missing Worklets directory error referring to the old folder name, generated Gradle autolinking data may be stale. Close the project, stop Gradle, and regenerate the generated autolinking cache before syncing again.

The bundled `release/FinFlow-AI.apk` predates these native configuration changes. A successful sync alone does not verify a new release APK.
## 💻 Local Development Setup

```bash
npm install --legacy-peer-deps
npm run typecheck
npm test
npm start
```

- **Android development:** `npm run android` (requires Android SDK / emulator or connected phone)
- **iOS development:** `npm run ios` (requires macOS + Xcode)
- **Web preview (UI/layout only; SQLite native features differ on web):** `npm run web`

---

## 📶 Offline vs Online Functionality

<p align="center"><img src="docs/visuals/offline-online.svg" alt="What works offline and what needs internet" width="100%"></p>

| Feature | Offline? | Notes |
| --- | --- | --- |
| Expense/Income Tracking, Search, Filter, Edit | Yes | Local SQLite |
| Dashboard, Calendar, Budgets, Savings Garden | Yes | Local calculations |
| AI Finance Coach, Safe-to-Spend, Simulator, Radar | Yes | Deterministic local engine |
| Reports, 8-Sheet Excel (`.xlsx`) & CSV Export | Yes | Generated on-device with SheetJS |
| Smart Expense Inbox (CSV / XLSX / Pasted Text) | Yes | Local parsing & hashing |
| Backup & Restore (`.finflow.json`) | Yes | Portable file via Android share sheet |
| India News Hub live refresh | No (Internet) | Cached headlines & bookmarks work offline |
| Opening original news links | No (Internet) | Opens device browser |
| Optional Google Sign-In / Cloud Sync | Not enabled in v1 | Requires developer OAuth / hosted backend |

---

## 🆓 Zero-Cost Operation & Known Limitations

- Core functionality requires **no paid AI APIs, hosted databases, news APIs, spreadsheet services, or bank partnerships**.
- **Not a live bank/GPay sync app:** Google Sign-In does not connect Google Pay or retrieve bank transactions.
- **PDF import limitation:** Arbitrary bank/GPay PDF statement parsing is intentionally withheld to prevent misread figures across changing layouts; export CSV/Excel or paste confirmation snippets instead.
- **Local-first storage caveat:** Uninstalling the app, losing a phone, or device failure may erase local SQLite data unless you keep a separate `.finflow.json` backup. Recovery is not possible without an available backup.
- **Play Store / App Store distribution:** Publishing to third-party app stores may involve platform developer fees.
- **Security note:** Have the app independently reviewed by a qualified security professional before broad public distribution with real financial data.
- **Financial disclaimer:** FinFlow AI provides educational budgeting insights and simulations only, not registered investment advice.

---

## ❓ Frequently asked questions

**Does FinFlow connect directly to Google Pay or my bank?**
No. The current release supports manual entry, supported CSV/Excel imports and
pasted transaction details. It does not automatically receive UPI payments.

**Does the Coach need an AI API key?**
No. The current coach uses local calculations and response templates. No hosted
language model is bundled or required.

**Will my records appear on another phone?**
Use Backup & Restore to transfer a full workspace. Automatic cloud sync is not
enabled. An Excel report is for analysis and is not a restorable backup.

**Can I use the app without internet?**
Core tracking, calculations, goals, reports and local backups work offline.
Refreshing news and opening external articles require internet.

**What should I do before changing phones or uninstalling?**
Export a `.finflow.json` backup and keep a separate copy. See
[Backup and restore](docs/BACKUP-RESTORE.md) for the restore workflow.

## 📚 Documentation

| Guide | Contents |
| --- | --- |
| [Project map](docs/PROJECT-MAP.md) | Folder layout and purpose |
| [Architecture](docs/ARCHITECTURE.md) | Application layers and data flow |
| [Database schema](docs/DATABASE-SCHEMA.md) | Tables and migration policy |
| [Build instructions](docs/BUILD-INSTRUCTIONS.md) | Android release build workflow |
| [Backup and restore](docs/BACKUP-RESTORE.md) | Backup format and recovery |
| [Android installation](README-INSTALLATION.md) | Installing the APK |
| [Release notes](RELEASE-NOTES.md) | Version details and limitations |

## 🛠️ License & Maintenance

Private release build `v1.0.0` (Build `1`). Keep Expo SDK and native dependencies aligned via `npx expo install` and add new database changes strictly as append-only migrations in `database/migrations/migrations.ts`.
