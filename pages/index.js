import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return '방금 전';
  if (m < 60) return m + '분 전';
  const h = Math.floor(m / 60);
  if (h < 24) return h + '시간 전';
  return Math.floor(h / 24) + '일 전';
}

function getSentiment(title) {
  const bull = ['surge','rally','bullish','gain','soar','rise','pump','ath','adoption','breakthrough','record','high','green','jump'];
  const bear = ['crash','drop','fall','bear','decline','plunge','hack','ban','lawsuit','risk','low','red','warning','attack','scam'];
  const t = title.toLowerCase();
  if (bull.some(w => t.includes(w))) return { label: 'BULL', cls: 'bull' };
  if (bear.some(w => t.includes(w))) return { label: 'BEAR', cls: 'bear' };
  return { label: 'NEU', cls: 'neu' };
}

function getCategory(title) {
  const t = title.toLowerCase();
  if (t.includes('bitcoin') || t.includes(' btc')) return 'BTC';
  if (t.includes('ethereum') || t.includes(' eth')) return 'ETH';
  if (t.includes('defi') || t.includes('decentralized finance')) return 'DeFi';
  if (t.includes('nft') || t.includes('non-fungible')) return 'NFT';
  if (t.includes('regulat') || t.includes(' sec ') || t.includes('congress') || t.includes('government')) return 'Regulation';
  return 'Market';
}

const FILTERS = ['ALL', 'BTC', 'ETH', 'DeFi', 'NFT', 'Regulation'];
const COIN_IDS = [
  ['BTC', 'bitcoin'], ['ETH', 'ethereum'], ['SOL', 'solana'],
  ['XRP', 'ripple'], ['BNB', 'binancecoin'],
];

