// 信箱帳號＋雲端存檔（選用）。沒綁信箱就完全不連線，存檔只在這個瀏覽器。
// 綁定或登入後存檔會備份到伺服器（/acct/*），別的裝置用信箱＋密碼登入就拿得到；兩邊都有存檔時用 mergeSaves 合併。
// 伺服器模組與 DualSeal／FoxSurvive／FoxTD 是同一份（acct/），改了要同步。
import { SAVE_KEY, normalize, mergeSaves, newSave, reconcile, deviceId } from './save.js';

export const ACCT_KEY = 'foxrush.acct.v1';
// 反饋 #140：這個瀏覽器的存檔上次是跟哪個帳號（playerId）同步的；換別的帳號登入時不合併，
// 前一個帳號留在這台的存檔收進 STASH（照 playerId 分開放），換回那個帳號登入時再併回去。
export const OWNER_KEY = 'foxrush.owner.v1', STASH_KEY = 'foxrush.stash.v1';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const check = {
  email: v => { v = String(v || '').trim(); if (!EMAIL.test(v)) throw new Error('bad_email'); return v; },
  pw: v => { v = String(v || ''); if (v.length < 8 || v.length > 72) throw new Error('bad_password'); return v; },
  code: v => { v = String(v || '').replace(/\D/g, ''); if (v.length !== 6) throw new Error('bad_code'); return v; },
};
export const KNOWN_ERRORS = ['bad_email', 'bad_password', 'email_taken', 'already_bound', 'too_soon', 'rate_limited', 'mail_off', 'mail_busy',
  'mail_failed', 'bad_code', 'code_not_found', 'bad_login', 'banned', 'offline', 'save_too_large', 'signed_out',
  'pay_closed', 'store_unavailable', 'not_purchased'];
/** 伺服器的語言代碼 */
export const mailLang = l => ({ 'zh-Hant': 'zh', 'zh-Hans': 'zh-CN', en: 'en', ja: 'ja' }[l] || 'zh');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const LOCAL_ONLY = ['lang', 'musicVol', 'soundVol'];   // 每台裝置各自的設定，不跟著帳號走

