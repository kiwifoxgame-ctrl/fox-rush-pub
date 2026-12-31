// 仙狐疾行 規則引擎：純邏輯、固定步長、可在 Node 直接跑（測試與平衡模擬都用這份）。
// 座標：x 左右（路寬 ±ROAD）、z 往前。隊伍自動前進，玩家只決定 x。

export const ROAD = 3;
export const SPEED = 13;
export const DT = 1 / 60;
export const MAX_COUNT = 9999;
export const SHOT_RANGE = 22;
export const BOSS_DIST = 12;
export const SIM_VER = 23;

export const WEAPONS = {
  fire:    { dmg: 1.0,  cd: 0.30, spd: 38, pierce: 1, aoe: 0,   fan: 0 },
  frost:   { dmg: 0.72, cd: 0.21, spd: 34, pierce: 1, aoe: 0,   fan: 0.13 },
  arrow:   { dmg: 0.62, cd: 0.30, spd: 48, pierce: 3, aoe: 0,   fan: 0 },
  thunder: { dmg: 2.2,  cd: 0.80, spd: 34, pierce: 1, aoe: 1.5, fan: 0 },
  // home：每秒往最近目標橫移的量；wide：加寬的命中範圍；chain：彈到旁邊一隻的傷害比例；wave：左右擺盪的幅度
  sword:   { dmg: 0.85, cd: 0.30, spd: 40, pierce: 1, aoe: 0,   fan: 0, home: 9 },
  quake:   { dmg: 0.8,  cd: 0.42, spd: 26, pierce: 99, aoe: 0,  fan: 0, wide: 0.9, range: 14 },
  wisp:    { dmg: 0.9,  cd: 0.30, spd: 36, pierce: 1, aoe: 0,   fan: 0, chain: 0.6 },
  petal:   { dmg: 0.62, cd: 0.26, spd: 30, pierce: 2, aoe: 0,   fan: 0, wave: 1.1 },
};
export const WEAPON_IDS = Object.keys(WEAPONS);
export const MAX_WLV = 6;
// 武器覺醒：升到 MAX_WLV 時，傷害再 ×AWAKEN.dmg、貫穿 +AWAKEN.pierce、子彈變大發金光（第 5 輪）
export const AWAKEN = { dmg: 1.15, pierce: 1 };
// 聖誕祭福燈：活動期間每關三盞浮在路上，射破掉靈玉（不擋路、不扣分身；只給靈玉，不影響輸贏）
export const LAMP = { segs: [1, 4, 7], hp: 0.35, gold: 3, goldHp: 1.6 };
// 聖誕夜金福燈（第 17 輪）：12/24–25（createRun 的 opt.eve）中間那盞（第 4 段）變金福燈：靈玉 ×gold、血 ×goldHp。不多抽亂數、位置不變
// 靈泉（第 6 輪）：第 3 關起，第 3、5、9 段中間（和福燈的 1、4、7 段錯開）某一條道上有一汪靈泉，走進去分身 +gift（gift ≈ 預期分身 × k）
export const SPRING = { from: 3, segs: [3, 5, 9], k: 0.15, min: 2, flow: 8, flowK: 1.6, flowW: 0.3 };
// 流泉（第 14 輪）：第 flow 關起，第二汪（第 5 段）在三條道間左右流動，分身多 flowK 倍；x 只看和隊伍的距離 d（規則、機器人、畫面共用）
// 機緣門（第 16 輪）：第 6 關起每關一道、第 12 關起兩道門藏住數字；好門加成，壞門照舊
// 半掩門（第 17 輪）：第 12 關起的第二道機緣門露出符號（＋／×／−／÷）只藏數字（g.half）；加成照舊、不多抽亂數
// 護身靈符（第 27 輪）：第 from 關起每關一枚（第 two 關起兩枚）浮在第 6、10 段中間某條道上，走過去撿到 = 護盾 +1（擋掉下一次損失，最多疊 max 層；滿了改給靈玉）。
// 用另一條亂數，關卡排法與 est 不變；機器人會去撿
export const CHARM = { from: 5, two: 14, segs: [6, 10], max: 2, jade: 6 };
// 首領破綻（第 29 輪）：閃過一道瞄準隊伍的落雷（事件 dodge）後 t 秒，首領受到的傷害 ×k；再閃過一道重新計時
// 第 30 輪：閃過狐火旋風（一定是衝著隊伍那條道來的）也開破綻；兩道交叉的旋風同時過去只算一次
export const OPEN = { t: 3, k: 1.3 };
export const FATE = { from: 6, two: 12, add: 1.6 };
// 金睛精怪（第 18 輪）：第 7 關起每關兩隻（第 15 關起三隻）異獸血較厚、打倒給大量靈玉；用另一條亂數挑，關卡排法與 est 不變
export const ELITE = { from: 7, more: 15, hp: 1.8, jade: 5, size: 1.3, call: 10, callJade: 0.4, fury: 1.3, furyT: 6, ward: 9, wardK: 0.6, shock: 0.35 };   // fury：打倒精怪後 furyT 秒火力 ×fury（金睛加持，第 20 輪）
// 精怪領陣（第 19 輪）：第 call 關起，首領喚妖群的每一排小妖有一隻是金睛精怪（血 ×hp、打倒給精怪靈玉，強度項 ×callJade），用招式那條亂數挑、不多抽
// 金睛護陣（第 22 輪）：第 ward 關起，路上的精怪活著時，同一排的異獸（genLevel 標 e.ward，createRun 連到 e.lead）受到的傷害 ×wardK；
// 精怪倒下（射倒或撞上）護陣就破（事件 ward）。不多抽亂數；首領喚來的精怪沒有護陣。
export const flowX = (e, d) => 2 * Math.sin(e.ph + d * SPRING.flowW);
// 首領招式（第 7 輪）：第 4 關起，首領出手時招式和普通落雷交替，一開場（first 秒）就先出招。sweep 連環雷＝三條道照順序落雷（gap 秒一道）；
// orb 滾地妖珠＝沿著道滾過來（第 10 關起兩顆），射破給靈玉、撞上損失 loss。拖過 rage 秒後只剩全場攻擊。
// call 喚妖群（第 11 輪）＝從首領身前喚出一排小妖（本場景的異獸），留一條空道，跟妖珠一樣朝隊伍走來；射倒算擊殺給靈玉，撞上照剩餘血量扣分身（每隻 callPow × 分身數）。
// 第 10 關起後面再跟第二排（空道換一條）。
// gale 狐火旋風（第 13 輪）＝從別條道捲過來、離隊伍 galeAt 時橫移（galeSlide 距離內滑完）到「出招當下玩家那條道」，射不破只能閃；
// 第 10 關起兩道旋風交叉換道（一道從玩家那條滑出去），剩下第三條是安全道。撞上損失 galeLoss。
export const BOSS_MOVES = ['orb', 'call', 'gale', 'sweep'];   // 照 (關卡−1)%4 取：4 連環雷、5 妖珠、6 喚妖群、7 旋風
export const MOVE = { from: 4, both: 13, first: 1.3, gap: 0.5, orbSpd: 5.5, orbHp: 0.05, orbLoss: 0.18, rage: 24, rageUp: 0.1, rageGap: 1.4, callHp: 0.03, callPow: 0.08, callRow: 2.4, galeAt: 7.5, galeSlide: 3, galeLoss: 0.16 };
// 每日試煉（第 9 輪）的規則，只在 createRun(level, { trial }) 時生效，一般關卡完全不變：
// horde 獸潮＝每群異獸後面再跟一群；swift 疾風＝跑得更快、靈玉更多；tide 泉湧＝每段都有靈泉但異獸與首領更硬（第 25 輪：hp 1.3→1.5、首領 ×1.3；原本站定一條道第 6–10 關有五成勝率）；lone 孤膽＝分身少、武器高級，異獸與首領較硬（第 23 輪，反饋 #118：原本站著不動也常能過）；vault 寶庫＝滿路寶甕靈玉、首領更硬；
// ward 結界陣（第 12 輪）＝岩石／寶甕那段改成人數結界、武器段也一律是結界，大獎多半是乘法、門檻略低（need 倍率）
export const TRIAL_ROW = 1;   // 每日試煉：首領落雷連續命中時，每連中一道損失比例多一倍基數（25% → 50% → 75%…），閃過一道歸零（第 26 輪，反饋 #172）
export const TRIALS = ['horde', 'swift', 'tide', 'lone', 'vault', 'ward'];
export const TRIAL = { horde: { extra: 0.4 }, swift: { spd: 1.3, jade: 1.3 }, tide: { hp: 1.5, boss: 1.3 }, lone: { start: 0.4, wlv: 3, hp: 1.4, boss: 1.3 }, vault: { boss: 1.3 }, ward: { need: 0.85, mul: 0.75 } };
// 聖誕禮盒：聖誕祭期間的每日試煉，每隔一段路旁多一盒（打破加分身＋靈玉）
export const GIFTBOX = { hp: 0.3, k: 0.08, jade: 5 };
/** 這隻首領第 n 次出手用哪一招（null = 普通落雷） */
export function bossMove(level, n) {
  if (level < MOVE.from || n % 2 !== 1) return null;
  const i = level - 1 + (level >= MOVE.both ? (n - 1) / 2 : 0);   // 第 13 關起兩招輪流用
  return BOSS_MOVES[i % BOSS_MOVES.length];
}

