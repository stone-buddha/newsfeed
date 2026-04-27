const SOURCES = [
  { label: '코인데스크 코리아', url: 'https://www.coindeskkorea.com/feed/' },
  { label: '토큰포스트',        url: 'https://www.tokenpost.kr/rss/news' },
  { label: '블록미디어',        url: 'https://www.blockmedia.co.kr/feed' },
  { label: 'COINDESK',         url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  { label: 'COINTELEGRAPH',    url: 'https://cointelegraph.com/rss' },
];

function parseRSS(xml) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const get = (tag) => {
      const m = block.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\/${tag}>|<${tag}[^>]*>([^<]*)<\/${tag}>`));
      return m ? (m[1] || m[2] || '').trim() : '';
    };
    const linkMatch = block.match(/<link\s*\/?>(.*?)<\/link>|<link>([\s\S]*?)<\/link>/);
    const link = linkMatch ? (linkMatch[1] || linkMatch[2] || '').trim() : '';
    items.push({ title: get('title'), link, date: get('pubDate') });
  }
  return items;
}

async function fetchSource(src) {
  try {
    const res = await fetch(src.url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CryptoFeed/1.0)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRSS(xml).slice(0, 10).map(item => ({ ...item, source: src.label }));
  } catch (e) {
    console.error(src.label, e.message);
    return [];
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
  const results = await Promise.all(SOURCES.map(fetchSource));
  const news = results.flat().filter(n => n.title).sort((a, b) => new Date(b.date) - new Date(a.date));
  res.status(200).json({ news });
}