import { create } from 'zustand';
import {
  Budget,
  Category,
  GoalContribution,
  ImportBatch,
  NewsArticle,
  Profile,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  UserPreferences,
} from '../domain/types';
import {
  addGoalContribution,
  deleteBudget,
  deleteGoal,
  deleteProfile,
  deleteRecurringExpense,
  deleteTransaction,
  getAppMeta,
  getPreferences,
  getProfile,
  listAllTransactions,
  listBudgets,
  listCachedNews,
  listCategories,
  listGoalContributions,
  listGoals,
  listImportBatches,
  listNewsBookmarks,
  listProfiles,
  listRecurringExpenses,
  saveCachedNews,
  seedOrResetDemoWorkspace,
  setAppMeta,
  toggleNewsBookmark,
  undoImportBatch,
  updatePreferences,
  updateProfile,
  upsertBudget,
  upsertGoal,
  upsertRecurringExpense,
  upsertTransaction,
  createLocalProfile,
} from '../database/repositories/db';
import { getLocalDateString, getMonthKey } from '../domain/calculations/dates';
import { fetchPublicNews } from '../services/news/rssService';
import { detectRecurringExpenses } from '../domain/recurring/detector';
import { generateId } from '../domain/calculations/id';

interface AppState {
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;

  profiles: Profile[];
  activeProfile: Profile | null;
  preferences: UserPreferences | null;

  selectedMonth: string;
  todayStr: string;

  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  contributions: GoalContribution[];
  recurringExpenses: RecurringExpense[];
  importBatches: ImportBatch[];

  newsArticles: NewsArticle[];
  newsBookmarks: NewsArticle[];
  newsLastUpdated: string | null;
  isNewsRefreshing: boolean;
  newsError: string | null;

  quickAddOpen: boolean;
  editingTransaction: Transaction | null;
  setQuickAddOpen: (open: boolean, editing?: Transaction | null) => void;

  setSelectedMonth: (monthKey: string) => void;

  hydrate: () => Promise<void>;
  loadWorkspace: (profileId: string) => Promise<void>;
  createWorkspace: (params: {
    name: string;
    currency: string;
    timezone: string;
    monthlyIncomeMinor: number;
    monthlySavingsTargetMinor: number;
    themeMode: 'dark' | 'light' | 'system';
  }) => Promise<Profile>;
  switchToDemo: () => Promise<void>;
  resetDemo: () => Promise<void>;
  switchProfile: (profileId: string) => Promise<void>;
  updateActiveProfile: (patch: Partial<Profile>) => Promise<void>;
  updateActivePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  deleteActiveWorkspace: () => Promise<void>;

  saveTransaction: (tx: Transaction) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;

  saveBudget: (budget: Budget) => Promise<void>;
  removeBudget: (id: string) => Promise<void>;

  saveGoal: (goal: SavingsGoal) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
  contributeToGoal: (goalId: string, amountMinor: number, date: string, note: string) => Promise<{ goalCompletedNow: boolean }>;

  refreshRecurringSuggestions: () => Promise<number>;
  saveRecurring: (rec: RecurringExpense) => Promise<void>;
  removeRecurring: (id: string) => Promise<void>;

  reloadAfterImport: () => Promise<void>;
  revertImportBatch: (batchId: string) => Promise<number>;

  refreshNews: () => Promise<{ count: number; failedCount: number }>;
  toggleBookmark: (article: NewsArticle) => Promise<boolean>;
}

