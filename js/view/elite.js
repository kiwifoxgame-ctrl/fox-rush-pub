// 金睛精怪（第 18 輪）：腳下的符陣光環與身後金光，全部程序繪製（沒有外部圖檔）。
// 聖誕祭期間光環改成朱紅金邊＋冬青葉與紅果。兩套畫面（render.js／render_gl.js）共用。
const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };

/** 地上的符陣（已壓扁成橢圓，寬:高 ≈ 2.6:1） */
export function eliteRing(xmas = false, W = 320) {
  const H = Math.round(W / 2.6);
  return mk(W, H, (g) => {
    g.translate(W / 2, H / 2); g.scale(1, H / W);
    const R = W / 2 - 4;
    // 柔光底
    const bg = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
    bg.addColorStop(0, xmas ? 'rgba(255,90,70,.35)' : 'rgba(255,220,100,.38)');
    bg.addColorStop(0.7, xmas ? 'rgba(230,40,40,.5)' : 'rgba(255,200,60,.5)');
    bg.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = bg; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    // 外環：聖誕是朱紅寬帶＋金邊；平常是雙金線
    if (xmas) {
      g.lineWidth = R * 0.13; g.strokeStyle = '#d8202a'; g.beginPath(); g.arc(0, 0, R * 0.84, 0, Math.PI * 2); g.stroke();
      g.lineWidth = R * 0.04; g.strokeStyle = '#ffd56a';
      g.beginPath(); g.arc(0, 0, R * 0.9, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(0, 0, R * 0.78, 0, Math.PI * 2); g.stroke();
    } else {
      g.lineWidth = R * 0.07; g.strokeStyle = '#ffd24a';
      g.beginPath(); g.arc(0, 0, R * 0.88, 0, Math.PI * 2); g.stroke();
      g.lineWidth = R * 0.035; g.strokeStyle = '#fff0b0';
      g.beginPath(); g.arc(0, 0, R * 0.78, 0, Math.PI * 2); g.stroke();
    }
    // 內環＋八卦短線（陽爻一條、陰爻兩段）
    g.lineWidth = R * 0.03; g.strokeStyle = xmas ? '#ffd56a' : '#ffe48a';
    g.beginPath(); g.arc(0, 0, R * 0.5, 0, Math.PI * 2); g.stroke();
    const TRI = [7, 0, 5, 2, 6, 1, 4, 3];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      g.save(); g.rotate(a);
      for (let j = 0; j < 3; j++) {
        const y = -R * (0.58 + j * 0.055), half = R * 0.085, yang = (TRI[i] >> j) & 1;
        g.lineWidth = R * 0.045; g.strokeStyle = xmas ? '#fff3c4' : '#fff6cf';
        g.beginPath();
        if (yang) { g.moveTo(-half, y); g.lineTo(half, y); }
        else { g.moveTo(-half, y); g.lineTo(-half * 0.25, y); g.moveTo(half * 0.25, y); g.lineTo(half, y); }
        g.stroke();
      }
      g.restore();
    }
    // 四角：平常是金色菱形，聖誕是冬青葉＋紅果
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) / 4 * Math.PI * 2, x = Math.cos(a) * R * 0.84, y = Math.sin(a) * R * 0.84;
      g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
      if (xmas) {
        for (const s of [-1, 1]) {
          g.save(); g.rotate(s * 0.75);
          g.fillStyle = '#1f7a3a'; g.strokeStyle = '#0d4a20'; g.lineWidth = R * 0.012;
          g.beginPath(); g.moveTo(0, 0);
          g.quadraticCurveTo(R * 0.07, -R * 0.06, R * 0.03, -R * 0.17);
          g.quadraticCurveTo(-R * 0.04, -R * 0.1, 0, 0); g.fill(); g.stroke();
          g.restore();
        }
        g.fillStyle = '#e8262e';
        for (const [bx, by] of [[0, -R * 0.02], [-R * 0.035, R * 0.02], [R * 0.035, R * 0.02]]) { g.beginPath(); g.arc(bx, by, R * 0.028, 0, Math.PI * 2); g.fill(); }
      } else {
        g.fillStyle = '#ffd24a'; g.strokeStyle = '#a86a10'; g.lineWidth = R * 0.01;
        g.beginPath(); g.moveTo(0, -R * 0.07); g.lineTo(R * 0.04, 0); g.lineTo(0, R * 0.07); g.lineTo(-R * 0.04, 0); g.closePath(); g.fill(); g.stroke();
      }
      g.restore();
    }
  });
}

