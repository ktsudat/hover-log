/* GAS StatusApi.gsの公開読み取り専用APIをJSONPで呼び出す。 */
const STATUS_API_URL = 'https://script.google.com/macros/s/AKfycbwTNzDrf2G1s_n37JFQVKGjXcjH5UpSzXWUlpmKlmrn4hWvrkORDPop0sBTH4NHe-QX/exec';
const statusCache = new Map();
function getOperationStatus(date) {
  const cached = statusCache.get(date);
  if (cached && Date.now() - cached.time < 60000) return cached.promise;
  const promise = new Promise((resolve, reject) => {
    const callback = 'hoverStatus_' + Math.random().toString(36).slice(2) + '12345';
    const script = document.createElement('script');
    let finished = false;
    const cleanup = () => { clearTimeout(timer); script.remove(); delete window[callback]; };
    const fail = message => { if (finished) return; finished = true; cleanup(); reject(new Error(message)); };
    window[callback] = data => {
      if (finished) return;
      finished = true;
      cleanup();
      if (!data || data.error || data.date !== date) reject(new Error(data?.error || '応答が不正です'));
      else resolve(data);
    };
    const timer = setTimeout(() => fail('タイムアウト'), 8000);
    script.onerror = () => fail('運行記録APIに接続できません');
    const url = new URL(STATUS_API_URL);
    url.searchParams.set('action', 'status');
    url.searchParams.set('date', date);
    url.searchParams.set('callback', callback);
    script.src = url.toString();
    document.head.append(script);
  });
  statusCache.set(date, { time: Date.now(), promise });
  promise.catch(() => statusCache.delete(date));
  return promise;
}
