// 廣告：APP 用 AdMob（@capacitor-community/admob），網頁試玩版不放廣告；?mockpay 用假廣告測流程。
// 廣告單元 ID 放 config.js 的 window.FR_ADS（沒設就用 Google 公開的測試 ID，不會產生收入也不會違規）。
// 買了「去廣告」：插頁不放、獎勵廣告直接給獎勵。
// 預載：初始化後先各載一則獎勵／插頁廣告，每播完一則馬上載下一則；
// 點獎勵廣告時還沒載好 → onLoading(true) 顯示全螢幕「廣告載入中」（可取消，最多等 LOAD_WAIT）。
import { IS_APP, MOCK_PAY, plugin } from './platform.js';

const TEST_IDS = { rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' };
const LOAD_WAIT = 15000;
const MOCK_LOAD = 900;   // ?mockpay 假廣告的載入時間
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function createAds({ noAds = () => false, onShow = () => {}, onHide = () => {}, onLoading = () => {} } = {}) {
  const cfg = window.FR_ADS || {};
  const ids = { rewarded: cfg.rewarded || TEST_IDS.rewarded, interstitial: cfg.interstitial || TEST_IDS.interstitial };
  const testing = !cfg.rewarded;
  const admob = IS_APP ? plugin('AdMob') : null;
  const mock = MOCK_PAY && !admob;
  let ready = null, busy = false, cancelWait = null;
  // 每種廣告一個槽：job = 正在載入的 Promise<boolean>，loaded = 已載好可以直接播
  const slot = { rewarded: { job: null, loaded: false }, interstitial: { job: null, loaded: false } };

  function load(kind) {
    const sl = slot[kind];
    if (sl.loaded) return Promise.resolve(true);
    if (sl.job) return sl.job;
    if (!admob && !mock) return Promise.resolve(false);
    sl.job = (async () => {
      try {
        if (mock) await sleep(MOCK_LOAD);
        else {
          await ads.init();
          if (kind === 'rewarded') await admob.prepareRewardVideoAd({ adId: ids.rewarded, isTesting: testing });
          else await admob.prepareInterstitial({ adId: ids.interstitial, isTesting: testing });
        }
        sl.loaded = true; return true;
      } catch (e) { console.warn('ad load', kind, e); return false; }
      finally { sl.job = null; }
    })();
    return sl.job;
  }
  function preload(kind) { if (!noAds()) load(kind); }
  /** 播完（或播放失敗）後清掉這則，接著預載下一則 */
  function used(kind) { slot[kind].loaded = false; setTimeout(() => preload(kind), 0); }

  const ads = {
    lastInterstitial: 0,
    /** 上一次失敗的原因：'closed' 沒看完、'load' 載入失敗或逾時、'cancel' 玩家取消等待 */
    lastError: '',
    /** 有沒有廣告可看（決定要不要顯示「看廣告」按鈕） */
    get available() { return noAds() || !!admob || MOCK_PAY; },
    /** 測試用：目前各槽是否已載好 */
    get loaded() { return { rewarded: slot.rewarded.loaded, interstitial: slot.interstitial.loaded }; },
    init() {
      if (mock) { preload('rewarded'); preload('interstitial'); return Promise.resolve(); }
      if (!admob) return Promise.resolve();
      if (ready) return ready;
      ready = (async () => {
        try {
          await admob.initialize({ initializeForTesting: testing });
          // 歐盟等地區的同意表單（UMP）；不需要的地區直接略過
          const info = await admob.requestConsentInfo().catch(() => null);
          if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable) await admob.showConsentForm().catch(() => {});
        } catch (e) { console.warn('admob init', e); }
      })();
      ready.then(() => { preload('rewarded'); preload('interstitial'); });
      return ready;
    },
    /** 全螢幕「廣告載入中」的取消鈕 */
    cancelLoading() { if (cancelWait) cancelWait(); },
    /** 獎勵廣告：看完回 true；沒看完、載入失敗、取消回 false（原因在 lastError） */
    async rewarded() {
      ads.lastError = '';
      if (noAds()) return true;
      if (busy) return false;
      if (!admob && !mock) { ads.lastError = 'load'; return false; }
      busy = true;
      try {
        if (!slot.rewarded.loaded) {
          onLoading(true);
          const r = await Promise.race([
            load('rewarded').then(ok => ok ? 'ok' : 'load'),
            sleep(LOAD_WAIT).then(() => 'load'),
            new Promise(res => { cancelWait = () => res('cancel'); }),
          ]);
          cancelWait = null; onLoading(false);
          if (r !== 'ok') { ads.lastError = r; return false; }
        }
        onShow();
        try {
          if (mock) { await sleep(600); return true; }
          const item = await admob.showRewardVideoAd();
          if (!item) ads.lastError = 'closed';
          return !!item;
        } catch (e) { console.warn('rewarded', e); ads.lastError = 'closed'; return false; }
        finally { used('rewarded'); onHide(); }
      } finally { busy = false; cancelWait = null; }
    },
    /** 插頁廣告（關卡之間）：有預載好才播，沒好就跳過（不讓玩家等），接著預載 */
    async interstitial() {
      if (noAds() || busy || (!admob && !mock)) return;
      if (!slot.interstitial.loaded) { preload('interstitial'); return; }
      busy = true; onShow();
      try {
        if (mock) await sleep(300);
        else await admob.showInterstitial();
        ads.lastInterstitial = Date.now();
      } catch (e) { console.warn('interstitial', e); }
      finally { used('interstitial'); busy = false; onHide(); }
    },
  };
  return ads;
}
