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
