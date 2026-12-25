// 護身靈符（第 27 輪）的程序繪製素材：路上浮著的符籙、背後的青光、撿到後罩住隊伍的護盾光罩與腳下符環。
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

/** 符籙：米黃符紙、朱紅邊框與「守」字、金色符頭、紅繩結與流蘇。w:h = 1:2 */
export function charmTalisman(W = 112) {
  return mk(W, W * 2, (g, w, h) => {
    const px = w * 0.2, pw = w * 0.6, py = h * 0.17, ph = h * 0.62;
    // 紅繩＋繩結
    g.strokeStyle = '#b3261e'; g.lineWidth = w * 0.035; g.lineCap = 'round';
    g.beginPath(); g.moveTo(w / 2, h * 0.02); g.lineTo(w / 2, py); g.stroke();
    g.fillStyle = '#d23a2c'; g.beginPath(); g.ellipse(w / 2, h * 0.085, w * 0.085, w * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffd98a'; g.lineWidth = w * 0.014; g.beginPath(); g.ellipse(w / 2, h * 0.085, w * 0.045, w * 0.028, 0, 0, Math.PI * 2); g.stroke();
    // 符紙（下緣剪成燕尾）
    const body = () => { g.beginPath(); g.moveTo(px, py + w * 0.05); g.quadraticCurveTo(px, py, px + w * 0.05, py); g.lineTo(px + pw - w * 0.05, py); g.quadraticCurveTo(px + pw, py, px + pw, py + w * 0.05);
      g.lineTo(px + pw, py + ph); g.lineTo(w / 2, py + ph - w * 0.13); g.lineTo(px, py + ph); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(40,20,0,.45)'; g.shadowBlur = w * 0.06; g.shadowOffsetY = w * 0.02;
    const pg = g.createLinearGradient(px, 0, px + pw, 0); pg.addColorStop(0, '#f3dfa6'); pg.addColorStop(0.45, '#fff8e0'); pg.addColorStop(1, '#ecd08c');
    g.fillStyle = pg; body(); g.fill(); g.restore();
    g.strokeStyle = '#8a5a1c'; g.lineWidth = w * 0.02; body(); g.stroke();
    // 金色符頭
    const gg = g.createLinearGradient(0, py, 0, py + h * 0.06); gg.addColorStop(0, '#ffe9a0'); gg.addColorStop(1, '#d99a2b');
    g.fillStyle = gg; rr(g, px - w * 0.03, py - h * 0.008, pw + w * 0.06, h * 0.055, w * 0.03); g.fill();
    g.strokeStyle = '#8a5a1c'; g.lineWidth = w * 0.016; g.stroke();
    // 朱紅內框
    g.strokeStyle = '#c8372d'; g.lineWidth = w * 0.022;
    g.beginPath(); g.moveTo(px + w * 0.06, py + h * 0.075); g.lineTo(px + pw - w * 0.06, py + h * 0.075); g.lineTo(px + pw - w * 0.06, py + ph - w * 0.13);
    g.lineTo(w / 2, py + ph - w * 0.22); g.lineTo(px + w * 0.06, py + ph - w * 0.13); g.closePath(); g.stroke();
    // 朱印「守」＋下方符紋（三道雲勾）
    g.fillStyle = '#c8372d'; g.font = `900 ${w * 0.36}px "Noto Serif TC","Noto Serif CJK TC","PMingLiU","Songti TC",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('守', w / 2, py + h * 0.2);
    g.strokeStyle = '#c8372d'; g.lineWidth = w * 0.03; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const y = py + h * (0.33 + i * 0.065), d = i % 2 ? -1 : 1; g.beginPath(); g.moveTo(w / 2 - d * w * 0.15, y); g.quadraticCurveTo(w / 2, y + h * 0.03, w / 2 + d * w * 0.15, y - h * 0.012); g.stroke(); }
    g.beginPath(); g.arc(w / 2, py + h * 0.52, w * 0.045, 0, Math.PI * 2); g.fill();
    // 流蘇
    g.strokeStyle = '#d23a2c'; g.lineWidth = w * 0.02;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(w / 2, py + ph - w * 0.12); g.lineTo(w / 2 + i * w * 0.035, h * 0.97 - Math.abs(i) * h * 0.012); g.stroke(); }
    g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(w / 2, py + ph - w * 0.1, w * 0.045, 0, Math.PI * 2); g.fill();
  });
}

/** 符籙背後的青白柔光（add 疊加） */
export function charmGlow(W = 128) {
  return mk(W, W, (g, w) => {
    const rg = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    rg.addColorStop(0, 'rgba(200,250,255,.85)'); rg.addColorStop(0.35, 'rgba(120,220,255,.4)'); rg.addColorStop(1, 'rgba(90,190,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, w, w);
  });
}

/** 護盾光罩：罩住隊伍的半球（邊緣亮、中間透），上緣一道高光與幾筆符紋。w:h = 5:4 */
export function shieldDome(W = 260) {
  return mk(W, W * 0.8, (g, w, h) => {
    const cx = w / 2, cy = h * 0.98, rx = w * 0.48, ry = h * 0.94;
    const dome = () => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); g.closePath(); };
    g.save(); dome(); g.clip();
    const rg = g.createRadialGradient(cx, cy - ry * 0.25, ry * 0.25, cx, cy - ry * 0.1, rx * 1.02);
    rg.addColorStop(0, 'rgba(150,230,255,0)'); rg.addColorStop(0.62, 'rgba(140,225,255,.10)'); rg.addColorStop(0.9, 'rgba(150,232,255,.42)'); rg.addColorStop(1, 'rgba(225,250,255,.8)');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
    // 符紋：三道弧
    g.strokeStyle = 'rgba(235,252,255,.16)'; g.lineWidth = w * 0.008;
    for (const k of [0.3, 0.58, 0.82]) { g.beginPath(); g.ellipse(cx, cy, rx * k, ry, 0, Math.PI, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.ellipse(cx, cy - ry * 0.52, rx * 0.86, ry * 0.12, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(235,252,255,.9)'; g.lineWidth = w * 0.012; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); g.stroke();
    // 左上高光
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = w * 0.022; g.lineCap = 'round';
    g.beginPath(); g.ellipse(cx, cy, rx * 0.84, ry * 0.86, 0, Math.PI * 1.18, Math.PI * 1.36); g.stroke();
  });
}

/** 護盾腳下的符環：壓扁的青白雙環＋金色刻度。w:h = 3:1 */
export function shieldRing(W = 300) {
  return mk(W, W / 3, (g, w, h) => {
    g.translate(w / 2, h / 2); g.scale(1, 1 / 3);
    const R = w * 0.47;
    const rg = g.createRadialGradient(0, 0, R * 0.5, 0, 0, R); rg.addColorStop(0, 'rgba(120,220,255,0)'); rg.addColorStop(0.85, 'rgba(120,220,255,.28)'); rg.addColorStop(1, 'rgba(120,220,255,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(215,248,255,.9)'; g.lineWidth = w * 0.014; g.beginPath(); g.arc(0, 0, R * 0.93, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(150,228,255,.7)'; g.lineWidth = w * 0.008; g.beginPath(); g.arc(0, 0, R * 0.8, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,226,140,.95)'; g.lineWidth = w * 0.014;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8); g.lineTo(Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93); g.stroke(); }
  });
}
