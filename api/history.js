const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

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

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const range = req.query?.range || '1d';
  let interval = '5m';
  if (range === '5d') interval = '15m';
  if (range === '1mo') interval = '1d';

  try {
    const [tslaChart, spcxChart] = await Promise.all([
      fetchYahooChart('TSLA', range, interval),
      fetchYahooChart('SPCX', range, interval)
    ]);

    const tslaTimes = tslaChart.timestamp || [];
    const tslaCloses = tslaChart.indicators?.quote?.[0]?.close || [];
    const spcxTimes = spcxChart.timestamp || [];
    const spcxCloses = spcxChart.indicators?.quote?.[0]?.close || [];

    const spcxMap = new Map();
    for (let i = 0; i < spcxTimes.length; i++) {
      if (spcxCloses[i] != null) {
        spcxMap.set(spcxTimes[i], spcxCloses[i]);
      }
    }

    const series = [];
    for (let i = 0; i < tslaTimes.length; i++) {
      const t = tslaTimes[i];
      const tslaPrice = tslaCloses[i];
      if (tslaPrice == null) continue;

      let spcxPrice = spcxMap.get(t);
      if (spcxPrice == null) {
        for (let offset = -60; offset <= 60; offset += 30) {
          if (spcxMap.has(t + offset)) {
            spcxPrice = spcxMap.get(t + offset);
            break;
          }
        }
      }

      if (spcxPrice && spcxPrice > 0) {
        const dateObj = new Date(t * 1000);
        const timeLabel = range === '1d' 
          ? dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/New_York' })
          : `${dateObj.getMonth() + 1}/${dateObj.getDate()} ${dateObj.getHours()}:00`;

        series.push({
          timestamp: t * 1000,
          timeLabel,
          tsla: +tslaPrice.toFixed(2),
          spcx: +spcxPrice.toFixed(2),
          ratio: +(tslaPrice / spcxPrice).toFixed(4)
        });
      }
    }

    return res.status(200).json({ range, series });
  } catch (error) {
    console.error('Error fetching history:', error.message);
    return res.status(500).json({ error: '無法獲取歷史走勢', details: error.message });
  }
}
