import { NewsArticle, NewsCategory } from '../../domain/types';
import { simpleHash } from '../../domain/calculations/id';

export interface RssFeedConfig {
  id: string;
  source: string;
  sourceUrl: string;
  feedUrl: string;
  defaultCategory: NewsCategory;
  note: string;
}

/**
 * Public RSS feeds starting with Press Information Bureau (Government of India)
 * and official RBI press releases feed. No paid news API required.
 */
export const PUBLIC_NEWS_FEEDS: RssFeedConfig[] = [
  {
    id: 'pib_en',
    source: 'Press Information Bureau (PIB)',
    sourceUrl: 'https://pib.gov.in',
    feedUrl: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
    defaultCategory: 'Government',
    note: 'Official Government of India press releases',
  },
  {
    id: 'rbi_press',
    source: 'Reserve Bank of India (RBI)',
    sourceUrl: 'https://www.rbi.org.in',
    feedUrl: 'https://www.rbi.org.in/pressreleases_rss.xml',
    defaultCategory: 'RBI',
    note: 'Official RBI press releases RSS',
  },
  {
    id: 'rbi_notif',
    source: 'RBI Notifications',
    sourceUrl: 'https://www.rbi.org.in',
    feedUrl: 'https://www.rbi.org.in/notifications_rss.xml',
    defaultCategory: 'Banking',
    note: 'Official RBI circulars & notifications',
  },
  {
    id: 'et_economy',
    source: 'Economic Times — Economy',
    sourceUrl: 'https://economictimes.indiatimes.com',
    feedUrl: 'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms',
    defaultCategory: 'Economy',
    note: 'Public RSS headline feed (links to original publisher)',
  },
  {
    id: 'et_wealth',
    source: 'Economic Times — Wealth',
    sourceUrl: 'https://economictimes.indiatimes.com',
    feedUrl: 'https://economictimes.indiatimes.com/wealth/rssfeeds/837555174.cms',
    defaultCategory: 'Personal Finance',
    note: 'Public RSS headline feed (links to original publisher)',
  },
  {
    id: 'the_hindu_ind',
    source: 'The Hindu — Business',
    sourceUrl: 'https://www.thehindu.com',
    feedUrl: 'https://www.thehindu.com/business/feeder/default.rss',
    defaultCategory: 'India',
    note: 'Public RSS headline feed (links to original publisher)',
  },
];

export const ALL_NEWS_CATEGORIES: NewsCategory[] = [
  'India',
  'Economy',
  'Banking',
  'RBI',
  'UPI',
  'Government',
  'Personal Finance',
  'Technology',
  'World',
  'State News',
];

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(regex);
  return m?.[1] ? decodeXmlEntities(m[1]) : '';
}

function extractAtomLink(block: string): string {
  const hrefMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*>/i);
  if (hrefMatch?.[1]) return hrefMatch[1].trim();
  return extractTag(block, 'link');
}

function categorizeHeadline(title: string, summary: string, fallback: NewsCategory): NewsCategory {
  const text = `${title} ${summary}`.toLowerCase();
  if (text.includes('upi') || text.includes('npci') || text.includes('rupay') || text.includes('bhim')) return 'UPI';
  if (text.includes('rbi') || text.includes('reserve bank') || text.includes('repo rate') || text.includes('monetary policy')) return 'RBI';
  if (text.includes('bank') || text.includes('deposit') || text.includes('loan') || text.includes('nbfc') || text.includes('credit card')) return 'Banking';
  if (text.includes('income tax') || text.includes('itr') || text.includes('epfo') || text.includes('mutual fund') || text.includes('savings') || text.includes('sip') || text.includes('ppf')) return 'Personal Finance';
  if (text.includes('gdp') || text.includes('inflation') || text.includes('cpi') || text.includes('export') || text.includes('gst') || text.includes('fiscal')) return 'Economy';
  if (text.includes('ai ') || text.includes('fintech') || text.includes('cyber') || text.includes('semiconductor') || text.includes('digital india') || text.includes('startup') || text.includes('tech')) return 'Technology';
  if (text.includes('ministry') || text.includes('cabinet') || text.includes('parliament') || text.includes('scheme') || text.includes('pm ') || text.includes('union budget')) return 'Government';
  if (text.includes('state ') || text.includes('maharashtra') || text.includes('karnataka') || text.includes('tamil nadu') || text.includes('delhi') || text.includes('gujarat') || text.includes('uttar pradesh') || text.includes('kerala')) return 'State News';
  if (text.includes('us fed') || text.includes('global') || text.includes('world') || text.includes('imf') || text.includes('europe') || text.includes('china') || text.includes('japan') || text.includes('un ')) return 'World';
  return fallback;
}

function normalizePubDate(raw: string): string {
  if (!raw) return new Date().toISOString();
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  return new Date().toISOString();
}

export function parseRssOrAtom(xml: string, feed: RssFeedConfig): NewsArticle[] {
  const articles: NewsArticle[] = [];
  const fetchedAt = new Date().toISOString();

  // Support RSS <item> and Atom <entry>
  const itemMatches = xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) ?? [];

  for (const block of itemMatches.slice(0, 25)) {
    const title = extractTag(block, 'title');
    if (!title || title.length < 6) continue;
    const rawLink = extractAtomLink(block) || extractTag(block, 'guid');
    const link = rawLink.startsWith('http') ? rawLink : feed.sourceUrl;
    const summaryRaw = extractTag(block, 'description') || extractTag(block, 'summary') || '';
    const summary = summaryRaw.slice(0, 240);
    const pubRaw = extractTag(block, 'pubDate') || extractTag(block, 'published') || extractTag(block, 'updated') || extractTag(block, 'dc:date');
    const publishedAt = normalizePubDate(pubRaw);
    const category = categorizeHeadline(title, summary, feed.defaultCategory);

    articles.push({
      id: `news_${feed.id}_${simpleHash(`${title}|${link}`)}`,
      title,
      summary,
      source: feed.source,
      sourceUrl: feed.sourceUrl,
      link,
      category,
      publishedAt,
      fetchedAt,
    });
  }

  return articles;
}

export interface FetchNewsResult {
  articles: NewsArticle[];
  succeededFeeds: string[];
  failedFeeds: string[];
  fetchedAt: string;
}

/**
 * Fetches headlines directly from public RSS feeds with a strict per-feed timeout.
 * Never fabricates articles when offline or when a feed is unavailable.
 */
export async function fetchPublicNews(feeds: RssFeedConfig[] = PUBLIC_NEWS_FEEDS): Promise<FetchNewsResult> {
  const succeededFeeds: string[] = [];
  const failedFeeds: string[] = [];
  const collected: NewsArticle[] = [];

  await Promise.all(
    feeds.map(async (feed) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(feed.feedUrl, {
          signal: controller.signal,
          headers: { Accept: 'application/rss+xml, application/xml, text/xml, */*' },
        });
        if (!res.ok) {
          failedFeeds.push(feed.source);
          return;
        }
        const xml = await res.text();
        const parsed = parseRssOrAtom(xml, feed);
        if (parsed.length > 0) {
          collected.push(...parsed);
          succeededFeeds.push(feed.source);
        } else {
          failedFeeds.push(feed.source);
        }
      } catch {
        failedFeeds.push(feed.source);
      } finally {
        clearTimeout(timer);
      }
    })
  );

  // Deduplicate by normalized title
  const seen = new Set<string>();
  const deduped = collected
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter((a) => {
      const key = a.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  return {
    articles: deduped,
    succeededFeeds,
    failedFeeds,
    fetchedAt: new Date().toISOString(),
  };
}
