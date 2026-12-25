// 主流程：主畫面 ↔ 一局 ↔ 結算，面板（角色／強化／設定／公告）。規則都在 core/rules.js。
import { createRun, step, settle, botTarget, DT, ROAD, HEROES, heroOf, UPGRADES, upCost, themeOf, WEAPONS, BOSS_DIST, MAX_WLV, ELITE } from './core/rules.js';
import { t, setLang, getLang, detectLang, LANGS, LANG_NAMES, pickLang } from './core/i18n.js';
import { NEWS, latestNewsId, unseenNews } from './core/news.js';
import { load, persist, buyUpgrade, buyHero, applyResult, SAVE_KEY } from './core/save.js';
import { FB_KINDS, FB_MAX, FB_COOLDOWN, platformTag, sendFeedback } from './core/feedback.js';
import { createCloud, check, KNOWN_ERRORS } from './core/account.js';
import { IS_APP, DEV, MOCK_PAY, TRIAL, PLAY_URL, SLOT, BRAND } from './core/platform.js';
import { applyGrant, noAds, startBonus, shopList, wantsInterstitial, ensureTrialCap, trialBlocks, AD_START_CLONES, AD_DOUBLE } from './core/shop.js';
import { createAds } from './core/ads.js';
import { createIap } from './core/iap.js';
import { View as View2D } from './view/render.js';
import { View as ViewGL, glSupported } from './view/render_gl.js';
import { xmasOn, eveOn, giftReady, claimGift, XMAS, dayKey } from './core/event.js';
import { featList, featState, readyCount, claimFeat, claimAll, featReached, recordRun } from './core/feats.js';
import { DAILY, dailyOf, dailyOpen, dailyLevel, dailyReady, claimDaily, dailyRun } from './core/daily.js';
import { TALE_JADE, taleList, taleOpen, taleRead, taleNew, taleCover, taleStage, taleText, readTale } from './core/tales.js';
import { lantern, hat } from './view/xmas.js';
import { Sound } from './view/audio.js';

const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const TEST = Q.has('test');                       // 自動測試：不彈公告、不放聲音
const store = (() => { try { localStorage.getItem('x'); return localStorage; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; } })();

const save = load(store);
if (!save.lang) save.lang = detectLang(navigator.language);
if (Q.get('lang')) save.lang = Q.get('lang');
setLang(save.lang);
const snd = new Sound();
snd.setMusicVol(TEST ? 0 : save.musicVol); snd.setSoundVol(TEST ? 0 : save.soundVol);
// 有 WebGL 就用 PixiJS 版（手機才跑得到 60fps），沒有才用 Canvas 2D；?gl=0 強制 2D。FPS 診斷模式可換渲染器，所以用 let
const USE_GL = glSupported() && !/[?&]gl=0\b/.test(location.search);
let view = USE_GL ? new ViewGL($('cv')) : new View2D($('cv'));
// 聖誕祭：本地時間 12/20–12/26 自動開；?xmas=1／?xmas=0 測試用強制開關
const XMAS_TEST = DEV ? Q.get('xmas') : null;   // ?xmas=1／0 只在本機開發有效（公開網頁照日期）
// 反饋 #112：頁面開著跨過午夜也要照當下日期開關（回主畫面、開一局、主畫面每分鐘各檢查一次），所以是 let
let fakeNow = null;                              // 本機測試：__fox.setNow('2026-12-24T00:00:05') 假裝現在幾點
const nowDate = () => (fakeNow ? new Date(fakeNow) : new Date());
let XMAS_ON = xmasOn(nowDate(), XMAS_TEST);
let EVE_ON = XMAS_ON && eveOn(nowDate(), XMAS_TEST);   // 聖誕夜 12/24–25：金福燈（第 17 輪）
const GIFT_ANY = XMAS_TEST === '1' || XMAS_TEST === 'eve';
view.setXmas(XMAS_ON);
/** 照現在的日期重算活動開關；有變回傳 true（一局打到一半不換，下一局才換）。
 *  反饋 #124：活動開關沒變但換了一天也回傳 true，主畫面的紅包與每日試煉才會跟著換日 */
