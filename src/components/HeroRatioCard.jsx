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