export default function Home() {
  const [news, setNews] = useState([]);
  const [prices, setPrices] = useState({});
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/news');
      const data = await res.json();
      if (!data.news?.length) throw new Error('뉴스 없음');
      setNews(data.news);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPrices = useCallback(async () => {
    try {
      const res = await fetch('/api/prices');
      const data = await res.json();
      setPrices(data);
    } catch {}
  }, []);

  useEffect(() => {
    loadNews();
    loadPrices();
    const id = setInterval(() => { loadNews(); loadPrices(); }, 300000);
    return () => clearInterval(id);
  }, [loadNews, loadPrices]);

  const filtered = filter === 'ALL' ? news : news.filter(n => getCategory(n.title) === filter);

  return (
    <>
      <Head>
        <title>CryptoFeed — Live News Terminal</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="app">
        {/* Header */}
        <header className="header">
          <div className="logo">
            <div className="logo-icon">₿</div>
            <div>
              <div className="logo-text">CryptoFeed</div>
              <div className="logo-sub">LIVE NEWS TERMINAL</div>
            </div>
          </div>
          <div className="header-right">
            <div className="status"><span className="dot" />LIVE</div>
            <button className="refresh-btn" onClick={() => { loadNews(); loadPrices(); }}>새로고침</button>
          </div>
        </header>

        {/* Ticker */}
        <div className="ticker-bar">
          {COIN_IDS.map(([sym, id]) => {
            const info = prices[id];
            if (!info) return <div key={sym} className="ticker-item"><span className="ticker-name">{sym}</span><span className="ticker-val">--</span></div>;
            const chg = (info.usd_24h_change || 0).toFixed(2);
            const up = chg >= 0;
            return (
              <div key={sym} className="ticker-item">
                <span className="ticker-name">{sym}</span>
                <span className="ticker-val">${info.usd.toLocaleString()}</span>
                <span className={`ticker-chg ${up ? 'up' : 'down'}`}>{up ? '▲' : '▼'} {Math.abs(chg)}%</span>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="filters">
          {FILTERS.map(f => (
            <button key={f} className={`tag${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>

        {/* Grid */}
        <div className="grid">
          {loading && (
            <div className="state-wrap">
              <div className="spinner" />
              <div>뉴스 불러오는 중...</div>
            </div>
          )}
          {!loading && error && (
            <div className="state-wrap error">⚠ {error}<br /><small>잠시 후 새로고침 해주세요.</small></div>
          )}
          {!loading && !error && filtered.length === 0 && (
            <div className="state-wrap">해당 카테고리 뉴스가 없습니다.</div>
          )}
          {!loading && filtered.slice(0, 18).map((n, i) => {
            const s = getSentiment(n.title);
            const cat = getCategory(n.title);
            return (
              <a key={i} className="card" href={n.link} target="_blank" rel="noopener noreferrer">
                <div className="card-meta">
                  <span className="source">{n.source}</span>
                  <span className={`badge ${s.cls}`}>{s.label}</span>
                  <span className="time">{timeAgo(n.date)}</span>
                </div>
                <div className="card-title">{n.title}</div>
                <div className="card-footer">
                  <span className="category"># {cat}</span>
                </div>
              </a>
            );
          })}
        </div>

        <div className="footer">CryptoFeed &mdash; CoinDesk · CoinTelegraph · CryptoNews · 5분마다 자동 갱신</div>
      </div>

      <style jsx global>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0d0f14; color: #e2e8f0; font-family: 'JetBrains Mono', 'Courier New', monospace; min-height: 100vh; }
        .app { max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem; }
        .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem; border-bottom: 1px solid #1e2533; padding-bottom: 1rem; }
        .logo { display: flex; align-items: center; gap: 10px; }
        .logo-icon { width: 36px; height: 36px; background: linear-gradient(135deg, #f7931a, #ff6b35); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; color: white; }
        .logo-text { font-size: 20px; font-weight: 700; letter-spacing: -0.5px; color: #f1f5f9; }
        .logo-sub { font-size: 11px; color: #64748b; letter-spacing: 2px; }
        .header-right { display: flex; align-items: center; gap: 12px; }
        .status { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #64748b; }
        .dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #22c55e; animation: pulse 2s infinite; margin-right: 2px; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        .refresh-btn { background: none; border: 1px solid #1e2533; color: #94a3b8; padding: 6px 14px; border-radius: 6px; font-size: 12px; cursor: pointer; transition: all 0.2s; font-family: inherit; }
        .refresh-btn:hover { border-color: #f7931a; color: #f7931a; }
        .ticker-bar { background: #131720; border: 1px solid #1e2533; border-radius: 8px; padding: 10px 1rem; margin-bottom: 1.25rem; display: flex; gap: 1.5rem; overflow-x: auto; scrollbar-width: none; }
        .ticker-bar::-webkit-scrollbar { display: none; }
        .ticker-item { display: flex; align-items: center; gap: 6px; white-space: nowrap; font-size: 13px; }
        .ticker-name { color: #94a3b8; font-weight: 600; }
        .ticker-val { color: #f1f5f9; }
        .ticker-chg.up { color: #22c55e; }
        .ticker-chg.down { color: #ef4444; }
        .filters { display: flex; gap: 8px; margin-bottom: 1.25rem; flex-wrap: wrap; }
        .tag { padding: 5px 16px; border-radius: 20px; font-size: 12px; cursor: pointer; border: 1px solid #1e2533; background: #131720; color: #94a3b8; transition: all 0.2s; letter-spacing: 0.5px; font-family: inherit; }
        .tag.active { background: #f7931a; border-color: #f7931a; color: #0d0f14; font-weight: 600; }
        .tag:hover:not(.active) { border-color: #334155; color: #e2e8f0; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; }
        .card { background: #131720; border: 1px solid #1e2533; border-radius: 12px; padding: 1rem 1.125rem; cursor: pointer; transition: all 0.2s; position: relative; overflow: hidden; text-decoration: none; display: block; }
        .card::before { content:''; position:absolute; top:0; left:0; right:0; height:2px; background: linear-gradient(90deg, #f7931a, #ff6b35); opacity:0; transition:opacity 0.2s; }
        .card:hover { border-color: #334155; background: #161c27; }
        .card:hover::before { opacity:1; }
        .card-meta { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
        .source { font-size: 11px; color: #f7931a; font-weight: 600; letter-spacing: 1px; }
        .time { font-size: 11px; color: #475569; margin-left: auto; }
        .badge { font-size: 10px; padding: 2px 8px; border-radius: 4px; font-weight: 600; }
        .badge.bull { background: #14291a; color: #22c55e; }
        .badge.bear { background: #2a1414; color: #ef4444; }
        .badge.neu { background: #1a1f2e; color: #94a3b8; }
        .card-title { font-size: 14px; line-height: 1.55; color: #e2e8f0; font-weight: 500; margin-bottom: 10px; font-family: -apple-system, 'Segoe UI', sans-serif; }
        .card-footer { display: flex; }
        .category { font-size: 11px; color: #475569; }
        .state-wrap { text-align: center; padding: 4rem; color: #475569; grid-column: 1/-1; line-height: 2; }
        .state-wrap.error { color: #ef4444; }
        .spinner { width: 32px; height: 32px; border: 2px solid #1e2533; border-top-color: #f7931a; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 1rem; }
        @keyframes spin { to{transform:rotate(360deg)} }
        .footer { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #1e2533; text-align: center; font-size: 11px; color: #334155; }
      `}</style>
    </>
  );
}
