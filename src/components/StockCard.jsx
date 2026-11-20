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
