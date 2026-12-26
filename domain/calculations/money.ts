/**
 * Integer minor-unit monetary utilities.
 * For INR: ₹10.50 = 1050 paise.
 * Avoids floating-point rounding drift in all financial calculations.
 */

export const CURRENCY_CONFIG: Record<string, { symbol: string; locale: string; decimals: number; name: string }> = {
  INR: { symbol: '₹', locale: 'en-IN', decimals: 2, name: 'Indian Rupee' },
  USD: { symbol: '$', locale: 'en-US', decimals: 2, name: 'US Dollar' },
  EUR: { symbol: '€', locale: 'en-IE', decimals: 2, name: 'Euro' },
  GBP: { symbol: '£', locale: 'en-GB', decimals: 2, name: 'British Pound' },
  AED: { symbol: 'AED ', locale: 'en-AE', decimals: 2, name: 'UAE Dirham' },
  SGD: { symbol: 'S$', locale: 'en-SG', decimals: 2, name: 'Singapore Dollar' },
};

export function getCurrencyMeta(currency = 'INR') {
  return CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
}

/**
 * Parse a user-entered decimal string (e.g. "1,25,000.50" or "₹450") into integer minor units.
 * Returns null if invalid.
 */
export function parseAmountToMinor(input: string, decimals = 2): number | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.replace(/[₹$€£,\s]/g, '').replace(/^AED/i, '').replace(/^S\$/i, '').trim();
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;

  const negative = cleaned.startsWith('-');
  const abs = negative ? cleaned.slice(1) : cleaned;
  const [intPart, fracPart = ''] = abs.split('.');
  const paddedFrac = (fracPart + '0'.repeat(decimals)).slice(0, decimals);
  const scale = 10 ** decimals;
  const minor = Number(intPart) * scale + Number(paddedFrac || '0');
  if (!Number.isSafeInteger(minor)) return null;
  // Handle rounding if extra fractional digits were supplied
  if (fracPart.length > decimals && Number(fracPart[decimals]) >= 5) {
    const rounded = minor + 1;
    return negative ? -rounded : rounded;
  }
  return negative ? -minor : minor;
}

/**
 * Convert a numeric value (e.g. from CSV/XLSX import) safely to integer minor units.
 */
export function numberToMinor(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10 ** decimals);
}

/**
 * Convert minor units to decimal major units (only for display/export numeric cells).
 */
export function minorToMajor(minor: number, decimals = 2): number {
  return minor / 10 ** decimals;
}

/**
 * Format Indian numbering system safely without relying on buggy Android Hermes ICU locales.
 * Example: 12500000 paise -> ₹1,25,000
 */
function formatIndianNumber(absInt: number): string {
  const s = String(absInt);
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${grouped},${last3}`;
}

function formatStandardNumber(absInt: number): string {
  return String(absInt).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export interface FormatMoneyOptions {
  currency?: string;
  showDecimals?: boolean | 'auto';
  showSign?: boolean;
  compact?: boolean;
}

export function formatMoney(minor: number, options: FormatMoneyOptions = {}): string {
  const { currency = 'INR', showDecimals = 'auto', showSign = false, compact = false } = options;
  const meta = getCurrencyMeta(currency);
  const safeMinor = Number.isFinite(minor) ? Math.round(minor) : 0;
  const isNegative = safeMinor < 0;
  const absMinor = Math.abs(safeMinor);
  const scale = 10 ** meta.decimals;
  const intPart = Math.floor(absMinor / scale);
  const fracPart = absMinor % scale;

  const prefix = isNegative ? '-' : showSign && safeMinor > 0 ? '+' : '';

  if (compact) {
    if (currency === 'INR') {
      if (intPart >= 10000000) {
        return `${prefix}${meta.symbol}${(intPart / 10000000).toFixed(2).replace(/\.00$/, '')}Cr`;
      }
      if (intPart >= 100000) {
        return `${prefix}${meta.symbol}${(intPart / 100000).toFixed(2).replace(/\.00$/, '')}L`;
      }
      if (intPart >= 1000) {
        return `${prefix}${meta.symbol}${(intPart / 1000).toFixed(1).replace(/\.0$/, '')}K`;
      }
    } else {
      if (intPart >= 1000000) {
        return `${prefix}${meta.symbol}${(intPart / 1000000).toFixed(2).replace(/\.00$/, '')}M`;
      }
      if (intPart >= 1000) {
        return `${prefix}${meta.symbol}${(intPart / 1000).toFixed(1).replace(/\.0$/, '')}K`;
      }
    }
  }

  const formattedInt = currency === 'INR' ? formatIndianNumber(intPart) : formatStandardNumber(intPart);
  const shouldShowDecimals = showDecimals === true || (showDecimals === 'auto' && fracPart !== 0);
  const decimalStr = shouldShowDecimals ? `.${String(fracPart).padStart(meta.decimals, '0')}` : '';

  return `${prefix}${meta.symbol}${formattedInt}${decimalStr}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
