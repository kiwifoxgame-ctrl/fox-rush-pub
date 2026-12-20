// 更新公告：每次發佈 id +1，四種語言都要寫。看過的最大 id 存在存檔的 newsSeen。
export const NEWS = [
  {
    id: 1, date: '2026-12-19',
    title: { 'zh-Hant': '仙狐疾行 開張', 'zh-Hans': '仙狐疾行 开张', en: 'Fox Rush is here', ja: '仙狐疾走 スタート' },
    body: {
      'zh-Hant': ['角色自動往前跑，左右移動挑門：加、減、乘、除，還有武器門與人數門檻。', '四位狐仙、四種武器、六種場景，每關最後有首領。', '靈玉可以強化起始分身、火力與收益。'],
      'zh-Hans': ['角色自动往前跑，左右移动挑门：加、减、乘、除，还有武器门与人数门槛。', '四位狐仙、四种武器、六种场景，每关最后有首领。', '灵玉可以强化起始分身、火力与收益。'],
      en: ['Your pack runs by itself. Steer left and right to pick gates: add, subtract, multiply, divide, plus weapon gates and headcount gates.', 'Four fox heroes, four weapons, six landscapes, and a boss at the end of every stage.', 'Spend jade on starting foxes, firepower and income.'],
      ja: ['キャラは自動で前進。左右に動いて門を選ぼう：足し算・引き算・掛け算・割り算、さらに武器の門と人数制限の門。', '狐仙 4 人、武器 4 種、ステージ 6 種。各ステージの最後にボスが登場。', '霊玉で初期分身・火力・収入を強化できます。'],
    },
  },
  {
    id: 2, date: '2026-12-20',
    title: { 'zh-Hant': '四位新狐仙與六處新場景', 'zh-Hans': '四位新狐仙与六处新场景', en: 'Four new heroes, six new lands', ja: '新たな狐仙 4 人と新ステージ 6 種' },
    body: {
      'zh-Hant': ['新狐仙：金曜（飛劍追擊，對首領 +25%）、玄嶽（岩刺打一整排，撞擊損失 −30%）、朱綾（鬼火彈射，整條路吸靈玉）、緋櫻（落英擺盪貫穿，開局一層護盾）。', '新場景：瀚海流沙、雷澤、崑崙墟、九天雲闕、幽冥黃泉、太初之庭，還有新的異獸與首領。', '每個場景都有自己的天氣：落花、飛雪、火星、流沙……'],
      'zh-Hans': ['新狐仙：金曜（飞剑追击，对首领 +25%）、玄岳（岩刺打一整排，撞击损失 −30%）、朱绫（鬼火弹射，整条路吸灵玉）、绯樱（落英摆荡贯穿，开局一层护盾）。', '新场景：瀚海流沙、雷泽、昆仑墟、九天云阙、幽冥黄泉、太初之庭，还有新的异兽与首领。', '每个场景都有自己的天气：落花、飞雪、火星、流沙……'],
      en: ['New heroes: Jinyao (homing swords, +25% vs bosses), Xuanyue (stone spikes hit a whole row, −30% bump losses), Zhuling (bouncing wisps, pulls in jade from across the road), Feiying (weaving petals that pierce, starts with a shield).', 'New lands: Shifting Sands, Thunder Marsh, Kunlun Ruins, Ninth Heaven, Netherworld and Garden of Origin, with new beasts and bosses.', 'Every land now has its own weather: petals, snow, embers, drifting sand…'],
      ja: ['新しい狐仙：金曜（追尾する飛剣、ボスへ +25%）、玄嶽（岩棘で横一列、衝突の被害 −30%）、朱綾（跳ねる鬼火、道じゅうの霊玉を吸い寄せる）、緋桜（舞う花びらが貫通、シールド 1 枚でスタート）。', '新ステージ：瀚海の流砂、雷沢、崑崙の墟、九天の雲闕、幽冥の黄泉、太初の庭。新しい異獣とボスも登場。', 'ステージごとに天気が付きました：花びら、雪、火の粉、流砂……'],
    },
  },
  {
    id: 3, date: '2026-12-20',
    title: { 'zh-Hant': '雪夜聖誕祭（12/20–12/26）', 'zh-Hans': '雪夜圣诞祭（12/20–12/26）', en: 'Snowy Yule Fest (Dec 20–26)', ja: '雪夜のクリスマス祭（12/20〜12/26）' },
    body: {
      'zh-Hant': ['12/20 到 12/26 限定：路上飄雪，路邊掛起紅燈籠、立起覆雪松樹，狐仙和分身都戴上聖誕帽。', '寶甕變成禮物盒，打開一樣送分身。', '活動期間每天在主畫面領一次聖誕紅包：靈玉 +200（免費）。', '設定的音樂、音效改成音量拉桿（0–100%）。', '大幅改善手機上的流暢度。'],
      'zh-Hans': ['12/20 到 12/26 限定：路上飘雪，路边挂起红灯笼、立起覆雪松树，狐仙和分身都戴上圣诞帽。', '宝瓮变成礼物盒，打开一样送分身。', '活动期间每天在主画面领一次圣诞红包：灵玉 +200（免费）。', '设置的音乐、音效改成音量滑杆（0–100%）。', '大幅改善手机上的流畅度。'],
      en: ['Dec 20–26 only: snow on the road, red lanterns and snowy pine trees along the way, and Santa hats for your heroes and their pack.', 'Treasure urns turn into gift boxes — they still give you extra foxes.', 'Claim a free holiday gift on the home screen once a day during the event: +200 jade.', 'Music and sound settings are now volume sliders (0–100%).', 'Much smoother on phones.'],
      ja: ['12/20〜12/26 限定：道に雪が舞い、赤い提灯と雪をかぶった松の木が並び、狐仙と分身がサンタ帽をかぶります。', '宝の甕がプレゼント箱に。開けると分身が増えるのは同じです。', '期間中は毎日 1 回、ホーム画面でクリスマスプレゼントを受け取れます：霊玉 +200（無料）。', '設定の音楽・効果音が音量スライダー（0〜100%）になりました。', 'スマホでの動作を大幅に軽量化しました。'],
    },
  },
];
export const latestNewsId = () => NEWS.reduce((m, n) => Math.max(m, n.id), 0);
export const unseenNews = seen => NEWS.filter(n => n.id > (seen || 0)).sort((a, b) => b.id - a.id);
