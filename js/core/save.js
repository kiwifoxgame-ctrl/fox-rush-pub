// 存檔（localStorage）。純函式部分可在 Node 測。
import { HEROES, UPGRADES, upCost, heroOf } from './rules.js';
import { latestNewsId } from './news.js';

export const SAVE_KEY = 'foxrush.save.v1';

export function newSave() {
  return { level: 1, jade: 0, hero: 'chili', heroes: ['chili'], up: { start: 0, power: 0, jade: 0 }, stars: {},
    lang: '', music: true, sound: true, newsSeen: latestNewsId(), tut: false, runs: 0, at: 0 };   // 全新玩家不補看舊公告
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
  m.at = Math.max(n.at || 0, o.at || 0);
  return normalize(m);
}
export function persist(store, s) { try { store.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* 無痕模式之類，不存也能玩 */ } }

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
