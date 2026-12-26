import { suggestCategory, parseSharedTransactionText, DEFAULT_CATEGORIES } from '../../domain/categorization/categorizer';
import { detectRecurringExpenses } from '../../domain/recurring/detector';
import { generateCoachInsight } from '../../domain/insights/coach';
import { buildWhyItMatters } from '../../domain/insights/whyItMatters';
import { runWhatIfSimulation } from '../../domain/insights/simulator';
import {
  detectBackupConflicts,
  serializeWorkspaceBackup,
  validateBackupJson,
} from '../../database/backup/backupService';
import { parseRssOrAtom, PUBLIC_NEWS_FEEDS } from '../../services/news/rssService';
import { buildDemoBundle } from '../../domain/demo/seedData';
import { Category, Transaction } from '../../domain/types';

const now = '2026-12-26T00:00:00.000Z';
const categories: Category[] = DEFAULT_CATEGORIES.map((d) => ({
  id: `cat_${d.key}`,
  profileId: 'p1',
  name: d.name,
  icon: d.icon,
  color: d.color,
  kind: d.kind,
  isDefault: true,
  sortOrder: d.sortOrder,
  createdAt: now,
}));

describe('Categorizer & shared UPI text parser', () => {
  test('categorizes Indian merchants reliably', () => {
    expect(suggestCategory('Swiggy Order #442', categories, 'expense')?.name).toBe('Food');
    expect(suggestCategory('Blinkit Groceries', categories, 'expense')?.name).toBe('Groceries');
    expect(suggestCategory('Netflix India Autopay', categories, 'expense')?.name).toBe('Subscriptions');
    expect(suggestCategory('Airtel Fiber Bill', categories, 'expense')?.name).toBe('Bills');
    expect(suggestCategory('Monthly Salary NEFT', categories, 'income')?.name).toBe('Salary');
  });

  test('parses explicitly shared UPI payment text', () => {
    const parsed = parseSharedTransactionText('Paid ₹450.50 to Swiggy via UPI on 26/12/2026', '2026-12-01');
    expect(parsed.amountMajor).toBe(450.5);
    expect(parsed.merchant).toContain('Swiggy');
    expect(parsed.type).toBe('expense');
    expect(parsed.paymentMethod).toBe('upi');
    expect(parsed.date).toBe('2026-12-26');
  });
});

describe('Subscription Radar detector', () => {
  test('detects monthly recurring subscriptions from transaction history', () => {
    const txs: Transaction[] = ['2026-09-05', '2026-10-05', '2026-11-05', '2026-12-05'].map((date, idx) => ({
      id: `sub_${idx}`,
      profileId: 'p1',
      amountMinor: 64900,
      currency: 'INR',
      type: 'expense',
      categoryId: 'cat_subscriptions',
      merchant: 'Netflix India',
      date,
      time: '07:00',
      paymentMethod: 'credit_card',
      status: 'completed',
      notes: '',
      importSource: 'manual',
      createdAt: now,
      updatedAt: now,
    }));
    const candidates = detectRecurringExpenses(txs, categories, []);
    expect(candidates.length).toBe(1);
    expect(candidates[0].frequency).toBe('monthly');
    expect(candidates[0].confidenceScore).toBeGreaterThanOrEqual(85);
    expect(candidates[0].estimatedAmountMinor).toBe(64900);
  });
});