// slot：網頁試玩 'web' 與 APP 正式版 'app' 的雲端存檔分開放（同一個信箱帳號兩邊進度不互通）
export function createCloud({ store, base = '', fetchImpl = (...a) => fetch(...a), lang = () => 'zh-Hant', slot = 'web' }) {
  const get = k => { try { return JSON.parse(store.getItem(k)); } catch { return null; } };
  const set = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* 存不了就算了 */ } };
  base = base.replace(/\/$/, '');
  const local = () => reconcile(normalize(get(SAVE_KEY)), deviceId(store));   // 本機存檔（未記帳的靈玉變動先記到這台）
  async function call(method, path, body, token, ms = 10000) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
    try {
      const r = await fetchImpl(base + path, { method, signal: ac.signal, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: r.status, body: await r.json().catch(() => null) };
    } catch { throw new Error('offline'); } finally { clearTimeout(tm); }
  }
  const ok = r => { if (r.status === 200) return r.body; throw new Error(r.body?.error || String(r.status)); };
  const cloud = {
    st: get(ACCT_KEY) || {}, status: '', lastSync: 0, lastError: '', busy: null, again: false, timer: 0, onChange: null,
    /** 這個分頁記憶體裡的存檔屬於哪個帳號（反饋 #204：別的分頁換了帳號，這個分頁不能把舊帳號的進度寫進去） */
    owner: get(OWNER_KEY),
    /** 別的分頁換過帳號（或登出／登入別的帳號）：本機的帳號與存檔主人和這個分頁記得的不一樣 */
    stale() { const o = get(OWNER_KEY); return !!(this.owner && o && o !== this.owner) || (get(ACCT_KEY)?.playerId || '') !== (this.st.playerId || ''); },
    /** 讀回別的分頁存下的帳號狀態；回傳這個分頁的存檔是不是換了主人 */
    reload() { const o = get(OWNER_KEY), changed = !!(this.owner && o && o !== this.owner); this.st = get(ACCT_KEY) || {}; this.owner = o; return changed; },
    /** 這個分頁還拿著舊帳號的存檔：收進那個帳號在這台的暫存，不寫進現在的帳號 */
    stashStale(save) {
      if (!this.owner) return;
      const stash = get(STASH_KEY) || {}, mine = reconcile(normalize(save), deviceId(store));
      stash[this.owner] = stash[this.owner] ? mergeSaves(normalize(stash[this.owner]), mine) : mine;
      set(STASH_KEY, stash);
    },
    get email() { return this.st.email || ''; },
    get signedIn() { return !!(this.st.token && this.st.email); },
    /** 試玩白名單帳號（伺服器 TRIAL_FULL）：網頁試玩不受關卡上限 */
    get full() { return this.signedIn && !!this.st.full; },
    /** 登入在別處失效、這台自動登出了（玩家自己按登出不算）：主畫面要提示雲端備份已停止 */
    get lost() { return !this.signedIn && this.st.lost !== undefined; },
    keep() { set(ACCT_KEY, this.st); },
    async available() { try { const r = await call('GET', '/acct/ping'); return r.status === 200 && !!r.body?.mail; } catch { return false; } },
    /** 存檔有變：幾秒後備份 */
    touch() { if (!this.signedIn) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), 4000); },
    /** 抓雲端 → 和本機合併 → 本機有新東西就傳上去。回傳本機有沒有被改到 */
    sync() {
      if (!this.signedIn) return Promise.resolve(false);
      if (this.busy) { this.again = true; return this.busy; }
      if (this.stale()) return Promise.resolve(false);   // 別的分頁換了帳號：等畫面讀回新帳號再同步（main.js 的 storage 事件）
      this.busy = (async () => {
        let changed = false;
        do {
          this.again = false; this.status = 'syncing';
          try { changed = await this.once() || changed; this.status = 'ok'; this.lastSync = Date.now(); }
          catch (e) { this.status = e.message === 'offline' ? 'offline' : e.message === 'signed_out' ? '' : 'error'; this.lastError = e.message; }
        } while (this.again && this.signedIn);
        if (this.perksChanged) { this.perksChanged = false; changed = true; }
        this.busy = null; if (changed) this.onChange?.(); this.onSync?.();
        return changed;
      })();
      return this.busy;
    },
    async once() {
      for (let i = 0; i < 4; i++) {
        const r = await call('GET', '/acct/save?slot=' + slot, undefined, this.st.token);
        if (r.status === 401) { this.st = { lost: this.st.email || '' }; this.keep(); throw new Error('signed_out'); }   // 在別處改了密碼：這台登出，存檔留著；lost 讓主畫面提示（反饋 #351）
        if (this.stale()) throw new Error('signed_out');
        const srv = ok(r), mine = local();
        if (this.st.playerId && get(OWNER_KEY) !== this.st.playerId) set(OWNER_KEY, this.st.playerId);   // 這台的存檔現在跟著這個帳號
        this.owner = this.st.playerId || this.owner;
        const full = !!srv.perks?.full;   // 試玩白名單：伺服器說這個信箱解鎖全部內容
        if (!!this.st.full !== full) { this.st.full = full; this.keep(); this.perksChanged = true; }
        const all = mergeSaves(mine, srv.data ? normalize(srv.data) : null);
        for (const k of LOCAL_ONLY) all[k] = mine[k];
        const changed = !same(all, mine);
        if (changed) set(SAVE_KEY, all);
        const up = { ...all }; for (const k of LOCAL_ONLY) delete up[k];
        if (srv.data && same(up, srv.data)) return changed;
        const p = await call('PUT', '/acct/save?slot=' + slot, { baseRev: srv.rev, data: up }, this.st.token);
        if (p.status === 409) continue;
        ok(p); return changed;
      }
      throw new Error('conflict');
    },
    /** 伺服器上沒有玩家就建一個（儲值要綁在玩家身上；沒綁信箱也可以） */
    async ensurePlayer() {
      if (!this.st.token) { const g = ok(await call('POST', '/acct/guest', {})); this.st = { playerId: g.playerId, token: g.token }; this.keep(); }
      return this.st.token;
    },
    /** 帶著玩家 token 呼叫伺服器（儲值驗證用）；token 失效就重建一次玩家 */
    async api(method, path, body) {
      for (let i = 0; ; i++) {
        await this.ensurePlayer();
        const r = await call(method, path, body, this.st.token, 20000);
        if (r.status === 401 && !i && !this.st.email) { this.st = {}; this.keep(); continue; }
        return ok(r);
      }
    },
    /** 綁定第一步：寄驗證碼（還沒有伺服器上的玩家就先建一個） */
    async bindRequest(email, password) {
      for (let i = 0; ; i++) {
        await this.ensurePlayer();
        const r = await call('POST', '/acct/bind/request', { email, password, lang: mailLang(lang()) }, this.st.token);
        if (r.status === 401 && !i) { this.st = {}; this.keep(); continue; }
        return ok(r);
      }
    },
    /** 反饋 #150：登出後在同一台用新信箱綁定，新帳號從空白存檔開始（前一個帳號的存檔收進暫存，換回那個帳號登入再併回） */
    async bindConfirm(code) { const b = ok(await call('POST', '/acct/bind/confirm', { code }, this.st.token)); this.switchTo(b.playerId || this.st.playerId); this.st.email = b.email; this.keep(); await this.sync(); return b.email; },
    /** 本機存檔改跟著 playerId：存檔原本屬於另一個帳號就收進暫存、換成空白存檔；這個帳號之前留在這台的進度併回來 */
    switchTo(playerId) {
      const owner = get(OWNER_KEY), stash = get(STASH_KEY) || {};
      this.switched = !!owner && owner !== playerId;
      if (this.switched) {   // 這台的存檔是另一個帳號的：收起來，從空白存檔開始接這個帳號的雲端存檔
        const mine = local(), fresh = newSave();
        for (const k of LOCAL_ONLY) fresh[k] = mine[k];
        stash[owner] = stash[owner] ? mergeSaves(normalize(stash[owner]), mine) : mine;
        set(SAVE_KEY, fresh);
      }
      if (stash[playerId]) {   // 這個帳號之前留在這台的進度：併回來
        const mine = local(), all = mergeSaves(mine, normalize(stash[playerId]));
        for (const k of LOCAL_ONLY) all[k] = mine[k];
        set(SAVE_KEY, all); delete stash[playerId];
      }
      set(STASH_KEY, stash); if (playerId) set(OWNER_KEY, playerId); this.owner = playerId || this.owner;
    },
    /** 反饋 #151：先換好本機存檔與帳號再同步；同步失敗也已經是新帳號的存檔（畫面要照本機存檔重讀，main.js 的 acctGo） */
    async adopt(b) {
      this.switchTo(b.playerId);
      this.st = { playerId: b.playerId, token: b.token, email: b.email }; this.keep(); await this.sync(); if (this.status !== 'ok') throw new Error(this.lastError || 'offline');
    },
    async login(email, password) { await this.adopt(ok(await call('POST', '/acct/login', { email, password }))); },
    async resetRequest(email) { ok(await call('POST', '/acct/reset/request', { email, lang: mailLang(lang()) })); },
    async resetConfirm(email, code, password) { await this.adopt(ok(await call('POST', '/acct/reset/confirm', { email, code, password }))); },
    /** 登出這台：先備份，存檔留在這個瀏覽器 */
    async logout() { if (this.signedIn) { await this.sync(); try { await call('POST', '/acct/logout', {}, this.st.token); } catch { /* 離線也照樣登出 */ } } this.st = {}; this.keep(); this.status = ''; },
  };
  return cloud;
}
