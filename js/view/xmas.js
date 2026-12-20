// 聖誕祭的程序繪製素材（不用外部圖檔）：紅燈籠、覆雪松樹、禮物盒、聖誕帽。
// 先畫到離屏 canvas，局內與主畫面再縮放貼上。色調跟遊戲的東方仙狐風：朱紅、金、墨綠、雪白。
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };

/** 紅燈籠（直式，上下金蓋、金穗），w:h = 1:1.9；頂端是掛繩起點 */
export function lantern(S = 128) {
  return mk(S, Math.round(S * 1.9), (g, w, h) => {
    const cx = w / 2, top = h * 0.1, bh = h * 0.5, by = top + h * 0.06, rw = w * 0.44;
    // 掛繩
    g.strokeStyle = '#5a2a10'; g.lineWidth = w * 0.03; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, top + 2); g.stroke();
    // 光暈
    const hl = g.createRadialGradient(cx, by + bh / 2, 2, cx, by + bh / 2, w * 0.5);
    hl.addColorStop(0, 'rgba(255,200,90,.45)'); hl.addColorStop(1, 'rgba(255,160,60,0)');
    g.fillStyle = hl; g.fillRect(0, by - w * 0.1, w, bh + w * 0.2);
    // 燈身
    const bg = g.createRadialGradient(cx - rw * 0.25, by + bh * 0.4, rw * 0.1, cx, by + bh / 2, rw * 1.1);
    bg.addColorStop(0, '#ff8a5c'); bg.addColorStop(0.45, '#e5262b'); bg.addColorStop(1, '#8e0f1c');
    g.fillStyle = bg; g.beginPath(); g.ellipse(cx, by + bh / 2, rw, bh / 2, 0, 0, Math.PI * 2); g.fill();
    // 竹骨
    g.strokeStyle = 'rgba(120,10,20,.55)'; g.lineWidth = w * 0.018;
    for (const k of [-0.62, -0.25, 0.25, 0.62]) { g.beginPath(); g.ellipse(cx, by + bh / 2, rw * Math.abs(k), bh / 2, 0, 0, Math.PI * 2); g.stroke(); }
    // 福字圓
    g.fillStyle = '#ffd56a'; g.beginPath(); g.arc(cx, by + bh / 2, rw * 0.36, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c4161c'; g.font = `900 ${rw * 0.5}px "Microsoft JhengHei","PingFang TC","Noto Sans CJK TC",serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', cx, by + bh / 2 + rw * 0.03);
    // 上下金蓋
    const cap = (y, hh) => { const cg = g.createLinearGradient(0, y, 0, y + hh); cg.addColorStop(0, '#ffe38a'); cg.addColorStop(1, '#b97a12'); g.fillStyle = cg; g.beginPath(); g.roundRect(cx - rw * 0.55, y, rw * 1.1, hh, hh * 0.3); g.fill(); };
    cap(top, h * 0.07); cap(by + bh - h * 0.02, h * 0.07);
    // 金穗
    const ty = by + bh + h * 0.05;
    g.strokeStyle = '#f2b52a'; g.lineWidth = w * 0.022; g.lineCap = 'round';
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + i * w * 0.035, ty); g.lineTo(cx + i * w * 0.045, h - 2); g.stroke(); }
    g.fillStyle = '#ffe38a'; g.beginPath(); g.arc(cx, ty, w * 0.06, 0, Math.PI * 2); g.fill();
  });
}