export const HEROES = [
  { id: 'chili',     weapon: 'fire',    fox: 'fox_fire_0',    price: 0,    color: '#ff7a45' },
  { id: 'shuanghua', weapon: 'frost',   fox: 'fox_water_0',   price: 300,  color: '#69c0ff' },
  { id: 'yuxian',    weapon: 'arrow',   fox: 'fox_wood_0',    price: 800,  color: '#5fb8c9' },
  { id: 'xinglan',   weapon: 'thunder', fox: 'fox_thunder_0', price: 1500, color: '#a68be0' },
  { id: 'jinyao',    weapon: 'sword',   fox: 'fox_metal_0',   price: 2500, color: '#ffd666' },
  { id: 'xuanyue',   weapon: 'quake',   fox: 'fox_earth_0',   price: 3500, color: '#d4a373' },
  { id: 'zhuling',   weapon: 'wisp',    fox: 'fox_shadow_0',  price: 5000, color: '#ff8f5a' },
  { id: 'feiying',   weapon: 'petal',   fox: 'fox_fire_0',    price: 7000, color: '#e0526e', foxHue: 35 },   // 分身是把火狐轉成櫻色（YIQ 色相 +35°）
];
export const heroOf = id => HEROES.find(h => h.id === id) || HEROES[0];

export const UPGRADES = {
  start: { max: 20, base: 40, grow: 1.32 },  // 起始分身 +1
  power: { max: 20, base: 50, grow: 1.32 },  // 火力 +6%
  jade:  { max: 10, base: 60, grow: 1.45 },  // 靈玉 +8%
};
export const upCost = (id, lv) => Math.round(UPGRADES[id].base * Math.pow(UPGRADES[id].grow, lv) / 5) * 5;

export const THEMES = ['meadow', 'forest', 'snow', 'volcano', 'sea', 'moon', 'desert', 'swamp', 'kunlun', 'sky', 'nether', 'origin'];
export const themeOf = level => THEMES[Math.floor((level - 1) / 3) % THEMES.length];

export const FOES = {
  meadow:  ['e_rat', 'e_toad', 'e_toadling', 'e_sprite'],
  forest:  ['e_wolf', 'e_bat', 'e_guanguan', 'e_mukui'],
  snow:    ['e_tiangou', 'e_ghost', 'e_golem', 'e_qinyuan'],
  volcano: ['e_huoshu', 'e_imp', 'e_wisp', 'e_tortoise'],
  sea:     ['e_jiao', 'e_ao', 'e_chiru', 'e_lizard'],
  moon:    ['e_raven', 'e_shade', 'e_xuanbao', 'e_bonelord'],
  desert:  ['e_tulou', 'e_zhukui', 'e_zheng', 'e_riwu'],
  swamp:   ['e_wenyao', 'e_leigu', 'e_henggong', 'e_feiyi'],
  kunlun:  ['e_gudiao', 'e_zhujian', 'e_sentinel', 'e_kaiming'],
  sky:     ['e_yingzhao', 'e_fuyou', 'e_fuyouzi', 'e_dangkang'],
  nether:  ['e_wuwei', 'e_tubo', 'e_ghost', 'e_shade'],
  origin:  ['e_taichu', 'e_shiling', 'e_wangxi', 'e_wisp'],
};
export const BOSSES = ['e_fengxi', 'e_luwu', 'e_taowu', 'e_bifang', 'e_xiangliu', 'e_hundun',
  'e_qiongqi', 'e_taotie', 'e_jiuying', 'e_zhulong', 'e_jiufeng', 'e_kui',
  'e_dafeng', 'e_gonggong', 'e_jin', 'e_jinwu', 'e_kunpeng', 'e_siying', 'e_xiushe', 'e_zaochi'];
export const bossSprite = level => BOSSES[(level - 1) % BOSSES.length];

export function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- 門 ----------
/** 門對人數的效果；武器類的門不改人數 */
export function applyOp(count, op, val) {
  let c = count;
  if (op === 'add') c = count + val;
  else if (op === 'sub') c = count - val;
  else if (op === 'mul') c = count * val;
  else if (op === 'div') c = Math.ceil(count / val);
  return Math.max(0, Math.min(MAX_COUNT, c));
}
/** 人數門檻沒過：被結界彈開，損失三成 */
export const repelLoss = count => Math.max(1, Math.floor(count * 0.3));
export const isGoodOp = op => op === 'add' || op === 'mul' || op === 'wpn' || op === 'lvl';

/** 走進這道門之後的結果（不改 state），測試與機器人共用。wpn = 手上的武器：武器門和手上同一把時改成武器 +1（反饋 #104，原本白走） */
export function gateResult(count, wlv, g, wpn) {
  if (g.need && count < g.need) return { count: count - repelLoss(count), wlv, repel: true };
  if (g.op === 'lvl') return wlv >= MAX_WLV ? { count, wlv, maxed: true } : { count, wlv: Math.min(MAX_WLV, wlv + g.val) };   // maxed：已覺醒，升不上去（反饋 #278：門上改寫「已覺醒」、不放升級音效）
  if (g.op === 'wpn') return g.val === wpn ? (wlv >= MAX_WLV ? { count, wlv, same: true, maxed: true } : { count, wlv: wlv + 1, same: true }) : { count, wlv };
  return { count: applyOp(count, g.op, g.val), wlv };
}

// ---------- 關卡生成 ----------
const SEG = 26;
// 關卡是照「預期玩家強度」出的：預期起始分身與火力隨關卡慢慢長，逼玩家回去強化
const expStart = level => 5 + Math.min(level - 1, 40) * 0.6;
// 反饋 #327：第 40 關以後原本完全不再變難（強化買滿每關都三星），改成之後每關異獸與首領再硬 POST.k（到第 POST.to 關為止）
// （異獸血量與撞上扣的分身都 ×postK）
export const POST = { from: 40, k: 0.01, to: 150 };
export const postK = level => 1 + Math.max(0, Math.min(level, POST.to) - POST.from) * POST.k;
const hardness = level => (1 + Math.min(level - 1, 40) * 0.028) * postK(level);
const wMul = wlv => 1 + 0.4 * (wlv - 1);