export const useAppStore = create<AppState>((set, get) => ({
  isHydrated: false,
  isLoading: false,
  error: null,

  profiles: [],
  activeProfile: null,
  preferences: null,

  selectedMonth: getMonthKey(getLocalDateString(new Date(), 'Asia/Kolkata')),
  todayStr: getLocalDateString(new Date(), 'Asia/Kolkata'),

  categories: [],
  transactions: [],
  budgets: [],
  goals: [],
  contributions: [],
  recurringExpenses: [],
  importBatches: [],

  newsArticles: [],
  newsBookmarks: [],
  newsLastUpdated: null,
  isNewsRefreshing: false,
  newsError: null,

  quickAddOpen: false,
  editingTransaction: null,
  setQuickAddOpen: (open, editing = null) => set({ quickAddOpen: open, editingTransaction: editing }),

  setSelectedMonth: (monthKey) => set({ selectedMonth: monthKey }),

  hydrate: async () => {
    try {
      set({ isLoading: true, error: null });
      const profiles = await listProfiles();
      const activeId = await getAppMeta('active_profile_id');
      const newsLastUpdated = await getAppMeta('news_last_updated');
      const [cachedNews, bookmarks] = await Promise.all([listCachedNews(150), listNewsBookmarks()]);

      set({
        profiles,
        newsArticles: cachedNews,
        newsBookmarks: bookmarks,
        newsLastUpdated,
      });

      const targetProfile = profiles.find((p) => p.id === activeId) ?? profiles[0] ?? null;
      if (targetProfile) {
        await get().loadWorkspace(targetProfile.id);
      }
      set({ isHydrated: true, isLoading: false });
    } catch (err) {
      set({
        isHydrated: true,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to initialize local database',
      });
    }
  },

  loadWorkspace: async (profileId) => {
    const profile = await getProfile(profileId);
    if (!profile) return;
    await setAppMeta('active_profile_id', profileId);
    const todayStr = getLocalDateString(new Date(), profile.timezone || 'Asia/Kolkata');

    const [preferences, categories, transactions, budgets, goals, contributions, recurringExpenses, importBatches, profiles] =
      await Promise.all([
        getPreferences(profileId),
        listCategories(profileId),
        listAllTransactions(profileId),
        listBudgets(profileId),
        listGoals(profileId),
        listGoalContributions(profileId),
        listRecurringExpenses(profileId),
        listImportBatches(profileId),
        listProfiles(),
      ]);

    set({
      profiles,
      activeProfile: profile,
      preferences,
      todayStr,
      selectedMonth: getMonthKey(todayStr),
      categories,
      transactions,
      budgets,
      goals,
      contributions,
      recurringExpenses,
      importBatches,
    });
  },

  createWorkspace: async (params) => {
    const { profile } = await createLocalProfile(params);
    await get().loadWorkspace(profile.id);
    return profile;
  },

  switchToDemo: async () => {
    const existing = await getProfile('profile_demo');
    if (existing) {
      await get().loadWorkspace(existing.id);
    } else {
      const demoProfile = await seedOrResetDemoWorkspace('Asia/Kolkata');
      await get().loadWorkspace(demoProfile.id);
    }
  },

  resetDemo: async () => {
    const demoProfile = await seedOrResetDemoWorkspace('Asia/Kolkata');
    await get().loadWorkspace(demoProfile.id);
  },

  switchProfile: async (profileId) => {
    await get().loadWorkspace(profileId);
  },

  updateActiveProfile: async (patch) => {
    const active = get().activeProfile;
    if (!active) return;
    await updateProfile(active.id, patch);
    const updated = await getProfile(active.id);
    const profiles = await listProfiles();
    if (updated) {
      const todayStr = getLocalDateString(new Date(), updated.timezone || 'Asia/Kolkata');
      set({ activeProfile: updated, profiles, todayStr });
    }
  },

  updateActivePreferences: async (patch) => {
    const active = get().activeProfile;
    if (!active) return;
    await updatePreferences(active.id, patch);
    const preferences = await getPreferences(active.id);
    if (preferences) set({ preferences });
  },

  deleteActiveWorkspace: async () => {
    const active = get().activeProfile;
    if (!active) return;
    await deleteProfile(active.id);
    const remaining = await listProfiles();
    if (remaining.length > 0) {
      await get().loadWorkspace(remaining[0].id);
    } else {
      set({
        profiles: [],
        activeProfile: null,
        preferences: null,
        categories: [],
        transactions: [],
        budgets: [],
        goals: [],
        contributions: [],
        recurringExpenses: [],
        importBatches: [],
      });
    }
  },

  saveTransaction: async (tx) => {
    await upsertTransaction(tx);
    const transactions = await listAllTransactions(tx.profileId);
    set({ transactions });
  },

  removeTransaction: async (id) => {
    const active = get().activeProfile;
    if (!active) return;
    await deleteTransaction(id);
    const transactions = await listAllTransactions(active.id);
    set({ transactions });
  },

  saveBudget: async (budget) => {
    await upsertBudget(budget);
    const budgets = await listBudgets(budget.profileId);
    set({ budgets });
  },

  removeBudget: async (id) => {
    const active = get().activeProfile;
    if (!active) return;
    await deleteBudget(id);
    const budgets = await listBudgets(active.id);
    set({ budgets });
  },

  saveGoal: async (goal) => {
    await upsertGoal(goal);
    const goals = await listGoals(goal.profileId);
    set({ goals });
  },

  removeGoal: async (id) => {
    const active = get().activeProfile;
    if (!active) return;
    await deleteGoal(id);
    const [goals, contributions] = await Promise.all([
      listGoals(active.id),
      listGoalContributions(active.id),
    ]);
    set({ goals, contributions });
  },

  contributeToGoal: async (goalId, amountMinor, date, note) => {
    const active = get().activeProfile;
    if (!active) return { goalCompletedNow: false };
    const result = await addGoalContribution({
      id: generateId('gc'),
      profileId: active.id,
      goalId,
      amountMinor,
      date,
      note,
      createdAt: new Date().toISOString(),
    });
    const [goals, contributions] = await Promise.all([
      listGoals(active.id),
      listGoalContributions(active.id),
    ]);
    set({ goals, contributions });
    return { goalCompletedNow: result.goalCompletedNow };
  },

  refreshRecurringSuggestions: async () => {
    const active = get().activeProfile;
    if (!active) return 0;
    const { transactions, categories, recurringExpenses } = get();
    const candidates = detectRecurringExpenses(transactions, categories, recurringExpenses);
    const now = new Date().toISOString();

    let added = 0;
    for (const c of candidates) {
      const existsSuggested = recurringExpenses.some(
        (r) => r.name.toLowerCase() === c.name.toLowerCase() && r.status === 'suggested'
      );
      if (existsSuggested) continue;
      await upsertRecurringExpense({
        id: c.id,
        profileId: active.id,
        name: c.name,
        categoryId: c.categoryId,
        estimatedAmountMinor: c.estimatedAmountMinor,
        currency: active.currency,
        frequency: c.frequency,
        nextDueDate: c.nextDueDate,
        status: 'suggested',
        confidenceScore: c.confidenceScore,
        confidenceReason: c.confidenceReason,
        supportingTransactionIds: c.supportingTransactionIds,
        reminderEnabled: false,
        notes: '',
        createdAt: now,
        updatedAt: now,
      });
      added += 1;
    }
    const updated = await listRecurringExpenses(active.id);
    set({ recurringExpenses: updated });
    return added;
  },

  saveRecurring: async (rec) => {
    await upsertRecurringExpense(rec);
    const recurringExpenses = await listRecurringExpenses(rec.profileId);
    set({ recurringExpenses });
  },

  removeRecurring: async (id) => {
    const active = get().activeProfile;
    if (!active) return;
    await deleteRecurringExpense(id);
    const recurringExpenses = await listRecurringExpenses(active.id);
    set({ recurringExpenses });
  },

  reloadAfterImport: async () => {
    const active = get().activeProfile;
    if (!active) return;
    const [transactions, importBatches] = await Promise.all([
      listAllTransactions(active.id),
      listImportBatches(active.id),
    ]);
    set({ transactions, importBatches });
  },

  revertImportBatch: async (batchId) => {
    const active = get().activeProfile;
    if (!active) return 0;
    const count = await undoImportBatch(batchId);
    const [transactions, importBatches] = await Promise.all([
      listAllTransactions(active.id),
      listImportBatches(active.id),
    ]);
    set({ transactions, importBatches });
    return count;
  },

  refreshNews: async () => {
    set({ isNewsRefreshing: true, newsError: null });
    try {
      const result = await fetchPublicNews();
      if (result.articles.length > 0) {
        await saveCachedNews(result.articles, 200);
        await setAppMeta('news_last_updated', result.fetchedAt);
        const cached = await listCachedNews(150);
        set({
          newsArticles: cached,
          newsLastUpdated: result.fetchedAt,
          isNewsRefreshing: false,
          newsError:
            result.failedFeeds.length > 0
              ? `Updated from ${result.succeededFeeds.length} feed(s). ${result.failedFeeds.length} feed(s) unreachable right now.`
              : null,
        });
        return { count: result.articles.length, failedCount: result.failedFeeds.length };
      }
      set({
        isNewsRefreshing: false,
        newsError: 'Could not reach public news feeds. Showing cached headlines (if any).',
      });
      return { count: 0, failedCount: result.failedFeeds.length };
    } catch {
      set({
        isNewsRefreshing: false,
        newsError: 'Offline or unable to reach RSS feeds. Showing saved headlines.',
      });
      return { count: 0, failedCount: 1 };
    }
  },

  toggleBookmark: async (article) => {
    const bookmarked = await toggleNewsBookmark(article);
    const [newsBookmarks, newsArticles] = await Promise.all([
      listNewsBookmarks(),
      listCachedNews(150),
    ]);
    set({ newsBookmarks, newsArticles });
    return bookmarked;
  },
}));