/** 覆雪松樹＋金星＋紅金吊球，w:h = 1:1.35；底部中心是樹根 */
export function tree(S = 160) {
  return mk(S, Math.round(S * 1.35), (g, w, h) => {
    const cx = w / 2;
    // 樹幹
    g.fillStyle = '#6b3d1f'; g.fillRect(cx - w * 0.06, h * 0.84, w * 0.12, h * 0.16);
    // 三層樹冠（由下往上）
    const tiers = [[0.86, 0.5, 0.36], [0.64, 0.4, 0.3], [0.44, 0.3, 0.26]];
    const balls = [];
    tiers.forEach(([yb, hw, th], i) => {
      const y0 = h * yb, y1 = y0 - h * th, x0 = w * hw;
      const gr = g.createLinearGradient(cx - x0, 0, cx + x0, 0);
      gr.addColorStop(0, '#1f6b45'); gr.addColorStop(0.55, '#2e8a57'); gr.addColorStop(1, '#174f36');
      g.fillStyle = gr; g.beginPath(); g.moveTo(cx, y1);
      g.quadraticCurveTo(cx + x0 * 0.5, y0 - h * th * 0.45, cx + x0, y0);
      for (let k = 4; k >= -4; k--) g.lineTo(cx + x0 * k / 4, y0 + (k % 2 ? h * 0.025 : 0));
      g.quadraticCurveTo(cx - x0 * 0.5, y0 - h * th * 0.45, cx, y1); g.fill();
      // 積雪：沿著層的下緣
      g.fillStyle = '#f4f9ff';
      g.beginPath(); g.moveTo(cx - x0 * 0.98, y0 - 1);
      for (let k = -4; k <= 4; k++) g.quadraticCurveTo(cx + x0 * (k - 0.5) / 4, y0 - h * 0.045, cx + x0 * k / 4 * 0.98, y0 - h * 0.012 + (k % 2 ? h * 0.012 : 0));
      g.lineTo(cx + x0 * 0.7, y0 - h * 0.03); g.quadraticCurveTo(cx, y0 - h * 0.07, cx - x0 * 0.7, y0 - h * 0.03); g.fill();
      // 吊球位置
      for (let k = 0; k < 3 + (2 - i); k++) balls.push([cx + x0 * (-0.65 + 1.3 * (k + 0.5) / (3 + (2 - i))), y0 - h * th * (0.28 + 0.12 * ((k + i) % 2)), (k + i) % 3]);
    });
    for (const [x, y, c] of balls) {
      const r = w * 0.04, bg = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      bg.addColorStop(0, c === 1 ? '#fff4c0' : '#ffb0a0'); bg.addColorStop(1, c === 1 ? '#d99a16' : c === 2 ? '#b8121c' : '#e5262b');
      g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    // 金星
    const sy = h * 0.1, R = w * 0.1;
    g.fillStyle = 'rgba(255,220,120,.35)'; g.beginPath(); g.arc(cx, sy, R * 1.8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd23f'; g.strokeStyle = '#b97a12'; g.lineWidth = w * 0.012; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.45 : R; g.lineTo(cx + Math.cos(a) * r, sy + Math.sin(a) * r); }
    g.closePath(); g.fill(); g.stroke();
  });
}

/** 禮物盒（正面＋頂面＋緞帶蝴蝶結），color: 0 紅金、1 白紅、2 綠金；w:h = 1:1.1 */
export function gift(color = 0, S = 128) {
  const C = [['#d81f2a', '#9e1018', '#ffd23f', '#c48d12'], ['#f6f1ea', '#cfc6b8', '#e5262b', '#a3101a'], ['#2e8a57', '#1c5c3a', '#ffd23f', '#c48d12']][color];
  return mk(S, Math.round(S * 1.1), (g, w, h) => {
    const x0 = w * 0.1, x1 = w * 0.9, yt = h * 0.38, yb = h * 0.98, lid = h * 0.12;
    // 盒身
    const bg = g.createLinearGradient(x0, 0, x1, 0); bg.addColorStop(0, C[0]); bg.addColorStop(1, C[1]);
    g.fillStyle = bg; g.fillRect(x0, yt + lid * 0.6, x1 - x0, yb - yt - lid * 0.6);
    // 盒蓋
    g.fillStyle = C[0]; g.fillRect(x0 - w * 0.04, yt, x1 - x0 + w * 0.08, lid);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x0, yt + lid, x1 - x0, h * 0.025);
    // 緞帶
    g.fillStyle = C[2]; g.fillRect(w / 2 - w * 0.07, yt, w * 0.14, yb - yt);
    g.fillStyle = C[3]; g.fillRect(w / 2 + w * 0.035, yt, w * 0.035, yb - yt);
    // 蝴蝶結
    g.fillStyle = C[2]; g.strokeStyle = C[3]; g.lineWidth = w * 0.02;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(w / 2, yt);
      g.bezierCurveTo(w / 2 + s * w * 0.42, yt - h * 0.32, w / 2 + s * w * 0.42, yt + h * 0.02, w / 2, yt);
      g.fill(); g.stroke();
    }
    g.beginPath(); g.ellipse(w / 2, yt - h * 0.01, w * 0.07, h * 0.055, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  });
}

/** 聖誕帽（往右垂的尖帽＋白毛邊＋毛球），w:h = 1:0.9；帽緣中心在 (0.42w, 0.8h) */
export function hat(S = 128) {
  return mk(S, Math.round(S * 0.9), (g, w, h) => {
    const rg = g.createLinearGradient(0, 0, w, h); rg.addColorStop(0, '#ff4a4a'); rg.addColorStop(1, '#a50f1c');
    g.fillStyle = rg; g.beginPath();
    g.moveTo(w * 0.1, h * 0.78);
    g.bezierCurveTo(w * 0.14, h * 0.3, w * 0.42, h * 0.02, w * 0.72, h * 0.1);
    g.quadraticCurveTo(w * 0.86, h * 0.16, w * 0.84, h * 0.42);
    g.quadraticCurveTo(w * 0.68, h * 0.3, w * 0.62, h * 0.4);
    g.quadraticCurveTo(w * 0.72, h * 0.6, w * 0.76, h * 0.78);
    g.closePath(); g.fill();
    // 毛邊
    g.fillStyle = '#fbfbff'; g.strokeStyle = '#d6dbe6'; g.lineWidth = w * 0.015;
    g.beginPath(); g.roundRect(w * 0.04, h * 0.7, w * 0.78, h * 0.2, h * 0.1); g.fill(); g.stroke();
    // 毛球
    g.beginPath(); g.arc(w * 0.85, h * 0.45, w * 0.09, 0, Math.PI * 2); g.fill(); g.stroke();
  });
}
