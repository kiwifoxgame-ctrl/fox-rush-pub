// 節慶活動（純函式，Node 可測）。聖誕祭：玩家本地時間 12/20–12/26 自動開，之後自動關，不用再手動拿掉。
// 測試用：網址 ?xmas=1 強制開、?xmas=0 強制關（e2e 任何一天都能截圖）。
export const XMAS = { month: 12, from: 20, to: 26, gift: 200 };

/** 這一天是不是聖誕祭（override：'1' 開、'0' 關、其他照日期） */
export function xmasOn(date = new Date(), override = null) {
  if (override === '1') return true;
  if (override === '0') return false;
  return date.getMonth() + 1 === XMAS.month && date.getDate() >= XMAS.from && date.getDate() <= XMAS.to;
}
/** 本地日期字串 YYYY-MM-DD（每日紅包用） */
export const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** 今天的聖誕紅包領過沒（xmasGot 是領過的日期清單） */
export const giftReady = (s, date = new Date()) => !(s.xmasGot || []).includes(dayKey(date));
/** 領今天的紅包：成功回傳靈玉數，已領過回傳 0 */
export function claimGift(s, date = new Date()) {
  if (!giftReady(s, date)) return 0;
  s.xmasGot = [...(s.xmasGot || []), dayKey(date)].slice(-14);
  s.jade += XMAS.gift;
  return XMAS.gift;
}
