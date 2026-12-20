// 儲值：APP 用 Google Play Billing（cordova-plugin-purchase，全域 CdvPurchase），網頁試玩版不賣東西。
// 流程：玩家按購買 → Play 付款 → approved → 伺服器 /acct/iap/verify 驗證並記帳 → 發獎勵、存檔 → finish（消耗型 consume、非消耗型 acknowledge）。
// APP 在發完獎勵前被關掉也沒關係：下次啟動外掛會再送一次 approved，伺服器回同一張訂單、用戶端用 orderId 去重。
// ?mockpay：網頁上假裝購買（token "test:..."），要配本機伺服器 IAP_MODE=test。
import { IS_APP, MOCK_PAY } from './platform.js';
import { PRODUCTS, productOf } from './shop.js';

export function createIap({ cloud, onGrant, onError = () => {} }) {
  let store = null, CP = null, inited = false;
  const waiting = new Map();   // productId → { resolve }
  const iap = {
    prices: {},   // productId → Play 顯示的在地價格字串（例：NT$150.00）
    get available() { return IS_APP || MOCK_PAY; },
    get ready() { return MOCK_PAY || (!!store && inited); },
    async verify(productId, token) {
      const r = await cloud.api('POST', '/acct/iap/verify', { productId, token });
      onGrant(r.productId, r.orderId);
      return r;
    },
    init() {
      if (!IS_APP || inited) return;
      CP = window.CdvPurchase;
      if (!CP) { document.addEventListener('deviceready', () => iap.init(), { once: true }); return; }
      store = CP.store;
      const G = CP.Platform.GOOGLE_PLAY;
      store.register(PRODUCTS.map(p => ({ id: p.id, platform: G, type: p.nc ? CP.ProductType.NON_CONSUMABLE : CP.ProductType.CONSUMABLE })));
      store.when()
        .productUpdated(p => { const pr = p.pricing; if (pr && pr.price) iap.prices[p.id] = pr.price; })
        .approved(async tx => {
          const id = tx.products && tx.products[0] && tx.products[0].id, token = tx.purchaseId;
          const w = waiting.get(id); waiting.delete(id);
          try { await iap.verify(id, token); await tx.finish(); w?.resolve(true); }
          catch (e) { onError(e); w?.resolve(false); }   // 沒 finish：Play 三天內會退款，下次啟動也會再試
        });
      store.error(e => { if (e && e.code !== CP.ErrorCode.PAYMENT_CANCELLED) onError(new Error(e.message || 'store_error')); });
      store.initialize([G]).then(() => { inited = true; }).catch(e => onError(e));
    },
    /** 購買：回 true = 已發貨 */
    async buy(id) {
      if (!productOf(id)) return false;
      if (MOCK_PAY && !IS_APP) {
        try { await iap.verify(id, 'test:' + id + ':' + Date.now() + Math.random()); return true; } catch (e) { onError(e); return false; }
      }
      if (!store) return false;
      const p = store.get(id, CP.Platform.GOOGLE_PLAY), offer = p && p.getOffer();
      if (!offer) { onError(new Error('store_unavailable')); return false; }
      return new Promise(resolve => {
        waiting.set(id, { resolve });
        offer.order().then(err => { if (err) { waiting.delete(id); if (err.code !== CP.ErrorCode.PAYMENT_CANCELLED) onError(new Error(err.message || 'store_error')); resolve(false); } });
      });
    },
    /** 恢復購買：伺服器記得的非消耗型＋Play 上這個 Google 帳號擁有的 */
    async restore() {
      let n = 0;
      try { for (const id of (await cloud.api('GET', '/acct/iap/owned')).owned) { onGrant(id, ''); n++; } } catch (e) { onError(e); }
      if (store) {
        await store.restorePurchases().catch(() => {});
        for (const tx of store.localTransactions || []) {
          const id = tx.products && tx.products[0] && tx.products[0].id;
          if (productOf(id)?.nc && tx.purchaseId) { try { await iap.verify(id, tx.purchaseId); n++; } catch { /* 下一筆 */ } }
        }
      }
      return n;
    },
  };
  return iap;
}
