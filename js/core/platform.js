// 執行平台：Android APP（Capacitor）或網頁。網頁 = 試玩版、不賣東西；APP = 正式版（儲值＋廣告）。
const Q = new URLSearchParams(location.search);
const C = window.Capacitor;
export const IS_APP = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
/** 本機開發（127.0.0.1／localhost 的網頁，不含 APP）：測試接口 window.__fox 與 ?mockpay 只在這裡開放，公開網頁版沒有 */
export const DEV = !IS_APP && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
/** 開發測試：網頁也顯示商店與廣告按鈕，廣告用假的、購買走伺服器的 test 模式；只在本機 */
export const MOCK_PAY = DEV && Q.has('mockpay');
/** 網頁試玩上限：要等 APP 真的上架 Play 才在 config.js 打開 FR_TRIAL，否則網頁玩家會被卡住又沒有 APP 可下載 */
export const TRIAL = !IS_APP && (!!window.FR_TRIAL || Q.has('trial'));
export const PLAY_URL = window.FR_PLAY_URL || 'https://play.google.com/store/apps/details?id=com.kiwifoxculture.foxrush';
/** 雲端存檔分 slot：同一個信箱帳號，網頁試玩與 APP 的進度不互通 */
export const SLOT = IS_APP ? 'app' : 'web';
/** 啟動品牌畫面（公司標誌＋免責聲明，至少 1 秒）只在 APP 顯示；網頁版不顯示也不下載標誌。?brand=1 = 網頁強制顯示（測試用） */
export const BRAND = IS_APP || Q.get('brand') === '1';
export const plugin = name => (C && C.Plugins && C.Plugins[name]) || null;
