// 疾行錄（第 8 輪）：跨局累積的里程碑，每項三階，達成後在主畫面領靈玉（免費）。純函式，Node 可測。
// 存檔欄位：stat = 累積數字、feats = 每項已領到第幾階。雲端合併兩者都取大，不會重領。
import { MAX_WLV } from './rules.js';

export const STATS = ['kills', 'bosses', 'peak', 'springs', 'orbs', 'urns', 'awaken', 'clean', 'lamps', 'snow', 'trials', 'gales', 'flows', 'fates', 'elites', 'furies', 'wards', 'shocks', 'dodges', 'blocks', 'opens'];
export const FEAT_JADE = [40, 100, 200];
const sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
// seal：印章上的字（裝飾，各語言相同）；xmas：聖誕限定，活動期間才列出（活動後只留還沒領的）
export const FEATS = [
  { id: 'stage',   seal: '關', goals: [3, 12, 30],      val: s => s.level - 1 },
  { id: 'stars',   seal: '星', goals: [9, 36, 90],      val: s => sum(s.stars) },
  { id: 'kills',   seal: '獸', goals: [100, 800, 3000] },
  { id: 'bosses',  seal: '王', goals: [5, 25, 80] },
  { id: 'peak',    seal: '眾', goals: [60, 200, 500] },
  { id: 'clean',   seal: '捷', goals: [1, 8, 25] },
  { id: 'awaken',  seal: '醒', goals: [1, 10, 30] },
  { id: 'urns',    seal: '寶', goals: [5, 30, 100] },
  { id: 'springs', seal: '泉', goals: [5, 30, 100] },
  { id: 'orbs',    seal: '珠', goals: [3, 20, 60] },
  { id: 'gales',   seal: '風', goals: [3, 15, 40] },   // 第 14 輪：閃過首領的狐火旋風
  { id: 'flows',   seal: '流', goals: [2, 10, 30] },   // 第 15 輪：接到流動的流泉（第 8 關起）
  { id: 'fates',   seal: '緣', goals: [3, 15, 40] },   // 第 16 輪：走進機緣門拿到好結果（第 6 關起）
  { id: 'elites',  seal: '睛', goals: [3, 15, 50] },   // 第 18 輪：打倒金睛精怪（第 7 關起）
  { id: 'furies',  seal: '威', goals: [5, 25, 80] },   // 第 21 輪：金睛加持發動次數（打倒精怪）
  { id: 'wards',   seal: '陣', goals: [3, 15, 40] },   // 第 23 輪：打倒精怪破掉金睛護陣（第 9 關起）
  { id: 'shocks',  seal: '震', goals: [2, 10, 30] },   // 第 25 輪：破陣餘震震倒的異獸（第 9 關起，一局約一隻）
  { id: 'dodges',  seal: '閃', goals: [5, 30, 100] },  // 第 26 輪：首領落雷瞄準自己那條道、落下前閃開
  { id: 'blocks',  seal: '護', goals: [3, 15, 50] },   // 第 28 輪：護盾（護身靈符、緋櫻開局那層）擋下的次數
  { id: 'opens',   seal: '隙', goals: [5, 30, 100] },  // 第 30 輪：首領破綻打開的次數（閃過瞄準的落雷或狐火旋風）
  { id: 'trials',  seal: '試', goals: [1, 7, 30] },
  { id: 'heroes',  seal: '仙', goals: [2, 5, 8],        val: s => s.heroes.length },
  { id: 'lamps',   seal: '福', goals: [3, 12, 30], xmas: true },
  { id: 'snow',    seal: '雪', goals: [2, 8, 20], xmas: true },
];

const int = v => Math.min(1e9, Math.max(0, Math.floor(+v || 0)));
/** save.js normalize 會呼叫 */
export function normalizeFeats(s) {
  const st = {}, f = {};
  for (const k of STATS) st[k] = int(s.stat?.[k]);
  for (const x of FEATS) f[x.id] = Math.min(x.goals.length, int(s.feats?.[x.id]));
  s.stat = st; s.feats = f;
  return s;
}
export function mergeFeats(m, a, b) {
  for (const k of STATS) m.stat[k] = Math.max(int(a.stat?.[k]), int(b.stat?.[k]));
  for (const x of FEATS) m.feats[x.id] = Math.max(int(a.feats?.[x.id]), int(b.feats?.[x.id]));
  return m;
}

/** 一局結束把數字記進存檔；中途放棄的局不記（不會走到結算） */
export function recordRun(s, run, xmas = false) {
  const st = s.stat, win = run.phase === 'win';
  st.kills += run.kills; st.springs += run.springs || 0; st.urns += run.urns || 0; st.lamps += run.lamps || 0;
  st.orbs += run.orbs || 0; st.gales += run.gales || 0; st.flows += run.flowGot || 0; st.fates += run.fates || 0; st.elites += run.elites || 0; st.furies += run.furies || 0; st.wards += run.wards || 0; st.shocks += run.shocks || 0; st.dodges += run.dodges || 0; st.blocks += run.blocks || 0; st.opens += run.opens || 0;
  if (xmas) st.snow += run.orbs || 0;
  st.peak = Math.max(st.peak, run.peak);
  if (run.wlv >= MAX_WLV) st.awaken++;
  if (win) { st.bosses++; if (!run.hurt) st.clean++; }
  return s;
}

/** 某一項現在的狀況：tier 已領幾階、goal 下一階目標（全領完是 0）、cur 目前數字、ready 能不能領 */
export function featState(s, f) {
  const tier = s.feats[f.id], cur = f.val ? f.val(s) : s.stat[f.id], done = tier >= f.goals.length;
  return { tier, cur, done, goal: done ? 0 : f.goals[tier], jade: done ? 0 : FEAT_JADE[tier], ready: !done && cur >= f.goals[tier] };
}
/** 已達成的階數（含已領），結算時比較前後有沒有新達成 */
export const featReached = s => FEATS.reduce((n, f) => n + Math.max(s.feats[f.id], f.goals.filter(g => (f.val ? f.val(s) : s.stat[f.id]) >= g).length), 0);
/** 要列出的項目：能領的排前面、全部領完的排最後 */
export function featList(s, xmas = false) {
  const rank = f => { const x = featState(s, f); return x.ready ? 0 : x.done ? 2 : 1; };
  return FEATS.filter(f => !f.xmas || xmas || featState(s, f).ready).sort((a, b) => rank(a) - rank(b));
}
export const readyCount = s => FEATS.filter(f => featState(s, f).ready).length;
/** 領一階，回傳靈玉數（不能領是 0） */
export function claimFeat(s, id) {
  const f = FEATS.find(x => x.id === id);
  if (!f) return 0;
  const x = featState(s, f);
  if (!x.ready) return 0;
  s.feats[id]++; s.jade += x.jade;
  return x.jade;
}
/** 全部領完（同一項可能一次領好幾階） */
export function claimAll(s) {
  let n = 0;
  for (const f of FEATS) for (let j; (j = claimFeat(s, f.id));) n += j;
  return n;
}