export function genLevel(level, opt = {}) {
  const r = rng32(opt.seed ?? level * 7919 + 13), T = opt.trial || '';
  const pick = arr => arr[Math.floor(r() * arr.length)];
  const rr = (a, b) => a + r() * (b - a);
  const ri = (a, b) => Math.floor(rr(a, b + 1));
  const theme = opt.theme || themeOf(level);
  const ents = [];
  let est = Math.round(expStart(level)); // 走得好的話大約有幾隻
  let estW = 1;                          // 走得好的話武器幾級
  const segs = 10 + Math.min(level, 14);
  const cap = 50 + Math.min(level, 40) * 14;   // 超過這個數就不再給乘法，數字才不會爆
  const H = hardness(level);

  const addV = () => Math.max(3, Math.round(rr(0.35, 0.9) * Math.min(est, 60) + rr(2, 6)));
  const subV = () => Math.max(2, Math.round(rr(0.2, 0.45) * est));
  const mk = (op, val, need) => ({ op, val, need: need || 0 });
  const good = () => (r() < 0.3 && est < cap ? mk('mul', r() < 0.2 && level > 2 ? 3 : 2) : mk('add', addV()));
  const bad = () => (r() < 0.35 && est > 6 ? mk('div', r() < 0.25 ? 3 : 2) : mk('sub', subV()));
  const bestCount = gs => Math.max(...gs.map(g => gateResult(est, 1, g).count));

  function gateRow(z, kind) {
    let gs;
    if (kind === 'easy') gs = [good(), r() < 0.5 ? bad() : mk('add', Math.max(1, Math.round(addV() * 0.3)))];
    else if (kind === 'tricky' && est >= cap) gs = [mk('add', addV()), r() < 0.5 ? bad() : mk('add', Math.round(addV() * 0.4))];
    else if (kind === 'tricky') {
      // 加法和乘法哪個好要看現在幾隻
      const m = r() < 0.25 && level > 3 ? 3 : 2;
      const a = Math.max(2, Math.round(est * (m - 1) * rr(0.55, 1.6)));
      gs = [mk('add', a), mk('mul', m)];
    } else if (kind === 'bad') gs = [mk('sub', subV()), mk('div', r() < 0.3 ? 3 : 2)];
    else if (kind === 'weapon') {
      const w = mk('wpn', pick(WEAPON_IDS));
      gs = [r() < 0.6 ? mk('lvl', 1) : w, r() < 0.5 ? w : mk('add', addV())];
      if (gs[0] === gs[1]) gs[1] = mk('lvl', 1);
    } else if (kind === 'thr') {
      // 人數門檻：夠多才拿得到大獎，不夠會被彈開
      const need = Math.max(4, Math.round(est * rr(0.7, 1.0) * (T === 'ward' ? TRIAL.ward.need : 1)));
      const prize = r() < (T === 'ward' ? TRIAL.ward.mul : 0.5) && est < cap ? mk('mul', level > 4 && r() < 0.3 ? 3 : 2, need) : mk('lvl', 1, need);
      gs = [prize, mk('add', Math.max(2, Math.round(addV() * 0.5)))];
    }
    if (level >= 4 && r() < 0.35 && kind !== 'thr') gs.push(r() < 0.5 ? bad() : good());
    for (let i = gs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [gs[i], gs[j]] = [gs[j], gs[i]]; }
    const w = 2 * ROAD / gs.length;
    gs.forEach((g, i) => { g.x0 = -ROAD + i * w; g.x1 = g.x0 + w; });
    ents.push({ k: 'gate', z, gates: gs, used: false });
    const b = bestCount(gs);
    if (b <= est && gs.some(g => g.op === 'lvl')) estW = Math.min(MAX_WLV, estW + 1);
    else est = Math.max(1, b);
  }

  const foeHp = T === 'tide' ? TRIAL.tide.hp : T === 'lone' ? TRIAL.lone.hp : 1;
  function foeRow(z, k = 1) {
    const total = Math.max(2, Math.round(est * rr(0.45, 0.95) * k));
    const full = r() < 0.45;                    // 整條路都是，躲不掉
    const n = full ? ri(3, 5) : ri(1, 3);
    const side = r() < 0.5 ? -1 : 1;
    const sprite = pick(FOES[theme]);
    for (let i = 0; i < n; i++) {
      const x = full ? -ROAD + 0.7 + (2 * ROAD - 1.4) * (n === 1 ? 0.5 : i / (n - 1))
        : side * (0.6 + i * 1.05);
      const pow = Math.max(1, Math.round(total / n * postK(level)));
      const hp = pow / postK(level) * 2.3 * H * wMul(estW) * Math.pow(est, -0.15) * 1.6 * foeHp;
      ents.push({ k: 'foe', z: z + (i % 2) * 1.4, x, hp, hpMax: hp, pow, r: 0.55, sprite, dead: false });
    }
    est = Math.max(1, Math.round(est - total * (full ? 0.22 : 0.05)));
  }

  function rockRow(z) {
    const gap = ri(0, 2);                       // 哪一條留空
    for (let i = 0; i < 3; i++) {
      const x = -2 + i * 2;
      if (i === gap) { for (let j = 0; j < 4; j++) ents.push({ k: 'jade', z: z - 4 + j * 2.6, x, v: 2 + Math.floor(level / 4), got: false }); }
      else if (r() < 0.8) ents.push({ k: 'rock', z, x, r: 0.75, hit: false });
    }
  }

  function urnRow(z) {
    const x = rr(-2, 2);
    const gift = Math.max(3, Math.round(est * rr(0.25, 0.5)));
    const hp = Math.max(6, Math.pow(est, 0.85) * 3.33 * wMul(estW) * rr(0.45, 0.75));
    ents.push({ k: 'urn', z, x, hp, hpMax: hp, gift, r: 0.6, dead: false });
    est += Math.round(gift * 0.7);
    for (let j = 0; j < 3; j++) ents.push({ k: 'jade', z: z + 5 + j * 2.4, x: -x, v: 2 + Math.floor(level / 4), got: false });
  }

  let z = 30;
  const lamps = [], springs = [], boxes = [];
  for (let i = 0; i < segs; i++, z += SEG) {
    if (opt.xmas && LAMP.segs.includes(i)) lamps.push({ z: z + SEG / 2, est, estW, gold: !!opt.eve && i === LAMP.segs[1] });
    if (T === 'tide' || (level >= SPRING.from && SPRING.segs.includes(i))) springs.push({ z: z + SEG / 2, est });
    if (T && opt.xmas && i % 2 === 0) boxes.push({ z: z + 17, est, estW });
    const m = i % 6;
    if (i === 0) gateRow(z, 'easy');
    else if (level === 1) { m % 2 ? foeRow(z) : gateRow(z, i < 5 ? 'easy' : 'tricky'); }
    else if (m === 1 || m === 4) { foeRow(z); if (T === 'horde') foeRow(z + 9, TRIAL.horde.extra); }
    else if (m === 2) gateRow(z, r() < 0.5 ? 'tricky' : 'easy');
    else if (m === 3 && T === 'vault') { urnRow(z - 4); urnRow(z + 8); }
    else if (m === 3 && T === 'ward') gateRow(z, 'thr');
    else if (m === 3) (r() < 0.5 ? rockRow : urnRow)(z);
    else if (m === 5) gateRow(z, level >= 2 && (r() < 0.55 || T === 'ward') ? 'thr' : 'weapon');
    else gateRow(z, r() < 0.2 && level > 2 ? 'bad' : r() < 0.5 ? 'weapon' : 'easy');
  }
  // 靈泉也用另一條亂數（原本關卡排法不變）
  const rs = rng32(level * 15485863 + 29);
  springs.forEach((W, j) => {
    const x = -2 + Math.floor(rs() * 3) * 2, flow = level >= SPRING.flow && j === 1;   // 流泉不多抽亂數，其他靈泉位置不變
    const e = { k: 'spring', z: W.z, x, gift: Math.max(SPRING.min, Math.round(W.est * SPRING.k * (flow ? SPRING.flowK : 1))), got: false };
    if (flow) { e.flow = true; e.ph = (level * 1.7 + 0.6) % (Math.PI * 2); e.x = flowX(e, e.z); }
    ents.push(e); W.x = e.x;
  });
  // 反饋 #182：每日試煉「泉湧」每一段中間都有靈泉，靈符／福燈抽到同一條道會疊在一起 → 換到下一條道（不多抽亂數；一般關卡段落本來就錯開，不受影響）
  const clearLane = (x, z, list) => { const hit = v => list.some(W => Math.abs(W.z - z) < 3 && Math.abs(W.x - v) < 1.2); for (let i = 0; i < 3; i++) { const v = ((x + 2) / 2 + i) % 3 * 2 - 2; if (!hit(v)) return v; } return x; };
  // 福燈另外用一條亂數，不影響原本關卡的排法
  const rl = rng32(level * 104729 + 7);
  for (const L of lamps) {
    const hp = Math.max(4, Math.pow(L.est, 0.85) * 3.33 * wMul(L.estW) * LAMP.hp) * (L.gold ? LAMP.goldHp : 1);
    const e = { k: 'lamp', z: L.z, x: clearLane(-2 + Math.floor(rl() * 3) * 2, L.z, springs), hp, hpMax: hp, r: 0.6, v: (6 + level) * (L.gold ? LAMP.gold : 1), dead: false };
    if (L.gold) e.gold = true;
    ents.push(e);
  }
  // 護身靈符：再一條亂數
  if (level >= CHARM.from) {
    const rc = rng32(level * 86028121 + 41);
    CHARM.segs.slice(0, level >= CHARM.two ? 2 : 1).forEach(i => { if (i < segs) ents.push({ k: 'charm', z: 30 + i * SEG + SEG / 2, x: clearLane(-2 + Math.floor(rc() * 3) * 2, 30 + i * SEG + SEG / 2, springs), v: CHARM.jade + level, got: false }); });
  }
  // 機緣門：再一條亂數挑門（關卡排法、est 都不變）。同排一定留一道看得見的好門
  if (level >= FATE.from) {
    const rf = rng32(level * 49979687 + 3 + (opt.seed || 0));
    const rows = ents.filter(e => e.k === 'gate' && e.z > 30 && e.gates.length >= 2 && !e.gates.some(g => g.need)
      && e.gates.some(g => g.op === 'add' || g.op === 'mul' || g.op === 'sub' || g.op === 'div'));
    for (let n = level >= FATE.two ? 2 : 1; n > 0 && rows.length; n--) {
      const row = rows.splice(Math.floor(rf() * rows.length), 1)[0];
      const cand = row.gates.filter(g => ['add', 'mul', 'sub', 'div'].includes(g.op)
        && row.gates.some(o => o !== g && isGoodOp(o.op)));
      if (!cand.length) { n++; continue; }
      const g = cand[Math.floor(rf() * cand.length)];
      g.hide = true;
      if (n === 1 && level >= FATE.two) g.half = true;   // 第二道是半掩門：看得到符號
      if (g.op === 'add') g.val = Math.round(g.val * FATE.add);
      else if (g.op === 'mul') g.val = Math.min(3, g.val + 1);
    }
  }
  // 金睛精怪：再一條亂數挑異獸（關卡排法、est 不變），同一排最多一隻
  if (level >= ELITE.from) {
    const re = rng32(level * 2654435 + 17 + (opt.seed || 0));
    const foes = ents.filter(e => e.k === 'foe' && e.z > 50);
    for (let n = level >= ELITE.more ? 3 : 2; n > 0 && foes.length; n--) {
      const e = foes[Math.floor(re() * foes.length)];
      e.elite = true; e.hp *= ELITE.hp; e.hpMax = e.hp;
      for (let i = foes.length - 1; i >= 0; i--) if (Math.abs(foes[i].z - e.z) < 3) { if (level >= ELITE.ward && foes[i] !== e) foes[i].ward = true; foes.splice(i, 1); }
    }
  }
  // 聖誕禮盒：再一條亂數
  const rb = rng32((opt.seed || 0) + 7331);
  for (const B of boxes) {
    const hp = Math.max(4, Math.pow(B.est, 0.85) * 3.33 * wMul(B.estW) * GIFTBOX.hp);
    ents.push({ k: 'urn', box: true, z: B.z, x: -2 + Math.floor(rb() * 3) * 2, hp, hpMax: hp, gift: Math.max(1, Math.round(B.est * GIFTBOX.k)), v: GIFTBOX.jade + Math.floor(level / 3), r: 0.6, dead: false });
  }
  const length = z + 10;
  const bossHp = Math.pow(est, 0.85) * 3.33 * wMul(estW) * H * (7 + Math.min(level, 40) * 0.2) * postK(level) * (TRIAL[T]?.boss || 1);
  ents.sort((a, b) => a.z - b.z);
  return { level, theme, ents, length, est, boss: { hp: bossHp, sprite: bossSprite(level) } };
}

