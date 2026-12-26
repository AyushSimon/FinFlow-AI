import { NewsArticle } from '../types';

export interface WhyItMattersExplanation {
  topic: string;
  reportedFactNote: string;
  interpretation: string;
  personalFinanceTakeaway: string;
}

/**
 * Local educational template generator for "Why It Matters".
 * Strictly separates reported headline facts from general financial education.
 * Never claims news caused changes in a user's personal spending without evidence.
 */
export function buildWhyItMatters(article: NewsArticle): WhyItMattersExplanation {
  const hay = `${article.title} ${article.summary} ${article.category}`.toLowerCase();

  if (hay.includes('rbi') || hay.includes('repo rate') || hay.includes('monetary policy') || hay.includes('interest rate')) {
    return {
      topic: 'Interest Rates & Borrowing Concepts',
      reportedFactNote: `Reported by ${article.source} on ${article.publishedAt.slice(0, 10)}. Read the original source for exact figures.`,
      interpretation:
        'Changes in policy rates generally influence how banks price floating-rate loans (home, education, auto) and fixed deposit interest over time.',
      personalFinanceTakeaway:
        'Educational check: if you hold a floating-rate loan, note whether EMIs or tenure change. If saving, compare FD and liquid savings rates before locking funds.',
    };
  }

  if (hay.includes('upi') || hay.includes('npci') || hay.includes('digital payment') || hay.includes('rupay') || hay.includes('fastag')) {
    return {
      topic: 'Digital Payments & UPI Education',
      reportedFactNote: `Reported by ${article.source} on ${article.publishedAt.slice(0, 10)}.`,
      interpretation:
        'Updates to UPI rules, transaction limits, or security controls can affect how you authorize recurring autopay mandates, merchant payments, or daily transfers.',
      personalFinanceTakeaway:
        'Educational check: review active UPI autopay mandates regularly and verify recipient names before entering your PIN. Never share your UPI PIN or OTP with anyone.',
    };
  }

  if (hay.includes('inflation') || hay.includes('cpi') || hay.includes('wpi') || hay.includes('food price') || hay.includes('grocery') || hay.includes('fuel')) {
    return {
      topic: 'Inflation & Household Budgeting',
      reportedFactNote: `Reported by ${article.source} on ${article.publishedAt.slice(0, 10)}.`,
      interpretation:
        'Inflation tracks the average rate at which everyday goods and services change in price. Higher food or fuel inflation reduces purchasing power even when income stays flat.',
      personalFinanceTakeaway:
        'Educational check: compare your own Food, Groceries, and Transport averages over the last 3 months in Reports before adjusting your monthly category budgets.',
    };
  }

  if (hay.includes('tax') || hay.includes('budget') || hay.includes('gst') || hay.includes('ministry of finance') || hay.includes('itr') || hay.includes('pf') || hay.includes('epfo')) {
    return {
      topic: 'Public Policy & Personal Cash Flow',
      reportedFactNote: `Reported by ${article.source} on ${article.publishedAt.slice(0, 10)}.`,
      interpretation:
        'Tax rules, indirect duties (GST), or savings scheme updates can change take-home pay, prices of specific goods, or documentation deadlines.',
      personalFinanceTakeaway:
        'Educational check: verify official circulars or consult a qualified tax professional before acting on policy headlines.',
    };
  }

  if (hay.includes('bank') || hay.includes('deposit') || hay.includes('credit card') || hay.includes('loan') || hay.includes('nbfc')) {
    return {
      topic: 'Banking & Credit Awareness',
      reportedFactNote: `Reported by ${article.source} on ${article.publishedAt.slice(0, 10)}.`,
      interpretation:
        'Banking regulations and product updates often cover fee disclosures, deposit safety, minimum balance norms, or card billing terms.',
      personalFinanceTakeaway:
        'Educational check: keep credit card repayments separate from purchase records in FinFlow to avoid double-counting expenses.',
    };
  }

  return {
    topic: `${article.category} & Financial Context`,
    reportedFactNote: `Reported by ${article.source} on ${article.publishedAt.slice(0, 10)}.`,
    interpretation:
      'Macro, technology, and policy developments provide broader economic context, though any single headline rarely requires an immediate change to a personal budget.',
    personalFinanceTakeaway:
      'Educational check: rely on your own recorded cash flow, emergency buffer, and savings goals when making day-to-day money decisions.',
  };
}
