// 靈泉（第 6 輪）的程序繪製素材：俯視壓扁的一汪青玉色泉水，金邊石岸、白蓮與浮光。w:h = 3:1，局內貼在路面上。
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };

export function springPool(W = 300) {
  return mk(W, W / 3, (g, w, h) => {
    const cx = w / 2, cy = h / 2, rx = w * 0.47, ry = h * 0.42;
    // 石岸（暖灰＋金線）
    const rg = g.createLinearGradient(0, 0, 0, h); rg.addColorStop(0, '#d8cdb4'); rg.addColorStop(1, '#8c7b62');
    g.fillStyle = rg; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e7b94a'; g.lineWidth = h * 0.035; g.stroke();
    // 泉水：中心亮、邊緣深的青玉色
    const wg = g.createRadialGradient(cx, cy - ry * 0.15, ry * 0.1, cx, cy, rx * 0.9);
    wg.addColorStop(0, '#d9fff4'); wg.addColorStop(0.35, '#5fe0c4'); wg.addColorStop(0.8, '#1f9c97'); wg.addColorStop(1, '#13636e');
    g.fillStyle = wg; g.beginPath(); g.ellipse(cx, cy + ry * 0.04, rx * 0.86, ry * 0.76, 0, 0, Math.PI * 2); g.fill();
    // 漣漪
    g.strokeStyle = 'rgba(235,255,250,.55)'; g.lineWidth = h * 0.022;
    for (const k of [0.28, 0.5, 0.7]) { g.beginPath(); g.ellipse(cx, cy + ry * 0.04, rx * 0.86 * k, ry * 0.76 * k, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    // 蓮葉＋白蓮（左右各一）
    const pad = (x, y, s) => {
      g.fillStyle = '#3c9a4e'; g.beginPath(); g.ellipse(x, y, s, s * 0.45, 0, 0.25, Math.PI * 2 - 0.25); g.lineTo(x, y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(200,240,190,.6)'; g.lineWidth = h * 0.012; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s * 0.8, y); g.stroke();
    };
    const lotus = (x, y, s) => {
      for (let i = -2; i <= 2; i++) {
        g.save(); g.translate(x, y); g.rotate(i * 0.42);
        const pg = g.createLinearGradient(0, -s, 0, 0); pg.addColorStop(0, '#ffd3e2'); pg.addColorStop(1, '#ffffff');
        g.fillStyle = pg; g.beginPath(); g.ellipse(0, -s * 0.5, s * 0.22, s * 0.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
      g.fillStyle = '#ffd24a'; g.beginPath(); g.ellipse(x, y - s * 0.12, s * 0.16, s * 0.08, 0, 0, Math.PI * 2); g.fill();
    };
    pad(cx - rx * 0.55, cy + ry * 0.3, h * 0.17); lotus(cx - rx * 0.55, cy + ry * 0.28, h * 0.2);
    pad(cx + rx * 0.6, cy - ry * 0.05, h * 0.13); lotus(cx + rx * 0.58, cy - ry * 0.08, h * 0.15);
    // 浮光點
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const [dx, dy, r] of [[-0.15, -0.2, 0.03], [0.2, 0.15, 0.025], [0.05, 0.3, 0.02], [-0.32, -0.05, 0.018]]) { g.beginPath(); g.arc(cx + dx * w, cy + dy * h, r * h, 0, Math.PI * 2); g.fill(); }
  });
}

/** 泉上冒的一道光柱（直式漸層，add 疊加），w:h = 1:4 */
export function springBeam(W = 32, gold = false) {
  const c = gold ? ['255,214,110', '255,240,190'] : ['120,255,220', '200,255,240'];   // 流泉（第 14 輪）是金色光柱
  return mk(W, W * 4, (g, w, h) => {
    const lg = g.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, `rgba(${c[0]},0)`); lg.addColorStop(0.7, `rgba(${c[0]},.45)`); lg.addColorStop(1, `rgba(${c[1]},.8)`);
    const hg = g.createLinearGradient(0, 0, w, 0); hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(0.5, 'rgba(0,0,0,1)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lg; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.fillStyle = hg; g.fillRect(0, 0, w, h);
  });
}

/** 流泉（第 14 輪）劃過路面留下的水痕：壓扁的青白色漣漪環（add 疊加），w:h = 3:1 */
export function springWake(W = 192) {
  return mk(W, W / 3, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    for (const [k, a] of [[0.92, 0.5], [0.66, 0.35], [0.4, 0.22]]) {
      g.strokeStyle = `rgba(170,255,235,${a})`; g.lineWidth = h * 0.07;
      g.beginPath(); g.ellipse(cx, cy, w * 0.46 * k, h * 0.4 * k, 0, 0, Math.PI * 2); g.stroke();
    }
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, w * 0.45); rg.addColorStop(0, 'rgba(120,240,210,.35)'); rg.addColorStop(1, 'rgba(120,240,210,0)');
    g.setTransform(1, 0, 0, 1 / 3, 0, cy * 2 / 3); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, w * 0.45, 0, Math.PI * 2); g.fill();
  });
}
