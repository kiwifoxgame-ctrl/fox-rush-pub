// 每日試煉（第 9 輪）：每天一條特別賽道＋一種試煉規則，當天第一次通過領靈玉（免費）。純函式，Node 可測。
// 聖誕祭期間（opt.xmas）賽道上另外多出聖誕禮盒（rules.js 的 GIFTBOX）。
import { TRIALS, THEMES, createRun } from './rules.js';
import { dayKey } from './event.js';

export const DAILY = { unlock: 3, jade: 150, max: 60 };   // 走到第 3 關開放；難度跟著玩家進度（前一關），最高 60

/** 某一天的試煉：規則輪流，五天一輪（跟著本地日期走） */
export function dailyOf(date = new Date()) {
  const day = dayKey(date), n = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  return { day, mod: TRIALS[n % TRIALS.length], theme: THEMES[(n * 5 + 3) % THEMES.length], seed: (n * 48271 + 11) >>> 0 };
}
export const dailyOpen = s => s.level >= DAILY.unlock;
export const dailyLevel = s => Math.max(2, Math.min(DAILY.max, s.level - 1));
/** 今天的獎勵還能不能領。只存最後領的日期、只往前走：把時鐘撥回去也不能重領 */
export const dailyReady = (s, day) => dailyOpen(s) && day > (s.daily || '');
/** 通過試煉：第一次給靈玉，回傳給了多少 */
export function claimDaily(s, day) {
  if (!dailyReady(s, day)) return 0;
  s.daily = day; s.jade += DAILY.jade; s.stat.trials++;
  return DAILY.jade;
}
export const normDaily = v => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : '');
export const dailyRun = (s, d, opt = {}) => createRun(dailyLevel(s), { hero: s.hero, up: s.up, ...opt, trial: d.mod, seed: d.seed, theme: d.theme });
