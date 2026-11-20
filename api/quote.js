const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

let quoteCache = null;
let lastQuoteFetchTime = 0;
const CACHE_TTL_MS = 5000;

async function fetchYahooChart(symbol, range = '1d', interval = '1m') {
  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${symbol}?range=${range}&interval=${interval}`;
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

function parseQuoteData(chartResult, fallbackName) {
  const meta = chartResult.meta;
  const quote = chartResult.indicators?.quote?.[0] || {};
  
  const currentPrice = meta.regularMarketPrice ?? meta.chartPreviousClose ?? 0;
  const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? currentPrice;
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
    marketState: meta.marketState || 'CLOSED',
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
      fetchYahooChart('TSLA', '1d', '1m'),
      fetchYahooChart('SPCX', '1d', '1m')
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
        isOpen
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
