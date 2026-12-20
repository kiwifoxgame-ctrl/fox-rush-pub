// 多語系：原始文字是繁中，每個 key 四種語言都要有（test 會檢查缺漏）。
export const LANGS = ['zh-Hant', 'zh-Hans', 'en', 'ja'];
export const LANG_NAMES = { 'zh-Hant': '繁體中文', 'zh-Hans': '简体中文', en: 'English', ja: '日本語' };

// 順序：[繁中, 简中, English, 日本語]
export const DICT = {
  title: ['仙狐疾行', '仙狐疾行', 'Fox Rush', '仙狐疾走'],
  tagline: ['左右選門，帶著分身一路衝到底', '左右选门，带着分身一路冲到底', 'Pick your gates, grow your pack, rush the boss', '門を選んで分身を増やし、最後まで駆け抜けろ'],
  level: ['第 {n} 關', '第 {n} 关', 'Stage {n}', 'ステージ {n}'],
  play: ['出發', '出发', 'Run', '出発'],
  heroes: ['角色', '角色', 'Heroes', 'キャラ'],
  upgrades: ['強化', '强化', 'Upgrades', '強化'],
  settings: ['設定', '设置', 'Settings', '設定'],
  close: ['關閉', '关闭', 'Close', '閉じる'],
  locked: ['尚未開放', '尚未开放', 'Locked', '未開放'],
  best: ['最佳 {n} 星', '最佳 {n} 星', 'Best: {n}★', '最高 {n}★'],

  th_meadow: ['青丘草原', '青丘草原', 'Qingqiu Meadow', '青丘の草原'],
  th_forest: ['幽篁密林', '幽篁密林', 'Hidden Bamboo Forest', '幽篁の森'],
  th_snow: ['寒月雪原', '寒月雪原', 'Cold Moon Snowfield', '寒月の雪原'],
  th_volcano: ['赤焰火山', '赤焰火山', 'Crimson Volcano', '赤焔の火山'],
  th_sea: ['滄海之濱', '沧海之滨', 'Azure Shore', '滄海の浜'],
  th_moon: ['月宮夜徑', '月宫夜径', 'Moon Palace Path', '月宮の夜道'],
  th_desert: ['瀚海流沙', '瀚海流沙', 'Shifting Sands', '瀚海の流砂'],
  th_swamp: ['雷澤', '雷泽', 'Thunder Marsh', '雷沢'],
  th_kunlun: ['崑崙墟', '昆仑墟', 'Kunlun Ruins', '崑崙の墟'],
  th_sky: ['九天雲闕', '九天云阙', 'Ninth Heaven', '九天の雲闕'],
  th_nether: ['幽冥黃泉', '幽冥黄泉', 'Netherworld', '幽冥の黄泉'],
  th_origin: ['太初之庭', '太初之庭', 'Garden of Origin', '太初の庭'],

  h_chili: ['赤璃', '赤璃', 'Chili', '赤璃'],
  h_shuanghua: ['霜華', '霜华', 'Shuanghua', '霜華'],
  h_yuxian: ['羽弦', '羽弦', 'Yuxian', '羽弦'],
  h_xinglan: ['星闌', '星阑', 'Xinglan', '星闌'],
  h_jinyao: ['金曜', '金曜', 'Jinyao', '金曜'],
  h_xuanyue: ['玄嶽', '玄岳', 'Xuanyue', '玄嶽'],
  h_zhuling: ['朱綾', '朱绫', 'Zhuling', '朱綾'],
  h_feiying: ['緋櫻', '绯樱', 'Feiying', '緋桜'],
  p_jinyao: ['對首領的傷害 +25%', '对首领的伤害 +25%', '+25% damage to bosses', 'ボスへのダメージ +25%'],
  p_xuanyue: ['撞上異獸與岩石的損失 −30%', '撞上异兽与岩石的损失 −30%', '−30% losses from beasts and rocks', '異獣・岩の被害 −30%'],
  p_zhuling: ['整條路的靈玉都會吸過來', '整条路的灵玉都会吸过来', 'Pulls in jade from across the road', '道じゅうの霊玉を引き寄せる'],
  p_feiying: ['開局帶一層護盾', '开局带一层护盾', 'Starts with one shield', 'シールド 1 枚でスタート'],
  p_chili: ['起始分身 +2', '起始分身 +2', '+2 starting foxes', '初期分身 +2'],
  p_shuanghua: ['首領攻擊的損失 −25%', '首领攻击的损失 −25%', '−25% losses from boss attacks', 'ボス攻撃の被害 −25%'],
  p_yuxian: ['靈玉 +20%', '灵玉 +20%', '+20% jade', '霊玉 +20%'],
  p_xinglan: ['武器從 2 級開始', '武器从 2 级开始', 'Weapon starts at Lv.2', '武器 Lv.2 でスタート'],

  w_fire: ['狐火', '狐火', 'Foxfire', '狐火'],
  w_frost: ['霜刃', '霜刃', 'Frost Fan', '霜刃'],
  w_arrow: ['破魔矢', '破魔矢', 'Spirit Arrow', '破魔矢'],
  w_thunder: ['引雷', '引雷', 'Thunder', '招雷'],
  w_sword: ['飛劍', '飞剑', 'Flying Sword', '飛剣'],
  w_quake: ['岩刺', '岩刺', 'Stone Spikes', '岩棘'],
  w_wisp: ['鬼火', '鬼火', 'Will-o\'-wisp', '鬼火'],
  w_petal: ['落英', '落英', 'Petal Dance', '落花'],
  wd_sword: ['自己追著目標飛', '自己追着目标飞', 'Homes in on targets', '標的を自動追尾'],
  wd_quake: ['射程短，一整排都打得到', '射程短，一整排都打得到', 'Short range, hits a whole row', '射程は短いが横一列に当たる'],
  wd_wisp: ['命中後彈到旁邊一隻', '命中后弹到旁边一只', 'Bounces to a nearby target', '命中後、近くの敵へ跳ねる'],
  wd_petal: ['左右飄盪，貫穿兩個', '左右飘荡，贯穿两个', 'Weaves side to side, pierces 2', '左右に舞い、2 体貫通'],
  wd_fire: ['直線連發，傷害最穩', '直线连发，伤害最稳', 'Steady straight shots', 'まっすぐ連射、安定した火力'],
  wd_frost: ['扇形散射，掃得最寬', '扇形散射，扫得最宽', 'Wide fan spread', '扇状に広がる連射'],
  wd_arrow: ['貫穿三個目標', '贯穿三个目标', 'Pierces 3 targets', '3 体まで貫通'],
  wd_thunder: ['打得慢，落點會炸開', '打得慢，落点会炸开', 'Slow, explodes on hit', '遅いが着弾で爆発'],

  select: ['選擇', '选择', 'Select', '選択'],
  selected: ['出戰中', '出战中', 'Selected', '出撃中'],
  buy: ['解鎖', '解锁', 'Unlock', '解放'],
  weapon: ['武器', '武器', 'Weapon', '武器'],
  noJade: ['靈玉不夠', '灵玉不够', 'Not enough jade', '霊玉が足りません'],

  u_start: ['起始分身', '起始分身', 'Starting foxes', '初期分身'],
  u_power: ['火力', '火力', 'Firepower', '火力'],
  u_jade: ['靈玉加成', '灵玉加成', 'Jade bonus', '霊玉ボーナス'],
  ud_start: ['開局多 {n} 隻', '开局多 {n} 只', '+{n} foxes at start', '開始時 +{n} 匹'],
  ud_power: ['傷害 +{n}%', '伤害 +{n}%', '+{n}% damage', 'ダメージ +{n}%'],
  ud_jade: ['靈玉 +{n}%', '灵玉 +{n}%', '+{n}% jade', '霊玉 +{n}%'],
  maxed: ['已滿', '已满', 'MAX', '最大'],
  lv: ['{n} 級', '{n} 级', 'Lv.{n}', 'Lv.{n}'],

  g_lvl: ['武器 +{n}', '武器 +{n}', 'Weapon +{n}', '武器 +{n}'],
  g_need: ['需 {n} 隻', '需 {n} 只', 'Need {n}', '{n} 匹必要'],
  repel: ['數量不夠！', '数量不够！', 'Not enough!', '数が足りない！'],
  bossWarn: ['首領來襲', '首领来袭', 'BOSS', 'ボス出現'],
  shield: ['護盾擋下！', '护盾挡下！', 'Shield!', 'シールド！'],
  hint: ['左右拖曳（或 ← →）選門', '左右拖动（或 ← →）选门', 'Drag left / right (or ← →) to pick a gate', '左右にドラッグ（← →）で門を選ぶ'],
  hintBoss: ['避開紅色區域！', '避开红色区域！', 'Avoid the red zones!', '赤いエリアを避けろ！'],

  pause: ['暫停', '暂停', 'Paused', '一時停止'],
  resume: ['繼續', '继续', 'Resume', '再開'],
  quit: ['放棄這一關', '放弃这一关', 'Give up', 'あきらめる'],
  win: ['過關！', '过关！', 'Stage clear!', 'クリア！'],
  lose: ['分身全滅…', '分身全灭…', 'Your pack is gone…', '分身が全滅…'],
  r_count: ['剩餘分身', '剩余分身', 'Foxes left', '残り分身'],
  r_kills: ['擊倒', '击倒', 'Defeated', '撃破'],
  r_jade: ['獲得靈玉', '获得灵玉', 'Jade earned', '獲得霊玉'],
  next: ['下一關', '下一关', 'Next stage', '次へ'],
  retry: ['再試一次', '再试一次', 'Retry', 'リトライ'],
  home: ['回主畫面', '回主画面', 'Home', 'ホームへ'],
  loseTip: ['回主畫面強化一下再來', '回主画面强化一下再来', 'Try some upgrades first', '強化してから再挑戦しよう'],

  language: ['語言', '语言', 'Language', '言語'],
  music: ['音樂', '音乐', 'Music', 'BGM'],
  sound: ['音效', '音效', 'Sound', '効果音'],
  on: ['開', '开', 'On', 'オン'],
  off: ['關', '关', 'Off', 'オフ'],
  news: ['更新公告', '更新公告', 'What\'s new', 'お知らせ'],
  ok: ['知道了', '知道了', 'OK', 'OK'],
  account: ['帳號', '账号', 'Account', 'アカウント'],
  acctIntro: ['綁定信箱後存檔會自動備份，換裝置用信箱和密碼登入就能接著玩。不綁也能照常玩。', '绑定邮箱后存档会自动备份，换设备用邮箱和密码登录就能接着玩。不绑也能照常玩。', 'Link an email to back up your progress and continue on another device. Playing without one works fine too.', 'メールを登録するとセーブが自動でバックアップされ、別の端末でも続きから遊べます。登録しなくても遊べます。'],
  acctOff: ['信箱功能尚未開放', '邮箱功能尚未开放', 'Email accounts are not available yet', 'メール登録はまだ利用できません'],
  tabBind: ['綁定信箱', '绑定邮箱', 'Link email', 'メール登録'],
  tabLogin: ['登入', '登录', 'Log in', 'ログイン'],
  email: ['信箱', '邮箱', 'Email', 'メール'],
  password: ['密碼（8 個字元以上）', '密码（8 个字符以上）', 'Password (8+ characters)', 'パスワード（8 文字以上）'],
  newPassword: ['新密碼（8 個字元以上）', '新密码（8 个字符以上）', 'New password (8+ characters)', '新しいパスワード（8 文字以上）'],
  sendCode: ['寄驗證碼', '发送验证码', 'Send code', 'コードを送る'],
  codeLabel: ['信裡的 6 位數驗證碼', '邮件里的 6 位数验证码', '6-digit code from the email', 'メールの 6 桁コード'],
  codeSent: ['驗證碼已寄到 {email}', '验证码已发送到 {email}', 'Code sent to {email}', '{email} にコードを送りました'],
  confirm: ['確認', '确认', 'Confirm', '確認'],
  forgot: ['忘記密碼', '忘记密码', 'Forgot password', 'パスワードを忘れた'],
  back: ['返回', '返回', 'Back', '戻る'],
  logout: ['登出', '退出登录', 'Log out', 'ログアウト'],
  syncNow: ['立刻備份', '立即备份', 'Back up now', '今すぐバックアップ'],
  signedInAs: ['已綁定：{email}', '已绑定：{email}', 'Linked: {email}', '登録済み：{email}'],
  st_syncing: ['備份中…', '备份中…', 'Backing up…', 'バックアップ中…'],
  st_offline: ['離線（連線後自動備份）', '离线（联网后自动备份）', 'Offline (will back up when connected)', 'オフライン（接続後に自動バックアップ）'],
  st_error: ['備份失敗', '备份失败', 'Backup failed', 'バックアップ失敗'],
  st_ok: ['已備份 {time}', '已备份 {time}', 'Backed up at {time}', '{time} にバックアップ済み'],
  st_pending: ['待備份', '待备份', 'Waiting to back up', 'バックアップ待ち'],
  working: ['處理中…', '处理中…', 'Working…', '処理中…'],
  e_bad_email: ['信箱格式不正確', '邮箱格式不正确', 'That email address looks wrong', 'メールアドレスの形式が正しくありません'],
  e_bad_password: ['密碼需要 8～72 個字元', '密码需要 8～72 个字符', 'Password must be 8–72 characters', 'パスワードは 8～72 文字です'],
  e_email_taken: ['這個信箱已經綁定過，請改用「登入」', '这个邮箱已经绑定过，请改用“登录”', 'This email is already linked. Log in instead', 'このメールは登録済みです。ログインしてください'],
  e_already_bound: ['已經綁定信箱了', '已经绑定邮箱了', 'An email is already linked', 'すでにメール登録済みです'],
  e_too_soon: ['剛寄過驗證碼，請稍等一分鐘再試', '刚发过验证码，请稍等一分钟再试', 'A code was just sent. Wait a minute and try again', 'コードを送ったばかりです。1 分後にもう一度'],
  e_rate_limited: ['嘗試太多次，請稍後再試', '尝试太多次，请稍后再试', 'Too many attempts. Try again later', '試行回数が多すぎます。しばらくしてからもう一度'],
  e_mail_off: ['信箱功能尚未開放', '邮箱功能尚未开放', 'Email accounts are not available yet', 'メール登録はまだ利用できません'],
  e_mail_busy: ['今天的寄信量已滿，請明天再試', '今天的发信量已满，请明天再试', 'Daily email limit reached. Try again tomorrow', '本日の送信上限に達しました。明日もう一度'],
  e_mail_failed: ['驗證信寄送失敗，請確認信箱後再試', '验证邮件发送失败，请确认邮箱后再试', 'Could not send the email. Check the address and retry', 'メールを送れませんでした。アドレスを確認してください'],
  e_bad_code: ['驗證碼不正確', '验证码不正确', 'Wrong code', 'コードが違います'],
  e_code_not_found: ['驗證碼已過期，請重新寄送', '验证码已过期，请重新发送', 'Code expired. Send a new one', 'コードの期限切れです。もう一度送ってください'],
  e_bad_login: ['信箱或密碼不正確', '邮箱或密码不正确', 'Wrong email or password', 'メールまたはパスワードが違います'],
  e_banned: ['這個帳號已被停用', '这个账号已被停用', 'This account is disabled', 'このアカウントは停止されています'],
  e_offline: ['無法連上伺服器', '无法连接服务器', 'Cannot reach the server', 'サーバーに接続できません'],
  e_save_too_large: ['存檔太大，無法備份', '存档太大，无法备份', 'Save is too large to back up', 'セーブが大きすぎます'],
  e_signed_out: ['登入已失效，請重新登入', '登录已失效，请重新登录', 'Signed out. Log in again', 'ログインが切れました。もう一度ログインしてください'],
  e_unknown: ['發生錯誤（{code}）', '发生错误（{code}）', 'Something went wrong ({code})', 'エラーが発生しました（{code}）'],
  loading: ['載入中…', '载入中…', 'Loading…', '読み込み中…'],
};

const IDX = { 'zh-Hant': 0, 'zh-Hans': 1, en: 2, ja: 3 };
let cur = 'zh-Hant';
export const getLang = () => cur;
export function setLang(l) { cur = LANGS.includes(l) ? l : 'zh-Hant'; return cur; }
export function detectLang(nav = '') {
  const s = String(nav).toLowerCase();
  if (s.startsWith('ja')) return 'ja';
  if (s.startsWith('zh')) return /cn|sg|hans/.test(s) ? 'zh-Hans' : 'zh-Hant';
  if (s.startsWith('en')) return 'en';
  return s ? 'en' : 'zh-Hant';
}
export function t(key, vars) {
  const row = DICT[key];
  let s = row ? row[IDX[cur]] ?? row[0] : key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
/** 公告之類的多語物件 {'zh-Hant':..., en:...} */
export const pickLang = o => (o && (o[cur] ?? o['zh-Hant'])) || '';
