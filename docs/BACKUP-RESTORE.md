# FinFlow AI — Backup & Restore Guide

## Backup Format
FinFlow AI uses a portable, versioned JSON format (`.finflow.json`):
- `format`: `"finflow-ai-workspace-backup"`
- `formatVersion`: `1`
- `schemaVersion`: `1`
- `exportedAt`: ISO timestamp
- `checksum`: integrity fingerprint of `data`
- `data`: `profile`, `preferences`, `categories`, `transactions`, `budgets`, `goals`, `contributions`, `recurringExpenses`, `importBatches`

> **Important:** Full workspace backups (`.finflow.json`) are distinct from **Excel reports (`.xlsx`)**. Excel files are for viewing and analysis and cannot be restored as a workspace backup.

## How to Back Up
1. Open **More → Backup & Restore**.
2. Tap **Export Backup (.finflow.json)**.
3. Save the file to Google Drive, local storage, or send it to a safe location using Android's share sheet.
4. Keep **Backup reminder** enabled so FinFlow nudges you weekly.

## How to Restore
1. Open **More → Backup & Restore**.
2. Tap **Select Backup File** and choose your `.finflow.json` file.
3. Review the validation status, checksum integrity check, record counts, and conflict preview.
4. Choose:
   - **Restore as Separate Workspace (Safe):** creates a new isolated workspace without overwriting existing records.
   - **Merge / Replace Matching IDs:** updates matching IDs in place after explicit confirmation.

## Data Loss Warning
Because FinFlow AI is local-first, **uninstalling the app, factory-resetting your phone, or losing the device may permanently erase your local database** if you do not have an external backup. FinFlow AI cannot recover deleted records without an available backup file.
