// 局內畫面：偽 3D 跑道（地板逐列貼圖）、門、敵人、分身隊伍、彈幕與特效。只讀 state，不改規則。
import { ROAD, squadR, heroOf, isGoodOp, laneOf } from '../core/rules.js';
import { t } from '../core/i18n.js';
import { ATLAS } from './atlas.js';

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
    const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img ' + src)); im.src = src;
  }));
}
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function gateLabel(g) {
  if (g.op === 'add') return '+' + g.val;
  if (g.op === 'sub') return '−' + g.val;
  if (g.op === 'mul') return '×' + g.val;
  if (g.op === 'div') return '÷' + g.val;
  if (g.op === 'wpn') return t('w_' + g.val);
  return t('g_lvl', { n: g.val });
}

export class View {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.tints = {}; this.atlas = null; this.ground = null; this.plant = null; this.pattern = null;
    this.theme = ''; this.fx = []; this.floats = []; this.shake = 0; this.flash = 0; this.strike = null;
    this.trail = []; this.shown = []; this.time = 0; this.camX = 0; this.lastCount = 0; this.pop = 0;
    this.resize();
  }
  async load(theme) {
    this.atlas = await loadImage('img/atlas.webp');
    if (theme && theme !== this.theme) {
      const [g, p] = await Promise.all([loadImage(`img/ground_${theme}.jpg`), loadImage(`img/plant_${theme}.png`)]);
      const c = document.createElement('canvas'); c.width = c.height = 512;
      c.getContext('2d').drawImage(g, 0, 0, 512, 512);
      this.ground = c; this.plant = p; this.theme = theme;
      this.pattern = this.g.createPattern(c, 'repeat');
    }
  }
  resize() {
    const cw = this.cv.clientWidth || innerWidth, ch = this.cv.clientHeight || innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    while (cw * ch * dpr * dpr > 2.4e6 && dpr > 1) dpr -= 0.25;
    this.dpr = dpr; this.W = Math.round(cw * dpr); this.H = Math.round(ch * dpr);
    if (this.cv.width !== this.W || this.cv.height !== this.H) { this.cv.width = this.W; this.cv.height = this.H; }
    this.yh = this.H * 0.3;
    this.ppu0 = Math.min(0.096 * this.H, this.W * 0.9 / (2 * ROAD));   // 隊伍所在深度的 像素/單位
    this.F = this.ppu0 * D0;
    this.ui = Math.max(0.6, Math.min(cw / 400, ch / 720, 1.5));     // 文字縮放基準
    if (this.ground) this.pattern = this.g.createPattern(this.ground, 'repeat');
  }
  reset(s) {
    this.fx = []; this.floats = []; this.shake = 0; this.flash = 0; this.strike = null;
    this.trail = []; this.shown = []; this.camX = 0; this.lastCount = s.count; this.pop = 0; this.zc = s.z;
  }
  /** 世界座標 → 螢幕；回傳 [sx, sy, 像素/單位]，在鏡頭後面回傳 null */
  proj(x, y, z) {
    const dd = z - this.zc + D0;
    if (dd < 0.8) return null;
    const k = this.F / dd;
    return [this.W / 2 + (x - this.camX) * k, this.yh + (CAM_H - y) * k, k];
  }
  /** 把圖集裡的一格轉色相後存起來（緋櫻的櫻色分身），回傳可以直接畫的 canvas */
  hued(name, deg) {
    const key = name + '@' + deg;
    if (this.tints[key]) return this.tints[key];
    const f = ATLAS[name], c = document.createElement('canvas'); c.width = f[2]; c.height = f[3];
    const x = c.getContext('2d'); x.drawImage(this.atlas, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
    const im = x.getImageData(0, 0, f[2], f[3]), d = im.data, a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
    // YIQ 空間旋轉色相
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const y = 0.299 * r + 0.587 * g + 0.114 * b, ii = 0.596 * r - 0.274 * g - 0.322 * b, q = 0.211 * r - 0.523 * g + 0.312 * b;
      const i2 = ii * co - q * si, q2 = ii * si + q * co;
      d[i] = y + 0.956 * i2 + 0.621 * q2; d[i + 1] = y - 0.272 * i2 - 0.647 * q2; d[i + 2] = y - 1.106 * i2 + 1.703 * q2;
    }
    x.putImageData(im, 0, 0);
    return (this.tints[key] = c);
  }
  spr(name, sx, sy, h, o = {}) {
    const f0 = ATLAS[name]; if (!f0 || !this.atlas) return;
    const src = o.hue ? this.hued(name, o.hue) : this.atlas, f = o.hue ? [0, 0, f0[2], f0[3]] : f0;
    const g = this.g, w = h * f[2] / f[3];
    if (o.alpha != null) g.globalAlpha = o.alpha;
    if (o.rot || o.flip) {
      g.save(); g.translate(sx, sy - (o.center ? 0 : h / 2)); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1);
      g.drawImage(src, f[0], f[1], f[2], f[3], -w / 2, -h / 2, w, h); g.restore();
    } else g.drawImage(src, f[0], f[1], f[2], f[3], sx - w / 2, o.center ? sy - h / 2 : sy - h, w, h);
    if (o.alpha != null) g.globalAlpha = 1;
  }
  text(str, x, y, size, fill, stroke = 'rgba(40,20,10,.85)', align = 'center') {
    const g = this.g;
    g.font = `900 ${Math.max(6, size) | 0}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
    if (stroke) { g.lineJoin = 'round'; g.lineWidth = Math.max(2, size * 0.2); g.strokeStyle = stroke; g.strokeText(str, x, y); }
    g.fillStyle = fill; g.fillText(str, x, y);
  }

  // ---------- 事件 → 特效 ----------
  onEvents(s, evs, sfx) {
    for (const e of evs) {
      if (e.e === 'loss') {
        this.floats.push({ str: '−' + e.n, col: '#ff5466', x: s.x, y: 2.6, z: s.z, life: 0.9 });
        this.shake = Math.min(1, this.shake + 0.5); this.flash = 0.35;
        for (let i = 0; i < Math.min(10, e.n); i++) this.puff(s.x + (Math.random() - 0.5) * 2, 0.5, s.z + (Math.random() - 0.5), 'spark');
        sfx(e.why === 'rock' ? 'sfx_hit' : 'sfx_leak');
      } else if (e.e === 'gate') {
        if (e.repel) { this.floats.push({ str: t('repel'), col: '#ffd24a', x: e.x, y: 3.4, z: e.z, life: 1.2, big: 1 }); sfx('sfx_error'); }
        else if (e.good) {
          sfx(e.op === 'wpn' || e.op === 'lvl' ? 'sfx_upgrade' : 'sfx_bloom');
          for (let i = 0; i < 10; i++) this.puff(e.x + (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, e.z, 'petal');
        }
      } else if (e.e === 'kill') { this.fx.push({ k: 'burst', x: e.x, y: 0.8, z: e.z, life: 0.3, t0: 0.3, size: 2 }); sfx('sfx_kill'); }
      else if (e.e === 'boom') this.fx.push({ k: 'ring', x: e.x, y: 0.2, z: e.z, life: 0.35, t0: 0.35, size: 3.4 });
      else if (e.e === 'hit') { if (Math.random() < 0.5) this.puff(e.x, 0.9, e.z, 'spark', 0.25); if (e.boss) sfx('sfx_hit'); }
      else if (e.e === 'urn') { this.fx.push({ k: 'burst', x: e.x, y: 0.7, z: e.z, life: 0.3, t0: 0.3, size: 2.4 }); sfx('sfx_bloom'); }
      else if (e.e === 'shield') {
        this.floats.push({ str: t('shield'), col: '#9fe8ff', x: s.x, y: 3.2, z: s.z, life: 1.1, big: 1 });
        this.fx.push({ k: 'ring', x: s.x, y: 0.9, z: s.z, life: 0.45, t0: 0.45, size: 5 }); sfx('sfx_freeze');
      } else if (e.e === 'chain') this.fx.push({ k: 'chain', x: e.x, y: 0.8, z: e.z, x2: e.x2, z2: e.z2, life: 0.16, t0: 0.16 });
      else if (e.e === 'jade') sfx('sfx_coin');
      else if (e.e === 'shot') sfx(SHOT_SFX[e.w] || 'sfx_shot');
      else if (e.e === 'boss') sfx('sfx_boss');
      else if (e.e === 'strike') { this.strike = { lanes: e.lanes, life: 0.35 }; this.shake = 0.7; sfx('sfx_thunder'); }
      else if (e.e === 'bossdie') { for (let i = 0; i < 5; i++) this.fx.push({ k: 'burst', x: e.x + (Math.random() - 0.5) * 3, y: 1 + Math.random() * 3, z: e.z, life: 0.5 + i * 0.1, t0: 0.5 + i * 0.1, size: 4 }); sfx('sfx_clear'); }
    }
    if (s.count > this.lastCount) { this.floats.push({ str: '+' + (s.count - this.lastCount), col: '#7dff8a', x: s.x, y: 2.6, z: s.z, life: 0.9 }); this.pop = 1; }
    this.lastCount = s.count;
  }
  puff(x, y, z, spr, life = 0.6) {
    this.fx.push({ k: 'p', spr, x, y, z, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 2, life, t0: life, size: 0.35 + Math.random() * 0.3 });
  }

  // ---------- 一格 ----------
  draw(s, dt) {
    const g = this.g, W = this.W, H = this.H, P = PAL[s.theme] || PAL.meadow;
    this.time += dt; this.zc = s.z;
    this.camX += (s.x * 0.55 - this.camX) * Math.min(1, dt * 8);
    this.shake = Math.max(0, this.shake - dt * 2.5); this.flash = Math.max(0, this.flash - dt); this.pop = Math.max(0, this.pop - dt * 4);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.shake > 0) g.translate((Math.random() - 0.5) * this.shake * 14 * this.dpr, (Math.random() - 0.5) * this.shake * 10 * this.dpr);
    this.sky(P); this.floor(s, P); this.road(s, P);

    // 依深度排序後由遠到近畫
    const items = [];
    const push = (z, fn) => items.push([z, fn]);
    this.scenery(s, push);
    for (let i = s.head; i < s.ents.length; i++) {
      const e = s.ents[i];
      if (e.z > s.z + FAR) break;
      if (e.k === 'gate') push(e.z, () => this.gate(e, s));
      else if (e.k === 'foe') { if (!e.dead) push(e.z, () => this.foe(e)); }
      else if (e.k === 'rock') push(e.z, () => this.unit('rock', e.x, e.z, 1.7));
      else if (e.k === 'urn') { if (!e.dead) push(e.z, () => this.urn(e)); }
      else if (e.k === 'jade') { if (!e.got) push(e.z, () => { const p = this.proj(e.x, 0.5 + Math.sin(this.time * 5 + e.z) * 0.15, e.z); if (p) this.spr('jade', p[0], p[1], p[2] * 0.7, { center: 1 }); }); }
    }
    if (s.boss.hp > 0 || s.phase !== 'win') push(s.boss.z, () => this.boss(s));
    this.squad(s, push, dt);
    for (const b of s.shots) push(b.z, () => this.shot(b));
    for (const f of this.fx) push(f.z, () => this.effect(f));
    this.telegraph(s);
    items.sort((a, b) => b[0] - a[0]);
    for (const it of items) it[1]();

    this.fx = this.fx.filter(f => { f.life -= dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vy -= 9 * dt; } return f.life > 0; });
    this.ambient(s);
    this.floaters(dt); this.countPill(s); this.bossBar(s);
    if (this.strike) { this.strike.life -= dt; if (this.strike.life <= 0) this.strike = null; }
    if (this.flash > 0) {
      const gr = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
      gr.addColorStop(0, 'rgba(255,40,60,0)'); gr.addColorStop(1, `rgba(255,40,60,${this.flash * 1.4})`);
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
  }

  sky(P) {
    const g = this.g, W = this.W, H = this.H, yh = this.yh;
    const gr = g.createLinearGradient(0, 0, 0, yh);
    gr.addColorStop(0, P.sky[0]); gr.addColorStop(1, P.sky[1]);
    g.fillStyle = gr; g.fillRect(-20, -20, W + 40, yh + 22);
    const ox = W * 0.68 - this.camX * 6, oy = yh * 0.42, r = H * 0.055;
    const gl = g.createRadialGradient(ox, oy, r * 0.3, ox, oy, r * 3.2);
    gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(ox - r * 4, oy - r * 4, r * 8, r * 8);
    g.fillStyle = P.orb; g.beginPath(); g.arc(ox, oy, r, 0, 7); g.fill();
    if (P.stars) {
      g.fillStyle = '#fff';
      for (let i = 0; i < 46; i++) {
        const sx = ((hash(i * 3.7) * W - this.camX * 3) % W + W) % W, sy = hash(i * 8.3) * yh * 0.9, tw = 0.45 + 0.55 * Math.sin(this.time * (1 + hash(i) * 3) + i);
        g.globalAlpha = 0.25 + 0.6 * tw; const r2 = (0.8 + hash(i * 1.9) * 1.4) * this.dpr;
        g.fillRect(sx - r2 / 2, sy - r2 / 2, r2, r2);
      }
      g.globalAlpha = 1;
    }
    // 雲
    g.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      const span = W + 400 * this.dpr, cx = ((hash(i * 5.3) * span + this.time * (4 + i) * this.dpr - this.camX * 14) % span + span) % span - 200 * this.dpr;
      const cy = yh * (0.14 + hash(i * 9.1) * 0.5), cw = H * (0.07 + hash(i * 2.7) * 0.06);
      g.globalAlpha = P.stars ? 0.16 : 0.5;
      g.beginPath();
      for (const [dx, dy, rr] of [[0, 0, 1], [-0.9, 0.18, 0.7], [0.95, 0.15, 0.75], [0.35, -0.35, 0.7], [-0.4, -0.25, 0.6]]) { const ex = cx + dx * cw, ey = cy + dy * cw * 0.6; g.moveTo(ex + cw * rr, ey); g.ellipse(ex, ey, cw * rr, cw * rr * 0.5, 0, 0, 7); }
      g.fill();
    }
    g.globalAlpha = 1;
    // 遠山兩層
    for (let L = 0; L < 2; L++) {
      const par = (L + 1) * 9, amp = yh * (0.2 - L * 0.07), step = W / 14;
      g.globalAlpha = 0.45 + L * 0.3; g.fillStyle = P.hill; g.beginPath(); g.moveTo(-40, yh + 2);
      for (let i = -2; i <= 17; i++) {
        const wx = i * step - (this.camX * par) % step, n = Math.floor(i + (this.camX * par) / step);
        g.lineTo(wx, yh - amp * (0.35 + 0.65 * hash(n * 3.1 + L * 50)));
      }
      g.lineTo(W + 40, yh + 2); g.fill();
    }
    g.globalAlpha = 1;
  }

  /** 場景的天氣粒子（畫面座標、純用時間算位置，不存狀態） */
  ambient(s) {
    const A = AMB[s.theme]; if (!A) return;
    const g = this.g, W = this.W, H = this.H, [spr, n, size, vy, vx, add] = A;
    if (add) g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const sp = 0.6 + hash(i * 4.1) * 0.8, ph = hash(i * 7.7);
      let u = (ph + this.time * vy * sp) % 1; if (u < 0) u += 1;
      let v = (hash(i * 2.3) + this.time * vx * sp + Math.sin(this.time * 0.8 + i) * 0.02 - this.camX * 0.02) % 1; if (v < 0) v += 1;
      const depth = 0.6 + hash(i * 5.9) * 0.9, h = H * size * depth * (spr === 'fx_streak' ? 1 : 1);
      const al = Math.min(1, Math.min(u, 1 - u) * 6) * (add ? 0.75 : 0.85) * (0.6 + 0.4 * Math.sin(this.time * 2 + i * 1.3) * (add ? 1 : 0) + (add ? 0 : 0.4));
      this.spr(spr, v * (W + 60) - 30, u * (H + 40) - 20, h, { center: 1, alpha: Math.max(0, Math.min(1, al)), rot: spr === 'petal' || spr === 'leaf' ? this.time * (1 + sp) + i : 0 });
    }
    g.globalCompositeOperation = 'source-over';
  }

  floor(s, P) {
    const g = this.g, W = this.W, H = this.H, yh = this.yh, us = 512 / 10;
    const y0 = Math.ceil(yh + CAM_H * this.F / FAR);
    g.fillStyle = P.haze; g.fillRect(-20, yh, W + 40, y0 - yh + 2);
    if (this.pattern) {
      const m = new DOMMatrix();
      g.fillStyle = this.pattern;
      for (let y = y0; y < H + 12; y += 2) {
        const k = (y - yh) / CAM_H, z = s.z + this.F / k - D0, sc = k / us;
        m.a = sc; m.d = -sc; m.e = W / 2 - this.camX * k; m.f = y + z * us * sc;
        this.pattern.setTransform(m);
        g.fillRect(-20, y, W + 40, 2);
      }
    } else { g.fillStyle = P.hill; g.fillRect(-20, y0, W + 40, H); }
    const fog = g.createLinearGradient(0, yh, 0, yh + H * 0.22);
    fog.addColorStop(0, P.haze); fog.addColorStop(1, P.haze + '00');
    g.fillStyle = fog; g.fillRect(-20, yh, W + 40, H * 0.22);
  }

  quad(x0, x1, z0, z1, y = 0) {
    const a = this.proj(x0, y, z0), b = this.proj(x1, y, z0), c = this.proj(x1, y, z1), d = this.proj(x0, y, z1);
    if (!a || !c) return false;
    const g = this.g; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath();
    return true;
  }
  road(s, P) {
    const g = this.g, zn = s.z - D0 + 1, zf = s.z + FAR;
    g.globalAlpha = 0.62; g.fillStyle = P.road;
    if (this.quad(-ROAD, ROAD, zn, zf)) g.fill();
    g.globalAlpha = 0.9; g.fillStyle = '#fff8e0';
    for (const sx of [-1, 1]) if (this.quad(sx * ROAD - 0.09, sx * ROAD + 0.09, zn, zf)) g.fill();
    g.globalAlpha = 0.35;
    for (let z = Math.floor(zn / 4) * 4; z < s.z + 70; z += 4) {
      if (z < zn) continue;
      for (const x of [-1, 1]) if (this.quad(x - 0.05, x + 0.05, z, z + 1.6)) g.fill();
    }
    // 終點線
    g.globalAlpha = 0.8;
    const fz = s.length - 13.5;
    if (fz > zn && fz < zf) for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff5a4a'; if (this.quad(-ROAD + i * 0.5, -ROAD + i * 0.5 + 0.5, fz, fz + 0.7)) g.fill(); }
    g.globalAlpha = 1;
  }

  scenery(s, push) {
    if (!this.plant) return;
    const fw = this.plant.width / 4, fh = this.plant.height;
    for (let i = Math.floor((s.z - 6) / 3); i * 3 < s.z + 80; i++) {
      for (const side of [-1, 1]) {
        const h1 = hash(i * 2 + side), x = side * (ROAD + 0.9 + h1 * 7), z = i * 3 + hash(i + side * 9) * 2;
        push(z, () => {
          const p = this.proj(x, 0, z); if (!p) return;
          const hh = p[2] * (1.2 + h1 * 0.9), ww = hh * fw / fh;
          this.g.globalAlpha = Math.min(1, (s.z + 82 - z) / 20);
          this.g.drawImage(this.plant, Math.floor(hash(i * 7 + side) * 4) * fw, 0, fw, fh, p[0] - ww / 2, p[1] - hh, ww, hh);
          this.g.globalAlpha = 1;
        });
      }
    }
  }

  unit(name, x, z, h, o) {
    const p = this.proj(x, 0, z); if (!p) return null;
    this.spr('shadow', p[0], p[1] + p[2] * 0.12, p[2] * h * 0.28, { alpha: 0.5 });
    this.spr(name, p[0], p[1], p[2] * h, o);
    return p;
  }
  bar(p, yUp, frac, col) {
    const g = this.g, w = p[2] * 1.1, h = Math.max(3, p[2] * 0.13), x = p[0] - w / 2, y = p[1] - p[2] * yUp;
    g.fillStyle = 'rgba(30,15,10,.75)'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = col; g.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  }
  foe(e) {
    const bob = Math.abs(Math.sin(this.time * 6 + e.x * 3)) * 0.08;
    const p = this.unit(e.sprite, e.x, e.z, 1.3 + bob); if (!p || p[2] < 6) return;
    this.bar(p, 1.6, e.hp / e.hpMax, '#ff5466');
    this.text('−' + Math.ceil(e.pow * e.hp / e.hpMax), p[0], p[1] - p[2] * 1.95, p[2] * 0.5, '#ffe3e6', 'rgba(140,10,30,.9)');
  }
  urn(e) {
    const p = this.unit('urn', e.x, e.z, 1.3); if (!p || p[2] < 6) return;
    this.bar(p, 1.5, e.hp / e.hpMax, '#ffd24a');
    this.text('+' + e.gift, p[0], p[1] - p[2] * 1.85, p[2] * 0.5, '#e9ffe4', 'rgba(20,110,40,.9)');
  }

  gate(e, s) {
    const g = this.g, HT = 2.7;
    const a0 = this.proj(-ROAD, 0, e.z); if (!a0 || a0[2] < 3) return;
    const k = a0[2], fade = Math.min(1, (s.z + FAR * 0.75 - e.z) / 15);
    if (fade <= 0) return;
    for (const gt of e.gates) {
      if (gt.taken) continue;
      const kind = gt.need ? 'thr' : gt.op === 'wpn' || gt.op === 'lvl' ? 'gold' : isGoodOp(gt.op) ? 'good' : 'bad';
      const [c1, c2] = GATE_COL[kind];
      const tl = this.proj(gt.x0 + 0.08, HT, e.z), br = this.proj(gt.x1 - 0.08, 0, e.z);
      const x = tl[0], y = tl[1], w = br[0] - tl[0], h = br[1] - tl[1];
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, c1 + 'e6'); gr.addColorStop(1, c1 + '55');
      g.globalAlpha = (e.used ? 0.35 : 1) * fade;
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.lineWidth = Math.max(1.5, k * 0.07); g.strokeStyle = c2; g.strokeRect(x, y, w, h);
      // 鳥居橫樑
      g.fillStyle = c1; g.fillRect(x - k * 0.08, y - k * 0.22, w + k * 0.16, k * 0.24);
      g.fillStyle = c2; g.fillRect(x - k * 0.14, y - k * 0.3, w + k * 0.28, k * 0.1);
      const cx = x + w / 2, label = gateLabel(gt);
      let size = Math.min(k * 1.05, w * 1.7 / Math.max(2, label.length));
      if (gt.need) {
        this.text('≥' + gt.need, cx, y + h * 0.26, Math.min(k * 0.72, w * 1.5 / (String(gt.need).length + 1)), '#fff', 'rgba(60,10,110,.9)');
        this.text(label, cx, y + h * 0.66, size * 0.8, '#fff3b0', 'rgba(60,10,110,.9)');
      } else if (gt.op === 'wpn') {
        { const rot = SHOT_ROT[gt.val], f = ATLAS[SHOT_SPR[gt.val]]; this.spr(SHOT_SPR[gt.val], cx, y + h * 0.34, rot ? k * 0.9 * f[3] / f[2] * 1.6 : k * 0.9, { center: 1, rot: rot ? -Math.PI / 2 : 0 }); }
        this.text(label, cx, y + h * 0.74, Math.min(k * 0.55, w * 1.6 / Math.max(2, label.length)), '#fff', 'rgba(120,60,0,.9)');
      } else this.text(label, cx, y + h * 0.5, size, '#fff', kind === 'bad' ? 'rgba(130,0,25,.9)' : kind === 'gold' ? 'rgba(120,60,0,.9)' : 'rgba(0,50,130,.9)');
      g.globalAlpha = 1;
    }
  }

  boss(s) {
    const B = s.boss; if (s.phase === 'win') return;
    const bob = Math.sin(this.time * 2.4) * 0.15;
    const p = this.proj(B.x, 0, B.z); if (!p) return;
    this.spr('shadow', p[0], p[1] + p[2] * 0.2, p[2] * 1.4, { alpha: 0.5 });
    const a = B.tele ? 1 + 0.06 * Math.sin(this.time * 30) : 1;
    this.spr(B.sprite, p[0], p[1] - p[2] * (0.25 + bob), p[2] * 4.6 * a);
  }
  telegraph(s) {
    const g = this.g, B = s.boss, lanes = B.tele ? B.tele.lanes : this.strike ? this.strike.lanes : null;
    if (!lanes || s.phase !== 'boss') return;
    const f = B.tele ? 1 - B.tele.t / B.tele.t0 : 1;
    for (const i of lanes) {
      const x0 = -ROAD + i * 2;
      if (!this.quad(x0, x0 + 2, s.z - 4, B.z - 1, 0.02)) continue;
      if (this.strike && !B.tele) { g.fillStyle = `rgba(255,240,200,${this.strike.life * 2.5})`; g.fill(); }
      else { g.fillStyle = `rgba(255,30,50,${0.18 + 0.3 * f + 0.1 * Math.sin(this.time * 20)})`; g.fill(); g.strokeStyle = 'rgba(255,220,220,.8)'; g.lineWidth = 2 * this.dpr; g.stroke(); }
    }
    if (this.strike && !B.tele) for (const i of this.strike.lanes) { const p = this.proj(-2 + i * 2, 0, s.z); if (p) this.spr('fx_bolt', p[0], p[1], p[2] * 6, { alpha: Math.min(1, this.strike.life * 4) }); }
  }

  squad(s, push, dt) {
    const hero = heroOf(s.hero), n = Math.max(0, Math.min(MAX_SHOWN, s.count - 1));
    this.trail.unshift(s.x); if (this.trail.length > 40) this.trail.length = 40;
    while (this.shown.length < n) this.shown.push({ sc: 0 });
    this.shown.length = n;
    const spread = Math.min(0.42, 1.75 / Math.sqrt(Math.max(1, n)));
    const dead = s.phase === 'lose', win = s.phase === 'win';
    for (let i = 0; i < n; i++) {
      const f = this.shown[i]; f.sc = Math.min(1, f.sc + dt * 6);
      const a = (i + 1) * 2.39996, rad = spread * Math.sqrt(i + 1);
      // 分身跑在前面，狐仙本尊壓陣（鏡頭在後面，這樣本尊才不會被擋住）
      const oz = 0.15 + (spread * Math.sqrt(n) + rad * Math.sin(a)) * 0.55, ox = rad * Math.cos(a) * 1.05;
      const x = this.trail[Math.min(this.trail.length - 1, Math.round((2.2 - oz) * 3))] + ox, z = s.z + oz;
      const hop = Math.abs(Math.sin(this.time * (win ? 9 : 13) + i * 1.7)) * (win ? 0.5 : 0.16);
      push(z, () => {
        const p = this.proj(Math.max(-ROAD - 0.4, Math.min(ROAD + 0.4, x)), 0, z); if (!p) return;
        this.spr('shadow', p[0], p[1] + p[2] * 0.07, p[2] * 0.2, { alpha: 0.4 });
        this.spr(hero.fox, p[0], p[1] - p[2] * hop, p[2] * 0.8 * f.sc, { flip: i % 2, hue: hero.foxHue });
      });
    }
    if (!dead) push(s.z - 0.5, () => {
      const hop = Math.abs(Math.sin(this.time * (win ? 9 : 11))) * (win ? 0.6 : 0.12);
      const p = this.proj(s.x, 0, s.z - 0.5); if (!p) return;
      this.spr('shadow', p[0], p[1] + p[2] * 0.12, p[2] * 0.4, { alpha: 0.5 });
      this.spr('hero_' + hero.id, p[0], p[1] - p[2] * hop, p[2] * 1.75);
    });
  }
  countPill(s) {
    if (s.phase === 'lose') return;
    const g = this.g, p = this.proj(s.x, 1.95, s.z - 0.5); if (!p) return;
    const size = this.ui * 24 * this.dpr * (1 + this.pop * 0.35), str = String(s.count);
    g.font = `900 ${size | 0}px ${FONT}`;
    const w = g.measureText(str).width + size * 0.9, h = size * 1.35, x = p[0] - w / 2, y = Math.max(this.yh * 0.4, p[1] - h);
    g.fillStyle = 'rgba(30,60,140,.88)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2 * this.dpr; g.stroke();
    this.text(str, p[0], y + h / 2 + size * 0.04, size, '#fff', null);
  }
  bossBar(s) {
    if (s.phase !== 'boss') return;
    const g = this.g, B = s.boss, w = Math.min(this.W * 0.7, 420 * this.dpr), h = 14 * this.dpr * this.ui, x = (this.W - w) / 2, y = 78 * this.dpr * this.ui;
    g.fillStyle = 'rgba(30,10,10,.8)'; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, h / 2 + 3); g.fill();
    g.fillStyle = '#ff4258'; g.beginPath(); g.roundRect(x, y, Math.max(h, w * B.hp / B.hpMax), h, h / 2); g.fill();
  }

  shot(b) {
    const p = this.proj(b.x, 0.9, b.z); if (!p) return;
    const g = this.g, solid = SHOT_ROT[b.w] || b.w === 'quake' || b.w === 'petal';
    g.globalCompositeOperation = solid ? 'source-over' : 'lighter';
    const h = p[2] * (b.w === 'thunder' ? 1.5 : SHOT_ROT[b.w] ? 0.34 : b.w === 'quake' ? 1.1 : b.w === 'petal' ? 0.5 : 0.75);
    if (b.w === 'quake') { for (const dx of [-0.8, 0, 0.8]) { const q = this.proj(b.x + dx, 0, b.z + Math.abs(dx) * 0.3); if (q) this.spr('rock', q[0], q[1], q[2] * (dx ? 0.7 : 1)); } }
    else this.spr(SHOT_SPR[b.w], p[0], p[1], h, { center: 1, rot: SHOT_ROT[b.w] ? -Math.PI / 2 + Math.atan2(b.vx, b.spd) : b.w === 'petal' ? this.time * 9 + b.x0 : 0 });
    g.globalCompositeOperation = 'source-over';
  }
  effect(f) {
    const p = this.proj(f.x, f.y, f.z); if (!p) return;
    const u = f.life / f.t0;
    if (f.k === 'chain') {
      const q = this.proj(f.x2, f.y, f.z2); if (!q) return;
      const g = this.g; g.globalCompositeOperation = 'lighter'; g.globalAlpha = u;
      g.strokeStyle = '#ffb36b'; g.lineWidth = Math.max(2, p[2] * 0.12); g.lineCap = 'round';
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    } else if (f.k === 'p') this.spr(f.spr, p[0], p[1], p[2] * f.size, { center: 1, alpha: Math.min(1, u * 2) });
    else {
      this.g.globalCompositeOperation = 'lighter';
      this.spr(f.k === 'ring' ? 'fx_ring_s' : 'fx_burst', p[0], p[1], p[2] * f.size * (1.2 - u * 0.7), { center: 1, alpha: Math.min(1, u * 1.6) });
      this.g.globalCompositeOperation = 'source-over';
    }
  }
  floaters(dt) {
    this.floats = this.floats.filter(f => {
      f.life -= dt; f.y += dt * 1.6;
      const p = this.proj(f.x, f.y, f.z); if (!p) return false;
      this.g.globalAlpha = Math.min(1, f.life * 3);
      this.text(f.str, Math.max(this.W * 0.2, Math.min(this.W * 0.8, p[0])), p[1], this.ui * (f.big ? 30 : 26) * this.dpr, f.col);
      this.g.globalAlpha = 1;
      return f.life > 0;
    });
  }
}
export { laneOf };
