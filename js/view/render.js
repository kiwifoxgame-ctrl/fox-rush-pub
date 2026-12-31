// 局內畫面：偽 3D 跑道（地板逐列貼圖）、門、敵人、分身隊伍、彈幕與特效。只讀 state，不改規則。
// 效能（手機 60fps）：地面畫在低解析度緩衝、文字／分身變體／雲／門板進動態圖集、同色路面合併成一次 fill、
// 影子與疊加發光各自集中一趟、狀態只在改變時才送、每格不配置閉包（物件池）。量測：node tools/perf.mjs
import { ROAD, squadR, heroOf, isGoodOp, laneOf, flowX, ELITE, OPEN, warded, MAX_WLV } from '../core/rules.js';
import { openRing, openAlpha } from './open.js';
import { eliteRing, eliteAura, eliteWard, furyAlpha } from './elite.js';
import { t } from '../core/i18n.js';
import { initQuality, degrade, upgrade, setQuality } from './quality.js';
import { ATLAS } from './atlas.js';
import { lantern, tree, gift, hat, holly, snowman, hatPlace } from './xmas.js';
import { springPool, springBeam, springWake } from './spring.js';
import { demonOrb, snowOrb } from './orb.js';
import { galeFrame, galeMark, GALE_FRAMES } from './gale.js';
import { fatePanel, fateSeal } from './fate.js';
import { charmTalisman, charmGlow, shieldDome, shieldRing } from './charm.js';

const PAL = {
  meadow:  { sky: ['#6fbdf5', '#dff4ff'], haze: '#d9f0dc', road: '#e9d8a8', orb: '#fff7c9', hill: '#7fb98a' },
  forest:  { sky: ['#4f9f92', '#d6f0cf'], haze: '#cde6c6', road: '#d9cfa0', orb: '#fdffd8', hill: '#4f8a66' },
  snow:    { sky: ['#8db6e6', '#f3f8ff'], haze: '#eaf2fa', road: '#cfdcec', orb: '#ffffff', hill: '#b9cfe6' },
  volcano: { sky: ['#4a1c2b', '#f09458'], haze: '#c96a45', road: '#8a5a4a', orb: '#ffd27a', hill: '#5a2a2c' },
  sea:     { sky: ['#3f9bdc', '#d3f1ff'], haze: '#c9ecf8', road: '#ead9b0', orb: '#fffbe0', hill: '#5aa7c4' },
  moon:    { sky: ['#15173f', '#6654a4'], haze: '#54488c', road: '#8f86c2', orb: '#fff6cf', hill: '#2c2a66', stars: 1 },
  desert:  { sky: ['#e08a4a', '#ffe6b0'], haze: '#f3d9a4', road: '#e6c88a', orb: '#fff1c0', hill: '#c98f55' },
  swamp:   { sky: ['#34525a', '#a9c7a0'], haze: '#9dbb98', road: '#8f9a72', orb: '#e6ffd0', hill: '#3f6652' },
  kunlun:  { sky: ['#5f8fd6', '#eaf4ff'], haze: '#dfeaf6', road: '#c9d2dc', orb: '#ffffff', hill: '#8fa6c4' },
  sky:     { sky: ['#3f7fe0', '#ffe9c9'], haze: '#ffe9d6', road: '#f2e6c9', orb: '#fff3b8', hill: '#e9d0e6' },
  nether:  { sky: ['#170f2b', '#5a2f6a'], haze: '#4a2a5c', road: '#6d5a86', orb: '#c9b6ff', hill: '#2a173f', stars: 1 },
  origin:  { sky: ['#0d1030', '#3a5bb0'], haze: '#3b4f9a', road: '#9fb0e6', orb: '#ffffff', hill: '#1b2260', stars: 1 },
};
// 場景的天氣粒子：[圖, 數量, 大小, 往下速度(負的往上), 橫向飄移, 疊加發光]
const AMB = {
  meadow: ['petal', 16, 0.022, 0.10, 0.05, 0], forest: ['leaf', 14, 0.026, 0.09, 0.07, 0], snow: ['fx_snow', 26, 0.02, 0.13, 0.04, 0],
  volcano: ['fx_ember', 22, 0.02, -0.16, 0.03, 1], sea: ['fx_orb', 12, 0.012, -0.06, 0.02, 1], moon: ['spark', 16, 0.018, -0.03, 0.03, 1],
  desert: ['fx_streak', 12, 0.006, 0.02, 0.55, 0], swamp: ['fx_orb', 16, 0.012, -0.04, 0.03, 1], kunlun: ['fx_snow', 30, 0.018, 0.16, 0.12, 0],
  sky: ['fx_streak', 10, 0.008, 0.03, 0.4, 0], nether: ['fx_wisp', 14, 0.03, -0.07, 0.02, 1], origin: ['spark', 20, 0.012, -0.05, 0.02, 1],
};
// 聖誕祭額外的雪（疊在場景天氣上）
const XSNOW = ['fx_snow', 34, 0.016, 0.11, 0.05, 0];
const GATE_COL = { good: ['#2f9bff', '#bfe4ff'], bad: ['#ff4258', '#ffd0d6'], gold: ['#ffab1f', '#fff0c2'], thr: ['#a45cff', '#ecd9ff'] };
const SHOT_SPR = { fire: 'fx_ember', frost: 'fx_snow', arrow: 'arrow_w', thunder: 'bolt', sword: 'sword', quake: 'rock', wisp: 'fx_wisp', petal: 'petal' };
const SHOT_ROT = { arrow: 1, sword: 1 };   // 橫的圖，要轉成朝前
const SHOT_SFX = { sword: 'sfx_swords', quake: 'sfx_quake' };   // 其他武器用通用的發射聲
const FONT = '"Microsoft JhengHei","PingFang TC","Hiragino Sans","Noto Sans CJK TC","Noto Sans TC",sans-serif';
const MAX_SHOWN = 60;
const CAM_H = 5.2, D0 = 8.5, FAR = 120;

const imgCache = {};
export function loadImage(src) {
  return imgCache[src] || (imgCache[src] = new Promise((res, rej) => {
    const im = new Image(); im.onload = () => res(im); im.onerror = () => { delete imgCache[src]; rej(new Error('img ' + src)); }; im.src = src;   // 失敗的不快取，重試時重新下載（反饋 #217）
  }));
}
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** 機緣門上寫的字：一般只有「?」，半掩門（第 17 輪）露出符號「×?」 */
/** 門上的字級：中日文字一個字算 1 格、其他 0.55 格，含中日文的字不超出門寬（「武器 +1」在三道門並排時原本會超出） */
export function fitSize(str, w, size) {
  let u = 0, cjk = false;
  for (const ch of str) { const c = ch.codePointAt(0) > 0x2e7f; u += c ? 1 : ch === ' ' ? 0.3 : 0.58; cjk = cjk || c; }
  return cjk ? Math.min(size, w * 0.86 / u) : size;
}
/** 武器門的武器名：英文等長名字有空格時拆兩行、字放大（反饋 #235：三道門並排時「Petal Dance」縮得太小）；回傳 [字, 字級, 行偏移（字級倍數）] */
export function wpnLines(str, w, k) {
  const one = fitSize(str, w, Math.min(k * 0.55, w * 1.6 / Math.max(2, str.length)));
  const sp = [...str.matchAll(/ /g)].map(m => m.index);
  if (!sp.length || str.length < 7) return [[str, one, 0]];
  const i = sp.reduce((a, b) => (Math.abs(b - str.length / 2) < Math.abs(a - str.length / 2) ? b : a));
  const a = str.slice(0, i), b = str.slice(i + 1), L = Math.max(a.length, b.length);
  const two = fitSize(a.length >= b.length ? a : b, w, Math.min(k * 0.5, w * 1.6 / Math.max(2, L)));
  return two > one * 1.25 ? [[a, two, -0.5], [b, two, 0.55]] : [[str, one, 0]];
}
/** 前方 9 單位內有還沒走過的門：回傳 0.35（數牌移到腳下，反饋 #311），沒有回傳 1 */
export function pillFade(s) {
  for (let i = s.head; i < s.ents.length; i++) { const e = s.ents[i]; if (e.z > s.z + 9) break; if (e.k === 'gate' && !e.used && e.z > s.z) return 0.35; }
  return 1;
}
export const fateText = g => g.half ? gateLabel(g).replace(/[0-9]+/, '') + '?' : '?';
export function gateLabel(g) {
  if (g.op === 'add') return '+' + g.val;
  if (g.op === 'sub') return '−' + g.val;
  if (g.op === 'mul') return '×' + g.val;
  if (g.op === 'div') return '÷' + g.val;
  if (g.op === 'wpn') return t('w_' + g.val);
  return t('g_lvl', { n: g.val });
}

