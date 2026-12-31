// 存檔（localStorage）。純函式部分可在 Node 測。
import { HEROES, UPGRADES, upCost, heroOf } from './rules.js';
import { latestNewsId } from './news.js';
import { normalizeShop, mergeShop } from './shop.js';
import { normalizeFeats, mergeFeats, STATS } from './feats.js';
import { normDaily, normDays } from './daily.js';
import { normTales } from './tales.js';

export const SAVE_KEY = 'foxrush.save.v1';
export const DEV_KEY = 'foxrush.dev.v1';

// ---------- 靈玉與疾行錄累積數字的分帳（反饋 #47 #56 #350 #297） ----------
// 每台裝置（瀏覽器）各記自己賺了多少、花了多少（jl）、各項累積數字加了多少（sl）；合併時同一台取大、不同台相加，
// 所以兩台離線各玩各的、或時鐘被調過，賺的不會不見、花掉的也不會回來。jb／sb 是改版前存檔原有的數字（底數）。
// 改版前的存檔沒有 jb：靈玉照舊跟晚存的那份（第一次存檔時才建分帳）。peak 是最高紀錄，不分帳、照舊取大。
const ADD = STATS.filter(k => k !== 'peak');
const int0 = v => Math.max(0, Math.floor(+v || 0));
const num = v => (typeof v === 'number' && isFinite(v) ? Math.floor(v) : undefined);
const sumJ = s => Object.values(s.jl || {}).reduce((a, [e, x]) => a + e - x, s.jb || 0);
const sumS = (s, k) => Object.values(s.sl || {}).reduce((a, o) => a + (o[k] || 0), s.sb?.[k] || 0);
export function deviceId(store) {
  try { let d = store.getItem(DEV_KEY); if (!d) { d = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); store.setItem(DEV_KEY, d); } return d; } catch { return 'x'; }
}
/** 把存檔上的靈玉、累積數字和分帳對不上的差額記到這台裝置（dev）名下；改版前的存檔先建底數 */
export function reconcile(s, dev) {
  if (s.jb === undefined) { s.jb = s.jade; s.jl = {}; s.sb = { ...s.stat }; s.sl = {}; return s; }
  const j = sumJ(s), diff = s.jade - Math.max(0, j);
  if (diff) { const e = s.jl[dev] || [0, 0]; s.jl[dev] = diff > 0 ? [e[0] + diff, e[1]] : [e[0], e[1] - diff]; }
  s.jade = Math.max(0, sumJ(s));
  for (const k of ADD) { const d = s.stat[k] - sumS(s, k); if (d > 0) { (s.sl[dev] ||= {})[k] = (s.sl[dev][k] || 0) + d; } s.stat[k] = sumS(s, k); }
  return s;
}
function normLedger(s, raw) {
  const jb = num(raw.jb);
  if (jb === undefined) { delete s.jb; delete s.jl; delete s.sb; delete s.sl; return; }
  s.jb = Math.max(0, jb); s.jl = {}; s.sb = {}; s.sl = {};
  for (const [d, v] of Object.entries(raw.jl || {})) if (Array.isArray(v)) s.jl[String(d).slice(0, 24)] = [int0(v[0]), int0(v[1])];
  for (const k of ADD) s.sb[k] = int0(raw.sb?.[k]);
  for (const [d, o] of Object.entries(raw.sl || {})) { if (!o || typeof o !== 'object') continue; const x = {}; for (const k of ADD) if (o[k]) x[k] = int0(o[k]); s.sl[String(d).slice(0, 24)] = x; }
}
function mergeLedger(m, a, b) {
  if (a.jb === undefined && b.jb === undefined) return;   // 兩份都是改版前的存檔：照舊
  a = reconcile(normalize(a), '_'); b = reconcile(normalize(b), '_');   // 還沒記進分帳的差額先記在「_」
  m.jb = Math.max(a.jb, b.jb); m.jl = {}; m.sb = {}; m.sl = {};
  for (const d of new Set([...Object.keys(a.jl), ...Object.keys(b.jl)])) { const x = a.jl[d] || [0, 0], y = b.jl[d] || [0, 0]; m.jl[d] = [Math.max(x[0], y[0]), Math.max(x[1], y[1])]; }
  for (const k of ADD) m.sb[k] = Math.max(a.sb[k] || 0, b.sb[k] || 0);
  for (const d of new Set([...Object.keys(a.sl), ...Object.keys(b.sl)])) { const x = a.sl[d] || {}, y = b.sl[d] || {}, o = {}; for (const k of ADD) { const v = Math.max(x[k] || 0, y[k] || 0); if (v) o[k] = v; } m.sl[d] = o; }
  m.jade = Math.max(0, sumJ(m));
  for (const k of ADD) m.stat[k] = sumS(m, k);
}

