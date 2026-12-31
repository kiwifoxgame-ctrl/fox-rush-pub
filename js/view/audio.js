// 音樂與音效（素材沿用 FoxSurvive 自製的 mp3）。瀏覽器要等第一次點擊後才能出聲。
const GAP = { sfx_shot: 0.13, sfx_hit: 0.07, sfx_kill: 0.06, sfx_coin: 0.05, sfx_leak: 0.12, sfx_swords: 0.2, sfx_quake: 0.3 };
const VOL = { sfx_shot: 0.18, sfx_hit: 0.35, sfx_kill: 0.4, sfx_coin: 0.45, sfx_swords: 0.18, sfx_quake: 0.22 };

// 實際音量 = 素材基準音量 × 設定的音量（0–1，0 = 靜音）
const BGM_VOL = 0.45;
const clamp01 = v => Math.max(0, Math.min(1, +v || 0));
export class Sound {
  constructor() { this.musicVol = 1; this.soundVol = 1; this.paused = false; this.bgm = null; this.bgmName = ''; this.pool = {}; this.last = {}; this.unlocked = false; }
  unlock() { if (this.unlocked) return; this.unlocked = true; if (this.bgmName) this.play(this.bgmName, true); }
  sfx(name) {
    if (this.soundVol <= 0 || !this.unlocked) return;
    const now = performance.now() / 1000;
    if (now - (this.last[name] || 0) < (GAP[name] || 0.03)) return;
    this.last[name] = now;
    const pool = this.pool[name] || (this.pool[name] = { list: [], i: 0 });
    if (pool.list.length < 4) {
      const n = new Audio(`audio/${name}.mp3`);
      // 下載失敗（斷線、被中斷）的不留在池子裡，下次要放時重新下載（反饋 #164：原本失敗一次整場都沒聲音）
      n.addEventListener('error', () => { const i = pool.list.indexOf(n); if (i >= 0) pool.list.splice(i, 1); }, { once: true });
      pool.list.push(n);
    }
    const a = pool.list[pool.i++ % pool.list.length];
    a.volume = (VOL[name] ?? 0.6) * this.soundVol;
    try { a.currentTime = 0; a.play().catch(() => {}); } catch { /* 還沒載好就算了 */ }
  }
  play(name, force) {
    if (name === this.bgmName && !force) return;
    this.bgmName = name;
    if (this.bgm) { this.bgm.pause(); this.bgm = null; }
    if (!name || !this.musicOn || !this.unlocked) return;
    const a = new Audio(`audio/${name}.mp3`); a.loop = true; a.volume = BGM_VOL * this.musicVol;
    a.play().catch(() => {}); this.bgm = a;
  }
  get musicOn() { return this.musicVol > 0 && !this.paused && !this.hidden; }
  /** 反饋 #227：頁面切到背景（別的分頁、手機回桌面）時停音樂，回來再接著放 */
  setHidden(h) { h = !!h; if (h === !!this.hidden) return; this.hidden = h; if (h) { if (this.bgm) this.bgm.pause(); } else if (this.bgm && this.musicOn) this.bgm.play().catch(() => {}); else this.play(this.bgmName, true); }
  /** 音樂音量：有在放就直接改音量（拖動時不重播），從 0 拉上來或拉到 0 才開／停 */
  setMusicVol(v) {
    this.musicVol = clamp01(v);
    if (this.bgm && this.musicOn) this.bgm.volume = BGM_VOL * this.musicVol;
    else if (!!this.bgm !== this.musicOn) this.play(this.bgmName, true);
  }
  setSoundVol(v) { this.soundVol = clamp01(v); }
  /** 廣告播放時暫停音樂 */
  pauseMusic(p) { this.paused = !!p; this.play(this.bgmName, true); }
}
