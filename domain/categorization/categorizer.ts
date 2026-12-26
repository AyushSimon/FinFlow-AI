import { Category, ImportSource, PaymentMethod, TransactionType } from '../types';

export interface DefaultCategoryDef {
  key: string;
  name: string;
  icon: string;
  color: string;
  kind: 'expense' | 'income' | 'both';
  sortOrder: number;
}

export const DEFAULT_CATEGORIES: DefaultCategoryDef[] = [
  { key: 'food', name: 'Food', icon: 'UtensilsCrossed', color: '#FFB454', kind: 'expense', sortOrder: 1 },
  { key: 'rent', name: 'Rent', icon: 'Home', color: '#7C5CFC', kind: 'expense', sortOrder: 2 },
  { key: 'transport', name: 'Transport', icon: 'Car', color: '#5AA9FF', kind: 'expense', sortOrder: 3 },
  { key: 'shopping', name: 'Shopping', icon: 'ShoppingBag', color: '#FF647C', kind: 'expense', sortOrder: 4 },
  { key: 'bills', name: 'Bills', icon: 'Zap', color: '#36D6B1', kind: 'expense', sortOrder: 5 },
  { key: 'entertainment', name: 'Entertainment', icon: 'Clapperboard', color: '#B68AFF', kind: 'expense', sortOrder: 6 },
  { key: 'education', name: 'Education', icon: 'GraduationCap', color: '#4CD4E8', kind: 'expense', sortOrder: 7 },
  { key: 'healthcare', name: 'Healthcare', icon: 'HeartPulse', color: '#F28FB0', kind: 'expense', sortOrder: 8 },
  { key: 'subscriptions', name: 'Subscriptions', icon: 'Repeat', color: '#9D7BFF', kind: 'expense', sortOrder: 9 },
  { key: 'groceries', name: 'Groceries', icon: 'ShoppingCart', color: '#8AD879', kind: 'expense', sortOrder: 10 },
  { key: 'travel', name: 'Travel', icon: 'Plane', color: '#52C7D6', kind: 'expense', sortOrder: 11 },
  { key: 'other', name: 'Other', icon: 'MoreHorizontal', color: '#8C99B3', kind: 'both', sortOrder: 12 },
  // Income categories
  { key: 'salary', name: 'Salary', icon: 'Briefcase', color: '#36D6B1', kind: 'income', sortOrder: 20 },
  { key: 'freelance', name: 'Freelance', icon: 'Laptop', color: '#5AA9FF', kind: 'income', sortOrder: 21 },
  { key: 'interest', name: 'Interest & Returns', icon: 'TrendingUp', color: '#8AD879', kind: 'income', sortOrder: 22 },
  { key: 'gift', name: 'Cashback & Gift', icon: 'Gift', color: '#FFB454', kind: 'income', sortOrder: 23 },
];

