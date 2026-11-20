# TSLA / SPCX 即時股價與兌換比例追蹤儀表板設計規格 (Design Spec)

**文件日期**：2026-11-20  
**專案名稱**：TSLA-SPCX Ratio Tracker  
**目標**：設計並實現一個現代、簡約高質感的金融儀表板網頁，實時呈現 TSLA（特斯拉）與 SPCX（SpaceX 標的）的最新股價、動態計算兩者兌換比例（1 股 TSLA 可換得多少股 SPCX），並在美股開盤交易時段每分鐘自動輪詢更新，同時支援手動即時刷新與歷史走勢圖表。

---

## 1. 系統架構與技術選型 (Architecture & Tech Stack)

本專案採現代化前端搭配極輕量後端 API 代理的單一儲存庫 (Monorepo-lite) 架構，徹底解決瀏覽器跨域 (CORS) 限制，免除第三方付費 API Key 依賴。

* **前端框架**：
  * **Vite + React (TypeScript / JSX)**：極速開發伺服器與優化打包。
  * **Tailwind CSS**：原子化現代樣式、毛玻璃質感 (`backdrop-blur`) 與深色主題。
  * **Lucide React**：現代高質感金融與操作圖標（如 `RefreshCw`, `TrendingUp`, `TrendingDown`, `ArrowRightLeft`, `Clock`）。
  * **Recharts**：輕量流暢的 SVG 響應式圖表庫，呈現流光漸層走勢圖與雙軸對比。
* **後端服務 (API Proxy)**：
  * **Node.js + Express**：輕量代理伺服器（監聽 `3001` Port，Vite 開發環境自動代理 `/api`）。
  * **Yahoo Finance Chart API**：直接請求官方公開行情端點，具備合法 User-Agent 偽裝以避免 403 封鎖。
  * **記憶體快取 (In-Memory Cache)**：保留前次成功報價，當遇網路波動或 Yahoo 短暫限流時提供優雅降級 (Graceful Degradation)。
* **開發與運行管理**：
  * 使用 `concurrently`，單一指令 `npm run dev` 同步啟動前後端。

---

## 2. API 端點規格 (API Specifications)

### 2.1 即時報價端點 `GET /api/quote`
* **資料來源**：
  * `https://query2.finance.yahoo.com/v8/finance/chart/TSLA?interval=1m&range=1d`
  * `https://query2.finance.yahoo.com/v8/finance/chart/SPCX?interval=1m&range=1d`
* **回傳資料格式 (JSON)**：
```json
{
  "tsla": {
    "symbol": "TSLA",
    "name": "Tesla, Inc.",
    "price": 248.50,
    "change": 5.20,
    "changePercent": 2.14,
    "dayHigh": 251.00,
    "dayLow": 242.00,
    "previousClose": 243.30,
    "currency": "USD"
  },
  "spcx": {
    "symbol": "SPCX",
    "name": "SpaceX",
    "price": 138.20,
    "change": -1.10,
    "changePercent": -0.79,
    "dayHigh": 140.00,
    "dayLow": 136.00,
    "previousClose": 139.30,
    "currency": "USD"
  },
  "ratio": {
    "current": 1.7981,
    "inverse": 0.5561,
    "change": 0.0420,
    "changePercent": 2.39
  },
  "market": {
    "state": "REGULAR",
    "stateLabel": "正常開盤中",
    "isOpen": true
  },
  "timestamp": 1732098000000
}
```

### 2.2 歷史分時走勢端點 `GET /api/history?range=1d|5d|1mo`
* **參數**：
  * `1d`：當日分時，`interval=5m`
  * `5d`：近五日走勢，`interval=15m`
  * `1mo`：近一個月走勢，`interval=1d`
* **對齊邏輯**：
  比對 TSLA 與 SPCX 的時間戳數組，過濾出兩者皆有成交之時間戳 $t$，計算 $\text{Ratio}_t = \text{TSLA}_t / \text{SPCX}_t$。
* **回傳格式**：
```json
{
  "range": "1d",
  "series": [
    {
      "timestamp": 1732090000000,
      "timeLabel": "09:30",
      "tsla": 243.5,
      "spcx": 139.0,
      "ratio": 1.7518
    }
  ]
}
```

---

## 3. 美股交易時段判定與自動更新機制 (Market State & Auto-Polling)

