// 首領破綻（第 29 輪）：閃過瞄準隊伍的落雷後，首領腳下裂開的符陣。全部程序繪製（沒有外部圖檔），兩套畫面共用。
const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };

/** 地上碎裂的符陣（已壓扁成橢圓，寬:高 ≈ 2.6:1）：斷成幾段的朱紅外環、青白內環、從中心炸開的金白裂痕 */
export function openRing(W = 360) {
  const H = Math.round(W / 2.6);
  return mk(W, H, g => {
    g.translate(W / 2, H / 2); g.scale(1, H / W);
    const R = W / 2 - 6;
    const bg = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
    bg.addColorStop(0, 'rgba(255,250,225,.55)'); bg.addColorStop(0.45, 'rgba(255,214,120,.3)'); bg.addColorStop(0.8, 'rgba(255,90,70,.28)'); bg.addColorStop(1, 'rgba(255,70,60,0)');
    g.fillStyle = bg; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    g.lineCap = 'round';
    // 外環：斷成七段、每段略微錯位（裂開的感覺）
    const cuts = [0.1, 1.02, 1.82, 2.75, 3.62, 4.45, 5.4];
    cuts.forEach((a, i) => {
      const b = cuts[(i + 1) % cuts.length] + (i === cuts.length - 1 ? Math.PI * 2 : 0), off = (i % 2 ? 1 : -1) * R * 0.035;
      g.lineWidth = R * 0.085; g.strokeStyle = '#e2362f'; g.beginPath(); g.arc(0, 0, R * 0.86 + off, a + 0.07, b - 0.07); g.stroke();
      g.lineWidth = R * 0.028; g.strokeStyle = '#ffe9a8'; g.beginPath(); g.arc(0, 0, R * 0.86 + off, a + 0.07, b - 0.07); g.stroke();
    });
    // 內環：細的青白虛線
    g.lineWidth = R * 0.025; g.strokeStyle = 'rgba(225,250,255,.9)'; g.setLineDash([R * 0.1, R * 0.07]);
    g.beginPath(); g.arc(0, 0, R * 0.66, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    // 裂痕：從中心往外的折線（先粗的金色，再細的白芯）
    const crack = (a, len, seed) => {
      const pts = [[0, 0]]; let r = 0, t = a;
      for (let i = 0; i < 5; i++) { r += len / 5; t = a + Math.sin(seed * 7.3 + i * 2.1) * 0.22; pts.push([Math.cos(t) * r, Math.sin(t) * r]); }
      for (const [w, col] of [[R * 0.06, 'rgba(255,196,70,.95)'], [R * 0.022, '#fffdf0']]) {
        g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'miter'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      }
      // 分岔
      const m = pts[3], ba = t + (seed % 2 ? 0.7 : -0.7);
      g.lineWidth = R * 0.03; g.strokeStyle = 'rgba(255,214,110,.9)'; g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(m[0] + Math.cos(ba) * len * 0.26, m[1] + Math.sin(ba) * len * 0.26); g.stroke();
    };
    cuts.forEach((a, i) => crack(a, R * (i % 2 ? 0.78 : 0.94), i + 1));
    // 中心亮點
    const c = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.22); c.addColorStop(0, 'rgba(255,255,245,.95)'); c.addColorStop(1, 'rgba(255,230,150,0)');
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, R * 0.22, 0, Math.PI * 2); g.fill();
  });
}
/** 剩不到 1 秒時閃爍 */
export const openAlpha = (left, time) => (left > 1 ? 0.95 : 0.3 + 0.65 * Math.abs(Math.sin(time * 10)));