// ---------- 一局 ----------
export function createRun(level, opt = {}) {
  const hero = heroOf(opt.hero);
  const up = opt.up || {};
  let start = 5 + (up.start || 0);
  if (hero.id === 'chili') start += 2;
  const T = opt.trial || '';
  if (T === 'lone') start = Math.max(2, Math.round(start * TRIAL.lone.start));
  const lv = genLevel(level, { xmas: !!opt.xmas, eve: !!opt.xmas && !!opt.eve, trial: T, seed: opt.seed, theme: opt.theme });
  for (const e of lv.ents) if (e.ward) e.lead = lv.ents.find(o => o.elite && Math.abs(o.z - e.z) < 3);   // 金睛護陣：同排異獸連到那隻精怪
  // 反饋 #344：第一道門的減法不會一次扣光開局分身（每日試煉「孤膽」開局只有 5 隻，原本 −6 直接歸零）
  const g0 = lv.ents.find(e => e.k === 'gate');
  if (g0) for (const g of g0.gates) if (g.op === 'sub' && !g.need && g.val >= start) g.val = Math.max(1, Math.ceil(start / 2));
  return {
    level, trial: T, spd: SPEED * (T === 'swift' ? TRIAL.swift.spd : 1), theme: lv.theme, hero: hero.id, length: lv.length, par: lv.est,
    t: 0, z: 0, x: 0, count: start, peak: start,
    wpn: hero.weapon, wlv: (hero.id === 'xinglan' ? 2 : 1) + (T === 'lone' ? TRIAL.lone.wlv - 1 : 0), cd: 0.4, lamps: 0,
    powMul: 1 + 0.06 * (up.power || 0), jadeMul: (1 + 0.08 * (up.jade || 0)) * (hero.id === 'yuxian' ? 1.2 : 1) * (T === 'swift' ? TRIAL.swift.jade : 1),
    guard: hero.id === 'shuanghua' ? 0.75 : 1,
    bossMul: hero.id === 'jinyao' ? 1.25 : 1,          // 對首領的傷害
    bump: hero.id === 'xuanyue' ? 0.7 : 1,             // 撞上異獸、岩石的損失
    magnet: hero.id === 'zhuling' ? 3 : 0,             // 靈玉拾取範圍
    shield: hero.id === 'feiying' ? 1 : 0, volley: 0,  // 護盾：擋掉下一次損失（門的減除不算）
    ents: lv.ents, flows: lv.ents.filter(e => e.flow), wardSeen: !lv.ents.some(e => e.lead), head: 0, shots: [], jade: 0, kills: 0, fury: 0,
    phase: 'run', boss: { ...lv.boss, hpMax: lv.boss.hp, x: 0, z: lv.length, r: 1.5, t: 0, next: level >= MOVE.from ? MOVE.first : 2.2, tele: null, n: 0 },
    events: [],
  };
}