export function newSave() {
  return normalizeFeats({ level: 1, jade: 0, hero: 'chili', heroes: ['chili'], up: { start: 0, power: 0, jade: 0 }, stars: {},
    lang: '', musicVol: 1, soundVol: 1, newsSeen: latestNewsId(), tut: false, runs: 0, at: 0, owned: {}, orders: [], trialCap: 0, xmasGot: [], daily: '', days: [], tales: [], jb: 0, jl: {}, sb: {}, sl: {} });   // 全新玩家不補看舊公告
}
export function normalize(raw) {
  const d = newSave();
  if (!raw || typeof raw !== 'object') return d;
  const s = { ...d, ...raw, up: { ...d.up, ...(raw.up || {}) }, stars: { ...(raw.stars || {}) } };
  s.level = Math.max(1, Math.floor(+s.level || 1));
  s.jade = Math.max(0, Math.floor(+s.jade || 0));
  s.heroes = Array.isArray(s.heroes) ? s.heroes.filter(h => HEROES.some(x => x.id === h)) : ['chili'];
  if (!s.heroes.includes('chili')) s.heroes.unshift('chili');
  if (!s.heroes.includes(s.hero)) s.hero = 'chili';
  for (const k in UPGRADES) s.up[k] = Math.max(0, Math.min(UPGRADES[k].max, Math.floor(+s.up[k] || 0)));
  s.at = Math.max(0, +s.at || 0);
  // 音量 0–1（舊存檔是開／關：關 → 0）
  const vol = (v, old) => (v === undefined || v === null || v === '' || isNaN(+v) ? (old === false ? 0 : 1) : Math.max(0, Math.min(1, +v)));
  s.musicVol = vol(raw.musicVol, raw.music); s.soundVol = vol(raw.soundVol, raw.sound);
  delete s.music; delete s.sound;
  // 聖誕祭每日紅包領過的日期（YYYY-MM-DD，留最近 14 筆）
  s.xmasGot = Array.isArray(s.xmasGot) ? s.xmasGot.filter(x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x)).slice(-14) : [];
  s.daily = normDaily(s.daily);   // 每日試煉最後領獎的日期
  s.days = normDays(s.days, s.daily);   // 每日試煉領過獎的日期（反饋 #61）
  s.tales = normTales(s.tales);   // 行旅圖卷讀過哪幾張
  normalizeShop(s); normalizeFeats(s); normLedger(s, raw);
  return s;
}
export function load(store) {
  try { return normalize(JSON.parse(store.getItem(SAVE_KEY))); } catch { return newSave(); }
}
/** 兩份存檔合併（本機與雲端）：以比較晚存的那份為底（靈玉、選的角色跟它），進度類的東西取兩邊較多的 */
export function mergeSaves(a, b) {
  if (!a || !b) return normalize(a || b);
  const n = (b.at || 0) > (a.at || 0) ? b : a, o = n === a ? b : a;
  const m = normalize(n);
  m.level = Math.max(n.level || 1, o.level || 1);
  m.heroes = HEROES.map(h => h.id).filter(id => (n.heroes || []).includes(id) || (o.heroes || []).includes(id));
  for (const k in UPGRADES) m.up[k] = Math.max(n.up?.[k] || 0, o.up?.[k] || 0);
  for (const k of new Set([...Object.keys(n.stars || {}), ...Object.keys(o.stars || {})])) m.stars[k] = Math.max(n.stars?.[k] || 0, o.stars?.[k] || 0);
  m.runs = Math.max(n.runs || 0, o.runs || 0);
  m.newsSeen = Math.max(n.newsSeen || 0, o.newsSeen || 0);
  m.tut = !!(n.tut || o.tut);
  m.xmasGot = [...new Set([...(n.xmasGot || []), ...(o.xmasGot || [])])].sort();   // 兩台都領過的日期都算，不會重領
  m.daily = [normDaily(n.daily), normDaily(o.daily)].sort()[1];
  m.days = [...normDays(n.days, n.daily), ...normDays(o.days, o.daily)];
  m.tales = [...normTales(n.tales), ...normTales(o.tales)];   // 讀過的取聯集（normalize 會去重），不會重領
  m.at = Math.max(n.at || 0, o.at || 0);
  mergeShop(m, n, o); mergeFeats(m, n, o); mergeLedger(m, n, o);
  return normalize(m);
}
/** 存到本機（先把靈玉與累積數字的變動記進這台的分帳）。存不了（無痕、空間滿、禁止網站儲存）回傳 false，畫面要提示 */
export function persist(store, s) { reconcile(s, deviceId(store)); try { store.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; } }

export function buyUpgrade(s, id) {
  const lv = s.up[id];
  if (lv >= UPGRADES[id].max) return false;
  const c = upCost(id, lv);
  if (s.jade < c) return false;
  s.jade -= c; s.up[id] = lv + 1;
  return true;
}
export function buyHero(s, id) {
  const h = heroOf(id);
  if (h.id !== id || s.heroes.includes(id) || s.jade < h.price) return false;
  s.jade -= h.price; s.heroes.push(id); s.hero = id;
  return true;
}
/** 一局結束：加靈玉、記星數、過關就開下一關 */
export function applyResult(s, level, res) {
  s.jade += res.jade; s.runs++;
  if (res.win) {
    s.stars[level] = Math.max(s.stars[level] || 0, res.stars);
    if (level >= s.level) s.level = level + 1;
  }
  return s;
}
