// 局內畫面（WebGL／PixiJS 版）：和 render.js（Canvas 2D）同一套介面與畫法，main.js 依 WebGL 支援選一個。
// 做法：全部用物件池裡的 Sprite（同一張貼圖會自動合批）、依深度設 zIndex；地面是一個網格（頂點固定、每格只改 UV）；
// 文字用 BitmapText（字形進字型圖集，數字改變不必重畫）；矩形用白色 Sprite 染色；分身翻轉用負縮放。
// 只讀 state，不改規則。量測：node tools/perf_ab.mjs
import { ROAD, heroOf, isGoodOp, laneOf, flowX, ELITE, OPEN, squadR, warded, MAX_WLV } from '../core/rules.js';
import { openRing, openAlpha } from './open.js';
import { eliteRing, eliteAura, eliteWard, furyAlpha } from './elite.js';
import { t } from '../core/i18n.js';
import { initQuality, degrade, upgrade, setQuality } from './quality.js';
import { ATLAS } from './atlas.js';
import { lantern, tree, gift, hat, holly, snowcap, snowman, hatPlace } from './xmas.js';
import { springPool, springBeam, springWake } from './spring.js';
import { demonOrb, snowOrb } from './orb.js';
import { galeFrame, galeMark, GALE_FRAMES } from './gale.js';
import { fatePanel, fateSeal } from './fate.js';
import { charmTalisman, charmGlow, shieldDome, shieldRing } from './charm.js';
import { PAL, AMB, XSNOW, GATE_COL, SHOT_SPR, SHOT_ROT, SHOT_SFX, FONT, MAX_SHOWN, CAM_H, D0, FAR, loadImage, hash, gateLabel, fateText, floatX, fitSize, wpnLines, pillFade } from './render.js';
import { Application, Container, Sprite, Texture, Rectangle, Graphics, MeshSimple, BitmapText } from '../lib/pixi.min.js';

/** 這台裝置能不能用 WebGL（不能就用 Canvas 2D 版） */
export function glSupported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
const col = s => s;   // Pixi 吃 CSS 顏色字串（#hex、rgba()）
const mkCanvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const TXT = 48;   // BitmapText 的基準字級（畫的時候縮放）