/** 身後的金光（直立橢圓，疊加用） */
export function eliteAura(xmas = false, W = 128) {
  const H = W * 1.5;
  return mk(W, H, (g) => {
    g.translate(W / 2, H * 0.55); g.scale(1, 1.5);
    const r = g.createRadialGradient(0, 0, 2, 0, 0, W / 2);
    r.addColorStop(0, 'rgba(255,245,190,1)');
    r.addColorStop(0.45, xmas ? 'rgba(255,130,80,.65)' : 'rgba(255,205,70,.68)');
    r.addColorStop(1, 'rgba(255,150,40,0)');
    g.fillStyle = r; g.beginPath(); g.arc(0, 0, W / 2, 0, Math.PI * 2); g.fill();
  });
}

/** 金睛護陣（第 22 輪）：罩在同排異獸身上的護罩（直立的琉璃罩：金邊、卦爻、高光；聖誕祭是朱紅金邊） */
export function eliteWard(xmas = false, W = 168) {
  const H = Math.round(W * 1.12);
  return mk(W, H, (g) => {
    g.translate(W / 2, H / 2);
    const rx = W / 2 - 5, ry = H / 2 - 5;
    g.save(); g.scale(1, ry / rx);
    // 罩身：中間透、邊緣亮
    const body = g.createRadialGradient(0, rx * 0.1, rx * 0.25, 0, 0, rx);
    body.addColorStop(0, 'rgba(255,240,170,0)');
    body.addColorStop(0.62, xmas ? 'rgba(255,150,110,.10)' : 'rgba(255,225,120,.10)');
    body.addColorStop(0.9, xmas ? 'rgba(240,70,60,.42)' : 'rgba(255,205,70,.42)');
    body.addColorStop(1, xmas ? 'rgba(220,40,40,.62)' : 'rgba(255,190,50,.62)');
    g.fillStyle = body; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
    // 外緣雙線
    g.lineWidth = rx * 0.07; g.strokeStyle = xmas ? '#d8202a' : '#ffcf4a'; g.beginPath(); g.arc(0, 0, rx * 0.96, 0, Math.PI * 2); g.stroke();
    g.lineWidth = rx * 0.028; g.strokeStyle = xmas ? '#ffd56a' : '#fff3c0'; g.beginPath(); g.arc(0, 0, rx * 0.86, 0, Math.PI * 2); g.stroke();
    // 罩面上的卦爻（上、左下、右下各一組）
    const TRI = [5, 2, 6];
    for (let i = 0; i < 3; i++) {
      g.save(); g.rotate(i * Math.PI * 2 / 3);
      for (let j = 0; j < 3; j++) {
        const y = -rx * (0.56 + j * 0.085), half = rx * 0.13, yang = (TRI[i] >> j) & 1;
        g.lineWidth = rx * 0.045; g.lineCap = 'round'; g.strokeStyle = xmas ? 'rgba(255,236,170,.95)' : 'rgba(255,247,205,.95)';
        g.beginPath();
        if (yang) { g.moveTo(-half, y); g.lineTo(half, y); }
        else { g.moveTo(-half, y); g.lineTo(-half * 0.28, y); g.moveTo(half * 0.28, y); g.lineTo(half, y); }
        g.stroke();
      }
      g.restore();
    }
    // 左上高光
    g.lineWidth = rx * 0.075; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.8)';
    g.beginPath(); g.arc(0, 0, rx * 0.7, Math.PI * 1.08, Math.PI * 1.36); g.stroke();
    g.lineWidth = rx * 0.05; g.strokeStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.arc(0, 0, rx * 0.7, Math.PI * 1.42, Math.PI * 1.5); g.stroke();
    g.restore();
  });
}

/** 金睛加持符陣的透明度：最後 1.5 秒閃爍提醒快結束 */
export const furyAlpha = (left, time) => (left > 1.5 ? 0.95 : 0.35 + 0.6 * Math.abs(Math.sin(time * 9)));
