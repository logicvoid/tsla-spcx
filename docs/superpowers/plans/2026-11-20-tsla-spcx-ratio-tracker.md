# TSLA / SPCX 即時股價與兌換比例追蹤儀表板實作計畫 (Implementation Plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立一個現代簡約且具備暗黑美學的即時金融儀表板，即時顯示 TSLA 與 SPCX 的最新價格、兌換比例，並在美股開盤交易期間每 60 秒自動更新，支援手動立即刷新、雙向股數換算與歷史比值走勢圖表。

**Architecture:** 前端採用 Vite + React + Tailwind CSS + Lucide React + Recharts，呈現極致流暢的毛玻璃深色主題；後端使用輕量 Node.js Express 代理轉發 Yahoo Finance 數據，免 API Key 且自動解決跨域 (CORS) 限制；透過 `concurrently` 達成一鍵同步啟動開發伺服器。

**Tech Stack:** Node.js, Express, React, Vite, Tailwind CSS, Lucide React, Recharts, Concurrently

---

## 檔案結構規劃 (File Structure)

```
d:\Study\side_proj\tsla-spcx\
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── index.html
├── server/
│   └── index.js                 # Express 後端 API 代理 (Yahoo Finance 轉發與比值計算)
├── src/
│   ├── main.jsx                 # React 掛載點
│   ├── App.jsx                  # 儀表板主頁佈局
│   ├── index.css                # 全域樣式與 Tailwind 指令
│   ├── services/
│   │   └── stockApi.js          # 後端 API 客戶端
│   ├── hooks/
│   │   └── useStockData.js      # 報價獲取、60秒倒數、交易時段判定自訂 Hook
│   └── components/
│       ├── Header.jsx           # 頂部導航、開盤狀態、倒數計時與手動刷新按鈕
│       ├── HeroRatioCard.jsx    # 核心比值大卡片 (1 TSLA = X SPCX)
│       ├── StockCard.jsx        # 個股卡片 (TSLA / SPCX 價格、漲跌幅、最高最低區間)
│       ├── ExchangeCalculator.jsx # 雙向股數換算小工具
│       └── StockChart.jsx       # Recharts 歷史走勢與雙軸對比圖表
└── docs/
    └── superpowers/
        ├── specs/2026-11-20-tsla-spcx-ratio-tracker-design.md
        └── plans/2026-11-20-tsla-spcx-ratio-tracker.md
```

---

### Task 1: 專案初始化與建置環境配置 (Project Initialization)

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `tailwind.config.js`
- Create: `postcss.config.js`
- Create: `index.html`

- [ ] **Step 1: 建立 package.json 並配置專案相依套件與指令**

```json
{
  "name": "tsla-spcx-tracker",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "concurrently -n \"API,WEB\" -c \"cyan,magenta\" \"node server/index.js\" \"vite\"",
    "dev:server": "node server/index.js",
    "dev:client": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "express": "^4.21.2",
    "lucide-react": "^0.475.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "recharts": "^2.15.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "concurrently": "^9.1.2",
    "postcss": "^8.5.2",
    "tailwindcss": "^3.4.17",
    "vite": "^6.1.0"
  }
}
```

- [ ] **Step 2: 建立 vite.config.js、tailwind.config.js、postcss.config.js 與 index.html**

`vite.config.js`:
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
})
```

`tailwind.config.js`:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Roboto Mono', 'ui-monospace', 'monospace'],
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
```

`postcss.config.js`:
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

