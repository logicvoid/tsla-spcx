import React from 'react';
import { useStockData } from './hooks/useStockData';
import { useFxRate } from './hooks/useFxRate';
import FxRateCard from './components/FxRateCard';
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
  const { fx, fxLoading, fxError, fxUpdated } = useFxRate();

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
          isTrading={data?.market?.isTrading}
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

        {/* 美金兌台幣即時匯率 */}
        <FxRateCard
          fx={fx}
          loading={fxLoading}
          error={fxError}
          lastUpdated={fxUpdated}
          tslaPrice={data?.tsla?.price}
          spcxPrice={data?.spcx?.price}
        />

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
