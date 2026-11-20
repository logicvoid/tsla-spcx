export async function getLiveQuote() {
  const res = await fetch('/api/quote');
  if (!res.ok) {
    throw new Error(`報價獲取失敗 (${res.status})`);
  }
  return res.json();
}

export async function getHistoryData(range = '1d') {
  const res = await fetch(`/api/history?range=${range}`);
  if (!res.ok) {
    throw new Error(`走勢資料獲取失敗 (${res.status})`);
  }
  return res.json();
}
