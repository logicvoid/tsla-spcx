import { useState, useEffect, useCallback } from 'react';
import { getFxRate } from '../services/stockApi';

const FX_POLL_MS = 60000; // 匯率每 60 秒更新一次（外匯市場平日近 24 小時交易，不跟隨美股開收盤）

export function useFxRate() {
  const [fx, setFx] = useState(null);
  const [fxLoading, setFxLoading] = useState(true);
  const [fxError, setFxError] = useState(null);
  const [fxUpdated, setFxUpdated] = useState(null);

  const fetchFx = useCallback(async () => {
    try {
      const result = await getFxRate();
      setFx(result);
      setFxError(null);
      setFxUpdated(new Date());
    } catch (err) {
      console.error(err);
      setFxError(err.message || '匯率連線異常');
    } finally {
      setFxLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFx();
    const timer = setInterval(fetchFx, FX_POLL_MS);
    return () => clearInterval(timer);
  }, [fetchFx]);

  return { fx, fxLoading, fxError, fxUpdated, refreshFx: fetchFx };
}
