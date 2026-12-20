// 音樂與音效（素材沿用 FoxSurvive 自製的 mp3）。瀏覽器要等第一次點擊後才能出聲。
const GAP = { sfx_shot: 0.13, sfx_hit: 0.07, sfx_kill: 0.06, sfx_coin: 0.05, sfx_leak: 0.12, sfx_swords: 0.2, sfx_quake: 0.3 };
const VOL = { sfx_shot: 0.18, sfx_hit: 0.35, sfx_kill: 0.4, sfx_coin: 0.45, sfx_swords: 0.18, sfx_quake: 0.22 };

export class Sound {
  constructor() { this.music = true; this.sound = true; this.bgm = null; this.bgmName = ''; this.pool = {}; this.last = {}; this.unlocked = false; }
  unlock() { if (this.unlocked) return; this.unlocked = true; if (this.bgmName) this.play(this.bgmName, true); }
  sfx(name) {
    if (!this.sound || !this.unlocked) return;
    const now = performance.now() / 1000;
    if (now - (this.last[name] || 0) < (GAP[name] || 0.03)) return;
    this.last[name] = now;
    const pool = this.pool[name] || (this.pool[name] = { list: [], i: 0 });
    if (pool.list.length < 4) pool.list.push(new Audio(`audio/${name}.mp3`));
    const a = pool.list[pool.i++ % pool.list.length];
    a.volume = VOL[name] ?? 0.6;
    try { a.currentTime = 0; a.play().catch(() => {}); } catch { /* 還沒載好就算了 */ }
  }
  play(name, force) {
    if (name === this.bgmName && !force) return;
    this.bgmName = name;
    if (this.bgm) { this.bgm.pause(); this.bgm = null; }
    if (!name || !this.music || !this.unlocked) return;
    const a = new Audio(`audio/${name}.mp3`); a.loop = true; a.volume = 0.45;
    a.play().catch(() => {}); this.bgm = a;
  }
  setMusic(on) { this.music = on; this.play(this.bgmName, true); }
  setSound(on) { this.sound = on; }
}
