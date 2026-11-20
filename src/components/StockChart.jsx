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
import { BarChart3 } from 'lucide-react';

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
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const p = payload[0].payload;
      return (
        <div className="glass-card rounded-xl p-3 border border-white/10 shadow-2xl bg-slate-900/95 text-xs font-mono">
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
