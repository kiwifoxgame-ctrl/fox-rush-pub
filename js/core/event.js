// 節慶活動（純函式，Node 可測）。聖誕祭：玩家本地時間 12/20–12/26 自動開，之後自動關，不用再手動拿掉。
// 測試用：網址 ?xmas=1 強制開、?xmas=0 強制關（e2e 任何一天都能截圖）；只在本機開發有效（main.js 用 DEV 判斷）。
export const XMAS = { month: 12, from: 20, to: 26, gift: 200 };
// 聖誕夜（第 17 輪）：活動中的 12/24–12/25 兩天，每關中間那盞福燈變成金福燈（靈玉 ×LAMP.gold）、主畫面掛金燈籠。
// 測試用：?xmas=eve（只在本機開發有效）＝聖誕祭＋聖誕夜；?xmas=1 只開聖誕祭、不開聖誕夜。
export const EVE = { from: 24, to: 25 };

/** 這一天是不是聖誕祭（override：'1' 開、'0' 關、其他照日期） */
export function xmasOn(date = new Date(), override = null) {
  if (override === '1' || override === 'eve') return true;
  if (override === '0') return false;
  return date.getMonth() + 1 === XMAS.month && date.getDate() >= XMAS.from && date.getDate() <= XMAS.to;
}
/** 這一天是不是聖誕夜（override 同 xmasOn；'eve' 才強制開） */
export function eveOn(date = new Date(), override = null) {
  if (override === 'eve') return true;
  if (override === '1' || override === '0') return false;
  return date.getMonth() + 1 === XMAS.month && date.getDate() >= EVE.from && date.getDate() <= EVE.to;
}
/** 本地日期字串 YYYY-MM-DD（每日紅包用） */
export const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * 今天的聖誕紅包能不能領：日期必須真的在活動期間（強制開的活動畫面也不能領），且這一天沒領過（xmasGot 是領過的日期清單）。
 * 所以就算改系統日期，一年最多也只有活動那 7 天各一次。anyDay = 本機開發測試用（?xmas=1），任何日期都算活動日。
 */
export const giftReady = (s, date = new Date(), anyDay = false) => (anyDay || xmasOn(date)) && !(s.xmasGot || []).includes(dayKey(date));
/** 領今天的紅包：成功回傳靈玉數，不能領回傳 0 */
export function claimGift(s, date = new Date(), anyDay = false) {
  if (!giftReady(s, date, anyDay)) return 0;
  s.xmasGot = [...(s.xmasGot || []), dayKey(date)].slice(-14);
  s.jade += XMAS.gift;
  return XMAS.gift;
}