`index.html`:
```html
<!doctype html>
<html lang="zh-TW" class="dark">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2338bdf8' stroke-width='2'><path d='m21 16-4 4-4-4'/><path d='M17 20V4'/><path d='m3 8 4-4 4 4'/><path d='M7 4v16'/></svg>" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>TSLA / SPCX Live Ratio Tracker</title>
  </head>
  <body class="bg-[#090a10] text-slate-100 antialiased selection:bg-rose-500/20 selection:text-rose-200">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 3: 安裝相依套件**

執行命令：`npm install`  
預期結果：成功建立 `node_modules` 與 `package-lock.json`。

- [ ] **Step 4: 提交專案配置**

```bash
git add package.json vite.config.js tailwind.config.js postcss.config.js index.html
git commit -m "chore: initialize project config and install dependencies"
```

---

### Task 2: 後端 API 代理伺服器開發 (`server/index.js`)

**Files:**
- Create: `server/index.js`
- Test: 透過 Node 直接啟動並使用 curl 檢驗 `/api/quote` 與 `/api/history`

- [ ] **Step 1: 編寫 `server/index.js`**

實現從 Yahoo Finance 抓取 TSLA 與 SPCX 的最新即時價格、前收價、當日高低點，計算比例與美股盤中狀態，以及歷史走勢對齊資料端點。

```javascript
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

let quoteCache = null;
let lastQuoteFetchTime = 0;
const CACHE_TTL_MS = 5000; // 5 秒防重複請求保護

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
  
  return {
    symbol: meta.symbol,
    name: fallbackName,
    price: currentPrice,
    change,
    changePercent,
    dayHigh: meta.regularMarketDayHigh ?? Math.max(...(quote.high || [currentPrice]).filter(Boolean)),
    dayLow: meta.regularMarketDayLow ?? Math.min(...(quote.low || [currentPrice]).filter(Boolean)),
    previousClose: prevClose,
    currency: meta.currency || 'USD',
    marketState: meta.marketState || 'CLOSED',
    regularMarketTime: meta.regularMarketTime
  };
}

// GET /api/quote
app.get('/api/quote', async (req, res) => {
  const now = Date.now();
  if (quoteCache && (now - lastQuoteFetchTime < CACHE_TTL_MS)) {
    return res.json(quoteCache);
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
    res.json(responseData);
  } catch (error) {
    console.error('Error fetching quotes:', error.message);
    if (quoteCache) {
      return res.json({ ...quoteCache, isStale: true });
    }
    res.status(500).json({ error: '無法獲取股票報價', details: error.message });
  }
});

