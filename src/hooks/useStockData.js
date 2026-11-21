import { useState, useEffect, useCallback } from 'react';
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

  // 60秒倒數計時器：盤前、盤中、盤後皆每分鐘自動輪詢
  const isTrading = data?.market?.isTrading ?? data?.market?.isOpen ?? false;
  useEffect(() => {
    // 每 1 秒計時一次
    const timer = setInterval(() => {
      setCountdown((prev) => {
        // 休市中不顯示倒數，固定維持 60
        if (!isTrading) {
          return 60;
        }

        if (prev <= 1) {
          fetchQuote();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    // 休市中每 5 分鐘低頻檢查一次，盤前一開始就能自動恢復輪詢
    const idleCheck = !isTrading ? setInterval(() => fetchQuote(), 5 * 60 * 1000) : null;

    return () => {
      clearInterval(timer);
      if (idleCheck) clearInterval(idleCheck);
    };
  }, [isTrading, fetchQuote]);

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
