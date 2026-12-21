// 首領招式「滾地妖珠」（第 7 輪）的程序繪製素材：纏著妖火的赤黑珠子；聖誕祭換成綁紅緞帶、插冬青的大雪球。w:h = 1:1，局內會旋轉。
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const TAU = Math.PI * 2;

export function demonOrb(W = 192) {
  return mk(W, W, (g, w) => {
    const c = w / 2, R = w * 0.35;
    // 外圈妖火：順著滾動方向甩開的火舌，外層朱紅、內層橙金
    for (const [n, len, col, a0] of [[11, 0.145, '#c2202f', 0], [11, 0.095, '#ff7a2e', 0.16], [11, 0.05, '#ffd873', 0.28]]) {
      g.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const a = a0 + i / n * TAU, l = w * len * (0.8 + 0.2 * ((i * 7) % 5) / 4), pt = (r, b) => [c + Math.cos(b) * r, c + Math.sin(b) * r];
        g.beginPath(); g.moveTo(...pt(R * 0.92, a - 0.32)); g.quadraticCurveTo(...pt(R + l * 0.7, a - 0.12), ...pt(R + l, a + 0.42)); g.quadraticCurveTo(...pt(R + l * 0.3, a + 0.3), ...pt(R * 0.92, a + 0.34)); g.fill();
      }
    }
    // 珠身
    const bg = g.createRadialGradient(c - R * 0.35, c - R * 0.4, R * 0.08, c, c, R);
    bg.addColorStop(0, '#ff9a6a'); bg.addColorStop(0.3, '#c4243a'); bg.addColorStop(0.72, '#5c1030'); bg.addColorStop(1, '#2a0820');
    g.fillStyle = bg; g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill();
    // 三道金色勾玉紋（旋轉時看得出在滾）
    g.save(); g.beginPath(); g.arc(c, c, R * 0.97, 0, TAU); g.clip();
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(c, c); g.rotate(i / 3 * TAU);
      g.fillStyle = '#ffc94f'; g.beginPath(); g.arc(0, -R * 0.52, R * 0.2, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(-R * 0.19, -R * 0.56); g.quadraticCurveTo(-R * 0.2, -R * 0.1, R * 0.34, -R * 0.12); g.quadraticCurveTo(R * 0.06, -R * 0.2, R * 0.12, -R * 0.38); g.fill();
      g.fillStyle = '#5c1030'; g.beginPath(); g.arc(0, -R * 0.53, R * 0.07, 0, TAU); g.fill();
      g.restore();
    }
    g.restore();
    g.strokeStyle = '#ffb34a'; g.lineWidth = w * 0.014; g.beginPath(); g.arc(c, c, R, 0, TAU); g.stroke();
    // 高光
    g.fillStyle = 'rgba(255,240,220,.55)'; g.beginPath(); g.ellipse(c - R * 0.42, c - R * 0.55, R * 0.22, R * 0.11, -0.7, 0, TAU); g.fill();
  });
}

export function snowOrb(W = 192) {
  return mk(W, W, (g, w) => {
    const c = w / 2, R = w * 0.44;
    // 雪球輪廓：稍微凹凸
    const path = () => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = R * (1 + 0.018 * Math.sin(a * 7) + 0.012 * Math.sin(a * 11 + 1)); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.closePath(); };
    const bg = g.createRadialGradient(c - R * 0.3, c - R * 0.35, R * 0.1, c, c, R * 1.05);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, '#e6f1fc'); bg.addColorStop(0.85, '#b4cdea'); bg.addColorStop(1, '#86a6d0');
    path(); g.fillStyle = bg; g.fill();
    g.save(); path(); g.clip();
    // 雪面的小坑與亮點
    for (const [x, y, r] of [[-0.55, 0.35, 0.12], [0.5, 0.52, 0.1], [0.62, -0.35, 0.09], [-0.4, -0.62, 0.08], [-0.72, -0.12, 0.07]]) {
      g.fillStyle = 'rgba(120,155,205,.4)'; g.beginPath(); g.ellipse(c + x * R, c + y * R, r * R, r * R * 0.75, 0.4, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(c + x * R + r * R * 0.2, c + y * R + r * R * 0.3, r * R * 0.7, r * R * 0.45, 0.4, 0, TAU); g.fill();
    }
    // 紅緞帶＋金邊
    g.translate(c, c); g.rotate(-0.5);
    const band = () => { g.beginPath(); g.moveTo(-R * 1.1, -R * 0.12); g.quadraticCurveTo(0, R * 0.2, R * 1.1, -R * 0.12); g.lineTo(R * 1.1, R * 0.18); g.quadraticCurveTo(0, R * 0.5, -R * 1.1, R * 0.18); g.closePath(); };
    const rg = g.createLinearGradient(-R, 0, R, 0); rg.addColorStop(0, '#9c1020'); rg.addColorStop(0.45, '#ea3038'); rg.addColorStop(1, '#8c0e1c');
    band(); g.fillStyle = rg; g.fill(); g.strokeStyle = '#ffd05a'; g.lineWidth = w * 0.016; g.stroke();
    g.restore();
    // 冬青葉＋紅果
    g.save(); g.translate(c + R * 0.08, c + R * 0.16); g.rotate(-0.5);
    for (const sd of [-1, 1]) {
      g.save(); g.scale(sd, 1); g.rotate(-0.35);
      g.fillStyle = '#23794a'; g.strokeStyle = '#0f4a2c'; g.lineWidth = w * 0.01; g.beginPath(); g.moveTo(0, 0);
      const L = R * 0.55, pts = [[0.25, -0.2], [0.5, -0.24], [0.75, -0.17], [1, 0], [0.75, 0.17], [0.5, 0.24], [0.25, 0.2]];
      let px = 0, py = 0; for (const [x, y] of [...pts, [0, 0]]) { g.quadraticCurveTo((px + x) / 2 * L, (py + y) / 2 * L * 0.55, x * L, y * L); px = x; py = y; }
      g.fill(); g.stroke(); g.strokeStyle = '#8fd6a4'; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.85, 0); g.stroke(); g.restore();
    }
    for (const [x, y] of [[-0.1, 0.02], [0.1, 0.04], [0, -0.12]]) {
      const b = g.createRadialGradient(x * R - 2, y * R - 2, 1, x * R, y * R, R * 0.12); b.addColorStop(0, '#ff9a90'); b.addColorStop(0.4, '#e02430'); b.addColorStop(1, '#8c0e1c');
      g.fillStyle = b; g.beginPath(); g.arc(x * R, y * R, R * 0.115, 0, TAU); g.fill();
    }
    g.restore();
  });
}
