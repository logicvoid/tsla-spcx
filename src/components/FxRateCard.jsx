import React from 'react';
import { DollarSign, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';

export default function FxRateCard({ fx, loading, error, lastUpdated, tslaPrice, spcxPrice }) {
  const formattedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString('zh-TW', { hour12: false })
    : '--:--:--';

  if (loading && !fx) {
    return (
      <div className="glass-card rounded-2xl p-4 sm:p-5 mb-6 shadow-xl flex items-center gap-3 text-slate-400 text-sm font-mono">
        <DollarSign className="w-4 h-4 text-amber-400 animate-pulse" />
        <span>正在獲取美金兌台幣即時匯率...</span>
      </div>
    );
  }

  if (!fx) {
    return (
      <div className="glass-card rounded-2xl p-4 sm:p-5 mb-6 shadow-xl flex items-center gap-3 text-rose-300 text-xs sm:text-sm">
        <AlertTriangle className="w-4 h-4 text-rose-400" />
        <span>{error || '無法獲取美金兌台幣匯率'}</span>
      </div>
    );
  }

  const isUp = fx.change >= 0; // 美金升值（台幣貶值）
  const toTwd = (usd) => (usd && fx.rate ? (usd * fx.rate).toLocaleString('zh-TW', { maximumFractionDigits: 0 }) : '--');

  return (
    <div className="glass-card glass-card-hover rounded-2xl p-4 sm:p-5 mb-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* 匯率主數字 */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
          <DollarSign className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
              USD / TWD
            </span>
            <span className="text-xs text-slate-400">美金兌台幣即時匯率</span>
          </div>
          <div className="flex items-baseline gap-3 mt-1">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white">
              {fx.rate.toFixed(3)}
            </span>
            <span className={`flex items-center gap-1 text-sm font-semibold font-mono ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
              {isUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {isUp ? '+' : ''}{fx.change.toFixed(3)} ({isUp ? '+' : ''}{fx.changePercent}%)
            </span>
          </div>
        </div>
      </div>

      {/* 換算與區間資訊 */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] sm:text-xs font-mono text-slate-400">
        <span>低 {fx.dayLow.toFixed(3)} • 高 {fx.dayHigh.toFixed(3)}</span>
        {tslaPrice ? <span>TSLA ≈ <strong className="text-rose-300">NT${toTwd(tslaPrice)}</strong></span> : null}
        {spcxPrice ? <span>SPCX ≈ <strong className="text-sky-300">NT${toTwd(spcxPrice)}</strong></span> : null}
        <span>
          更新於 {formattedTime}
          {(fx.isStale || error) && <span className="text-amber-400 ml-1">(快取)</span>}
        </span>
      </div>
    </div>
  );
}
