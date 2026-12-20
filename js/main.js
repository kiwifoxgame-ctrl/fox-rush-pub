// 主流程：主畫面 ↔ 一局 ↔ 結算，面板（角色／強化／設定／公告）。規則都在 core/rules.js。
import { createRun, step, settle, botTarget, DT, ROAD, HEROES, heroOf, UPGRADES, upCost, themeOf, WEAPONS } from './core/rules.js';
import { t, setLang, getLang, detectLang, LANGS, LANG_NAMES, pickLang } from './core/i18n.js';
import { NEWS, latestNewsId, unseenNews } from './core/news.js';
import { load, persist, buyUpgrade, buyHero, applyResult } from './core/save.js';
import { createCloud, check, KNOWN_ERRORS } from './core/account.js';
import { View } from './view/render.js';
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
snd.music = save.music && !TEST; snd.sound = save.sound && !TEST;
const view = new View($('cv'));
const cloud = createCloud({ store, base: window.FR_API || '', lang: getLang });
const commit = () => { save.at = Date.now(); persist(store, save); cloud.touch(); };
// 雲端同步改到本機存檔：重新讀進來（每台裝置自己的語言與音量設定不動）
cloud.onChange = () => { Object.assign(save, load(store)); if (mode === 'home') { refreshHome(); if (acctView) showAccount(); } };

let run = null, paused = false, bot = Q.has('bot'), targetX = 0, acc = 0, last = 0, selLevel = save.level, mode = 'home', endT = 0;
const keys = {};

// ---------- 主畫面 ----------
function showHome() {
  mode = 'home'; run = null;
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
  $('lvPrev').disabled = selLevel <= 1; $('lvNext').disabled = selLevel >= save.level;
  $('btnPlay').textContent = t('play'); $('btnHeroes').textContent = t('heroes'); $('btnUp').textContent = t('upgrades');
}

