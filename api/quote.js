const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

let quoteCache = null;
let lastQuoteFetchTime = 0;
const CACHE_TTL_MS = 5000;

async function fetchYahooChart(symbol, range = '1d', interval = '1m', includePrePost = false) {
  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${symbol}?range=${range}&interval=${interval}${includePrePost ? '&includePrePost=true' : ''}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT }
  });
  if (!response.ok) {
    throw new Error(`Yahoo API error for ${symbol}: ${response.status} ${response.statusText}`);
  }
  const json = await response.json();
  const result = json?.chart?.result?.[0];
  if (!result) {
    throw new Error(`Invalid data received for ${symbol}`);
  }
  return result;
}

// 依 Yahoo 回傳的 currentTradingPeriod 判斷目前交易時段 (Yahoo 已不再提供 meta.marketState)
function getMarketSession(meta, nowSec = Math.floor(Date.now() / 1000)) {
  if (meta.marketState) return meta.marketState;
  const p = meta.currentTradingPeriod;
  if (!p) return 'CLOSED';
  const inRange = (r) => r && nowSec >= r.start && nowSec < r.end;
  if (inRange(p.regular)) return 'REGULAR';
  if (inRange(p.pre)) return 'PRE';
  if (inRange(p.post)) return 'POST';
  return 'CLOSED';
}

// 取得指定時間之後最後一筆有效收盤價 (盤前/盤後即時價)
function lastCloseSince(chartResult, sinceSec) {
  const times = chartResult.timestamp || [];
  const closes = chartResult.indicators?.quote?.[0]?.close || [];
  for (let i = times.length - 1; i >= 0; i--) {
    if (times[i] < sinceSec) break;
    if (closes[i] != null) return closes[i];
  }
  return null;
}

function parseQuoteData(chartResult, fallbackName) {
  const meta = chartResult.meta;
  const quote = chartResult.indicators?.quote?.[0] || {};
  const session = getMarketSession(meta);
  const period = meta.currentTradingPeriod || {};

  const regularPrice = meta.regularMarketPrice ?? meta.chartPreviousClose ?? 0;
  let currentPrice = regularPrice;
  // 盤前以「上一個正常盤收盤價」為基準，其餘時段沿用前一日收盤價
  let prevClose = meta.chartPreviousClose ?? meta.previousClose ?? regularPrice;
  if (session === 'PRE' && period.pre) {
    currentPrice = lastCloseSince(chartResult, period.pre.start) ?? regularPrice;
    prevClose = regularPrice || prevClose;
  } else if (session === 'POST' && period.post) {
    currentPrice = lastCloseSince(chartResult, period.post.start) ?? regularPrice;
  }
  currentPrice = +currentPrice.toFixed(4);
  const change = +(currentPrice - prevClose).toFixed(4);
  const changePercent = prevClose ? +((change / prevClose) * 100).toFixed(2) : 0;
  
  const highs = (quote.high || []).filter(h => h != null);
  const lows = (quote.low || []).filter(l => l != null);
  const dayHigh = meta.regularMarketDayHigh ?? (highs.length ? Math.max(...highs) : currentPrice);
  const dayLow = meta.regularMarketDayLow ?? (lows.length ? Math.min(...lows) : currentPrice);

  return {
    symbol: meta.symbol,
    name: fallbackName,
    price: currentPrice,
    change,
    changePercent,
    dayHigh: +dayHigh.toFixed(2),
    dayLow: +dayLow.toFixed(2),
    previousClose: +prevClose.toFixed(2),
    currency: meta.currency || 'USD',
    marketState: session,
    regularMarketPrice: regularPrice,
    regularMarketTime: meta.regularMarketTime
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const now = Date.now();
  if (quoteCache && (now - lastQuoteFetchTime < CACHE_TTL_MS)) {
    return res.status(200).json(quoteCache);
  }

  try {
    const [tslaChart, spcxChart] = await Promise.all([
      fetchYahooChart('TSLA', '1d', '1m', true),
      fetchYahooChart('SPCX', '1d', '1m', true)
    ]);

    const tsla = parseQuoteData(tslaChart, 'Tesla, Inc.');
    const spcx = parseQuoteData(spcxChart, 'SpaceX');

    const ratioCurrent = spcx.price > 0 ? +(tsla.price / spcx.price).toFixed(4) : 0;
    const ratioPrev = spcx.previousClose > 0 ? +(tsla.previousClose / spcx.previousClose).toFixed(4) : ratioCurrent;
    const ratioChange = +(ratioCurrent - ratioPrev).toFixed(4);
    const ratioChangePercent = ratioPrev ? +((ratioChange / ratioPrev) * 100).toFixed(2) : 0;
    const ratioInverse = ratioCurrent > 0 ? +(1 / ratioCurrent).toFixed(4) : 0;

    const marketState = tsla.marketState || 'CLOSED';
    const isOpen = marketState === 'REGULAR';
    // 盤前、盤中、盤後皆可交易，需自動更新
    const isTrading = ['PRE', 'REGULAR', 'POST'].includes(marketState);
    
    let stateLabel = '已收盤';
    if (marketState === 'REGULAR') stateLabel = '美股開盤中';
    else if (marketState === 'PRE') stateLabel = '盤前交易';
    else if (marketState === 'POST') stateLabel = '盤後交易';

    const responseData = {
      tsla,
      spcx,
      ratio: {
        current: ratioCurrent,
        inverse: ratioInverse,
        change: ratioChange,
        changePercent: ratioChangePercent,
        previousRatio: ratioPrev
      },
      market: {
        state: marketState,
        stateLabel,
        isOpen,
        isTrading
      },
      timestamp: now,
      isStale: false
    };

    quoteCache = responseData;
    lastQuoteFetchTime = now;
    return res.status(200).json(responseData);
  } catch (error) {
    console.error('Error fetching quotes:', error.message);
    if (quoteCache) {
      return res.status(200).json({ ...quoteCache, isStale: true });
    }
    return res.status(500).json({ error: '無法獲取股票報價', details: error.message });
  }
}
