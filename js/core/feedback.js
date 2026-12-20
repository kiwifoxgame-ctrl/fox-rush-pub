// 玩家意見回饋：只打自己的遊戲伺服器 POST /feedback（和帳號同一個 base URL），金鑰與吉祥物中心都在伺服器端。
export const FB_KINDS = ['bug', 'balance', 'ux', 'other'];
export const FB_MAX = 1000, FB_COOLDOWN = 60_000;
/** 簡短平台字串：web/android ＋ 手機/電腦 ＋ 瀏覽器名（不送整串 UA） */
export function platformTag({ isApp = false, ua = '' } = {}) {
  const mobile = /Android|iPhone|iPad|Mobile/i.test(ua);
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  return [isApp ? 'android' : 'web', mobile ? 'mobile' : 'pc', isApp ? '' : br].filter(Boolean).join(' ');
}
/** @returns {Promise<'ok'|'limit'|'off'|'fail'>}（off = 伺服器還沒開放轉送，503） */
export async function sendFeedback({ base = '', kind, text, version, platform, lang, fetchImpl = (...a) => fetch(...a) }) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 40_000);   // 伺服器轉送最多等 25 秒×2
  try {
    const r = await fetchImpl(base.replace(/\/$/, '') + '/feedback', { method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ game: 'foxrush', kind, text, version, platform, lang }) });
    if (r.status === 200) return 'ok';
    return r.status === 429 ? 'limit' : r.status === 503 ? 'off' : 'fail';
  } catch { return 'fail'; } finally { clearTimeout(tm); }
}