let dayNow = dayKey(nowDate());
function syncEvent() {
  const x = xmasOn(nowDate(), XMAS_TEST), e = x && eveOn(nowDate(), XMAS_TEST), d = dayKey(nowDate()), newDay = d !== dayNow;
  dayNow = d;
  if (x === XMAS_ON && e === EVE_ON) return newDay;
  XMAS_ON = x; EVE_ON = e; xHome = null;
  view.setXmas(x); if (view !== mainView) mainView.setXmas(x);
  return true;
}
const cloud = createCloud({ store, base: window.FR_API || '', lang: getLang, slot: SLOT });
/** 試玩上限是否生效：白名單帳號（伺服器 TRIAL_FULL）不受限 */
const trialOn = () => TRIAL && !cloud.full;
const commit = () => { save.at = Date.now(); persist(store, save); cloud.touch(); };
/** 反饋 #77：同一個瀏覽器開兩個分頁，別的分頁存了比較新的進度就讀進來，免得這個分頁之後用舊進度蓋掉 */
function adoptNewer() {
  const d = load(store);
  if (d.at <= save.at) return;
  Object.assign(save, d);
  setLang(save.lang); snd.setMusicVol(TEST ? 0 : save.musicVol); snd.setSoundVol(TEST ? 0 : save.soundVol);
  if (mode !== 'home') return;
  refreshHome();
  // 開著的面板照新存檔重畫（靈玉、已買的東西）；輸入中的帳號／意見面板不動
  const p = $('panel'), has = q => modalOpen() && p.querySelector(q);
  if (has('[data-act="up"], .srow .chip.jade')) showUpgrades(); else if (has('[data-act="hero"], [data-act="buyhero"]')) showHeroes(); else if (has('.card.feat')) showFeats();
}
addEventListener('storage', e => { if (e.key === SAVE_KEY || e.key === null) adoptNewer(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { adoptNewer(); homeClock(); } });
// 雲端同步改到本機存檔：重新讀進來（每台裝置自己的語言與音量設定不動）
cloud.onChange = () => { Object.assign(save, load(store)); if (mode === 'home') { refreshHome(); if (acctView) showAccount(); } };

// 儲值與廣告（APP 才有；網頁試玩版不賣東西、不放廣告，?mockpay 是開發測試用）
function grant(id, orderId) {
  if (!applyGrant(save, id, orderId, HEROES.map(h => h.id))) return;
  commit(); snd.sfx('sfx_upgrade');
  if (orderId) toast(t('bought'));
  if (mode === 'home') { refreshHome(); if (shopOpen) showShop(); }
}
const ads = createAds({ noAds: () => noAds(save), onShow: () => snd.pauseMusic(true), onHide: () => snd.pauseMusic(false),
  onLoading: on => { $('adLoadingText').textContent = t('adLoading'); $('adLoadingCancel').textContent = t('cancel'); $('adLoading').classList.toggle('hidden', !on); } });
/** 獎勵廣告失敗的提示；玩家自己取消就不提示 */
const adFailMsg = () => ads.lastError === 'cancel' ? '' : t(ads.lastError === 'load' ? 'adLoadFail' : 'adFail');
const iap = createIap({ cloud, onGrant: grant, onError: e => toast(errText(e)) });
let shopOpen = false, adStartBonus = 0, lastRes = null;
if (TRIAL && !save.trialCap) { ensureTrialCap(save); commit(); }   // 試玩上限第一次生效：老玩家依目前進度往上調

let run = null, paused = false, bot = DEV && Q.has('bot'), targetX = 0, acc = 0, last = 0, selLevel = save.level, mode = 'home', endT = 0;
const keys = {};

// ---------- 主畫面 ----------
function showHome() {
  mode = 'home'; run = null; syncEvent();
  $('hud').classList.add('hidden'); $('home').classList.remove('hidden'); closeModal();
  snd.play('bgm_title');
  refreshHome();
  const news = unseenNews(save.newsSeen);
  if (news.length && !TEST) showNews(news);
}
function refreshHome() {
  document.documentElement.lang = getLang();
  document.title = t('title');
  selLevel = Math.max(1, Math.min(save.level, selLevel));
  $('homeTitle').textContent = t('title'); $('homeTag').textContent = t('tagline');
  $('homeJade').textContent = save.jade;
  $('homeHero').src = `img/hero_${save.hero}.png`;
  $('lvName').textContent = t('level', { n: selLevel });
  $('lvTheme').textContent = t('th_' + themeOf(selLevel));
  const st = save.stars[selLevel] || 0;
  $('lvStars').textContent = st ? '★'.repeat(st) + '☆'.repeat(3 - st) : '';
  $('lvPrev').disabled = selLevel <= 1; $('lvNext').disabled = selLevel >= save.level || (trialOn() && selLevel >= save.trialCap);
  $('btnShop').classList.toggle('hidden', !iap.available);
  const adB = $('btnAdStart');
  adB.classList.toggle('hidden', !ads.available);
  adB.disabled = adStartBonus > 0;
  adB.textContent = adStartBonus ? t('adStartOn', { n: adStartBonus }) : t('adStart', { n: AD_START_CLONES }).replace('📺', noAds(save) ? '🎁' : '📺');
  const fr = readyCount(save);
  $('featBadge').textContent = fr; $('featBadge').classList.toggle('hidden', !fr); $('btnFeats').setAttribute('aria-label', t('feats'));
  refreshDaily();
  refreshTales();
  refreshXmas();
  $('btnPlay').textContent = t('play'); $('btnHeroes').textContent = t('heroes'); $('btnUp').textContent = t('upgrades');
}

// ---------- 每日試煉 ----------
let dailyCur = null;                                  // 這一局打的是哪一天的試煉（null = 一般關卡）；跨午夜也算開打那天的
const DAILY_TEST = DEV ? Q.get('day') : null;         // ?day=2026-12-28 本機測試指定日期
const today = () => dailyOf(DAILY_TEST ? new Date(DAILY_TEST + 'T12:00:00') : nowDate());
function refreshDaily() {
  const d = today(), b = $('btnDaily'), open = dailyOpen(save), ready = dailyReady(save, d.day);
  b.disabled = !open; b.classList.toggle('ready', ready);
  $('dailyName').textContent = t('daily'); $('dailyMod').textContent = open ? t('tr_' + d.mod) : '';
  $('dailySt').innerHTML = !open ? t('dailyLock', { n: DAILY.unlock }) : ready ? price('+' + DAILY.jade) : t('dailyDone');
}
function showDaily() {
  const d = today(), ready = dailyReady(save, d.day);
  openModal(`<h2>${t('daily')}</h2><div class="dban"><img src="img/${XMAS_ON ? 'daily_xmas' : 'daily'}.jpg" alt=""><b>${t('tr_' + d.mod)}</b></div>
    <p class="drule">${t('td_' + d.mod)}</p><p class="drule dboss">${t('dailyBoss')}</p>${XMAS_ON ? `<p class="drule yule">${t('dailyXmas')}</p>` : ''}
    <div class="rrow"><span>${t('level', { n: dailyLevel(save) })}</span><b>${t('th_' + d.theme)}</b></div>
    <div class="rrow"><span>${t('dailyPrize')}</span><b>${ready ? price('+' + DAILY.jade) : t('dailyDone')}</b></div>
    <p class="note dnote">${t('dailyIntro')}</p>
    <div class="foot"><button class="btn alt" data-act="close">${t('close')}</button><button class="btn" data-act="daily">${t('dailyGo')}</button></div>`);
}

// ---------- 行旅圖卷 ----------
const taleImg = id => `img/tale_${id}.jpg`;
function refreshTales() {
  const n = taleNew(save, XMAS_ON), src = taleImg(taleCover(save, XMAS_ON)), im = $('taleCover');
  $('talesName').textContent = t('talesBtn'); $('btnTales').setAttribute('aria-label', t('tales'));
  $('taleBadge').textContent = n; $('taleBadge').classList.toggle('hidden', !n);
  if (im.getAttribute('src') !== src) im.src = src;
}
function showTales(keepAt = 0) {
  openModal(`<h2>${t('tales')}</h2><p class="note center">${t('talesHint', { n: TALE_JADE })}</p><div class="list tgrid">` + taleList(save, XMAS_ON).map(id => {
    const land = id === 'xmas' ? t('taleYule') : t('th_' + id);
    if (!taleOpen(save, id, XMAS_ON)) return `<div class="tcard lock"><b>${land}</b><span>${t('dailyLock', { n: taleStage(id) })}</span></div>`;
    const fresh = !taleRead(save, id);
    return `<button class="tcard ${fresh ? 'new' : ''} ${id === 'xmas' ? 'yule' : ''}" data-act="tale" data-id="${id}"><img src="${taleImg(id)}" loading="lazy" alt="">
      <b>${land}</b><span>${taleText(id).title}</span>${fresh ? `<em>${t('talesNew')}</em>` : ''}</button>`;
  }).join('') + '</div>' + closeBtn());
  $('panel').querySelector('.list').scrollTop = keepAt;
}
let talesAt = 0;   // 從清單點進去、再回清單時停在原處
function showTale(id) {
  const list = $('panel').querySelector('.tgrid'); if (list) talesAt = list.scrollTop;
  const got = readTale(save, id, XMAS_ON);
  if (got) { commit(); refreshHome(); snd.sfx('sfx_coin'); toast(t('taleGot', { n: got })); }
  const open = taleList(save, XMAS_ON).filter(x => taleOpen(save, x, XMAS_ON)), i = open.indexOf(id), x = taleText(id);
  const nav = (j, s, name) => `<button class="round" data-act="tale" data-id="${open[j] || ''}" aria-label="${name}" ${open[j] ? '' : 'disabled'}>${s}</button>`;
  openModal(`<div class="tale"><div class="tpic"><img src="${taleImg(id)}" alt=""></div>
    <h2>${x.title}</h2><p class="tland">${id === 'xmas' ? t('taleYule') : t('th_' + id)}</p>${x.body.map(p => `<p class="tp">${p}</p>`).join('')}</div>
    <div class="foot tnav">${nav(i - 1, '◀', 'previous')}<button class="btn alt" data-act="tales">${t('back')}</button>${nav(i + 1, '▶', 'next')}</div>`);
}

// ---------- 聖誕祭主畫面：橫幅＋每日紅包、雪與燈籠串、狐仙戴紅帽 ----------
let xHome = null;
function refreshXmas() {
  $('home').classList.toggle('yule', XMAS_ON);   // 雪夜背景圖
  $('xmasBox').classList.toggle('hidden', !XMAS_ON); $('xmasCv').classList.toggle('hidden', !XMAS_ON); $('homeHat').classList.toggle('hidden', !XMAS_ON);
  if (!XMAS_ON) return;
  if (!xHome) { xHome = { lan: lantern(96), glan: EVE_ON ? lantern(96, true) : null, hat: hat(160) }; $('homeHat').src = xHome.hat.toDataURL(); }
  $('xmasTitle').textContent = t(EVE_ON ? 'xmasEve' : 'xmasTitle');
  $('xmasBox').classList.toggle('eve', EVE_ON);
  const ready = giftReady(save, nowDate(), GIFT_ANY), b = $('btnGift');
  b.disabled = !ready; b.textContent = ready ? t('xmasGift', { n: XMAS.gift }) : t('xmasGot');
  placeHat();
}
// 各狐仙立繪的頭頂位置（圖寬、圖高的比例）與帽子大小
const HAT_AT = { chili: [0.52, 0.2, 0.26], shuanghua: [0.49, 0.22, 0.26], yuxian: [0.5, 0.21, 0.26], xinglan: [0.47, 0.14, 0.26],
  jinyao: [0.51, 0.18, 0.26], xuanyue: [0.5, 0.17, 0.26], zhuling: [0.48, 0.16, 0.26], feiying: [0.48, 0.15, 0.26] };
function placeHat() {
  const im = $('homeHero'), h = $('homeHat');
  if (!XMAS_ON || !im.complete || !im.naturalWidth) return;
  const [ax, ay, sz] = HAT_AT[save.hero] || [0.5, 0.15, 0.26];
  const w = im.offsetWidth * sz;
  h.style.visibility = im.offsetHeight < 80 ? 'hidden' : '';   // 橫式矮畫面立繪被擠得很小時不畫帽子
  h.style.width = w + 'px';
  h.style.left = (im.offsetLeft + im.offsetWidth * ax - w * 0.42) + 'px';
  h.style.top = (im.offsetTop + im.offsetHeight * ay - w * 0.9 * 0.8) + 'px';
}
$('homeHero').addEventListener('load', placeHat);
function drawXmasHome(now) {
  const cv = $('xmasCv'), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (!W || !H) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), T = now / 1000; g.clearRect(0, 0, W, H);
  // 燈籠串：一條紅繩從左上垂到右上，燈籠只掛在兩側（不擋標題），輕輕擺動
  const narrow = W / dpr < 600, us = narrow ? [0.36, 0.62] : [0.06, 0.17, 0.83, 0.94], n = us.length, y0 = H * 0.004, sag = H * 0.025, lh = Math.min(H * (narrow ? 0.068 : 0.085), 110 * dpr);   // 手機放在靈玉與設定鈕中間
  g.strokeStyle = '#b3141c'; g.lineWidth = 2.5 * dpr; g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0); g.stroke();
  for (let i = 0; i < n; i++) {
    const u = us[i], x = W * u, y = y0 + sag * 4 * u * (1 - u), sw = Math.sin(T * 1.3 + i * 1.7) * 0.07;
    const gl = g.createRadialGradient(x, y + lh * 0.45, 1, x, y + lh * 0.45, lh * 0.8);
    gl.addColorStop(0, 'rgba(255,170,80,.35)'); gl.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = gl; g.fillRect(x - lh, y - lh * 0.3, lh * 2, lh * 1.6);
    const L = xHome.glan && i % 2 ? xHome.glan : xHome.lan, w = lh * L.width / L.height;   // 聖誕夜紅金交錯
    g.save(); g.translate(x, y); g.rotate(sw); g.drawImage(L, -w / 2, 0, w, lh); g.restore();
  }
  // 雪
  g.fillStyle = '#fff';
  for (let i = 0; i < 70; i++) {
    const h1 = Math.sin(i * 127.1) * 43758.5453 % 1, h2 = Math.sin(i * 311.7) * 12543.13 % 1, sp = 0.5 + Math.abs(h2) * 0.8;
    const y = ((Math.abs(h1) + T * 0.05 * sp) % 1) * H, x = ((Math.abs(h2) + Math.sin(T * 0.6 + i) * 0.015) % 1) * W, r = (1 + Math.abs(h1 * 2.2)) * dpr;
    g.globalAlpha = 0.55 + 0.4 * Math.abs(h2); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
$('btnGift').onclick = () => {
  const n = claimGift(save, nowDate(), GIFT_ANY); if (!n) return;
  commit(); snd.sfx('sfx_coin'); toast(t('xmasThanks', { n })); refreshHome();
};

// ---------- 面板 ----------
function openModal(html) { pauseOpen = false; $('panel').innerHTML = html; $('panel').classList.toggle('xres', html.includes('class="xlan')); $('modal').classList.remove('hidden'); $('panel').scrollTop = 0; }
function closeModal() { $('modal').classList.add('hidden'); $('panel').innerHTML = ''; shopOpen = false; pauseOpen = false; }
const modalOpen = () => !$('modal').classList.contains('hidden');
let toastT = 0;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), 1400); }
const price = n => `<span class="price"><b class="ico-jade"></b>${n}</span>`;
const closeBtn = () => `<div class="foot"><button class="btn alt" data-act="close">${t('close')}</button></div>`;