export const squadR = count => Math.min(0.35 + 0.15 * Math.sqrt(count), 1.5);
export const laneOf = x => (x < -1 ? 0 : x > 1 ? 2 : 1);
export const laneX = i => -2 + i * 2;

function lose(s, n, why, x, z) {
  n = Math.min(s.count, Math.max(0, Math.round(n)));
  if (!n) return;
  if (s.shield > 0 && why !== 'gate') { s.shield--; s.blocks = (s.blocks || 0) + 1; s.events.push({ e: 'shield', why, x: x ?? s.x, z: z ?? s.z }); return; }
  s.count -= n;
  if (why !== 'gate') s.hurt = (s.hurt || 0) + n;                 // 疾行錄「毫髮無傷」用：撞擊、首領、門檻彈開的損失（門的減除不算）
  s.events.push({ e: 'loss', n, why, x: x ?? s.x, z: z ?? s.z });
  if (s.count <= 0) { s.phase = 'lose'; s.events.push({ e: 'lose' }); }
}

/** 子彈打得到的東西：異獸、寶甕、福燈、首領的妖珠 */
const target = e => (e.k === 'foe' || e.k === 'orb' || e.k === 'urn' || e.k === 'lamp') && !e.dead;
/** 武器覺醒了沒（到最高等級） */
export const awakened = wlv => wlv >= MAX_WLV;

/** 這隻異獸現在有沒有被精怪的護陣罩著 */
export const warded = e => !!(e.lead && !e.lead.dead && !e.dead);
/** 精怪倒下：護陣破了（還活著的同排異獸才算） */
function wardBreak(s, e) {
  if (!e.elite || e.call) return;
  const pos = [];
  for (let i = s.head; i < s.ents.length && s.ents[i].z < e.z + 3; i++) { const o = s.ents[i]; if (o.lead === e && !o.dead) pos.push({ x: o.x, z: o.z }); }
  if (!pos.length) return;
  s.wards = (s.wards || 0) + 1;
  const ev = { e: 'ward', x: e.x, z: e.z, pos, shock: 0 }; s.events.push(ev);
  // 破陣餘震（第 24 輪）：護陣破的那一下，同排還活著的異獸各掉 shock × 血量上限（會打倒就算擊殺、照給靈玉）
  for (let i = s.head; i < s.ents.length && s.ents[i].z < e.z + 3; i++) { const o = s.ents[i]; if (o.lead === e && !o.dead) { damage(s, o, o.hpMax * ELITE.shock); ev.shock++; if (o.dead) s.shocks = (s.shocks || 0) + 1; } }
}

function damage(s, e, dmg, isBoss) {
  if (isBoss) {
    if (s.boss.hp <= 0) return;
    s.boss.hp -= dmg * s.bossMul * (s.boss.open > 0 ? OPEN.k : 1);   // 首領破綻（第 29 輪）
    if (s.boss.hp <= 0) {
      s.boss.hp = 0; s.phase = 'win'; s.kills++;
      s.jade += Math.round((10 + s.level * 6) * s.jadeMul);
      s.events.push({ e: 'bossdie', x: s.boss.x, z: s.boss.z }, { e: 'win' });
    }
    return;
  }
  if (e.dead) return;
  e.hp -= warded(e) ? dmg * ELITE.wardK : dmg;
  if (e.hp > 0) return;
  e.dead = true;
  if (e.k === 'lamp') {
    const j = Math.max(1, Math.round(e.v * s.jadeMul));
    s.jade += j; s.lamps++;
    s.events.push({ e: 'lamp', x: e.x, z: e.z, jade: j, gold: !!e.gold });
  } else if (e.k === 'orb') {
    const j = Math.max(1, Math.round(e.v * s.jadeMul));
    s.jade += j; s.orbs = (s.orbs || 0) + 1;
    s.events.push({ e: 'orbdie', x: e.x, z: e.z, jade: j });
  } else if (e.k === 'foe') {
    s.kills++;
    const j = Math.max(1, Math.round((e.elite ? e.pow * 0.25 * ELITE.jade * (e.call ? ELITE.callJade : 1) + 4 + s.level : e.pow * 0.25) * s.jadeMul));
    s.jade += j;
    if (e.elite) s.elites = (s.elites || 0) + 1;
    s.events.push({ e: 'kill', x: e.x, z: e.z, jade: j, elite: !!e.elite });
    wardBreak(s, e);
    if (e.elite) { s.fury = ELITE.furyT; s.furies = (s.furies || 0) + 1; s.events.push({ e: 'fury', x: e.x, z: e.z }); }   // 金睛加持：再打倒一隻就重新計時
  } else {
    s.count = Math.min(MAX_COUNT, s.count + e.gift);
    s.urns = (s.urns || 0) + 1;
    s.events.push({ e: 'urn', x: e.x, z: e.z, n: e.gift });
    if (e.box) {
      const j = Math.max(1, Math.round(e.v * s.jadeMul));
      s.jade += j; s.boxes = (s.boxes || 0) + 1;
      s.events.push({ e: 'giftbox', x: e.x, z: e.z, jade: j });
    }
  }
}

function fire(s) {
  const W = WEAPONS[s.wpn];
  const n = Math.max(1, Math.min(8, Math.ceil(Math.sqrt(s.count))));
  const aw = awakened(s.wlv);
  const fu = s.fury > 0;
  const total = W.dmg * wMul(s.wlv) * (aw ? AWAKEN.dmg : 1) * (fu ? ELITE.fury : 1) * s.powMul * Math.pow(s.count, 0.85);
  const R = squadR(s.count);
  s.volley++;
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0 : i / (n - 1) * 2 - 1;
    const b = { x: s.x + f * R * 0.8, z: s.z + 0.6, vx: f * W.fan * W.spd, spd: W.spd,
      dmg: total / n, pierce: W.pierce + (aw ? AWAKEN.pierce : 0), aoe: W.aoe, z0: s.z, w: s.wpn, aw, fu, hitIds: null };
    if (W.wave) { b.x0 = b.x; b.ph = (s.volley % 2 ? 0 : Math.PI) + i * 0.9; }
    s.shots.push(b);
  }
  s.events.push({ e: 'shot', w: s.wpn });
}