// GET /api/history?range=1d|5d|1mo
app.get('/api/history', async (req, res) => {
  const range = req.query.range || '1d';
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

    // 建立 SPCX 時間戳快速查詢表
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

      // 找尋最相近之 SPCX 時間點價格
      let spcxPrice = spcxMap.get(t);
      if (spcxPrice == null) {
        // 最近鄰容錯匹配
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

    res.json({ range, series });
  } catch (error) {
    console.error('Error fetching history:', error.message);
    res.status(500).json({ error: '無法獲取歷史走勢', details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`[API Server] Running at http://localhost:${PORT}`);
});
```

- [ ] **Step 2: 啟動後端並測試驗證 API 端點**

執行命令：啟動後端並用 curl 測試回應。
預期結果：
- `GET http://localhost:3001/api/quote` 返回包含 `tsla`, `spcx`, `ratio`, `market` 之 JSON 物件。
- `GET http://localhost:3001/api/history?range=1d` 返回包含 `series` 陣列之 JSON 物件。

- [ ] **Step 3: 提交後端 API 程式碼**

```bash
git add server/index.js
git commit -m "feat(server): implement Yahoo Finance proxy for live quotes and history"
```

---

### Task 3: 前端 API 客戶端與狀態管理 Hook (`src/services/` & `src/hooks/`)

**Files:**
- Create: `src/services/stockApi.js`
- Create: `src/hooks/useStockData.js`

- [ ] **Step 1: 編寫 `src/services/stockApi.js`**

```javascript
export async function getLiveQuote() {
  const res = await fetch('/api/quote');
  if (!res.ok) {
    throw new Error(`報價獲取失敗 (${res.status})`);
  }
  return res.json();
}

export async function getHistoryData(range = '1d') {
  const res = await fetch(`/api/history?range=${range}`);
  if (!res.ok) {
    throw new Error(`走勢資料獲取失敗 (${res.status})`);
  }
  return res.json();
}
```

- [ ] **Step 2: 編寫 `src/hooks/useStockData.js`**

實現美股開盤期間（`market.isOpen === true`）每 60 秒倒數計時並自動觸發更新、非開盤期間暫停輪詢、手動立即刷新、錯誤處理與最後更新時間管理。

```javascript
import { useState, useEffect, useCallback, useRef } from 'react';
import { getLiveQuote, getHistoryData } from '../services/stockApi';

export function useStockData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  
  // 歷史圖表狀態
  const [chartRange, setChartRange] = useState('1d');
  const [chartData, setChartData] = useState([]);
  const [chartLoading, setChartLoading] = useState(false);

  // 60 秒倒數計時狀態
  const [countdown, setCountdown] = useState(60);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchQuote = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const result = await getLiveQuote();
      setData(result);
      setError(null);
      setLastUpdated(new Date());
      setCountdown(60); // 重置倒數
    } catch (err) {
      console.error(err);
      setError(err.message || '連線異常');
    } finally {
      setLoading(false);
      if (isManual) {
        setTimeout(() => setRefreshing(false), 500);
      }
    }
  }, []);

  const fetchHistory = useCallback(async (range) => {
    setChartLoading(true);
    try {
      const result = await getHistoryData(range);
      setChartData(result.series || []);
    } catch (err) {
      console.error(err);
    } finally {
      setChartLoading(false);
    }
  }, []);

  // 初始載入
  useEffect(() => {
    fetchQuote();
  }, [fetchQuote]);

  // 切換圖表週期時載入
  useEffect(() => {
    fetchHistory(chartRange);
  }, [chartRange, fetchHistory]);

  // 60秒倒數計時器與美股盤中自動輪詢
  useEffect(() => {
    const isMarketOpen = data?.market?.isOpen ?? false;
    
    // 每 1 秒計時一次
    const timer = setInterval(() => {
      setCountdown((prev) => {
        // 若休市中，不主動每分鐘輪詢，固定維持 60
        if (!isMarketOpen) {
          return 60;
        }

        if (prev <= 1) {
          fetchQuote();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [data?.market?.isOpen, fetchQuote]);

  return {
    data,
    loading,
    refreshing,
    error,
    countdown,
    lastUpdated,
    chartRange,
    setChartRange,
    chartData,
    chartLoading,
    refreshNow: () => fetchQuote(true),
    reloadHistory: () => fetchHistory(chartRange)
  };
}
```

- [ ] **Step 3: 提交 Hook 與 API Client**

```bash
git add src/services/stockApi.js src/hooks/useStockData.js
git commit -m "feat(client): add stock API client and 60s auto-polling hook"
```

---

### Task 4: 基礎樣式與 Header 頂部列組件 (`src/index.css` & `src/components/Header.jsx`)

**Files:**
- Create: `src/index.css`
- Create: `src/components/Header.jsx`

- [ ] **Step 1: 編寫全域樣式 `src/index.css`**

包含 Tailwind 指令、現代深色漸層背景、毛玻璃卡片公用 class、自訂滾動條與發光動畫。

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer utilities {
  .glass-card {
    background-color: rgba(255, 255, 255, 0.03);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .glass-card-hover {
    transition: all 0.25s ease-in-out;
  }
  .glass-card-hover:hover {
    background-color: rgba(255, 255, 255, 0.05);
    border-color: rgba(255, 255, 255, 0.15);
    transform: translateY(-2px);
  }
}

body {
  margin: 0;
  min-height: 100vh;
  background: radial-gradient(circle at 50% 0%, #151828 0%, #090a10 60%);
  background-attachment: fixed;
  color: #f1f5f9;
}
```

- [ ] **Step 2: 編寫 `src/components/Header.jsx`**

實現頂部導航條：
- 品牌標題「TSLA : SPCX Tracker」
- 美股即時交易狀態徽章（含微光脈衝燈號：綠色開盤中、黃色盤前、紫色盤後、灰色休市）
- 60s 動態倒數計時進度指示
- 「立即重新整理」手動刷新按鈕（具備旋轉微互動）
- 最後更新時間時間戳

```jsx
import React from 'react';
import { RefreshCw, Clock, Activity } from 'lucide-react';

export default function Header({ 
  marketState, 
  stateLabel, 
  isOpen, 
  countdown, 
  onRefresh, 
  isRefreshing, 
  lastUpdated, 
  isStale 
}) {
  const getStatusColor = () => {
    if (marketState === 'REGULAR') return 'bg-emerald-500 text-emerald-400 border-emerald-500/30';
    if (marketState === 'PRE') return 'bg-amber-500 text-amber-400 border-amber-500/30';
    if (marketState === 'POST') return 'bg-purple-500 text-purple-400 border-purple-500/30';
    return 'bg-slate-500 text-slate-400 border-slate-500/30';
  };

  const formattedTime = lastUpdated 
    ? lastUpdated.toLocaleTimeString('zh-TW', { hour12: false }) 
    : '--:--:--';

  return (
    <header className="w-full glass-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4 mb-6 shadow-2xl">
      {/* 標題與標誌 */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500/20 to-sky-500/20 border border-white/10 flex items-center justify-center">
          <Activity className="w-5 h-5 text-sky-400" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            TSLA <span className="text-slate-500 font-light">/</span> SPCX
          </h1>
          <p className="text-xs text-slate-400">即時股價兌換比例儀表板</p>
        </div>
      </div>

      {/* 狀態徽章與控制區 */}
      <div className="flex flex-wrap items-center justify-center md:justify-end gap-3 w-full md:w-auto">
        {/* 開盤狀態標籤 */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${getStatusColor()} bg-opacity-10 backdrop-blur-md`}>
          <span className={`w-2 h-2 rounded-full ${marketState === 'REGULAR' ? 'animate-ping' : ''} ${getStatusColor().split(' ')[0]}`} />
          <span>{stateLabel || '獲取狀態中'}</span>
        </div>

        {/* 倒數計時指示 */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono glass-card text-slate-300">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          {isOpen ? (
            <span>每分自動更新: <strong className="text-sky-400">{countdown}s</strong></span>
          ) : (
            <span className="text-slate-400">休市中 (暫停輪詢)</span>
          )}
        </div>

        {/* 立即重新整理按鈕 */}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-sky-500/10 hover:bg-sky-500/20 active:scale-95 text-sky-300 border border-sky-500/30 transition-all cursor-pointer disabled:opacity-50"
          title="手動立即重新整理"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>立即更新</span>
        </button>

        {/* 最後更新時間 */}
        <div className="text-[11px] font-mono text-slate-400 pl-1">
          更新於 {formattedTime}
          {isStale && <span className="text-amber-400 ml-1">(快取)</span>}
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 3: 提交 Header 與全域樣式**

```bash
git add src/index.css src/components/Header.jsx
git commit -m "feat(ui): add modern dark theme and Header component with polling status"
```

---

### Task 5: 核心比例卡片與個股卡片組件 (`src/components/HeroRatioCard.jsx` & `src/components/StockCard.jsx`)

**Files:**
- Create: `src/components/HeroRatioCard.jsx`
- Create: `src/components/StockCard.jsx`

- [ ] **Step 1: 編寫 `src/components/HeroRatioCard.jsx`**

核心突出呈現：
- `1 股 TSLA = X.XXXX 股 SPCX`
- 今日比值漲跌額與漲跌幅
- 反向比值膠囊 `1 SPCX = Y.YYYY TSLA`

```jsx
import React from 'react';
import { ArrowRightLeft, TrendingUp, TrendingDown } from 'lucide-react';

export default function HeroRatioCard({ ratio }) {
  if (!ratio) return null;

  const isPositive = ratio.change >= 0;

  return (
    <div className="w-full glass-card rounded-3xl p-6 sm:p-8 mb-6 relative overflow-hidden shadow-2xl border border-white/[0.1]">
      {/* 背景裝飾光暈 */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-wider text-slate-400 uppercase mb-2">
            <ArrowRightLeft className="w-4 h-4 text-sky-400" />
            <span>即時兌換比率 (Live Exchange Ratio)</span>
          </div>

          {/* 核心大字比值 */}
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-slate-400 text-lg sm:text-2xl font-light">1 股 TSLA ＝</span>
            <span className="text-4xl sm:text-6xl font-extrabold font-mono tracking-tight bg-gradient-to-r from-white via-sky-200 to-sky-400 bg-clip-text text-transparent">
              {ratio.current.toFixed(4)}
            </span>
            <span className="text-slate-300 text-lg sm:text-2xl font-medium">股 SPCX</span>
          </div>

          {/* 今日比值變化 */}
          <div className="flex items-center gap-2 mt-3 text-sm">
            <div className={`flex items-center gap-1 font-mono font-semibold px-2.5 py-1 rounded-lg ${
              isPositive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
            }`}>
              {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{isPositive ? '+' : ''}{ratio.change.toFixed(4)} ({isPositive ? '+' : ''}{ratio.changePercent}%)</span>
            </div>
            <span className="text-slate-400 text-xs">較昨日收盤比值</span>
          </div>
        </div>

        {/* 反向換算膠囊 */}
        <div className="glass-card px-4 py-3 rounded-2xl flex flex-col items-start md:items-end justify-center border border-white/5 bg-white/[0.02]">
          <span className="text-xs text-slate-400 mb-1">反向比值 (Inverse)</span>
          <div className="text-base sm:text-lg font-mono font-medium text-slate-200">
            1 SPCX ＝ <span className="text-rose-400 font-bold">{ratio.inverse.toFixed(4)}</span> TSLA
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 編寫 `src/components/StockCard.jsx`**

顯示個股（TSLA / SPCX）即時價格、漲跌額與幅度、最高最低價區間進度條。

```jsx
import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function StockCard({ stock, brandColor = 'rose' }) {
  if (!stock) return null;

  const isPositive = stock.change >= 0;
  const isTesla = stock.symbol === 'TSLA';

  // 計算當日價格區間進度百分比
  const rangeSpan = stock.dayHigh - stock.dayLow;
  const rangeProgress = rangeSpan > 0 ? Math.min(100, Math.max(0, ((stock.price - stock.dayLow) / rangeSpan) * 100)) : 50;

  return (
    <div className="glass-card glass-card-hover rounded-2xl p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between shadow-xl">
      {/* 頂部股票代號與名稱 */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
              isTesla ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
            }`}>
              {stock.symbol}
            </span>
            <span className="text-sm font-medium text-slate-300">{stock.name}</span>
          </div>
        </div>
        <div className="text-xs text-slate-400 font-mono">
          {stock.currency}
        </div>
      </div>

      {/* 價格與漲跌幅 */}
      <div className="my-2">
        <div className="text-3xl sm:text-4xl font-extrabold font-mono tracking-tight text-white">
          ${stock.price.toFixed(2)}
        </div>
        <div className="flex items-center gap-1.5 mt-2">
          <div className={`flex items-center gap-1 text-sm font-semibold font-mono ${
            isPositive ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span>{isPositive ? '+' : ''}${stock.change.toFixed(2)}</span>
            <span>({isPositive ? '+' : ''}{stock.changePercent}%)</span>
          </div>
          <span className="text-slate-500 text-xs font-mono">今日</span>
        </div>
      </div>

      {/* 今日高低區間進度條 */}
      <div className="mt-4 pt-3 border-t border-white/[0.06]">
        <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1.5">
          <span>低: ${stock.dayLow.toFixed(2)}</span>
          <span>高: ${stock.dayHigh.toFixed(2)}</span>
        </div>
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div 
            className={`h-full rounded-full ${isTesla ? 'bg-rose-500' : 'bg-sky-500'}`}
            style={{ width: `${rangeProgress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 提交 Ratio Card 與 Stock Card**

```bash
git add src/components/HeroRatioCard.jsx src/components/StockCard.jsx
git commit -m "feat(ui): add HeroRatioCard and dual StockCard components"
```

---

### Task 6: 雙向換算小工具組件 (`src/components/ExchangeCalculator.jsx`)

**Files:**
- Create: `src/components/ExchangeCalculator.jsx`

- [ ] **Step 1: 編寫 `src/components/ExchangeCalculator.jsx`**

實現靈活便捷的雙向股票數量換算器：
- 輸入任意 TSLA 數量，自動算出等價 SPCX 數量
- 點擊按鈕反轉方向：輸入 SPCX 數量，自動算出可兌換 TSLA 數量
- 輸入防呆（僅允許合法正數）

```jsx
import React, { useState } from 'react';
import { ArrowRightLeft, Calculator } from 'lucide-react';

export default function ExchangeCalculator({ ratio }) {
  const [direction, setDirection] = useState('TSLA_TO_SPCX'); // 或 'SPCX_TO_TSLA'
  const [amount, setAmount] = useState('10');

  if (!ratio || ratio.current <= 0) return null;

  const numAmount = parseFloat(amount) || 0;
  
  const converted = direction === 'TSLA_TO_SPCX'
    ? +(numAmount * ratio.current).toFixed(4)
    : +(numAmount * ratio.inverse).toFixed(4);

  const toggleDirection = () => {
    setDirection(prev => prev === 'TSLA_TO_SPCX' ? 'SPCX_TO_TSLA' : 'TSLA_TO_SPCX');
  };

  const isTslaToSpcx = direction === 'TSLA_TO_SPCX';

  return (
    <div className="w-full glass-card rounded-2xl p-5 mb-6 shadow-xl border border-white/[0.06]">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
        <Calculator className="w-4 h-4 text-sky-400" />
        <span>即時持股兌換計算機 (Interactive Converter)</span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* 輸入端 */}
        <div className="w-full flex-1">
          <label className="block text-xs text-slate-400 mb-1.5">
            持有 {isTslaToSpcx ? 'TSLA' : 'SPCX'} 股數
          </label>
          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-4 py-2.5 text-lg font-mono text-white focus:outline-none focus:border-sky-500/50 transition-colors"
              placeholder="輸入股數"
            />
            <span className={`absolute right-3 top-3 text-xs font-bold px-2 py-0.5 rounded ${
              isTslaToSpcx ? 'bg-rose-500/20 text-rose-400' : 'bg-sky-500/20 text-sky-400'
            }`}>
              {isTslaToSpcx ? 'TSLA' : 'SPCX'}
            </span>
          </div>
        </div>

        {/* 雙向切換按鈕 */}
        <div className="pt-2 sm:pt-5">
          <button
            onClick={toggleDirection}
            className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 text-slate-300 hover:text-white transition-all active:scale-95 cursor-pointer shadow-md"
            title="點擊切換換算方向"
          >
            <ArrowRightLeft className="w-4 h-4" />
          </button>
        </div>

        {/* 換算結果端 */}
        <div className="w-full flex-1">
          <label className="block text-xs text-slate-400 mb-1.5">
            可兌換 {isTslaToSpcx ? 'SPCX' : 'TSLA'} 股數
          </label>
          <div className="relative">
            <div className="w-full bg-slate-900/40 border border-white/5 rounded-xl px-4 py-2.5 text-lg font-mono text-sky-300 font-bold select-all flex items-center justify-between">
              <span>{converted}</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                !isTslaToSpcx ? 'bg-rose-500/20 text-rose-400' : 'bg-sky-500/20 text-sky-400'
              }`}>
                {isTslaToSpcx ? 'SPCX' : 'TSLA'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 提交 ExchangeCalculator**

```bash
git add src/components/ExchangeCalculator.jsx
git commit -m "feat(ui): add ExchangeCalculator component for dynamic share conversions"
```

---

### Task 7: 走勢圖表組件開發 (`src/components/StockChart.jsx`)

**Files:**
- Create: `src/components/StockChart.jsx`

- [ ] **Step 1: 編寫 `src/components/StockChart.jsx`**

使用 `recharts` 實現：
- 模式切換：`比值走勢 (Ratio Trend)` vs `雙股對比 (Dual Stock Comparison)`
- 週期切換：`1D`、`5D`、`1M`
- 科技感 AreaChart，帶柔和流光漸層、自訂深色 Tooltip 與動態數值格式化

```jsx
import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { BarChart3, TrendingUp, Layers } from 'lucide-react';

export default function StockChart({ 
  data, 
  loading, 
  range, 
  onRangeChange 
}) {
  const [viewMode, setViewMode] = useState('ratio'); // 'ratio' | 'stocks'

  const ranges = [
    { key: '1d', label: '1D (當日)' },
    { key: '5d', label: '5D (5天)' },
    { key: '1mo', label: '1M (1個月)' }
  ];

  // 自訂深色 Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const p = payload[0].payload;
      return (
        <div className="glass-card rounded-xl p-3 border border-white/10 shadow-2xl bg-slate-900/90 text-xs font-mono">
          <p className="text-slate-400 mb-1">{p.timeLabel}</p>
          {viewMode === 'ratio' ? (
            <div className="space-y-1">
              <p className="text-sky-300 font-bold">1 TSLA = {p.ratio.toFixed(4)} SPCX</p>
              <p className="text-slate-400">TSLA: ${p.tsla} | SPCX: ${p.spcx}</p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-rose-400 font-semibold">TSLA: ${p.tsla}</p>
              <p className="text-sky-400 font-semibold">SPCX: ${p.spcx}</p>
              <p className="text-slate-400">比值: {p.ratio.toFixed(4)}</p>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full glass-card rounded-3xl p-5 sm:p-7 shadow-2xl border border-white/[0.08]">
      {/* 圖表頂部操作列 */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-white/5 border border-white/10 text-sky-400">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">歷史走勢分析</h2>
            <p className="text-xs text-slate-400">TSLA 與 SPCX 分時比值與雙股對比圖</p>
          </div>
        </div>

        {/* 切換按鈕群 */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          {/* 視圖切換 */}
          <div className="flex items-center p-1 rounded-xl bg-slate-900/80 border border-white/10 text-xs">
            <button
              onClick={() => setViewMode('ratio')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer font-medium ${
                viewMode === 'ratio' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              比值走勢
            </button>
            <button
              onClick={() => setViewMode('stocks')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer font-medium ${
                viewMode === 'stocks' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              雙股對比
            </button>
          </div>

          {/* 時間範圍切換 */}
          <div className="flex items-center p-1 rounded-xl bg-slate-900/80 border border-white/10 text-xs">
            {ranges.map(r => (
              <button
                key={r.key}
                onClick={() => onRangeChange(r.key)}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer font-mono font-medium ${
                  range === r.key ? 'bg-white/15 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 圖表主體 */}
      <div className="h-72 sm:h-80 w-full relative">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm rounded-2xl z-20">
            <div className="flex items-center gap-2 text-sm text-sky-400 font-mono">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
              載入走勢數據中...
            </div>
          </div>
        ) : null}

        {data && data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            {viewMode === 'ratio' ? (
              <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="ratioGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis 
                  dataKey="timeLabel" 
                  stroke="#64748b" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  minTickGap={30}
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={11} 
                  domain={['auto', 'auto']}
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  tickFormatter={(v) => v.toFixed(3)}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area 
                  type="monotone" 
                  dataKey="ratio" 
                  stroke="#38bdf8" 
                  strokeWidth={2.5}
                  fillOpacity={1} 
                  fill="url(#ratioGradient)" 
                />
              </AreaChart>
            ) : (
              <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis 
                  dataKey="timeLabel" 
                  stroke="#64748b" 
                  fontSize={11} 
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  minTickGap={30}
                />
                <YAxis 
                  yAxisId="left"
                  stroke="#f43f5e" 
                  fontSize={11} 
                  domain={['auto', 'auto']}
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(244,63,94,0.3)' }}
                  tickFormatter={(v) => `$${v}`}
                />
                <YAxis 
                  yAxisId="right"
                  orientation="right"
                  stroke="#38bdf8" 
                  fontSize={11} 
                  domain={['auto', 'auto']}
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(56,189,248,0.3)' }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Line 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="tsla" 
                  name="TSLA 股價" 
                  stroke="#f43f5e" 
                  strokeWidth={2}
                  dot={false}
                />
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="spcx" 
                  name="SPCX 股價" 
                  stroke="#38bdf8" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-xs text-slate-500 font-mono">
            暫無歷史走勢數據
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 提交 StockChart 組件**

```bash
git add src/components/StockChart.jsx
git commit -m "feat(ui): add StockChart component with Ratio AreaChart and Dual Comparative LineChart"
```

---

### Task 8: 主頁面整合與掛載 (`src/App.jsx` & `src/main.jsx`)

**Files:**
- Create: `src/App.jsx`
- Create: `src/main.jsx`

- [ ] **Step 1: 編寫 `src/App.jsx`**

將 Header、HeroRatioCard、DualStockGrid、ExchangeCalculator 與 StockChart 整合為完整優雅的單頁應用程式。

```jsx
import React from 'react';
import { useStockData } from './hooks/useStockData';
import Header from './components/Header';
import HeroRatioCard from './components/HeroRatioCard';
import StockCard from './components/StockCard';
import ExchangeCalculator from './components/ExchangeCalculator';
import StockChart from './components/StockChart';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function App() {
  const {
    data,
    loading,
    refreshing,
    error,
    countdown,
    lastUpdated,
    chartRange,
    setChartRange,
    chartData,
    chartLoading,
    refreshNow
  } = useStockData();

  if (loading && !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center animate-spin mb-4">
          <RefreshCw className="w-6 h-6 text-sky-400" />
        </div>
        <p className="text-slate-300 font-mono text-sm tracking-wide">正在獲取即時股票行情數據...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:py-10 max-w-5xl mx-auto flex flex-col justify-between">
      <div>
        {/* 頂部列 */}
        <Header
          marketState={data?.market?.state}
          stateLabel={data?.market?.stateLabel}
          isOpen={data?.market?.isOpen}
          countdown={countdown}
          onRefresh={refreshNow}
          isRefreshing={refreshing}
          lastUpdated={lastUpdated}
          isStale={data?.isStale}
        />

        {/* 錯誤提示橫幅 */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400" />
            <span>{error}，若持續發生請檢查網路連線或稍後再試。</span>
          </div>
        )}

        {/* 核心比值大卡片 */}
        <HeroRatioCard ratio={data?.ratio} />

        {/* 雙股卡片網格 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          <StockCard stock={data?.tsla} brandColor="rose" />
          <StockCard stock={data?.spcx} brandColor="sky" />
        </div>

        {/* 即時股數換算計算機 */}
        <ExchangeCalculator ratio={data?.ratio} />

        {/* 歷史走勢與比值圖表 */}
        <StockChart
          data={chartData}
          loading={chartLoading}
          range={chartRange}
          onRangeChange={setChartRange}
        />
      </div>

      {/* 頁尾版權與免責聲明 */}
      <footer className="mt-12 text-center text-xs text-slate-500 font-mono py-4 border-t border-white/[0.04]">
        <p>TSLA : SPCX Live Tracker • 資料來源：Yahoo Finance API (即時/延遲報價) • 僅供參考</p>
      </footer>
    </div>
  );
}
```

- [ ] **Step 2: 編寫 `src/main.jsx`**

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

- [ ] **Step 3: 提交 App 與 main 掛載點**

```bash
git add src/App.jsx src/main.jsx
git commit -m "feat(app): assemble components and wire live data into App layout"
```

---

### Task 9: 完整端到端驗證與建置測試 (Verification & Build Check)

**Files:**
- Test: `npm run build`
- Test: API 伺服器啟動與資料回傳驗證

- [ ] **Step 1: 執行前端打包建置驗證**

執行命令：`npm run build`  
預期結果：Vite 成功將應用程式打包輸出至 `dist/`，無任何語法或模組解析錯誤。

- [ ] **Step 2: 啟動後端並驗證 `/api/quote` 與 `/api/history` 即時資料**

執行命令：啟動伺服器 3 秒後發送 curl 驗證實際返回的 TSLA/SPCX 價格、比值與走勢資料結構。
預期結果：狀態碼 200，資料欄位完整。

- [ ] **Step 3: 最終提交與整合報告**

```bash
git add .
git commit -m "chore: complete TSLA-SPCX tracker and pass all build checks"
```