function showHeroes() {
  const keep = modalOpen() && $('panel').querySelector('.list') ? $('panel').querySelector('.list').scrollTop : 0;  // 買完、換人後停在原處
  openModal(`<h2>${t('heroes')}</h2><div class="list">` + HEROES.map(h => {
    const own = save.heroes.includes(h.id), on = save.hero === h.id;
    return `<div class="card ${on ? 'on' : ''}"><img src="img/hero_${h.id}.png" alt="">
      <div class="info"><b>${t('h_' + h.id)}</b><span>${t('weapon')}：${t('w_' + h.weapon)}（${t('wd_' + h.weapon)}）</span><span>${t('p_' + h.id)}</span></div>
      ${on ? `<button class="btn small alt" disabled>${t('selected')}</button>`
        : own ? `<button class="btn small alt" data-act="hero" data-id="${h.id}">${t('select')}</button>`
        : `<button class="btn small" data-act="buyhero" data-id="${h.id}">${price(h.price)}</button>`}</div>`;
  }).join('') + '</div>' + closeBtn());
  $('panel').querySelector('.list').scrollTop = keep;
}
/** 疾行錄：里程碑清單，能領的排前面 */
function showFeats() {
  const old = modalOpen() && $('panel').querySelector('.list'), keep = old ? old.scrollTop : 0;
  const ready = readyCount(save);
  openModal(`<h2>${t('feats')}</h2><p class="note center">${t('featHint')}</p><div class="list">` + featList(save, XMAS_ON).map(f => {
    const x = featState(save, f), goal = x.goal || f.goals[f.goals.length - 1], cur = Math.min(x.cur, goal);
    return `<div class="card feat ${x.ready ? 'on' : ''} ${f.xmas ? 'yule' : ''}"><div class="seal t${x.tier}">${f.seal}</div>
      <div class="info"><b>${t('fn_' + f.id)}</b><span>${t('fd_' + f.id, { n: goal })}</span>
        <div class="fbar"><i style="width:${x.done ? 100 : Math.floor(cur / goal * 100)}%"></i></div></div>
      ${x.done ? `<span class="fst">${t('featDone')}</span>` : x.ready ? `<button class="btn small" data-act="feat" data-id="${f.id}">${price('+' + x.jade)}</button>`
        : `<div class="fst"><span>${cur}/${goal}</span>${price('+' + x.jade)}</div>`}</div>`;
  }).join('') + `</div><div class="foot"><button class="btn alt" data-act="close">${t('close')}</button>${ready ? `<button class="btn" data-act="featAll">${t('featAll')}</button>` : ''}</div>`);
  $('panel').querySelector('.list').scrollTop = keep;
}
function gotFeat(n) {
  if (!n) return;
  commit(); snd.sfx('sfx_coin'); toast(t('featGot', { n })); refreshHome(); showFeats();
}
function showUpgrades() {
  const per = { start: 1, power: 6, jade: 8 };
  openModal(`<h2>${t('upgrades')}</h2><div class="srow"><span></span><span class="chip jade"><b class="ico-jade"></b>${save.jade}</span></div>` + Object.keys(UPGRADES).map(id => {
    const lv = save.up[id], max = lv >= UPGRADES[id].max;
    return `<div class="card"><div class="info"><b>${t('u_' + id)}　${t('lv', { n: lv })}</b><span>${t('ud_' + id, { n: lv * per[id] })}${max ? '' : ' → ' + t('ud_' + id, { n: (lv + 1) * per[id] })}</span></div>
      ${max ? `<button class="btn small alt" disabled>${t('maxed')}</button>` : `<button class="btn small" data-act="up" data-id="${id}">${price(upCost(id, lv))}</button>`}</div>`;
  }).join('') + closeBtn());
}
function showShop() {
  const allHeroes = HEROES.every(h => save.heroes.includes(h.id));
  openModal(`<h2>${t('shop')}</h2>` + shopList(save).map(p => {
    const own = p.nc && (save.owned[p.id] || (p.id === 'allheroes' && allHeroes));
    const desc = p.id.startsWith('jade') ? t('pd_jade', { n: p.jade }) : t('pd_' + p.id);
    return `<div class="card"><div class="info"><b>${t('pn_' + p.id)}</b><span>${desc}</span></div>
      ${own ? `<button class="btn small alt" disabled>${t('owned')}</button>` : `<button class="btn small" data-act="iap" data-id="${p.id}">${esc(iap.prices[p.id] || 'NT$' + p.price)}</button>`}</div>`;
  }).join('') + `<p class="note">${t('shopNote')}</p><div class="foot"><button class="btn alt" data-act="restore">${t('restore')}</button><button class="btn alt" data-act="close">${t('close')}</button></div>`);
  shopOpen = true;
}
function showTrialEnd() {
  openModal(`<h2>${t('trialTitle')}</h2><p class="note">${t('trialBody', { n: save.trialCap })}</p>
    <div class="foot"><button class="btn alt" data-act="home">${t('home')}</button><a class="btn" href="${PLAY_URL}" target="_blank" rel="noopener">${t('trialGet')}</a></div>`);
}
function showRevive() {
  openModal(`<h2>${t('reviveTitle')}</h2><p class="note">${t('reviveAsk')}</p>
    <div class="foot"><button class="btn alt" data-act="giveup">${t('giveUp')}</button><button class="btn" data-act="revive">${noAds(save) ? t('revive').replace('📺', '🎁') : t('revive')}</button></div>`);
}
function doRevive() {
  run.revived = true;
  run.count = Math.max(10, Math.floor(run.peak * 0.4));
  run.phase = run.z >= run.length - BOSS_DIST ? 'boss' : 'run';
  endT = 0; closeModal();
  snd.play(run.phase === 'boss' ? 'bgm_boss' : 'bgm_battle');
}
/** 一局真的結束：結算、存檔、顯示結果 */
function finishRun(delay) {
  let res = settle(run);
  // 反饋 #31：公開網頁版用 __fox 機器人／快轉打的局只顯示結果，不給靈玉、不推進關卡（線上檢查仍可跑）
  if (run.assisted && !DEV) res = { ...res, jade: 0, picked: 0, bonus: 0, assisted: true };
  else {
    const had = featReached(save), tales = taleNew(save, XMAS_ON);
    if (dailyCur) {   // 試煉不推進關卡、不記星數；當天第一次通過給獎
      save.jade += res.jade; save.runs++;
      if (res.win) res.prize = claimDaily(save, dailyCur.day);
    } else applyResult(save, run.level, res);
    res.tale = taleNew(save, XMAS_ON) > tales;   // 走到新場景，圖卷多一張
    recordRun(save, run, XMAS_ON); commit();
    res.feats = featReached(save) - had;   // 這局新達成幾階
  }
  snd.play(''); snd.sfx(res.win ? 'sfx_win' : 'sfx_lose');
  const r = run;   // 反饋 #119：等結算的這段時間若已離開這一局（回主畫面再出發），舊結算不能蓋到新的一局上
  setTimeout(() => { if (run === r && mode === 'run') showResult(res); }, delay);
}
function showSettings() {
  openModal(`<h2>${t('settings')}</h2>
    <div class="srow"><span>${t('language')}</span><select id="selLang">${LANGS.map(l => `<option value="${l}" ${l === getLang() ? 'selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select></div>
    ${volRow('music', save.musicVol)}
    ${volRow('sound', save.soundVol)}
    <div class="srow"><span>${t('news')}</span><button class="btn small alt" data-act="news">▶</button></div>
    <div class="srow"><span>${t('account')}</span><button class="btn small alt" data-act="account">▶</button></div>
    <div class="srow"><span>${t('feedback')}</span><button class="btn small alt" data-act="feedback">▶</button></div>` + closeBtn());
  $('selLang').onchange = e => { save.lang = setLang(e.target.value); commit(); refreshHome(); showSettings(); };
  for (const k of ['music', 'sound']) {
    const el = $('vol_' + k), pct = $('volPct_' + k), key = k + 'Vol';
    const show = () => { el.style.setProperty('--p', el.value + '%'); pct.textContent = el.value + '%'; };
    show();
    // 拖動時即時套用（音樂馬上變大小聲），放開才存檔；音效放開時播一聲試聽
    el.oninput = () => { show(); save[key] = el.value / 100; if (k === 'music') snd.setMusicVol(TEST ? 0 : save[key]); else snd.setSoundVol(TEST ? 0 : save[key]); };
    el.onchange = () => { el.oninput(); commit(); if (k === 'sound') snd.sfx('sfx_coin'); };
  }
}
/** 音量拉桿（0–100%） */
const volRow = (k, v) => `<div class="srow vol"><span>${t(k)}</span>
  <input type="range" id="vol_${k}" min="0" max="100" step="5" value="${Math.round(v * 100)}" aria-label="${t(k)}"><b id="volPct_${k}"></b></div>`;
// ---------- 意見回饋 ----------
let fbKind = 'bug', fbText = '', fbBusy = false, fbLast = 0;
function showFeedback(msg = '', err = false) {
  const dis = fbBusy ? 'disabled' : '';
  openModal(`<h2>${t('feedback')}</h2>
    <div class="tabs fbkinds">${FB_KINDS.map(k => `<button class="${k === fbKind ? 'on' : ''}" data-act="fbKind" data-id="${k}" ${dis}>${t('fbKind_' + k)}</button>`).join('')}</div>
    <p class="note">${t('fbHint')}</p>
    <textarea id="fbText" class="fbtext" maxlength="${FB_MAX}" rows="6" ${dis}>${esc(fbText)}</textarea>
    <div class="fbcount"><span id="fbCnt">${fbText.length}/${FB_MAX}</span></div>
    <div class="msg ${err ? 'err' : ''}" id="fbMsg">${esc(msg)}</div>
    <div class="foot"><button class="btn alt" data-act="fbCancel" ${dis}>${t('fbCancel')}</button><button class="btn" data-act="fbSend" ${dis}>${t('fbSend')}</button></div>`);
  const ta = $('fbText');
  ta.oninput = () => { fbText = ta.value; $('fbCnt').textContent = fbText.length + '/' + FB_MAX; };
}
async function fbSubmit() {
  fbText = $('fbText').value;
  if (fbText.trim().length < 2) return showFeedback(t('fbShort'), true);
  if (Date.now() - fbLast < FB_COOLDOWN) return showFeedback(t('fbWait'), true);
  fbBusy = true; showFeedback();
  const r = await sendFeedback({ base: window.FR_API || '', kind: fbKind, text: fbText.trim(), version: 'n' + latestNewsId(),
    platform: platformTag({ isApp: IS_APP, ua: navigator.userAgent }), lang: getLang() });
  fbBusy = false;
  if (!modalOpen() || !$('fbText')) return;
  if (r === 'ok') { fbLast = Date.now(); fbText = ''; closeModal(); toast(t('fbThanks')); }
  else showFeedback(t(r === 'limit' ? 'fbLimit' : r === 'off' ? 'fbOff' : 'fbFail'), true);
}
function showNews(list) {
  openModal(`<h2>${t('news')}</h2><div class="news list">` + list.map(n =>
    `<h3>${pickLang(n.title)}<small>${n.date}</small></h3><ul>${pickLang(n.body).map(x => `<li>${x}</li>`).join('')}</ul>`).join('') +
    `</div><div class="foot"><button class="btn" data-act="newsok">${t('ok')}</button></div>`);
}
// ---------- 信箱帳號 ----------
let acctView = '', acctMsg = '', acctErr = false, acctBusy = false, acctEmail = '', acctAvail = null;
const errText = e => (KNOWN_ERRORS.includes(e?.message) ? t('e_' + e.message) : t('e_unknown', { code: e?.message || e }));
const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function cloudStatus() {
  if (cloud.status === 'syncing') return t('st_syncing');
  if (cloud.status === 'offline') return t('st_offline');
  if (cloud.status === 'error') return t('st_error');
  return cloud.lastSync ? t('st_ok', { time: new Date(cloud.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) }) : t('st_pending');
}
function showAccount(view) {
  if (view) { acctView = view; acctMsg = ''; acctErr = false; }
  if (!acctView) acctView = 'bind';
  if (cloud.signedIn) acctView = 'me';
  else if (acctView === 'me') acctView = 'bind';
  const v = acctView, dis = acctBusy ? 'disabled' : '';
  const msg = `<div class="msg ${acctErr ? 'err' : ''}" id="acctMsg">${esc(acctBusy ? t('working') : acctMsg)}</div>`;
  const inp = (id, key, type, extra = '') => `<label for="${id}">${t(key)}</label><input id="${id}" type="${type}" ${extra} ${dis}>`;
  const tabs = `<div class="tabs"><button class="${v.startsWith('bind') ? 'on' : ''}" data-act="acctTab" data-id="bind">${t('tabBind')}</button><button class="${v.startsWith('bind') ? '' : 'on'}" data-act="acctTab" data-id="login">${t('tabLogin')}</button></div>`;
  let body;
  if (v === 'me') body = `<p class="note">${esc(t('signedInAs', { email: cloud.email }))}</p><div class="srow"><span id="acctStatus">${cloudStatus()}</span><button class="btn small alt" data-act="acctSync" ${dis}>${t('syncNow')}</button></div>
      ${msg}<div class="foot"><button class="btn alt" data-act="acctLogout" ${dis}>${t('logout')}</button><button class="btn alt" data-act="close">${t('close')}</button></div>`;
  else {
    const off = acctAvail === false ? `<div class="msg err">${t('acctOff')}</div>` : '';
    const form = v === 'bind' ? inp('acEmail', 'email', 'email', 'autocomplete="email" inputmode="email"') + inp('acPw', 'password', 'password', 'autocomplete="new-password"') + `<button class="btn" data-act="acctGo" ${dis}>${t('sendCode')}</button>`
      : v === 'bindCode' ? `<p class="note">${esc(t('codeSent', { email: acctEmail }))}</p>` + inp('acCode', 'codeLabel', 'text', 'inputmode="numeric" maxlength="6" autocomplete="one-time-code"') + `<button class="btn" data-act="acctGo" ${dis}>${t('confirm')}</button><button class="link" data-act="acctTab" data-id="bind">${t('back')}</button>`
      : v === 'login' ? inp('acEmail', 'email', 'email', 'autocomplete="email" inputmode="email"') + inp('acPw', 'password', 'password', 'autocomplete="current-password"') + `<button class="btn" data-act="acctGo" ${dis}>${t('tabLogin')}</button><button class="link" data-act="acctTab" data-id="reset">${t('forgot')}</button>`
      : v === 'reset' ? inp('acEmail', 'email', 'email', 'autocomplete="email" inputmode="email"') + `<button class="btn" data-act="acctGo" ${dis}>${t('sendCode')}</button><button class="link" data-act="acctTab" data-id="login">${t('back')}</button>`
      : `<p class="note">${esc(t('codeSent', { email: acctEmail }))}</p>` + inp('acCode', 'codeLabel', 'text', 'inputmode="numeric" maxlength="6" autocomplete="one-time-code"') + inp('acPw', 'newPassword', 'password', 'autocomplete="new-password"') + `<button class="btn" data-act="acctGo" ${dis}>${t('confirm')}</button><button class="link" data-act="acctTab" data-id="login">${t('back')}</button>`;
    body = `<p class="note">${t('acctIntro')}</p>${off}${tabs}<div class="form">${form}</div>${msg}` + closeBtn();
  }
  const keep = {}; for (const id of ['acEmail', 'acPw', 'acCode']) if ($(id)) keep[id] = $(id).value;
  openModal(`<h2>${t('account')}</h2>` + body);
  for (const id in keep) if ($(id)) $(id).value = keep[id];
  if (acctAvail === null) cloud.available().then(a => { acctAvail = a; if (acctView && !a && modalOpen()) showAccount(); });
}
async function acctGo() {
  const val = id => ($(id) ? $(id).value : '');
  const v = acctView;
  acctMsg = ''; acctErr = false;
  try {
    // 先在本機檢查格式，再送出
    const email = v === 'bind' || v === 'login' || v === 'reset' ? check.email(val('acEmail')) : acctEmail;
    const pw = v === 'bind' || v === 'login' || v === 'resetCode' ? check.pw(val('acPw')) : '';
    const code = v === 'bindCode' || v === 'resetCode' ? check.code(val('acCode')) : '';
    acctBusy = true; showAccount();
    if (v === 'bind') { await cloud.bindRequest(email, pw); acctEmail = email; acctView = 'bindCode'; }
    else if (v === 'bindCode') await cloud.bindConfirm(code);
    else if (v === 'login') await cloud.login(email, pw);
    else if (v === 'reset') { await cloud.resetRequest(email); acctEmail = email; acctView = 'resetCode'; }
    else if (v === 'resetCode') await cloud.resetConfirm(email, code, pw);
    Object.assign(save, load(store)); refreshHome();
    if ((v === 'login' || v === 'resetCode') && cloud.switched) acctMsg = t('acctSwitched');   // 反饋 #140：換了帳號，說明上一個帳號的進度去哪了
  } catch (e) { acctMsg = errText(e); acctErr = true; snd.sfx('sfx_error'); }
  acctBusy = false;
  if (acctView && modalOpen()) showAccount();
}
const playing = () => mode === 'run' && run && (run.phase === 'run' || run.phase === 'boss');
let pauseOpen = false;   // 反饋 #78：Esc 只收暫停視窗，不會把結算視窗關掉
function showPause() {
  if (!playing()) return;   // 勝負已定、等結算的那一秒不能暫停
  paused = true;
  openModal(`<h2>${t('pause')}</h2><div class="foot" style="flex-direction:column"><button class="btn" data-act="resume">${t('resume')}</button><button class="btn alt" data-act="quit">${t('quit')}</button></div>`);
  pauseOpen = true;
}
/** 聖誕祭的結算面板：朱紅金框、兩角吊福字燈籠、橫幅（只動畫面） */
let xLanUrl = '';
function xmasResDeco() {
  if (!XMAS_ON) return '';
  if (!xLanUrl) xLanUrl = lantern(64).toDataURL();
  return `<img class="xlan l" src="${xLanUrl}" alt=""><img class="xlan r" src="${xLanUrl}" alt=""><div class="xribbon">${t('xmasTitle')}</div>`;
}
function showResult(res) {
  const lv = run.level; paused = false;
  lastRes = res;
  const dbl = ads.available && res.jade > 0 && !res.doubled
    ? `<div class="foot"><button class="btn small" data-act="adDouble">${noAds(save) ? t('adDouble').replace('📺', '🎁') : t('adDouble')}</button></div>` : '';
  openModal(`${xmasResDeco()}<h2>${t(res.win ? 'win' : 'lose')}</h2>
    ${res.win ? `<div class="stars">${'★'.repeat(res.stars)}<i>${'★'.repeat(3 - res.stars)}</i></div>` : ''}
    <div class="rrow"><span>${t('r_count')}</span><b>${res.count}</b></div>
    <div class="rrow"><span>${t('r_kills')}</span><b>${res.kills}</b></div>
    <div class="rrow"><span>${t('r_jade')}</span><b>${price('+' + res.jade)}</b></div>
    ${run.boxes ? `<div class="rrow"><span>${t('r_boxes')}</span><b>${run.boxes}</b></div>` : ''}
    ${res.prize ? `<div class="rrow"><span>${t('dailyWin')}</span><b>${price('+' + res.prize)}</b></div>` : ''}
    ${res.assisted ? `<div class="rnote assist">${t('r_assisted')}</div>` : ''}
    ${!res.win && res.picked > res.jade ? `<div class="rnote">${t('r_jadeHalf', { n: res.picked })}</div>` : ''}
    ${res.feats ? `<div class="rfeat">${t('featNew', { n: res.feats })}</div>` : ''}
    ${res.tale ? `<div class="rfeat">${t('taleUnlock')}</div>` : ''}
    ${dbl}
    ${res.win ? '' : `<div class="tip">${t('loseTip')}</div>`}
    <div class="foot"><button class="btn alt" data-act="home">${t('home')}</button>
    ${dailyCur ? `<button class="btn" data-act="daily">${t('retry')}</button></div>`
    : `<button class="btn" data-act="${res.win && !res.assisted ? 'next' : 'retry'}" data-lv="${res.win && !res.assisted ? lv + 1 : lv}">${t(res.win && !res.assisted ? 'next' : 'retry')}</button></div>`}`);
}

$('modal').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, id = b.dataset.id;
  snd.sfx('sfx_click');
  if (act === 'close') { acctView = ''; closeModal(); }
  else if (act === 'daily') startRun(dailyLevel(save), today());
  else if (act === 'tale') showTale(id);
  else if (act === 'tales') showTales(talesAt);
  else if (act === 'account') showAccount(cloud.signedIn ? 'me' : 'bind');
  else if (act === 'feat') gotFeat(claimFeat(save, id));
  else if (act === 'featAll') gotFeat(claimAll(save));
  else if (act === 'feedback') showFeedback();
  else if (act === 'fbKind') { fbText = $('fbText').value; fbKind = id; showFeedback(); }
  else if (act === 'fbSend') fbSubmit();
  else if (act === 'fbCancel') showSettings();
  else if (act === 'acctTab') showAccount(id);
  else if (act === 'acctGo') acctGo();
  else if (act === 'acctSync') { acctBusy = true; showAccount(); cloud.sync().then(() => { acctBusy = false; acctMsg = cloud.status === 'ok' ? '' : errText(new Error(cloud.lastError)); acctErr = cloud.status !== 'ok'; if (acctView && modalOpen()) showAccount(); }); }
  else if (act === 'acctLogout') { acctBusy = true; showAccount(); cloud.logout().then(() => { acctBusy = false; showAccount('login'); }); }
  else if (act === 'hero') { save.hero = id; commit(); refreshHome(); showHeroes(); }
  else if (act === 'buyhero') { if (buyHero(save, id)) { snd.sfx('sfx_upgrade'); commit(); refreshHome(); showHeroes(); } else { snd.sfx('sfx_error'); toast(t('noJade')); } }
  else if (act === 'up') { if (buyUpgrade(save, id)) { snd.sfx('sfx_upgrade'); commit(); refreshHome(); showUpgrades(); } else { snd.sfx('sfx_error'); toast(t('noJade')); } }
  else if (act === 'news') showNews([...NEWS].sort((a, b) => b.id - a.id));
  else if (act === 'newsok') { save.newsSeen = latestNewsId(); commit(); closeModal(); }
  else if (act === 'resume') { paused = false; closeModal(); }
  else if (act === 'quit' || act === 'home') { paused = false; selLevel = save.level; showHome(); }
  else if (act === 'next' && run && wantsInterstitial(save, run.level, true, ads.lastInterstitial, Date.now())) ads.interstitial().then(() => startRun(+b.dataset.lv));
  else if (act === 'next' || act === 'retry') startRun(+b.dataset.lv);
  else if (act === 'iap') { b.disabled = true; iap.buy(id).then(() => { if (shopOpen) showShop(); }); }
  else if (act === 'restore') iap.restore().then(n => { toast(t('restored', { n })); if (shopOpen) showShop(); });
  else if (act === 'revive') ads.rewarded().then(ok => {
    if (!run || mode !== 'run') return;
    if (ok) doRevive();
    else if (ads.lastError === 'closed') { toast(adFailMsg()); closeModal(); finishRun(300); }
    else if (adFailMsg()) toast(adFailMsg());   // 載入失敗／取消：留在復活視窗，可以再試或放棄
  });
  else if (act === 'giveup') { closeModal(); finishRun(200); }
  else if (act === 'adDouble') ads.rewarded().then(ok => {
    if (!ok) { if (adFailMsg()) toast(adFailMsg()); return; }
    if (!lastRes || lastRes.doubled) return;
    save.jade += lastRes.jade * (AD_DOUBLE - 1); lastRes.doubled = true; lastRes.jade *= AD_DOUBLE; commit();
    toast(t('adDoubled')); snd.sfx('sfx_coin'); if (run && mode === 'run') showResult(lastRes);
  });
});
$('btnPlay').onclick = () => { snd.sfx('sfx_click'); startRun(selLevel); };
$('btnDaily').onclick = () => { snd.sfx('sfx_click'); showDaily(); };
$('btnHeroes').onclick = () => { snd.sfx('sfx_click'); showHeroes(); };
$('btnUp').onclick = () => { snd.sfx('sfx_click'); showUpgrades(); };
$('btnTales').onclick = () => { snd.sfx('sfx_click'); showTales(); };
$('btnFeats').onclick = () => { snd.sfx('sfx_click'); showFeats(); };
$('btnSettings').onclick = () => { snd.sfx('sfx_click'); showSettings(); };
$('btnShop').onclick = () => { snd.sfx('sfx_click'); showShop(); };
$('btnAdStart').onclick = () => { snd.sfx('sfx_click'); ads.rewarded().then(ok => { if (ok) { adStartBonus = AD_START_CLONES; snd.sfx('sfx_coin'); } else if (adFailMsg()) toast(adFailMsg()); refreshHome(); }); };
$('adLoadingCancel').onclick = () => ads.cancelLoading();
$('lvPrev').onclick = () => { selLevel--; refreshHome(); };
$('lvNext').onclick = () => { selLevel++; refreshHome(); };
$('btnPause').onclick = () => { if (mode === 'run' && !paused && !modalOpen()) showPause(); };

// ---------- 一局 ----------
async function startRun(level, daily = null) {
  syncEvent();
  if (trialOn() && trialBlocks(save, level)) { if (mode === 'run') { mode = 'home'; run = null; $('hud').classList.add('hidden'); $('home').classList.remove('hidden'); refreshHome(); } showTrialEnd(); return; }
  closeModal(); $('loading').classList.remove('hidden', 'boot'); $('loadingText').textContent = t('loading');
  const s = daily ? dailyRun(save, daily, { xmas: XMAS_ON, eve: EVE_ON }) : createRun(level, { hero: save.hero, up: save.up, xmas: XMAS_ON, eve: EVE_ON });   // 聖誕祭期間路上多三盞福燈
  const extra = startBonus(save) + adStartBonus;   // 新手禮包永久 +5、看廣告換的這一局 +10
  if (extra) { s.count += extra; s.peak = s.count; }
  adStartBonus = 0;
  await view.load(s.theme);
  view.resize(); view.reset(s);
  run = s; targetX = 0; acc = 0; paused = false; endT = 0; mode = 'run'; dailyCur = daily; if (!daily) selLevel = level;
  $('loading').classList.add('hidden'); $('home').classList.add('hidden'); $('hud').classList.remove('hidden');
  $('hudLevel').textContent = daily ? t('tr_' + daily.mod) : t('level', { n: level });
  $('banner').classList.add('hidden');
  const hint = $('hint'); hint.textContent = daily ? t('td_' + daily.mod) : t('hint'); hint.classList.toggle('hidden', !daily && save.tut && level > 1);
  snd.play('bgm_battle');
  hudSh = -1; hud();
}
let hudKey = '', hudFu = 0, hudSh = -1;
function hud() {
  const k = run.jade + '|' + run.wpn + run.wlv + '|' + getLang();
  if (k !== hudKey) { hudKey = k; $('hudJade').textContent = run.jade; $('hudWpn').textContent = `${t('w_' + run.wpn)} ${run.wlv >= MAX_WLV ? t('awakenTag') : t('lv', { n: run.wlv })}`; }
  const fu = run.fury > 0 ? Math.ceil(run.fury) : 0;   // 金睛加持剩幾秒
  if (fu !== hudFu) { hudFu = fu; const c = $('hudFury'); c.classList.toggle('hidden', !fu); if (fu) c.textContent = t('furyTag', { n: fu, p: Math.round((ELITE.fury - 1) * 100) }); }
  const sh = run.phase === 'lose' ? 0 : run.shield | 0;   // 護盾層數（第 28 輪）
  if (sh !== hudSh) { hudSh = sh; const c = $('hudShield'); c.classList.toggle('hidden', !sh); if (sh) c.textContent = t('shieldTag', { n: sh }); }
  $('hudProg').style.width = Math.min(100, run.z / (run.length - 12) * 100).toFixed(1) + '%';
}
function banner(msg) { const b = $('banner'); b.textContent = msg; b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }

// 掉幀偵測：一局中累積約 2 秒低於 ~40fps 就降一級畫質（解析度、天氣粒子），記在本機
let slowT = 0;
function perf(dt) {
  if (dt > 0.025) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
  if (slowT > 2) { slowT = 0; view.degrade(); }
}
// 實機測試用的 FPS 顯示：網址加 ?fps，或 APP 用 build-app.ps1 -Fps 打包（config.js 的 FR_FPS）
const fpsEl = (window.FR_FPS || (DEV && /[?&]fps\b/.test(location.search)))   // 反饋 #50：公開網頁版不開診斷面板
 ? Object.assign(document.body.appendChild(document.createElement('div')), { id: 'fps' }) : null;
let fpsN = 0, fpsT = 0, fpsWorst = 0;
function fpsTick(dt) {
  fpsN++; fpsT += dt; fpsWorst = Math.max(fpsWorst, dt);
  if (fpsT >= 0.5) { fpsEl.textContent = `[${fpsMode}] ${FPS_MODES[fpsMode]} · ${Math.round(fpsN / fpsT)} fps · max ${Math.round(fpsWorst * 1000)}ms · ${view.W}×${view.H}`; fpsN = 0; fpsT = 0; fpsWorst = 0; }
}
// 診斷模式：點 FPS 字樣切換渲染器，實機比較（舊版 render_legacy.js 只有 build-app.ps1 -Fps 的 APP 會帶）。
// WebGL 已經佔用 #cv，Canvas 2D 版改畫在疊上去的 #cv2（不吃觸控，滑動照樣由 #cv 收）
const FPS_MODES = USE_GL ? ['WebGL', 'WebGL 低解析度', 'Canvas 2D'] : ['Canvas 2D', 'Canvas 2D 低解析度'];
if (window.FR_FPS) FPS_MODES.push('舊版 2D');   // 舊版渲染器只有 build-app.ps1 -Fps 打包的 APP 會帶
const mainView = view, mainBudget = view.budget;
let fpsMode = 0, alt = {}, cv2 = null;
async function altView(kind) {
  if (alt[kind]) return alt[kind];
  let c = $('cv');
  if (USE_GL) {
    if (!cv2) { cv2 = document.createElement('canvas'); cv2.id = 'cv2'; cv2.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none'; $('cv').after(cv2); }
    c = cv2;
  }
  const V = kind === 'legacy' ? (await import('./view/render_legacy.js')).View : View2D;
  return (alt[kind] = new V(c));
}
async function setFpsMode(i) {
  fpsMode = i % FPS_MODES.length;
  const name = FPS_MODES[fpsMode];
  mainView.budget = /低解析度/.test(name) ? 0.6e6 : mainBudget;
  let v = mainView;
  try {
    if (USE_GL && name === 'Canvas 2D') v = await altView('2d');
    else if (/舊版/.test(name)) v = await altView('legacy');
  } catch (e) { toast('沒有舊版渲染器（要用 build-app.ps1 -Fps 打包）'); fpsMode = 0; v = mainView; }
  if (v.setXmas) v.setXmas(XMAS_ON);
  if (run) await v.load(run.theme);
  v.resize(); if (run) v.reset(run);
  view = v;
  if (cv2) { const on = v !== mainView && USE_GL; cv2.style.display = on ? 'block' : 'none'; $('cv').style.opacity = on ? '0' : '1'; }
  fpsN = 0; fpsT = 0; fpsWorst = 0; fpsEl.textContent = `[${fpsMode}] ${name} …`;
}
if (fpsEl) fpsEl.onclick = () => setFpsMode(fpsMode + 1);
let evT = 0;
/** 主畫面每分鐘、回到分頁時：活動開關或日期變了就重畫主畫面；開著的每日試煉面板也換成新的一天（反饋 #124） */
function homeClock() {
  if (mode !== 'home' || !syncEvent()) return false;
  refreshHome();
  if (modalOpen() && $('panel').querySelector('.dban')) showDaily();
  return true;
}
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (mode === 'home' && now - evT > 60000) { evT = now; homeClock(); }
  if (mode === 'home' && XMAS_ON && xHome && !document.hidden) drawXmasHome(now);
  if (mode !== 'run' || !run) return;
  if (!paused && !TEST && !fpsEl && dt < 0.5) perf(dt);   // 很卡（每格 100ms 以上）也要能降畫質；診斷模式不自動降
  if (fpsEl && dt > 0) fpsTick(dt);
  if (!paused) {
    const kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
    if (kx) targetX = Math.max(-ROAD, Math.min(ROAD, targetX + kx * 10 * dt));
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (run.phase === 'run' || run.phase === 'boss') {
        if (bot && !DEV) run.assisted = true;
        step(run, bot ? botTarget(run) : targetX);
        if (run.events.length) {
          for (const e of run.events) {
            if (e.e === 'boss') { banner(t('bossWarn')); snd.play('bgm_boss'); const h = $('hint'); h.textContent = t('hintBoss'); h.classList.remove('hidden'); setTimeout(() => h.classList.add('hidden'), 3500); }
            if (e.e === 'move') $('banner').classList.add('hidden');   // 反饋 #125：首領出招時「首領來襲」橫幅還沒退，和招式名疊在一起 → 先收掉
            if (e.e === 'gate') { $('hint').classList.add('hidden'); if (!save.tut) { save.tut = true; commit(); } }
          }
          view.onEvents(run, run.events, n => snd.sfx(n));
          run.events.length = 0;
        }
      }
    }
    if ((run.phase === 'win' || run.phase === 'lose') && !endT) {
      endT = now;
      // 全滅：有廣告可看就先問要不要復活（每局一次），不要就照常結算
      if (run.phase === 'lose' && !run.revived && ads.available) { snd.play(''); snd.sfx('sfx_lose'); const r = run; setTimeout(() => { if (run === r && mode === 'run' && run.phase === 'lose') showRevive(); }, TEST ? 50 : 900); }
      else finishRun(TEST ? 50 : 1300);
    }
    hud();
  }
  view.draw(run, paused ? 0 : dt);
}

// ---------- 輸入 ----------
const cv = $('cv');
let drag = null;
// 反饋 #126：只跟第一根手指（記 pointerId）；第二指碰到畫面不換起點，放開第二指也不中斷拖曳
cv.addEventListener('pointerdown', e => { snd.unlock(); if (drag) return; drag = { id: e.pointerId, x: e.clientX, t: targetX }; try { cv.setPointerCapture?.(e.pointerId); } catch { /* 指標已經不在了 */ } });
cv.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id && run) targetX = Math.max(-ROAD, Math.min(ROAD, drag.t + (e.clientX - drag.x) * view.dpr / view.ppu0 * 1.25)); });
const dragEnd = e => { if (drag && e.pointerId === drag.id) drag = null; };
addEventListener('pointerup', dragEnd); addEventListener('pointercancel', dragEnd);
addEventListener('blur', () => { drag = null; });
addEventListener('pointerdown', () => snd.unlock(), { once: true });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && mode === 'home' && modalOpen()) { escPanel(); return; }
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) { if (e.key === 'Enter' && acctView && e.target instanceof HTMLInputElement) acctGo(); return; }
  keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
  if (e.key === 'Escape' || e.key === 'p') { if (mode === 'run' && !paused && !modalOpen()) showPause(); else if (paused && pauseOpen) { paused = false; closeModal(); } }
});
/** 反饋 #85：主畫面的面板按 Esc 等於按面板上「關閉／返回／確定」那顆（公告照樣記成看過；送出中的按鈕是 disabled，不會動） */
function escPanel() {
  const b = $('panel').querySelector('.foot [data-act="close"], .foot [data-act="fbCancel"], .foot [data-act="tales"], .foot [data-act="newsok"], .foot [data-act="home"]');
  if (b) b.click();
}
addEventListener('keyup', e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
addEventListener('resize', () => { view.resize(); placeHat(); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false;   // 反饋 #49：切走視窗收不到 keyup，按鍵狀態清掉
  if (!paused && !TEST && playing()) showPause(); });
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- 測試接口（只在本機開發；公開網頁版只留線上檢查要用的唯讀狀態與機器人快轉，不碰存檔、商店、雲端） ----------
const FOX_TEST = {
  save, get run() { return run; }, get mode() { return mode; }, view, WEAPONS, snd,
  start: lv => startRun(lv), startDaily: () => startRun(dailyLevel(save), today()), home: showHome, setBot: v => { bot = v; }, setTarget: x => { targetX = x; },
  commit, heroOf, cloud, ads, iap, grant, IS_APP, MOCK_PAY, TRIAL, get XMAS_ON() { return XMAS_ON; }, get EVE_ON() { return EVE_ON; },
  setNow: v => { fakeNow = v || null; }, syncEvent, adoptNewer, homeClock, get targetX() { return targetX; },
  /** 快轉 n 格（不等畫面），自動測試用 */
  ff(n, useBot = true) { for (let i = 0; i < n && run && (run.phase === 'run' || run.phase === 'boss'); i++) { step(run, useBot ? botTarget(run) : targetX); view.onEvents(run, run.events, () => {}); run.events.length = 0; } return run && run.phase; },
};
const markAssist = () => { if (run) run.assisted = true; };
window.__fox = DEV ? FOX_TEST : Object.freeze({ get mode() { return mode; },
  setBot(v) { if (v) markAssist(); bot = !!v; }, ff(n, useBot = true) { markAssist(); return FOX_TEST.ff(n, useBot); } });

// 啟動載入畫面：公司標誌＋免責聲明，至少顯示 1 秒（自動測試不等）
// 啟動品牌畫面只在 APP（或 ?brand=1）：標誌用 JS 建立，網頁版完全不下載；至少顯示 1 秒（自動測試不等）。網頁版維持簡單的載入畫面
document.documentElement.lang = getLang();
if (BRAND) {
  const ld = $('loading'); ld.classList.add('boot'); $('loadingText').textContent = t('loading');
  ld.insertAdjacentHTML('afterbegin', '<div class="ld-brand"><img src="img/kiwifox_logo_256.webp" srcset="img/kiwifox_logo_256.webp 1x, img/kiwifox_logo_512.webp 2x" alt="KiwiFox Culture"><b>KiwiFox Culture</b></div>');
  ld.insertAdjacentHTML('beforeend', '<div class="ld-legal"><p id="loadingLegal"></p><p>© 2026 KiwiFox Culture</p></div>');
  $('loadingLegal').textContent = t('disclaimer');
}
const bootMin = new Promise(r => setTimeout(r, BRAND && !TEST ? Math.max(0, 1000 - performance.now()) : 0));
Promise.all([view.load(), bootMin]).then(() => { $('loading').classList.add('hidden'); $('loading').classList.remove('boot'); ads.init(); iap.init(); showHome(); requestAnimationFrame(tick); if (cloud.signedIn) cloud.sync(); })
  .catch(err => { $('loadingText').textContent = String(err.message || err); });