function stepShots(s) {
  const B = s.boss, out = [];
  for (const b of s.shots) {
    const W = WEAPONS[b.w], wide = W.wide || 0;
    b.z += b.spd * DT; b.x += b.vx * DT;
    if (W.wave) b.x = b.x0 + W.wave * Math.sin((b.z - b.z0) * 0.5 + b.ph);
    if (W.home) {
      // 飛劍：往前方最近的目標靠過去
      let tx = null;
      if (s.phase === 'boss') tx = B.x;
      else for (let i = s.head; i < s.ents.length && s.ents[i].z < b.z + 16; i++) {
        const e = s.ents[i];
        if (target(e) && e.z > b.z - 0.3 && (tx === null || Math.abs(e.x - b.x) < Math.abs(tx - b.x))) tx = e.x;
      }
      if (tx !== null) { const d = tx - b.x, m = W.home * DT; b.x += Math.abs(d) <= m ? d : Math.sign(d) * m; }
    }
    let alive = b.z - b.z0 < (W.range || SHOT_RANGE) && Math.abs(b.x) < ROAD + 1;
    for (let i = s.head; alive && i < s.ents.length; i++) {
      const e = s.ents[i];
      if (e.z > b.z + 1) break;
      if (!target(e)) continue;
      if (Math.abs(e.z - b.z) > 0.7 || Math.abs(e.x - b.x) > e.r + 0.15 + wide) continue;
      if (b.hitIds && b.hitIds.includes(e)) continue;
      if (b.aoe) {
        for (let j = s.head; j < s.ents.length && s.ents[j].z < b.z + b.aoe + 1; j++) {
          const o = s.ents[j];
          if (target(o) && Math.hypot(o.x - e.x, o.z - e.z) <= b.aoe) damage(s, o, b.dmg);
        }
        s.events.push({ e: 'boom', x: e.x, z: e.z });
      } else {
        damage(s, e, b.dmg);
        if (W.chain) {
          // 鬼火：彈到旁邊最近的一隻
          let o = null, od = 3.4;
          for (let j = s.head; j < s.ents.length && s.ents[j].z < e.z + 3.5; j++) {
            const c = s.ents[j];
            if (c === e || !target(c)) continue;
            const d = Math.hypot(c.x - e.x, c.z - e.z);
            if (d < od) { od = d; o = c; }
          }
          if (o) { s.events.push({ e: 'chain', x: e.x, z: e.z, x2: o.x, z2: o.z }); damage(s, o, b.dmg * W.chain); }
        }
      }
      s.events.push({ e: 'hit', x: e.x, z: e.z, w: b.w });
      if (--b.pierce <= 0) alive = false; else (b.hitIds || (b.hitIds = [])).push(e);
    }
    if (alive && s.phase === 'boss' && Math.abs(B.z - b.z) < 0.8 && Math.abs(B.x - b.x) < B.r + wide) {
      damage(s, null, b.dmg, true);
      s.events.push({ e: 'hit', x: b.x, z: b.z, w: b.w, boss: true });
      alive = false;
    }
    if (alive) out.push(b);
  }
  s.shots = out;
}

function stepBoss(s) {
  const B = s.boss;
  B.t += DT;
  B.x = 1.5 * Math.sin(B.t * 0.9);
  if (B.open > 0) B.open = Math.max(0, B.open - DT);
  for (const e of s.ents) {
    if (e.k === 'orb' || e.k === 'gale' || e.call) e.z -= MOVE.orbSpd * DT;   // 妖珠、旋風與喚出的小妖同速，ents 才維持照 z 排序；倒下的也照走（停在原地會擋住後面那隻的命中與碰撞判定，第 20 輪修正）
    if (e.k === 'gale' && !e.dead) {   // 旋風：離隊伍 galeAt 起，在 galeSlide 距離內從起點道滑到目標道
      const f = Math.max(0, Math.min(1, (MOVE.galeAt - (e.z - s.z)) / MOVE.galeSlide));
      e.x = e.x0 + (e.tx - e.x0) * (f * f * (3 - 2 * f));
      if (!e.passed && e.z < s.z - 0.8) {
        e.passed = true; s.gales = (s.gales || 0) + 1;
        if (B.galeHit !== e.vol && !(B.open >= OPEN.t)) { s.opens = (s.opens || 0) + 1; s.events.push({ e: 'open', x: B.x, z: B.z, gale: true }); }   // 第 30 輪：閃過旋風也開破綻
        if (B.galeHit !== e.vol) B.open = OPEN.t;   // 同一招的另一道旋風打中了就不算
      }   // 閃過一道旋風（疾行錄「破風」）
    }
    // 第 31 輪：讓過瞄準隊伍的妖珠（沒射破、沒被撞）、鑽過喚妖群的空道（那一排還有小妖活著、沒撞上）也開破綻
    if ((e.k === 'orb' ? e.aim : e.call) && !e.dead && !e.passed && e.z < s.z - 0.8) {
      e.passed = true;
      const id = e.k === 'orb' ? e.vol : e.rowId, hitId = e.k === 'orb' ? B.orbHit : B.callHit;
      if (hitId !== id && B.passId !== (e.k === 'orb' ? 'o' : 'c') + id) {   // 同一排兩隻小妖同時過去只算一次；同一招撞上了就不算
        B.passId = (e.k === 'orb' ? 'o' : 'c') + id; B.open = OPEN.t; s.opens = (s.opens || 0) + 1;
        s.events.push({ e: 'open', x: B.x, z: B.z, [e.k === 'orb' ? 'orb' : 'call']: true });
      }
    }
  }
  if (B.tele) {
    // parts：還沒落下的雷，照時間先後；普通落雷只有一段，連環雷三段
    for (const p of B.tele.parts) p.t -= DT;
    while (B.tele && B.tele.parts[0].t <= 0) {
      const { lanes, aim } = B.tele.parts.shift();
      s.events.push({ e: 'strike', lanes });
      // 每日試煉（第 26 輪，反饋 #172）：連續挨雷越打越痛（每連中一道 +TRIAL_ROW），閃過一道就歸零；一般關卡不變
      // 第 27 輪（反饋 #176）：拖太久的全場落雷躲不掉，不算連中、也不加重（連中數照舊留著，不歸零）
      const all = lanes.length === 3, hit = lanes.includes(laneOf(s.x)), row = s.trial && !all ? B.row || 0 : 0;
      // 反饋 #329：全場落雷（拖過 MOVE.rage 秒）一道比一道重（25%、35%、45%…，每道 +MOVE.rageUp）、間隔縮成 MOVE.rageGap 秒，打不贏的局不用乾等半分鐘
      // （#176 的「不算每日試煉的連中」照舊）
      const rg = all && B.raged ? (B.rageN = (B.rageN || 0) + 1) : 0;
      const frac = rg ? 0.25 + MOVE.rageUp * (rg - 1) : (B.tele.move ? 0.2 : 0.25) * (1 + TRIAL_ROW * row);
      if (hit) lose(s, Math.max(2, s.count * Math.min(1, frac)) * s.guard, 'boss');
      if (hit && row && s.phase !== 'lose') s.events.push({ e: 'rowhit', n: row + 1 });
      if (s.trial && !all) B.row = hit ? row + 1 : 0;
      if (aim && !hit) { s.dodges = (s.dodges || 0) + 1; B.open = OPEN.t; s.opens = (s.opens || 0) + 1; s.events.push({ e: 'dodge' }, { e: 'open', x: B.x, z: B.z }); }   // 落雷瞄準時在那條道、落下時已經閃開（疾行錄「避雷」）
      if (!B.tele.parts.length) B.tele = null;
    }
  } else if (B.t >= B.next) {
    B.n++;
    const rage = B.t > MOVE.rage;                       // 拖太久：全場都打，保證會結束
    if (rage && !B.raged) { B.raged = true; s.events.push({ e: 'rage' }); }   // 第一次全場落雷前提示一次（第 27 輪，反饋 #176）
    const r = rng32(s.level * 131 + B.n * 17)();
    const move = rage ? null : bossMove(s.level, B.n);
    const wait = Math.max(1.7, 2.7 - s.level * 0.04);
    if (move === 'sweep') {
      // 從離玩家近的那一側開始掃：退到遠的一側，等前面落完再換回來
      const order = s.x <= 0 ? [0, 1, 2] : [2, 1, 0];
      B.tele = { move, parts: order.map((l, i) => ({ lanes: [l], aim: l === laneOf(s.x), t: 1.1 + i * MOVE.gap, t0: 1.1 + i * MOVE.gap })) };
      B.next = B.t + wait + 2 * MOVE.gap;
      s.events.push({ e: 'move', move, x: B.x, z: B.z }, { e: 'tele', lanes: order });
      return;
    }
    if (move === 'orb') {
      const l0 = laneOf(s.x), ls = [l0];
      if (s.level >= 10) ls.push((l0 + 1 + Math.floor(r * 2)) % 3);
      const hp = B.hpMax * MOVE.orbHp;
      for (const l of ls) s.ents.push({ k: 'orb', z: B.z - 1.2, x: laneX(l), hp, hpMax: hp, r: 0.7, v: 4 + Math.floor(s.level / 2), dead: false, vol: B.n, aim: l === l0 });
      B.next = B.t + wait + 0.6;
      s.events.push({ e: 'move', move, x: B.x, z: B.z });
      return;
    }
    if (move === 'gale') {
      const l0 = laneOf(s.x), a = (l0 + 1 + Math.floor(r * 2)) % 3;   // a：第一道旋風的起點道（不是玩家那條）
      const pairs = [[a, l0]];
      if (s.level >= 10) pairs.push([l0, a]);                         // 交叉換道，第三條是安全道
      for (const [from, to] of pairs) s.ents.push({ k: 'gale', z: B.z - 1.2, x: laneX(from), x0: laneX(from), tx: laneX(to), r: 0.75, dead: false, vol: B.n });
      B.next = B.t + wait + 0.6;
      s.events.push({ e: 'move', move, x: B.x, z: B.z });
      return;
    }
    if (move === 'call') {
      const rows = s.level >= 10 ? 2 : 1, safe0 = Math.floor(r * 3), pos = [];
      const hp = B.hpMax * MOVE.callHp, pow = Math.max(2, Math.round(s.count * MOVE.callPow));
      const sprite = FOES[s.theme][s.level % FOES[s.theme].length];
      for (let row = 0; row < rows; row++) {
        const safe = (safe0 + row) % 3;
        const lead = s.level >= ELITE.call ? (r * 6 + row) % 2 < 1 ? 0 : 1 : -1;   // 精怪領陣：這排兩隻小妖中第幾隻是精怪
        let idx = 0;
        for (let l = 0; l < 3; l++) {
          if (l === safe) continue;
          const el = idx++ === lead;
          const e = { k: 'foe', call: true, z: B.z - 1.2 + row * MOVE.callRow, x: laneX(l), hp: el ? hp * ELITE.hp : hp, hpMax: el ? hp * ELITE.hp : hp, pow, r: 0.55, sprite, dead: false, rowId: B.n * 10 + row };
          if (el) e.elite = true;
          s.ents.push(e); pos.push({ x: e.x, z: e.z, elite: el });
        }
      }
      B.next = B.t + wait + 0.4 * rows;
      s.events.push({ e: 'move', move, x: B.x, z: B.z }, { e: 'call', pos });
      return;
    }
    let lanes;
    if (rage) lanes = [0, 1, 2];
    else if (s.level >= 5 && B.n % 4 === 0) { const safe = Math.floor(r * 3); lanes = [0, 1, 2].filter(i => i !== safe); }
    else lanes = [B.n % 2 || s.trial ? laneOf(s.x) : Math.floor(r * 3)];   // 每日試煉（第 26 輪，反饋 #172）：單道落雷每一道都瞄準隊伍所在的道，站著不動會一直挨打
    B.tele = { move: null, parts: [{ lanes, aim: !rage && lanes.includes(laneOf(s.x)), t: 1.1, t0: 1.1 }] };
    B.next = B.t + (rage ? Math.min(wait, MOVE.rageGap) : wait);
    s.events.push({ e: 'tele', lanes });
  }
}

