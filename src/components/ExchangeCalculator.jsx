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
