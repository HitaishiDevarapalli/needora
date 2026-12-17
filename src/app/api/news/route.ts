import { NextResponse } from 'next/server';

export interface NewsArticleItem {
  id: string;
  title: string;
  source: string;
  url: string;
  image: string;
  publishedAt: string;
  category: 'Business' | 'Technology' | 'Local & Cities' | 'Entertainment';
}

const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=700&q=80',
];

const FALLBACK_NEWS: NewsArticleItem[] = [
  {
    id: 'news-1',
    title: 'India retail & neighbourhood commerce sees steady growth across Tier-2 cities',
    source: 'The Economic Times',
    url: 'https://economictimes.indiatimes.com',
    image: FALLBACK_IMAGES[0],
    publishedAt: new Date().toISOString(),
    category: 'Business',
  },
  {
    id: 'news-2',
    title: 'AI local discovery tools help neighbourhood stores reach customers faster',
    source: 'India Today',
    url: 'https://www.indiatoday.in',
    image: FALLBACK_IMAGES[1],
    publishedAt: new Date().toISOString(),
    category: 'Technology',
  },
  {
    id: 'news-3',
    title: 'Vijayawada & Amaravati urban corridor expands smart retail and transit hubs',
    source: 'The Hindu',
    url: 'https://www.thehindu.com',
    image: FALLBACK_IMAGES[2],
    publishedAt: new Date().toISOString(),
    category: 'Local & Cities',
  },
  {
    id: 'news-4',
    title: 'Digital payments & instant doorstep services hit new milestone this quarter',
    source: 'News 18',
    url: 'https://www.news18.com',
    image: FALLBACK_IMAGES[3],
    publishedAt: new Date().toISOString(),
    category: 'Business',
  },
  {
    id: 'news-5',
    title: 'Festive cinema releases draw strong weekend crowds across Andhra theatres',
    source: 'Deccan Chronicle',
    url: 'https://www.deccanchronicle.com',
    image: FALLBACK_IMAGES[4],
    publishedAt: new Date().toISOString(),
    category: 'Entertainment',
  },
  {
    id: 'news-6',
    title: 'Small merchants adopt short-form video reels to showcase daily fresh stock',
    source: 'Mint',
    url: 'https://www.livemint.com',
    image: FALLBACK_IMAGES[5],
    publishedAt: new Date().toISOString(),
    category: 'Technology',
  },
];

function decodeHtml(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function inferCategory(title: string): NewsArticleItem['category'] {
  if (/market|stock|gdp|bank|business|rupee|trade|retail/i.test(title)) return 'Business';
  if (/ai|tech|apple|google|meta|phone|app|startup/i.test(title)) return 'Technology';
  if (/film|movie|actor|actress|cinema|music|show/i.test(title)) return 'Entertainment';
  return 'Local & Cities';
}

export async function GET() {
  try {
    const res = await fetch(
      'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en',
      { next: { revalidate: 900 } }
    );
    if (!res.ok) throw new Error('RSS fetch failed');
    const xml = await res.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 10);
    if (items.length === 0) throw new Error('No RSS items');

    const parsed: NewsArticleItem[] = items.map((match, idx) => {
      const block = match[1];
      const rawTitle = decodeHtml(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
      const parts = rawTitle.split(' - ');
      const sourceFromTitle = parts.length > 1 ? parts.pop()!.trim() : '';
      const cleanTitle = parts.join(' - ').trim() || rawTitle;
      const source =
        decodeHtml(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || '') ||
        sourceFromTitle ||
        'India News';
      const url = decodeHtml(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '#');
      const pubDate = decodeHtml(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '');

      return {
        id: `live-news-${idx + 1}`,
        title: cleanTitle,
        source,
        url,
        image: FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length],
        publishedAt: pubDate || new Date().toISOString(),
        category: inferCategory(cleanTitle),
      };
    });

    return NextResponse.json({ articles: parsed, live: true });
  } catch {
    return NextResponse.json({ articles: FALLBACK_NEWS, live: false });
  }
}