// 動態圖集：執行時才產生的小圖（文字、轉色／翻轉的分身、雲、門板）都擠進同一張畫布，
// 讓同一格的 drawImage 盡量來自同一張貼圖（GPU 可合批），也省掉每格重畫文字描邊的成本。滿了整張清掉重來。
class DynAtlas {
  constructor(size = 2048) {
    this.size = size; this.c = document.createElement('canvas'); this.c.width = this.c.height = size;
    this.g = this.c.getContext('2d'); this.map = new Map(); this.sx = 0; this.sy = 0; this.rowH = 0;
    this.misses = 0; this.clears = 0;   // 量測用
  }
  clear() { this.clears++; this.g.clearRect(0, 0, this.size, this.size); this.map.clear(); this.sx = this.sy = this.rowH = 0; }
  /** 取得 key 對應的格子 [x, y, w, h]；沒有就配一格並呼叫 paint(g)（g 已平移到格子左上角） */
  get(key, w, h, paint) {
    let r = this.map.get(key); if (r) return r;
    w = Math.min(this.size - 4, Math.ceil(w)); h = Math.min(this.size - 4, Math.ceil(h));
    if (this.sx + w + 4 > this.size) { this.sx = 0; this.sy += this.rowH + 4; this.rowH = 0; }
    if (this.sy + h + 4 > this.size) this.clear();
    this.misses++; r = [this.sx + 2, this.sy + 2, w, h];
    this.sx += w + 4; this.rowH = Math.max(this.rowH, h);
    const g = this.g; g.save(); g.translate(r[0], r[1]); g.beginPath(); g.rect(0, 0, w, h); g.clip(); paint(g); g.restore();
    this.map.set(key, r); return r;
  }
}
const TXT_STEP = Math.log(1.12);   // 文字快取的字級分檔（相鄰檔差 12%，畫的時候再縮放）

