import {
  Budget,
  Category,
  GoalContribution,
  Profile,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  UserPreferences,
} from '../types';
import { DEFAULT_CATEGORIES } from '../categorization/categorizer';
import { addDays, getDaysInMonth, getMonthKey, makeISODate, parseISODate, shiftMonth } from '../calculations/dates';

export interface DemoBundle {
  profile: Profile;
  preferences: UserPreferences;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  contributions: GoalContribution[];
  recurringExpenses: RecurringExpense[];
}

/**
 * Generates deterministic, realistic fictional INR data spanning 12 full months
 * ending in the user's current month.
 * Strictly isolated under workspaceType = 'demo' and profileId = 'profile_demo'.
 */
export function buildDemoBundle(todayStr: string, timezone = 'Asia/Kolkata'): DemoBundle {
  const now = new Date().toISOString();
  const profileId = 'profile_demo';
  const currentMonth = getMonthKey(todayStr);

  const profile: Profile = {
    id: profileId,
    name: 'Aarav (Demo)',
    currency: 'INR',
    timezone,
    monthlyIncomeMinor: 11500000, // ₹1,15,000
    monthlySavingsTargetMinor: 3200000, // ₹32,000
    workspaceType: 'demo',
    avatarEmoji: '✨',
    onboardingCompleted: true,
    createdAt: now,
    updatedAt: now,
  };

  const preferences: UserPreferences = {
    id: 'pref_demo',
    profileId,
    themeMode: 'dark',
    hapticsEnabled: true,
    reducedMotion: false,
    budgetRemindersEnabled: true,
    backupRemindersEnabled: true,
    billRemindersEnabled: true,
    lastBackupAt: null,
    safeToSpendBufferMinor: 300000, // ₹3,000
    safeToSpendIncludeBills: true,
    safeToSpendIncludeSavingsTarget: true,
    safeToSpendOpeningBalanceMinor: 4200000, // ₹42,000
    updatedAt: now,
  };

  const categories: Category[] = DEFAULT_CATEGORIES.map((d) => ({
    id: `demo_cat_${d.key}`,
    profileId,
    name: d.name,
    icon: d.icon,
    color: d.color,
    kind: d.kind,
    isDefault: true,
    sortOrder: d.sortOrder,
    createdAt: now,
  }));

  const transactions: Transaction[] = [];
  let txSeq = 1;
  const pushTx = (
    date: string,
    time: string,
    amountRs: number,
    type: Transaction['type'],
    catKey: string,
    merchant: string,
    paymentMethod: Transaction['paymentMethod'],
    status: Transaction['status'] = 'completed',
    notes = '',
    extra?: Partial<Transaction>
  ) => {
    transactions.push({
      id: `demo_tx_${String(txSeq++).padStart(4, '0')}`,
      profileId,
      amountMinor: Math.round(amountRs * 100),
      currency: 'INR',
      type,
      categoryId: `demo_cat_${catKey}`,
      merchant,
      date,
      time,
      paymentMethod,
      status,
      notes,
      importSource: 'demo',
      createdAt: `${date}T${time}:00.000Z`,
      updatedAt: `${date}T${time}:00.000Z`,
      ...extra,
    });
  };

  // Generate 12 months of realistic Indian salaried professional finances
  for (let offset = -11; offset <= 0; offset++) {
    const mk = shiftMonth(currentMonth, offset);
    const { year, month } = parseISODate(`${mk}-01`);
    const daysInM = getDaysInMonth(year, month);
    const maxDay = offset === 0 ? Math.min(daysInM, parseISODate(todayStr).day) : daysInM;
    const d = (day: number) => makeISODate(year, month, Math.min(day, maxDay));
    const seed = Math.abs(year * 13 + month * 7);

    // Salary on 1st
    pushTx(d(1), '09:30', 115000, 'income', 'salary', 'Infosys Ltd — Salary', 'bank_transfer', 'completed', 'Monthly salary (fictional demo)');

    // Occasional freelance income
    if (month % 3 === 0 && maxDay >= 18) {
      pushTx(d(18), '17:15', 14500, 'income', 'freelance', 'UI Advisory Retainer', 'bank_transfer', 'completed', 'Side project payout');
    }

    // Fixed monthly rent on 2nd
    if (maxDay >= 2) {
      pushTx(d(2), '10:05', 26000, 'expense', 'rent', 'House Rent — Indiranagar', 'upi', 'completed', 'Monthly flat rent');
    }

    // Subscriptions (recurring on regular days)
    if (maxDay >= 4) pushTx(d(4), '07:00', 649, 'expense', 'subscriptions', 'Netflix India', 'credit_card', 'completed', 'Standard plan autopay');
    if (maxDay >= 6) pushTx(d(6), '08:15', 119, 'expense', 'subscriptions', 'Spotify Premium', 'upi', 'completed', 'UPI Autopay');
    if (maxDay >= 9) pushTx(d(9), '06:40', 1199, 'expense', 'bills', 'Airtel Xstream Fiber', 'upi', 'completed', 'Broadband monthly');
    if (maxDay >= 12) pushTx(d(12), '09:00', 299, 'expense', 'bills', 'Jio Postpaid', 'upi', 'completed', 'Mobile plan');
    if (maxDay >= 14) pushTx(d(14), '11:30', 1650 + (seed % 4) * 180, 'expense', 'bills', 'BESCOM Electricity', 'upi', 'completed', 'Power bill');
    if (maxDay >= 16) pushTx(d(16), '07:20', 1500, 'expense', 'subscriptions', 'Cult.fit Pass', 'credit_card', 'completed', 'Fitness membership');

    // Weekly Groceries (Blinkit / BigBasket / Zepto)
    const groceryMerchants = ['BigBasket', 'Blinkit', 'Zepto', 'DMart'];
    for (let day = 3; day <= maxDay; day += 7) {
      pushTx(
        d(day),
        '18:40',
        1180 + ((seed + day * 11) % 650),
        'expense',
        'groceries',
        groceryMerchants[(day + month) % groceryMerchants.length],
        'upi'
      );
    }

    // Frequent Food & Dining
    const foodMerchants = ['Swiggy', 'Zomato', 'Third Wave Coffee', 'Udupi Upahar', 'Blue Tokai', 'Chai Point'];
    for (let day = 1; day <= maxDay; day += 2) {
      if ((day + seed) % 3 === 0) continue;
      const isCafe = (day + month) % 4 === 0;
      pushTx(
        d(day),
        isCafe ? '16:10' : '20:25',
        isCafe ? 240 + ((seed + day * 17) % 210) : 340 + ((seed + day * 23) % 520),
        'expense',
        'food',
        foodMerchants[(day + seed) % foodMerchants.length],
        'upi'
      );
    }

    // Transport
    const transMerchants = ['Uber India', 'Namma Metro', 'Rapido', 'HPCL Fuel'];
    for (let day = 2; day <= maxDay; day += 4) {
      const mName = transMerchants[(day + seed) % transMerchants.length];
      pushTx(
        d(day),
        '09:15',
        mName === 'HPCL Fuel' ? 2100 : mName === 'Namma Metro' ? 120 : 195 + ((seed + day * 13) % 310),
        'expense',
        'transport',
        mName,
        'upi'
      );
    }

    // Shopping (1-3 times/month)
    if (maxDay >= 8) {
      pushTx(d(8), '14:20', 1899 + ((seed * 31) % 2400), 'expense', 'shopping', 'Amazon India', 'credit_card', 'completed', 'Home & electronics');
    }
    if (maxDay >= 20) {
      pushTx(d(20), '21:05', 2299 + ((seed * 19) % 2100), 'expense', 'shopping', 'Myntra', 'upi', 'completed', 'Apparel');
    }

    // Entertainment
    if (maxDay >= 15) {
      pushTx(d(15), '19:45', 780 + (seed % 3) * 150, 'expense', 'entertainment', 'BookMyShow — PVR', 'upi', 'completed', 'Weekend movie');
    }

    // Healthcare / Education occasional
    if (month % 2 === 0 && maxDay >= 11) {
      pushTx(d(11), '12:15', 850 + (seed % 5) * 120, 'expense', 'healthcare', 'Apollo Pharmacy', 'upi', 'completed');
    }
    if (month % 4 === 1 && maxDay >= 19) {
      pushTx(d(19), '22:00', 1499, 'expense', 'education', 'Udemy Course', 'debit_card', 'completed');
    }

    // Refund example (shows accurate refund handling)
    if (maxDay >= 22 && month % 2 === 1) {
      pushTx(d(22), '15:10', 699, 'refund', 'shopping', 'Myntra Refund', 'upi', 'completed', 'Returned item refund');
    }

    // Internal transfer / credit card repayment (never double-counted)
    if (maxDay >= 24) {
      pushTx(d(24), '11:00', 4500, 'expense', 'other', 'CRED Credit Card Bill', 'bank_transfer', 'completed', 'Credit card repayment (excluded from spend)', {
        isCardRepayment: true,
      });
    }
    if (maxDay >= 10 && offset >= -2) {
      pushTx(d(10), '13:30', 10000, 'transfer', 'other', 'Self Transfer — HDFC to SBI', 'bank_transfer', 'completed', 'Internal account transfer');
    }
  }

  // Add one failed & one pending transaction in current month to demonstrate status handling
  pushTx(todayStr, '13:05', 550, 'expense', 'food', 'Zomato (Failed UPI)', 'upi', 'failed', 'Bank timeout — excluded from totals');
  pushTx(todayStr, '16:20', 899, 'expense', 'shopping', 'Flipkart Order', 'upi', 'pending', 'Awaiting settlement');

  // Budgets for current month + previous month
  const budgetLimits: { catKey: string; rs: number }[] = [
    { catKey: 'food', rs: 8500 },
    { catKey: 'groceries', rs: 6500 },
    { catKey: 'rent', rs: 26000 },
    { catKey: 'transport', rs: 4500 },
    { catKey: 'shopping', rs: 6000 },
    { catKey: 'bills', rs: 4000 },
    { catKey: 'subscriptions', rs: 3000 },
    { catKey: 'entertainment', rs: 2000 },
    { catKey: 'healthcare', rs: 2000 },
  ];

  const budgets: Budget[] = [];
  for (const mk of [shiftMonth(currentMonth, -1), currentMonth]) {
    for (const b of budgetLimits) {
      budgets.push({
        id: `demo_bgt_${mk}_${b.catKey}`,
        profileId,
        categoryId: `demo_cat_${b.catKey}`,
        month: mk,
        limitMinor: b.rs * 100,
        currency: 'INR',
        alertThresholds: [50, 80, 100],
        reminderEnabled: true,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // Savings Garden goals
  const goals: SavingsGoal[] = [
    {
      id: 'demo_goal_emergency',
      profileId,
      name: 'Emergency Fund',
      icon: 'emergency',
      targetMinor: 25000000, // ₹2,50,000
      allocatedMinor: 16500000, // ₹1,65,000
      currency: 'INR',
      targetDate: addDays(todayStr, 180),
      color: '#36D6B1',
      notes: '6 months essential expenses',
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_goal_laptop',
      profileId,
      name: 'New Laptop',
      icon: 'laptop',
      targetMinor: 12000000, // ₹1,20,000
      allocatedMinor: 8400000, // ₹84,000
      currency: 'INR',
      targetDate: addDays(todayStr, 95),
      color: '#7C5CFC',
      notes: 'Upgrade for work & learning',
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_goal_travel',
      profileId,
      name: 'Ladakh Trip',
      icon: 'travel',
      targetMinor: 4500000, // ₹45,000
      allocatedMinor: 1800000, // ₹18,000
      currency: 'INR',
      targetDate: addDays(todayStr, 210),
      color: '#5AA9FF',
      notes: 'Summer holiday budget',
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_goal_phone',
      profileId,
      name: 'Backup Phone',
      icon: 'phone',
      targetMinor: 2200000, // ₹22,000
      allocatedMinor: 2200000, // completed!
      currency: 'INR',
      targetDate: addDays(todayStr, -10),
      color: '#FFB454',
      notes: 'Goal reached 🎉',
      isCompleted: true,
      completedAt: addDays(todayStr, -12),
      createdAt: now,
      updatedAt: now,
    },
  ];

  const contributions: GoalContribution[] = [
    { id: 'demo_gc_1', profileId, goalId: 'demo_goal_emergency', amountMinor: 9000000, date: addDays(todayStr, -90), note: 'Initial allocation', createdAt: now },
    { id: 'demo_gc_2', profileId, goalId: 'demo_goal_emergency', amountMinor: 4500000, date: addDays(todayStr, -45), note: 'Monthly transfer', createdAt: now },
    { id: 'demo_gc_3', profileId, goalId: 'demo_goal_emergency', amountMinor: 3000000, date: addDays(todayStr, -12), note: 'Bonus reserve', createdAt: now },
    { id: 'demo_gc_4', profileId, goalId: 'demo_goal_laptop', amountMinor: 5000000, date: addDays(todayStr, -60), note: 'Starting savings', createdAt: now },
    { id: 'demo_gc_5', profileId, goalId: 'demo_goal_laptop', amountMinor: 3400000, date: addDays(todayStr, -18), note: 'Salary allocation', createdAt: now },
    { id: 'demo_gc_6', profileId, goalId: 'demo_goal_travel', amountMinor: 1800000, date: addDays(todayStr, -25), note: 'Trip seed', createdAt: now },
    { id: 'demo_gc_7', profileId, goalId: 'demo_goal_phone', amountMinor: 2200000, date: addDays(todayStr, -12), note: 'Completed goal', createdAt: now },
  ];

  const nextMonth = shiftMonth(currentMonth, 1);
  const recurringExpenses: RecurringExpense[] = [
    {
      id: 'demo_rec_netflix',
      profileId,
      name: 'Netflix India',
      categoryId: 'demo_cat_subscriptions',
      estimatedAmountMinor: 64900,
      currency: 'INR',
      frequency: 'monthly',
      nextDueDate: parseISODate(todayStr).day <= 4 ? `${currentMonth}-04` : `${nextMonth}-04`,
      status: 'confirmed',
      confidenceScore: 96,
      confidenceReason: 'Exact same amount charged every month on the 4th.',
      supportingTransactionIds: [],
      reminderEnabled: true,
      notes: 'Standard HD plan',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_rec_spotify',
      profileId,
      name: 'Spotify Premium',
      categoryId: 'demo_cat_subscriptions',
      estimatedAmountMinor: 11900,
      currency: 'INR',
      frequency: 'monthly',
      nextDueDate: parseISODate(todayStr).day <= 6 ? `${currentMonth}-06` : `${nextMonth}-06`,
      status: 'confirmed',
      confidenceScore: 95,
      confidenceReason: 'Exact same amount via UPI Autopay on the 6th.',
      supportingTransactionIds: [],
      reminderEnabled: false,
      notes: 'Individual plan',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_rec_airtel',
      profileId,
      name: 'Airtel Xstream Fiber',
      categoryId: 'demo_cat_bills',
      estimatedAmountMinor: 119900,
      currency: 'INR',
      frequency: 'monthly',
      nextDueDate: parseISODate(todayStr).day <= 9 ? `${currentMonth}-09` : `${nextMonth}-09`,
      status: 'confirmed',
      confidenceScore: 94,
      confidenceReason: 'Monthly broadband bill on the 9th.',
      supportingTransactionIds: [],
      reminderEnabled: true,
      notes: 'Home Wi-Fi',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_rec_cult',
      profileId,
      name: 'Cult.fit Pass',
      categoryId: 'demo_cat_subscriptions',
      estimatedAmountMinor: 150000,
      currency: 'INR',
      frequency: 'monthly',
      nextDueDate: parseISODate(todayStr).day <= 16 ? `${currentMonth}-16` : `${nextMonth}-16`,
      status: 'confirmed',
      confidenceScore: 91,
      confidenceReason: 'Monthly membership billed on the 16th.',
      supportingTransactionIds: [],
      reminderEnabled: true,
      notes: 'Fitness pass',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    profile,
    preferences,
    categories,
    transactions,
    budgets,
    goals,
    contributions,
    recurringExpenses,
  };
}