/** 前進一格（1/60 秒）。targetX：玩家想去的 x */
export function step(s, targetX) {
  if (s.phase === 'win' || s.phase === 'lose') return s;
  s.t += DT;
  const lim = ROAD - 0.35;
  const tx = Math.max(-lim, Math.min(lim, targetX));
  const dx = tx - s.x, mv = 12 * DT;
  s.x += Math.abs(dx) <= mv ? dx : Math.sign(dx) * mv;

  const z0 = s.z;
  if (s.phase === 'run') {
    s.z += s.spd * DT;
    if (s.z >= s.length - BOSS_DIST) { s.z = s.length - BOSS_DIST; s.phase = 'boss'; s.events.push({ e: 'boss' }); }
  }
  for (const e of s.flows || []) if (!e.got) e.x = flowX(e, e.z - s.z);
  const R = squadR(s.count);
  for (let i = s.head; i < s.ents.length; i++) {
    const e = s.ents[i];
    if (e.z > s.z + 1.5) break;
    if (e.k === 'gate') {
      if (!e.used && z0 < e.z && s.z >= e.z) {
        e.used = true;
        const g = e.gates.find(g => s.x >= g.x0 && s.x <= g.x1) || e.gates[0];
        g.taken = true;
        const res = gateResult(s.count, s.wlv, g, s.wpn);
        const before = s.count;
        if (res.repel) lose(s, before - res.count, 'repel');
        else {
          if (g.op === 'wpn') s.wpn = g.val;
          if (awakened(res.wlv) && !awakened(s.wlv)) s.events.push({ e: 'awaken', w: s.wpn, x: s.x, z: s.z });
          s.wlv = res.wlv;
          if (res.count < before) lose(s, before - res.count, 'gate'); else s.count = res.count;
        }
        const good = !res.repel && res.count >= before;
        if (g.hide && good) s.fates = (s.fates || 0) + 1;   // 疾行錄「機緣」
        s.events.push({ e: 'gate', op: g.op, val: g.val, repel: !!res.repel, good, hide: !!g.hide, same: !!res.same, maxed: !!res.maxed, x: (g.x0 + g.x1) / 2, z: e.z });
      }
    } else if (e.k === 'foe') {
      if (!e.dead && Math.abs(e.z - s.z) < 0.7 && Math.abs(e.x - s.x) < e.r + R * (e.call ? 0.5 : 1)) {   // 喚出的小妖排成一排、只留一條道，判定放窄，大隊伍也鑽得過空道
        e.dead = true;
        wardBreak(s, e);
        if (e.call) s.boss.callHit = e.rowId;
        lose(s, Math.ceil(e.pow * e.hp / e.hpMax * s.bump), 'foe', e.x, e.z);
      }
    } else if (e.k === 'orb') {
      if (!e.dead && Math.abs(e.z - s.z) < 0.6 && Math.abs(e.x - s.x) < e.r + R * 0.4) {
        e.dead = true;
        s.boss.orbHit = e.vol;
        lose(s, Math.max(2, s.count * MOVE.orbLoss) * s.guard, 'orb', e.x, e.z);
      }
    } else if (e.k === 'gale') {
      if (!e.dead && Math.abs(e.z - s.z) < 0.6 && Math.abs(e.x - s.x) < e.r + R * 0.4) {
        e.dead = true;
        lose(s, Math.max(2, s.count * MOVE.galeLoss) * s.guard, 'gale', e.x, e.z);
        s.events.push({ e: 'galehit', x: e.x, z: e.z }); s.boss.galeHit = e.vol;
      }
    } else if (e.k === 'rock') {
      if (!e.hit && Math.abs(e.z - s.z) < 0.6 && Math.abs(e.x - s.x) < e.r + R * 0.6) {
        e.hit = true;
        lose(s, Math.max(1, s.count * 0.2 * s.bump), 'rock', e.x, e.z);
      }
    } else if (e.k === 'urn') {
      if (!e.dead && Math.abs(e.z - s.z) < 0.6 && Math.abs(e.x - s.x) < e.r + R) { e.dead = true; s.events.push({ e: 'urnmiss', x: e.x, z: e.z }); }
    } else if (e.k === 'spring') {
      if (!e.got && Math.abs(e.z - s.z) < 0.9 && Math.abs(e.x - s.x) < 0.75 + R * 0.4) {
        e.got = true; s.count += e.gift; s.springs = (s.springs || 0) + 1; if (e.flow) s.flowGot = (s.flowGot || 0) + 1;
        s.events.push({ e: 'spring', x: e.x, z: e.z, n: e.gift, flow: !!e.flow });
      }
    } else if (e.k === 'charm') {
      if (!e.got && Math.abs(e.z - s.z) < 0.9 && Math.abs(e.x - s.x) < 0.75 + R * 0.4) {
        e.got = true; s.charms = (s.charms || 0) + 1;
        const full = s.shield >= CHARM.max;   // 護盾滿了：改給靈玉
        if (full) s.jade += Math.max(1, Math.round(e.v * s.jadeMul)); else s.shield++;
        s.events.push({ e: 'charm', x: e.x, z: e.z, full, n: full ? Math.max(1, Math.round(e.v * s.jadeMul)) : s.shield });
      }
    } else if (e.k === 'jade') {
      if (!e.got && Math.abs(e.z - s.z) < 0.8 && Math.abs(e.x - s.x) < R + 0.6 + s.magnet) {
        e.got = true;
        const v = Math.max(1, Math.round(e.v * s.jadeMul));
        s.jade += v;
        s.events.push({ e: 'jade', x: e.x, z: e.z, n: v });
      }
    }
  }
  while (s.head < s.ents.length && s.ents[s.head].z < s.z - 3) s.head++;
  if (!s.wardSeen) for (let i = s.head; i < s.ents.length && s.ents[i].z < s.z + 20; i++) if (warded(s.ents[i])) { s.wardSeen = true; s.events.push({ e: 'wardsee', z: s.ents[i].z }); break; }   // 這局第一次遇到護陣：提示一次
  if (s.phase === 'lose') return s;

  if (s.fury > 0) s.fury = Math.max(0, s.fury - DT);
  s.cd -= DT;
  if (s.cd <= 0) { fire(s); s.cd += WEAPONS[s.wpn].cd; }
  stepShots(s);
  if (s.phase === 'boss') stepBoss(s);
  if (s.count > s.peak) s.peak = s.count;
  return s;
}

