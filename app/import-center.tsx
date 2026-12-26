import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { AlertTriangle, Check, ClipboardPaste, FileSpreadsheet, Info, Undo2 } from 'lucide-react-native';
import { MoneyCard, PrimaryButton, ScreenHeader } from '../components';
import { useAppStore } from '../store/useAppStore';
import {
  autoMapStatementColumns,
  parseTabularFileContent,
} from '../services/exports/exportService';
import {
  detectCardRepayment,
  detectPaymentMethod,
  detectRefund,
  parseSharedTransactionText,
  suggestCategory,
} from '../domain/categorization/categorizer';
import { formatMoney, numberToMinor, parseAmountToMinor } from '../domain/calculations/money';
import { generateId, simpleHash } from '../domain/calculations/id';
import { ImportBatch, ImportItem, ImportSource, Transaction } from '../domain/types';
import { getExistingImportHashes, saveImportBatchAtomic } from '../database/repositories/db';
import { radii, spacing, typography, useTheme } from '../theme';
import { triggerHaptic } from '../services/device/deviceHelpers';

interface PreviewRow {
  rowHash: string;
  date: string;
  merchant: string;
  amountMinor: number;
  type: Transaction['type'];
  paymentMethod: Transaction['paymentMethod'];
  categoryId: string;
  isCardRepayment: boolean;
  isDuplicate: boolean;
  included: boolean;
  rawText: string;
}

