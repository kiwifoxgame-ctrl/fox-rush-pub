// 畫質（反饋 #245）：auto＝掉幀自動降一級、之後順暢一段時間再升回一級（省電模式鎖 30fps 時降下去，關掉後會自己恢復）；
// high／low＝玩家在設定裡手動固定。兩套畫面（render.js、render_gl.js）共用。像素預算存在本機 fr_px，選項存在 fr_q。
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* 存不了就算了 */ } };
export const MIN_PX = 0.45e6, LOW_FX = 1e6;
/** 建構時呼叫：base 是這台裝置的預設像素預算 */
export function initQuality(v, base) {
  v.base = base; v.q = ['auto', 'high', 'low'].includes(get('fr_q')) ? get('fr_q') : 'auto';
  const saved = +(get('fr_px') || 0);
  v.budget = v.q === 'high' ? base : v.q === 'low' ? MIN_PX : saved > 0 ? Math.min(base, saved) : base;
  v.lowFx = v.budget < LOW_FX;
}
/** 掉幀：降一級（只有 auto）；已經最低回傳 false */
export function degrade(v) {
  if (v.q !== 'auto' || v.budget <= MIN_PX) return false;
  v.budget = Math.max(MIN_PX, v.budget * 0.7); v.lowFx = v.budget < LOW_FX;
  put('fr_px', String(Math.round(v.budget))); v.resize(); return true;
}
/** 順暢一段時間：升一級（只有 auto）；回到預設就不再記 */
export function upgrade(v) {
  if (v.q !== 'auto' || v.budget >= v.base) return false;
  v.budget = Math.min(v.base, v.budget / 0.7); v.lowFx = v.budget < LOW_FX;
  put('fr_px', v.budget >= v.base ? null : String(Math.round(v.budget))); v.resize(); return true;
}
export function setQuality(v, q) {
  v.q = q; put('fr_q', q === 'auto' ? null : q); put('fr_px', null);
  v.budget = q === 'low' ? MIN_PX : v.base; v.lowFx = v.budget < LOW_FX; v.resize();
}
