// 儲值商品、廣告獎勵、網頁試玩上限：純函式（Node 測得到，伺服器 server.js 也 import 這份商品表）。
// 價格是使用者 2026-12-20 同意的（docs: C:\ClaudeWorkSpace\documents\monetization-plan.html），改價或加商品要先問使用者。
// Google Play Console 的商品 ID 要和這裡的 id 一字不差；nc = 非消耗型（買一次永久有效）。

export const PRODUCTS = [
  { id: 'noads',     price: 150, nc: true },                 // 去插頁廣告；獎勵廣告直接給獎勵
  { id: 'starter',   price: 30,  nc: true, jade: 2000, minLevel: 2 },   // 新手禮：靈玉＋開局分身永久 +5（過第 1 關才出現）
  { id: 'allheroes', price: 190, nc: true },                 // 解鎖全部角色
  { id: 'jade1',     price: 30,  jade: 800 },
  { id: 'jade2',     price: 150, jade: 4500 },
  { id: 'jade3',     price: 490, jade: 16000 },
];
export const productOf = id => PRODUCTS.find(p => p.id === id) || null;
export const STARTER_CLONES = 5;     // 新手禮的開局分身
export const AD_START_CLONES = 10;   // 看廣告換這一局的開局分身
export const AD_DOUBLE = 2;          // 看廣告結算靈玉倍數
export const INTERSTITIAL_EVERY = 3; // 每 3 關（換場景）一次插頁
export const INTERSTITIAL_GAP = 180_000;   // 插頁至少隔 3 分鐘
const ORDERS_KEEP = 60;

/** 存檔裡和儲值有關的欄位（save.js normalize 會呼叫） */
export function normalizeShop(s) {
  const owned = {};
  for (const p of PRODUCTS) if (p.nc && s.owned && s.owned[p.id]) owned[p.id] = true;
  s.owned = owned;
  s.orders = Array.isArray(s.orders) ? s.orders.filter(x => typeof x === 'string').slice(-ORDERS_KEEP) : [];
  s.trialCap = Math.max(0, Math.floor(+s.trialCap || 0));
  return s;
}
/** 兩份存檔合併：買過的都留、訂單聯集、試玩上限取大 */
export function mergeShop(m, a, b) {
  for (const p of PRODUCTS) if (p.nc && (a.owned?.[p.id] || b.owned?.[p.id])) m.owned[p.id] = true;
  m.orders = [...new Set([...(a.orders || []), ...(b.orders || [])])].slice(-ORDERS_KEEP);
  m.trialCap = Math.max(a.trialCap || 0, b.trialCap || 0);
  return m;
}

/**
 * 發放一筆已驗證的購買。同一張訂單只發一次（orders 記最近的訂單號）。
 * @returns {boolean} 有沒有真的發
 */
export function applyGrant(s, id, orderId, heroIds = []) {
  const p = productOf(id);
  if (!p) return false;
  if (orderId && s.orders.includes(orderId)) return false;
  if (p.nc && s.owned[id]) { if (orderId) s.orders = [...s.orders, orderId].slice(-ORDERS_KEEP); return false; }   // 恢復購買：已經有了
  if (p.jade) s.jade += p.jade;
  if (p.nc) s.owned[id] = true;
  if (id === 'allheroes') for (const h of heroIds) if (!s.heroes.includes(h)) s.heroes.push(h);
  if (orderId) s.orders = [...s.orders, orderId].slice(-ORDERS_KEEP);
  return true;
}
export const noAds = s => !!s.owned.noads;
export const startBonus = s => (s.owned.starter ? STARTER_CLONES : 0);
/** 商店要列出的商品（新手禮過第 1 關才出現；買過的非消耗品仍列出、顯示已擁有） */
export const shopList = s => PRODUCTS.filter(p => !p.minLevel || s.level >= p.minLevel);
/** 這一關結束後要不要放插頁 */
export const wantsInterstitial = (s, level, win, lastAt, now) =>
  !noAds(s) && win && level % INTERSTITIAL_EVERY === 0 && now - (lastAt || 0) >= INTERSTITIAL_GAP;

// ---------- 網頁試玩 ----------
// 網頁版是試玩、APP 是正式版，進度不互通。試玩上限第一次生效時，每份存檔各記一次 trialCap，之後固定不變：
// 老玩家已經超過預定上限的，上限調到「目前進度＋1」，不會突然被卡住（使用者 2026-12-20 的規定）。
export const TRIAL_BASE = 12;
export function ensureTrialCap(s) {
  if (!s.trialCap) s.trialCap = Math.max(TRIAL_BASE, s.level + 1);
  return s.trialCap;
}
export const trialBlocks = (s, level) => level > ensureTrialCap(s);
