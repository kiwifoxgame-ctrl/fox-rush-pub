// 每日試煉（第 9 輪）：每天一條特別賽道＋一種試煉規則，當天第一次通過領靈玉（免費）。純函式，Node 可測。
// 聖誕祭期間（opt.xmas）賽道上另外多出聖誕禮盒（rules.js 的 GIFTBOX）。
import { TRIALS, THEMES, createRun } from './rules.js';
import { dayKey } from './event.js';

export const DAILY = { unlock: 3, jade: 150, max: 60 };   // 走到第 3 關開放；難度跟著玩家進度（前一關），最高 60

/** 某一天的試煉：規則六天一輪（跟著本地日期走）；場景每 12 天往後錯一格，72 天內六種規則各配過十二個場景（反饋 #261；+6 讓改版當下這 12 天的場景不變） */
export function dailyOf(date = new Date()) {
  const day = dayKey(date), n = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  return { day, mod: TRIALS[n % TRIALS.length], theme: THEMES[(n * 5 + 3 + Math.floor(n / 12) + 6) % THEMES.length], seed: (n * 48271 + 11) >>> 0 };
}
export const dailyOpen = s => s.level >= DAILY.unlock;
export const dailyLevel = s => Math.max(2, Math.min(DAILY.max, s.level - 1));
/** 今天的獎勵還能不能領。反饋 #61：記每個領過的日期（days），同一天只能領一次；
 *  時鐘撥快領了之後再撥回來，今天照樣能領，撥快那天真的到了就不能再領（不會長時間卡在「已領取」） */
export const dailyReady = (s, day) => dailyOpen(s) && !normDays(s.days, s.daily).includes(day);
/** 通過試煉：第一次給靈玉，回傳給了多少 */
export function claimDaily(s, day) {
  if (!dailyReady(s, day)) return 0;
  s.days = normDays([...normDays(s.days, s.daily), day]);
  if (day > (s.daily || '')) s.daily = day;
  s.jade += DAILY.jade; s.stat.trials++;
  return DAILY.jade;
}
export const normDaily = v => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : '');
/** 領過獎的日期：去重、排序、留最近 400 筆；舊存檔只有 daily（最後領的那天）就從它開始 */
export const normDays = (v, last) => {
  const a = (Array.isArray(v) ? v : []).filter(x => normDaily(x));
  if (!a.length && normDaily(last)) a.push(last);
  return [...new Set(a)].sort().slice(-400);
};
export const dailyRun = (s, d, opt = {}) => createRun(dailyLevel(s), { hero: s.hero, up: s.up, ...opt, trial: d.mod, seed: d.seed, theme: d.theme });