export class View {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.atlas = null; this.ground = null; this.plant = null; this.theme = ''; this.dyn = new DynAtlas();
    this.fb = document.createElement('canvas'); this.fg = this.fb.getContext('2d'); this.fpat = null;   // 地面半解析度緩衝
    this.fx = []; this.floats = []; this.shake = 0; this.flash = 0; this.strike = null;
    this.trail = []; this.shown = []; this.time = 0; this.camX = 0; this.lastCount = 0; this.pop = 0;
    this.ox = 0; this.oy = 0; this.ca = 1; this.co = 'source-over';
    // 每格重複使用的物件池（避免每格配置幾百個閉包、陣列 → GC 卡頓）
    this.pool = []; this.order = []; this.nItems = 0; this.sh = []; this.nsh = 0; this.add = []; this.nadd = 0;
    this.pr = []; for (let i = 0; i < 32; i++) this.pr.push([0, 0, 0]); this.pi = 0;
    this.m = new DOMMatrix();
    // 診斷用開關（實機比較；main.js 的 FPS 模式點一下切換）：floorBuf 地面半解析度緩衝、dynText 文字進動態圖集
    this.opt = { floorBuf: true, dynText: true }; this.mpat = null;
    // 畫質：像素預算（手機較低）；掉幀時 degrade() 再往下調，並記在本機下次沿用
    const mobile = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    initQuality(this, mobile ? 1.3e6 : 2.4e6); this.gc = {};   // 畫質：自動／高／省電（view/quality.js）
    this.xmas = false; this.xa = null;
    this.resize();
  }
  /** 聖誕祭裝飾開關；素材第一次開時才畫成離屏圖 */
  setXmas(on) {
    this.xmas = !!on;
    if (on && !this.xa) this.xa = { lan: lantern(), glan: lantern(128, true), tree: tree(), gifts: [gift(0), gift(1), gift(2)], hat: hat(), holly: holly(), sman: snowman(160) };
  }
  /** 聖誕素材放進動態圖集（同一張貼圖、可合批）；圖集清掉時會自動重畫 */
  xr(name, flip = 0) {
    const c = name === 'gift0' || name === 'gift1' || name === 'gift2' ? this.xa.gifts[+name[4]] : this.xa[name];
    if (name === 'gglow') return this.dyn.get('x_gglow', 64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,150,.95)'); r.addColorStop(0.5, 'rgba(255,200,70,.45)'); r.addColorStop(1, 'rgba(255,170,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    if (name === 'glow') return this.dyn.get('x_glow', 64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,170,80,.9)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    return this.dyn.get('x_' + name + (flip ? 'f' : ''), c.width, c.height, g => { if (flip) { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(c, 0, 0); });
  }
  /** 聖誕祭：異獸與首領頭上的紅帽（位置逐隻對位，見 xmas.js 的 HAT_FIT） */
  xhat(name, x, yb, h) {
    const f = ATLAS[name]; if (!f) return;
    const p = hatPlace(name, x, yb, h, f[2] / f[3]); if (p) this.blit(this.dyn.c, this.xr('hat'), p[0], p[1], p[2], 0, p[3]);
  }
  async load(theme) {
    this.atlas = await loadImage('img/atlas.webp');
    if (theme && theme !== this.theme) {
      const [g, p] = await Promise.all([loadImage(`img/ground_${theme}.jpg`), loadImage(`img/plant_${theme}.png`)]);
      const c = document.createElement('canvas'); c.width = c.height = 512;
      c.getContext('2d').drawImage(g, 0, 0, 512, 512);
      this.ground = c; this.plant = p; this.theme = theme;
      this.fpat = this.fg.createPattern(c, 'repeat'); this.mpat = this.g.createPattern(c, 'repeat');
    }
  }
  resize() {
    const cw = this.cv.clientWidth || innerWidth, ch = this.cv.clientHeight || innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    while (cw * ch * dpr * dpr > this.budget && dpr > 0.75) dpr -= 0.25;
    this.dpr = dpr; this.W = Math.round(cw * dpr); this.H = Math.round(ch * dpr);
    if (this.cv.width !== this.W || this.cv.height !== this.H) { this.cv.width = this.W; this.cv.height = this.H; }
    this.yh = this.H * 0.3;
    this.ppu0 = Math.min(0.096 * this.H, this.W * 0.9 / (2 * ROAD));   // 隊伍所在深度的 像素/單位
    this.F = this.ppu0 * D0;
    this.ui = Math.max(0.6, Math.min(cw / 400, ch / 720, 1.5));     // 文字縮放基準
    // 地面緩衝：解析度 1/2（降畫質後 1/3），一格只用一次 drawImage 放大貼回
    this.fs = this.lowFx ? 3 : 2;
    this.y0 = Math.ceil(this.yh + CAM_H * this.F / FAR);
    const fw = Math.ceil((this.W + 40) / this.fs), fh = Math.max(1, Math.ceil((this.H - this.y0) / this.fs));
    if (this.fb.width !== fw || this.fb.height !== fh) { this.fb.width = fw; this.fb.height = fh; }
    if (this.ground) { this.fpat = this.fg.createPattern(this.ground, 'repeat'); this.mpat = this.g.createPattern(this.ground, 'repeat'); }
    this.gc = {}; this.dyn.clear();
  }
  /** 掉幀時降一級畫質（解析度、地面緩衝、天氣粒子）；已經最低回傳 false */
  degrade() {
    return degrade(this);
  }
  /** 順暢一段時間後升回一級（反饋 #245） */
  upgrade() { return upgrade(this); }
  setQuality(q) { setQuality(this, q); }
  /** 漸層快取（每格重建很貴）；resize 時清空 */
  grad(key, make) { return this.gc[key] || (this.gc[key] = make()); }
  reset(s) {
    this.fx = []; this.floats = []; this.shake = 0; this.flash = 0; this.strike = null;
    this.trail = []; this.shown = []; this.camX = 0; this.lastCount = s.count; this.pop = 0; this.zc = s.z;
  }
  /** 世界座標 → 螢幕；回傳 [sx, sy, 像素/單位]（共用的暫存陣列，馬上用掉），在鏡頭後面回傳 null */
  proj(x, y, z) {
    const dd = z - this.zc + D0;
    if (dd < 0.8) return null;
    const k = this.F / dd, r = this.pr[this.pi = (this.pi + 1) & 31];
    r[0] = this.W / 2 + (x - this.camX) * k; r[1] = this.yh + (CAM_H - y) * k; r[2] = k;
    return r;
  }
  // ---------- 狀態切換只在值改變時才送（globalAlpha／混合模式） ----------
  A(a) { if (a !== this.ca) { this.g.globalAlpha = a; this.ca = a; } }
  C(op) { if (op !== this.co) { this.g.globalCompositeOperation = op; this.co = op; } }

  /** 畫一格圖：src 圖、f=[x,y,w,h]；center=0 時 sy 是腳底；旋轉用 setTransform（比 save/restore 便宜） */
  blit(src, f, sx, sy, h, center, rot) {
    const g = this.g, w = h * f[2] / f[3], cy = center ? sy : sy - h / 2;
    if (rot) {
      const c = Math.cos(rot), s = Math.sin(rot);
      g.setTransform(c, s, -s, c, sx + this.ox, cy + this.oy);
      g.drawImage(src, f[0], f[1], f[2], f[3], -w / 2, -h / 2, w, h);
      g.setTransform(1, 0, 0, 1, this.ox, this.oy);
    } else g.drawImage(src, f[0], f[1], f[2], f[3], sx - w / 2, cy - h / 2, w, h);
  }
  spr(name, sx, sy, h, center = 0, rot = 0) { const f = ATLAS[name]; if (f && this.atlas) this.blit(this.atlas, f, sx, sy, h, center, rot); }
  /** 分身的翻轉／轉色版本（緋櫻的櫻色分身）：預先畫進動態圖集 */
  variant(name, hue, flip) {
    const f = ATLAS[name];
    return this.dyn.get(name + '@' + hue + (flip ? 'f' : ''), f[2], f[3], g => {
      let src = this.atlas, sx = f[0], sy = f[1];
      if (hue) {
        const c = document.createElement('canvas'); c.width = f[2]; c.height = f[3];
        const x = c.getContext('2d'); x.drawImage(this.atlas, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
        const im = x.getImageData(0, 0, f[2], f[3]), d = im.data, a = hue * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
        for (let i = 0; i < d.length; i += 4) {   // YIQ 空間旋轉色相
          const r = d[i], gg = d[i + 1], b = d[i + 2];
          const y = 0.299 * r + 0.587 * gg + 0.114 * b, ii = 0.596 * r - 0.274 * gg - 0.322 * b, q = 0.211 * r - 0.523 * gg + 0.312 * b;
          const i2 = ii * co - q * si, q2 = ii * si + q * co;
          d[i] = y + 0.956 * i2 + 0.621 * q2; d[i + 1] = y - 0.272 * i2 - 0.647 * q2; d[i + 2] = y - 1.106 * i2 + 1.703 * q2;
        }
        x.putImageData(im, 0, 0); src = c; sx = 0; sy = 0;
      }
      if (flip) { g.translate(f[2], 0); g.scale(-1, 1); }
      g.drawImage(src, sx, sy, f[2], f[3], 0, 0, f[2], f[3]);
    });
  }
  /** 描邊文字：依字級分檔快取進動態圖集，之後每格只是一次 drawImage */
  text(str, x, y, size, fill, stroke = 'rgba(40,20,10,.85)') {
    if (size < 4) return;
    if (!this.opt.dynText) {   // 直接畫（舊做法）：遊戲中不寫動態圖集
      const g = this.g; g.font = `900 ${Math.max(6, size) | 0}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (stroke) { g.lineJoin = 'round'; g.lineWidth = Math.max(2, size * 0.2); g.strokeStyle = stroke; g.strokeText(str, x, y); }
      g.fillStyle = fill; g.fillText(str, x, y); return;
    }
    const b = Math.round(Math.log(size) / TXT_STEP), ref = Math.min(150, Math.exp(b * TXT_STEP)), pad = Math.ceil(ref * 0.16) + 2;
    const key = str + '|' + b + '|' + fill + '|' + (stroke || '');
    const font = `900 ${ref | 0}px ${FONT}`;
    let r = this.dyn.map.get(key);
    if (!r) {
      const dg = this.dyn.g; dg.font = font;
      const w = dg.measureText(str).width + pad * 2, h = ref * 1.3 + pad * 2;
      r = this.dyn.get(key, w, h, g => {
        g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (stroke) { g.lineJoin = 'round'; g.lineWidth = Math.max(2, ref * 0.2); g.strokeStyle = stroke; g.strokeText(str, w / 2, h / 2); }
        g.fillStyle = fill; g.fillText(str, w / 2, h / 2);
      });
    }
    const sc = size / ref, w = r[2] * sc, h = r[3] * sc;
    this.g.drawImage(this.dyn.c, r[0], r[1], r[2], r[3], x - w / 2, y - h / 2, w, h);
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
  /** 物件池：取一個項目（z 越大越遠，先畫） */
  item(z, k, e) {
    let it = this.pool[this.nItems];
    if (!it) { it = { z: 0, k: 0, e: null, x: 0, y: 0, s: 0, a: 0, b: 0 }; this.pool.push(it); }
    this.nItems++; it.z = z; it.k = k; it.e = e; return it;
  }
  /** 記一個影子（腳底 x,y、高 h、寬 w；w=0 用圖的比例） */
  shadow(x, y, h, w = 0) { const a = this.sh, n = this.nsh; a[n] = x; a[n + 1] = y; a[n + 2] = h; a[n + 3] = w; this.nsh = n + 4; }

  draw(s, dt) {
    const g = this.g, W = this.W, H = this.H, P = PAL[s.theme] || PAL.meadow;
    this.time += dt; this.zc = s.z;
    this.camX += (s.x * 0.55 - this.camX) * Math.min(1, dt * 8);
    this.shake = Math.max(0, this.shake - dt * 2.5); this.flash = Math.max(0, this.flash - dt); this.pop = Math.max(0, this.pop - dt * 4);
    this.ox = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 14 * this.dpr : 0;
    this.oy = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 10 * this.dpr : 0;
    g.setTransform(1, 0, 0, 1, this.ox, this.oy);
    g.globalAlpha = 1; this.ca = 1; g.globalCompositeOperation = 'source-over'; this.co = 'source-over';
    this.sky(P); this.floor(s, P); this.road(s, P); this.scenery(s);

    // 收集：地上的影子、要依深度排序的物件、疊加發光的物件
    this.nItems = 0; this.nsh = 0; this.nadd = 0;
    for (let i = s.head; i < s.ents.length; i++) {
      const e = s.ents[i];
      if (e.z > s.z + FAR) break;
      if (e.k === 'gate') this.item(e.z, 1, e);
      else if (e.k === 'foe') { if (!e.dead) this.unitItem(e, 2, 1.3 + Math.abs(Math.sin(this.time * 6 + e.x * 3)) * 0.08); }
      else if (e.k === 'rock') this.unitItem(e, 3, 1.7);
      else if (e.k === 'urn') { if (!e.dead) this.unitItem(e, 4, 1.3); }
      else if (e.k === 'jade') { if (!e.got) this.item(e.z, 5, e); }
      else if (e.k === 'lamp') { if (!e.dead) this.unitItem(e, 11, 0.9); }
      else if (e.k === 'orb') { if (!e.dead && s.phase === 'boss') this.unitItem(e, 13, 1.4); }
      else if (e.k === 'gale') { if (!e.dead && s.phase === 'boss') this.unitItem(e, 14, 1.6); }
      else if (e.k === 'spring') { if (!e.got) this.item(e.z, 12, e); }
      else if (e.k === 'charm') { if (!e.got) this.unitItem(e, 15, 0.9); }
    }
    if (s.phase !== 'win') {
      const p = this.proj(s.boss.x, 0, s.boss.z);
      if (p) { this.shadow(p[0], p[1] + p[2] * 0.2, p[2] * 1.4); this.item(s.boss.z, 6, null); }
    }
    this.squad(s, dt);
    if (s.shield > 0 && s.phase !== 'lose') this.item(s.z - 8, 16, null);   // 護盾光罩：畫在隊伍前面
    for (const b of s.shots) { if (SHOT_ROT[b.w] || b.w === 'quake' || b.w === 'petal') this.item(b.z, 9, b); else this.add[this.nadd++] = b; }
    for (const f of this.fx) { if (f.k === 'p') this.item(f.z, 10, f); else this.add[this.nadd++] = f; }

    this.telegraph(s);
    // 影子一次畫完（同一張圖、同一個透明度）
    if (this.nsh) {
      this.A(0.45); const sh = this.sh, f = ATLAS.shadow;
      for (let i = 0; i < this.nsh; i += 4) {
        const h = sh[i + 2], w = sh[i + 3] || h * f[2] / f[3];
        g.drawImage(this.atlas, f[0], f[1], f[2], f[3], sh[i] - w / 2, sh[i + 1] - h, w, h);
      }
      this.A(1);
    }
    this.furyRing(s);
    this.shieldRing(s);
    const ord = this.order; ord.length = this.nItems;
    for (let i = 0; i < this.nItems; i++) ord[i] = this.pool[i];
    ord.sort(byFar);
    for (let i = 0; i < ord.length; i++) this.drawItem(ord[i], s);
    // 疊加發光（子彈、爆光、連鎖）集中一趟，混合模式只切一次
    if (this.nadd) {
      this.C('lighter');
      for (let i = 0; i < this.nadd; i++) { const o = this.add[i]; if (o.k) this.effect(o); else { this.A(1); this.shot(o); } }
      this.A(1); this.C('source-over');
    }
    this.fx = this.fx.filter(f => { f.life -= dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vy -= (f.g ?? 9) * dt; if (f.vr) f.rot += f.vr * dt; } return f.life > 0; });
    this.ambient(s);
    if (this.xmas) this.ambient(s, XSNOW);
    // 反饋 #215 #235 #345：門上的字最後才畫（不被福燈、子彈蓋住），分身數牌之後才畫飄字（不被數牌蓋住）
    this.flushGate(); this.countPill(s); this.floaters(dt); this.bossBar(s);
    if (this.strike) { this.strike.life -= dt; if (this.strike.life <= 0) this.strike = null; }
    if (this.flash > 0) {
      const gr = this.grad('flash', () => { const r = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
        r.addColorStop(0, 'rgba(255,40,60,0)'); r.addColorStop(1, 'rgba(255,40,60,1)'); return r; });
      g.setTransform(1, 0, 0, 1, 0, 0); this.A(Math.min(1, this.flash * 1.4)); g.fillStyle = gr; g.fillRect(0, 0, W, H); this.A(1);
    }
  }
  /** 地上單位：記影子、存好投影座標給 drawItem 用 */
  unitItem(e, k, h) {
    const p = this.proj(e.x, 0, e.z); if (!p) return;
    this.shadow(p[0], p[1] + p[2] * 0.12, p[2] * h * 0.28);
    const it = this.item(e.z, k, e); it.x = p[0]; it.y = p[1]; it.s = p[2]; it.a = h;
  }
  drawItem(it, s) {
    switch (it.k) {
      case 1: this.gate(it.e, s); break;
      case 2: case 3: case 4: {
        const e = it.e, k = it.s;
        if (it.k === 4 && this.xmas) this.blit(this.dyn.c, this.xr('gift' + Math.floor(hash(e.z) * 3)), it.x, it.y, k * 1.25, 0, 0);   // 聖誕祭：寶甕換成禮物盒
        else if (it.k === 3 && this.xmas) this.blit(this.dyn.c, this.xr('sman'), it.x, it.y, k * 1.9, 0, 0);   // 聖誕祭：岩石換成狐耳雪人（碰撞不變）
        else {
          const el = it.k === 2 && e.elite, hu = k * it.a * (el ? ELITE.size : 1);   // 金睛精怪：腳下符陣、身後金光、體型大一點
          if (el) {
          if (!this.eliteC) this.eliteC = [eliteRing(false), eliteRing(true), eliteAura(false), eliteAura(true)];
          const x = this.xmas ? 1 : 0, C = this.eliteC, rw = k * 3.2 * (1 + Math.sin(this.time * 4 + e.z) * 0.05);
          const fr = this.dyn.get('ering' + x, C[x].width, C[x].height, g => g.drawImage(C[x], 0, 0));
          const fa = this.dyn.get('eaura' + x, C[2 + x].width, C[2 + x].height, g => g.drawImage(C[2 + x], 0, 0));
          this.blit(this.dyn.c, fr, it.x, it.y, rw / 2.6, 1, 0);
          this.A(0.8 + 0.2 * Math.sin(this.time * 5 + e.z)); this.C('lighter'); this.blit(this.dyn.c, fa, it.x, it.y + hu * 0.3, hu * 1.7, 0, 0); this.C('source-over'); this.A(1);
          }
          this.spr(it.k === 3 ? 'rock' : it.k === 4 ? 'urn' : e.sprite, it.x, it.y, hu);
          if (it.k === 2 && this.xmas && k > 4) this.xhat(e.sprite, it.x, it.y, hu);
          if (it.k === 2 && warded(e)) {   // 金睛護陣：精怪活著時同排異獸罩著護罩
            if (!this.wardC) this.wardC = [eliteWard(false), eliteWard(true)];
            const x = this.xmas ? 1 : 0, C = this.wardC[x], fw = this.dyn.get('eward' + x, C.width, C.height, g => g.drawImage(C, 0, 0));
            this.A(0.82 + 0.16 * Math.sin(this.time * 5 + e.x * 2)); this.blit(this.dyn.c, fw, it.x, it.y - hu * 0.5, hu * 1.66, 1, 0); this.A(1);
          }
          if (el) { this.C('lighter'); for (let i = 0; i < 3; i++) { const a = this.time * 2.2 + i * 2.094 + e.z; this.spr('spark', it.x + Math.cos(a) * hu * 0.45, it.y - hu * (0.4 + 0.3 * Math.sin(a * 1.3 + i)), k * 0.45, 1, a); } this.C('source-over'); }   // 繞身金火花
        }
        if (it.k === 3 || k < 6) break;
        if (it.k === 2) { const u = e.elite ? ELITE.size : 1; this.bar(it.x, it.y, k, 1.6 * u, e.hp / e.hpMax, e.elite ? '#ffc23a' : '#ff5466'); this.text('−' + Math.ceil(e.pow * e.hp / e.hpMax), it.x, it.y - k * 1.95 * u, k * 0.5, e.elite ? '#fff2c0' : '#ffe3e6', e.elite ? 'rgba(130,70,0,.92)' : 'rgba(140,10,30,.9)'); }
        else { this.bar(it.x, it.y, k, 1.5, e.hp / e.hpMax, '#ffd24a'); this.text('+' + e.gift, it.x, it.y - k * 1.85, k * 0.5, '#e9ffe4', 'rgba(20,110,40,.9)'); }
        break;
      }
      case 5: { const e = it.e, p = this.proj(e.x, 0.5 + Math.sin(this.time * 5 + e.z) * 0.15, e.z); if (p) this.spr('jade', p[0], p[1], p[2] * 0.7, 1); break; }
      case 6: this.boss(s); break;
      case 13: {   // 首領的滾地妖珠（聖誕祭是綁紅緞帶的大雪球），邊滾邊轉
        const e = it.e, k = it.s, d = k * 1.55, rot = -e.z * 1.1, id = this.xmas ? 'osnow' : 'orb';
        if (!this.orbC) this.orbC = this.xmas ? snowOrb() : demonOrb();
        const f = this.dyn.get(id, this.orbC.width, this.orbC.height, g => g.drawImage(this.orbC, 0, 0));
        this.blit(this.dyn.c, f, it.x, it.y - d * 0.45, d, 1, rot);
        this.bar(it.x, it.y, k, 1.75, e.hp / e.hpMax, '#ff9a2e');
        break;
      }
      case 14: {   // 狐火旋風（聖誕祭是雪旋風）：四格轉動
        const k = it.s, fi = Math.floor(this.time * 14) % GALE_FRAMES, id = (this.xmas ? 'galex' : 'gale') + fi;
        const C = this.galeC || (this.galeC = []); if (!C[fi]) C[fi] = galeFrame(fi / GALE_FRAMES, this.xmas);
        const f = this.dyn.get(id, C[fi].width, C[fi].height, g => g.drawImage(C[fi], 0, 0)), hh = k * 2.7;
        this.blit(this.dyn.c, f, it.x, it.y + hh * 0.07, hh, 0, 0);
        break;
      }
      case 12: {   // 靈泉（同 GL 版）
        const e = it.e, p = this.proj(e.x, 0, e.z); if (!p) break;
        const k = p[2], fade = Math.min(1, (s.z + FAR - e.z) / 15); if (k < 1.2 || fade <= 0) break;
        if (!this.springC) this.springC = [springPool(), springBeam(), springBeam(32, true), springWake()];
        const fp = this.dyn.get('spring', this.springC[0].width, this.springC[0].height, g => g.drawImage(this.springC[0], 0, 0));
        const bi = e.flow ? 2 : 1, fb = this.dyn.get(e.flow ? 'sbeamg' : 'sbeam', this.springC[bi].width, this.springC[bi].height, g => g.drawImage(this.springC[bi], 0, 0));
        if (e.flow) {   // 流泉：身後三道水痕（剛剛流過的位置）
          const fw = this.dyn.get('swake', this.springC[3].width, this.springC[3].height, g => g.drawImage(this.springC[3], 0, 0)), d = e.z - s.z;
          this.C('lighter');
          for (let i = 3; i >= 1; i--) { const q = this.proj(flowX(e, d + i * 0.9), 0, e.z); if (q) { this.A(fade * (0.55 - i * 0.13)); this.blit(this.dyn.c, fw, q[0], q[1], q[2] * (0.8 - i * 0.1), 1, 0); } }
          this.C('source-over');
        }
        this.A(fade); this.blit(this.dyn.c, fp, p[0], p[1], k * 0.83, 1, 0);
        this.A(fade * (0.5 + 0.25 * Math.sin(this.time * 3 + e.z))); this.C('lighter'); this.blit(this.dyn.c, fb, p[0], p[1], k * (e.flow ? 2.2 : 1.8), 0, 0); this.C('source-over');
        this.A(fade); if (k > 6) this.text('+' + e.gift, p[0], p[1] - k * 1.05, k * 0.5, e.flow ? '#fff4cf' : '#e9fff6', e.flow ? 'rgba(120,70,10,.9)' : 'rgba(10,90,80,.9)');
        this.A(1);
        break;
      }
      case 15: {   // 護身靈符（第 27 輪）：浮在半空的符籙＋青光
        const e = it.e, k = it.s, bob = Math.sin(this.time * 2.6 + e.z) * 0.14;
        const p = this.proj(e.x, 0.7 + bob, e.z); if (!p) break;
        const C = this.charmArt();
        this.A(0.6 + 0.25 * Math.sin(this.time * 4 + e.z)); this.C('lighter'); this.blit(this.dyn.c, C[1], p[0], p[1] - k * 1.15, k * 3.4, 1, 0); this.C('source-over'); this.A(1);
        this.blit(this.dyn.c, C[0], p[0], p[1], k * 2.3, 0, Math.sin(this.time * 1.9 + e.z) * 0.1);
        break;
      }
      case 16: {   // 護盾光罩：罩住隊伍，兩層護盾外面再一圈
        const p = this.proj(s.x, 0, s.z - 0.2); if (!p) break;
        const C = this.charmArt(), w = p[2] * (1.9 + squadR(s.count) * 1.9) * (1 + Math.sin(this.time * 3) * 0.025);
        this.A(0.5 + 0.08 * Math.sin(this.time * 4)); this.blit(this.dyn.c, C[2], p[0], p[1] + w * 0.03, w * 0.8, 0, 0);
        if (s.shield > 1) { this.A(0.34); this.blit(this.dyn.c, C[2], p[0], p[1] + w * 0.035, w * 0.8 * 1.13, 0, 0); }
        this.A(1);
        break;
      }
      case 7: {
        const r = it.e; if (r) this.blit(this.dyn.c, r, it.x, it.y, it.s, 0, 0); else this.spr(it.b, it.x, it.y, it.s);
        if (this.xmas && it.s > 9) { const sd = it.a ? 1 : -1; this.blit(this.dyn.c, this.xr('hat', it.a), it.x + sd * it.s * 0.17, it.y - it.s * 0.64, it.s * 0.36, 0, sd * 0.25); }
        break;
      }
      case 8: this.spr(it.b, it.x, it.y, it.s); if (this.xmas) this.blit(this.dyn.c, this.xr('hat'), it.x + it.s * 0.034, it.y - it.s * 0.7, it.s * 0.354, 0, 0.12); break;
      case 9: this.shot(it.e); break;
      case 11: {   // 聖誕福燈：浮在半空、輕輕晃，後面一圈暖光；頭上是血條與靈玉數
        const e = it.e, k = it.s, bob = Math.sin(this.time * 2.4 + e.z) * 0.12;
        const p = this.proj(e.x, 1.15 + bob, e.z); if (!p) break;
        const G = e.gold ? 1.25 : 1;   // 聖誕夜金福燈：大一點、金光更亮
        this.A(e.gold ? 0.6 + 0.3 * Math.sin(this.time * 5 + e.z) : 0.75); this.blit(this.dyn.c, this.xr(e.gold ? 'gglow' : 'glow'), p[0], p[1] - k * 1.05 * G, k * 2.6 * G * (e.gold ? 1.25 : 1), 1, 0); this.A(1);
        this.blit(this.dyn.c, this.xr(e.gold ? 'glan' : 'lan'), p[0], p[1], k * 2 * G, 0, Math.sin(this.time * 1.7 + e.z) * 0.08);
        if (k < 6) break;
        this.bar(p[0], p[1], k, 2.15 * G, e.hp / e.hpMax, '#ffd24a');
        this.spr('jade', p[0] - k * 0.32, p[1] - k * (2.5 * G), k * 0.42, 1);
        this.text('+' + e.v, p[0] + k * 0.18, p[1] - k * (2.5 * G), k * 0.5, '#ffd24a', 'rgba(40,20,10,.85)');
        break;
      }
      case 10: { const f = it.e, p = this.proj(f.x, f.y, f.z); if (p) { this.A(Math.min(1, f.life / f.t0 * 2)); if (f.xg) this.blit(this.dyn.c, this.xr(f.spr), p[0], p[1], p[2] * f.size, 1, f.rot); else this.spr(f.spr, p[0], p[1], p[2] * f.size, 1); this.A(1); } break; }
    }
  }

  sky(P) {
    const g = this.g, W = this.W, H = this.H, yh = this.yh;
    g.fillStyle = this.grad('sky' + P.sky, () => { const r = g.createLinearGradient(0, 0, 0, yh); r.addColorStop(0, P.sky[0]); r.addColorStop(1, P.sky[1]); return r; });
    g.fillRect(-20, -20, W + 40, yh + 22);
    const ox = W * 0.68 - this.camX * 6, oy = yh * 0.42, r = H * 0.055;
    // 光暈：漸層建在原點、用平移畫到太陽位置
    const gl = this.grad('glow', () => { const q = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 3.2);
      q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); return q; });
    g.setTransform(1, 0, 0, 1, ox + this.ox, oy + this.oy); g.fillStyle = gl; g.fillRect(-r * 4, -r * 4, r * 8, r * 8);
    g.setTransform(1, 0, 0, 1, this.ox, this.oy);
    g.fillStyle = P.orb; g.beginPath(); g.arc(ox, oy, r, 0, 7); g.fill();
    if (P.stars) {
      g.fillStyle = '#fff';
      const n = this.lowFx ? 23 : 46;
      for (let i = 0; i < n; i++) {
        const sx = ((hash(i * 3.7) * W - this.camX * 3) % W + W) % W, sy = hash(i * 8.3) * yh * 0.9, tw = 0.45 + 0.55 * Math.sin(this.time * (1 + hash(i) * 3) + i);
        this.A(0.25 + 0.6 * tw); const r2 = (0.8 + hash(i * 1.9) * 1.4) * this.dpr;
        g.fillRect(sx - r2 / 2, sy - r2 / 2, r2, r2);
      }
    }
    // 雲：形狀預先畫進動態圖集，一朵一次 drawImage（原本一朵 5 個橢圓路徑）
    const cr = this.dyn.get('cloud', 500, 225, cg => {   // 畫大一點，放大貼上時邊緣才不糊
      cg.fillStyle = '#fff'; cg.beginPath();
      for (const [dx, dy, rr] of [[0, 0, 1], [-0.9, 0.18, 0.7], [0.95, 0.15, 0.75], [0.35, -0.35, 0.7], [-0.4, -0.25, 0.6]]) { const ex = 250 + dx * 125, ey = 112.5 + dy * 75; cg.moveTo(ex + 125 * rr, ey); cg.ellipse(ex, ey, 125 * rr, 62.5 * rr, 0, 0, 7); }
      cg.fill();
    });
    this.A(P.stars ? 0.16 : 0.5);
    for (let i = 0; i < 6; i++) {
      const span = W + 400 * this.dpr, cx = ((hash(i * 5.3) * span + this.time * (4 + i) * this.dpr - this.camX * 14) % span + span) % span - 200 * this.dpr;
      const cy = yh * (0.14 + hash(i * 9.1) * 0.5), cw = H * (0.07 + hash(i * 2.7) * 0.06);
      g.drawImage(this.dyn.c, cr[0], cr[1], cr[2], cr[3], cx - cw * 2, cy - cw * 0.9, cw * 4, cw * 1.8);
    }
    // 遠山兩層
    g.fillStyle = P.hill;
    for (let L = 0; L < 2; L++) {
      const par = (L + 1) * 9, amp = yh * (0.2 - L * 0.07), step = W / 14;
      this.A(0.45 + L * 0.3); g.beginPath(); g.moveTo(-40, yh + 2);
      for (let i = -2; i <= 17; i++) {
        const wx = i * step - (this.camX * par) % step, n = Math.floor(i + (this.camX * par) / step);
        g.lineTo(wx, yh - amp * (0.35 + 0.65 * hash(n * 3.1 + L * 50)));
      }
      g.lineTo(W + 40, yh + 2); g.fill();
    }
    this.A(1);
  }

  /** 場景的天氣粒子（畫面座標、純用時間算位置，不存狀態） */
  ambient(s, A = AMB[s.theme]) {
    if (!A) return;
    const W = this.W, H = this.H, [spr, n0, size, vy, vx, add] = A, n = this.lowFx ? Math.ceil(n0 / 2) : n0;
    const spin = spr === 'petal' || spr === 'leaf';
    if (add) this.C('lighter');
    for (let i = 0; i < n; i++) {
      const sp = 0.6 + hash(i * 4.1) * 0.8, ph = hash(i * 7.7);
      let u = (ph + this.time * vy * sp) % 1; if (u < 0) u += 1;
      let v = (hash(i * 2.3) + this.time * vx * sp + Math.sin(this.time * 0.8 + i) * 0.02 - this.camX * 0.02) % 1; if (v < 0) v += 1;
      const h = H * size * (0.6 + hash(i * 5.9) * 0.9);
      const al = Math.min(1, Math.min(u, 1 - u) * 6) * (add ? 0.75 : 0.85) * (0.6 + 0.4 * Math.sin(this.time * 2 + i * 1.3) * (add ? 1 : 0) + (add ? 0 : 0.4));
      this.A(Math.max(0, Math.min(1, al)));
      this.spr(spr, v * (W + 60) - 30, u * (H + 40) - 20, h, 1, spin ? this.time * (1 + sp) + i : 0);
    }
    this.A(1); this.C('source-over');
  }

  /** 地面：在 1/fs 解析度的緩衝裡逐條貼透視紋理，再一次 drawImage 放大貼回主畫布 */
  floor(s, P) {
    const g = this.g, W = this.W, H = this.H, yh = this.yh, us = 512 / 10, y0 = this.y0, fs = this.fs;
    g.fillStyle = P.haze; g.fillRect(-20, yh, W + 40, y0 - yh + 2);
    if (this.mpat && !this.opt.floorBuf) {   // 不用緩衝：直接在主畫布逐條畫（條帶一樣依距離加寬）
      const m = this.m; g.fillStyle = this.mpat;
      for (let y = y0, st; y < H + 12; y += st) {
        st = Math.max(2, Math.round((y - yh) * 0.025));
        const k = (y - yh) / CAM_H, z = s.z + this.F / k - D0, sc = k / us;
        m.a = sc; m.d = -sc; m.e = W / 2 - this.camX * k; m.f = y + z * us * sc;
        this.mpat.setTransform(m); g.fillRect(-20, y, W + 40, st);
      }
    } else if (this.fpat) {
      const fg = this.fg, fw = this.fb.width, fh = this.fb.height, m = this.m;
      fg.fillStyle = this.fpat;
      // 條帶高度跟離地平線的距離成正比（近處透視變化慢），誤差約 2.5%；座標都是緩衝的像素
      for (let yb = 0, st; yb < fh; yb += st) {
        const y = y0 + yb * fs;
        st = Math.max(1, Math.round((y - yh) * 0.025 / fs));
        const k = (y - yh) / CAM_H, z = s.z + this.F / k - D0, sc = k / us;
        m.a = sc / fs; m.d = -sc / fs; m.e = (W / 2 - this.camX * k + 20) / fs; m.f = (y + z * us * sc - y0) / fs;
        this.fpat.setTransform(m);
        fg.fillRect(0, yb, fw, st);
      }
      g.drawImage(this.fb, 0, 0, fw, fh, -20, y0, fw * fs, fh * fs);
    } else { g.fillStyle = P.hill; g.fillRect(-20, y0, W + 40, H); }
    g.fillStyle = this.grad('fog' + P.haze, () => { const f = g.createLinearGradient(0, yh, 0, yh + H * 0.22); f.addColorStop(0, P.haze); f.addColorStop(1, P.haze + '00'); return f; });
    g.fillRect(-20, yh, W + 40, H * 0.22);
  }

  /** 在目前路徑加一個地面四邊形（不 beginPath，好讓同色的很多塊合成一次 fill） */
  quad(x0, x1, z0, z1, y = 0) {
    const a = this.proj(x0, y, z0), b = this.proj(x1, y, z0), c = this.proj(x1, y, z1), d = this.proj(x0, y, z1);
    if (!a || !c) return false;
    const g = this.g; g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath();
    return true;
  }
  road(s, P) {
    const g = this.g, zn = s.z - D0 + 1, zf = s.z + FAR;
    this.A(0.62); g.fillStyle = P.road; g.beginPath();
    if (this.quad(-ROAD, ROAD, zn, zf)) g.fill();
    this.A(0.9); g.fillStyle = '#fff8e0'; g.beginPath();
    this.quad(-ROAD - 0.09, -ROAD + 0.09, zn, zf); this.quad(ROAD - 0.09, ROAD + 0.09, zn, zf); g.fill();
    this.A(0.35); g.beginPath();
    for (let z = Math.floor(zn / 4) * 4; z < s.z + 70; z += 4) {
      if (z < zn) continue;
      this.quad(-1.05, -0.95, z, z + 1.6); this.quad(0.95, 1.05, z, z + 1.6);
    }
    g.fill();
    // 終點線：紅、白各合成一次 fill
    const fz = s.length - 13.5;
    if (fz > zn && fz < zf) {
      this.A(0.8);
      for (let c = 0; c < 2; c++) {
        g.fillStyle = c ? '#ffffff' : '#ff5a4a'; g.beginPath();
        for (let i = c; i < 12; i += 2) this.quad(-ROAD + i * 0.5, -ROAD + i * 0.5 + 0.5, fz, fz + 0.7);
        g.fill();
      }
    }
    this.A(1);
  }

  /** 路邊植物：在路外側、跟路上的東西不會重疊，所以不進深度排序，由遠到近直接畫 */
  scenery(s) {
    if (!this.plant) return;
    const g = this.g, fw = this.plant.width / 4, fh = this.plant.height;
    const i0 = Math.floor((s.z - 6) / 3), i1 = Math.ceil((s.z + 80) / 3);
    for (let i = i1; i >= i0; i--) {
      if (this.xmas && i % 3 === 0) this.xdecor(s, i / 3);   // 聖誕裝飾每 9 單位一組，跟植物一起由遠到近
      if (i * 3 >= s.z + 80) continue;
      for (let side = -1; side <= 1; side += 2) {
        const h1 = hash(i * 2 + side), x = side * (ROAD + 0.9 + h1 * 7), z = i * 3 + hash(i + side * 9) * 2;
        if (z > s.z + 45 && (i & 1)) continue;   // 遠處密度減半（又小又半透明）
        const p = this.proj(x, 0, z); if (!p) continue;
        const hh = p[2] * (1.2 + h1 * 0.9); if (hh < 1.5) continue;
        const ww = hh * fw / fh;
        this.A(Math.min(1, (s.z + 82 - z) / 20));
        g.drawImage(this.plant, Math.floor(hash(i * 7 + side) * 4) * fw, 0, fw, fh, p[0] - ww / 2, p[1] - hh, ww, hh);
      }
    }
    this.A(1);
  }

  /** 聖誕祭路邊第 j 組（z = 9j，右側 9j+4.5）：左右交替朱紅木柱吊「福」字燈籠、覆雪松樹＋禮物 */
  xdecor(s, j) {
    const g = this.g;
    for (let side = 1; side >= -1; side -= 2) {
      const z = j * 9 + (side > 0 ? 4.5 : 0); if (z > s.z + 88 || z < s.z - 6) continue;
      const lan = ((j + (side > 0 ? 1 : 0)) & 1) === 0, x = side * (ROAD + (lan ? 0.75 : 1.9 + hash(j * 3 + side) * 1.2));
      const p = this.proj(x, 0, z); if (!p) continue;
      const k = p[2], px = p[0], py = p[1]; if (k < 1.2) continue;
      const fade = Math.min(1, (s.z + 90 - z) / 18);
      this.A(fade);
      if (lan) {
        const top = py - k * 3.3, ax = px - side * k * 0.9, lh = k * 1.25;
        g.fillStyle = '#7a1f17'; g.fillRect(px - k * 0.07, top, k * 0.14, py - top);
        g.fillRect(Math.min(px, ax), top + k * 0.04, Math.abs(ax - px), k * 0.09);
        g.fillStyle = '#c8962a'; g.fillRect(px - k * 0.11, top - k * 0.06, k * 0.22, k * 0.1);
        g.fillStyle = '#f4f9ff'; g.fillRect(Math.min(px, ax), top, Math.abs(ax - px), k * 0.05);
        this.C('lighter'); this.A(fade * (0.4 + 0.08 * Math.sin(this.time * 3 + j)));
        this.blit(this.dyn.c, this.xr('glow'), ax, top + lh * 0.55, lh * 1.8, 1, 0);
        this.C('source-over'); this.A(fade);
        this.blit(this.dyn.c, this.xr('lan'), ax, top + k * 0.08 + lh, lh, 0, Math.sin(this.time * 1.6 + j) * 0.08);
      } else {
        const gi = Math.floor(hash(j * 11 + side) * 3);
        this.blit(this.dyn.c, this.xr('tree'), px, py, k * (2.6 + hash(j * 5 + side) * 0.8), 0, 0);
        this.blit(this.dyn.c, this.xr('gift' + gi), px - side * k * 0.55, py + k * 0.08, k * 0.55, 0, 0);
        this.blit(this.dyn.c, this.xr('gift' + ((gi + 1) % 3)), px + side * k * 0.35, py + k * 0.12, k * 0.42, 0, 0);
      }
    }
    this.A(1);
  }

  bar(x, y0, k, yUp, frac, col) {
    const g = this.g, w = k * 1.1, h = Math.max(3, k * 0.13), x0 = x - w / 2, y = y0 - k * yUp;
    g.fillStyle = 'rgba(30,15,10,.75)'; g.fillRect(x0 - 1, y - 1, w + 2, h + 2);
    g.fillStyle = col; g.fillRect(x0, y, w * Math.max(0, Math.min(1, frac)), h);
  }

  gate(e, s) {
    const g = this.g, HT = 2.7;
    const a0 = this.proj(-ROAD, 0, e.z); if (!a0 || a0[2] < 3) return;
    const k = a0[2], fade = Math.min(1, (s.z + FAR * 0.75 - e.z) / 15);
    if (fade <= 0) return;
    for (const gt of e.gates) {
      if (gt.taken) continue;
      if (gt.hide && !e.used) { this.fateGate(gt, e, fade); continue; }   // 機緣門：還沒走過就不揭曉
      const kind = gt.need ? 'thr' : gt.op === 'wpn' || gt.op === 'lvl' ? 'gold' : isGoodOp(gt.op) ? 'good' : 'bad';
      const [c1, c2] = GATE_COL[kind];
      const tl = this.proj(gt.x0 + 0.08, HT, e.z), br = this.proj(gt.x1 - 0.08, 0, e.z);
      const x = tl[0], y = tl[1], w = br[0] - tl[0], h = br[1] - tl[1];
      this.A((e.used ? 0.35 : 1) * fade);
      // 門板漸層預先畫進動態圖集，縮放貼上（原本每格每道門建一個漸層）
      const pr = this.dyn.get('gate' + kind, 8, 64, pg => { const gr = pg.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, c1 + 'e6'); gr.addColorStop(1, c1 + '55'); pg.fillStyle = gr; pg.fillRect(0, 0, 8, 64); });
      g.drawImage(this.dyn.c, pr[0] + 1, pr[1], pr[2] - 2, pr[3], x, y, w, h);
      g.lineWidth = Math.max(1.5, k * 0.07); g.strokeStyle = c2; g.strokeRect(x, y, w, h);
      // 鳥居橫樑
      g.fillStyle = c1; g.fillRect(x - k * 0.08, y - k * 0.22, w + k * 0.16, k * 0.24);
      g.fillStyle = c2; g.fillRect(x - k * 0.14, y - k * 0.3, w + k * 0.28, k * 0.1);
      if (this.xmas) {   // 鳥居頂上的積雪
        g.fillStyle = '#f7fbff'; g.beginPath(); g.roundRect(x - k * 0.16, y - k * 0.4, w + k * 0.32, k * 0.13, k * 0.06);
        for (let q = 0; q < 4; q++) { const dx = x + (w * (q + 0.5)) / 4; g.moveTo(dx + k * 0.2, y - k * 0.4); g.ellipse(dx, y - k * 0.4, k * 0.2, k * 0.08, 0, Math.PI, 0); }
        g.fill();
        this.blit(this.dyn.c, this.xr('holly'), x + w / 2, y + k * 0.3, k * 0.72, 0, 0);   // 正中冬青金鈴
      }
      const cx = x + w / 2, label = gateLabel(gt);
      const size = Math.min(k * 1.05, w * 1.7 / Math.max(2, label.length));
      if (gt.need) {
        this.gtext('≥' + gt.need, cx, y + h * 0.26, Math.min(k * 0.72, w * 1.5 / (String(gt.need).length + 1)), '#fff', 'rgba(60,10,110,.9)');
        this.gtext(label, cx, y + h * 0.66, fitSize(label, w, size * 0.8), '#fff3b0', 'rgba(60,10,110,.9)');
      } else if (gt.op === 'wpn') {
        const rot = SHOT_ROT[gt.val], f = ATLAS[SHOT_SPR[gt.val]];
        this.spr(SHOT_SPR[gt.val], cx, y + h * 0.34, rot ? k * 0.9 * f[3] / f[2] * 1.6 : k * 0.9, 1, rot ? -Math.PI / 2 : 0);
        const mx = gt.val === s.wpn && s.wlv >= MAX_WLV, wl = gt.val === s.wpn ? t(mx ? 'g_max' : 'g_lvl', { n: 1 }) : label;   // 和手上同一把：寫「武器 +1」（反饋 #104）；已覺醒寫「已覺醒」（#278）
        for (const [str, sz, dy] of wpnLines(wl, w, k)) this.gtext(str, cx, y + h * 0.74 + dy * sz, sz, '#fff', mx ? 'rgba(70,70,70,.9)' : 'rgba(120,60,0,.9)');
      } else if (gt.op === 'lvl' && s.wlv >= MAX_WLV) { const ml = t('g_max'); this.gtext(ml, cx, y + h * 0.5, fitSize(ml, w, Math.min(k * 0.8, w * 1.5 / Math.max(2, ml.length))), '#fff', 'rgba(70,70,70,.9)'); }
      else this.gtext(label, cx, y + h * 0.5, fitSize(label, w, size), '#fff', kind === 'bad' ? 'rgba(130,0,25,.9)' : kind === 'gold' ? 'rgba(120,60,0,.9)' : 'rgba(0,50,130,.9)');
    }
    this.A(1);
  }

  /** 機緣門（第 16 輪）：青玉卦門／聖誕禮物門，門上只有「？」 */
  fateGate(gt, e, fade) {
    const g = this.g, HT = 2.7, X = this.xmas ? 1 : 0;
    const tl = this.proj(gt.x0 + 0.08, HT, e.z), br = this.proj(gt.x1 - 0.08, 0, e.z);
    const x = tl[0], y = tl[1], w = br[0] - tl[0], h = br[1] - tl[1], k = tl[2];
    if (!this.fateC || this.fateC.x !== X) this.fateC = { x: X, p: fatePanel(X), s: fateSeal(X) };
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4 + gt.x0);
    this.A(fade);
    g.drawImage(this.fateC.p, x, y, w, h);
    g.lineWidth = Math.max(1.5, k * 0.08); g.strokeStyle = '#ffe08a'; g.strokeRect(x, y, w, h);
    // 金色門楣（兩層），聖誕祭頂上積雪
    g.fillStyle = '#d99a1c'; g.fillRect(x - k * 0.08, y - k * 0.22, w + k * 0.16, k * 0.24);
    g.fillStyle = '#ffe08a'; g.fillRect(x - k * 0.14, y - k * 0.3, w + k * 0.28, k * 0.1);
    if (X) {
      g.fillStyle = '#f7fbff'; g.beginPath(); g.roundRect(x - k * 0.16, y - k * 0.4, w + k * 0.32, k * 0.13, k * 0.06); g.fill();
      const bs = Math.min(w * 0.7, k * 1.1);
      g.drawImage(this.fateC.s, x + w / 2 - bs / 2, y + k * 0.02, bs, bs);   // 頂上蝴蝶結
    } else {
      const ss = Math.min(w * 0.92, h * 0.62);
      this.A(fade * (0.55 + 0.45 * pulse));
      g.drawImage(this.fateC.s, x + w / 2 - ss / 2, y + h * 0.45 - ss / 2, ss, ss);   // 八卦金環
      this.A(fade);
    }
    const str = fateText(gt), bad = gt.half && !isGoodOp(gt.op);
    const size = Math.min(k * 1.25, w * (str.length > 1 ? 0.5 : 0.75)) * (1 + 0.06 * pulse);
    this.text(str, x + w / 2, y + h * (X ? 0.47 : 0.45), size, bad ? '#ffd0d6' : '#fff3b0', bad ? 'rgba(130,0,25,.95)' : X ? 'rgba(120,10,25,.95)' : 'rgba(10,60,55,.95)');
  }

  boss(s) {
    const B = s.boss; if (s.phase === 'win') return;
    const bob = Math.sin(this.time * 2.4) * 0.15;
    const p = this.proj(B.x, 0, B.z); if (!p) return;
    const a = B.tele ? 1 + 0.06 * Math.sin(this.time * 30) : 1;
    if (B.open > 0 && s.phase === 'boss') {   // 首領破綻：腳下裂開的符陣
      if (!this.openC) this.openC = openRing();
      const C = this.openC, fr = this.dyn.get('oring', C.width, C.height, g => g.drawImage(C, 0, 0)), rw = p[2] * 6.4 * (1 + Math.sin(this.time * 7) * 0.04), ca = this.ca;
      this.A(ca * openAlpha(B.open, this.time)); this.blit(this.dyn.c, fr, p[0], p[1] + p[2] * 0.15, rw / 2.6, 1, 0); this.A(ca);
    }
    this.spr(B.sprite, p[0], p[1] - p[2] * (0.25 + bob), p[2] * 4.6 * a);
    if (this.xmas) this.xhat(B.sprite, p[0], p[1] - p[2] * (0.25 + bob), p[2] * 4.6 * a);
  }
  telegraph(s) {
    const g = this.g, B = s.boss; if (s.phase !== 'boss') return;
    const lane = i => { const x0 = -ROAD + i * 2; this.quad(x0, x0 + 2, s.z - 4, B.z - 1, 0.02); };
    // 最先落下的那段最紅；連環雷後面幾段淡一點，看得出順序
    if (B.tele) B.tele.parts.forEach((p, j) => {
      g.beginPath(); for (const i of p.lanes) lane(i);
      const f = 1 - p.t / p.t0, al = j ? 0.14 : 0.22 + 0.3 * f + 0.1 * Math.sin(this.time * 20);
      g.fillStyle = j ? '#ff9a2e' : '#ff1e32'; this.A(Math.max(0, Math.min(1, al))); g.fill();
      this.A(j ? 0.45 : 0.8); g.strokeStyle = '#ffdcdc'; g.lineWidth = 2 * this.dpr; g.stroke();
    });
    // 旋風要滑去的那條道：淡色道＋地面旋渦圈（滑到了就收掉）
    for (let i = s.head; i < s.ents.length; i++) {
      const e = s.ents[i]; if (e.k !== 'gale' || e.dead || Math.abs(e.x - e.tx) < 0.05) continue;
      const x0 = e.tx - 1, pulse = 0.5 + 0.5 * Math.sin(this.time * 12);
      g.beginPath(); if (this.quad(x0, x0 + 2, s.z - 1, e.z, 0.02)) { g.fillStyle = this.xmas ? '#bfe2ff' : '#ff8a3a'; this.A(0.12 + 0.1 * pulse); g.fill(); }
      if (!this.galeM) this.galeM = galeMark(this.xmas);
      const p = this.proj(e.tx, 0, e.z); if (!p) continue;
      const f = this.dyn.get(this.xmas ? 'gmarkx' : 'gmark', this.galeM.width, this.galeM.height, q => q.drawImage(this.galeM, 0, 0));
      this.A(0.6 + 0.4 * pulse); this.blit(this.dyn.c, f, p[0], p[1], p[2] * 0.85, 1, 0);
    }
    this.A(1);
    if (this.strike) {
      g.beginPath(); for (const i of this.strike.lanes) lane(i);
      g.fillStyle = '#fff0c8'; this.A(Math.max(0, Math.min(1, this.strike.life * 2.5))); g.fill();
      this.A(Math.min(1, this.strike.life * 4));
      for (const i of this.strike.lanes) { const p = this.proj(-2 + i * 2, 0, s.z); if (p) this.spr('fx_bolt', p[0], p[1], p[2] * 6); }
    }
    this.A(1);
  }

  squad(s, dt) {
    const hero = heroOf(s.hero), n = Math.max(0, Math.min(MAX_SHOWN, s.count - 1));
    this.trail.unshift(s.x); if (this.trail.length > 40) this.trail.length = 40;
    while (this.shown.length < n) this.shown.push({ sc: 0 });
    this.shown.length = n;
    const spread = Math.min(0.42, 1.75 / Math.sqrt(Math.max(1, n)));
    const dead = s.phase === 'lose', win = s.phase === 'win';
    // 整隊共用一個橢圓大影子（原本每隻分身各一個，最多 60 次 drawImage）
    if (n) {
      const R = spread * Math.sqrt(n) * 1.05, zc = s.z + 0.15 + spread * Math.sqrt(n) * 0.55, p = this.proj(this.trail[Math.min(this.trail.length - 1, 4)] || s.x, 0, zc);
      if (p) this.shadow(p[0], p[1] + p[2] * R * 0.35, p[2] * R * 0.9, p[2] * (R * 2 + 0.5));
    }
    for (let i = 0; i < n; i++) {
      const f = this.shown[i]; f.sc = Math.min(1, f.sc + dt * 6);
      const a = (i + 1) * 2.39996, rad = spread * Math.sqrt(i + 1);
      // 分身跑在前面，狐仙本尊壓陣（鏡頭在後面，這樣本尊才不會被擋住）
      const oz = 0.15 + (spread * Math.sqrt(n) + rad * Math.sin(a)) * 0.55, ox = rad * Math.cos(a) * 1.05;
      const x = this.trail[Math.min(this.trail.length - 1, Math.round((2.2 - oz) * 3))] + ox, z = s.z + oz;
      const hop = Math.abs(Math.sin(this.time * (win ? 9 : 13) + i * 1.7)) * (win ? 0.5 : 0.16);
      const p = this.proj(Math.max(-ROAD - 0.4, Math.min(ROAD + 0.4, x)), 0, z); if (!p) continue;
      const it = this.item(z, 7, this.variant(hero.fox, hero.foxHue || 0, i % 2));   // 全部分身同一張貼圖
      it.x = p[0]; it.y = p[1] - p[2] * hop; it.s = p[2] * 0.8 * f.sc; it.b = hero.fox; it.a = i % 2;
    }
    if (!dead) {
      const hop = Math.abs(Math.sin(this.time * (win ? 9 : 11))) * (win ? 0.6 : 0.12);
      const p = this.proj(s.x, 0, s.z - 0.5);
      if (p) {
        this.shadow(p[0], p[1] + p[2] * 0.12, p[2] * 0.4);
        const it = this.item(s.z - 0.5, 8, null); it.x = p[0]; it.y = p[1] - p[2] * hop; it.s = p[2] * 1.75; it.b = 'hero_' + hero.id;
      }
    }
  }
  charmArt() {
    if (!this.charmC) this.charmC = [charmTalisman(), charmGlow(), shieldDome(), shieldRing()];
    const C = this.charmC; return ['charm', 'chglow', 'shdome', 'shring'].map((id, i) => this.dyn.get(id, C[i].width, C[i].height, g => g.drawImage(C[i], 0, 0)));
  }
  /** 護盾腳下的符環（有護盾時常亮） */
  shieldRing(s) {
    if (!(s.shield > 0) || s.phase === 'lose') return;
    const p = this.proj(s.x, 0, s.z - 0.2); if (!p) return;
    const w = p[2] * (1.9 + squadR(s.count) * 1.9) * 1.08;
    this.A(0.85); this.blit(this.dyn.c, this.charmArt()[3], p[0], p[1], w / 3, 1, 0); this.A(1);
  }
  /** 金睛加持：隊伍腳下的符陣（沿用精怪符陣，最後 1.5 秒閃爍） */
  furyRing(s) {
    if (!(s.fury > 0) || s.phase === 'lose') return;
    const p = this.proj(s.x, 0, s.z + 0.5); if (!p) return;
    if (!this.eliteC) this.eliteC = [eliteRing(false), eliteRing(true), eliteAura(false), eliteAura(true)];
    const x = this.xmas ? 1 : 0, C = this.eliteC, fr = this.dyn.get('ering' + x, C[x].width, C[x].height, g => g.drawImage(C[x], 0, 0));
    const rw = p[2] * (3.4 + squadR(s.count) * 1.6) * (1 + Math.sin(this.time * 5) * 0.04);
    this.A(furyAlpha(s.fury, this.time)); this.blit(this.dyn.c, fr, p[0], p[1], rw / 2.6, 1, 0); this.A(1);
  }
  /** 門上的字先排隊，flushGate 時才畫（疊在福燈、子彈上面） */
  gtext(str, x, y, size, fill, stroke) { (this.gq ||= []).push([str, x, y, size, fill, stroke, this.ca]); }
  flushGate() { const q = this.gq || []; for (const a of q) { this.A(a[6]); this.text(a[0], a[1], a[2], a[3], a[4], a[5]); } q.length = 0; this.A(1); }
  countPill(s) {
    if (s.phase === 'lose') return;
    const near = pillFade(s) < 1;   // 反饋 #311：門快到時數牌移到隊伍腳下，不擋門上的門檻數字
    const g = this.g, p = near ? this.proj(s.x, 0, s.z - 1.5) : this.proj(s.x, 1.95, s.z - 0.5); if (!p) return;
    this.A(near ? 0.85 : 1);
    const size = this.ui * 24 * this.dpr * (1 + this.pop * 0.35), str = String(s.count);
    const w = size * (0.62 * str.length + 0.9), h = size * 1.35, x = p[0] - w / 2, y = Math.max(this.yh * 0.4, p[1] - h);
    g.fillStyle = 'rgba(30,60,140,.88)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2 * this.dpr; g.stroke();
    this.text(str, p[0], y + h / 2 + size * 0.04, size, '#fff', null); this.A(1);
  }
  bossBar(s) {
    if (s.phase !== 'boss') return;
    const g = this.g, B = s.boss, w = Math.min(this.W * 0.7, 420 * this.dpr), h = 14 * this.dpr * this.ui, x = (this.W - w) / 2, y = 78 * this.dpr * this.ui;
    g.fillStyle = 'rgba(30,10,10,.8)'; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, h / 2 + 3); g.fill();
    g.fillStyle = B.open > 0 ? '#ffd24a' : '#ff4258'; g.beginPath(); g.roundRect(x, y, Math.max(h, w * B.hp / B.hpMax), h, h / 2); g.fill();
    if (B.open > 0) { g.strokeStyle = '#fff6d0'; g.lineWidth = 2 * this.dpr; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, h / 2 + 3); g.stroke(); }   // 破綻中：血條變金、描亮邊
  }

  /** 子彈；實心的（箭、劍、地震、落英）在深度排序裡畫，其他在疊加發光那趟 */
  shot(b) {
    const p = this.proj(b.x, 0.9, b.z); if (!p) return;
    const h = p[2] * (b.w === 'thunder' ? 1.5 : SHOT_ROT[b.w] ? 0.34 : b.w === 'quake' ? 1.1 : b.w === 'petal' ? 0.5 : 0.75) * (b.aw ? 1.3 : 1);   // 覺醒：子彈大三成、底下一圈金光（金睛加持的子彈也有金光）
    if (b.aw || b.fu) { const gh = p[2] * (b.w === 'quake' ? 1.4 : 0.9), a = this.ca; this.A(a * 0.7); this.blit(this.dyn.c, this.dyn.get('aglow', 64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,236,150,.85)'); r.addColorStop(0.45, 'rgba(255,190,60,.35)'); r.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), p[0], p[1], gh, 1, 0); this.A(a); }
    if (b.w === 'quake') {
      for (let j = -1; j <= 1; j++) { const q = this.proj(b.x + j * 0.8, 0, b.z + Math.abs(j) * 0.24); if (q) this.spr('rock', q[0], q[1], q[2] * (j ? 0.7 : 1)); }
    } else this.spr(SHOT_SPR[b.w], p[0], p[1], h, 1, SHOT_ROT[b.w] ? -Math.PI / 2 + Math.atan2(b.vx, b.spd) : b.w === 'petal' ? this.time * 9 + b.x0 : 0);
  }
  /** 疊加發光的特效（爆光、衝擊環、連鎖閃電）；呼叫前混合模式已是 lighter */
  effect(f) {
    const p = this.proj(f.x, f.y, f.z); if (!p) return;
    const u = f.life / f.t0;
    if (f.k === 'chain') {
      const x0 = p[0], y0 = p[1], k = p[2];
      const q = this.proj(f.x2, f.y, f.z2); if (!q) return;
      const g = this.g; this.A(Math.max(0, Math.min(1, u)));
      g.strokeStyle = '#ffb36b'; g.lineWidth = Math.max(2, k * 0.12); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(q[0], q[1]); g.stroke();
    } else {
      this.A(Math.max(0, Math.min(1, u * 1.6)));
      this.spr(f.k === 'ring' ? 'fx_ring_s' : 'fx_burst', p[0], p[1], p[2] * f.size * (1.2 - u * 0.7), 1);
    }
  }
  floaters(dt) {
    this.floats = this.floats.filter(f => {
      f.life -= dt; f.y += dt * 1.6;
      const p = this.proj(f.x, f.y, f.z); if (!p) return false;
      this.A(Math.max(0, Math.min(1, f.life * 3)));
      const fs = this.ui * (f.big ? 30 : 26) * this.dpr;
      this.text(f.str, floatX(p[0], f.str, fs, this.W), p[1], fs, f.col);
      return f.life > 0;
    });
    this.A(1);
  }
}
const byFar = (a, b) => b.z - a.z;
export { laneOf };
// WebGL 版（render_gl.js）共用的設定
export { PAL, AMB, XSNOW, GATE_COL, SHOT_SPR, SHOT_ROT, SHOT_SFX, FONT, MAX_SHOWN, CAM_H, D0, FAR, hash };

/** 飄字中心點夾在畫面內：照字數估半寬（全形約一字寬、半形約 0.55），至少離邊 20% 畫面寬 */
export function floatX(x, str, size, W) {
  let w = 0; for (const ch of str) w += ch.charCodeAt(0) > 0x2e7f ? 1 : 0.6;   // 拉丁字 0.6（粗體實際寬約 0.58；0.55 時英文長飄字會切到畫面邊，第 30 輪）
  const m = Math.min(W / 2, Math.max(W * 0.2, w * size / 2 + size * 0.5));   // 描邊與字型差異多留半個字（反饋 #345）
  return Math.max(m, Math.min(W - m, x));
}