// ---------- 面板 ----------
function openModal(html) { $('panel').innerHTML = html; $('modal').classList.remove('hidden'); $('panel').scrollTop = 0; }
function closeModal() { $('modal').classList.add('hidden'); $('panel').innerHTML = ''; }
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
function showUpgrades() {
  const per = { start: 1, power: 6, jade: 8 };
  openModal(`<h2>${t('upgrades')}</h2><div class="srow"><span></span><span class="chip jade"><b class="ico-jade"></b>${save.jade}</span></div>` + Object.keys(UPGRADES).map(id => {
    const lv = save.up[id], max = lv >= UPGRADES[id].max;
    return `<div class="card"><div class="info"><b>${t('u_' + id)}　${t('lv', { n: lv })}</b><span>${t('ud_' + id, { n: lv * per[id] })}${max ? '' : ' → ' + t('ud_' + id, { n: (lv + 1) * per[id] })}</span></div>
      ${max ? `<button class="btn small alt" disabled>${t('maxed')}</button>` : `<button class="btn small" data-act="up" data-id="${id}">${price(upCost(id, lv))}</button>`}</div>`;
  }).join('') + closeBtn());
}
function showSettings() {
  openModal(`<h2>${t('settings')}</h2>
    <div class="srow"><span>${t('language')}</span><select id="selLang">${LANGS.map(l => `<option value="${l}" ${l === getLang() ? 'selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select></div>
    <div class="srow"><span>${t('music')}</span><button class="btn small alt" data-act="music">${t(save.music ? 'on' : 'off')}</button></div>
    <div class="srow"><span>${t('sound')}</span><button class="btn small alt" data-act="sound">${t(save.sound ? 'on' : 'off')}</button></div>
    <div class="srow"><span>${t('news')}</span><button class="btn small alt" data-act="news">▶</button></div>
    <div class="srow"><span>${t('account')}</span><button class="btn small alt" data-act="account">▶</button></div>` + closeBtn());
  $('selLang').onchange = e => { save.lang = setLang(e.target.value); commit(); refreshHome(); showSettings(); };
}
function showNews(list) {
  openModal(`<h2>${t('news')}</h2><div class="news">` + list.map(n =>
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
  } catch (e) { acctMsg = errText(e); acctErr = true; snd.sfx('sfx_error'); }
  acctBusy = false;
  if (acctView && modalOpen()) showAccount();
}
function showPause() {
  paused = true;
  openModal(`<h2>${t('pause')}</h2><div class="foot" style="flex-direction:column"><button class="btn" data-act="resume">${t('resume')}</button><button class="btn alt" data-act="quit">${t('quit')}</button></div>`);
}
function showResult(res) {
  const lv = run.level;
  openModal(`<h2>${t(res.win ? 'win' : 'lose')}</h2>
    ${res.win ? `<div class="stars">${'★'.repeat(res.stars)}<i>${'★'.repeat(3 - res.stars)}</i></div>` : ''}
    <div class="rrow"><span>${t('r_count')}</span><b>${res.count}</b></div>
    <div class="rrow"><span>${t('r_kills')}</span><b>${res.kills}</b></div>
    <div class="rrow"><span>${t('r_jade')}</span><b>${price('+' + res.jade)}</b></div>
    ${res.win ? '' : `<div class="tip">${t('loseTip')}</div>`}
    <div class="foot"><button class="btn alt" data-act="home">${t('home')}</button>
    <button class="btn" data-act="${res.win ? 'next' : 'retry'}" data-lv="${res.win ? lv + 1 : lv}">${t(res.win ? 'next' : 'retry')}</button></div>`);
}

$('modal').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, id = b.dataset.id;
  snd.sfx('sfx_click');
  if (act === 'close') { acctView = ''; closeModal(); }
  else if (act === 'account') showAccount(cloud.signedIn ? 'me' : 'bind');
  else if (act === 'acctTab') showAccount(id);
  else if (act === 'acctGo') acctGo();
  else if (act === 'acctSync') { acctBusy = true; showAccount(); cloud.sync().then(() => { acctBusy = false; acctMsg = cloud.status === 'ok' ? '' : errText(new Error(cloud.lastError)); acctErr = cloud.status !== 'ok'; if (acctView && modalOpen()) showAccount(); }); }
  else if (act === 'acctLogout') { acctBusy = true; showAccount(); cloud.logout().then(() => { acctBusy = false; showAccount('login'); }); }
  else if (act === 'hero') { save.hero = id; commit(); refreshHome(); showHeroes(); }
  else if (act === 'buyhero') { if (buyHero(save, id)) { snd.sfx('sfx_upgrade'); commit(); refreshHome(); showHeroes(); } else { snd.sfx('sfx_error'); toast(t('noJade')); } }
  else if (act === 'up') { if (buyUpgrade(save, id)) { snd.sfx('sfx_upgrade'); commit(); refreshHome(); showUpgrades(); } else { snd.sfx('sfx_error'); toast(t('noJade')); } }
  else if (act === 'music') { save.music = !save.music; snd.setMusic(save.music && !TEST); commit(); showSettings(); }
  else if (act === 'sound') { save.sound = !save.sound; snd.setSound(save.sound && !TEST); commit(); showSettings(); }
  else if (act === 'news') showNews([...NEWS].sort((a, b) => b.id - a.id));
  else if (act === 'newsok') { save.newsSeen = latestNewsId(); commit(); closeModal(); }
  else if (act === 'resume') { paused = false; closeModal(); }
  else if (act === 'quit' || act === 'home') { paused = false; selLevel = save.level; showHome(); }
  else if (act === 'next' || act === 'retry') startRun(+b.dataset.lv);
});
$('btnPlay').onclick = () => { snd.sfx('sfx_click'); startRun(selLevel); };
$('btnHeroes').onclick = () => { snd.sfx('sfx_click'); showHeroes(); };
$('btnUp').onclick = () => { snd.sfx('sfx_click'); showUpgrades(); };
$('btnSettings').onclick = () => { snd.sfx('sfx_click'); showSettings(); };
$('lvPrev').onclick = () => { selLevel--; refreshHome(); };
$('lvNext').onclick = () => { selLevel++; refreshHome(); };
$('btnPause').onclick = () => { if (mode === 'run' && !paused) showPause(); };

// ---------- 一局 ----------
async function startRun(level) {
  closeModal(); $('loading').classList.remove('hidden'); $('loading').textContent = t('loading');
  const s = createRun(level, { hero: save.hero, up: save.up });
  await view.load(s.theme);
  view.resize(); view.reset(s);
  run = s; targetX = 0; acc = 0; paused = false; endT = 0; mode = 'run'; selLevel = level;
  $('loading').classList.add('hidden'); $('home').classList.add('hidden'); $('hud').classList.remove('hidden');
  $('hudLevel').textContent = t('level', { n: level });
  $('banner').classList.add('hidden');
  const hint = $('hint'); hint.textContent = t('hint'); hint.classList.toggle('hidden', save.tut && level > 1);
  snd.play('bgm_battle');
  hud();
}
let hudKey = '';
function hud() {
  const k = run.jade + '|' + run.wpn + run.wlv + '|' + getLang();
  if (k !== hudKey) { hudKey = k; $('hudJade').textContent = run.jade; $('hudWpn').textContent = `${t('w_' + run.wpn)} ${t('lv', { n: run.wlv })}`; }
  $('hudProg').style.width = Math.min(100, run.z / (run.length - 12) * 100).toFixed(1) + '%';
}
function banner(msg) { const b = $('banner'); b.textContent = msg; b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (mode !== 'run' || !run) return;
  if (!paused) {
    const kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
    if (kx) targetX = Math.max(-ROAD, Math.min(ROAD, targetX + kx * 10 * dt));
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (run.phase === 'run' || run.phase === 'boss') {
        step(run, bot ? botTarget(run) : targetX);
        if (run.events.length) {
          for (const e of run.events) {
            if (e.e === 'boss') { banner(t('bossWarn')); snd.play('bgm_boss'); const h = $('hint'); h.textContent = t('hintBoss'); h.classList.remove('hidden'); setTimeout(() => h.classList.add('hidden'), 3500); }
            if (e.e === 'gate') { $('hint').classList.add('hidden'); if (!save.tut) { save.tut = true; commit(); } }
          }
          view.onEvents(run, run.events, n => snd.sfx(n));
          run.events.length = 0;
        }
      }
    }
    if ((run.phase === 'win' || run.phase === 'lose') && !endT) {
      endT = now;
      const res = settle(run);
      applyResult(save, run.level, res); commit();
      snd.play(''); snd.sfx(res.win ? 'sfx_win' : 'sfx_lose');
      setTimeout(() => { if (run && mode === 'run') showResult(res); }, TEST ? 50 : 1300);
    }
    hud();
  }
  view.draw(run, paused ? 0 : dt);
}

// ---------- 輸入 ----------
const cv = $('cv');
let drag = null;
cv.addEventListener('pointerdown', e => { snd.unlock(); drag = { x: e.clientX, t: targetX }; cv.setPointerCapture?.(e.pointerId); });
cv.addEventListener('pointermove', e => { if (drag && run) targetX = Math.max(-ROAD, Math.min(ROAD, drag.t + (e.clientX - drag.x) * view.dpr / view.ppu0 * 1.25)); });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointerdown', () => snd.unlock(), { once: true });
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) { if (e.key === 'Enter' && acctView) acctGo(); return; }
  keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
  if (e.key === 'Escape' || e.key === 'p') { if (mode === 'run' && !paused && !modalOpen()) showPause(); else if (paused) { paused = false; closeModal(); } }
});
addEventListener('keyup', e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
addEventListener('resize', () => view.resize());
addEventListener('blur', () => { if (mode === 'run' && !paused && !TEST && run && (run.phase === 'run' || run.phase === 'boss')) showPause(); });
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- 測試接口 ----------
window.__fox = {
  save, get run() { return run; }, get mode() { return mode; }, view, WEAPONS,
  start: lv => startRun(lv), home: showHome, setBot: v => { bot = v; }, setTarget: x => { targetX = x; },
  commit, heroOf, cloud,
  /** 快轉 n 格（不等畫面），自動測試用 */
  ff(n, useBot = true) { for (let i = 0; i < n && run && (run.phase === 'run' || run.phase === 'boss'); i++) { step(run, useBot ? botTarget(run) : targetX); view.onEvents(run, run.events, () => {}); run.events.length = 0; } return run && run.phase; },
};

view.load().then(() => { $('loading').classList.add('hidden'); showHome(); requestAnimationFrame(tick); if (cloud.signedIn) cloud.sync(); })
  .catch(err => { $('loading').textContent = String(err.message || err); });
