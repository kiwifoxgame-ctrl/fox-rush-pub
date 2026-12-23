// 機緣門（第 16 輪）的程序繪製素材：門板（拉伸貼滿門框）＋門上的徽記（保持比例）。
// 平常是青玉底金邊的卦門，中間一圈八卦金環；聖誕祭是綠色包裝紙＋朱紅金邊緞帶的禮物門，頂上一個金蝴蝶結。
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };

/** 門板：64×128，拉伸到門框大小 */
export function fatePanel(xmas) {
  return mk(64, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    if (xmas) { gr.addColorStop(0, '#2f9d5a'); gr.addColorStop(1, '#14603a'); }
    else { gr.addColorStop(0, '#2bc2ad'); gr.addColorStop(1, '#0d6f6a'); }
    g.globalAlpha = 0.92; g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
    if (xmas) {
      // 包裝紙的小雪花點
      g.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 26; i++) { const x = (i * 37) % w, y = (i * 53) % h; g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); }
      // 緞帶：直一條、橫一條，朱紅底金邊
      const band = (x, y, bw, bh) => { g.fillStyle = '#ffd56a'; g.fillRect(x, y, bw, bh); g.fillStyle = '#d3203a'; g.fillRect(x + (bw > bh ? 0 : 2), y + (bw > bh ? 2 : 0), bw - (bw > bh ? 0 : 4), bh - (bw > bh ? 4 : 0)); };
      band(w / 2 - 7, 0, 14, h); band(0, h * 0.7 - 6, w, 12);
    } else {
      // 內框金線與四角雲紋點
      g.strokeStyle = 'rgba(255,226,138,.75)'; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = 'rgba(255,226,138,.8)';
      for (const [x, y] of [[9, 9], [w - 9, 9], [9, h - 9], [w - 9, h - 9]]) { g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill(); }
    }
  });
}

/** 徽記：128×128 正方形。平常＝八卦金環；聖誕＝金蝴蝶結 */
export function fateSeal(xmas) {
  return mk(128, 128, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (xmas) {
      const loop = dir => {
        g.save(); g.translate(cx, cy); g.scale(dir, 1);
        const lg = g.createLinearGradient(0, -30, 0, 30); lg.addColorStop(0, '#fff0b0'); lg.addColorStop(1, '#d99a1c');
        g.fillStyle = lg; g.strokeStyle = '#9a5f08'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(22, -46, 62, -34, 56, -4); g.bezierCurveTo(52, 22, 20, 18, 0, 0); g.fill(); g.stroke();
        // 尾巴
        g.beginPath(); g.moveTo(-2, 4); g.lineTo(26, 54); g.lineTo(34, 42); g.lineTo(40, 56); g.lineTo(8, 2); g.closePath(); g.fill(); g.stroke();
        g.restore();
      };
      loop(1); loop(-1);
      g.fillStyle = '#e8b030'; g.strokeStyle = '#9a5f08'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(cx, cy, 12, 14, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      return;
    }
    // 八卦環：外圈金、八組卦爻（實線／斷線）
    const R = 56;
    g.strokeStyle = 'rgba(255,226,138,.95)'; g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R - 24, 0, Math.PI * 2); g.stroke();
    const TRI = [7, 6, 5, 4, 3, 2, 1, 0];   // 三爻的位元：1＝實線
    g.fillStyle = 'rgba(255,226,138,.95)';
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 4);
      for (let j = 0; j < 3; j++) {
        const y = -(R - 7 - j * 6), solid = (TRI[i] >> j) & 1;
        if (solid) g.fillRect(-9, y - 1.5, 18, 3);
        else { g.fillRect(-9, y - 1.5, 7, 3); g.fillRect(2, y - 1.5, 7, 3); }
      }
      g.restore();
    }
  });
}
