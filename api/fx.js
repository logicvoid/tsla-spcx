const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

let fxCache = null;
let lastFxFetchTime = 0;
const CACHE_TTL_MS = 30000; // 30 秒快取，避免過度頻繁請求

async function fetchUsdTwd() {
  const url = 'https://query2.finance.yahoo.com/v8/finance/chart/TWD=X?range=1d&interval=5m';
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) {
    throw new Error(`Yahoo API error for TWD=X: ${response.status} ${response.statusText}`);
  }
  const json = await response.json();
  const result = json?.chart?.result?.[0];
  if (!result) {
    throw new Error('Invalid data received for TWD=X');
  }
  const meta = result.meta;
  const quote = result.indicators?.quote?.[0] || {};
  const rate = meta.regularMarketPrice ?? meta.chartPreviousClose ?? 0;
  const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? rate;
  const change = +(rate - prevClose).toFixed(4);
  const changePercent = prevClose ? +((change / prevClose) * 100).toFixed(2) : 0;
  const highs = (quote.high || []).filter(h => h != null);
  const lows = (quote.low || []).filter(l => l != null);
  const dayHigh = meta.regularMarketDayHigh ?? (highs.length ? Math.max(...highs) : rate);
  const dayLow = meta.regularMarketDayLow ?? (lows.length ? Math.min(...lows) : rate);

  return {
    pair: 'USD/TWD',
    rate: +rate.toFixed(4),
    previousClose: +prevClose.toFixed(4),
    change,
    changePercent,
    dayHigh: +dayHigh.toFixed(4),
    dayLow: +dayLow.toFixed(4),
    marketTime: meta.regularMarketTime ? meta.regularMarketTime * 1000 : Date.now(),
    timestamp: Date.now(),
    isStale: false
  };
}

export async function getUsdTwd() {
  const now = Date.now();
  if (fxCache && (now - lastFxFetchTime < CACHE_TTL_MS)) {
    return fxCache;
  }
  try {
    const data = await fetchUsdTwd();
    fxCache = data;
    lastFxFetchTime = now;
    return data;
  } catch (error) {
    if (fxCache) return { ...fxCache, isStale: true };
    throw error;
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const data = await getUsdTwd();
    return res.status(200).json(data);
  } catch (error) {
    console.error('Error fetching USD/TWD:', error.message);
    return res.status(500).json({ error: '無法獲取美金兌台幣匯率', details: error.message });
  }
}