const KEYWORD_RULES: { categoryName: string; keywords: string[]; defaultType?: TransactionType }[] = [
  {
    categoryName: 'Food',
    keywords: [
      'swiggy', 'zomato', 'starbucks', 'ccd', 'cafe', 'chai', 'tea', 'coffee', 'restaurant', 'biryani',
      'dominos', 'pizza', 'mcdonalds', 'kfc', 'burger', 'subway', 'haldiram', 'bakery', 'dining', 'barbeque',
      'eatfit', 'box8', 'lunch', 'dinner', 'breakfast', 'tiffin', 'canteen', 'third wave', 'blue tokai',
    ],
  },
  {
    categoryName: 'Groceries',
    keywords: [
      'blinkit', 'zepto', 'instamart', 'bigbasket', 'dmart', 'd-mart', 'reliance fresh', 'jiomart',
      'supermarket', 'grocery', 'kirana', 'vegetables', 'milk', 'dairy', 'country delight', 'bbdaily',
      'more supermarket', 'nature basket',
    ],
  },
  {
    categoryName: 'Rent',
    keywords: ['rent', 'landlord', 'nobroker', 'house rent', 'pg ', 'hostel', 'maintenance', 'society'],
  },
  {
    categoryName: 'Transport',
    keywords: [
      'uber', 'ola', 'rapido', 'namma yatri', 'metro', 'dmrc', 'bmrc', 'irctc', 'petrol', 'diesel', 'fuel',
      'hpcl', 'bpcl', 'iocl', 'indian oil', 'shell', 'fastag', 'toll', 'parking', 'auto rickshaw', 'auto ', 'cab', 'bus', 'redbus',
    ],
  },
  {
    categoryName: 'Travel',
    keywords: ['indigo', 'air india', 'vistara', 'akasa', 'spicejet', 'makemytrip', 'goibibo', 'cleartrip', 'airbnb', 'hotel', 'oyo', 'flight', 'booking.com'],
  },
  {
    categoryName: 'Shopping',
    keywords: [
      'amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'nykaa', 'zara', 'h&m', 'uniqlo', 'decathlon',
      'croma', 'reliance digital', 'apple', 'ikea', 'westside', 'tata cliq', 'lenskart', 'shopping',
    ],
  },
  {
    categoryName: 'Subscriptions',
    keywords: [
      'netflix', 'spotify', 'youtube', 'hotstar', 'disney', 'prime video', 'jio cinema', 'sonyliv',
      'icloud', 'google one', 'chatgpt', 'openai', 'notion', 'adobe', 'microsoft 365', 'canva',
      'linkedin', 'github', 'apple music', 'audible', 'subscription', 'membership', 'cult.fit', 'gym',
    ],
  },
  {
    categoryName: 'Bills',
    keywords: [
      'jio', 'airtel', 'vi ', 'vodafone', 'bsnl', 'act fibernet', 'broadband', 'wifi', 'electricity',
      'bescom', 'msedcl', 'tata power', 'adani electricity', 'gas', 'indane', 'hp gas', 'bharat gas',
      'water bill', 'recharge', 'postpaid', 'prepaid', 'insurance', 'lic ', 'bill pay', 'utility', 'dth',
    ],
  },
  {
    categoryName: 'Entertainment',
    keywords: ['bookmyshow', 'pvr', 'inox', 'movie', 'cinema', 'concert', 'event', 'gaming', 'steam', 'playstation', 'xbox', 'bowling', 'club'],
  },
  {
    categoryName: 'Education',
    keywords: ['udemy', 'coursera', 'upgrad', 'scaler', 'byju', 'unacademy', 'tuition', 'college', 'school', 'exam', 'books', 'kindle', 'crossword', 'course', 'fee'],
  },
  {
    categoryName: 'Healthcare',
    keywords: ['apollo', '1mg', 'tata 1mg', 'pharmeasy', 'netmeds', 'pharmacy', 'chemist', 'hospital', 'clinic', 'doctor', 'lab', 'thyrocare', 'diagnostic', 'dentist', 'health', 'medical'],
  },
  {
    categoryName: 'Salary',
    keywords: ['salary', 'payroll', 'stipend', 'neft salary', 'monthly pay', 'employer'],
    defaultType: 'income',
  },
  {
    categoryName: 'Freelance',
    keywords: ['freelance', 'consulting', 'invoice', 'client payment', 'upwork', 'fiverr', 'razorpay payout'],
    defaultType: 'income',
  },
  {
    categoryName: 'Interest & Returns',
    keywords: ['interest', 'dividend', 'fd interest', 'savings interest', 'mutual fund redemption'],
    defaultType: 'income',
  },
  {
    categoryName: 'Cashback & Gift',
    keywords: ['cashback', 'reward', 'gift', 'bonus', 'scratch card'],
    defaultType: 'income',
  },
];