/** 結算：過關拿全部靈玉＋剩餘分身獎勵，失敗只留一半 */
export function settle(s) {
  const win = s.phase === 'win';
  const bonus = win ? Math.round(Math.min(s.count, 600) * 0.3 * s.jadeMul) : 0;
  const jade = win ? s.jade + bonus : Math.floor(s.jade / 2);
  const stars = !win ? 0 : s.count >= s.par * 0.5 ? 3 : s.count >= s.par * 0.2 ? 2 : 1;
  return { win, jade, picked: s.jade, bonus, stars, count: s.count, kills: s.kills, time: s.t };   // picked = 這局撿到的（失敗只帶回一半）
}

// ---------- 機器人（測試、平衡模擬、自動試玩） ----------
export function botTarget(s) {
  const R = squadR(s.count);
  if (s.phase === 'boss') {
    const B = s.boss;
    if (B.tele) {
      const safe = [0, 1, 2].filter(i => !B.tele.parts[0].lanes.includes(i));
      if (safe.length) return laneX(safe.reduce((a, b) => (Math.abs(laneX(b) - B.x) < Math.abs(laneX(a) - B.x) ? b : a)));
    }
    // 妖珠滾近了還沒射破就讓開
    // 喚出的小妖：快撞上還剩三成以上血也一樣讓開
    // 旋風射不破：看得到要滑去哪條道（tx），起點道與目標道都避開
    const orbs = s.ents.filter(e => (e.k === 'orb' || (e.call && e.hp > e.hpMax * 0.3) || e.k === 'gale') && !e.dead && e.z > s.z - 1 && e.z - s.z < (e.k === 'gale' ? 8 : 5));
    if (orbs.length) {
      const near = orbs.reduce((a, o) => Math.min(a, o.z), Infinity), front = orbs.filter(o => o.z < near + 1);   // 只躲最前面那一排
      const free = [0, 1, 2].filter(i => front.every(o => laneOf(o.x) !== i && (o.k !== 'gale' || laneOf(o.tx) !== i)));
      if (free.length) return laneX(free.reduce((a, b) => (Math.abs(laneX(b) - s.x) < Math.abs(laneX(a) - s.x) ? b : a)));
    }
    return B.x;
  }
  let gate = null, foe = null, rock = null, jade = null, urn = null, spring = null, charm = null;
  for (let i = s.head; i < s.ents.length; i++) {
    const e = s.ents[i], d = e.z - s.z;
    if (d < -0.5) continue;
    if (d > 26) break;
    if (e.k === 'gate' && !e.used && !gate) gate = e;
    else if (e.k === 'foe' && !e.dead && !foe) foe = e;
    else if (e.k === 'urn' && !e.dead && !urn) urn = e;
    else if (e.k === 'rock' && !e.hit && d < 9 && (!rock || Math.abs(e.x - s.x) < Math.abs(rock.x - s.x)) && (!rock || e.z === rock.z)) rock = e;
    else if (e.k === 'jade' && !e.got && !jade) jade = e;
    else if (e.k === 'spring' && !e.got && !spring) spring = e;
    else if (e.k === 'charm' && !e.got && !charm) charm = e;
  }
  if (rock) {
    const blocked = s.ents.filter(e => e.k === 'rock' && e.z === rock.z).map(e => laneOf(e.x));
    const free = [0, 1, 2].filter(i => !blocked.includes(i));
    if (free.length) return laneX(free.reduce((a, b) => (Math.abs(laneX(b) - s.x) < Math.abs(laneX(a) - s.x) ? b : a)));
  }
  const first = [gate, foe, urn, spring, charm, jade].filter(Boolean).sort((a, b) => a.z - b.z)[0];
  if (gate && (first === gate || gate.z - s.z < 7)) {
    let best = null, bv = -1;
    for (const g of gate.gates) {
      if (g.hide) continue;   // 機器人不猜機緣門
      const res = gateResult(s.count, s.wlv, g, s.wpn);
      let v = res.count * (1 + 0.4 * (res.wlv - 1)) / (1 + 0.4 * (s.wlv - 1));
      if (g.op === 'wpn' && !res.repel && !res.same) v = s.count * 1.02;   // 同一把武器 = 武器 +1，照上面的算法
      if (v > bv) { bv = v; best = g; }
    }
    return (best.x0 + best.x1) / 2;
  }
  if (first === foe) {
    // 快撞上還打不完、旁邊又有空位就閃
    const d = foe.z - s.z;
    if (d < 5 && foe.hp > foe.hpMax * 0.3) {
      const pack = s.ents.filter(e => e.k === 'foe' && !e.dead && Math.abs(e.z - foe.z) < 2);
      for (const x of [s.x, -2.4, 2.4, 0, -1.2, 1.2]) if (pack.every(e => Math.abs(e.x - x) > e.r + R + 0.1)) return x;
    }
    if (d < 1.2 && Math.abs(foe.x - s.x) > foe.r + R) return s.x;   // 已經並排、打不到了（例如撞破護陣後旁邊被餘震打殘的那隻）：不要橫著撞上去
    return warded(foe) ? foe.lead.x : foe.x;   // 有護陣：先打那隻精怪
  }
  if (first && first.flow) return flowX(first, 0);   // 流泉：走到泉上那一刻它會在哪
  if (first) return first.x;
  return s.x;
}

/** 整局跑完（policy 預設是機器人）；回傳結算 */
export function simulate(level, opt = {}, policy = botTarget) {
  const s = createRun(level, opt);
  let guard = 60 * 600;
  while (s.phase !== 'win' && s.phase !== 'lose' && guard-- > 0) { step(s, policy(s)); s.events.length = 0; }
  return { ...settle(s), state: s };
}
