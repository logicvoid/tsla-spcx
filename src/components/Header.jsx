import React from 'react';
import { RefreshCw, Clock, Activity } from 'lucide-react';

export default function Header({ 
  marketState, 
  stateLabel, 
  isOpen, 
  isTrading,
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
          {(isTrading ?? isOpen) ? (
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
