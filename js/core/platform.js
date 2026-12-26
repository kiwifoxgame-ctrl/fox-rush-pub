// 執行平台：Android APP（Capacitor）或網頁。網頁 = 試玩版、不賣東西；APP = 正式版（儲值＋廣告）。
const Q = new URLSearchParams(location.search);
const C = window.Capacitor;
export const IS_APP = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
/** 本機開發（不含 APP） */
export const DEV = !IS_APP && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
/** 開發測試用；只在本機 */
export const MOCK_PAY = DEV && Q.has('mockpay');
/** 網頁試玩上限 */
export const TRIAL = !IS_APP && (!!window.FR_TRIAL || Q.has('trial'));
export const PLAY_URL = window.FR_PLAY_URL || 'https://play.google.com/store/apps/details?id=com.kiwifoxculture.foxrush';
/** 雲端存檔分 slot：同一個信箱帳號，網頁試玩與 APP 的進度不互通 */
export const SLOT = IS_APP ? 'app' : 'web';
/** 啟動品牌畫面（公司標誌＋免責聲明，至少 1 秒）只在 APP 顯示；網頁版不顯示也不下載標誌 */
export const BRAND = IS_APP || Q.get('brand') === '1';
export const plugin = name => (C && C.Plugins && C.Plugins[name]) || null;