export function suggestCategory(
  merchantOrDesc: string,
  categories: Category[],
  txType: TransactionType = 'expense'
): Category | undefined {
  const lower = (merchantOrDesc || '').toLowerCase();

  for (const rule of KEYWORD_RULES) {
    if (txType === 'income' && rule.defaultType !== 'income') continue;
    if (txType === 'expense' && rule.defaultType === 'income') continue;
    if (
      rule.keywords.some((kw) => {
        if (kw.includes(' ')) return lower.includes(kw.trim()) && lower.includes(kw);
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^a-z])${escaped}`, 'i').test(lower);
      })
    ) {
      const match = categories.find((c) => c.name.toLowerCase() === rule.categoryName.toLowerCase());
      if (match) return match;
    }
  }

  // Fallback by type
  if (txType === 'income') {
    return (
      categories.find((c) => c.name.toLowerCase() === 'salary') ??
      categories.find((c) => c.kind === 'income') ??
      categories.find((c) => c.name.toLowerCase() === 'other') ??
      categories[0]
    );
  }
  return categories.find((c) => c.name.toLowerCase() === 'other') ?? categories[0];
}

export function detectPaymentMethod(text: string): PaymentMethod {
  const l = (text || '').toLowerCase();
  if (l.includes('upi') || l.includes('gpay') || l.includes('google pay') || l.includes('phonepe') || l.includes('paytm') || l.includes('bhim') || l.includes('@')) {
    return 'upi';
  }
  if (l.includes('credit card') || l.includes('cc ') || l.includes('cred ')) return 'credit_card';
  if (l.includes('debit card') || l.includes('pos ') || l.includes('atm')) return 'debit_card';
  if (l.includes('neft') || l.includes('imps') || l.includes('rtgs') || l.includes('bank transfer')) return 'bank_transfer';
  if (l.includes('cash')) return 'cash';
  return 'upi';
}

export function detectCardRepayment(text: string): boolean {
  const l = (text || '').toLowerCase();
  return (
    l.includes('credit card bill') ||
    l.includes('credit card payment') ||
    l.includes('cc bill') ||
    l.includes('card repayment') ||
    (l.includes('cred') && (l.includes('bill') || l.includes('card')))
  );
}

export function detectRefund(text: string): boolean {
  const l = (text || '').toLowerCase();
  return l.includes('refund') || l.includes('reversal') || l.includes('cashback reversed') === false && l.includes('returned');
}

export interface ParsedSharedTransaction {
  merchant: string;
  amountMajor: number | null;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  date?: string;
  source: ImportSource;
  notes: string;
}

/**
 * Parses explicitly shared UPI/bank/Google Pay confirmation text pasted or shared by the user.
 * Never claims to read SMS automatically or access bank APIs.
 */
export function parseSharedTransactionText(raw: string, fallbackDate: string): ParsedSharedTransaction {
  const text = (raw || '').trim();
  const lower = text.toLowerCase();

  // Amount match: ₹1,250.50 | Rs. 450 | INR 2500
  const amtMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i) ?? text.match(/\b([\d,]+\.\d{2})\b/);
  const amountMajor = amtMatch ? parseFloat(amtMatch[1].replace(/,/g, '')) : null;

  let type: TransactionType = 'expense';
  if (detectRefund(lower)) type = 'refund';
  else if (lower.includes('received') || lower.includes('credited') || lower.includes('deposited')) type = 'income';
  else if (lower.includes('transferred to self') || lower.includes('own account')) type = 'transfer';

  // Merchant match: "to <Merchant>", "paid to <Merchant>", "at <Merchant>", "from <Sender>"
  let merchant = 'Imported transaction';
  const merchantMatch =
    text.match(/(?:paid to|sent to|to|at|from)\s+([A-Za-z0-9 &.'_-]{2,40}?)(?:\s+(?:on|via|ref|upi|using|for|at|\.|,)|$)/i);
  if (merchantMatch?.[1]) {
    merchant = merchantMatch[1].trim();
  }

  // Date match: YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY
  let date = fallbackDate;
  const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  const dmyMatch = text.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})\b/);
  if (isoMatch) {
    date = isoMatch[1];
  } else if (dmyMatch) {
    date = `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }

  return {
    merchant,
    amountMajor: Number.isFinite(amountMajor as number) ? amountMajor : null,
    type,
    paymentMethod: detectPaymentMethod(text),
    date,
    source: 'shared_text',
    notes: text.slice(0, 240),
  };
}