function normalizeDate(raw: string, fallback: string): string {
  const s = (raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return fallback;
}

export default function ImportCenterScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.activeProfile);
  const categories = useAppStore((s) => s.categories);
  const todayStr = useAppStore((s) => s.todayStr);
  const importBatches = useAppStore((s) => s.importBatches);
  const reloadAfterImport = useAppStore((s) => s.reloadAfterImport);
  const revertImportBatch = useAppStore((s) => s.revertImportBatch);
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);

  const [pasteText, setPasteText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<ImportSource>('csv');
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [busy, setBusy] = useState(false);

  const currency = profile?.currency ?? 'INR';

  const handlePickFile = async () => {
    if (!profile) return;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: [
          'text/csv',
          'text/comma-separated-values',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/pdf',
          '*/*',
        ],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      const nameLower = asset.name.toLowerCase();

      if (nameLower.endsWith('.pdf')) {
        Alert.alert(
          'PDF Format Limitation',
          'Direct PDF statement parsing is intentionally limited to prevent misread figures across changing bank/GPay PDF layouts.\n\nPlease export CSV/Excel from your bank or Google Pay, or paste a payment confirmation snippet below.'
        );
        return;
      }

      setBusy(true);
      const isExcel = nameLower.endsWith('.xlsx') || nameLower.endsWith('.xls');
      const content = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: isExcel ? FileSystem.EncodingType.Base64 : FileSystem.EncodingType.UTF8,
      });

      const { headers, rows } = parseTabularFileContent(content, isExcel);
      if (rows.length === 0) {
        Alert.alert('Empty file', 'No transaction rows were found in the selected file.');
        return;
      }

      const map = autoMapStatementColumns(headers);
      const existingHashes = await getExistingImportHashes(profile.id);
      const previews: PreviewRow[] = [];

      for (const r of rows) {
        const rawMerchant = r[map.merchant] || Object.values(r).find((v) => v.length > 2) || 'Imported Entry';
        const rawDate = r[map.date] || todayStr;
        const date = normalizeDate(rawDate, todayStr);
        let amountMinor = 0;
        let type: Transaction['type'] = 'expense';

        if (map.debit && r[map.debit]) {
          const parsed = parseAmountToMinor(r[map.debit]);
          if (parsed && parsed > 0) {
            amountMinor = parsed;
            type = 'expense';
          }
        }
        if (amountMinor === 0 && map.credit && r[map.credit]) {
          const parsed = parseAmountToMinor(r[map.credit]);
          if (parsed && parsed > 0) {
            amountMinor = parsed;
            type = detectRefund(rawMerchant) ? 'refund' : 'income';
          }
        }
        if (amountMinor === 0 && map.amount && r[map.amount]) {
          const parsed = parseAmountToMinor(r[map.amount]);
          if (parsed !== null && parsed !== 0) {
            amountMinor = Math.abs(parsed);
            if (parsed > 0 && (r[map.type] || '').toLowerCase().includes('cr')) type = 'income';
            else if (detectRefund(rawMerchant)) type = 'refund';
            else if ((r[map.type] || '').toLowerCase().includes('credit')) type = 'income';
          }
        }

        if (amountMinor <= 0) continue;

        const ref = map.ref ? r[map.ref] : '';
        const hash = simpleHash(`${date}|${amountMinor}|${rawMerchant.toLowerCase().slice(0, 30)}|${ref}`);
        const isDuplicate = existingHashes.has(hash);
        const cat = suggestCategory(rawMerchant, categories, type);

        previews.push({
          rowHash: hash,
          date,
          merchant: rawMerchant.slice(0, 80),
          amountMinor,
          type,
          paymentMethod: detectPaymentMethod(`${rawMerchant} ${r[map.notes] ?? ''}`),
          categoryId: cat?.id ?? categories[0]?.id ?? 'other',
          isCardRepayment: detectCardRepayment(rawMerchant),
          isDuplicate,
          included: !isDuplicate,
          rawText: JSON.stringify(r).slice(0, 240),
        });
      }

      setFileName(asset.name);
      setSourceType(
        nameLower.includes('gpay') || nameLower.includes('google')
          ? 'gpay_statement'
          : isExcel
          ? 'xlsx'
          : 'csv'
      );
      setPreviewRows(previews);
      if (previews.length === 0) {
        Alert.alert('Could not map rows', 'Make sure the file includes Date, Description, and Amount columns.');
      }
    } catch (err) {
      Alert.alert('Import error', err instanceof Error ? err.message : 'Unable to read file.');
    } finally {
      setBusy(false);
    }
  };

  const handleParseSharedText = async () => {
    if (!profile || !pasteText.trim()) return;
    const parsed = parseSharedTransactionText(pasteText, todayStr);
    if (!parsed.amountMajor || parsed.amountMajor <= 0) {
      Alert.alert('Amount not detected', 'Include an amount like "₹450" or "Rs. 1,200" in the pasted text.');
      return;
    }
    const amountMinor = numberToMinor(parsed.amountMajor);
    const existingHashes = await getExistingImportHashes(profile.id);
    const date = parsed.date ?? todayStr;
    const hash = simpleHash(`${date}|${amountMinor}|${parsed.merchant.toLowerCase()}`);
    const isDuplicate = existingHashes.has(hash);
    const cat = suggestCategory(parsed.merchant, categories, parsed.type);

    setFileName('Shared confirmation snippet');
    setSourceType('shared_text');
    setPreviewRows([
      {
        rowHash: hash,
        date,
        merchant: parsed.merchant,
        amountMinor,
        type: parsed.type,
        paymentMethod: parsed.paymentMethod,
        categoryId: cat?.id ?? categories[0]?.id ?? 'other',
        isCardRepayment: detectCardRepayment(parsed.merchant),
        isDuplicate,
        included: !isDuplicate,
        rawText: pasteText.trim().slice(0, 240),
      },
    ]);
  };

  const handleConfirmImport = async () => {
    if (!profile || previewRows.length === 0) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const batchId = generateId('batch');
      const toImport = previewRows.filter((p) => p.included);
      const dupSkipped = previewRows.filter((p) => !p.included && p.isDuplicate).length;

      const txs: Transaction[] = toImport.map((p) => ({
        id: generateId('tx'),
        profileId: profile.id,
        amountMinor: p.amountMinor,
        currency,
        type: p.type,
        categoryId: p.categoryId,
        merchant: p.merchant,
        date: p.date,
        time: '12:00',
        paymentMethod: p.paymentMethod,
        status: 'completed',
        notes: `Imported from ${fileName ?? sourceType}`,
        importSource: sourceType,
        importBatchId: batchId,
        externalRef: p.rowHash,
        isCardRepayment: p.isCardRepayment,
        createdAt: now,
        updatedAt: now,
      }));

      const items: ImportItem[] = previewRows.map((p, idx) => ({
        id: generateId('imp'),
        batchId,
        profileId: profile.id,
        transactionId: p.included ? txs[toImport.indexOf(p)]?.id ?? null : null,
        rawText: `${idx + 1}: ${p.rawText}`,
        rowHash: p.rowHash,
        status: p.included ? 'imported' : p.isDuplicate ? 'skipped_duplicate' : 'skipped_user',
        createdAt: now,
      }));

      const batch: ImportBatch = {
        id: batchId,
        profileId: profile.id,
        source: sourceType,
        fileName: fileName ?? 'Import',
        totalRows: previewRows.length,
        importedRows: txs.length,
        skippedDuplicates: dupSkipped,
        pendingRows: 0,
        status: 'completed',
        createdAt: now,
      };

      await saveImportBatchAtomic(batch, txs, items);
      await reloadAfterImport();
      triggerHaptic('success', hapticsEnabled);
      Alert.alert(
        'Import Complete',
        `Saved ${txs.length} transaction(s). Skipped ${dupSkipped} duplicate(s).`
      );
      setPreviewRows([]);
      setPasteText('');
      setFileName(null);
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Could not save imported records.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader title="Smart Expense Inbox" subtitle="User-controlled imports — no fake GPay link" />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.noticeBox, { backgroundColor: colors.infoSoft, borderColor: `${colors.info}44` }]}>
          <Info size={16} color={colors.info} />
          <Text style={[typography.caption, { color: colors.text, flex: 1 }]}>
            Google Sign-In does not grant access to Google Pay or bank history. Import exported CSV/Excel statements or paste a confirmation snippet below.
          </Text>
        </View>

        {/* File Import */}
        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>1. Import CSV / Excel Statement</Text>
          <Text style={[typography.caption, { color: colors.muted }]}>
            Auto-maps Date, Description/Merchant, Amount/Debit/Credit, detects duplicates, and suggests Indian categories.
          </Text>
          <PrimaryButton
            label="Select CSV or Excel File"
            loading={busy}
            icon={<FileSpreadsheet size={18} color={colors.white} />}
            onPress={handlePickFile}
          />
          <PrimaryButton
            label="Or Enter Manually (Quick Add)"
            variant="secondary"
            onPress={() => setQuickAddOpen(true, null)}
          />
        </MoneyCard>

        {/* Shared Text Import */}
        <MoneyCard style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>2. Paste Shared Payment Text</Text>
          <TextInput
            value={pasteText}
            onChangeText={setPasteText}
            placeholder="e.g. Paid ₹420 to Swiggy via UPI on 26/12/2026"
            placeholderTextColor={colors.muted}
            multiline
            style={[
              styles.pasteInput,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text },
            ]}
          />
          <PrimaryButton
            label="Parse & Preview"
            variant="accent"
            icon={<ClipboardPaste size={18} color="#072420" />}
            onPress={handleParseSharedText}
          />
        </MoneyCard>

        {/* Preview & Confirm */}
        {previewRows.length > 0 ? (
          <MoneyCard style={{ gap: spacing.sm }}>
            <View style={styles.previewHead}>
              <Text style={[typography.h3, { color: colors.text, flex: 1 }]}>
                Preview ({previewRows.filter((p) => p.included).length}/{previewRows.length} selected)
              </Text>
              <Pressable onPress={() => setPreviewRows([])}>
                <Text style={[typography.captionStrong, { color: colors.error }]}>Clear</Text>
              </Pressable>
            </View>

            {previewRows.slice(0, 40).map((row, idx) => (
              <Pressable
                key={`${row.rowHash}_${idx}`}
                onPress={() =>
                  setPreviewRows((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, included: !item.included } : item))
                  )
                }
                style={[styles.previewRow, { borderBottomColor: colors.borderSubtle }]}
              >
                <View
                  style={[
                    styles.checkBox,
                    {
                      backgroundColor: row.included ? colors.accent : 'transparent',
                      borderColor: row.included ? colors.accent : colors.border,
                    },
                  ]}
                >
                  {row.included ? <Check size={13} color="#072420" strokeWidth={3} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]} numberOfLines={1}>
                    {row.merchant}
                  </Text>
                  <Text style={[typography.micro, { color: colors.muted }]}>
                    {row.date} • {row.type} • {categories.find((c) => c.id === row.categoryId)?.name ?? 'Other'}
                  </Text>
                  {row.isDuplicate ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <AlertTriangle size={12} color={colors.warning} />
                      <Text style={[typography.micro, { color: colors.warning }]}>Possible duplicate</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[typography.amountSm, { color: row.type === 'income' || row.type === 'refund' ? colors.accent : colors.text }]}>
                  {formatMoney(row.amountMinor, { currency })}
                </Text>
              </Pressable>
            ))}

            <PrimaryButton
              label={`Confirm & Import ${previewRows.filter((p) => p.included).length} Record(s)`}
              loading={busy}
              onPress={handleConfirmImport}
              size="lg"
            />
          </MoneyCard>
        ) : null}

        {/* Import History with Batch Undo */}
        {importBatches.length > 0 ? (
          <MoneyCard style={{ gap: spacing.xs }}>
            <Text style={[typography.h3, { color: colors.text }]}>Import History</Text>
            {importBatches.map((b) => (
              <View key={b.id} style={[styles.batchRow, { borderBottomColor: colors.borderSubtle }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]} numberOfLines={1}>
                    {b.fileName}
                  </Text>
                  <Text style={[typography.micro, { color: colors.muted }]}>
                    {b.importedRows} imported • {b.skippedDuplicates} duplicates • {b.status}
                  </Text>
                </View>
                {b.status === 'completed' ? (
                  <Pressable
                    onPress={() =>
                      Alert.alert('Undo Import Batch', `Remove all ${b.importedRows} transaction(s) from "${b.fileName}"?`, [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Undo',
                          style: 'destructive',
                          onPress: async () => {
                            const removed = await revertImportBatch(b.id);
                            Alert.alert('Batch reverted', `Removed ${removed} transaction(s).`);
                          },
                        },
                      ])
                    }
                    style={[styles.undoBtn, { backgroundColor: colors.errorSoft }]}
                  >
                    <Undo2 size={14} color={colors.error} />
                    <Text style={[typography.micro, { color: colors.error }]}>Undo</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </MoneyCard>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  pasteInput: {
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.sm,
    minHeight: 76,
    textAlignVertical: 'top',
    fontSize: 15,
  },
  previewHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  batchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
});