describe('AI Finance Coach & What-If Simulator', () => {
  test('handles empty dataset safely without inventing numbers', () => {
    const insight = generateCoachInsight('How much did I save this month?', {
      monthKey: '2026-12',
      currency: 'INR',
      userName: 'Test',
      monthlySavingsTargetMinor: 1000000,
      transactions: [],
      categories,
      budgets: [],
      goals: [],
      recurringExpenses: [],
    });
    expect(insight.headlineFigure).toBe('₹0');
    expect(insight.summary.toLowerCase()).toContain('don\'t see any transactions');
  });

  test('computes deterministic coach insights on demo bundle', () => {
    const demo = buildDemoBundle('2026-12-26');
    const insight = generateCoachInsight('Where did most of my money go?', {
      monthKey: '2026-12',
      currency: 'INR',
      userName: demo.profile.name,
      monthlySavingsTargetMinor: demo.profile.monthlySavingsTargetMinor,
      transactions: demo.transactions,
      categories: demo.categories,
      budgets: demo.budgets,
      goals: demo.goals,
      recurringExpenses: demo.recurringExpenses,
    });
    expect(insight.intent).toBe('top_spending');
    expect(insight.relevantTransactionIds.length).toBeGreaterThan(0);
    expect(insight.title).toContain('Rent');
  });

  test('projects annual difference and goal completion date', () => {
    const sim = runWhatIfSimulation(
      {
        currentFoodMinor: 800000,
        currentShoppingMinor: 500000,
        currentSubscriptionsMinor: 150000,
        currentTransportMinor: 300000,
        currentOtherExpenseMinor: 2000000,
        currentIncomeMinor: 6000000,
        foodReductionMinor: 150000,
        shoppingReductionMinor: 100000,
        subscriptionsReductionMinor: 0,
        transportReductionMinor: 0,
        extraMonthlySavingsMinor: 0,
      },
      '2026-12-26',
      {
        id: 'g1', profileId: 'p1', name: 'Laptop', icon: 'laptop',
        targetMinor: 10000000, allocatedMinor: 2500000, currency: 'INR',
        targetDate: '2027-06-01', color: '#7C5CFC', notes: '', isCompleted: false, createdAt: now, updatedAt: now,
      }
    );
    expect(sim.monthlyReductionMinor).toBe(250000);
    expect(sim.annualDifferenceMinor).toBe(3000000);
    expect(sim.projectedGoalDate).not.toBeNull();
  });
});

describe('Backup validation & RSS parsing', () => {
  test('round-trips valid backup and detects tampering & conflicts', () => {
    const demo = buildDemoBundle('2026-12-26');
    const json = serializeWorkspaceBackup({
      profile: demo.profile,
      preferences: demo.preferences,
      categories: demo.categories,
      transactions: demo.transactions,
      budgets: demo.budgets,
      goals: demo.goals,
      contributions: demo.contributions,
      recurringExpenses: demo.recurringExpenses,
      importBatches: [],
    });

    const validation = validateBackupJson(json);
    expect(validation.valid).toBe(true);
    expect(validation.warnings.length).toBe(0);
    expect(validation.summary?.transactionCount).toBe(demo.transactions.length);

    const conflicts = detectBackupConflicts(validation.backup!, {
      transactions: demo.transactions.slice(0, 5),
      goals: demo.goals.slice(0, 1),
      budgets: [],
    });
    expect(conflicts.overlappingTransactionIds).toBe(5);
    expect(conflicts.overlappingGoalIds).toBe(1);

    // Tamper test
    const tampered = json.replace('Aarav (Demo)', 'Tampered Name');
    const tamperedResult = validateBackupJson(tampered);
    expect(tamperedResult.valid).toBe(true);
    expect(tamperedResult.warnings.length).toBeGreaterThan(0);

    // Reject non-backup JSON
    expect(validateBackupJson('{"foo":"bar"}').valid).toBe(false);
  });

  test('parses public RSS XML & builds Why It Matters explanation', () => {
    const sampleRss = `
      <rss><channel>
        <item>
          <title>RBI Monetary Policy Committee keeps repo rate unchanged</title>
          <link>https://www.rbi.org.in/example</link>
          <description><![CDATA[Official update on policy rates and CPI inflation outlook.]]></description>
          <pubDate>Sat, 26 Dec 2026 09:00:00 +0530</pubDate>
        </item>
      </channel></rss>
    `;
    const parsed = parseRssOrAtom(sampleRss, PUBLIC_NEWS_FEEDS[1]);
    expect(parsed.length).toBe(1);
    expect(parsed[0].category).toBe('RBI');
    const why = buildWhyItMatters(parsed[0]);
    expect(why.topic).toContain('Interest Rates');
    expect(why.reportedFactNote).toContain('RBI');
  });
});