export class View {
  constructor(canvas) {
    this.cv = canvas; this.app = null; this.ready = null;
    this.tex = {}; this.atlasTex = null; this.theme = ''; this.ground = null; this.plantTex = [];
    this.fx = []; this.floats = []; this.shake = 0; this.flash = 0; this.strike = null;
    this.trail = []; this.shown = []; this.time = 0; this.camX = 0; this.lastCount = 0; this.pop = 0;
    this.pr = []; for (let i = 0; i < 32; i++) this.pr.push([0, 0, 0]); this.pi = 0;
    this.pool = []; this.order = []; this.nItems = 0;
    this.sprites = []; this.nSpr = 0; this.texts = new Map(); this.textUsed = []; this.gfx = []; this.nGfx = 0; this.seq = 0;
    this.opt = { floorBuf: true, dynText: true };   // 和 2D 版同介面（診斷模式用；GL 版不分）
    const mobile = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    initQuality(this, mobile ? 1.6e6 : 2.4e6);   // 畫質：自動／高／省電（view/quality.js）
    this.xmas = false; this.xt = null;
    this.measure();
  }
  setXmas(on) { this.xmas = !!on; }
  /** 依像素預算算解析度（不碰 GL） */
  measure() {
    const cw = this.cv.clientWidth || innerWidth, ch = this.cv.clientHeight || innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    while (cw * ch * dpr * dpr > this.budget && dpr > 0.75) dpr -= 0.25;
    this.dpr = dpr; this.W = Math.round(cw * dpr); this.H = Math.round(ch * dpr);
    this.yh = this.H * 0.3;
    this.ppu0 = Math.min(0.096 * this.H, this.W * 0.9 / (2 * ROAD));
    this.F = this.ppu0 * D0;
    this.ui = Math.max(0.6, Math.min(cw / 400, ch / 720, 1.5));
    this.y0 = Math.ceil(this.yh + CAM_H * this.F / FAR);
  }
  async init() {
    if (this.ready) return this.ready;
    this.ready = (async () => {
      const app = new Application();
      await app.init({ canvas: this.cv, width: this.W, height: this.H, resolution: 1, autoDensity: false, antialias: false,
        background: '#000000', preference: 'webgl', autoStart: false, sharedTicker: false, powerPreference: 'high-performance' });
      app.ticker && app.ticker.stop();
      this.app = app;
      this.world = new Container(); this.world.sortableChildren = true;
      this.top = new Container();
      app.stage.addChild(this.world, this.top);
      this.flashSp = new Sprite(Texture.WHITE); this.flashSp.visible = false; this.top.addChild(this.flashSp);
      // 程式產生的小貼圖
      const glow = mkCanvas(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 64 * 0.094, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
      const disc = mkCanvas(128, 128, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); });
      const cloud = mkCanvas(500, 225, cg => { cg.fillStyle = '#fff'; cg.beginPath(); for (const [dx, dy, rr] of [[0, 0, 1], [-0.9, 0.18, 0.7], [0.95, 0.15, 0.75], [0.35, -0.35, 0.7], [-0.4, -0.25, 0.6]]) { const ex = 250 + dx * 125, ey = 112.5 + dy * 75; cg.moveTo(ex + 125 * rr, ey); cg.ellipse(ex, ey, 125 * rr, 62.5 * rr, 0, 0, 7); } cg.fill(); });
      const fade = mkCanvas(4, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
      const vign = mkCanvas(256, 256, (g, w) => { const r = g.createRadialGradient(128, 128, 128 * 0.333, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
      const xglow = mkCanvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,170,80,.9)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
      for (const [k, c] of Object.entries({ glow, disc, cloud, fade, vign, xglow })) this.tex[k] = Texture.from(c);
      this.floorMesh = null; this.skyKey = '';
      this.resize();
      this.prewarm();
    })();
    return this.ready;
  }
  async load(theme) {
    await this.init();
    if (!this.atlasTex) {
      const im = await loadImage('img/atlas.webp');
      this.atlasTex = Texture.from(im);
      for (const [name, f] of Object.entries(ATLAS)) this.tex['a:' + name] = new Texture({ source: this.atlasTex.source, frame: new Rectangle(f[0], f[1], f[2], f[3]) });
    }
    if (theme && theme !== this.theme) {
      const [g, p] = await Promise.all([loadImage(`img/ground_${theme}.jpg`), loadImage(`img/plant_${theme}.png`)]);
      const c = mkCanvas(512, 512, x => x.drawImage(g, 0, 0, 512, 512));
      if (this.ground) this.ground.destroy(true);
      this.ground = Texture.from(c); this.ground.source.addressMode = 'repeat';
      const pt = Texture.from(p), fw = p.width / 4;
      this.plantTex = [0, 1, 2, 3].map(i => new Texture({ source: pt.source, frame: new Rectangle(i * fw, 0, fw, p.height) }));
      this.plantAspect = fw / p.height;
      this.theme = theme; this.buildFloor();
    }
  }
  resize() {
    this.measure();
    if (!this.app) return;
    this.app.renderer.resize(this.W, this.H);
    this.skyKey = ''; this.buildFloor();
  }
  degrade() {
    return degrade(this);
  }
  /** 順暢一段時間後升回一級（反饋 #245） */
  upgrade() { return upgrade(this); }
  setQuality(q) { setQuality(this, q); }
  reset(s) {
    this.fx = []; this.floats = []; this.shake = 0; this.flash = 0; this.strike = null;
    this.trail = []; this.shown = []; this.camX = 0; this.lastCount = s.count; this.pop = 0; this.zc = s.z;
  }
  proj(x, y, z) {
    const dd = z - this.zc + D0;
    if (dd < 0.8) return null;
    const k = this.F / dd, r = this.pr[this.pi = (this.pi + 1) & 31];
    r[0] = this.W / 2 + (x - this.camX) * k; r[1] = this.yh + (CAM_H - y) * k; r[2] = k;
    return r;
  }

  // ---------- 物件池 ----------
  /** 取一個 Sprite（依呼叫順序疊放） */
  sp(tex, x, y, w, h, alpha = 1, rot = 0, blend = 'normal', tint = 0xffffff) {
    let s = this.sprites[this.nSpr];
    if (!s) { s = new Sprite(tex); s.anchor.set(0.5); this.sprites.push(s); this.world.addChild(s); }
    this.nSpr++;
    if (s.texture !== tex) s.texture = tex;
    s.visible = true; s.zIndex = this.seq++;
    s.position.set(x, y); s.scale.set(w / tex.orig.width, h / tex.orig.height);   // w<0 = 左右翻轉（不用 width 設定子：它會保留舊的正負號）
    s.rotation = rot; s.alpha = alpha; s.blendMode = blend; s.tint = tint;
    return s;
  }
  /** 圖集裡的圖：center=0 時 sy 是腳底 */
  spr(name, sx, sy, h, center = 0, rot = 0, alpha = 1, blend = 'normal', flip = 0) {
    const tx = this.tex['a:' + name]; if (!tx) return;
    const w = h * tx.frame.width / tx.frame.height;
    this.sp(tx, sx, center ? sy : sy - h / 2, flip ? -w : w, h, alpha, rot, blend);
  }
  rect(x, y, w, h, color, alpha = 1) { if (w > 0 && h > 0) this.sp(Texture.WHITE, x + w / 2, y + h / 2, w, h, alpha, 0, 'normal', color); }
  /** 一個 Graphics（每格 clear 後重畫） */
  gr() {
    let g = this.gfx[this.nGfx];
    if (!g) { g = new Graphics(); this.gfx.push(g); this.world.addChild(g); }
    this.nGfx++; g.clear(); g.visible = true; g.zIndex = this.seq++; g.alpha = 1; g.blendMode = 'normal';
    return g;
  }
  /** 描邊文字：BitmapText，依 填色＋描邊 共用一個動態字型 */
  text(str, x, y, size, fill, stroke = 'rgba(40,20,10,.85)', alpha = 1) {
    if (size < 4) return null;
    const key = fill + '|' + (stroke || '');
    let list = this.texts.get(key); if (!list) { list = { all: [], n: 0 }; this.texts.set(key, list); this.textUsed.push(list); }
    let b = list.all[list.n];
    if (!b) {
      b = new BitmapText({ text: '', style: { fontFamily: FONT, fontSize: TXT, fontWeight: '900', fill: col(fill), ...(stroke ? { stroke: { color: col(stroke), width: TXT * 0.2, join: 'round' } } : {}) } });
      b.anchor.set(0.5); list.all.push(b); this.world.addChild(b);
    }
    list.n++;
    if (b.text !== str) b.text = str;
    b.visible = true; b.zIndex = this.seq++; b.position.set(x, y); b.scale.set(size / TXT); b.alpha = alpha;
    return b;
  }
  /** 先把常用的文字樣式與字形做進字型圖集（第一次用到才做會卡一下） */
  prewarm() {
    const chars = '0123456789+−×÷≥', styles = [['#ffe3e6', 'rgba(140,10,30,.9)'], ['#e9ffe4', 'rgba(20,110,40,.9)'], ['#fff', 'rgba(0,50,130,.9)'],
      ['#fff', 'rgba(130,0,25,.9)'], ['#fff', 'rgba(120,60,0,.9)'], ['#fff', 'rgba(60,10,110,.9)'], ['#fff3b0', 'rgba(60,10,110,.9)'], ['#fff', null],
      ['#ff5466', 'rgba(40,20,10,.85)'], ['#7dff8a', 'rgba(40,20,10,.85)'], ['#ffd24a', 'rgba(40,20,10,.85)'], ['#9fe8ff', 'rgba(40,20,10,.85)']];
    this.begin();
    for (const [f, st] of styles) { const b = this.text(chars, -9999, -9999, 20, f, st); if (b) void b.width; }
    this.end();
  }
  /** 一格開始：全部物件先標成沒用到 */
  begin() {
    this.nSpr = 0; this.nGfx = 0; this.seq = 0;
    for (const l of this.textUsed) l.n = 0;
  }
  /** 一格結束：沒用到的藏起來 */
  end() {
    for (let i = this.nSpr; i < this.sprites.length; i++) { const s = this.sprites[i]; if (!s.visible) break; s.visible = false; }
    for (let i = this.nGfx; i < this.gfx.length; i++) this.gfx[i].visible = false;
    for (const l of this.textUsed) for (let i = l.n; i < l.all.length; i++) l.all[i].visible = false;
  }

  /** 聖誕素材：第一次用到才畫成貼圖 */
  xtex(name) {
    if (!this.xt) {
      const gs = [gift(0), gift(1), gift(2)];
      this.xt = { lan: Texture.from(lantern()), glan: Texture.from(lantern(128, true)), tree: Texture.from(tree()), hat: Texture.from(hat()), gift0: Texture.from(gs[0]), gift1: Texture.from(gs[1]), gift2: Texture.from(gs[2]), holly: Texture.from(holly()), snow: Texture.from(snowcap()), sman: Texture.from(snowman(160)) };
    }
    return this.xt[name];
  }
  xspr(name, sx, sy, h, rot = 0, alpha = 1, flip = 0) {
    const tx = this.xtex(name), w = h * tx.width / tx.height;
    this.sp(tx, sx, sy - h / 2, flip ? -w : w, h, alpha, rot);
  }
  /** 聖誕祭：異獸與首領頭上的紅帽（位置逐隻對位，見 xmas.js 的 HAT_FIT） */
  xhat(name, x, yb, h) {
    const tx = this.tex['a:' + name]; if (!tx) return;
    const p = hatPlace(name, x, yb, h, tx.frame.width / tx.frame.height); if (p) this.xspr('hat', p[0], p[1], p[2], p[3]);
  }
  /** 轉色的分身（緋櫻的櫻色分身）：每種一張貼圖，翻轉用負縮放 */
  hueTex(name, hue) {
    if (!hue) return this.tex['a:' + name];
    const key = 'h:' + name + '@' + hue;
    if (this.tex[key]) return this.tex[key];
    const f = ATLAS[name], src = this.atlasTex.source.resource;
    const c = mkCanvas(f[2], f[3], x => {
      x.drawImage(src, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      const im = x.getImageData(0, 0, f[2], f[3]), d = im.data, a = hue * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], gg = d[i + 1], b = d[i + 2];
        const y = 0.299 * r + 0.587 * gg + 0.114 * b, ii = 0.596 * r - 0.274 * gg - 0.322 * b, q = 0.211 * r - 0.523 * gg + 0.312 * b;
        const i2 = ii * co - q * si, q2 = ii * si + q * co;
        d[i] = y + 0.956 * i2 + 0.621 * q2; d[i + 1] = y - 0.272 * i2 - 0.647 * q2; d[i + 2] = y - 1.106 * i2 + 1.703 * q2;
      }
      x.putImageData(im, 0, 0);
    });
    return (this.tex[key] = Texture.from(c));
  }

  // ---------- 事件 → 特效 ----------
  onEvents(s, evs, sfx) {
    for (const e of evs) {
      if (e.e === 'loss') {
        this.floats.push({ str: '−' + e.n, col: '#ff5466', x: s.x, y: 2.6, z: s.z, life: 0.9 });
        this.shake = Math.min(1, this.shake + 0.5); this.flash = 0.35;
        for (let i = 0; i < Math.min(10, e.n); i++) this.puff(s.x + (Math.random() - 0.5) * 2, 0.5, s.z + (Math.random() - 0.5), 'spark');
        if (this.xmas && e.why === 'rock') for (let i = 0; i < 12; i++) this.puff(e.x + (Math.random() - 0.5) * 1.4, 0.4 + Math.random() * 1.8, e.z, 'fx_snow', 0.6);   // 撞上雪人：雪花炸開
        sfx(e.why === 'rock' ? 'sfx_hit' : 'sfx_leak');
      } else if (e.e === 'gate') {
        if (e.hide) {   // 機緣門揭曉
          this.floats.push({ str: t(e.good ? 'fateWin' : 'fateLose', { v: gateLabel(e) }), col: e.good ? '#ffe27a' : '#ff8a96', x: e.x, y: 3.4, z: e.z, life: 1.4, big: 1 });
          if (e.good) for (let i = 0; i < 8; i++) this.puff(e.x + (Math.random() - 0.5) * 2, 1.4 + Math.random() * 1.6, e.z + 4, this.xmas && i % 2 ? 'fx_snow' : 'spark', 0.6);   // 隊伍前方，不貼鏡頭
        }
        if (e.repel) { this.floats.push({ str: t('repel'), col: '#ffd24a', x: e.x, y: 3.4, z: e.z, life: 1.2, big: 1 }); sfx('sfx_error'); }
        else if (e.maxed) this.floats.push({ str: t('g_maxGet'), col: '#d8d8d8', x: e.x, y: 3.4, z: e.z, life: 1.2, big: 1 });   // 反饋 #278：已覺醒，沒升級就不放升級音效
        else if (e.good) {
          sfx(e.op === 'wpn' || e.op === 'lvl' ? 'sfx_upgrade' : 'sfx_bloom');
          for (let i = 0; i < 10; i++) this.puff(e.x + (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, e.z, 'petal');
        }
      } else if (e.e === 'kill') {
        this.fx.push({ k: 'burst', x: e.x, y: 0.8, z: e.z, life: 0.3, t0: 0.3, size: e.elite ? 3.2 : 2 }); sfx('sfx_kill');
        if (e.elite) {   // 金睛精怪：金火花＋靈玉飄字
          for (let i = 0; i < 10; i++) this.puff(e.x + (Math.random() - 0.5) * 1.2, 1 + Math.random() * 1.5, e.z, i % 3 ? 'spark' : (this.xmas ? 'fx_snow' : 'spark'), 0.8);
          this.floats.push({ str: t('eliteKill', { n: e.jade }), col: '#ffd24a', x: e.x, y: this.floats.reduce((y, f) => (f.ek && f.life > 0.3 ? Math.max(y, f.y + 1.1) : y), 2.8), z: e.z, life: 1.2, ek: 1 }); sfx('sfx_coin');   // 同時打倒兩隻：飄字往上錯開，不疊字
        }
      }
      else if (e.e === 'boom') this.fx.push({ k: 'ring', x: e.x, y: 0.2, z: e.z, life: 0.35, t0: 0.35, size: 3.4 });
      else if (e.e === 'hit') { if (Math.random() < 0.5) this.puff(e.x, 0.9, e.z, 'spark', 0.25); if (e.boss) sfx('sfx_hit'); }
      else if (e.e === 'urn') { this.fx.push({ k: 'burst', x: e.x, y: 0.7, z: e.z, life: 0.3, t0: 0.3, size: 2.4 }); sfx('sfx_bloom'); }
      else if (e.e === 'giftbox') {   // 聖誕禮盒：彩花＋靈玉
        for (let i = 0; i < 10; i++) this.puff(e.x + (Math.random() - 0.5), 1.2, e.z, i % 2 ? 'jade' : 'petal', 0.7);
        this.floats.push({ str: t('boxJade', { n: e.jade }), col: '#ffd24a', x: e.x * 0.8, y: 1.7, z: e.z, life: 1 }); sfx('sfx_coin');
      }
      else if (e.e === 'lamp') {   // 聖誕福燈破了：金光＋靈玉
        this.fx.push({ k: 'burst', x: e.x, y: 1.9, z: e.z, life: 0.45, t0: 0.45, size: 2.6 });
        for (let i = 0; i < 8; i++) this.puff(e.x + (Math.random() - 0.5) * 1.2, 1.9, e.z, i % 2 ? 'jade' : 'spark', 0.7);
        this.floats.push({ str: t(e.gold ? 'glampJade' : 'lampJade', { n: e.jade }), col: e.gold ? '#fff0a0' : '#ffd24a', x: e.x, y: 3, z: e.z, life: e.gold ? 1.5 : 1.1, big: 1 }); sfx('sfx_coin'); sfx('sfx_bloom');
      } else if (e.e === 'awaken') {   // 武器覺醒
        this.floats.push({ str: t('awaken', { w: t('w_' + e.w) }), col: '#ffd24a', x: 0, y: 3.4, z: e.z + 6, life: 1.8, big: 1 });
        this.fx.push({ k: 'ring', x: e.x, y: 0.9, z: e.z, life: 0.6, t0: 0.6, size: 6 }, { k: 'burst', x: e.x, y: 1.2, z: e.z, life: 0.5, t0: 0.5, size: 4 });
        for (let i = 0; i < 14; i++) this.puff(e.x + (Math.random() - 0.5) * 2.4, 0.6 + Math.random() * 2, e.z, 'spark', 0.8);
        sfx('sfx_clear');
      }
      else if (e.e === 'fury') {   // 金睛加持（第 20 輪）：隊伍腳下亮起符陣（加成寫在 HUD 提示籤，不另外飄字）
        this.fx.push({ k: 'ring', x: s.x, y: 0.3, z: s.z + 0.6, life: 0.6, t0: 0.6, size: 4.2 });
      }
      else if (e.e === 'ward') {   // 金睛護陣破了（第 22 輪）：每隻同排異獸身上的護罩碎成金光
        for (const c of e.pos) { this.fx.push({ k: 'ring', x: c.x, y: 0.9, z: c.z, life: 0.4, t0: 0.4, size: 3.2 }); for (let i = 0; i < 6; i++) this.puff(c.x + (Math.random() - 0.5) * 1.1, 0.5 + Math.random() * 1.5, c.z, this.xmas && i % 2 ? 'fx_snow' : 'spark', 0.55); }
        if (e.shock) for (const c of e.pos) this.fx.push({ k: 'burst', x: c.x, y: 1, z: c.z, life: 0.35, t0: 0.35, size: 2.6 });   // 破陣餘震（第 24 輪）：同排每隻身上再炸一下
        this.floats.push({ str: t(e.shock ? 'wardShock' : 'wardBreak'), col: '#fff0a0', x: e.pos.reduce((a, c) => a + c.x, 0) / e.pos.length, y: this.floats.reduce((y, f) => (f.ek && f.life > 0.3 ? Math.max(y, f.y + 1.1) : y), 4.3), z: e.z, life: 1.1, ek: 1 }); sfx('sfx_freeze');   // 和精怪靈玉飄字一起往上錯開，不疊字
      }
      else if (e.e === 'wardsee') this.floats.push({ str: t('wardTip'), col: '#ffd24a', x: 0, y: 5.4, z: e.z, life: 1.8, big: 1 });
      else if (e.e === 'shield') {
        this.floats.push({ str: t('shield'), col: '#9fe8ff', x: s.x, y: 3.2, z: s.z, life: 1.1, big: 1 });
        this.fx.push({ k: 'ring', x: s.x, y: 0.9, z: s.z, life: 0.45, t0: 0.45, size: 5 }); sfx('sfx_freeze');
      } else if (e.e === 'chain') this.fx.push({ k: 'chain', x: e.x, y: 0.8, z: e.z, x2: e.x2, z2: e.z2, life: 0.16, t0: 0.16 });
      else if (e.e === 'spring') {   // 靈泉：分身 +N
        this.floats.push({ str: t(e.flow ? 'flowGet' : 'springGet', { n: e.n }), col: e.flow ? '#ffe08a' : '#7dffd0', x: e.x, y: 2.4, z: e.z + 6, life: 1.1, big: 1 });
        for (let i = 0; i < 6; i++) this.puff(e.x + (Math.random() - 0.5) * 1.4, 1 + Math.random(), e.z + 3, i % 2 ? 'jade' : 'spark', 0.6);   // 在隊伍前方一點，不要貼著鏡頭
        sfx('sfx_bloom');
      }
      else if (e.e === 'charm') {   // 護身靈符（第 27 輪）：撿到護盾 +1（滿了給靈玉）
        this.floats.push({ str: t(e.full ? 'charmJade' : 'charmGet', { n: e.n }), col: e.full ? '#ffd24a' : '#9fe8ff', x: e.x, y: 3.4, z: e.z + 6, life: 1.2, big: 1 });
        this.fx.push({ k: 'ring', x: s.x, y: 0.9, z: s.z, life: 0.5, t0: 0.5, size: 5.5 });
        for (let i = 0; i < 8; i++) this.puff(e.x + (Math.random() - 0.5) * 1.4, 0.8 + Math.random() * 1.4, e.z + 3, i % 2 ? 'spark' : 'fx_snow', 0.6);
        sfx(e.full ? 'sfx_coin' : 'sfx_bloom');
      }
      else if (e.e === 'rage') { this.floats.push({ str: t('mv_rage'), col: '#ff8a96', x: 0, y: 5.4, z: s.boss.z, life: 2, big: 1 }); this.shake = Math.max(this.shake, 0.4); sfx('sfx_boss'); }   // 拖太久：全場落雷前提示一次（反饋 #176）
      else if (e.e === 'jade') sfx('sfx_coin');
      else if (e.e === 'shot') sfx(SHOT_SFX[e.w] || 'sfx_shot');
      else if (e.e === 'boss') sfx('sfx_boss');
      else if (e.e === 'move') { this.floats.push({ str: t(this.xmas && (e.move === 'orb' || e.move === 'gale') ? (e.move === 'orb' ? 'mv_snow' : 'mv_galex') : 'mv_' + e.move), col: '#ffd28a', x: 0, y: 5.4, z: e.z, life: 1.4, big: 1 }); this.shake = Math.max(this.shake, 0.3); sfx('sfx_boss'); }
      else if (e.e === 'call') {   // 喚妖群：每隻小妖落地處一圈妖光＋煙
        for (const c of e.pos) { this.fx.push({ k: 'ring', x: c.x, y: 0.5, z: c.z, life: 0.5, t0: 0.5, size: 3 }); for (let i = 0; i < 4; i++) this.puff(c.x, 0.8, c.z, this.xmas ? 'fx_snow' : 'fx_ember', 0.5);
          if (c.elite) { this.fx.push({ k: 'ring', x: c.x, y: 0.5, z: c.z, life: 0.7, t0: 0.7, size: 4.4 }); for (let i = 0; i < 8; i++) this.puff(c.x + (Math.random() - 0.5) * 1.2, 0.8 + Math.random() * 1.4, c.z, 'spark', 0.8); } }
        if (e.pos.some(c => c.elite)) {   // 精怪領陣（第 19 輪）：招式橫幅改寫成「精怪領陣！」，只一行
          for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; if (f.str === t('mv_call')) { f.str = t('callElite'); f.col = '#ffd24a'; break; } }
        }
      }
      else if (e.e === 'galehit') { for (let i = 0; i < 14; i++) this.puff(e.x + (Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 2, e.z, this.xmas ? 'fx_snow' : 'fx_ember', 0.7); }   // 旋風捲過：火星／雪片四散
      else if (e.e === 'orbdie') {   // 妖珠（雪球）射破：碎光＋靈玉
        for (let i = 0; i < 12; i++) this.puff(e.x, 0.9, e.z, this.xmas ? 'fx_snow' : 'fx_ember', 0.6);
        this.floats.push({ str: t('orbJade', { n: e.jade }), col: '#ffe08a', x: e.x, y: 2, z: e.z, life: 0.9 }); sfx('sfx_kill');
      }
      else if (e.e === 'open') {   // 首領破綻（第 29 輪）：閃過瞄準的落雷，首領腳下符陣裂開
        for (const f of this.floats) if (f.str === t('bossOpen', { p: Math.round((OPEN.k - 1) * 100) })) f.life = 0;   // 連續開破綻（兩排妖群）：上一行字先收掉，不疊字
        this.floats.push({ str: t('bossOpen', { p: Math.round((OPEN.k - 1) * 100) }), col: '#ffe08a', x: 0, y: 5.4, z: e.z, life: 1, big: 1 });   // 寫在首領頭上（和招式橫幅同一個位置），不蓋住首領
        this.fx.push({ k: 'ring', x: e.x, y: 0.4, z: e.z, life: 0.5, t0: 0.5, size: 7 }, { k: 'burst', x: e.x, y: 1.6, z: e.z, life: 0.35, t0: 0.35, size: 3.4 });
        for (let i = 0; i < 10; i++) this.puff(e.x + (Math.random() - 0.5) * 2.6, 0.5 + Math.random() * 2.4, e.z, 'spark', 0.7);
        sfx('sfx_freeze');
      }
      else if (e.e === 'rowhit') this.floats.push({ str: t('chainHit', { n: e.n }), col: '#ff8a96', x: s.x, y: 4, z: s.z, life: 1.1, big: 1 });   // 每日試煉：連續挨雷
      else if (e.e === 'strike') { this.strike = { lanes: e.lanes, life: 0.35 }; this.shake = 0.7; sfx('sfx_thunder'); }
      else if (e.e === 'bossdie') { for (let i = 0; i < 5; i++) this.fx.push({ k: 'burst', x: e.x + (Math.random() - 0.5) * 3, y: 1 + Math.random() * 3, z: e.z, life: 0.5 + i * 0.1, t0: 0.5 + i * 0.1, size: 4 }); if (this.xmas) this.giftRain(e); sfx('sfx_clear'); }
    }
    if (s.count > this.lastCount) { this.floats.push({ str: '+' + (s.count - this.lastCount), col: '#7dff8a', x: s.x, y: 2.6, z: s.z, life: 0.9 }); this.pop = 1; }
    this.lastCount = s.count;
  }
  /** 聖誕祭：打倒首領時禮物盒從首領身上往四周拋出（只動畫面） */
  giftRain(e) {
    for (let i = 0; i < 12; i++) {
      const life = 1.9 + Math.random() * 0.5;
      this.fx.push({ k: 'p', xg: 1, spr: 'gift' + (i % 3), x: e.x + (Math.random() - 0.5) * 2, y: 2.5 + Math.random() * 2, z: e.z - 1, vx: (Math.random() - 0.5) * 6, vy: 5 + Math.random() * 4, vz: -5 - Math.random() * 7, g: 7, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 5, life, t0: life, size: 0.9 + Math.random() * 0.4 });
    }
    for (let i = 0; i < 16; i++) this.puff(e.x + (Math.random() - 0.5) * 3, 2 + Math.random() * 2, e.z, i % 2 ? 'fx_snow' : 'spark', 1);
    this.floats.push({ str: t('xmasBoss'), col: '#ffd24a', x: 0, y: 5.6, z: e.z, life: 1.8, big: 1 });
  }
  puff(x, y, z, spr, life = 0.6) {
    this.fx.push({ k: 'p', spr, x, y, z, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 2, life, t0: life, size: 0.35 + Math.random() * 0.3 });
  }


  // ---------- 一格 ----------
  item(z, k, e) {
    let it = this.pool[this.nItems];
    if (!it) { it = { z: 0, k: 0, e: null, x: 0, y: 0, s: 0, a: 0, b: 0 }; this.pool.push(it); }
    this.nItems++; it.z = z; it.k = k; it.e = e; return it;
  }

  draw(s, dt) {
    if (!this.app || !this.atlasTex) return;
    const W = this.W, H = this.H, P = PAL[s.theme] || PAL.meadow;
    this.time += dt; this.zc = s.z;
    this.camX += (s.x * 0.55 - this.camX) * Math.min(1, dt * 8);
    this.shake = Math.max(0, this.shake - dt * 2.5); this.flash = Math.max(0, this.flash - dt); this.pop = Math.max(0, this.pop - dt * 4);
    this.world.position.set(this.shake > 0 ? (Math.random() - 0.5) * this.shake * 14 * this.dpr : 0, this.shake > 0 ? (Math.random() - 0.5) * this.shake * 10 * this.dpr : 0);
    this.begin();
    this.sky(P); this.floor(s, P); this.road(s, P); this.scenery(s);

    this.nItems = 0;
    const shadows = [];
    for (let i = s.head; i < s.ents.length; i++) {
      const e = s.ents[i];
      if (e.z > s.z + FAR) break;
      if (e.k === 'gate') this.item(e.z, 1, e);
      else if (e.k === 'foe') { if (!e.dead) this.unitItem(e, 2, 1.3 + Math.abs(Math.sin(this.time * 6 + e.x * 3)) * 0.08, shadows); }
      else if (e.k === 'rock') this.unitItem(e, 3, 1.7, shadows);
      else if (e.k === 'urn') { if (!e.dead) this.unitItem(e, 4, 1.3, shadows); }
      else if (e.k === 'jade') { if (!e.got) this.item(e.z, 5, e); }
      else if (e.k === 'lamp') { if (!e.dead) this.unitItem(e, 11, 0.9, shadows); }
      else if (e.k === 'orb') { if (!e.dead && s.phase === 'boss') this.unitItem(e, 13, 1.4, shadows); }
      else if (e.k === 'gale') { if (!e.dead && s.phase === 'boss') this.unitItem(e, 14, 1.6, shadows); }
      else if (e.k === 'spring') { if (!e.got) this.item(e.z, 12, e); }
      else if (e.k === 'charm') { if (!e.got) this.unitItem(e, 15, 0.9, shadows); }
    }
    if (s.phase !== 'win') { const p = this.proj(s.boss.x, 0, s.boss.z); if (p) { shadows.push(p[0], p[1] + p[2] * 0.2, p[2] * 1.4, 0); this.item(s.boss.z, 6, null); } }
    this.squad(s, dt, shadows);
    if (s.shield > 0 && s.phase !== 'lose') this.item(s.z - 8, 16, null);   // 護盾光罩：畫在隊伍前面
    const add = [];
    for (const b of s.shots) { if (SHOT_ROT[b.w] || b.w === 'quake' || b.w === 'petal') this.item(b.z, 9, b); else add.push(b); }
    for (const f of this.fx) { if (f.k === 'p') this.item(f.z, 10, f); else add.push(f); }

    this.telegraph(s);
    const sf = this.tex['a:shadow'], sa = sf.frame.width / sf.frame.height;
    for (let i = 0; i < shadows.length; i += 4) { const h = shadows[i + 2], w = shadows[i + 3] || h * sa; this.sp(sf, shadows[i], shadows[i + 1] - h / 2, w, h, 0.45); }
    this.furyRing(s);
    this.shieldRing(s);
    const ord = this.order; ord.length = this.nItems;
    for (let i = 0; i < this.nItems; i++) ord[i] = this.pool[i];
    ord.sort(byFar);
    for (let i = 0; i < ord.length; i++) this.drawItem(ord[i], s);
    for (const o of add) { if (o.k) this.effect(o); else this.shot(o, 'add'); }
    this.fx = this.fx.filter(f => { f.life -= dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vy -= (f.g ?? 9) * dt; if (f.vr) f.rot += f.vr * dt; } return f.life > 0; });
    this.ambient(s);
    if (this.xmas) this.ambient(s, XSNOW);
    // 反饋 #215 #235 #345：門上的字最後才畫（不被福燈、子彈蓋住），分身數牌之後才畫飄字（不被數牌蓋住）
    this.flushGate(); this.countPill(s); this.floaters(dt); this.bossBar(s);
    if (this.strike) { this.strike.life -= dt; if (this.strike.life <= 0) this.strike = null; }
    const fl = this.flashSp;
    if (this.flash > 0) { if (fl.texture !== this.tex.vign) fl.texture = this.tex.vign; fl.visible = true; fl.position.set(0, 0); fl.width = W; fl.height = H; fl.tint = 0xff283c; fl.alpha = Math.min(1, this.flash * 1.4); }
    else fl.visible = false;
    this.end();
    this.app.renderer.render(this.app.stage);
  }
  unitItem(e, k, h, shadows) {
    const p = this.proj(e.x, 0, e.z); if (!p) return;
    shadows.push(p[0], p[1] + p[2] * 0.12, p[2] * h * 0.28, 0);
    const it = this.item(e.z, k, e); it.x = p[0]; it.y = p[1]; it.s = p[2]; it.a = h;
  }
  drawItem(it, s) {
    switch (it.k) {
      case 1: this.gate(it.e, s); break;
      case 2: case 3: case 4: {
        const e = it.e, k = it.s;
        if (it.k === 4 && this.xmas) this.xspr('gift' + Math.floor(hash(e.z) * 3), it.x, it.y, k * 1.25);
        else if (it.k === 3 && this.xmas) this.xspr('sman', it.x, it.y, k * 1.9);   // 聖誕祭：岩石換成狐耳雪人（碰撞不變）
        else {
          const el = it.k === 2 && e.elite, hu = k * it.a * (el ? ELITE.size : 1);   // 金睛精怪：腳下符陣、身後金光、體型大一點
          if (el) {
          if (!this.tex.ering) { this.tex.ering = Texture.from(eliteRing(false)); this.tex.eringx = Texture.from(eliteRing(true)); this.tex.eaura = Texture.from(eliteAura(false)); this.tex.eaurax = Texture.from(eliteAura(true)); }
          const x = this.xmas ? 'x' : '', rw = k * 3.2 * (1 + Math.sin(this.time * 4 + e.z) * 0.05);
          this.sp(this.tex['ering' + x], it.x, it.y, rw, rw / 2.6, 1);
          this.sp(this.tex['eaura' + x], it.x, it.y - hu * 0.5, hu * 1.3, hu * 1.7, 0.8 + 0.2 * Math.sin(this.time * 5 + e.z), 0, 'add');
          }
          this.spr(it.k === 3 ? 'rock' : it.k === 4 ? 'urn' : e.sprite, it.x, it.y, hu);
          if (it.k === 2 && this.xmas && k > 4) this.xhat(e.sprite, it.x, it.y, hu);
          if (it.k === 2 && warded(e)) {   // 金睛護陣：精怪活著時同排異獸罩著護罩
            if (!this.tex.eward) { this.tex.eward = Texture.from(eliteWard(false)); this.tex.ewardx = Texture.from(eliteWard(true)); }
            this.sp(this.tex['eward' + (this.xmas ? 'x' : '')], it.x, it.y - hu * 0.5, hu * 1.66 / 1.12, hu * 1.66, 0.82 + 0.16 * Math.sin(this.time * 5 + e.x * 2));
          }
          if (el) for (let i = 0; i < 3; i++) { const a = this.time * 2.2 + i * 2.094 + e.z; this.spr('spark', it.x + Math.cos(a) * hu * 0.45, it.y - hu * (0.4 + 0.3 * Math.sin(a * 1.3 + i)), k * 0.45, 1, a, 0.9, 'add'); }   // 繞身金火花
        }
        if (it.k === 3 || k < 6) break;
        if (it.k === 2) { const u = e.elite ? ELITE.size : 1; this.bar(it.x, it.y, k, 1.6 * u, e.hp / e.hpMax, e.elite ? 0xffc23a : 0xff5466); this.text('−' + Math.ceil(e.pow * e.hp / e.hpMax), it.x, it.y - k * 1.95 * u, k * 0.5, e.elite ? '#fff2c0' : '#ffe3e6', e.elite ? 'rgba(130,70,0,.92)' : 'rgba(140,10,30,.9)'); }
        else { this.bar(it.x, it.y, k, 1.5, e.hp / e.hpMax, 0xffd24a); this.text('+' + e.gift, it.x, it.y - k * 1.85, k * 0.5, '#e9ffe4', 'rgba(20,110,40,.9)'); }
        break;
      }
      case 5: { const e = it.e, p = this.proj(e.x, 0.5 + Math.sin(this.time * 5 + e.z) * 0.15, e.z); if (p) this.spr('jade', p[0], p[1], p[2] * 0.7, 1); break; }
      case 6: this.boss(s); break;
      case 13: {   // 首領的滾地妖珠（聖誕祭是綁紅緞帶的大雪球），邊滾邊轉
        const e = it.e, k = it.s, d = k * 1.55, rot = -e.z * 1.1, id = this.xmas ? 'osnow' : 'orb';
        if (!this.tex[id]) this.tex[id] = Texture.from(this.xmas ? snowOrb() : demonOrb());
        this.sp(this.tex[id], it.x, it.y - d * 0.45, d, d, 1, rot);
        this.bar(it.x, it.y, k, 1.75, e.hp / e.hpMax, 0xff9a2e);
        break;
      }
      case 14: {   // 狐火旋風（聖誕祭是雪旋風）：四格轉動
        const k = it.s, fi = Math.floor(this.time * 14) % GALE_FRAMES, id = (this.xmas ? 'galex' : 'gale') + fi, hh = k * 2.7;
        if (!this.tex[id]) this.tex[id] = Texture.from(galeFrame(fi / GALE_FRAMES, this.xmas));
        const tx = this.tex[id], ww = hh * tx.width / tx.height;
        this.sp(tx, it.x, it.y - hh * 0.43, ww, hh);
        break;
      }
      case 12: {   // 靈泉：路面上一汪青玉泉＋光柱＋「+N」
        const e = it.e, p = this.proj(e.x, 0, e.z); if (!p) break;
        const k = p[2], fade = Math.min(1, (s.z + FAR - e.z) / 15); if (k < 1.2 || fade <= 0) break;
        if (!this.tex.spring) { this.tex.spring = Texture.from(springPool()); this.tex.sbeam = Texture.from(springBeam()); this.tex.sbeamg = Texture.from(springBeam(32, true)); this.tex.swake = Texture.from(springWake()); }
        if (e.flow) {   // 流泉：身後三道水痕（剛剛流過的位置）
          const d = e.z - s.z;
          for (let i = 3; i >= 1; i--) { const q = this.proj(flowX(e, d + i * 0.9), 0, e.z); if (q) { const kk = q[2] * (0.8 - i * 0.1); this.sp(this.tex.swake, q[0], q[1], kk * 3, kk, fade * (0.55 - i * 0.13), 0, 'add'); } }
        }
        this.sp(this.tex.spring, p[0], p[1], k * 2.5, k * 0.83, fade);
        const bh = e.flow ? 2.2 : 1.8;
        this.sp(e.flow ? this.tex.sbeamg : this.tex.sbeam, p[0], p[1] - k * bh / 2, k * 1.1, k * bh, fade * (0.5 + 0.25 * Math.sin(this.time * 3 + e.z)), 0, 'add');
        if (k > 6) this.text('+' + e.gift, p[0], p[1] - k * 1.05, k * 0.5, e.flow ? '#fff4cf' : '#e9fff6', e.flow ? 'rgba(120,70,10,.9)' : 'rgba(10,90,80,.9)', fade);
        break;
      }
      case 15: {   // 護身靈符（第 27 輪）：浮在半空的符籙＋青光
        const e = it.e, k = it.s, bob = Math.sin(this.time * 2.6 + e.z) * 0.14;
        const p = this.proj(e.x, 0.7 + bob, e.z); if (!p) break;
        const T = this.charmArt(), hh = k * 2.3;
        this.sp(T.chglow, p[0], p[1] - k * 1.15, k * 3.4, k * 3.4, 0.6 + 0.25 * Math.sin(this.time * 4 + e.z), 0, 'add');
        this.sp(T.charm, p[0], p[1] - hh / 2, hh / 2, hh, 1, Math.sin(this.time * 1.9 + e.z) * 0.1);
        break;
      }
      case 16: {   // 護盾光罩：罩住隊伍，兩層護盾外面再一圈
        const p = this.proj(s.x, 0, s.z - 0.2); if (!p) break;
        const T = this.charmArt(), w = p[2] * (1.9 + squadR(s.count) * 1.9) * (1 + Math.sin(this.time * 3) * 0.025), h = w * 0.8;
        this.sp(T.shdome, p[0], p[1] + w * 0.03 - h / 2, w, h, 0.5 + 0.08 * Math.sin(this.time * 4));
        if (s.shield > 1) this.sp(T.shdome, p[0], p[1] + w * 0.035 - h * 1.13 / 2, w * 1.13, h * 1.13, 0.34);
        break;
      }
      case 7: {
        const tx = it.e, w = it.s * tx.frame.width / tx.frame.height;
        this.sp(tx, it.x, it.y - it.s / 2, it.a ? -w : w, it.s);
        if (this.xmas && it.s > 9) { const sd = it.a ? 1 : -1; this.xspr('hat', it.x + sd * it.s * 0.17, it.y - it.s * 0.64, it.s * 0.36, sd * 0.25, 1, it.a); }
        break;
      }
      case 8: this.spr(it.b, it.x, it.y, it.s); if (this.xmas) this.xspr('hat', it.x + it.s * 0.034, it.y - it.s * 0.7, it.s * 0.354, 0.12); break;
      case 9: this.shot(it.e, 'normal'); break;
      case 11: {   // 聖誕福燈：浮在半空、輕輕晃，底下金光；頭上是血條與靈玉數
        const e = it.e, k = it.s, bob = Math.sin(this.time * 2.4 + e.z) * 0.12;
        const p = this.proj(e.x, 1.15 + bob, e.z); if (!p) break;
        const G = e.gold ? 1.25 : 1;   // 聖誕夜金福燈：大一點、金光更亮
        this.spr('fx_burst', p[0], p[1] - k * 1.05 * G, k * 2.6 * G, 1, 0, (e.gold ? 0.42 : 0.35) + 0.1 * Math.sin(this.time * 5 + e.z), 'add');
        this.xspr(e.gold ? 'glan' : 'lan', p[0], p[1], k * 2 * G, Math.sin(this.time * 1.7 + e.z) * 0.08);
        if (k < 6) break;
        this.bar(p[0], p[1], k, 2.15 * G, e.hp / e.hpMax, 0xffd24a);
        this.spr('jade', p[0] - k * 0.32, p[1] - k * 2.5 * G, k * 0.42, 1);
        this.text('+' + e.v, p[0] + k * 0.18, p[1] - k * 2.5 * G, k * 0.5, '#ffd24a', 'rgba(40,20,10,.85)');
        break;
      }
      case 10: { const f = it.e, p = this.proj(f.x, f.y, f.z); if (p) { const a = Math.min(1, f.life / f.t0 * 2); if (f.xg) this.xspr(f.spr, p[0], p[1] + p[2] * f.size / 2, p[2] * f.size, f.rot, a); else this.spr(f.spr, p[0], p[1], p[2] * f.size, 1, 0, a); } break; }
    }
  }

  sky(P) {
    const W = this.W, H = this.H, yh = this.yh;
    if (this.skyKey !== P.sky + W + 'x' + H) {
      this.skyKey = P.sky + W + 'x' + H;
      if (this.tex.sky) this.tex.sky.destroy(true);
      this.tex.sky = Texture.from(mkCanvas(4, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, P.sky[0]); r.addColorStop(1, P.sky[1]); g.fillStyle = r; g.fillRect(0, 0, w, h); }));
    }
    this.sp(this.tex.sky, W / 2, (yh - 18) / 2, W + 40, yh + 22);
    const ox = W * 0.68 - this.camX * 6, oy = yh * 0.42, r = H * 0.055;
    this.sp(this.tex.glow, ox, oy, r * 6.4, r * 6.4, 0.55);
    this.sp(this.tex.disc, ox, oy, r * 2, r * 2, 1, 0, 'normal', P.orb);
    if (P.stars) {
      const n = this.lowFx ? 23 : 46;
      for (let i = 0; i < n; i++) {
        const sx = ((hash(i * 3.7) * W - this.camX * 3) % W + W) % W, sy = hash(i * 8.3) * yh * 0.9, tw = 0.45 + 0.55 * Math.sin(this.time * (1 + hash(i) * 3) + i);
        const r2 = (0.8 + hash(i * 1.9) * 1.4) * this.dpr;
        this.sp(Texture.WHITE, sx, sy, r2, r2, 0.25 + 0.6 * tw);
      }
    }
    for (let i = 0; i < 6; i++) {
      const span = W + 400 * this.dpr, cx = ((hash(i * 5.3) * span + this.time * (4 + i) * this.dpr - this.camX * 14) % span + span) % span - 200 * this.dpr;
      const cy = yh * (0.14 + hash(i * 9.1) * 0.5), cw = H * (0.07 + hash(i * 2.7) * 0.06);
      this.sp(this.tex.cloud, cx, cy, cw * 4, cw * 1.8, P.stars ? 0.16 : 0.5);
    }
    const g = this.gr();
    for (let L = 0; L < 2; L++) {
      const par = (L + 1) * 9, amp = yh * (0.2 - L * 0.07), step = W / 14, pts = [-40, yh + 2];
      for (let i = -2; i <= 17; i++) {
        const wx = i * step - (this.camX * par) % step, n = Math.floor(i + (this.camX * par) / step);
        pts.push(wx, yh - amp * (0.35 + 0.65 * hash(n * 3.1 + L * 50)));
      }
      pts.push(W + 40, yh + 2);
      g.poly(pts).fill({ color: P.hill, alpha: 0.45 + L * 0.3 });
    }
  }

  ambient(s, A = AMB[s.theme]) {
    if (!A) return;
    const W = this.W, H = this.H, [spr, n0, size, vy, vx, add] = A, n = this.lowFx ? Math.ceil(n0 / 2) : n0;
    const spin = spr === 'petal' || spr === 'leaf';
    for (let i = 0; i < n; i++) {
      const sp = 0.6 + hash(i * 4.1) * 0.8, ph = hash(i * 7.7);
      let u = (ph + this.time * vy * sp) % 1; if (u < 0) u += 1;
      let v = (hash(i * 2.3) + this.time * vx * sp + Math.sin(this.time * 0.8 + i) * 0.02 - this.camX * 0.02) % 1; if (v < 0) v += 1;
      const h = H * size * (0.6 + hash(i * 5.9) * 0.9);
      const al = Math.min(1, Math.min(u, 1 - u) * 6) * (add ? 0.75 : 0.85) * (0.6 + 0.4 * Math.sin(this.time * 2 + i * 1.3) * (add ? 1 : 0) + (add ? 0 : 0.4));
      this.spr(spr, v * (W + 60) - 30, u * (H + 40) - 20, h, 1, spin ? this.time * (1 + sp) + i : 0, Math.max(0, Math.min(1, al)), add ? 'add' : 'normal');
    }
  }

  /** 地面網格：列的位置依解析度固定（越近越寬），每格只改 UV */
  buildFloor() {
    if (!this.app || !this.ground) return;
    const W = this.W, H = this.H, yh = this.yh, y0 = this.y0, ys = [];
    for (let y = y0; ; ) { ys.push(y); if (y >= H + 12) break; y += Math.max(2, Math.round((y - yh) * 0.025)); }
    const n = ys.length, pos = new Float32Array(n * 4), uv = new Float32Array(n * 4), idx = new Uint32Array((n - 1) * 6);
    for (let r = 0; r < n; r++) { pos[r * 4] = -20; pos[r * 4 + 1] = ys[r]; pos[r * 4 + 2] = W + 20; pos[r * 4 + 3] = ys[r]; }
    for (let r = 0; r < n - 1; r++) { const a = r * 2, o = r * 6; idx[o] = a; idx[o + 1] = a + 1; idx[o + 2] = a + 2; idx[o + 3] = a + 1; idx[o + 4] = a + 3; idx[o + 5] = a + 2; }
    if (this.floorMesh) { this.world.removeChild(this.floorMesh); this.floorMesh.destroy(); }
    this.floorMesh = new MeshSimple({ texture: this.ground, vertices: pos, uvs: uv, indices: idx });
    this.floorRows = ys; this.world.addChild(this.floorMesh);
  }
  floor(s, P) {
    const W = this.W, H = this.H, yh = this.yh, y0 = this.y0, us = 512 / 10;
    this.rect(-20, yh, W + 40, y0 - yh + 2, P.haze);
    const m = this.floorMesh;
    if (m) {
      const ys = this.floorRows, uv = m.geometry.getBuffer('aUV').data;
      const v0 = Math.floor(s.z * us / 512);   // 減掉整數偏移：手機 mediump 精度不夠時大數值會抖
      for (let r = 0; r < ys.length; r++) {
        const y = ys[r], k = (y - yh) / CAM_H, z = s.z + this.F / k - D0, sc = k / us, e = W / 2 - this.camX * k;
        // 螢幕 X = sc·u + e、v = z·us（像素）→ 正規化到 512
        const v = z * us / 512 - v0;
        uv[r * 4] = (-20 - e) / sc / 512; uv[r * 4 + 1] = v;
        uv[r * 4 + 2] = (W + 20 - e) / sc / 512; uv[r * 4 + 3] = v;
      }
      m.geometry.getBuffer('aUV').update();
      m.visible = true; m.zIndex = this.seq++;
    }
    this.sp(this.tex.fade, W / 2, yh + H * 0.11, W + 40, H * 0.22, 1, 0, 'normal', P.haze);
  }

  /** 地面四邊形加進 Graphics 路徑 */
  quad(g, x0, x1, z0, z1, y = 0) {
    const a = this.proj(x0, y, z0); if (!a) return false; const ax = a[0], ay = a[1];
    const b = this.proj(x1, y, z0), bx = b[0], by = b[1];
    const c = this.proj(x1, y, z1); if (!c) return false; const cx = c[0], cy = c[1];
    const d = this.proj(x0, y, z1);
    g.poly([ax, ay, bx, by, cx, cy, d[0], d[1]]);
    return true;
  }
  road(s, P) {
    const zn = s.z - D0 + 1, zf = s.z + FAR;
    const g = this.gr();
    if (this.quad(g, -ROAD, ROAD, zn, zf)) g.fill({ color: P.road, alpha: 0.62 });
    this.quad(g, -ROAD - 0.09, -ROAD + 0.09, zn, zf); this.quad(g, ROAD - 0.09, ROAD + 0.09, zn, zf); g.fill({ color: '#fff8e0', alpha: 0.9 });
    for (let z = Math.floor(zn / 4) * 4; z < s.z + 70; z += 4) {
      if (z < zn) continue;
      this.quad(g, -1.05, -0.95, z, z + 1.6); this.quad(g, 0.95, 1.05, z, z + 1.6);
    }
    g.fill({ color: '#ffffff', alpha: 0.35 });
    const fz = s.length - 13.5;
    if (fz > zn && fz < zf) for (let c = 0; c < 2; c++) {
      for (let i = c; i < 12; i += 2) this.quad(g, -ROAD + i * 0.5, -ROAD + i * 0.5 + 0.5, fz, fz + 0.7);
      g.fill({ color: c ? '#ffffff' : '#ff5a4a', alpha: 0.8 });
    }
  }

  scenery(s) {
    if (!this.plantTex.length) return;
    const i0 = Math.floor((s.z - 6) / 3), i1 = Math.ceil((s.z + 80) / 3), asp = this.plantAspect;
    for (let i = i1; i >= i0; i--) {
      if (this.xmas && i % 3 === 0) this.xdecor(s, i / 3);
      if (i * 3 >= s.z + 80) continue;
      for (let side = -1; side <= 1; side += 2) {
        const h1 = hash(i * 2 + side), x = side * (ROAD + 0.9 + h1 * 7), z = i * 3 + hash(i + side * 9) * 2;
        if (z > s.z + 45 && (i & 1)) continue;
        const p = this.proj(x, 0, z); if (!p) continue;
        const hh = p[2] * (1.2 + h1 * 0.9); if (hh < 1.5) continue;
        this.sp(this.plantTex[Math.floor(hash(i * 7 + side) * 4)], p[0], p[1] - hh / 2, hh * asp, hh, Math.min(1, (s.z + 82 - z) / 20));
      }
    }
  }
  xdecor(s, j) {
    for (let side = 1; side >= -1; side -= 2) {
      const z = j * 9 + (side > 0 ? 4.5 : 0); if (z > s.z + 88 || z < s.z - 6) continue;
      const lan = ((j + (side > 0 ? 1 : 0)) & 1) === 0, x = side * (ROAD + (lan ? 0.75 : 1.9 + hash(j * 3 + side) * 1.2));
      const p = this.proj(x, 0, z); if (!p) continue;
      const k = p[2], px = p[0], py = p[1]; if (k < 1.2) continue;
      const fade = Math.min(1, (s.z + 90 - z) / 18);
      if (lan) {
        const top = py - k * 3.3, ax = px - side * k * 0.9, lh = k * 1.25;
        this.rect(px - k * 0.07, top, k * 0.14, py - top, 0x7a1f17, fade);
        this.rect(Math.min(px, ax), top + k * 0.04, Math.abs(ax - px), k * 0.09, 0x7a1f17, fade);
        this.rect(px - k * 0.11, top - k * 0.06, k * 0.22, k * 0.1, 0xc8962a, fade);
        this.rect(Math.min(px, ax), top, Math.abs(ax - px), k * 0.05, 0xf4f9ff, fade);
        this.sp(this.tex.xglow, ax, top + lh * 0.55, lh * 1.8, lh * 1.8, fade * (0.4 + 0.08 * Math.sin(this.time * 3 + j)), 0, 'add');
        this.xspr('lan', ax, top + k * 0.08 + lh, lh, Math.sin(this.time * 1.6 + j) * 0.08, fade);
      } else {
        const gi = Math.floor(hash(j * 11 + side) * 3);
        this.xspr('tree', px, py, k * (2.6 + hash(j * 5 + side) * 0.8), 0, fade);
        this.xspr('gift' + gi, px - side * k * 0.55, py + k * 0.08, k * 0.55, 0, fade);
        this.xspr('gift' + ((gi + 1) % 3), px + side * k * 0.35, py + k * 0.12, k * 0.42, 0, fade);
      }
    }
  }

  bar(x, y0, k, yUp, frac, color) {
    const w = k * 1.1, h = Math.max(3, k * 0.13), x0 = x - w / 2, y = y0 - k * yUp;
    this.rect(x0 - 1, y - 1, w + 2, h + 2, 0x1e0f0a, 0.75);
    this.rect(x0, y, w * Math.max(0, Math.min(1, frac)), h, color);
  }

  gate(e, s) {
    const HT = 2.7;
    const a0 = this.proj(-ROAD, 0, e.z); if (!a0 || a0[2] < 3) return;
    const k = a0[2], fade = Math.min(1, (s.z + FAR * 0.75 - e.z) / 15);
    if (fade <= 0) return;
    for (const gt of e.gates) {
      if (gt.taken) continue;
      if (gt.hide && !e.used) { this.fateGate(gt, e, fade); continue; }   // 機緣門：還沒走過就不揭曉
      const kind = gt.need ? 'thr' : gt.op === 'wpn' || gt.op === 'lvl' ? 'gold' : isGoodOp(gt.op) ? 'good' : 'bad';
      const [c1, c2] = GATE_COL[kind];
      const tl = this.proj(gt.x0 + 0.08, HT, e.z), tx0 = tl[0], ty0 = tl[1], br = this.proj(gt.x1 - 0.08, 0, e.z);
      const x = tx0, y = ty0, w = br[0] - tx0, h = br[1] - ty0;
      const al = (e.used ? 0.35 : 1) * fade;
      let pt = this.tex['gate' + kind];
      if (!pt) pt = this.tex['gate' + kind] = Texture.from(mkCanvas(4, 64, pg => { const gr = pg.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, c1 + 'e6'); gr.addColorStop(1, c1 + '55'); pg.fillStyle = gr; pg.fillRect(0, 0, 4, 64); }));
      this.sp(pt, x + w / 2, y + h / 2, w, h, al);
      const lw = Math.max(1.5, k * 0.07);
      this.rect(x - lw / 2, y - lw / 2, w + lw, lw, c2, al); this.rect(x - lw / 2, y + h - lw / 2, w + lw, lw, c2, al);
      this.rect(x - lw / 2, y - lw / 2, lw, h + lw, c2, al); this.rect(x + w - lw / 2, y - lw / 2, lw, h + lw, c2, al);
      this.rect(x - k * 0.08, y - k * 0.22, w + k * 0.16, k * 0.24, c1, al);
      this.rect(x - k * 0.14, y - k * 0.3, w + k * 0.28, k * 0.1, c2, al);
      const cx = x + w / 2, label = gateLabel(gt);
      if (this.xmas) {   // 聖誕祭：鳥居頂積雪＋正中冬青金鈴
        this.sp(this.xtex('snow'), cx, y - k * 0.36, w + k * 0.34, k * 0.2, al);
        this.xspr('holly', cx, y + k * 0.3, k * 0.72, 0, al);
      }
      const size = Math.min(k * 1.05, w * 1.7 / Math.max(2, label.length));
      if (gt.need) {
        this.gtext('≥' + gt.need, cx, y + h * 0.26, Math.min(k * 0.72, w * 1.5 / (String(gt.need).length + 1)), '#fff', 'rgba(60,10,110,.9)', al);
        this.gtext(label, cx, y + h * 0.66, fitSize(label, w, size * 0.8), '#fff3b0', 'rgba(60,10,110,.9)', al);
      } else if (gt.op === 'wpn') {
        const rot = SHOT_ROT[gt.val], f = ATLAS[SHOT_SPR[gt.val]];
        this.spr(SHOT_SPR[gt.val], cx, y + h * 0.34, rot ? k * 0.9 * f[3] / f[2] * 1.6 : k * 0.9, 1, rot ? -Math.PI / 2 : 0, al);
        const mx = gt.val === s.wpn && s.wlv >= MAX_WLV, wl = gt.val === s.wpn ? t(mx ? 'g_max' : 'g_lvl', { n: 1 }) : label;   // 和手上同一把：寫「武器 +1」（反饋 #104）；已覺醒寫「已覺醒」（#278）
        for (const [str, sz, dy] of wpnLines(wl, w, k)) this.gtext(str, cx, y + h * 0.74 + dy * sz, sz, '#fff', mx ? 'rgba(70,70,70,.9)' : 'rgba(120,60,0,.9)', al);
      } else if (gt.op === 'lvl' && s.wlv >= MAX_WLV) { const ml = t('g_max'); this.gtext(ml, cx, y + h * 0.5, fitSize(ml, w, Math.min(k * 0.8, w * 1.5 / Math.max(2, ml.length))), '#fff', 'rgba(70,70,70,.9)', al); }
      else this.gtext(label, cx, y + h * 0.5, fitSize(label, w, size), '#fff', kind === 'bad' ? 'rgba(130,0,25,.9)' : kind === 'gold' ? 'rgba(120,60,0,.9)' : 'rgba(0,50,130,.9)', al);
    }
  }

  /** 機緣門（第 16 輪）：青玉卦門／聖誕禮物門，門上只有「？」（和 2D 版同一套素材） */
  fateGate(gt, e, fade) {
    const HT = 2.7, X = this.xmas ? 1 : 0;
    const tl = this.proj(gt.x0 + 0.08, HT, e.z), br = this.proj(gt.x1 - 0.08, 0, e.z);
    const x = tl[0], y = tl[1], w = br[0] - tl[0], h = br[1] - tl[1], k = tl[2], cx = x + w / 2;
    const P = 'fateP' + X, S = 'fateS' + X;
    if (!this.tex[P]) { this.tex[P] = Texture.from(fatePanel(X)); this.tex[S] = Texture.from(fateSeal(X)); }
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4 + gt.x0);
    this.sp(this.tex[P], cx, y + h / 2, w, h, fade);
    const lw = Math.max(1.5, k * 0.08), c2 = '#ffe08a';
    this.rect(x - lw / 2, y - lw / 2, w + lw, lw, c2, fade); this.rect(x - lw / 2, y + h - lw / 2, w + lw, lw, c2, fade);
    this.rect(x - lw / 2, y - lw / 2, lw, h + lw, c2, fade); this.rect(x + w - lw / 2, y - lw / 2, lw, h + lw, c2, fade);
    this.rect(x - k * 0.08, y - k * 0.22, w + k * 0.16, k * 0.24, '#d99a1c', fade);
    this.rect(x - k * 0.14, y - k * 0.3, w + k * 0.28, k * 0.1, c2, fade);
    if (X) {
      this.sp(this.xtex('snow'), cx, y - k * 0.36, w + k * 0.34, k * 0.2, fade);
      const bs = Math.min(w * 0.7, k * 1.1);
      this.sp(this.tex[S], cx, y + k * 0.02 + bs / 2, bs, bs, fade);   // 頂上蝴蝶結
    } else {
      const ss = Math.min(w * 0.92, h * 0.62);
      this.sp(this.tex[S], cx, y + h * 0.45, ss, ss, fade * (0.55 + 0.45 * pulse));   // 八卦金環
    }
    const str = fateText(gt), bad = gt.half && !isGoodOp(gt.op);
    const size = Math.min(k * 1.25, w * (str.length > 1 ? 0.5 : 0.75)) * (1 + 0.06 * pulse);
    this.text(str, cx, y + h * (X ? 0.47 : 0.45), size, bad ? '#ffd0d6' : '#fff3b0', bad ? 'rgba(130,0,25,.95)' : X ? 'rgba(120,10,25,.95)' : 'rgba(10,60,55,.95)', fade);
  }

  boss(s) {
    const B = s.boss; if (s.phase === 'win') return;
    const bob = Math.sin(this.time * 2.4) * 0.15;
    const p = this.proj(B.x, 0, B.z); if (!p) return;
    const a = B.tele ? 1 + 0.06 * Math.sin(this.time * 30) : 1;
    if (B.open > 0 && s.phase === 'boss') {   // 首領破綻：腳下裂開的符陣
      if (!this.tex.oring) this.tex.oring = Texture.from(openRing());
      const rw = p[2] * 6.4 * (1 + Math.sin(this.time * 7) * 0.04);
      this.sp(this.tex.oring, p[0], p[1] + p[2] * 0.15, rw, rw / 2.6, openAlpha(B.open, this.time));
    }
    this.spr(B.sprite, p[0], p[1] - p[2] * (0.25 + bob), p[2] * 4.6 * a);
    if (this.xmas) this.xhat(B.sprite, p[0], p[1] - p[2] * (0.25 + bob), p[2] * 4.6 * a);
  }
  telegraph(s) {
    const B = s.boss; if (s.phase !== 'boss') return;
    const g = this.gr();
    const lane = i => { const x0 = -ROAD + i * 2; this.quad(g, x0, x0 + 2, s.z - 4, B.z - 1, 0.02); };
    // 最先落下的那段最紅；連環雷後面幾段淡一點，看得出順序
    if (B.tele) B.tele.parts.forEach((p, j) => {
      for (const i of p.lanes) lane(i);
      const f = 1 - p.t / p.t0, al = j ? 0.14 : 0.22 + 0.3 * f + 0.1 * Math.sin(this.time * 20);
      g.fill({ color: j ? '#ff9a2e' : '#ff1e32', alpha: Math.max(0, Math.min(1, al)) }); g.stroke({ width: 2 * this.dpr, color: '#ffdcdc', alpha: j ? 0.45 : 0.8 });
    });
    // 旋風要滑去的那條道：淡色道＋地面旋渦圈（滑到了就收掉）
    for (let i = s.head; i < s.ents.length; i++) {
      const e = s.ents[i]; if (e.k !== 'gale' || e.dead || Math.abs(e.x - e.tx) < 0.05) continue;
      const x0 = e.tx - 1, pulse = 0.5 + 0.5 * Math.sin(this.time * 12);
      if (this.quad(g, x0, x0 + 2, s.z - 1, e.z, 0.02)) g.fill({ color: this.xmas ? '#bfe2ff' : '#ff8a3a', alpha: 0.12 + 0.1 * pulse });
      const id = this.xmas ? 'gmarkx' : 'gmark'; if (!this.tex[id]) this.tex[id] = Texture.from(galeMark(this.xmas));
      const p = this.proj(e.tx, 0, e.z); if (!p) continue;
      const tm = this.tex[id], mh = p[2] * 0.85;
      this.sp(tm, p[0], p[1], mh * tm.width / tm.height, mh, 0.6 + 0.4 * pulse);
    }
    if (this.strike) {
      for (const i of this.strike.lanes) lane(i);
      g.fill({ color: '#fff0c8', alpha: Math.max(0, Math.min(1, this.strike.life * 2.5)) });
      const al = Math.min(1, this.strike.life * 4);
      for (const i of this.strike.lanes) { const p = this.proj(-2 + i * 2, 0, s.z); if (p) this.spr('fx_bolt', p[0], p[1], p[2] * 6, 0, 0, al); }
    }
  }

  charmArt() {
    const T = this.tex;
    if (!T.charm) { T.charm = Texture.from(charmTalisman()); T.chglow = Texture.from(charmGlow()); T.shdome = Texture.from(shieldDome()); T.shring = Texture.from(shieldRing()); }
    return T;
  }
  /** 護盾腳下的符環（有護盾時常亮） */
  shieldRing(s) {
    if (!(s.shield > 0) || s.phase === 'lose') return;
    const p = this.proj(s.x, 0, s.z - 0.2); if (!p) return;
    const w = p[2] * (1.9 + squadR(s.count) * 1.9) * 1.08;
    this.sp(this.charmArt().shring, p[0], p[1], w, w / 3, 0.85);
  }
  /** 金睛加持：隊伍腳下的符陣（沿用精怪符陣，最後 1.5 秒閃爍） */
  furyRing(s) {
    if (!(s.fury > 0) || s.phase === 'lose') return;
    const p = this.proj(s.x, 0, s.z + 0.5); if (!p) return;
    if (!this.tex.ering) { this.tex.ering = Texture.from(eliteRing(false)); this.tex.eringx = Texture.from(eliteRing(true)); this.tex.eaura = Texture.from(eliteAura(false)); this.tex.eaurax = Texture.from(eliteAura(true)); }
    const rw = p[2] * (3.4 + squadR(s.count) * 1.6) * (1 + Math.sin(this.time * 5) * 0.04);
    this.sp(this.tex['ering' + (this.xmas ? 'x' : '')], p[0], p[1], rw, rw / 2.6, furyAlpha(s.fury, this.time));
  }
  squad(s, dt, shadows) {
    const hero = heroOf(s.hero), n = Math.max(0, Math.min(MAX_SHOWN, s.count - 1));
    this.trail.unshift(s.x); if (this.trail.length > 40) this.trail.length = 40;
    while (this.shown.length < n) this.shown.push({ sc: 0 });
    this.shown.length = n;
    const spread = Math.min(0.42, 1.75 / Math.sqrt(Math.max(1, n)));
    const dead = s.phase === 'lose', win = s.phase === 'win';
    if (n) {
      const R = spread * Math.sqrt(n) * 1.05, zc = s.z + 0.15 + spread * Math.sqrt(n) * 0.55, p = this.proj(this.trail[Math.min(this.trail.length - 1, 4)] || s.x, 0, zc);
      if (p) shadows.push(p[0], p[1] + p[2] * R * 0.35, p[2] * R * 0.9, p[2] * (R * 2 + 0.5));
    }
    const tx = this.hueTex(hero.fox, hero.foxHue || 0);
    for (let i = 0; i < n; i++) {
      const f = this.shown[i]; f.sc = Math.min(1, f.sc + dt * 6);
      const a = (i + 1) * 2.39996, rad = spread * Math.sqrt(i + 1);
      const oz = 0.15 + (spread * Math.sqrt(n) + rad * Math.sin(a)) * 0.55, ox = rad * Math.cos(a) * 1.05;
      const x = this.trail[Math.min(this.trail.length - 1, Math.round((2.2 - oz) * 3))] + ox, z = s.z + oz;
      const hop = Math.abs(Math.sin(this.time * (win ? 9 : 13) + i * 1.7)) * (win ? 0.5 : 0.16);
      const p = this.proj(Math.max(-ROAD - 0.4, Math.min(ROAD + 0.4, x)), 0, z); if (!p) continue;
      const it = this.item(z, 7, tx); it.x = p[0]; it.y = p[1] - p[2] * hop; it.s = p[2] * 0.8 * f.sc; it.a = i % 2;
    }
    if (!dead) {
      const hop = Math.abs(Math.sin(this.time * (win ? 9 : 11))) * (win ? 0.6 : 0.12);
      const p = this.proj(s.x, 0, s.z - 0.5);
      if (p) {
        shadows.push(p[0], p[1] + p[2] * 0.12, p[2] * 0.4, 0);
        const it = this.item(s.z - 0.5, 8, null); it.x = p[0]; it.y = p[1] - p[2] * hop; it.s = p[2] * 1.75; it.b = 'hero_' + hero.id;
      }
    }
  }
  /** 門上的字先排隊，flushGate 時才畫（疊在福燈、子彈上面） */
  gtext(str, x, y, size, fill, stroke, alpha = 1) { (this.gq ||= []).push([str, x, y, size, fill, stroke, alpha]); }
  flushGate() { const q = this.gq || []; for (const a of q) this.text(a[0], a[1], a[2], a[3], a[4], a[5], a[6]); q.length = 0; }
  countPill(s) {
    if (s.phase === 'lose') return;
    const near = pillFade(s) < 1, fa = near ? 0.85 : 1;   // 反饋 #311：門快到時數牌移到隊伍腳下，不擋門上的門檻數字
    const p = near ? this.proj(s.x, 0, s.z - 1.5) : this.proj(s.x, 1.95, s.z - 0.5); if (!p) return;
    const size = this.ui * 24 * this.dpr * (1 + this.pop * 0.35), str = String(s.count);
    const w = size * (0.62 * str.length + 0.9), h = size * 1.35, x = p[0] - w / 2, y = Math.max(this.yh * 0.4, p[1] - h);
    const g = this.gr();
    g.roundRect(x, y, w, h, h / 2).fill({ color: '#1e3c8c', alpha: 0.88 }).stroke({ width: 2 * this.dpr, color: '#ffffff' }); g.alpha = fa;
    this.text(str, p[0], y + h / 2 + size * 0.04, size, '#fff', null, fa);
  }
  bossBar(s) {
    if (s.phase !== 'boss') return;
    const B = s.boss, w = Math.min(this.W * 0.7, 420 * this.dpr), h = 14 * this.dpr * this.ui, x = (this.W - w) / 2, y = 78 * this.dpr * this.ui;
    const g = this.gr();
    g.roundRect(x - 3, y - 3, w + 6, h + 6, h / 2 + 3).fill({ color: '#1e0a0a', alpha: 0.8 });
    g.roundRect(x, y, Math.max(h, w * B.hp / B.hpMax), h, h / 2).fill({ color: B.open > 0 ? '#ffd24a' : '#ff4258' });
    if (B.open > 0) g.roundRect(x - 3, y - 3, w + 6, h + 6, h / 2 + 3).stroke({ width: 2 * this.dpr, color: '#fff6d0' });   // 破綻中：血條變金、描亮邊
  }

  shot(b, blend) {
    const p = this.proj(b.x, 0.9, b.z); if (!p) return;
    const h = p[2] * (b.w === 'thunder' ? 1.5 : SHOT_ROT[b.w] ? 0.34 : b.w === 'quake' ? 1.1 : b.w === 'petal' ? 0.5 : 0.75) * (b.aw ? 1.3 : 1);   // 覺醒：子彈大三成、底下一圈金光（金睛加持的子彈也有金光）
    if (b.aw || b.fu) { const gt = this.tex.aglow || (this.tex.aglow = Texture.from(mkCanvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,236,150,.85)'); r.addColorStop(0.45, 'rgba(255,190,60,.35)'); r.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }))), gh = p[2] * (b.w === 'quake' ? 1.4 : 0.9); this.sp(gt, p[0], p[1], gh, gh, 0.7, 0, 'add'); }
    if (b.w === 'quake') { for (let j = -1; j <= 1; j++) { const q = this.proj(b.x + j * 0.8, 0, b.z + Math.abs(j) * 0.24); if (q) this.spr('rock', q[0], q[1], q[2] * (j ? 0.7 : 1)); } }
    else this.spr(SHOT_SPR[b.w], p[0], p[1], h, 1, SHOT_ROT[b.w] ? -Math.PI / 2 + Math.atan2(b.vx, b.spd) : b.w === 'petal' ? this.time * 9 + b.x0 : 0, 1, blend);
  }
  effect(f) {
    const p = this.proj(f.x, f.y, f.z); if (!p) return;
    const u = f.life / f.t0;
    if (f.k === 'chain') {
      const x0 = p[0], y0 = p[1], k = p[2];
      const q = this.proj(f.x2, f.y, f.z2); if (!q) return;
      const g = this.gr(); g.blendMode = 'add';
      g.moveTo(x0, y0).lineTo(q[0], q[1]).stroke({ width: Math.max(2, k * 0.12), color: '#ffb36b', alpha: Math.max(0, Math.min(1, u)), cap: 'round' });
    } else this.spr(f.k === 'ring' ? 'fx_ring_s' : 'fx_burst', p[0], p[1], p[2] * f.size * (1.2 - u * 0.7), 1, 0, Math.max(0, Math.min(1, u * 1.6)), 'add');
  }
  floaters(dt) {
    this.floats = this.floats.filter(f => {
      f.life -= dt; f.y += dt * 1.6;
      const p = this.proj(f.x, f.y, f.z); if (!p) return false;
      const fs = this.ui * (f.big ? 30 : 26) * this.dpr;
      this.text(f.str, floatX(p[0], f.str, fs, this.W), p[1], fs, f.col, 'rgba(40,20,10,.85)', Math.max(0, Math.min(1, f.life * 3)));
      return f.life > 0;
    });
  }
}
const byFar = (a, b) => b.z - a.z;
export { laneOf };