1. **交易時段判定 (US Eastern Time ET)**：
   * **Regular Hours (開盤)**：週一至週五 09:30 ~ 16:00 ET。後端優先以 Yahoo 回傳之 `marketState === 'REGULAR'` 判定，前端輔以美東時間檢查。
   * **Pre-Market (盤前)**：04:00 ~ 09:30 ET。
   * **After-Hours (盤後)**：16:00 ~ 20:00 ET。
   * **Closed (休市)**：其餘夜間時段、週末與美股休市日。
2. **自動輪詢排程**：
   * **開盤期間 (`REGULAR`)**：
     * 前端啟動 60 秒計時器，每 60 秒發送一次 `/api/quote` 請求更新。
     * 頂部顯示 60s 環狀/條狀動態倒數進度，提供透明即時狀態。
   * **非開盤期間 (`CLOSED` / `PRE` / `POST`)**：
     * 暫停 1 分鐘高頻輪詢，改為每 10 分鐘溫和檢查一次開盤狀態，避免無意義耗能。
     * 頂部狀態燈顯示「休市中（暫停輪詢）」。
3. **手動即時刷新**：
   * 隨時可點擊「立即重新整理」按鈕。
   * 點擊時按鈕旋轉動畫、發送 `/api/quote` 請求，更新成功後重置 60 秒計時器，並伴隨數據卡片高亮反饋。

---

## 4. UI 視覺風格與組件結構 (UI/UX Component Design)

### 4.1 設計語言
* **主題**：深空暗黑科技美學 (`bg-[#090a10]`)，帶微弱暗紫/冷藍光暈。
* **質感**：毛玻璃面板 (`backdrop-blur-xl bg-white/[0.03] border border-white/[0.08] rounded-2xl`)。
* **數字字體**：`font-mono` 與 `tabular-nums`，保證跳動不飄移。
* **色彩規範**：
  * TSLA 專屬紅：`text-rose-500` / `bg-rose-500/10`
  * SPCX 專屬藍：`text-sky-400` / `bg-sky-400/10`
  * 上漲/利多：`text-emerald-400`
  * 下跌/利空：`text-rose-400`

### 4.2 組件層級樹
```text
App
├── Header
│   ├── Logo & Title ("TSLA : SPCX Tracker")
│   ├── MarketStateBadge (🟢 開盤中 / 🟡 盤前 / 🟣 盤後 / ⚪ 休市)
│   ├── AutoRefreshCountdown (倒數計時條 60s)
│   ├── ManualRefreshButton (手動重整按鈕與旋轉動畫)
│   └── LastUpdatedTimestamp
├── HeroRatioCard
│   ├── MainRatioDisplay ("1 TSLA = 1.7982 SPCX")
│   ├── RatioChangeBadge (▲ +0.0420 / +2.39% 今日變動)
│   └── InverseRatioPill ("1 SPCX = 0.5561 TSLA")
├── DualStockGrid
│   ├── StockCard (TSLA: 即時價、漲跌額/幅、最高最低區間)
│   └── StockCard (SPCX: 即時價、漲跌額/幅、最高最低區間)
├── ExchangeCalculator
│   ├── AmountInput (TSLA 股數輸入)
│   ├── SwapButton (雙向切換)
│   └── ConvertedResult (SPCX 股數換算結果)
└── ChartSection
    ├── ChartControls (週期切換: 1D / 5D / 1M，視圖切換: 比值走勢 / 雙股對比)
    ├── RatioTrendChart (流光漸層 AreaChart)
    └── ComparativeChart (標準化百分比對比曲線)
```

---

## 5. 異常容錯與邊界處理 (Error Handling & Edge Cases)

1. **網路斷線或 Yahoo API 限流**：
   * 後端記憶體保留最後一次成功報價，回傳快取並附加 `isStale: true`。
   * 前端顯示警示小黃燈，提示「使用快取數據中，正嘗試重新連線」。
2. **零或無效數據點處理**：
   * 計算比值前嚴格校驗 $\text{Price}_{\text{SPCX}} > 0$，防止除以零產生 `NaN` 或 `Infinity`。
3. **無縫響應式適配**：
   * 桌面端（$\ge 1024\text{px}$）：Hero Ratio 卡片頂天、雙股卡並列橫排、全寬圖表。
   * 行動端（$< 768\text{px}$）：垂直單欄瀑布流排版，圖表自動優化座標軸標籤密度。
