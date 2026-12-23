// 聖誕祭的程序繪製素材（不用外部圖檔）：紅燈籠、覆雪松樹、禮物盒、聖誕帽。
// 先畫到離屏 canvas，局內與主畫面再縮放貼上。色調跟遊戲的東方仙狐風：朱紅、金、墨綠、雪白。
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };

/** 紅燈籠（直式，上下金蓋、金穗），w:h = 1:1.9；頂端是掛繩起點。gold＝聖誕夜金福燈（金燈身、朱紅蓋與穗、朱底金字） */
export function lantern(S = 128, gold = false) {
  return mk(S, Math.round(S * 1.9), (g, w, h) => {
    const cx = w / 2, top = h * 0.1, bh = h * 0.5, by = top + h * 0.06, rw = w * 0.44;
    // 掛繩
    g.strokeStyle = '#5a2a10'; g.lineWidth = w * 0.03; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, top + 2); g.stroke();
    // 光暈
    const hl = g.createRadialGradient(cx, by + bh / 2, 2, cx, by + bh / 2, w * 0.5);
    hl.addColorStop(0, gold ? 'rgba(255,236,140,.6)' : 'rgba(255,200,90,.45)'); hl.addColorStop(1, 'rgba(255,160,60,0)');
    g.fillStyle = hl; g.fillRect(0, by - w * 0.1, w, bh + w * 0.2);
    // 燈身
    const bg = g.createRadialGradient(cx - rw * 0.25, by + bh * 0.4, rw * 0.1, cx, by + bh / 2, rw * 1.1);
    if (gold) { bg.addColorStop(0, '#fffbe0'); bg.addColorStop(0.45, '#f4bf3a'); bg.addColorStop(1, '#9a5e08'); }
    else { bg.addColorStop(0, '#ff8a5c'); bg.addColorStop(0.45, '#e5262b'); bg.addColorStop(1, '#8e0f1c'); }
    g.fillStyle = bg; g.beginPath(); g.ellipse(cx, by + bh / 2, rw, bh / 2, 0, 0, Math.PI * 2); g.fill();
    // 竹骨
    g.strokeStyle = gold ? 'rgba(130,70,0,.5)' : 'rgba(120,10,20,.55)'; g.lineWidth = w * 0.018;
    for (const k of [-0.62, -0.25, 0.25, 0.62]) { g.beginPath(); g.ellipse(cx, by + bh / 2, rw * Math.abs(k), bh / 2, 0, 0, Math.PI * 2); g.stroke(); }
    // 福字圓
    g.fillStyle = gold ? '#c4161c' : '#ffd56a'; g.beginPath(); g.arc(cx, by + bh / 2, rw * 0.36, 0, Math.PI * 2); g.fill();
    if (gold) { g.strokeStyle = '#fff0b0'; g.lineWidth = w * 0.02; g.stroke(); }
    g.fillStyle = gold ? '#ffe38a' : '#c4161c'; g.font = `900 ${rw * 0.5}px "Microsoft JhengHei","PingFang TC","Noto Sans CJK TC",serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', cx, by + bh / 2 + rw * 0.03);
    // 上下金蓋
    const cap = (y, hh) => { const cg = g.createLinearGradient(0, y, 0, y + hh); if (gold) { cg.addColorStop(0, '#e8383c'); cg.addColorStop(1, '#8e0f1c'); } else { cg.addColorStop(0, '#ffe38a'); cg.addColorStop(1, '#b97a12'); } g.fillStyle = cg; g.beginPath(); g.roundRect(cx - rw * 0.55, y, rw * 1.1, hh, hh * 0.3); g.fill(); };
    cap(top, h * 0.07); cap(by + bh - h * 0.02, h * 0.07);
    // 金穗
    const ty = by + bh + h * 0.05;
    g.strokeStyle = gold ? '#d3203a' : '#f2b52a'; g.lineWidth = w * 0.022; g.lineCap = 'round';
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

/** 冬青枝（兩片墨綠鋸齒葉＋三顆紅果＋金鈴），掛在鳥居門正中，w:h = 1.4:1；中心是枝結 */
export function holly(S = 128) {
  return mk(Math.round(S * 1.4), S, (g, w, h) => {
    const cx = w / 2, cy = h * 0.5;
    const leaf = (ang) => {
      g.save(); g.translate(cx, cy); g.rotate(ang);
      const L = w * 0.42, W = h * 0.24;
      const lg = g.createLinearGradient(0, -W, 0, W); lg.addColorStop(0, '#3f9a52'); lg.addColorStop(1, '#14552a');
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0);
      for (let i = 1; i <= 4; i++) g.quadraticCurveTo(L * (i - 0.5) / 4, -W * (i % 2 ? 0.55 : 0.95), L * i / 4, -W * (i < 4 ? 0.7 : 0));
      for (let i = 3; i >= 0; i--) g.quadraticCurveTo(L * (i + 0.5) / 4, W * (i % 2 ? 0.95 : 0.55), L * i / 4, i ? W * 0.7 : 0);
      g.fill(); g.strokeStyle = 'rgba(200,240,190,.7)'; g.lineWidth = h * 0.025; g.beginPath(); g.moveTo(L * 0.08, 0); g.lineTo(L * 0.88, 0); g.stroke();
      g.restore();
    };
    leaf(Math.PI + 0.38); leaf(-0.38);
    // 金鈴（垂在枝結下）
    const by = cy + h * 0.2, br = h * 0.15;
    const bg = g.createRadialGradient(cx - br * 0.35, by - br * 0.3, br * 0.1, cx, by, br * 1.1); bg.addColorStop(0, '#fff2b0'); bg.addColorStop(0.5, '#f2b52a'); bg.addColorStop(1, '#9a5f08');
    g.fillStyle = bg; g.beginPath(); g.arc(cx, by, br, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#7a4a06'; g.lineWidth = h * 0.025; g.beginPath(); g.moveTo(cx - br * 0.7, by + br * 0.15); g.lineTo(cx + br * 0.7, by + br * 0.15); g.stroke();
    // 紅果
    for (const [dx, dy] of [[-0.075, -0.06], [0.075, -0.06], [0, -0.17]]) {
      const x = cx + dx * w, y = cy + dy * h, r = h * 0.1;
      const rg = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); rg.addColorStop(0, '#ff9a8a'); rg.addColorStop(0.45, '#e01f2b'); rg.addColorStop(1, '#7c0a14');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  });
}

/** 狐耳雪人（第 15 輪，聖誕祭期間取代路上的岩石；碰撞照舊）：兩團雪＋狐耳、朱紅圍巾金穗、金鈴釦，w:h = 1:1.3；底部中心是地面 */
export function snowman(S = 128) {
  return mk(S, Math.round(S * 1.3), (g, w, h) => {
    const cx = w / 2;
    const ball = (x, y, r) => {
      const sg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.65, '#eaf2ff'); sg.addColorStop(1, '#a9bedc');
      g.fillStyle = sg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    };
    const by = h * 0.73, br = w * 0.36, hy = h * 0.4, hr = w * 0.25;
    // 地面雪堆
    g.fillStyle = '#dfe9f8'; g.beginPath(); g.ellipse(cx, h * 0.97, w * 0.46, h * 0.035, 0, 0, Math.PI * 2); g.fill();
    // 枯枝手
    g.strokeStyle = '#5a3418'; g.lineWidth = w * 0.03; g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(cx + s * br * 0.7, by - br * 0.45); g.lineTo(cx + s * w * 0.48, by - br * 0.95); g.stroke();
      g.beginPath(); g.moveTo(cx + s * w * 0.42, by - br * 0.82); g.lineTo(cx + s * w * 0.46, by - br * 1.15); g.stroke();
    }
    ball(cx, by, br);
    // 狐耳（頭後面先畫外耳，再畫粉色內耳）
    for (const s of [-1, 1]) {
      const ex = cx + s * hr * 0.62, ey = hy - hr * 0.55;
      g.fillStyle = '#f4f8ff'; g.strokeStyle = '#b8c8e2'; g.lineWidth = w * 0.012;
      g.beginPath(); g.moveTo(ex - hr * 0.42, ey + hr * 0.25); g.lineTo(ex + s * hr * 0.18, ey - hr * 0.78); g.lineTo(ex + hr * 0.42, ey + hr * 0.2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#f5a3a8'; g.beginPath(); g.moveTo(ex - hr * 0.2, ey + hr * 0.12); g.lineTo(ex + s * hr * 0.12, ey - hr * 0.48); g.lineTo(ex + hr * 0.2, ey + hr * 0.1); g.closePath(); g.fill();
    }
    ball(cx, hy, hr);
    // 眼（狐眼上挑）＋鼻＋腮紅
    g.strokeStyle = '#2a1a14'; g.lineWidth = w * 0.028;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * hr * 0.18, hy - hr * 0.02); g.quadraticCurveTo(cx + s * hr * 0.36, hy - hr * 0.22, cx + s * hr * 0.55, hy - hr * 0.16); g.stroke(); }
    g.fillStyle = 'rgba(255,120,130,.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * hr * 0.5, hy + hr * 0.2, hr * 0.15, hr * 0.09, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(cx, hy + hr * 0.18, hr * 0.1, hr * 0.075, 0, 0, Math.PI * 2); g.fill();
    // 朱紅圍巾（環＋垂下的一端，金色穗）
    const sy = hy + hr * 0.85;
    const rg = g.createLinearGradient(0, sy - h * 0.04, 0, sy + h * 0.05); rg.addColorStop(0, '#ff4a3a'); rg.addColorStop(1, '#a50f1c');
    g.fillStyle = rg; g.beginPath(); g.ellipse(cx, sy, hr * 1.02, h * 0.045, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx + hr * 0.25, sy); g.lineTo(cx + hr * 0.62, sy); g.lineTo(cx + hr * 0.78, sy + h * 0.2); g.lineTo(cx + hr * 0.4, sy + h * 0.21); g.closePath(); g.fill();
    g.strokeStyle = '#ffd23f'; g.lineWidth = w * 0.016;
    g.beginPath(); g.moveTo(cx - hr * 0.95, sy); g.quadraticCurveTo(cx, sy + h * 0.05, cx + hr * 0.95, sy); g.stroke();
    for (let i = 0; i < 4; i++) { const t = i / 3, x = cx + hr * (0.42 + 0.34 * t), y = sy + h * (0.21 - 0.01 * t); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.004, y + h * 0.035); g.stroke(); }
    // 金鈴釦
    for (const k of [0.42, 0.75]) {
      const x = cx, y = by - br + br * 2 * k * 0.72 + br * 0.15, r = w * 0.042;
      const bg = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); bg.addColorStop(0, '#fff2b0'); bg.addColorStop(0.55, '#f2b52a'); bg.addColorStop(1, '#9a5f08');
      g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  });
}

/** 鳥居頂積雪（橫條＋四團雪丘，下緣淡藍陰影），w:h = 4:1；GL 版拉伸貼在門頂 */
export function snowcap(W = 256) {
  return mk(W, W / 4, (g, w, h) => {
    const sg = g.createLinearGradient(0, 0, 0, h); sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.7, '#eef5ff'); sg.addColorStop(1, '#c9d8ee');
    g.fillStyle = sg; g.beginPath(); g.roundRect(0, h * 0.42, w, h * 0.5, h * 0.22);
    for (let q = 0; q < 4; q++) { const dx = (w * (q + 0.5)) / 4; g.moveTo(dx + w * 0.11, h * 0.5); g.ellipse(dx, h * 0.5, w * 0.11, h * 0.42, 0, Math.PI, 0); }
    g.fill();
  });
}

/**
 * 異獸與首領戴聖誕帽的位置（聖誕祭）。每隻的頭不一定在圖框正上方，逐隻對位：
 * [帽子中心 x（圖框寬的比例）, 帽沿 y（從圖框頂往下的比例）, 帽高（圖框高的比例）, 傾斜（弧度）]；null = 不戴。
 * 對位檢查：node tools/shot_hats.mjs（全部異獸＋首領戴帽的對照表）。
 */
const HAT_DEF = [0.5, 0.14, 0.3, 0.12];
export const HAT_FIT = {
  e_rat: [0.45, 0.33, 0.25, 0.1], e_toad: [0.55, 0.32, 0.25, 0.12], e_toadling: [0.55, 0.13, 0.28, 0.12], e_sprite: [0.47, 0.42, 0.24, -0.1],
  e_wolf: [0.4, 0.25, 0.25, 0.12], e_bat: [0.5, 0.2, 0.3, 0.1], e_guanguan: [0.22, 0.16, 0.25, -0.15], e_mukui: [0.5, 0.2, 0.25, 0.1],
  e_tiangou: [0.52, 0.35, 0.25, 0.12], e_ghost: [0.52, 0.2, 0.28, 0.12], e_golem: [0.5, 0.15, 0.25, 0.08], e_qinyuan: [0.3, 0.5, 0.25, -0.2],
  e_huoshu: [0.45, 0.35, 0.25, 0.1], e_imp: [0.45, 0.33, 0.25, 0.12], e_wisp: [0.48, 0.33, 0.22, 0.15], e_tortoise: [0.33, 0.28, 0.25, -0.15],
  e_jiao: [0.75, 0.3, 0.22, 0.15], e_ao: [0.5, 0.2, 0.25, 0.1], e_chiru: [0.42, 0.22, 0.28, 0.1], e_lizard: [0.45, 0.22, 0.25, 0.1],
  e_raven: [0.28, 0.3, 0.24, -0.15], e_shade: [0.5, 0.2, 0.27, 0.1], e_xuanbao: [0.4, 0.28, 0.24, 0.1], e_bonelord: [0.5, 0.17, 0.25, 0.1],
  e_tulou: [0.28, 0.36, 0.24, -0.15], e_zhukui: [0.5, 0.17, 0.3, 0.1], e_zheng: [0.47, 0.25, 0.25, 0.12], e_riwu: [0.45, 0.35, 0.22, 0.1],
  e_wenyao: [0.35, 0.22, 0.25, -0.1], e_leigu: [0.45, 0.2, 0.25, 0.1], e_henggong: [0.45, 0.15, 0.28, 0.1], e_feiyi: [0.42, 0.1, 0.24, 0.1],
  e_gudiao: [0.4, 0.12, 0.25, 0.1], e_zhujian: [0.3, 0.15, 0.25, -0.1], e_sentinel: [0.5, 0.22, 0.24, 0.1], e_kaiming: [0.5, 0.2, 0.24, 0.1],
  e_yingzhao: [0.45, 0.3, 0.23, 0.1], e_fuyou: [0.5, 0.32, 0.2, 0.1], e_fuyouzi: [0.5, 0.12, 0.25, 0.1], e_dangkang: [0.3, 0.35, 0.24, -0.1],
  e_wuwei: [0.35, 0.2, 0.26, -0.1], e_tubo: [0.5, 0.22, 0.22, 0.1], e_taichu: [0.52, 0.42, 0.22, 0.1], e_shiling: [0.48, 0.28, 0.24, 0.1],
  e_wangxi: [0.45, 0.3, 0.26, 0.1], e_fengxi: [0.5, 0.2, 0.24, 0.1], e_luwu: [0.4, 0.18, 0.24, -0.1], e_taowu: [0.55, 0.2, 0.24, 0.1],
  e_bifang: [0.47, 0.2, 0.2, 0.1], e_xiangliu: [0.5, 0.15, 0.22, 0.1], e_hundun: [0.42, 0.15, 0.25, -0.1], e_qiongqi: [0.42, 0.5, 0.2, -0.1],
  e_taotie: [0.5, 0.27, 0.22, 0.1], e_jiuying: [0.5, 0.15, 0.22, 0.1], e_zhulong: [0.5, 0.27, 0.24, 0.1], e_jiufeng: [0.5, 0.25, 0.2, 0.1],
  e_kui: [0.75, 0.2, 0.22, 0.15], e_dafeng: [0.48, 0.3, 0.2, 0.1], e_gonggong: [0.35, 0.22, 0.2, -0.1], e_jin: [0.4, 0.25, 0.22, -0.1],
  e_jinwu: [0.35, 0.3, 0.2, -0.1], e_kunpeng: [0.5, 0.35, 0.22, 0.1], e_siying: [0.45, 0.17, 0.24, 0.1], e_xiushe: [0.4, 0.13, 0.22, -0.1],
  e_zaochi: [0.47, 0.22, 0.24, 0.1],
};
export const hatFit = name => (name in HAT_FIT ? HAT_FIT[name] : HAT_DEF);
/** 依精靈圖的繪製位置（中心 x、底 y、高 h、圖框寬高比 ar）算帽子：回傳 [中心 x, 底 y, 帽高, 傾斜] 或 null */
export function hatPlace(name, x, yb, h, ar) {
  const f = hatFit(name); if (!f) return null;
  const w = h * ar, hh = f[2] * h;
  return [x - w / 2 + f[0] * w, yb - h + f[1] * h + hh * 0.12, hh, f[3]];
}
