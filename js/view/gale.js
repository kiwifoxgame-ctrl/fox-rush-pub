// 首領招式「狐火旋風」（第 13 輪）程序繪製：漏斗形旋風，四格轉動；聖誕祭期間是雪旋風（冰藍＋紅緞帶＋金星）。
// 另有地面「目標道」標記（扁的箭頭圈），旋風還沒滑過去時畫在要去的那條道上。
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const TAU = Math.PI * 2;
export const GALE_FRAMES = 4;

const PAL = {
  fire: { band: ['#5a0818', '#a8121e', '#e8401e', '#ff9a2e', '#ffd25a'], core: 'rgba(255,214,120,', wisp: ['#ff7a2e', '#ffd873'], dark: 'rgba(90,8,24,' },
  snow: { band: ['#4f74ad', '#86acd9', '#e4f1fd', '#ffffff', '#ffffff'], core: 'rgba(235,246,255,', wisp: ['#ffffff', '#cfe6ff'], dark: 'rgba(70,100,150,' },
};

/** 一格旋風；ph = 0..1 轉動相位。實心漏斗＋繞著轉的螺旋風帶（正面亮、背面暗），不是一圈圈的環 */
export function galeFrame(ph, xmas, W = 168) {
  const H = Math.round(W * 1.45), P = xmas ? PAL.snow : PAL.fire;
  return mk(W, H, (g, w, h) => {
    const Y = t => h * (0.93 - t * 0.82), RX = t => w * (0.1 + 0.33 * Math.pow(t, 1.2)), CX = t => w / 2 + Math.sin(t * 5 + ph * TAU) * w * 0.05 * t;
    // 底部塵煙
    const dg = g.createRadialGradient(w / 2, h * 0.93, 1, w / 2, h * 0.93, w * 0.32);
    dg.addColorStop(0, P.dark + '.4)'); dg.addColorStop(1, P.dark + '0)');
    g.fillStyle = dg; g.beginPath(); g.ellipse(w / 2, h * 0.93, w * 0.32, w * 0.09, 0, 0, TAU); g.fill();
    // 漏斗本體（頂端是橢圓口）
    const body = () => {
      g.beginPath();
      for (let i = 0; i <= 30; i++) { const t = i / 30; g.lineTo(CX(t) - RX(t), Y(t)); }
      g.ellipse(CX(1), Y(1), RX(1), RX(1) * 0.26, 0, Math.PI, 0, false);
      for (let i = 30; i >= 0; i--) { const t = i / 30; g.lineTo(CX(t) + RX(t), Y(t)); }
      g.closePath();
    };
    const bg = g.createLinearGradient(0, h * 0.95, 0, h * 0.08);
    if (xmas) { bg.addColorStop(0, 'rgba(96,128,182,.85)'); bg.addColorStop(0.45, 'rgba(176,206,238,.62)'); bg.addColorStop(1, 'rgba(240,248,255,.35)'); }
    else { bg.addColorStop(0, 'rgba(120,14,30,.92)'); bg.addColorStop(0.4, 'rgba(206,44,38,.78)'); bg.addColorStop(0.75, 'rgba(244,116,40,.6)'); bg.addColorStop(1, 'rgba(255,178,70,.42)'); }
    body(); g.fillStyle = bg; g.fill();
    // 中軸亮芯
    g.save(); body(); g.clip();
    const cg = g.createLinearGradient(w * 0.3, 0, w * 0.7, 0);
    cg.addColorStop(0, P.core + '0)'); cg.addColorStop(0.5, P.core + '.45)'); cg.addColorStop(1, P.core + '0)');
    g.fillStyle = cg; g.fillRect(0, 0, w, h); g.restore();
    // 螺旋風帶：每條只畫一段（有缺口），背面先畫、正面後畫
    const K = 9;
    for (const front of [0, 1]) {
      for (let k = 0; k < K; k++) {
        const t0 = ((k * 0.37) % 1) * 0.55, t1 = Math.min(1, t0 + 0.32 + 0.12 * ((k * 5) % 3));
        g.lineCap = 'round';
        let prev = null;
        for (let i = 0; i <= 24; i++) {
          const t = t0 + (t1 - t0) * i / 24, a = (ph + k / K) * TAU + t * TAU * 1.5;
          const x = CX(t) + Math.cos(a) * RX(t), y = Y(t) + Math.sin(a) * RX(t) * 0.26, fr = Math.sin(a) > 0;
          if (prev && fr === !!front) {
            const c = P.band[Math.min(P.band.length - 1, Math.floor(t * P.band.length * 0.999))], fade = Math.sin(Math.PI * i / 24);
            g.strokeStyle = c; g.globalAlpha = (front ? 0.95 : 0.4) * (0.35 + 0.65 * fade);
            g.lineWidth = w * (0.012 + 0.028 * t) * (0.4 + 0.6 * fade);
            g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(x, y); g.stroke();
          }
          prev = [x, y];
        }
      }
    }
    g.globalAlpha = 1;
    // 繞著轉的狐火（雪旋風是雪片）
    for (let k = 0; k < 6; k++) {
      const t = 0.15 + 0.13 * k, a = (ph + k / 6) * TAU * (k % 2 ? 1 : -1), x = CX(t) + Math.cos(a) * RX(t) * 1.08, y = Y(t) + Math.sin(a) * RX(t) * 0.28;
      const sz = w * (0.032 + 0.022 * t), back = Math.sin(a) < 0;
      g.globalAlpha = back ? 0.5 : 1;
      if (xmas) {
        g.strokeStyle = '#ffffff'; g.lineWidth = sz * 0.3; g.lineCap = 'round'; g.beginPath();
        for (let j = 0; j < 3; j++) { const b = j / 3 * Math.PI + a; g.moveTo(x - Math.cos(b) * sz, y - Math.sin(b) * sz); g.lineTo(x + Math.cos(b) * sz, y + Math.sin(b) * sz); }
        g.stroke();
      } else {
        const fg = g.createRadialGradient(x, y + sz * 0.3, 1, x, y, sz * 1.3);
        fg.addColorStop(0, P.wisp[1]); fg.addColorStop(0.5, P.wisp[0]); fg.addColorStop(1, 'rgba(200,30,40,0)');
        g.fillStyle = fg; g.beginPath(); g.moveTo(x, y - sz * 1.9);
        g.quadraticCurveTo(x + sz * 1.2, y, x, y + sz); g.quadraticCurveTo(x - sz * 1.2, y, x, y - sz * 1.9); g.fill();
      }
    }
    g.globalAlpha = 1;
    if (xmas) {
      // 紅緞帶（金邊）螺旋＋金星
      for (const [col, lw] of [['#ffd05a', 0.04], ['#d8222e', 0.026]]) {
        g.strokeStyle = col; g.lineWidth = w * lw; g.lineCap = 'round'; g.beginPath();
        let on = false;
        for (let i = 0; i <= 40; i++) {
          const t = 0.12 + 0.8 * i / 40, a = ph * TAU + t * TAU * 1.5 + 2, x = CX(t) + Math.cos(a) * RX(t) * 0.98, y = Y(t) + Math.sin(a) * RX(t) * 0.26;
          if (Math.sin(a) > 0) { if (on) g.lineTo(x, y); else { g.moveTo(x, y); on = true; } } else on = false;
        }
        g.stroke();
      }
      g.fillStyle = '#ffd34a';
      for (let k = 0; k < 4; k++) {
        const t = 0.25 + k * 0.18, a = -(ph + k / 4) * TAU, x = CX(t) + Math.cos(a) * RX(t) * 0.7, y = Y(t) + Math.sin(a) * RX(t) * 0.2, s = w * 0.03;
        g.beginPath(); for (let j = 0; j < 8; j++) { const b = j / 8 * TAU, rr = j % 2 ? s * 0.4 : s; g.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); } g.closePath(); g.fill();
      }
    }
  });
}

/** 地面目標道標記：扁圈＋三個朝前的箭頭（已經壓扁成地面透視） */
export function galeMark(xmas, W = 240) {
  const H = Math.round(W * 0.42);
  return mk(W, H, (g, w, h) => {
    const col = xmas ? '#bfe2ff' : '#ff8a3a', edge = xmas ? '#ffffff' : '#ffd873';
    const rg = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    rg.addColorStop(0, col + '00'); rg.addColorStop(0.65, col + '55'); rg.addColorStop(0.9, col + 'aa'); rg.addColorStop(1, col + '00');
    g.fillStyle = rg; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, TAU); g.fill();
    g.strokeStyle = edge; g.lineWidth = w * 0.018; g.setLineDash([w * 0.06, w * 0.04]);
    g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.4, h * 0.36, 0, 0, TAU); g.stroke(); g.setLineDash([]);
    // 旋渦紋
    g.strokeStyle = edge; g.lineWidth = w * 0.014; g.globalAlpha = 0.85; g.beginPath();
    for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 1.6, r = 0.05 + 0.27 * t; g.lineTo(w / 2 + Math.cos(a) * w * r, h / 2 + Math.sin(a) * h * r * 1.05); }
    g.stroke(); g.globalAlpha = 1;
  });
}
