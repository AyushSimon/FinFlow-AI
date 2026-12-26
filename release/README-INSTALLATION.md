# FinFlow AI — Android Installation Guide

This guide explains how to install the standalone **FinFlow-AI.apk** directly on an Android smartphone. No computer, Metro server, or Expo Go app is required after installation.

## Requirements
- Android smartphone running **Android 7.0 (API 24) or newer** (recommended: Android 10+).
- At least **150 MB** free storage space.
- Internet connection is **optional** (only needed for refreshing live India News Hub RSS feeds).

## Step-by-Step Installation

1. **Transfer the APK to your phone:**
   - Copy `release/FinFlow-AI.apk` via USB cable, Google Drive, Quick Share, WhatsApp/Telegram Saved Messages, or local Wi-Fi transfer.
2. **Open the APK file on your phone:**
   - Tap `FinFlow-AI.apk` in your phone's **Files** / **My Files** app or download notification.
3. **Allow installation from this source (one-time prompt):**
   - If Android displays *"For your security, your phone is not allowed to install unknown apps from this source"*, tap **Settings** → toggle **Allow from this source** → go back.
4. **Install:**
   - Tap **Install** and wait for confirmation.
   - If Google Play Protect shows a warning for a sideloaded private APK not published on the Play Store, verify you received this file from the FinFlow AI release folder and choose **Install anyway** (or **More details → Install anyway**).
5. **Launch FinFlow AI:**
   - Tap **Open** or find **FinFlow AI** on your home screen/app drawer.
6. **First Launch:**
   - Swipe through the 4-slide introduction.
   - Choose **Continue Locally** to create your private workspace, or **Explore Demo Workspace** to try 12 months of fictional INR data immediately.

## Updating Later
- Always export a workspace backup (**More → Backup & Restore → Export Backup**) before reinstalling or switching phones.
- Installing a newer APK signed with the **same keystore** preserves your existing local SQLite database. Uninstalling the app first **erases** local records.

## Troubleshooting
- **"App not installed":** Ensure you have enough storage and that no older FinFlow AI build signed with a different key is already installed.
- **No notifications:** Open Android **Settings → Apps → FinFlow AI → Notifications** and allow notifications if you want local budget/bill/backup reminders.
